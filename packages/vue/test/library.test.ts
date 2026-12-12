import { describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JResourceTable, type ResourceTableProps } from '../src/library.ts';
import { JProvider } from '../src/runtime.ts';

type Entry = { slug: string; title: string; reads: number };
const base: ResourceTableProps<Entry> = {
  label: '文章',
  rows: Object.freeze([
    { slug: 'one', title: '快捷键', reads: 2 },
    { slug: 'two', title: '更新日志', reads: 10 },
    { slug: 'three', title: '分享工作区', reads: 2 },
  ]),
  getRowId: (row) => row.slug,
  columns: [
    { id: 'title', label: '标题', cell: (row) => row.title },
    {
      id: 'reads',
      label: '阅读数',
      cell: (row) => row.reads,
      compare: (a, b) => a.reads - b.reads,
      align: 'end',
      compactLabel: '阅读',
      width: 120,
    },
  ],
  defaultSort: { column: 'reads', direction: 'descending' },
  selectionLabel: (row) => `选择${row.title}`,
  labels: {
    selectAll: '选择可见文章',
    selected: (count) => `已选 ${count} 篇`,
    clearSelection: '取消选择',
    sortBy: (label) => `按${label}排序`,
    loading: '正在加载',
    retry: '重试',
  },
};

type TableSlots = InstanceType<typeof JResourceTable<Entry>>['$slots'];
const actions: NonNullable<TableSlots['actions']> = ({ rows }) => h('button', rows.map((row) => row.slug).join(','));

function render(props: Partial<ResourceTableProps<Entry>> = {}) {
  return renderToString(
    createSSRApp(() =>
      h(JProvider, { animate: false }, () =>
        h(
          JResourceTable<Entry>,
          { ...base, ...props },
          {
            actions,
            empty: () => h('strong', '暂无文章'),
          },
        ),
      ),
    ),
  );
}

describe('JResourceTable', () => {
  it('lets a named column slot render a semantic value without changing the sort', async () => {
    const reads: TableSlots['cell-reads'] = ({ row, value }) =>
      h('data', { value: row.reads }, String(value) + ' views');
    const html = await renderToString(
      createSSRApp(() => h(JResourceTable<Entry>, base, { 'cell-reads': reads })),
    );
    expect(html).toContain('<data value="10">10 views</data>');
    expect(html).toContain('快捷键');
    expect(html.indexOf('10 views')).toBeLessThan(html.indexOf('2 views'));
  });

  it('keeps a named table and one sorted column with stable ties on immutable rows', async () => {
    const html = await render();
    expect(html).toContain('class="j-library-table" data-animate="off"');
    expect(html).toMatch(/<table [^>]*aria-label="文章"/);
    expect(html.match(/scope="row"/g)).toHaveLength(3);
    expect(html.match(/aria-sort=/g)).toHaveLength(1);
    expect(html).toContain('aria-sort="descending"');
    expect(html).toContain('aria-label="按阅读数排序"');
    expect(html).not.toContain('按标题排序');
    expect(html).not.toContain('role="checkbox"');
    expect(html).toContain('>阅读</span>');
    expect(html.indexOf('更新日志')).toBeLessThan(html.indexOf('快捷键'));
    expect(html.indexOf('快捷键')).toBeLessThan(html.indexOf('分享工作区'));
  });

  it('respects controlled order, including null and columns without a comparator', async () => {
    const ascending = await render({ sort: { column: 'reads', direction: 'ascending' } });
    expect(ascending).toContain('aria-sort="ascending"');
    expect(ascending.indexOf('分享工作区')).toBeLessThan(ascending.indexOf('更新日志'));
    const original = await render({ sort: null });
    expect(original).not.toContain('aria-sort');
    expect(original.indexOf('快捷键')).toBeLessThan(original.indexOf('更新日志'));
    expect(await render({ sort: { column: 'title', direction: 'ascending' } })).not.toContain('aria-sort');
  });

  it('scopes the mixed checkbox, count and action slot to visible rows in display order', async () => {
    const partial = await render({ selectedIds: ['one', 'hidden', 'one'] });
    expect(partial).toContain('aria-label="选择可见文章"');
    expect(partial).toContain('aria-label="选择快捷键"');
    expect(partial).toContain('aria-checked="mixed"');
    expect(partial).toContain('已选 1 篇');
    expect(partial).toContain('aria-label="取消选择"');
    expect(partial).toContain('<button>one</button>');
    const all = await render({ selectedIds: ['one', 'two', 'three', 'hidden'] });
    expect(all.match(/aria-checked="true"/g)).toHaveLength(4);
    expect(all).toContain('<button>two,one,three</button>');
    expect(await render({ selectedIds: ['hidden'] })).not.toContain('取消选择');
  });

  it('replaces stale rows and actions while loading, on failure and when empty', async () => {
    const onRetry = vi.fn();
    const error = '加载失败';
    const selectedIds = ['two'];
    const loading = await render({ selectedIds, loading: true, error, onRetry });
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('正在加载');
    expect(loading).not.toContain(error);
    const failed = await render({ selectedIds, error, onRetry });
    expect(failed).toContain('role="alert"');
    expect(failed).toContain(error);
    expect(failed).toContain('重试');
    expect(await render({ error })).not.toContain('重试');
    const empty = await render({ selectedIds, rows: [] });
    expect(empty).toContain('<strong>暂无文章</strong>');
    for (const html of [loading, failed, empty]) {
      expect(html).not.toContain('更新日志');
      expect(html).not.toContain('取消选择');
      expect(html).toMatch(/<button [^>]*role="checkbox"[^>]*disabled/);
    }
    expect(onRetry).not.toHaveBeenCalled();
  });
});
