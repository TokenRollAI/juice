import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { JQuickActions, type QuickAction } from '../src/actions.ts';

const commands: readonly QuickAction[] = Object.freeze([
  { id: 'share', label: '分享', disabled: true },
  { id: 'save', label: '收藏', pressed: true, icon: h('svg', { 'data-icon': 'save' }) },
  { id: 'copy', label: '复制' },
]);

describe('JQuickActions', () => {
  it('respects controlled collapse and keeps hidden actions out of the tab order', async () => {
    const html = await renderToString(createSSRApp({
      render: () => h(JQuickActions, { actions: commands, open: false, defaultOpen: true }),
    }));
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/role="toolbar"[^>]* hidden/);
    expect(html.match(/tabindex="-1"/g)).toHaveLength(3);
  });

  it('renders h() icons and starts keyboard navigation at the first enabled command', async () => {
    const html = await renderToString(createSSRApp({
      render: () => h(JQuickActions, { actions: commands, id: 'brief', label: '简报操作', open: true }),
    }));
    expect(html).toContain('aria-controls="brief-toolbar"');
    expect(html).toContain('id="brief-toolbar"');
    expect(html.match(/aria-label="简报操作"/g)).toHaveLength(2);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toMatch(/data-command="save"[^>]*tabindex="0"/);
    expect(html.match(/aria-pressed=/g)).toHaveLength(1);
    expect(html).toContain('data-icon="save"');
  });

  it('offers scoped icons and disables empty action sets', async () => {
    const html = await renderToString(createSSRApp({
      render: () => h(JQuickActions, { actions: commands, defaultOpen: true }, {
        icon: ({ action }: { action: QuickAction }) => h('span', { 'data-slot': action.id }),
      }),
    }));
    expect(html).toContain('data-slot="save"');
    expect(html).not.toContain('data-icon="save"');
    const empty = await renderToString(createSSRApp({
      render: () => h(JQuickActions, { actions: [], defaultOpen: true }),
    }));
    expect(empty).toContain('aria-expanded="false"');
    expect(empty).toMatch(/<button [^>]* disabled/);
  });
});
