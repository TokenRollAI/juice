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
  assert.deepEqual(errors, []);
  console.log('Sampler, search, time slot and sheet interactions passed.');
} finally {
  await browser?.close();
  await server.close();
}
