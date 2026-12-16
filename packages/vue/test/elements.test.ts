import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it } from 'vitest';
import { JButton, JProgress, JRollingNumber, JStateButton, JSwitch } from '../src/index.ts';

const render = (node: VNode) => renderToString(createSSRApp({ render: () => node }));

it('supports indeterminate progress, partial failures and verification', async () => {
  const unknown = await render(h(JProgress, { label: '导出', value: null, indeterminateLabel: '准备中' }));
  expect(unknown).toContain('aria-label="导出"');
  expect(unknown).toContain('aria-valuetext="准备中"');
  expect(unknown).not.toContain('aria-valuenow');
  const failed = await render(h(JProgress, { value: 32, max: 64, status: 'error', label: 'Import' }));
  expect(failed).toContain('aria-valuenow="32"');
  expect(failed).toContain('aria-valuetext="Failed · 50%"');
  const pending = await render(h(JProgress, { value: 100, compact: true, status: 'active', label: 'Import' }));
  expect(pending).not.toContain('data-complete');
  expect(pending).toContain('role="progressbar"');
});

it('preserves reserved places and button icon slots', async () => {
  const reading = await render(h(JRollingNumber, { value: 999, motion: 'step', reserveDigits: 4 }));
  expect(reading).toContain('aria-label="999"');
  expect(reading).toContain('data-reserve="0,999"');
  const button = await render(h(JButton, { loading: true }, { default: () => 'Save', trailing: () => h('i') }));
  expect(button).toContain('data-has-trailing="true"');
  expect(button).toContain('aria-busy="true"');
});

it('keeps public part selectors and positions aligned with the React adapter', async () => {
  expect(await render(h(JSwitch, { checked: true }))).toContain('data-part="thumb"');
  expect(await render(h(JButton, null, () => 'Next'))).toContain('data-part="content"');
  for (const compact of [true, false]) {
    const known = await render(h(JProgress, { compact, value: 32, max: 64, label: 'Import' }));
    expect(known).toContain('data-part="track"');
    expect(known).toContain('data-part="fill"');
    expect(known).toContain('--juice-position:50%');
    const unknown = await render(h(JProgress, { compact, value: null, label: 'Import' }));
    expect(unknown).not.toContain('--juice-position:');
  }
  const card = await render(h(JStateButton, { stage: 'confirming', amount: NaN }));
  for (const part of ['amount', 'action', 'label', 'recipient', 'cancel']) {
    expect(card).toContain('data-part="' + part + '"');
  }
  expect(card).toContain('Amount unavailable');
  expect(card).toContain('aria-disabled="true"');
  expect(card).not.toContain('Confirm $0');
});
