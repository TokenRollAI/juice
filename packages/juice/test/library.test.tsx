import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ResourceTable, type ResourceTableProps, type ResourceTableSelection } from '../src/components-library.tsx';

type Entry = { slug: string; title: string; reads: number };
const rows = Object.freeze([
  { slug: 'one', title: '快捷键', reads: 2 },
  { slug: 'two', title: '更新日志', reads: 10 },
  { slug: 'three', title: '分享工作区', reads: 2 },
]);
const base: ResourceTableProps<Entry> = {
  rows,
  label: '文章',
  getRowId: (row) => row.slug,
  columns: [
    { id: 'name', label: '标题', cell: (row) => row.title },
    { id: 'reads', label: '阅读数', align: 'end', cell: (row) => row.reads, compare: (a, b) => a.reads - b.reads },
  ],
  defaultSort: { column: 'reads', direction: 'descending' },
  labels: {
    selectAll: '选择可见文章',
    selected: (count) => `已选 ${count} 篇`,
    clearSelection: '取消选择',
    sortBy: (column) => `按${column}排序`,
    loading: '正在加载',
    retry: '重试',
  },
};
const selection: ResourceTableSelection<Entry> = {
  ids: ['one', 'hidden'],
  label: (row) => `选择${row.title}`,
  onChange: vi.fn(),
  actions: (chosen) => <button type="button">{chosen.map((row) => row.slug).join(',')}</button>,
};

function render(props: Partial<ResourceTableProps<Entry>> = {}) {
  return renderToStaticMarkup(<ResourceTable {...base} {...props} />);
}

describe('ResourceTable', () => {
  it('uses a named native table, a single sorted header, and a stable sort on immutable data', () => {
    const html = render();
    expect(html).toMatch(/<table [^>]*aria-label="文章"/);
    expect(html).toContain('aria-label="按阅读数排序"');
    expect(html).not.toContain('按标题排序');
    expect(html.match(/aria-sort=/g)).toHaveLength(1);
    expect(html).toMatch(/<th [^>]*aria-sort="descending"/);
    expect(html.match(/scope="row"/g)).toHaveLength(3);
    expect(html.indexOf('更新日志')).toBeLessThan(html.indexOf('快捷键'));
    expect(html.indexOf('快捷键')).toBeLessThan(html.indexOf('分享工作区'));
    expect(html).not.toContain('role="checkbox"');
  });

  it('accepts a controlled sort, including null to display the supplied order', () => {
    const ascending = render({ sort: { column: 'reads', direction: 'ascending' } });
    expect(ascending).toContain('aria-sort="ascending"');
    expect(ascending.indexOf('分享工作区')).toBeLessThan(ascending.indexOf('更新日志'));
    const original = render({ sort: null });
    expect(original).not.toContain('aria-sort');
    expect(original.indexOf('更新日志')).toBeLessThan(original.indexOf('分享工作区'));
    expect(render({ sort: { column: 'name', direction: 'ascending' } })).not.toContain('aria-sort');
  });

  it('counts only visible IDs and passes only their records to batch actions', () => {
    const html = render({ selection });
    expect(html).toContain('aria-label="选择快捷键"');
    expect(html).toContain('aria-label="选择可见文章"');
    expect(html).toContain('aria-checked="mixed"');
    expect(html).toContain('已选 1 篇');
    expect(html).toContain('aria-label="取消选择"');
    expect(html).toContain('>one</button>');
    const all = render({ selection: { ...selection, ids: ['one', 'two', 'three', 'hidden'] } });
    expect(all.match(/aria-checked="true"/g)).toHaveLength(4);
    expect(all).toContain('>two,one,three</button>');
    expect(render({ selection: { ...selection, ids: ['hidden'] } })).not.toContain('取消选择');
  });

  it('replaces stale rows and actions while loading, on failure, and in an empty view', () => {
    const onRetry = vi.fn();
    const error = '无法加载';
    const loading = render({ selection, loading: true, error, onRetry });
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('正在加载');
    expect(loading).not.toContain(error);
    const failed = render({ selection, error, onRetry });
    expect(failed).toContain('role="alert"');
    expect(failed).toContain(error);
    expect(failed).toContain('重试');
    expect(render({ error })).not.toContain('重试');
    const empty = render({ selection, rows: [], empty: <strong>暂无文章</strong> });
    expect(empty).toContain('<strong>暂无文章</strong>');
    for (const html of [loading, failed, empty]) {
      expect(html).not.toContain('快捷键');
      expect(html).not.toContain('取消选择');
      expect(html).toMatch(/<button [^>]*role="checkbox"[^>]*disabled/);
    }
    expect(onRetry).not.toHaveBeenCalled();
  });
});
