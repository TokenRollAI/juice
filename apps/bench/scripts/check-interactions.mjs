// Exercise the production bundle. Some failures only show up between
// pointerdown and click, or between the start and end of an exit transition.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

async function checkSampler(page) {
  const snap = page.getByRole('button', { name: 'Snap', exact: true });
  await snap.scrollIntoViewIfNeeded();
  // The sampler is rotated. Find the real top edge, not the bounding box corner.
  const { x, y } = await snap.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    for (let y = Math.floor(rect.top); y < rect.bottom; y++) {
      if (el.contains(document.elementFromPoint(x, y))) return { x, y: y + 1 };
    }
    throw new Error('Preset key is not reachable');
  });
  await page.mouse.move(x, y);
  await page.mouse.down();
  await snap.evaluate(async el => {
    await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished));
  });
  await page.mouse.up();
  assert.equal(await snap.getAttribute('aria-pressed'), 'true', 'Key moved away from the pointer');

  const dial = page.getByRole('slider', { name: 'Spring speed' });
  const box = await dial.boundingBox();
  const previous = await dial.inputValue();
  await page.touchscreen.tap(box.x + box.width * .8, box.y + box.height / 2);
  assert.equal(await dial.inputValue(), previous, 'Touching the dial must not jump to a track position');
  await dial.press('ArrowRight');
  assert.ok(Number(await dial.inputValue()) > Number(previous));
  await dial.press('0');
  assert.equal(await dial.inputValue(), '1');
}

async function checkSearch(page) {
  const toggle = () => page.keyboard.press('Control+k');
  const field = page.locator('.finder input');
  const url = page.url();
  await toggle();
  await field.fill('slider');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await page.locator('.drawer').waitFor({ state: 'detached' });
  assert.equal(page.url(), url, 'Enter followed a result in a closing search panel');

  await toggle();
  await field.focus();
  await field.press('PageDown');
  assert.notEqual(await field.getAttribute('aria-activedescendant'), 'choice-0');
  await toggle();
  await toggle();
  await page.waitForFunction(() => document.activeElement?.matches('.drawer[data-present="true"] .finder input'));
  assert.equal(await page.locator('.drawer').count(), 1);
  await page.keyboard.press('Escape');
  await page.locator('.drawer').waitFor({ state: 'detached' });
}
async function checkSlots(page, origin) {
  await page.goto(origin + '#/components/time-slot-picker');
  const picker = page.locator('.j-slot-card');
  const day = picker.getByRole('radio', { name: 'Wed 20' });
  await day.press('ArrowRight');
  assert.equal(await picker.getByRole('radio', { name: 'Thu 21' }).getAttribute('aria-checked'), 'true');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowUp');
  const slot = picker.getByRole('radio', { name: '09:30 PST' });
  assert.ok(await slot.evaluate(el => el === document.activeElement && el.getAttribute('aria-checked') === 'true'));

  // A long press one pixel inside the edge must still click on release.
  const confirm = picker.getByRole('button', { name: 'Confirm 09:30 PST' });
  await confirm.scrollIntoViewIfNeeded();
  const box = await confirm.boundingBox();
  await page.mouse.move(box.x + 1, box.y + box.height / 2);
  await page.mouse.down();
  await confirm.evaluate(el => Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)));
  assert.equal((await confirm.boundingBox()).width, box.width);
  await page.mouse.up();
  const reschedule = picker.getByRole('button', { name: 'Reschedule' });
  await reschedule.waitFor();
  await slot.tap();
  assert.equal(await page.evaluate(() => window.__juiceAgent.act('time-slot-picker', 'selectSlot', '25:00')), false);
  assert.equal((await reschedule.boundingBox()).height, box.height);
}

async function checkSheet(page, origin) {
  await page.goto(origin + '#/components/drawer-sheet');
  const open = page.getByRole('tabpanel', { name: 'Preview' }).getByRole('button', { name: 'Open Rollback Sheet' });
  await open.tap();
  const sheet = page.locator('.j-sheet-content');
  const grip = sheet.locator('.j-sheet-handle');
  await grip.waitFor();
  await page.waitForFunction(() => {
    const bounds = document.querySelector('.j-sheet-content').getBoundingClientRect();
    return Math.abs(bounds.bottom - innerHeight) < 0.5;
  });
  const { x, y, height, width } = await grip.boundingBox();
  assert.ok(height >= 36);
  const session = await page.context().newCDPSession(page);
  const finger = (type, offset = 0) => session.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchStart' || type === 'touchMove'
      ? [{ x: x + width / 2, y: y + height / 2 + offset }]
      : [],
  });

  for (const cancel of [true, false]) {
    await finger('touchStart');
    await finger('touchMove', 100);
    await page.waitForFunction(() => document.querySelector('.j-sheet-content').getBoundingClientRect().bottom - innerHeight > 95);
    // Track frames across release. Waiting only for the final state would miss
    // a sheet jumping to its starting position before sliding off the screen.
    const sampled = sheet.evaluate(node => new Promise(resolve => {
      const positions = [];
      function sample() {
        if (!node.isConnected || positions.length > 90) return resolve(positions);
        const dy = node.getBoundingClientRect().bottom - innerHeight;
        positions.push(dy);
        if (dy < .5) return resolve(positions);
        requestAnimationFrame(sample);
      }
      sample();
    }));
    await finger(cancel ? 'touchCancel' : 'touchEnd');
    const frames = await sampled;
    if (cancel) {
      assert.ok(frames.some(dy => dy > 3 && dy < 96));
      assert.ok(frames.at(-1) < .5);
    } else {
      await sheet.waitFor({ state: 'detached' });
      assert.ok(frames.length && Math.min(...frames) > 95);
      assert.ok(await open.evaluate(el => el === document.activeElement));
    }
  }
  await session.detach();
}

async function checkContinuity(page, origin) {
  const visit = slug => page.goto(origin + '#/components/' + slug);
  await visit('choice-cards');
  const plan = page.locator('.j-radio-card').nth(1);
  await plan.hover();
  const paint = () => plan.evaluate(el => getComputedStyle(el).transitionDuration);
  const rest = await paint();
  await page.mouse.down();
  assert.equal(await paint(), rest, 'Press accelerated the radio selection transition');
  await page.mouse.up();
  assert.ok(await plan.getByRole('radio').isChecked());

  await visit('dropdown-menu-kit');
  const trigger = page.getByRole('button', { name: 'Block actions' });
  const clip = page.locator('.j-inline-panel > div');
  await clip.evaluate(node => node.addEventListener('scroll', () => { node.dataset.scrolled = 'true'; }));
  await trigger.click();
  await page.getByRole('menuitemcheckbox').waitFor();
  await clip.evaluate(node => Promise.allSettled(node.parentElement.getAnimations().map(a => a.finished)));
  assert.equal(await clip.getAttribute('data-scrolled'), null, 'Focusing a menu item scrolled the opening panel');
  await page.keyboard.press('Escape');
  assert.ok(await trigger.evaluate(el => el === document.activeElement));

  await visit('floating-popover-kit');
  await page.getByRole('button', { name: 'Open popover' }).click();
  const placements = page.getByRole('dialog').locator('.j-seg');
  await placements.getByText('Right').click();
  assert.ok(await placements.evaluate(row => {
    const last = row.querySelector('button:last-of-type');
    const end = last.offsetLeft + last.offsetWidth + parseFloat(getComputedStyle(row).paddingRight);
    return Math.abs(row.clientWidth - end) <= 1;
  }), 'Unused space after the last placement');

  await visit('floating-inspector-sheet');
  const toggle = page.getByRole('switch');
  const height = () => toggle.evaluate(el => el.closest('.j-slab').offsetHeight);
  const before = await height();
  await toggle.click();
  assert.equal(await height(), before, 'Verifying a rule resized its inspector');

  await visit('app-sidebar');
  const nav = page.getByRole('navigation', { name: 'Application', exact: true });
  const indicator = nav.locator('.j-app-active-nav');
  await nav.scrollIntoViewIfNeeded();
  const start = await indicator.evaluate(el => el.getBoundingClientRect().top);
  await nav.getByRole('button', { name: 'Monitors' }).click();
  const end = (await nav.locator('[aria-current]').boundingBox()).y;
  await page.waitForFunction(({ start, end }) => {
    const frame = document.querySelector('.j-app-active-nav');
    const y = frame.getBoundingClientRect().top;
    return y > start + 1 && y < end - 1 && getComputedStyle(frame).opacity === '1';
  }, { start, end });
  // Reverse before the first spring settles. The same frame should land on Inbox.
  await nav.getByRole('button', { name: /Inbox/ }).click();
  await page.waitForFunction(() => {
    const nav = document.querySelector('.j-app-nav');
    const frame = nav.querySelector('.j-app-active-nav').getBoundingClientRect();
    const target = nav.querySelector('[aria-current]').getBoundingClientRect();
    return Math.abs(frame.top - target.top) < .5;
  });

  await visit('swatch-preview-matrix');
  const cells = page.locator('.j-swatch-cell');
  await cells.nth(0).click();
  await cells.nth(1).hover();
  await page.locator('.j-swatch-cell[data-previewing="true"]').waitFor();
  const preview = page.locator('.j-fnd-card > [data-previewing]');
  await preview.evaluate(el => new MutationObserver(() => {
    if (el.dataset.previewing === 'false') el.dataset.reverted = 'true';
  }).observe(el, { attributes: true, attributeFilter: ['data-previewing'] }));
  await cells.nth(2).hover({ steps: 6 });
  await page.waitForFunction(() => document.querySelectorAll('.j-swatch-cell')[2]?.dataset.previewing === 'true');
  assert.equal(await preview.getAttribute('data-reverted'), null, 'Moving across swatches restored the saved palette');
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => !document.querySelector('.j-swatch-cell[data-previewing="true"]'));

  for (const [slug, handle] of [['resizable-split', '.j-resize-handle'], ['split-compare', '.j-split-knob']]) {
    await visit(slug);
    const slider = page.getByRole('tabpanel').getByRole('slider');
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    const x = Math.round(box.x + box.width / 2);
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const dx of [1, 2, 3, -2]) {
      await page.mouse.move(x + dx, y);
      await page.waitForFunction(({ handle, x }) => {
        const rect = document.querySelector(handle).getBoundingClientRect();
        return Math.abs(rect.left + rect.width / 2 - x) < .6;
      }, { handle, x: x + dx });
    }
    await page.mouse.up();
    await slider.press('Home');
    const min = Number(await slider.getAttribute('aria-valuemin'));
    await slider.press('ArrowRight');
    assert.equal(Number(await slider.getAttribute('aria-valuenow')), min + 2);
  }

  await page.getByRole('button', { name: 'Reveal 25%' }).click();
  await page.waitForFunction(() => {
    const view = document.querySelector('.j-split-viewport').getBoundingClientRect();
    const knob = document.querySelector('.j-split-knob').getBoundingClientRect();
    return Math.abs(knob.left + knob.width / 2 - view.left - view.width / 4) < .5;
  });

  await visit('transfer-list');
  const source = page.getByRole('button', { name: 'Postgres', exact: true });
  await source.press('Enter');
  assert.ok(await source.evaluate(el => el === document.activeElement && el.getAttribute('aria-pressed') === 'true'));

  await visit('sortable-list');
  const handle = page.locator('.j-app-handle').first();
  await handle.scrollIntoViewIfNeeded();
  const moved = await handle.getAttribute('aria-label');
  const grip = await handle.boundingBox();
  const x = grip.x + grip.width / 2, y = grip.y + grip.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 108, { steps: 6 });
  await page.waitForFunction(top => {
    const row = document.querySelector('.j-app-task[data-picked] .j-app-handle');
    return row && Math.abs(row.getBoundingClientRect().top - top) < 1;
  }, grip.y + 108);
  await page.mouse.up();
  assert.notEqual(await handle.getAttribute('aria-label'), moved, 'Dragged row was never reordered');

  await visit('carousel');
  const dots = page.getByRole('tablist', { name: 'Slide indicators' });
  const last = dots.getByRole('tab').last();
  await last.click();
  await page.waitForFunction(() => {
    const bar = document.querySelector('.j-car-marker').getBoundingClientRect();
    const target = document.querySelector('.j-car-dot-btn[aria-selected=true]').getBoundingClientRect();
    const view = document.querySelector('.j-car-viewport').getBoundingClientRect();
    const slides = [...document.querySelectorAll('.j-car-slide')].map(el => el.getBoundingClientRect());
    return bar.left < target.left - 1 && slides.some(r => r.left < view.left && r.right > view.left + 1);
  });
  await last.press('ArrowLeft');
  assert.ok(await dots.getByRole('tab').nth(2).evaluate(el => el === document.activeElement && el.getAttribute('aria-selected') === 'true'));
  await page.waitForFunction(() => document.querySelectorAll('.j-car-slide').length === 1);
  assert.equal(await page.locator('.j-car-slide').getAttribute('data-slide'), 'ramp');

  await visit('otp-field');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const first = page.locator('.j-otp-slot').first();
  await first.focus();
  await first.press('7');
  assert.equal(await first.inputValue(), '7');
  assert.equal(await first.evaluate(el => el.getAnimations().length), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await visit('activity-timeline');
  await page.getByRole('button', { name: 'Log event' }).click();
  const category = page.getByRole('combobox', { name: 'Event category' });
  await category.click();
  await page.getByRole('option', { name: 'Reviews' }).waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await category.evaluate(el => el === document.activeElement && el.getAttribute('aria-expanded') === 'false'));
  await category.press('Enter');
  await page.getByRole('option', { name: 'Reviews' }).click();
  await page.getByLabel('Event title').fill('Keyboard review');
  await page.getByRole('button', { name: 'Add event' }).click();
  assert.match(await page.locator('.j-wc-event').first().innerText(), /Keyboard review\s+Review/);
}

const server = await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'no-preference',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7000);
  const origin = server.resolvedUrls.local[0];
  await page.goto(origin);
  await checkSampler(page);
  await checkSearch(page);
  await checkSlots(page, origin);
  await checkSheet(page, origin);
  await checkContinuity(page, origin);
  assert.deepEqual(errors, []);
  console.log('Sampler, search, time slot, sheet and component continuity checks passed.');
} finally {
  await browser?.close();
  await server.close();
}
