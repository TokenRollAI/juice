import { describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JToastStack, type ToastStackItem } from '../src/toasts.ts';

const notices: readonly ToastStackItem[] = Object.freeze([
  { id: 'first', title: 'Saved settings', tone: 'ok' },
  { id: 'middle', title: 'Retry upload', tone: 'danger', action: 'Retry' },
  { id: 'last', title: 'Archived draft', detail: 'Release notes', action: 'Restore' },
]);

function render(props: InstanceType<typeof JToastStack>['$props'] = {}) {
  return renderToString(createSSRApp({ render: () => h(JToastStack, props) }));
}

describe('JToastStack', () => {
  it('renders one interactive message and two decorative layers in the demo', async () => {
    const html = await render();
    expect(html).toContain('j-toast-stage');
    expect(html).toContain('aria-expanded="false"');
    expect(html.match(/role="listitem"/g)).toHaveLength(1);
    expect(html).toContain('data-depth="2"');
    expect(html).toContain('role="status"');
  });

  it('exposes all expanded actions in newest-first order without running them', async () => {
    const onAction = vi.fn();
    const html = await render({ items: notices, expanded: true, onAction });
    expect(html.indexOf('Archived draft')).toBeLessThan(html.indexOf('Retry upload'));
    expect(html.indexOf('Retry upload')).toBeLessThan(html.indexOf('Saved settings'));
    expect(html.match(/<button [^>]*data-action\b/g)).toHaveLength(2);
    expect(html.match(/<button [^>]*data-close\b/g)).toHaveLength(3);
    expect(html).not.toContain('Archive draft');
    expect(onAction).not.toHaveBeenCalled();
  });

  it('renders no default actions for an explicitly empty queue', async () => {
    const html = await render({ items: [], defaultItems: notices });
    expect(html).not.toContain('<button');
    expect(html).not.toContain('role="listitem"');
    expect(html).not.toContain('Release notes');
  });

  it('supports translated dismiss labels, explicit collapse and no swipe', async () => {
    const html = await render({
      defaultItems: notices, defaultExpanded: true, expanded: false, swipe: false,
      labels: { region: '提醒', dismiss: '关闭' },
    });
    expect(html).toContain('aria-label="关闭 Archived draft"');
    expect(html).toContain('aria-label="提醒"');
    expect(html).not.toContain('data-swipe');
    expect(html).not.toContain('data-action');
    expect(html).not.toContain('Saved settings');
  });
});
