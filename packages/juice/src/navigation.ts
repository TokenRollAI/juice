export type BreadcrumbItem<Content = string> = {
  label: Content | string;
  href?: string;
  onClick?: () => void;
  current?: boolean;
  title?: string;
  icon?: Content;
};

function isSlash(label: unknown) {
  return typeof label === 'string' && label.trim() === '/';
}

/** Use the visible index for both the current marker and navigation callbacks. */
export function breadcrumbTrail<Content>({
  items, segments, current, onNavigate, separator,
}: {
  items?: readonly BreadcrumbItem<Content>[];
  segments?: readonly string[];
  current?: number;
  onNavigate?: (index: number) => void;
  separator?: unknown;
}) {
  const trail: readonly BreadcrumbItem<Content>[] = items ?? (segments ?? [])
    .filter(segment => segment !== '')
    .filter((segment, index, path) => !isSlash(segment) || !isSlash(path[index - 1]))
    .map((segment, index, path) => ({
      label: segment,
      title: segment,
      current: index === (current ?? path.length - 1),
      onClick: onNavigate ? () => onNavigate(index) : undefined,
    }));
  const marked = trail.findIndex(item => item.current);
  const selected = marked >= 0 ? marked : current ?? trail.length - 1;
  return trail.map((item, index) => ({
    item,
    index,
    isCurrent: index === selected && item.current !== false,
    itemTitle: item.title ?? (typeof item.label === 'string' ? item.label : undefined),
    showSep: index > 0 && !(isSlash(separator) && (isSlash(trail[index - 1]?.label) || isSlash(item.label))),
  }));
}

export type PaginationLabels = {
  nav?: string;
  previous?: string;
  next?: string;
  page?: (n: number) => string;
  ellipsis?: string;
};

function pageRange(page: number, count: number, siblings: number): Array<number | 'ellipsis'> {
  const range = (start: number, length: number) => Array.from({ length }, (_, i) => start + i);
  const width = 2 * siblings + 5;
  if (count <= width) return range(1, count);
  // The edges trade one ellipsis for extra pages, keeping the number of slots stable.
  if (page - siblings <= 2) return [...range(1, width - 2), 'ellipsis', count];
  if (page + siblings >= count - 1) return [1, 'ellipsis', ...range(count - width + 3, width - 2)];
  return [1, 'ellipsis', ...range(page - siblings, width - 4), 'ellipsis', count];
}

export function paginationState(page: number, pageCount: number, siblingCount = 1, labels?: PaginationLabels) {
  const count = Number.isFinite(pageCount) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(pageCount))) : 0;
  const current = Math.min(count, Math.max(1, Number.isFinite(page) ? Math.trunc(page) : 1));
  // Don't let malformed API metadata allocate an unbounded list of DOM nodes.
  const siblings = Number.isFinite(siblingCount) ? Math.min(1000, Math.max(0, Math.trunc(siblingCount))) : 1;
  return {
    current,
    items: pageRange(current, count, siblings),
    previous: current > 1 ? current - 1 : undefined,
    next: current < count ? current + 1 : undefined,
    navLabel: labels?.nav ?? 'Pagination',
    prevLabel: labels?.previous ?? 'Previous page',
    nextLabel: labels?.next ?? 'Next page',
    pageLabel: labels?.page ?? ((n: number) => `Page ${n}`),
    ellipsisText: labels?.ellipsis ?? '…',
  };
}

// Page buttons are independent actions. Arrow keys move focus without changing
// the page, without wrapping and without treating an ellipsis as a destination.
export function movePageFocus(event: Pick<KeyboardEvent, 'currentTarget' | 'key' | 'defaultPrevented' |
  'preventDefault' | 'altKey' | 'ctrlKey' | 'metaKey'> & { isComposing?: boolean }) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
  const button = event.currentTarget as HTMLElement;
  const nav = button.closest('.j-pagination');
  if (!nav) return;
  const buttons = Array.from(nav.querySelectorAll<HTMLElement>('[data-page]:not(:disabled, [hidden])'));
  const index = buttons.indexOf(button);
  if (index < 0) return;
  event.preventDefault();
  if (event.key === 'Home') return buttons[0]?.focus();
  if (event.key === 'End') return buttons.at(-1)?.focus();
  const rtl = button.ownerDocument.defaultView?.getComputedStyle(button).direction === 'rtl';
  buttons[index + ((event.key === 'ArrowRight') !== rtl ? 1 : -1)]?.focus();
}
