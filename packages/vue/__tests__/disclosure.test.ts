import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { JAccordion, JProvider, JTabs } from '../src/index.ts';

function item(value: string, disabled = false) {
  return h(JAccordion.Item, { value, disabled }, () => [
    h(JAccordion.Header, null, () => h(JAccordion.Trigger, null, () => value)),
    h(JAccordion.Panel, { class: 'answer' }, () => h('input', { value })),
  ]);
}

function tabList() {
  return h(JTabs.List, { 'aria-label': 'View', variant: 'line' }, () => [
    h(JTabs.Trigger, { value: 'a/b' }, () => 'Read'),
    h(JTabs.Trigger, { value: 'c', disabled: true }, () => 'Disabled'),
    h(JTabs.Trigger, { value: 'd' }, () => 'Other'),
  ]);
}

describe('JAccordion and JTabs', () => {
  it('renders a locked single selection with retained closed contents and heading links', async () => {
    const html = await renderToString(h(JAccordion.Root, { id: 'faq', modelValue: 'a/b', defaultValue: 'c' },
      () => [item('a/b'), item('c')]));
    expect(html).toContain('aria-controls="faq-a%2Fb-panel"');
    expect(html).toContain('aria-labelledby="faq-a%2Fb-trigger"');
    expect(html).toMatch(/aria-expanded="true"[^>]*aria-disabled="true"/);
    expect(html).toContain('class="j-acc-body answer"');
    expect(html.match(/j-reveal-arrow/g)).toHaveLength(2);
    expect(html.match(/aria-hidden="true" inert[^>]*data-open="false"/g)).toHaveLength(1);
    expect(html).toContain('value="c"');
  });

  it('honors multiple controlled values, disabled items and inherited motion policy', async () => {
    const html = await renderToString(h(JProvider, { animate: false }, () =>
      h(JAccordion, { type: 'multiple', modelValue: ['one', 'three'], defaultValue: ['two'] },
        () => [item('one'), item('two', true), item('three')])));
    expect(html.match(/data-animate="off"/g)).toHaveLength(2);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(2);
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(1);
    expect(html).toMatch(/<button[^>]* disabled[^>]*aria-disabled="true"/);
    expect(html).toContain('value="two"');
  });

  it('renders the selected tab on the server and allows per-panel overrides', async () => {
    const html = await renderToString(h(JTabs.Root, {
      id: 'docs', modelValue: 'a/b', defaultValue: 'c', keepMounted: true, orientation: 'vertical',
    }, () => [
      tabList(),
      h(JTabs.Panel, { value: 'a/b' }, () => 'Visible'),
      h(JTabs.Panel, { value: 'c', class: 'j-tabs-panel' }, () => 'Retained'),
      h(JTabs.Panel, { value: 'd', keepMounted: false }, () => 'Deferred'),
    ]));
    expect(html).toContain('aria-label="View"');
    expect(html).toContain('data-variant="line"');
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('aria-controls="docs-a%2Fb-panel" aria-selected="true" tabindex="0"');
    expect(html).toContain('aria-labelledby="docs-a%2Fb-tab"');
    expect(html).toMatch(/<button[^>]* disabled[^>]*aria-selected="false"[^>]*tabindex="-1"/);
    expect(html).toMatch(/hidden[^>]*display:none[^>]*>Retained/);
    expect(html).not.toContain('Deferred');
  });

  it('keeps IDs local to the render tree across simultaneous SSR requests', async () => {
    const render = () => renderToString(createSSRApp({
      render: () => h('main', [
        h(JAccordion, { defaultValue: 'a/b' }, () => item('a/b')),
        h(JAccordion, { defaultValue: 'a/b' }, () => item('a/b')),
        h(JTabs, { defaultValue: 'a/b' }, () => [tabList(), h(JTabs.Panel, { value: 'a/b' }, () => 'Details')]),
      ]),
    }));
    const [a, b] = await Promise.all([render(), render()]);
    expect(a).toEqual(b);
    const ids = Array.from(a.matchAll(/ id="([^"]+)"/g), match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(a).toContain('Details');
  });
});
