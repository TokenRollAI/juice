// Exercise the production bundle. Some failures only show up between
// pointerdown and click, or between the start and end of an exit transition.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

function wavePixels(field) {
  return field.evaluate(source => {
    const sample = document.createElement('canvas');
    sample.width = 64;
    sample.height = 36;
    const ctx = sample.getContext('2d');
    ctx.drawImage(source, 0, 0, sample.width, sample.height);
    return sample.toDataURL();
  });
}

async function waveMoving(field) {
  const before = await wavePixels(field);
  await field.evaluate(async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
  });
  return before !== await wavePixels(field);
}

async function checkMobilePreview(browser, origin) {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    viewport: { width: 320, height: 568 },
    reducedMotion: 'no-preference',
  });
  page.setDefaultTimeout(7000);
  try {
    // Exercise the bundled fallback in a WebView without small viewport units.
    await page.route('**/*.css', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replaceAll('svh', 'unsupportedvh') });
    });
    // Deliver the two actual visibility changes together, as on a quick flick.
    await page.addInitScript(() => {
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(callback, options) {
          let exit;
          super((entries, observer) => {
            if (entries[0].target.matches('.motion-field')) {
              if (!entries[0].isIntersecting) {
                exit = entries[0];
                window.waveLeft = true;
                return;
              }
              if (exit) {
                entries = [exit, ...entries];
                window.waveReturned = true;
                exit = undefined;
              }
            }
            callback(entries, observer);
          }, options);
        }
      };
    });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(origin);
    const fruit = page.locator('.fruit');
    await fruit.waitFor();
    const theme = (name) => page.getByRole('button', { name: name + ' theme', exact: true });
    await theme('Light').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('juice-site:theme')), null);
    await page.emulateMedia({ colorScheme: 'light' });
    await theme('Dark').tap();
    await theme('Light').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('juice-site:theme')), 'dark');
    await page.evaluate(() => document.fonts.ready);
    for (const viewport of [{ width: 320, height: 568 }, { width: 750, height: 342 }]) {
      await page.setViewportSize(viewport);
      const art = await fruit.boundingBox();
      const control = await page.locator('.sampler').boundingBox();
      assert.ok(art.height > 100 && art.y + art.height <= control.y + 1, 'Print overlaps the controls');
      assert.ok(control.y + control.height <= viewport.height, 'Presets below the fold');
      assert.ok(control.x >= 0 && control.x + control.width <= viewport.width, 'Clipped preset');
    }
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.tap();
    const list = page.getByRole('menu', { name: 'Main navigation' });
    await list.getByRole('menuitem', { name: 'Components' }).waitFor();
    await page.keyboard.press('End');
    assert.ok(await list.getByRole('menuitem', { name: /GitHub/ }).evaluate(el => el === document.activeElement));
    await page.keyboard.press('Escape');
    await list.waitFor({ state: 'hidden' });
    assert.ok(await menu.evaluate(el => el === document.activeElement));
    await page.setViewportSize({ width: 320, height: 568 });
    const zoom = await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    assert.ok(await menu.evaluate(el => el.getBoundingClientRect().right <= innerWidth), 'Menu off screen at 200%');
    await zoom.evaluate(style => style.remove());
    await page.getByRole('button', { name: 'Glide', exact: true }).tap();

    // The same spring now drives the larger, continuous waveform in the docs.
    await page.goto(origin + '#/docs/provider-optional');
    const field = page.locator('.motion-field');
    await field.waitFor();
    await page.waitForFunction(() => window.waveLeft);
    await field.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const control = page.locator('.wave-stage .sampler');
    await control.getByRole('button', { name: 'Glide', pressed: true }).waitFor();
    assert.ok((await control.boundingBox()).y - (await field.boundingBox()).y > 100);
    await page.waitForFunction(() => window.waveReturned);
    assert.ok(await waveMoving(field), 'Static mobile canvas');
    await page.evaluate(() => {
      window.waveLeft = window.waveReturned = false;
      scrollTo({ top: 0, behavior: 'instant' });
    });
    await page.waitForFunction(() => window.waveLeft);
    await field.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => window.waveReturned);
    await control.getByRole('button', { name: 'Snap', exact: true }).tap();
    assert.ok(await waveMoving(field), 'Stopped after scrolling out and back');
    await checkWavePlayback(page, field);
  } finally {
    await page.close();
  }
}

async function checkSampler(page) {
  const snap = page.getByRole('button', { name: 'Snap', exact: true });
  await snap.scrollIntoViewIfNeeded();
  // Aim one pixel inside the actual hit area, including the rounded corner mask.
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

  const sampler = page.getByRole('region', { name: 'Motion sampler' });
  await snap.press('ArrowRight');
  const glide = sampler.getByRole('button', { name: 'Glide', pressed: true });
  assert.ok(await glide.evaluate(el => el === document.activeElement));
  await glide.press('End');
  await sampler.getByRole('button', { name: 'Bounce', pressed: true }).waitFor();

  const options = sampler.getByRole('group', { name: 'Motion preset' });
  assert.deepEqual(await options.getByRole('button').allTextContents(), ['Snap', 'Glide', 'Bounce']);
  assert.equal(await sampler.getByRole('slider').count(), 0);

  // A second activation replays the same print. No continuous idle loop,
  // canvas repaint or new motion target when only the label has focus.
  const fruit = sampler.getByRole('button', { name: 'Replay Bounce' });
  const plate = fruit.locator('canvas').last();
  const atRest = () => page.waitForFunction(() =>
    getComputedStyle(document.querySelector('.fruit canvas:last-child')).transform === 'none');
  await atRest();
  const pixels = await wavePixels(plate);
  await fruit.click();
  await page.waitForFunction(() =>
    new DOMMatrix(getComputedStyle(document.querySelector('.fruit canvas:last-child')).transform).f < -1);
  await atRest();
  assert.equal(await wavePixels(plate), pixels);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fruit.waitFor({ state: 'hidden' });
  await snap.click();
  assert.equal(await snap.getAttribute('aria-pressed'), 'true');
  await atRest();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await sampler.getByRole('button', { name: 'Replay Snap' }).waitFor();
}

async function checkWavePlayback(page, field) {
  const glide = page.getByRole('button', { name: 'Glide', exact: true });
  const toggle = () => page.evaluate(() => window.__juiceAgent.act('motion-sampler', 'togglePlayback'));
  const waitForPlayback = paused =>
    page.waitForFunction(value => window.__juiceAgent.query('motion-sampler')[0].state.paused === value, paused);
  assert.ok(await toggle());
  await waitForPlayback(true);
  const frozen = await wavePixels(field);
  await glide.click();
  assert.equal(await wavePixels(field), frozen, 'Changing the preset redrew a paused canvas');
  assert.equal(await waveMoving(field), false, 'Paused light field moved');
  assert.ok(await toggle());
  await waitForPlayback(false);
  assert.ok(await waveMoving(field), 'Light field did not resume');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await waitForPlayback(true);
  assert.equal(await waveMoving(field), false, 'Reduced motion must render a still frame');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await waitForPlayback(false);
}

async function checkHomeComponents(page) {
  const examples = page.getByRole('region', { name: 'Try Juice components' });
  const slider = examples.getByRole('slider', { name: 'Memory' });
  await slider.press('ArrowRight');
  assert.equal(await slider.getAttribute('aria-valuetext'), '3840 MB');
  // Complete the keyboard step before comparing the physical position.
  const thumb = async () => slider.evaluate(async el => {
    await Promise.allSettled(el.getAnimations({ subtree: true }).map(animation => animation.finished));
    return el.querySelector('[data-part="thumb"]').getBoundingClientRect().x;
  });
  const before = await thumb();
  await examples.getByRole('switch', { name: 'Show in GB' }).click();
  assert.equal(await slider.getAttribute('aria-valuetext'), '3.75 GB');
  assert.ok(Math.abs(before - await thumb()) < 1, 'Unit conversion moved the selected tick');
  await examples.getByRole('button', { name: 'Send Transfer' }).click();
  await examples.getByRole('button', { name: 'Cancel' }).click();
  await examples.getByRole('button', { name: 'Send Transfer' }).waitFor();
  await examples.getByRole('button', { name: 'Month' }).click();
  await examples.getByRole('button', { name: 'Month', pressed: true }).waitFor();
  assert.equal(await examples.locator('a.j-link').count(), 3);

  const source = examples.getByRole('link', { name: 'Slider' });
  await source.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const y = (await source.boundingBox()).y;
  await source.click();
  await page.locator('.site-comp-stage-canvas [role="slider"]').first().waitFor();
  await page.goBack();
  await source.waitFor();
  assert.ok(await source.evaluate(el => el === document.activeElement));
  assert.ok(Math.abs((await source.boundingBox()).y - y) < 2, 'Back should restore the example link in place');
  assert.equal(await slider.getAttribute('aria-valuetext'), '3.75 GB');
  await examples.getByRole('button', { name: 'Month', pressed: true }).waitFor();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
}

// A stable outer width alone doesn't catch the icon shifting when a longer
// caption exits. Follow the actual glyph through a slow write and its reset.
async function checkCopyFeedback(page) {
  const trigger = page.locator('.hero').getByRole('button', { name: 'Copy for AI', exact: true });
  await page.evaluate(() => document.fonts.ready);
  await trigger.scrollIntoViewIfNeeded();
  await trigger.evaluate(button => {
    const glyph = button.querySelector('.lucide-check');
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const samples = [];
    let writes = 0;
    let resolveWrite;
    let frame;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => {
          writes++;
          return new Promise(resolve => { resolveWrite = resolve; });
        },
      },
    });
    function measure() {
      const outer = button.getBoundingClientRect();
      const icon = glyph.getBoundingClientRect();
      samples.push([outer.x, outer.width, outer.height, icon.x + icon.width / 2]);
      frame = requestAnimationFrame(measure);
    }
    window.copyProbe = {
      finish: () => resolveWrite(),
      stop() {
        cancelAnimationFrame(frame);
        if (original) Object.defineProperty(navigator, 'clipboard', original);
        else delete navigator.clipboard;
        return { samples, writes };
      },
    };
    measure();
  });
  let report;
  try {
    await trigger.press('Enter');
    const button = page.locator('.hero .copy-action');
    await page.locator('.hero .copy-action[data-state="copying"]').waitFor();
    await button.press('Enter');
    const hidden = await button.locator('.lucide-copy').evaluate(async icon => {
      await Promise.allSettled(icon.getAnimations().map(animation => animation.finished));
      return getComputedStyle(icon).opacity === '0';
    });
    assert.ok(hidden, 'The copy glyph would reappear behind the check when the spinner fades out');
    await page.evaluate(() => window.copyProbe.finish());
    await page.locator('.hero .copy-action[data-state="copied"]').waitFor();
    assert.ok(await button.evaluate(el => el === document.activeElement));
    await trigger.waitFor();
    await button.evaluate(el => Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)));
  } finally {
    report = await page.evaluate(() => {
      const result = window.copyProbe.stop();
      delete window.copyProbe;
      return result;
    });
  }
  const { samples, writes } = report;
  assert.equal(writes, 1);
  for (const sample of samples) {
    sample.forEach((v, i) => assert.ok(Math.abs(v - samples[0][i]) < .25, 'Copy button or glyph moved'));
  }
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
  await page.locator('#choices [role="option"][aria-selected="true"]').waitFor();
  await field.press('PageDown');
  assert.notEqual(await field.getAttribute('aria-activedescendant'), 'choice-0');
  await toggle();
  await toggle();
  await page.waitForFunction(() => document.activeElement?.matches('.drawer:not([inert]) .finder input'));
  assert.equal(await page.locator('.drawer').count(), 1);
  await page.keyboard.press('Escape');
  await page.locator('.drawer').waitFor({ state: 'detached' });
}
async function checkSlots(page, origin) {
  await page.goto(origin + '#/components/time-slot-picker');
  const picker = page.locator('.j-slot-card');
  const day = picker.getByRole('radio', { name: 'Wed 20' });
  await day.press('ArrowRight');
  const indicators = page.locator('.site-stage-controls .j-morph-pill');
  await indicators.first().waitFor();
  const shadows = await indicators.evaluateAll(pills => pills.map(el => getComputedStyle(el).boxShadow));
  assert.ok(shadows.length >= 2 && shadows.every(shadow => !shadow.includes('inset')),
    'The surface and motion selectors must have clean accent edges');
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

// Contact, confirmation and a reported result have separate lifetimes.
async function checkFeedback(page, origin) {
  const visit = slug => page.goto(origin + '#/components/' + slug);
  const button = page.locator('.j-state-btn');
  const focused = () => button.evaluate(el => document.activeElement === el);
  const stage = () => button.getAttribute('data-state');
  await visit('state-button');
  for (const vue of [false, true]) {
    if (vue) {
      await page.getByText('Vue 3', { exact: true }).first().click();
      await page.locator('[data-framework="vue"] .j-state-btn').waitFor();
    }
    await button.scrollIntoViewIfNeeded();
    await button.focus();
    const box = await button.boundingBox();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await stage(), 'confirming', 'Key repeat authorized a transfer');
    assert.equal(await button.ariaSnapshot(), '- button "Confirm $1,280.00"');
    assert.deepEqual(await button.boundingBox(), box);
    await page.keyboard.press(page.context().browser().browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab');
    assert.ok(await page.locator('.j-state-cancel').evaluate(el => el === document.activeElement));
    await page.keyboard.press('Escape');
    assert.equal(await stage(), 'idle');
    assert.ok(await focused());
    await button.dblclick();
    assert.equal(await stage(), 'confirming', 'A double click skipped review');
    await button.focus();
    await page.keyboard.down('Space');
    assert.equal(await button.getAttribute('data-juice-press'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await button.getAttribute('data-juice-press'), null, 'Press survived cancellation');
    const face = button.locator('.j-action-face');
    const relaxed = async () => face.evaluate(async el => {
      await Promise.allSettled(el.getAnimations().map(effect => effect.finished));
      return getComputedStyle(el).scale;
    });
    assert.ok(['none', '1'].includes(await relaxed()), 'Escape left the button visually pressed');
    await page.keyboard.up('Space');
    assert.equal(await stage(), 'idle', 'Space release undid Escape');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await button.tap();
    await button.press('Space');
    assert.equal(await stage(), 'pending');
    assert.equal(await button.getAttribute('aria-busy'), 'true');
    assert.ok(await focused());
    assert.equal(await page.evaluate(() => window.__juiceAgent.act('confirm-send', 'press')), false);
    assert.equal(await button.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    await page.locator('.j-state-btn[data-state="success"]').waitFor();
    assert.ok(await focused());
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button.press('Enter');
  }

  await visit('slide-confirm');
  for (const vue of [false, true]) {
    const thumb = page.locator('.j-slide-thumb');
    if (vue) {
      await page.getByText('Vue 3', { exact: true }).first().click();
      await page.locator('[data-framework="vue"] .j-slide-thumb').waitFor();
    }
    await thumb.scrollIntoViewIfNeeded();
    const track = page.locator('.j-slide-track');
    const rail = await track.boundingBox();
    const knob = await thumb.boundingBox();
    const y = knob.y + knob.height / 2;
    await page.mouse.move(knob.x + knob.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(rail.x + rail.width - knob.width / 2, y, { steps: 6 });
    assert.equal(await track.getAttribute('data-ready'), 'true');
    assert.equal(await track.getAttribute('data-confirmed'), 'false');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await track.getAttribute('data-confirmed'), 'false');
    assert.equal(await track.getAttribute('data-dragging'), null);
    await thumb.press('Space');
    assert.equal(await track.getAttribute('data-confirmed'), 'true');
    await thumb.press('Escape');
    await thumb.press('Control+ArrowRight');
    assert.equal(await track.getAttribute('data-confirmed'), 'false');
    await page.keyboard.down('Space');
    await page.keyboard.press('Escape');
    await page.keyboard.up('Space');
    assert.equal(await track.getAttribute('data-confirmed'), 'false');
    await page.waitForFunction(() => {
      const rail = document.querySelector('.j-slide-track');
      return rail.querySelector('button').getBoundingClientRect().x - rail.getBoundingClientRect().x < 5;
    });
    for (const interrupt of ['resize', 'Tab', 'reflow', 'outside']) {
      await thumb.scrollIntoViewIfNeeded();
      const box = await thumb.boundingBox();
      const bar = await track.boundingBox();
      const original = page.viewportSize();
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(bar.x + bar.width - box.width / 2, y, { steps: 4 });
      assert.equal(await track.getAttribute('data-ready'), 'true');
      if (interrupt === 'resize') await page.setViewportSize({ ...original, width: original.width + 180 });
      if (interrupt === 'Tab') await page.keyboard.press('Tab');
      if (interrupt === 'reflow') await track.evaluate(el => { el.style.translate = '40px'; });
      if (interrupt === 'outside') {
        await page.mouse.move(bar.x + bar.width - box.width / 2, y - 130);
        assert.equal(await track.getAttribute('data-ready'), null);
      }
      await page.mouse.up();
      if (interrupt === 'resize') await page.setViewportSize(original);
      if (interrupt === 'reflow') await track.evaluate(el => el.style.removeProperty('translate'));
      assert.equal(await track.getAttribute('data-confirmed'), 'false', interrupt + ' confirmed an old gesture');
      assert.equal(await track.getAttribute('data-dragging'), null);
      await page.waitForFunction(() => {
        const rail = document.querySelector('.j-slide-track');
        return rail.querySelector('button').getBoundingClientRect().x - rail.getBoundingClientRect().x < 5;
      });
    }
  }

  await page.goto(origin + '#/docs/provider-optional');
  const example = page.locator('.site-feedback-example');
  await example.getByText('Wait', { exact: true }).click();
  await button.dblclick();
  assert.equal(await stage(), 'confirming');
  // Wait until the review is readable before making a second, distinct decision.
  await button.evaluate(async el => Promise.all(el.getAnimations({ subtree: true })
    .filter(animation => animation.effect.getTiming().iterations === 1).map(animation => animation.finished.catch(() => {}))));
  await button.click();
  assert.equal(await stage(), 'pending');
  await example.getByRole('switch').click();
  await example.getByText('Failure', { exact: true }).click();
  await page.locator('.j-state-btn[data-state="error"]').waitFor();
  await example.getByText('Success', { exact: true }).click();
  await button.press('Enter');
  assert.equal(await stage(), 'confirming');
  await button.press('Enter');
  await page.locator('.j-state-btn[data-state="success"]').waitFor();
  assert.ok(await focused());
}

async function checkLibrary(page, origin) {
  const stage = page.locator('.site-comp-stage-canvas');
  const visit = slug => page.goto(origin + '#/components/' + slug);
  const action = name => stage.getByRole('button', { name, exact: true });
  await visit('overview?mode=live&category=data');
  const gallery = page.locator('.site-gallery[data-mode=live]');
  await gallery.waitFor();
  await page.reload();
  await gallery.waitFor();
  assert.equal(await page.locator('.site-comp-overview-group-head h2').count(), 1);
  assert.ok(page.url().endsWith('overview?mode=live&category=data'));

  await visit('metric-ribbon');
  const month = name => stage.getByRole('tab', { name });
  await month('Nov').press('Home');
  assert.equal(await month('Jun').getAttribute('aria-selected'), 'true');
  await month('Jun').press('ArrowLeft');
  assert.ok(await month('Nov').evaluate(el => el === document.activeElement && el.tabIndex === 0));
  const bars = await stage.locator('.j-metric-bar-fill').evaluateAll(items => items.map(el => el.getBoundingClientRect().height));
  assert.ok(bars.length === 6 && bars.every((height, i) => height > (bars[i - 1] ?? 0)), 'Rising values need distinct heights');

  await visit('tag-calendar-kit');
  await action('Add tag').click();
  const tag = stage.getByRole('textbox', { name: 'New tag' });
  await tag.fill('juice');
  await tag.press('Enter');
  await action('Remove juice tag').click();
  assert.ok(await action('Add tag').evaluate(el => el === document.activeElement));
  await action('November 22').click();
  await action('November 20').click();
  assert.equal(await action('November 21').getAttribute('aria-pressed'), 'true');
  assert.equal(await action('November 23').getAttribute('aria-pressed'), 'false');

  await visit('select-combobox');
  const region = stage.getByRole('combobox');
  await region.fill('Tokyo');
  await page.getByRole('option', { name: /Tokyo/ }).click();
  assert.equal(await stage.locator('.j-region-route [data-current]').innerText(), 'Tokyo');

  await visit('command-palette');
  const input = stage.getByRole('combobox');
  await input.fill('deployments');
  await input.press('Enter');
  await action('Undo').click();
  assert.ok(await input.evaluate(el => el === document.activeElement));
  await input.press('Escape');
  assert.equal(await input.inputValue(), '');
  assert.equal(await stage.getByRole('option').first().getAttribute('aria-selected'), 'true');

  await page.setViewportSize({ width: 320, height: 730 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  try {
    for (const [slug, selector] of [
      ['scroll-area-kit', '[aria-label="Jump to log position"] button'],
      ['data-grid', 'th:nth-child(3)'],
      ['tool-approval-gate', '.j-ai-actions button'],
    ]) {
      await visit(slug);
      const labels = stage.locator(selector);
      await labels.first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const broken = await labels.evaluateAll(nodes => nodes.filter(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const lines = [...range.getClientRects()].filter(rect => rect.height > 0 && rect.width > 0);
        return Math.max(...lines.map(rect => rect.bottom)) - Math.min(...lines.map(rect => rect.top)) >
          parseFloat(getComputedStyle(node).lineHeight) * 1.5;
      }).map(el => el.textContent));
      assert.deepEqual(broken, [], 'Keep short labels on one line at 320px in ' + slug);
    }
    for (const suffix of ['', '?framework=vue']) {
      await visit('tool-approval-gate' + suffix);
      const approve = action('Approve');
      await approve.focus();
      await page.keyboard.down('Enter');
      try {
        await action('Reset').waitFor();
        await page.keyboard.down('Enter');
        assert.ok(await action('Reset').evaluate(el => el === document.activeElement));
      } finally { await page.keyboard.up('Enter'); }
      await action('Reset').click();
      assert.ok(await approve.evaluate(el => el === document.activeElement));
    }
  } finally {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 390, height: 844 });
  }
}

async function checkWorkspaceCards(page, origin) {
  const stage = page.locator('.site-comp-stage-canvas');
  const visit = async (slug, id = slug) => {
    await page.goto(origin + '#/components/' + slug);
    await stage.locator('#' + id).waitFor();
  };
  const action = name => stage.getByRole('button', { name, exact: true });
  const state = id => page.evaluate(key => window.__juiceAgent.snapshot()[key].state, id);

  await visit('otp-field');
  await action('Paste 428-910').click();
  assert.equal((await state('otp-field')).isComplete, true);
  assert.match(await stage.getByRole('status').innerText(), /Complete/);
  await action('Clear').click();
  assert.equal((await state('otp-field')).length, 0);
  assert.ok(await stage.getByLabel('Digit 1').evaluate(el => el === document.activeElement));

  await visit('pass-strength');
  const password = stage.getByLabel('Signing key password');
  await password.fill('Ab1!');
  assert.equal(await stage.getByRole('meter').getAttribute('aria-valuenow'), '3');
  await action('Show password').click();
  assert.equal(await password.getAttribute('type'), 'text');
  await action('Hide password').click();
  assert.equal(await password.getAttribute('type'), 'password');

  await visit('input-fields');
  const slug = stage.getByLabel('Project Slug');
  const top = (await slug.boundingBox()).y;
  await slug.fill('invalid slug');
  assert.equal(await slug.getAttribute('aria-invalid'), 'true');
  assert.ok(Math.abs((await slug.boundingBox()).y - top) < 1);
  await slug.fill('new-slug');
  await slug.press('Control+k');
  assert.ok(await stage.locator('input[type=password]').evaluate(el => el === document.activeElement));

  await visit('choice-cards');
  await stage.locator('label').filter({ hasText: 'Pro' }).click();
  assert.equal((await state('choice-cards')).plan, 'pro');
  await stage.getByRole('checkbox', { name: 'Edge Cache' }).click();
  const all = stage.getByRole('checkbox', { name: 'Select all add-ons' });
  assert.equal(await all.getAttribute('aria-checked'), 'mixed');
  await all.click();
  assert.equal((await state('choice-cards')).allEnabled, true);

  await visit('alert-progress');
  const slider = stage.getByRole('slider', { name: 'Preview usage' });
  await slider.press('End');
  assert.equal(await stage.getByRole('meter').getAttribute('aria-valuenow'), '100');
  assert.equal((await state('alert-progress')).tone, 'danger');
  await slider.press('Home');
  assert.equal((await state('alert-progress')).free, 100);
  await action('Reset').click();
  assert.equal(await slider.getAttribute('aria-valuenow'), '66');

  await visit('avatar-profile');
  await action('+3 more team members').click();
  await action('MS · Maya Shah').click();
  await action('Assign Reviewer').click();
  assert.deepEqual((await state('avatar-profile')).reviewers, ['MS']);
  await action('Remove reviewer').click();
  assert.equal((await state('avatar-profile')).reviewers.length, 0);
  await action('MS · Maya Shah').press('Escape');
  assert.ok(await action('+3 more team members').evaluate(el => el === document.activeElement));

  await visit('accordion-kit');
  await action('Procedural Web Audio').click();
  assert.equal(await action('Procedural Web Audio').getAttribute('aria-expanded'), 'true');
  assert.equal(await action('Token Architecture').getAttribute('aria-expanded'), 'true');

  await visit('empty-state-card', 'empty-state');
  await action('Create Webhook').click();
  assert.equal((await state('empty-state')).populated, true);
  await action('Reset').click();
  assert.equal((await state('empty-state')).populated, false);
}

async function checkRefreshedCards(page, origin) {
  const stage = page.locator('.site-comp-stage-canvas');
  const visit = async slug => {
    await page.goto(origin + '#/components/' + slug);
    await stage.locator('#' + slug).waitFor();
  };
  const action = name => stage.getByRole('button', { name, exact: true });
  const state = id => page.evaluate(key => window.__juiceAgent.snapshot()[key].state, id);
  await visit('file-dropzone');
  await action('Simulate upload').click();
  const firstFile = stage.getByRole('progressbar', { name: /tokens.json/ });
  await page.waitForFunction(() => document.querySelector('#file-dropzone [role="progressbar"]')?.ariaValueNow === '100');
  await stage.locator('input[type=file]').setInputFiles({ name: 'second.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b') });
  await action('Remove schema.sql').click();
  assert.equal(await firstFile.getAttribute('aria-valuenow'), '100');
  assert.equal(await stage.getByRole('progressbar').count(), 2);
  await action('Clear files').click();
  assert.equal((await state('file-dropzone')).status, 'idle');
  assert.ok(await action('Choose files').evaluate(el => el === document.activeElement));

  await visit('settings-rows');
  await stage.getByRole('switch', { name: 'Preview Comments' }).click();
  assert.equal((await state('settings-rows')).activeCount, 3);
  await visit('meter-progress-kit');
  const rail = stage.getByRole('group', { name: 'Build mode' });
  await rail.locator('.j-morph-pill').waitFor();
  const corners = await rail.evaluate(root => {
    const layers = [root, ...root.querySelectorAll('.j-seg-indicator, .j-morph-pill, .j-seg-btn')];
    const [track, clip, pill, button] = layers.map(el => getComputedStyle(el));
    const radius = style => parseFloat(style.borderTopRightRadius);
    const scale = parseFloat(track.getPropertyValue('--juice-corner-scale'));
    return {
      sameCurve: layers.every(el => getComputedStyle(el).cornerTopRightShape === track.cornerTopRightShape),
      supports: CSS.supports('corner-shape', 'superellipse(1.4)'),
      smooth: track.cornerTopRightShape !== 'round',
      scale, outside: radius(track), clip: radius(clip), inside: radius(pill),
      button: radius(button), pad: parseFloat(track.paddingTop),
    };
  });
  assert.ok(corners.sameCurve);
  if (corners.supports) assert.ok(corners.smooth && corners.scale > 1);
  assert.equal(corners.outside, corners.clip);
  assert.equal(corners.inside, corners.button);
  assert.ok(Math.abs(corners.outside - corners.inside - corners.pad * corners.scale) < .01);
  await action('95%').click();
  assert.equal(await stage.getByRole('meter').getAttribute('aria-valuenow'), '95');
  assert.equal((await state('meter-progress-kit')).meterTone, 'danger');
  await action('Queued').click();
  assert.equal(await stage.getByRole('progressbar').getAttribute('aria-valuenow'), null);
  await action('100%').click();
  assert.equal(await stage.getByRole('progressbar').getAttribute('data-complete'), 'true');

  await visit('rating-card');
  const excellent = stage.getByRole('radio', { name: /Excellent/ });
  await excellent.click();
  assert.equal((await state('rating-card')).reviews, 129);
  await excellent.press('ArrowLeft');
  assert.equal((await state('rating-card')).value, 4);
  assert.equal((await state('rating-card')).reviews, 129);
  await action('Clear').click();
  assert.equal((await state('rating-card')).reviews, 128);

  await visit('step-wizard');
  const owner = stage.getByRole('textbox', { name: 'Owner email' });
  await owner.fill('bad');
  await action('Continue').click();
  assert.ok(await owner.evaluate(el => el === document.activeElement && el.getAttribute('aria-invalid') === 'true'));
  await owner.fill('hello@example.com');
  await action('Continue').click();
  await stage.getByRole('radio', { name: /Frankfurt/ }).press('End');
  await stage.getByRole('radio', { name: /Production/ }).press('ArrowRight');
  await action('Continue').click();
  const audit = stage.getByRole('checkbox');
  await audit.click();
  await action('Complete setup').click();
  assert.equal(await audit.getAttribute('aria-invalid'), 'true');
  await audit.click();
  await action('Complete setup').click();
  await stage.getByText('Workspace ready').waitFor();
  const result = await state('step-wizard');
  assert.equal(result.data.region, 'nrt');
  assert.equal(result.data.environment, 'staging');
  assert.equal(result.completed, true);
  await action('Start over').click();
  assert.equal(await owner.inputValue(), 'hello@example.com');
}

async function checkElements(page, origin) {
  await page.goto(origin + '#/docs/elements');
  const examples = page.locator('.element-preview');
  const panel = examples.getByRole('tabpanel');
  const choose = name => examples.getByRole('tab', { name, exact: true }).click();
  const action = name => panel.getByRole('button', { name, exact: true });
  const bar = panel.getByRole('progressbar');
  await action('Start export').click();
  assert.equal(await bar.getAttribute('aria-valuenow'), null);
  await action('Pause').click();
  const held = await bar.getAttribute('aria-valuenow');
  assert.equal(await bar.getAttribute('data-status'), 'paused');

  await choose('Button');
  const save = action('Add to list');
  const before = await save.boundingBox();
  await save.click();
  assert.equal(await save.getAttribute('aria-busy'), 'true');
  await save.evaluate(button => button.click());
  await page.waitForTimeout(320);
  const after = await save.boundingBox();
  assert.equal(after.width, before.width);
  // The rotated SVG's enclosing rectangle changes each frame. Its centre is fixed.
  const gap = await save.evaluate(button => {
    const spinner = button.querySelector('.j-btn-spinner');
    const box = spinner.getBoundingClientRect();
    return button.querySelector('.j-btn-content').getBoundingClientRect().x -
      (box.x + box.width / 2 + parseFloat(getComputedStyle(spinner).width) / 2);
  });
  assert.ok(Math.abs(gap - 4) < 1, 'Spinner detached from label');
  await action('Remove from list').waitFor();
  await choose('Together');
  assert.equal(await bar.getAttribute('aria-valuenow'), held);
  await action('Cancel').click();
  await action('Settings').click();
  const suffix = panel.locator('.element-unit');
  const suffixX = (await suffix.boundingBox()).x;
  const checkboxY = (await panel.getByRole('checkbox').boundingBox()).y;
  await action('Clear name').click();
  assert.equal((await suffix.boundingBox()).x, suffixX);
  assert.equal(await action('Clear name').count(), 0);
  await action('Set up new export').click();
  const name = panel.getByRole('textbox');
  assert.equal(await name.getAttribute('aria-invalid'), 'true');
  assert.ok(await name.evaluate(el => el === el.ownerDocument.activeElement));
  assert.equal((await panel.getByRole('checkbox').boundingBox()).y, checkboxY);
  await name.fill('Travel.zip');
  await panel.getByRole('checkbox').click();
  assert.equal(await panel.locator('.element-option .j-sr-only').innerText(), '1,280');
  await action('Set up new export').click();
  assert.equal(await bar.getAttribute('aria-valuemax'), '1280');
  assert.equal(await panel.locator('.element-heading strong + span').innerText(), 'Travel.zip');

  await choose('Number');
  const unit = panel.locator('.element-unit');
  for (const mode of ['Roll digits', 'Step together']) {
    await action(mode).click();
    const position = await unit.boundingBox();
    await action('Add one').click();
    assert.equal(await panel.locator('.j-sr-only').innerText(), '1,000');
    assert.deepEqual(await unit.boundingBox(), position);
    await action('Subtract one').click();
    assert.deepEqual(await unit.boundingBox(), position);
  }
  await choose('Progress');
  await action('Unknown').click();
  assert.equal(await bar.getAttribute('aria-valuenow'), null);
  await action('Failed').click();
  assert.equal(await bar.getAttribute('aria-valuenow'), '42');
  await action('Retry').click();
  await action('Add 10 files').click();
  assert.equal(await bar.getAttribute('aria-valuenow'), '52');
}

async function checkVisualLanguage(page, origin) {
  await page.goto(origin + '#/docs/visual-language');
  const stage = page.locator('.visual-stage');
  const samples = stage.locator('.visual-board');
  const button = (name) => stage.getByRole('button', { name, exact: true });
  const memory = samples.getByRole('slider', { name: 'Memory' });
  await memory.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await memory.press('ArrowRight');
  const property = key => samples.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name).trim(), key);
  assert.equal(await property('--juice-slant'), '0deg');
  await button('Customize').click();
  await button('Blue').click();
  assert.equal(await property('--juice-signal'), '#1857c2');
  const action = samples.locator('[data-part="action"]').first();
  const actionOffset = () => action.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const card = el.closest('.j-state-card').getBoundingClientRect();
    return [rect.left - card.left, rect.top - card.top, rect.width, rect.height].map(Math.round);
  });
  await button('Send Transfer').click();
  const offset = await actionOffset();
  await stage.getByRole('switch', { name: 'Neutral card' }).click();
  const angle = stage.getByRole('slider', { name: 'Angle' });
  await angle.press('End');
  assert.equal(await property('--juice-slant'), '22deg');
  for (let n = 0; n < 8; n++) await angle.press('ArrowLeft');
  const radius = stage.getByRole('slider', { name: 'Radius' });
  await radius.scrollIntoViewIfNeeded();
  const rail = await radius.boundingBox();
  await page.mouse.move(rail.x, rail.y + rail.height / 2);
  await page.mouse.down();
  assert.equal(await property('--juice-r-outer'), '0px');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.equal(await property('--juice-r-outer'), '20px');
  assert.equal(await property('--juice-slant'), '14deg');
  assert.equal(await action.getAttribute('data-state'), 'confirming');
  assert.deepEqual(await actionOffset(), offset);
  assert.equal(await samples.locator('.j-progress-rail').evaluate(el => el.style.getPropertyValue('--juice-position')), '63%');
  assert.equal(await samples.locator('.j-slider-track').evaluate(el => !!getComputedStyle(el).getPropertyValue('--juice-position')), true);
  await action.press('Escape');
  await button('Reset design').click();
  assert.equal(await property('--juice-slant'), '0deg');
  assert.equal(await button('Inherit accent').getAttribute('aria-pressed'), 'true');
  await button('Customize').click();
  await stage.getByRole('switch', { name: 'Grayscale' }).click();
  await stage.getByRole('switch', { name: 'Motion' }).click();
  assert.equal(await memory.getAttribute('aria-valuetext'), '3840 MB');

  // The text and its face must never pass through the same grey during an inversion.
  const theme = page.locator('.mast button[aria-label$=" theme"]');
  const changeLight = () => theme.evaluate(async trigger => {
    const key = document.querySelector('.visual-workspace button[type=submit]');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const luminance = color => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map(c => {
        const v = c / 255;
        return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
      });
      return .2126 * r + .7152 * g + .0722 * b;
    };
    const samples = [];
    trigger.click();
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame);
      const face = getComputedStyle(key);
      const a = luminance(face.backgroundColor), b = luminance(face.color);
      samples.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05));
    }
    return Math.min(...samples);
  });
  await stage.getByRole('switch', { name: 'Motion' }).click();
  const initial = await theme.getAttribute('aria-label');
  assert.ok(await changeLight() >= 4.5);
  assert.notEqual(await theme.getAttribute('aria-label'), initial);
  const plates = await samples.locator('.j-toasts-row').first().evaluate(row => {
    const pile = row.closest('.j-toasts-pile');
    return [getComputedStyle(row), getComputedStyle(pile, '::after'), getComputedStyle(pile, '::before')].map(s => ({
      face: s.backgroundColor, shadow: s.boxShadow, image: s.backgroundImage, border: s.borderTopWidth, opacity: s.opacity,
    }));
  });
  assert.equal(new Set(plates.map(p => p.face)).size, 3, 'Each notice layer needs its own opaque color');
  for (const plate of plates) {
    assert.equal(plate.shadow, 'none');
    assert.equal(plate.border, '0px');
    assert.equal(plate.image, 'none');
    assert.equal(plate.opacity, '1');
    assert.match(plate.face, /^rgb\(/);
  }
  assert.ok(await changeLight() >= 4.5);
  assert.equal(await theme.getAttribute('aria-label'), initial);
  await stage.getByRole('switch', { name: 'Grayscale' }).click();

  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  const geometry = () => samples.locator('.j-state-card').evaluate(card => {
    const readout = card.querySelector('.j-state-amount');
    const rect = readout.getBoundingClientRect();
    const key = card.querySelector('.j-state-btn').getBoundingClientRect();
    const cancel = card.querySelector('.j-state-cancel')?.getBoundingClientRect();
    return {
      top: Math.round(key.top - card.getBoundingClientRect().top),
      height: Math.round(key.height),
      cropped: readout.scrollWidth > readout.clientWidth + 1 || (cancel?.bottom ?? -Infinity) > rect.top,
    };
  });
  const before = await geometry();
  assert.equal(before.cropped, false);
  await button('Send Transfer').click();
  await button('Confirm $1,280.00').waitFor();
  assert.deepEqual(await geometry(), before);
  await button('Confirm $1,280.00').press('Escape');
  await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
  await page.setViewportSize(viewport);

  await button('Month').click();
  assert.equal(await button('Month').getAttribute('aria-pressed'), 'true');
  const progress = samples.getByRole('progressbar');
  await button('Add 10 photos').click();
  assert.equal(await progress.getAttribute('aria-valuenow'), '73');
  await button('Play').click();
  await page.waitForFunction(() => Number(document.querySelector('.visual-export [role=progressbar]').ariaValueNow) > 73);
  await button('Pause').click();
  await button('Show all 3').click();
  const notices = samples.getByRole('listitem');
  assert.equal(await notices.count(), 3);
  await button('Collapse').focus();
  await notices.first().scrollIntoViewIfNeeded();
  const body = await notices.first().locator('.j-toasts-body').boundingBox();
  await page.mouse.move(body.x + 4, body.y + 12);
  await page.mouse.down();
  await page.mouse.move(body.x + 68, body.y + 12, { steps: 3 });
  assert.equal(await notices.first().getAttribute('data-swiping'), 'drag');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.equal(await notices.count(), 3, 'Escape collapsed the pile while canceling a swipe');
  await notices.first().getByRole('button', { name: 'Undo' }).focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await notices.count(), 2, 'A held Enter acted on more than one notice');
  await button('Reset examples').click();
  assert.equal(await progress.getAttribute('aria-valuenow'), '63');
  assert.equal(await memory.getAttribute('aria-valuetext'), '3584 MB');
}

async function checkToastLayout(page, origin) {
  const previous = page.viewportSize();
  for (const framework of ['react', 'vue']) {
    await page.goto(origin + '#/components/toast-stack' + (framework === 'vue' ? '?framework=vue' : ''));
    const host = framework === 'vue' ? '[data-framework="vue"]' : '.site-comp-stage-canvas';
    const stack = page.locator(host + ' .j-toasts');
    await stack.waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ ...previous, width });
      const layout = await stack.evaluate(el => {
        const row = el.querySelector('.j-toasts-row');
        const undo = row.querySelector('[data-action]');
        const close = row.querySelector('[data-close]');
        const center = button => button.getBoundingClientRect().top + button.offsetHeight / 2;
        return {
          width: row.offsetWidth, height: row.offsetHeight, available: el.parentElement.clientWidth,
          tools: el.querySelector('.j-toasts-tools').offsetWidth,
          sameLine: Math.abs(center(undo) - center(close)) < 1,
          overflow: row.scrollWidth - row.clientWidth,
          target: Math.min(undo.offsetHeight, close.offsetHeight, close.offsetWidth),
        };
      });
      assert.equal(layout.tools, layout.width);
      assert.ok(layout.overflow <= 1 && layout.target >= 44);
      assert.equal(layout.width, Math.min(layout.available, width >= 720 ? 460 : 400));
      if (width >= 390) {
        assert.equal(layout.height, 76, 'A short notice gained extra vertical space');
        assert.ok(layout.sameLine, 'The short undo action wrapped unnecessarily');
      } else {
        assert.ok(layout.width < 320 && !layout.sameLine && layout.height > 76);
      }
    }
  }
  await page.setViewportSize(previous);
}

async function checkRecovery(page, origin) {
  const stage = page.locator('.site-comp-stage-canvas');
  const visit = id => page.goto(origin + '#/components/' + id);
  const action = name => stage.getByRole('button', { name, exact: true });
  const values = sliders => sliders.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-valuenow')));
  for (const [id, scope, track] of [
    ['number-scrub-field-kit', '.j-studio-scrub', '[role="slider"]'],
    ['collapsible-range-kit', '.j-band-scale', '.j-slider-track'],
  ]) {
    await visit(id);
    const host = stage.locator(scope).first();
    const area = host.locator(track).first();
    await area.scrollIntoViewIfNeeded();
    const rect = await area.boundingBox();
    const sliders = host.getByRole('slider');
    const before = await values(sliders);
    const move = fraction => page.mouse.move(rect.x + rect.width * fraction, rect.y + rect.height / 2);
    await move(.2);
    await page.mouse.down();
    await move(.54);
    assert.notDeepEqual(await values(sliders), before);
    await page.keyboard.press('Escape');
    await move(.4);
    await page.mouse.up();
    assert.deepEqual(await values(sliders), before, id + ' committed a canceled drag');
    if (id === 'number-scrub-field-kit') {
      const damping = stage.getByRole('slider', { name: 'Damping Ratio scrub control' });
      assert.ok(await page.evaluate(() => window.__juiceAgent.act('number-scrub-field-kit', 'setDamping', .85)));
      await damping.scrollIntoViewIfNeeded();
      const band = await damping.boundingBox();
      await page.mouse.move(band.x + band.width * .75, band.y + band.height / 2);
      await page.mouse.down();
      await page.keyboard.press('Escape');
      await page.mouse.up();
      assert.equal(await damping.getAttribute('aria-valuetext'), '0.85', 'Cancel snapped an off-grid reading');
      await action('Increase Damping Ratio').click();
      assert.equal(await damping.getAttribute('aria-valuetext'), '0.86');
      await damping.press('ArrowLeft');
      assert.equal(await damping.getAttribute('aria-valuetext'), '0.84');
    }
  }

  // A narrow preview borrows the available width. Canceling it should
  // leave a wider committed choice intact when the layout grows again.
  const viewport = page.viewportSize();
  await visit('adaptive-toolbar-kit');
  const toolbar = stage.locator('.j-adaptive-stage');
  const widthControl = stage.getByRole('slider', { name: 'Toolbar width' });
  for (const width of [390, 320, 1200]) {
    await page.setViewportSize({ ...viewport, width });
    await widthControl.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const host = document.querySelector('.j-adaptive-stage');
      return host && Number(document.querySelector('.j-slider-track').getAttribute('aria-valuemax')) === Math.min(300, host.clientWidth);
    });
    const max = await toolbar.evaluate(el => Math.min(el.clientWidth, 300));
    assert.equal(await widthControl.getAttribute('aria-valuenow'), String(max));
    assert.ok(await toolbar.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const rail = await widthControl.boundingBox();
    await page.mouse.move(rail.x + rail.width * .25, rail.y + rail.height / 2);
    await page.mouse.down();
    assert.ok(Number(await widthControl.getAttribute('aria-valuenow')) < max);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await widthControl.getAttribute('aria-valuenow'), String(max));
  }
  await widthControl.press('Home');
  await widthControl.press('ArrowRight');
  assert.equal(await widthControl.getAttribute('aria-valuetext'), '181 pixels');
  assert.equal(await toolbar.evaluate(el => el.firstElementChild.offsetWidth), 181);
  await page.setViewportSize(viewport);

  await visit('agent-plan-checklist');
  const advance = action('Advance Next Step');
  for (let step = 0; step < 3; step++) await advance.click();
  const reset = action('Reset');
  const width = (await reset.boundingBox()).width;
  await advance.dblclick();
  await stage.getByText('4/4 complete', { exact: true }).waitFor();
  assert.equal((await reset.boundingBox()).width, width);
  await reset.click();
  assert.ok(await advance.evaluate(el => el === document.activeElement));

  await visit('agent-memory-store');
  const remember = action('Remember Rule');
  const rule = stage.getByRole('textbox', { name: 'New memory rule' });
  await rule.waitFor();
  const list = stage.locator('[data-memory]');
  const original = await list.count();
  assert.ok(await remember.isDisabled());
  await action('Use example').click();
  assert.ok((await rule.inputValue()).trim());
  assert.equal(await list.count(), original);
  await rule.fill('  ');
  await rule.press('Enter');
  assert.equal(await list.count(), original);
  await rule.fill('Review the transfer amount');
  await remember.click();
  await list.getByText('Review the transfer amount', { exact: true }).waitFor();
  assert.equal(await list.count(), original + 1);

  await visit('data-grid');
  const cell = stage.locator('[data-quota="r2"]');
  await cell.click();
  const cap = stage.getByRole('spinbutton', { name: 'Edit RPS Cap' });
  await cap.fill('25000');
  assert.ok(await cap.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Leading digit was hidden');
  await cap.press('Enter');
  assert.match(await cell.getAttribute('aria-label'), /25000$/);
  await cell.click();
  await cap.fill('0');
  await cap.press('Enter');
  assert.equal(await cap.getAttribute('aria-invalid'), 'true');
  assert.equal(await cap.inputValue(), '0');
  await cap.press('Escape');
  assert.match(await cell.getAttribute('aria-label'), /25000$/);

  await visit('rich-text-editor');
  const field = stage.getByRole('textbox', { name: 'Markdown draft' });
  const text = Array.from({ length: 12 }, (_, i) => '## Part ' + (i + 1) + '\n' + 'A note about contrast. '.repeat(6)).join('\n\n');
  await field.fill(text);
  const position = () => field.evaluate(el => [el.selectionStart, el.selectionEnd, el.selectionDirection, el.scrollTop]);
  await field.evaluate(el => {
    el.setSelectionRange(el.value.length - 1, el.value.length, 'backward');
    el.scrollTop = el.scrollHeight;
  });
  const before = await position();
  assert.ok(before[3] > 0);
  const height = (await stage.locator('.j-wc-editor').boundingBox()).height;
  await stage.locator('.j-wc-head').getByText('Preview', { exact: true }).click();
  const preview = stage.getByRole('tabpanel', { name: 'Markdown preview' });
  assert.ok(await preview.evaluate(el => el.scrollTop + el.clientHeight >= el.scrollHeight - 2));
  assert.equal((await stage.locator('.j-wc-editor').boundingBox()).height, height);
  await stage.locator('.j-wc-head').getByText('Write', { exact: true }).click();
  assert.deepEqual(await position(), before);
}

async function checkContentRoles(page, origin) {
  await page.goto(origin + '#/docs/theming-tokens');
  const preview = page.locator('.site-style-preview');
  const choose = name => preview.getByRole('tab', { name, exact: true }).click();
  const layout = name => preview.getByRole('button', { name, exact: true }).click();
  const fontSize = selector => preview.locator(selector).evaluate(el => getComputedStyle(el).fontSize);
  const memory = preview.getByRole('slider', { name: 'Memory' });
  await memory.press('ArrowRight');
  await layout('H5');
  assert.equal(await memory.getAttribute('aria-valuetext'), '2304 MB');
  assert.equal(await fontSize('.j-slider-value'), '24px');
  assert.equal(await fontSize('.j-slider-unit'), '14px');
  // Hint and reference share a default size but must remain independent.
  await preview.locator('.j-slider').evaluate(el =>
    el.style.setProperty('--juice-content-hint-font', 'var(--juice-type-body)'));
  assert.equal(await fontSize('.j-slider-description'), '16px');
  assert.equal(await fontSize('.j-slider-limits'), '13px');
  await choose('State Button');
  assert.equal(await fontSize('.j-state-amount'), '24px');
  const h5Amount = parseFloat(await fontSize('.j-state-amount .j-rolling-num'));
  assert.ok(h5Amount > 24);
  await preview.getByRole('button', { name: 'Send Transfer' }).click();
  await layout('Web');
  assert.equal(await fontSize('.j-state-amount'), '28px');
  assert.ok(parseFloat(await fontSize('.j-state-amount .j-rolling-num')) > h5Amount);
  await preview.locator('.j-state-card').evaluate(el => el.style.setProperty('--juice-feature-value-size', '1em'));
  assert.equal(await fontSize('.j-state-amount .j-rolling-num'), '28px');
  await preview.getByRole('button', { name: 'Confirm $320.00' }).press('Escape');
  await preview.getByRole('button', { name: 'Send Transfer' }).waitFor();
  await choose('Timeline');
  const feedback = preview.getByRole('button', { name: /Read feedback/ });
  await feedback.click();
  await layout('Mobile');
  assert.equal(await feedback.getAttribute('aria-expanded'), 'true');
  await choose('Slider');
  assert.equal(await memory.getAttribute('aria-valuetext'), '2304 MB');
}

async function checkSlider(page, origin, vue = false) {
  await page.goto(origin + '#/components/range-number-kit' + (vue ? '?framework=vue' : ''));
  if (vue) await page.locator('[data-framework="vue"] .j-slider-track').waitFor();
  const track = page.getByRole('slider', { name: 'Memory', exact: true });
  await track.scrollIntoViewIfNeeded();
  const thumb = track.locator('.j-slider-thumb');
  const center = () => thumb.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.x + rect.width / 2;
  });
  const memory = async expected => {
    assert.equal(await track.getAttribute('aria-valuetext'), expected + ' MB');
    assert.equal(await page.evaluate(() => window.__juiceAgent.snapshot()['range-number-kit'].state.memory), expected);
  };
  const rail = await track.boundingBox();
  assert.ok(rail.height >= 44);
  const initial = await center();
  assert.deepEqual(await page.evaluate(() => {
    const agent = window.__juiceAgent;
    return [agent.act('range-number-kit', 'setMemory', '4096'), agent.act('range-number-kit', 'setInstances', NaN)];
  }), [false, false]);
  const x = initial + 7;
  const y = rail.y + rail.height / 2;
  await page.touchscreen.tap(x, y);
  await memory(2048);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await memory(2048);
  // Ruler follows physical travel between stops. Crossing the midpoint by
  // less than a pixel cannot repeatedly flip the reading (or chirp).
  const moveBySteps = n => page.mouse.move(x + n * rail.width / 30, y);
  const tickHeights = () => track.locator('.j-slider-ticks i').evaluateAll(marks =>
    marks.slice(6, 8).map(mark => mark.getBoundingClientRect().height));
  await moveBySteps(.48);
  const [left, right] = await tickHeights();
  assert.ok(left > 8 && right > 8 && Math.abs(left - right) < 1);
  await moveBySteps(.54);
  await memory(2048);
  await moveBySteps(.78);
  await memory(2304);
  await moveBySteps(.46);
  await memory(2304);
  await moveBySteps(.22);
  await memory(2048);
  for (const dx of [41, 82, 16]) {
    await page.mouse.move(x + dx, y);
    assert.ok(Math.abs(await center() - initial - dx) < 1, 'The thumb slipped under the pointer');
  }
  const mark = track.locator('.j-slider-ticks .j-slider-origin').first();
  const waitForMark = () => page.waitForFunction(() =>
    getComputedStyle(document.querySelector('.j-slider-origin')).opacity === '1');
  const checkFade = async () => {
    const samples = await mark.evaluate(async el => {
      const samples = [];
      for (let i = 0; i < 60; i++) {
        const opacity = Number(getComputedStyle(el).opacity);
        const rect = el.getBoundingClientRect();
        samples.push({ opacity, x: rect.x + rect.width / 2, bottom: rect.bottom });
        if (!opacity) break;
        await new Promise(requestAnimationFrame);
      }
      return samples;
    });
    assert.ok(samples.some(s => s.opacity > 0 && s.opacity < 1), 'Slider origin disappeared in one frame');
    assert.equal(samples.at(-1).opacity, 0);
    assert.ok(samples.every(s => Math.abs(s.x - samples[0].x) < .01 &&
      Math.abs(s.bottom - samples[0].bottom) < .01), 'Slider origin moved while fading');
  };
  // The origin grows from the ruler baseline only once the thumb is clear.
  await moveBySteps(4);
  await waitForMark();
  const referenceBox = await mark.boundingBox();
  const cap = await mark.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return { width: parseFloat(style.width), height: parseFloat(style.height) };
  });
  assert.ok(cap.width >= 3 * referenceBox.width && cap.height === cap.width,
    'The origin must be distinguishable from regular ruler ticks');
  const startTick = await track.locator('.j-slider-ticks i').nth(6).boundingBox();
  assert.ok(Math.abs(referenceBox.x + referenceBox.width / 2 - initial) < 1);
  assert.ok(Math.abs(referenceBox.y + referenceBox.height - startTick.y - startTick.height) < 1);
  assert.ok(referenceBox.height > startTick.height && referenceBox.height < 13);
  await moveBySteps(0);
  assert.equal(await mark.evaluate(el => el.getBoundingClientRect().height), 0);
  await moveBySteps(-4);
  assert.deepEqual(await mark.boundingBox(), referenceBox);
  // The final reading can be reached before the pointer reaches the end pixel.
  await moveBySteps(23.85);
  await checkFade();
  await memory(8192);
  await moveBySteps(4);
  await waitForMark();
  await moveBySteps(-5.85);
  await checkFade();
  await memory(512);
  await page.mouse.move(x + 82, y);
  await waitForMark();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await checkFade();
  await memory(2048);
  assert.equal(await track.getAttribute('data-held'), null);

  // Cross the thousands boundary in both directions. A live readout must
  // keep the unit still and retarget the reels without queuing old values.
  const readout = page.locator('.j-slider-value');
  const reading = readout.locator('.j-rolling-step');
  const unit = readout.locator('.j-slider-unit');
  const unitBox = await unit.boundingBox();
  const settle = () => readout.evaluate(el =>
    Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)));
  await track.press('Home');
  await track.press('ArrowRight');
  await settle();
  await memory(768);
  assert.equal(await reading.textContent(), '768');
  assert.deepEqual(await unit.boundingBox(), unitBox);
  await track.press('ArrowRight');
  await memory(1024);
  const verifyReading = expected => reading.evaluate((face, expected) => {
    const style = getComputedStyle(face);
    const frame = new DOMMatrix(style.transform);
    return face.textContent === expected && face.childElementCount === 0 &&
      style.opacity === '1' && frame.m22 === 1 && Math.abs(frame.m42) <= 1;
  }, String(expected));
  assert.ok(await verifyReading(1024), 'Carry mixed old and new digits or clipped the reading');
  await track.press('ArrowLeft');
  assert.ok(await verifyReading(768));
  await track.press('ArrowRight');
  assert.ok(await verifyReading(1024));
  await settle();
  assert.equal(await reading.textContent(), '1024');
  assert.deepEqual(await unit.boundingBox(), unitBox);
  assert.equal(await readout.locator('.j-rolling-num').evaluate(el =>
    el.getAttribute('aria-label') ?? el.querySelector('.j-sr-only')?.textContent), '1024');

  // Hold the same frame across automation calls so the hit test catches
  // the traveling thumb even on a busy runner.
  await track.press('End');
  await track.evaluate(el => {
    const travel = el.getAnimations().find(a => a.transitionProperty === '--j-slider-position');
    travel.pause();
    travel.currentTime = 40;
  });
  const caught = await center();
  await page.mouse.move(caught, y);
  await page.mouse.down();
  await memory(8192);
  await page.mouse.move(caught - 3, y);
  assert.ok(Math.abs(await center() - caught + 3) < 1, 'Re-grab jumped to the destination');
  await page.mouse.up();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.click(rail.x + rail.width / 2, y);
  await memory(4352);
  await track.press('End');
  await memory(8192);
  await track.press('Home');
  await track.press('ArrowRight');
  await memory(768);
  assert.equal(await readout.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  assert.equal(await track.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  const touch = await page.context().newCDPSession(page);
  const finger = (type, left) => touch.send('Input.dispatchTouchEvent', {
    type, touchPoints: left === undefined ? [] : [{ x: left, y }],
  });
  await finger('touchStart', await center());
  await finger('touchMove', rail.x + rail.width / 2);
  await page.waitForFunction(() => document.querySelector('.j-slider-track')?.ariaValueNow === '4352');
  await finger('touchCancel');
  await memory(768);
  await touch.detach();
  // A tap on a nearby ruler mark must not be swallowed by thumb slop.
  for (const offset of [-2, -1, 1, 2]) {
    await track.press('Home');
    for (let i = 0; i < 6; i++) await track.press('ArrowRight');
    await page.touchscreen.tap(rail.x + (6 + offset) * rail.width / 30, y + 26);
    await memory(2048 + offset * 256);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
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

  await visit('input-button-group');
  const environment = page.getByRole('group', { name: 'Environment', exact: true });
  await environment.getByRole('button', { name: 'Test' }).press('ArrowRight');
  assert.ok(await environment.getByRole('button', { name: 'Live' })
    .evaluate(el => el === document.activeElement && el.getAttribute('aria-pressed') === 'true'));
  const format = page.locator('.j-app-split .j-select-trigger');
  await format.click();
  assert.equal(await format.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.matches('.j-app-split .j-select-trigger[aria-expanded="false"]'));
  assert.equal(await environment.getByRole('button', { name: 'Live' }).getAttribute('aria-pressed'), 'true');

  await visit('sortable-list');
  const layout = page.getByRole('group', { name: 'Queue layout' });
  await layout.getByRole('button', { name: 'List' }).press('ArrowRight');
  assert.equal(await page.locator('.j-app-lanes[data-mode="board"] [data-task-lane]').count(), 2);
  await layout.getByRole('button', { name: 'Board' }).press('ArrowLeft');
  await page.locator('.j-app-lanes[data-mode="list"]').waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('.j-app-task')].every(row =>
    !row.getAnimations().some(animation => animation.playState === 'running')));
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
  await checkMobilePreview(browser, origin);
  await page.goto(origin);
  await checkSampler(page);
  await checkHomeComponents(page);
  await checkCopyFeedback(page);
  await checkSearch(page);
  await checkSlots(page, origin);
  await checkSheet(page, origin);
  await checkFeedback(page, origin);
  await checkToastLayout(page, origin);
  await checkRecovery(page, origin);
  await checkContentRoles(page, origin);
  await checkVisualLanguage(page, origin);
  await checkElements(page, origin);
  await checkSlider(page, origin);
  await checkSlider(page, origin, true);
  await checkContinuity(page, origin);
  await checkRefreshedCards(page, origin);
  await checkWorkspaceCards(page, origin);
  await checkLibrary(page, origin);
  assert.deepEqual(errors, []);
  console.log('Homepage, motion lab, copy feedback, search, time slot, sheet, visual language, basic elements, slider, action feedback and component continuity checks passed.');
} finally {
  await browser?.close();
  await server.close();
}
