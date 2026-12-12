import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { QuickActions, type QuickAction } from '../src/components-actions.tsx';

const commands: readonly QuickAction[] = Object.freeze([
  { id: 'share', label: '分享', disabled: true },
  { id: 'save', label: '收藏', pressed: true, icon: <svg data-icon="save" /> },
  { id: 'copy', label: '复制' },
]);

describe('QuickActions', () => {
  it('starts collapsed and keeps hidden controls out of the tab sequence', () => {
    const html = renderToStaticMarkup(<QuickActions actions={commands} onAction={vi.fn()} defaultOpen open={false} />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/role="toolbar"[^>]*hidden=""/);
    expect(html.match(/tabindex="-1"/gi)).toHaveLength(3);
  });

  it('names the toolbar, skips disabled commands and preserves toggle semantics', () => {
    const onAction = vi.fn();
    const html = renderToStaticMarkup(
      <QuickActions id="brief" label="简报操作" actions={commands} onAction={onAction} open side="top" />,
    );
    expect(html).toContain('aria-controls="brief-toolbar"');
    expect(html).toContain('id="brief-toolbar"');
    expect(html.match(/aria-label="简报操作"/g)).toHaveLength(2);
    expect(html.match(/tabindex="0"/gi)).toHaveLength(1);
    expect(html).toMatch(/data-command="save"[^>]*tabindex="0"/i);
    expect(html.match(/aria-pressed=/g)).toHaveLength(1);
    expect(html).toContain('data-icon="save"');
    expect(html).toContain('data-side="top"');
    expect(onAction).not.toHaveBeenCalled();
  });

  it('disables the entry when all actions are unavailable', () => {
    for (const actions of [[], commands.slice(0, 1)]) {
      const html = renderToStaticMarkup(<QuickActions actions={actions} onAction={vi.fn()} defaultOpen />);
      expect(html).toContain('aria-expanded="false"');
      expect(html).toMatch(/<button [^>]*disabled=""/);
    }
  });
});
