import { describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JHoldToConfirm, JProgressButton, JReactionBar, JReactionButton } from '../src/delight.ts';

const render = (node: VNode) => renderToString(createSSRApp({ render: () => node }));

describe('Vue release actions', () => {
  it('honors controlled votes, including false, and exposes the count', async () => {
    const html = await render(h(JReactionButton, { label: '有帮助', baseCount: 9, modelValue: true }));
    expect(html).toContain('aria-label="有帮助 10"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('>10</span>');
    const off = await render(h(JReactionButton, { defaultPressed: true, modelValue: false, baseCount: -2 }));
    expect(off).toContain('aria-pressed="false"');
    expect(off).toContain('>0</span>');
  });

  it('shows the selected item even when it starts in the picker', async () => {
    const html = await render(h(JReactionBar, { modelValue: ['spark'], defaultOpen: true, disabled: true }));
    expect(html).toContain('aria-label="Brilliant 1"');
    expect(html).toContain('aria-expanded="false"');
    expect(html.match(/<button /g)).toHaveLength(4);
    expect(html).not.toContain('class="j-delight-picker"');
  });

  it('does not offer undo when the caller opts out', async () => {
    const html = await render(h(JHoldToConfirm, { modelValue: true, allowUndo: false }));
    expect(html).toContain('data-phase="confirmed"');
    expect(html).toContain('data-variant="primary"');
    expect(await render(h(JHoldToConfirm, { variant: 'secondary' }))).toContain('data-variant="secondary"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('j-delight-undo');
  });

  it('keeps a full bar pending and omits the value when the duration is unknown', async () => {
    const onStart = vi.fn();
    const html = await render(h(JProgressButton, { status: 'pending', progress: 120, onStart, onCancel: vi.fn() }));
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toContain('aria-label="Cancel export"');
    expect(onStart).not.toHaveBeenCalled();
    const unknown = await render(h(JProgressButton, { status: 'pending', progress: null, onStart }));
    expect(unknown).toContain('role="progressbar"');
    expect(unknown).not.toContain('aria-valuenow');
  });
});
