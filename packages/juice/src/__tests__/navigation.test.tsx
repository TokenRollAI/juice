import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Breadcrumbs, Pagination } from '../components-foundation-nav.tsx';
import { navigation } from '../core.ts';

describe('shared navigation', () => {
  it('normalizes root slashes before assigning indices and marking a single current crumb', () => {
    const onNavigate = vi.fn();
    const path = navigation.breadcrumbTrail({
      segments: ['', '/', '', ' / ', 'Workspace', 'Settings'], separator: '/', onNavigate,
    });
    expect(path.map(({ item }) => item.label)).toEqual(['/', 'Workspace', 'Settings']);
    expect(path.map(({ showSep }) => showSep)).toEqual([false, false, true]);
    expect(path.map(({ isCurrent }) => isCurrent)).toEqual([false, false, true]);
    path[1]!.item.onClick?.();
    expect(onNavigate).toHaveBeenCalledWith(1);

    const explicit = navigation.breadcrumbTrail({
      items: [{ label: 'Start', href: '/', current: true }, { label: 'End' }],
    });
    expect(explicit.map(({ isCurrent }) => isCurrent)).toEqual([true, false]);
  });

  it.each([
    [1, 20, 1, [1, 2, 3, 4, 5, 'ellipsis', 20]],
    [10, 20, 1, [1, 'ellipsis', 9, 10, 11, 'ellipsis', 20]],
    [20, 20, 1, [1, 'ellipsis', 16, 17, 18, 19, 20]],
    [5, 12, 0, [1, 'ellipsis', 5, 'ellipsis', 12]],
    [4, 7, 1, [1, 2, 3, 4, 5, 6, 7]],
    [3, 0, 1, []],
  ] as const)('keeps a stable window on page %i of %i with %i siblings', (page, count, siblings, result) => {
    expect(navigation.paginationState(page, count, siblings).items).toEqual(result);
  });

  it('clamps stale pages and never builds a range from non-finite values', () => {
    expect(navigation.paginationState(50, 4)).toMatchObject({ current: 4, previous: 3, next: undefined });
    expect(navigation.paginationState(-2, 3)).toMatchObject({ current: 1, previous: undefined, next: 2 });
    expect(navigation.paginationState(1, NaN)).toMatchObject({ items: [], previous: undefined, next: undefined });
    const large = navigation.paginationState(NaN, Number.MAX_SAFE_INTEGER, Infinity);
    expect(large.current).toBe(1);
    expect(large.items).toEqual([1, 2, 3, 4, 5, 'ellipsis', Number.MAX_SAFE_INTEGER]);
    expect(navigation.paginationState(3.8, 6.5, -1).items).toEqual([1, 'ellipsis', 3, 'ellipsis', 6]);
  });

  it('moves focus between visible pages in reading order without wrapping, clicking or consuming Tab', () => {
    let direction = 'ltr';
    const nav = { querySelectorAll: () => buttons };
    const buttons = Array.from({ length: 3 }, () => ({
      closest: () => nav,
      ownerDocument: { defaultView: { getComputedStyle: () => ({ direction }) } },
      focus: vi.fn(),
    }));
    function press(key: string, index = 1) {
      const preventDefault = vi.fn();
      navigation.movePageFocus({
        key, currentTarget: buttons[index] as unknown as HTMLElement, preventDefault,
        altKey: false, ctrlKey: false, metaKey: false, defaultPrevented: false,
      });
      return preventDefault;
    }
    expect(press('Tab')).not.toHaveBeenCalled();
    expect(press('ArrowLeft', 0)).toHaveBeenCalledOnce();
    expect(buttons[2]!.focus).not.toHaveBeenCalled();
    press('ArrowRight');
    press('Home');
    direction = 'rtl';
    press('ArrowRight');
    press('End');
    expect(buttons[0]!.focus).toHaveBeenCalledTimes(2);
    expect(buttons[2]!.focus).toHaveBeenCalledTimes(2);
  });
});

describe('React navigation', () => {
  it('preserves item rendering, native links, and the default current marker for segment paths', () => {
    const html = renderToStaticMarkup(<>
      <Breadcrumbs segments={['/', 'Workspace', 'Settings']} separator="/" />
      <Breadcrumbs items={[{ label: 'Start', href: '/start' }, { label: 'End' }]}
        renderItem={(item, _, { isCurrent }) => isCurrent ? <strong>{item.label}</strong> : undefined} />
    </>);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('href="/start"');
    expect(html).toContain('<strong>End</strong>');
    expect(html).toContain('title="Settings"');
  });

  it('marks one page after a count reduction and disables both actions for an empty result', () => {
    const html = renderToStaticMarkup(<Pagination page={12} pageCount={3} onChange={() => {}} />);
    expect(html).toMatch(/<button(?=[^>]*data-page="3")(?=[^>]*aria-current="page")/);
    const empty = renderToStaticMarkup(<Pagination page={1} pageCount={0} onChange={() => {}} />);
    expect(empty).not.toContain('data-page=');
    expect(empty.match(/ disabled=""/g)).toHaveLength(2);
  });
});
