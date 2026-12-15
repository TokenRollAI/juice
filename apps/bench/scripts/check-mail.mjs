// Exercise a cold production page. A different example must not have to load
// Motion features before mail can display a newly mounted row or reader.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: mobile ? 390 : 1440, height: 880 },
      hasTouch: mobile,
      reducedMotion: 'no-preference',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.setDefaultTimeout(6000);
    await page.goto(server.resolvedUrls.local[0] + '#mail');
    const demo = page.locator('#mail');
    const selected = name => demo.getByRole('tab', { name, selected: true });
    const active = demo.getByRole('tabpanel');
    const button = name => active.getByRole('button', { name });
    const row = active.locator('[data-letter="sicily"]');
    // A node stuck on its first animation frame can still have text and a
    // nonempty bounding box. Check painted rows in both directions.
    async function checkFolder(name, count) {
      await active.getByRole('group', { name: name + ' messages' }).waitFor();
      await page.waitForFunction(expected => {
        const rows = document.querySelectorAll('#mail [role="tabpanel"]:not([hidden]) .mail-entry:not([inert])');
        return rows.length === expected && [...rows].every(el =>
          el.offsetHeight > 0 && Number(getComputedStyle(el).opacity) > 0.99,
        );
      }, count);
    }
    async function checkSearch(targetSize) {
      const input = active.getByRole('textbox', { name: 'Search mail' });
      const clear = button('Clear Search mail');
      await input.fill('sol');
      await checkFolder('Inbox', 1);
      await clear.scrollIntoViewIfNeeded();
      const target = await clear.boundingBox();
      assert.ok(target.width >= targetSize && target.height >= targetSize);
      if (!mobile) {
        // Compare the actual top edge above the × with and without hover.
        // A full-size button can cover this ring without changing any layout.
        const field = await active.locator('.mail-search .j-input-box').boundingBox();
        const clip = { x: Math.round(target.x + target.width / 2) - 5, y: Math.ceil(field.y), width: 10, height: 1 };
        const edge = () => page.screenshot({ clip, animations: 'disabled' });
        await page.mouse.move(0, 0);
        const focused = await edge();
        await clear.hover();
        assert.deepEqual(await edge(), focused, 'Clear button obscured the search focus ring');
        await input.press('Tab');
        assert.ok(await clear.evaluate(el => {
          const style = getComputedStyle(el);
          return el.matches(':focus-visible') && style.outlineStyle !== 'none' &&
            parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth) < 0;
        }), 'The clear button needs its own visible, inset keyboard focus');
        await page.keyboard.press('Enter');
      } else {
        // The inset around the visible button still belongs to the touch target.
        await input.evaluate(el => {
          el.addEventListener('blur', () => { el.dataset.blurred = 'true'; }, { once: true });
        });
        await page.touchscreen.tap(target.x + 2, target.y + target.height / 2);
        assert.equal(await input.getAttribute('data-blurred'), null, 'Clearing triggered validation on the old value');
      }
      assert.equal(await input.inputValue(), '');
      assert.ok(await input.evaluate(el => el === document.activeElement));
      await checkFolder('Inbox', 8);
    }
    await selected(mobile ? 'Mobile' : 'Web').waitFor();
    await checkFolder('Inbox', 8);

    if (!mobile) {
      const folders = active.getByRole('navigation', { name: 'Mailboxes' });
      for (let i = 0; i < 2; i++) {
        await folders.getByRole('button', { name: 'Archive', exact: true }).click();
        await checkFolder('Archive', 1);
        await folders.getByRole('button', { name: /^Inbox/ }).click();
        await checkFolder('Inbox', 8);
      }
      await checkSearch(36);
      await button('Star message').click();
      await selected('Web').press('ArrowRight');
      await selected('Mobile').waitFor();
      assert.match(await row.getAttribute('aria-label'), /Starred/);
    }

    await checkSearch(44);
    await (mobile ? row.tap() : row.click());
    await page.waitForFunction(() => {
      const pane = document.querySelector('#mail [role="tabpanel"]:not([hidden]) .mail-pane:not([inert])');
      return pane && pane.offsetHeight > 0 && Number(getComputedStyle(pane).opacity) > 0.99;
    });
    await button('Back to list').click();
    await button(/^Mailboxes/).click();
    await page.getByRole('menuitem', { name: /^Archive/ }).click();
    await checkFolder('Archive', 1);
    await button(/^Mailboxes/).click();
    await page.getByRole('menuitem', { name: /^Inbox/ }).click();
    await checkFolder('Inbox', 8);
    // Keep the last message reachable through two overlapping transitions.
    await row.press('End');
    const last = active.locator('.mail-row').last();
    const id = await last.getAttribute('data-letter');
    await page.keyboard.press('Enter');
    await button('Archive message').press('Enter');
    await active.locator('.mail-undo:focus').waitFor();
    await page.keyboard.press('Enter');
    await checkFolder('Inbox', 8);
    await page.waitForFunction(letter => {
      const row = document.activeElement;
      const list = row.closest('.mail-rows');
      if (!list || row.dataset.letter !== letter) return false;
      const bounds = row.getBoundingClientRect();
      const viewport = list.getBoundingClientRect();
      return bounds.top >= viewport.top - 1 && bounds.bottom <= viewport.bottom + 1;
    }, id);
    assert.equal(await active.count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Juice Mail folder navigation, device tabs, search and reader passed.');
} finally {
  await browser?.close();
  await server.close();
}
