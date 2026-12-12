import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ToastStack, type ToastStackItem } from '../src/components-toasts.tsx';

const notices: readonly ToastStackItem[] = Object.freeze([
  { id: 'first', title: 'Saved settings', tone: 'ok' },
  { id: 'middle', title: 'Retry upload', tone: 'danger', action: 'Retry' },
  { id: 'last', title: 'Archived draft', detail: 'Release notes', action: 'Restore' },
]);

describe('ToastStack', () => {
  it('renders a single interactive notification above the back plates', () => {
    const html = renderToStaticMarkup(<ToastStack />);
    expect(html).toContain('j-toast-stage');
    expect(html).toContain('aria-expanded="false"');
    expect(html.match(/role="listitem"/g)).toHaveLength(1);
    expect(html).toContain('data-depth="2"');
    expect(html).toContain('role="status"');
  });

  it('accepts immutable data, keeps newest first and omits demo actions', () => {
    const run = vi.fn();
    const html = renderToStaticMarkup(<ToastStack items={notices} onAction={run} expanded />);
    expect(html.indexOf('Archived draft')).toBeLessThan(html.indexOf('Retry upload'));
    expect(html.indexOf('Retry upload')).toBeLessThan(html.indexOf('Saved settings'));
    expect(html.match(/data-action=/g)).toHaveLength(2);
    expect(html.match(/data-close=/g)).toHaveLength(3);
    expect(html).not.toContain('Archive draft');
    expect(run).not.toHaveBeenCalled();
  });

  it('never substitutes sample data for an empty host queue', () => {
    const html = renderToStaticMarkup(<ToastStack items={[]} defaultItems={notices} />);
    expect(html).not.toContain('<button');
    expect(html).not.toContain('role="listitem"');
    expect(html).not.toContain('Release notes');
  });

  it('does not offer an unhandled action and respects explicit collapse', () => {
    const html = renderToStaticMarkup(
      <ToastStack defaultItems={notices} expanded={false} defaultExpanded swipe={false}
        labels={{ dismiss: '关闭', region: '提醒' }} />,
    );
    expect(html).toContain('aria-label="关闭 Archived draft"');
    expect(html).toContain('aria-label="提醒"');
    expect(html).not.toContain('data-swipe');
    expect(html).not.toContain('data-action');
    expect(html).not.toContain('Saved settings');
  });
});
