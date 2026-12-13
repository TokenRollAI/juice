import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { JBreadcrumbs, JPagination, type BreadcrumbItem, type PaginationLabels } from '../src/index.ts';

describe('JBreadcrumbs', () => {
  it('uses plain text by default and only adds interactive controls when requested', async () => {
    const segments = ['/', '/', '', 'Workspace', 'Settings'];
    const plain = await renderToString(h(JBreadcrumbs, { segments, separator: '/' }));
    expect(plain).not.toContain('<button');
    expect(plain.match(/j-breadcrumbs-sep/g)).toHaveLength(1);
    expect(plain.match(/aria-current="page"/g)).toHaveLength(1);
    expect(plain).toMatch(/title="Settings"[^>]*aria-current="page"/);
    const buttons = await renderToString(h(JBreadcrumbs, { segments, current: 1, onNavigate() {} }));
    expect(buttons.match(/<button/g)).toHaveLength(3);
    expect(buttons).toMatch(/title="Workspace"[^>]*aria-current="page"/);
  });

  it('keeps explicit links, text, icons and custom slots accessible', async () => {
    const items: BreadcrumbItem[] = [
      { label: 'Start', href: '/home', current: true, icon: h('svg') },
      { label: 'Choose', onClick() {} },
      { label: 'End', title: 'Show details' },
    ];
    const html = await renderToString(h(JBreadcrumbs, { items, ariaLabel: '路径' }));
    expect(html).toContain('aria-label="路径"');
    expect(html).toContain('href="/home"');
    expect(html).toContain('class="j-breadcrumbs-icon" aria-hidden="true"');
    expect(html).toContain('title="Show details"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const custom = await renderToString(h(JBreadcrumbs, { items }, {
      item: ({ index, isCurrent }: { index: number; isCurrent: boolean }) => h('b', isCurrent ? 'Here' : String(index)),
      separator: () => '→',
    }));
    expect(custom).toContain('<b>Here</b>');
    expect(custom.match(/→/g)).toHaveLength(2);
  });
});

describe('JPagination', () => {
  it('renders the controlled range with localized labels, gaps and a single current page', async () => {
    const labels: PaginationLabels = {
      nav: '分页', previous: '上一页', next: '下一页', page: n => `第 ${n} 页`, ellipsis: '···',
    };
    const html = await renderToString(h(JPagination, { modelValue: 10, defaultPage: 3, pageCount: 20, labels }));
    for (const label of ['分页', '上一页', '下一页', '第 10 页']) expect(html).toContain(`aria-label="${label}"`);
    expect(html.match(/···/g)).toHaveLength(2);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/<button(?=[^>]*data-page="10")(?=[^>]*aria-current="page")/);
    expect(html.match(/data-page="\d+"/g)).toEqual([1, 9, 10, 11, 20].map(n => `data-page="${n}"`));
  });

  it('clamps first and last pages and disables both edge buttons when there are no pages', async () => {
    const first = await renderToString(h(JPagination, { pageCount: 6 }));
    expect(first).toMatch(/<button(?=[^>]*aria-label="Previous page")(?=[^>]* disabled)/);
    const last = await renderToString(h(JPagination, { defaultPage: 10, pageCount: 6 }));
    expect(last).toMatch(/<button(?=[^>]*aria-label="Next page")(?=[^>]* disabled)/);
    expect(last).toMatch(/<button(?=[^>]*data-page="6")(?=[^>]*aria-current="page")/);
    const empty = await renderToString(h(JPagination, { pageCount: 0 }));
    expect(empty).not.toContain('data-page=');
    expect(empty.match(/<button[^>]* disabled/g)).toHaveLength(2);
  });
});
