const metrics = ['reads', 'saves', 'shares'] as const;
type Metric = (typeof metrics)[number];
type Counts = readonly [reads: number, saves: number, shares: number];
type Article = { id: string; title: string; short: string; days: readonly Counts[] };
type Scope = { metric: Metric; period: 7 | 28; compare: boolean; selection: readonly [number, number] | null };
type Review = Scope & { id: string; title: string; detail: string };
type View = Scope & { view: 'chart' | 'table'; article: string | null; reviews: Review[] };

export const labels = { reads: 'Reads', saves: 'Saves', shares: 'Shares' };
export const periods = [
  { value: '7', label: '7D', title: '7 days' },
  { value: '28', label: '28D', title: '28 days' },
] as const;
const initial = (): View => ({
  metric: 'saves',
  period: 7,
  compare: false,
  selection: null,
  view: 'chart',
  article: null,
  reviews: [],
});

// Two weeks of daily article counts, Monday through Sunday. Earlier weeks are
// deterministic samples so the four-week view has a complete comparison period.
const articles: Article[] = [
  {
    id: 'updates',
    short: 'Updates',
    title: 'A quieter way to review updates',
    days: [
      [302, 7, 4],
      [312, 8, 2],
      [250, 4, 2],
      [385, 10, 4],
      [570, 16, 5],
      [393, 11, 4],
      [391, 6, 3],
      [278, 6, 2],
      [381, 10, 1],
      [356, 5, 0],
      [610, 14, 4],
      [1080, 32, 7],
      [426, 7, 3],
      [501, 10, 1],
    ],
  },
  {
    id: 'shortcuts',
    short: 'Shortcuts',
    title: 'Keyboard shortcuts worth learning',
    days: [
      [483, 10, 3],
      [655, 9, 5],
      [514, 8, 3],
      [550, 11, 6],
      [638, 10, 3],
      [690, 12, 6],
      [532, 8, 4],
      [536, 4, 3],
      [719, 13, 4],
      [657, 8, 2],
      [501, 16, 8],
      [674, 12, 4],
      [645, 6, 5],
      [800, 7, 4],
    ],
  },
  {
    id: 'async',
    short: 'Async',
    title: 'What changes when a team goes async',
    days: [
      [310, 6, 5],
      [398, 8, 3],
      [309, 3, 4],
      [343, 7, 2],
      [516, 9, 8],
      [448, 6, 7],
      [390, 8, 5],
      [251, 7, 5],
      [401, 8, 3],
      [381, 6, 4],
      [467, 11, 3],
      [532, 21, 10],
      [383, 8, 9],
      [420, 10, 3],
    ],
  },
  {
    id: 'editor',
    short: 'Editor',
    title: 'Six details in the new editor',
    days: [
      [277, 4, 3],
      [235, 5, 4],
      [187, 3, 1],
      [202, 4, 4],
      [216, 3, 2],
      [287, 4, 3],
      [257, 5, 3],
      [200, 2, 3],
      [233, 5, 1],
      [197, 3, 1],
      [242, 2, 2],
      [244, 0, 1],
      [364, 4, 1],
      [327, 6, 4],
    ],
  },
];
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const days = Array.from({ length: 56 }, (_, i) => {
  const stamp = Date.UTC(2026, 11, 13 - (55 - i));
  const rows = articles.map(({ days }, index) => {
    const counts = days[i % 14]!;
    const factor = 0.52 + 0.008 * i + ((i * 17 + index * 11) % 23) / 55;
    return i >= 42 ? counts : counts.map((n) => Math.round(n * factor));
  });
  return { date: date.format(stamp), day: weekday.format(stamp), rows };
});

export function number(n: number) {
  return n.toLocaleString('en-US');
}
export function units(n: number, metric: Metric) {
  return number(n) + ' ' + (n === 1 ? metric.slice(0, -1) : metric);
}
function sum(items: number[]) {
  return items.reduce((total, n) => total + n, 0);
}
function interval(first: (typeof days)[number], last: (typeof days)[number]) {
  if (first === last) return first.day + ', ' + first.date;
  const [month, day] = last.date.split(' ');
  return first.date.startsWith(month + ' ') ? first.date + '–' + day : first.date + ' – ' + last.date;
}
export function difference(current: number, previous: number) {
  const change = current - previous;
  return change ? (change > 0 ? '+' : '−') + number(Math.abs(change)) : 'No change';
}

function report(scope: View) {
  const { metric, compare, period, selection } = scope;
  const current = days.slice(-period);
  const prior = days.slice(-period * 2, -period);
  const [start, end] = selection ?? [0, period - 1];
  const caption = interval(current[start]!, current[end]!);
  const baseline = interval(prior[start]!, prior[end]!);
  const cards = metrics.map((key, index) => {
    const trend = current.map((day) => sum(day.rows.map((row) => row[index]!)));
    const before = prior.map((day) => sum(day.rows.map((row) => row[index]!)));
    const focused = trend.slice(start, end + 1);
    return {
      key,
      trend,
      before,
      spark: focused.length > 2 ? focused : undefined,
      value: sum(focused),
      previous: sum(before.slice(start, end + 1)),
    };
  });
  const column = metrics.indexOf(metric);
  const active = cards[column]!;
  function contribution(periodDays: typeof current, index: number) {
    return sum(periodDays.slice(start, end + 1).map((day) => day.rows[index]![column]!));
  }
  const breakdown = articles.map(({ id, title, short }, index) => {
    const value = contribution(current, index);
    const previous = contribution(prior, index);
    const share = active.value ? Math.round((100 * value) / active.value) : 0;
    return { id, title, short, index, value, previous, share };
  });
  const ranking = breakdown.filter((item) => item.value > 0).sort((a, b) => b.value - a.value);
  const priorOnly = breakdown.filter((item) => !item.value && item.previous > 0);
  const change = active.value - active.previous;
  const article = ranking.find((item) => item.id === scope.article);
  const review = article && scope.reviews.find((item) => item.id === article.id);
  const saved =
    !!review &&
    metric === review.metric &&
    period === review.period &&
    compare === review.compare &&
    selection?.[0] === review.selection?.[0] &&
    selection?.[1] === review.selection?.[1];

  // A temporary highlight only affects the chart, never the totals or the saved scope.
  function chart(peek: string | null) {
    const target = article ?? ranking.find((item) => item.id === peek);
    const points = current.map((entry, i) => ({
      label: entry.day + ', ' + entry.date,
      tick: period === 7 ? entry.day : entry.date,
      value: active.trend[i]!,
      previous: active.before[i]!,
      highlight: target ? entry.rows[target.index]![column] : undefined,
    }));
    return { points, highlight: target?.short };
  }
  return {
    caption,
    baseline,
    cards,
    chart,
    ranking,
    priorOnly,
    article,
    review,
    saved,
    total: active.value,
    previous: active.previous,
    change,
    reviewLabel: saved ? 'In review queue' : review ? 'View saved data' : 'Add to review',
    subtitle: compare ? caption + ' vs ' + baseline : caption + ', 2026',
  };
}

function snapshot(view: View, result: ReturnType<typeof report>) {
  return {
    metric: view.metric,
    period: view.period,
    selection: view.selection && [...view.selection],
    compare: view.compare,
    view: view.view,
    total: result.total,
    previous: view.compare ? result.previous : null,
    change: view.compare ? result.change : null,
    articleIds: result.ranking.map((r) => r.id),
    articleValues: result.ranking.map((r) => r.value),
    priorOnly: view.compare ? result.priorOnly.map((r) => r.id) : [],
    article: view.article,
    contribution: result.article?.value ?? null,
    reviewIds: view.reviews.map((r) => r.id),
  };
}

// Commit the visible report and its public counts together. Pointer previews
// belong to the mounted chart and never change this session or its snapshot.
function prepare(state: View) {
  const result = report(state);
  if (state.article && !result.article) state = { ...state, article: null };
  return { state, result, snapshot: snapshot(state, result) };
}

export function createWorkspace() {
  let current = prepare(initial());
  const listeners = new Set<() => void>();
  const tablePosition = { top: 0 };

  function update(patch: Partial<View>) {
    if (patch.view === 'chart') tablePosition.top = 0;
    current = prepare({ ...current.state, ...patch });
    listeners.forEach((notify) => notify());
    return true;
  }

  const actions = {
    setMetric(value: unknown) {
      const metric = metrics.find((item) => item === value);
      if (!metric) return false;
      return current.state.metric === metric || update({ metric });
    },
    setPeriod(period: unknown) {
      if (period !== 7 && period !== 28) return false;
      return current.state.period === period || update({ period, selection: null });
    },
    setCompare(compare: unknown) {
      return typeof compare === 'boolean' && update({ compare });
    },
    setView(view: unknown) {
      return (view === 'chart' || view === 'table') && update({ view });
    },
    selectRange(range: unknown) {
      if (!Array.isArray(range) || range.length !== 2) return false;
      const [a, b] = range;
      if (![a, b].every((i) => Number.isInteger(i) && i >= 0 && i < current.state.period)) return false;
      return update({ selection: a <= b ? [a, b] : [b, a] });
    },
    clearSelection() {
      return update({ selection: null, article: null });
    },
    openArticle(article: unknown) {
      if (article !== null && (typeof article !== 'string' || !current.result.ranking.some((r) => r.id === article)))
        return false;
      return update({ article });
    },
    addReview() {
      const { article, review, caption } = current.result;
      if (!article || review) return false;
      const { metric, period, selection, compare, reviews } = current.state;
      const detail = units(article.value, metric) + (compare ? ' vs ' + number(article.previous) : '');
      const item = {
        metric,
        period,
        selection,
        compare,
        id: article.id,
        title: article.title,
        detail: caption + ' · ' + detail,
      };
      return update({ reviews: [...reviews, item] });
    },
    revisit(id: unknown) {
      const item = current.state.reviews.find((r) => r.id === id);
      if (!item) return false;
      const { metric, period, selection, compare } = item;
      return update({ metric, period, selection, compare, article: item.id, view: 'chart' });
    },
    removeReview(id: unknown) {
      const reviews = current.state.reviews.filter((item) => item.id !== id);
      return reviews.length !== current.state.reviews.length && update({ reviews });
    },
  };

  return {
    read: () => current,
    tablePosition,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    actions,
    reset() {
      update(initial());
    },
    dispose() {
      listeners.clear();
    },
  };
}
export type WorkspaceSession = ReturnType<typeof createWorkspace>;

// The table may remount behind the Code tab. Wait for layout before restoring
// its offset. Only the number survives a renderer switch, never a DOM reference.
export function trackTable(root: HTMLElement, position: WorkspaceSession['tablePosition']) {
  const selector = '.j-workspace-table-scroll';
  const table = root.querySelector<HTMLElement>(selector);
  let observer: ResizeObserver | undefined;
  if (table && position.top) {
    if (table.clientHeight) table.scrollTop = position.top;
    else if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!table.clientHeight) return;
        observer?.disconnect();
        table.scrollTop = position.top;
      });
      observer.observe(table);
    }
  }
  function remember(event: Event) {
    const node = event.target;
    if (node instanceof HTMLElement && node.matches(selector) && node.clientHeight) position.top = node.scrollTop;
  }
  root.addEventListener('scroll', remember, true);
  return () => {
    observer?.disconnect();
    root.removeEventListener('scroll', remember, true);
  };
}

// Keyboard and focus helpers run only for direct interactions, never as agent actions.
export function moveMetric(group: HTMLElement, event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
  const buttons = Array.from(group.querySelectorAll('button'));
  const index = buttons.findIndex((button) => button === event.target);
  const direction = getComputedStyle(group).direction === 'rtl' ? -1 : 1;
  const targets: Record<string, number> = {
    ArrowLeft: index - direction,
    ArrowRight: index + direction,
    Home: 0,
    End: buttons.length - 1,
  };
  if (index < 0 || !Object.hasOwn(targets, event.key)) return;
  event.preventDefault();
  const next = buttons[(targets[event.key]! + buttons.length) % buttons.length]!;
  next.focus();
  next.click();
}

export function focusArticle(root: HTMLElement | null | undefined, model: WorkspaceSession, id: string) {
  const rows = root?.querySelectorAll<HTMLButtonElement>('.j-workspace-article');
  const index = model.read().result.ranking.findIndex((item) => item.id === id);
  const fallback = root?.querySelector<HTMLButtonElement>('.j-workspace-metric[data-selected]');
  (rows?.[Math.max(index, 0)] ?? fallback)?.focus();
}
