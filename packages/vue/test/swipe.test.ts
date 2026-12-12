import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { JSwipeCard, JSwipeRow, type SwipeCardProps } from '../src/swipe.ts';

const items = Object.freeze([
  { id: 'first', title: 'Changes to the editor' },
  { id: 'second', title: 'Search shortcuts' },
]);
const card = (props: SwipeCardProps) => renderToString(createSSRApp(() => h(JSwipeCard, props)));
const row = (onSelect: () => void) => renderToString(createSSRApp(() =>
  h(JSwipeRow, { label: 'Article', startAction: { label: 'Pin', onSelect } }, () =>
    h('a', { href: '#detail' }, 'Open')),
));

describe('JSwipeCard and JSwipeRow', () => {
  it('starts with four visible reveal controls and no hidden confirmation buttons', async () => {
    const html = await card({});
    expect(html).toContain('id="swipe-card"');
    expect(html.match(/<button/g)).toHaveLength(4);
    expect(html.match(/aria-label="Reveal approve action"/g)).toHaveLength(2);
    expect(html.match(/aria-label="Reveal archive action"/g)).toHaveLength(2);
    expect(html).not.toContain('aria-label="Approve"');
    expect(html).not.toContain('aria-label="Archive"');
    expect(html.match(/type="button"/g)).toHaveLength(4);
  });

  it('accepts one controlled reveal, and an explicit null overrides the initial reveal', async () => {
    const initial = { id: 'second', side: 'end' as const };
    const revealed = await card({ items, open: initial });
    expect(revealed.match(/data-open=/g)).toHaveLength(1);
    expect(revealed).toContain('data-open="end"');
    expect(revealed).toContain('aria-label="Archive"');
    expect(revealed).toContain('aria-label="Close actions"');
    const closed = await card({ items, defaultOpen: initial, open: null });
    expect(closed).not.toContain('data-open=');
    expect(closed).not.toContain('id="swipe-card"');
  });

  it('ignores stale reveals for completed rows and supports labels and disabled undo', async () => {
    const html = await card({
      items: [{ id: 'done', title: '正文', status: 'approved' }],
      defaultOpen: { id: 'done', side: 'start' }, allowUndo: false,
      labels: { heading: '复核', approved: '已通过', remaining: n => '待处理 ' + n },
    });
    expect(html).toContain('已通过');
    expect(html).toContain('待处理 0');
    expect(html).not.toContain('data-open=');
    expect(html).not.toContain('<button');
    expect(await card({ items: [], labels: { empty: '已处理全部' } })).toContain('已处理全部');
  });

  it('supports a custom one-sided action and leaves child links intact', async () => {
    const action = vi.fn();
    const html = await row(action);
    expect(html).toContain('href="#detail"');
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Reveal pin action"');
    expect(action).not.toHaveBeenCalled();
  });
});
