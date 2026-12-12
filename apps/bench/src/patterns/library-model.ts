type Article = {
  id: string;
  title: string;
  status: 'Draft' | 'Published';
  updated: string;
  reads: number;
};

const articles: Article[] = [
  { id: 'shortcuts', title: 'Keyboard shortcuts', status: 'Published', updated: '2026-12-11', reads: 2841 },
  { id: 'release', title: 'Release notes', status: 'Draft', updated: '2026-12-10', reads: 0 },
  { id: 'sharing', title: 'Sharing a workspace', status: 'Published', updated: '2026-12-09', reads: 1572 },
  { id: 'theme', title: 'Choosing a theme', status: 'Draft', updated: '2026-12-08', reads: 0 },
  { id: 'access', title: 'Managing workspace access', status: 'Published', updated: '2026-12-07', reads: 946 },
  { id: 'export', title: 'Exporting your notes', status: 'Published', updated: '2026-12-06', reads: 328 },
];

const filters = ['All', 'Draft', 'Published'] as const;
const compare = {
  title: (a: Article, b: Article) => a.title.localeCompare(b.title, 'en'),
  updated: (a: Article, b: Article) => a.updated.localeCompare(b.updated),
  reads: (a: Article, b: Article) => a.reads - b.reads,
};
const rowId = (row: Article) => row.id;

// Only the native <time> element is renderer-specific.
export function articleTable<T>(time: (date: string, label: string) => T) {
  const date = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return {
    rowId,
    selectionLabel: (row: Article) => `Select ${row.title}`,
    options: filters.map((value) => ({ value, label: value })),
    columns: [
      { id: 'title', label: 'Title', cell: (row: Article) => row.title, compare: compare.title },
      { id: 'status', label: 'Status', width: '19%', cell: (row: Article) => row.status, compactLabel: false },
      {
        id: 'updated',
        label: 'Updated',
        width: '18%',
        compactLabel: false,
        cell: (row: Article) => time(row.updated, date.format(new Date(row.updated))),
        compare: compare.updated,
      },
      {
        id: 'reads',
        label: 'Reads',
        width: '15%',
        align: 'end',
        cell: (row: Article) => row.reads.toLocaleString('en'),
        compare: compare.reads,
      },
    ] as const,
  };
}

type LibraryState = {
  query: string;
  filter: (typeof filters)[number];
  sort: { column: keyof typeof compare; direction: 'ascending' | 'descending' };
  selected: string[];
  history: string[][];
  restored?: string[];
};

function matching({ query, filter, history }: LibraryState) {
  const archived = new Set(history.flat());
  const search = query.trim().toLowerCase();
  return articles.filter(
    (row) =>
      !archived.has(row.id) && (filter === 'All' || row.status === filter) && row.title.toLowerCase().includes(search),
  );
}

export function describeLibrary(state: LibraryState) {
  const { query, filter, selected, sort, history, restored } = state;
  const rows = matching(state);
  const remaining = articles.length - history.flat().length;
  const sign = sort.direction === 'ascending' ? 1 : -1;
  const visibleIds = [...rows].sort((a, b) => sign * compare[sort.column](a, b)).map(rowId);
  const batch = restored ?? history.at(-1);
  const canUndo = Boolean(history.length && !selected.length);
  const notice =
    batch && !selected.length
      ? `${batch.length} ${batch.length === 1 ? 'article' : 'articles'} ${restored ? 'restored' : 'archived'}`
      : undefined;
  let empty = 'No matching articles';
  if (!remaining) empty = 'All articles archived';
  else if (!query.trim() && filter !== 'All')
    empty = filter === 'Draft' ? 'No drafts left' : 'No published articles left';
  return {
    rows,
    remaining,
    notice,
    empty,
    count: rows.length === remaining ? `${remaining} total` : `${rows.length} of ${remaining} shown`,
    hidden: restored?.filter((id) => !visibleIds.includes(id)).length ?? 0,
    undoLabel: canUndo ? (restored ? 'Undo previous archive' : 'Undo') : undefined,
    // Expose the order on screen without sharing the search text or undo history.
    snapshot: {
      searching: Boolean(query),
      filter,
      visibleIds,
      remaining,
      selectedIds: visibleIds.filter((id) => selected.includes(id)),
      canUndo,
      sort: { ...sort },
    },
  };
}

export function createLibrary() {
  const initial = (): LibraryState => ({
    query: '',
    filter: 'All',
    selected: [],
    history: [],
    sort: { column: 'updated', direction: 'descending' },
  });
  let state = initial();
  const listeners = new Set<() => void>();
  function update(next: LibraryState) {
    state = next;
    listeners.forEach((notify) => notify());
    return true;
  }

  function refine(changes: Partial<Pick<LibraryState, 'query' | 'filter'>>) {
    const next = { ...state, ...changes, restored: undefined };
    // Drop hidden selections synchronously. Widening a filter never reselects them.
    const visible = new Set(matching(next).map(rowId));
    return update({ ...next, selected: next.selected.filter((id) => visible.has(id)) });
  }

  const actions = {
    search: (query: unknown) => typeof query === 'string' && refine({ query }),
    filter(value: unknown) {
      const filter = filters.find((option) => option === value);
      return !!filter && refine({ filter });
    },
    select(payload: unknown) {
      const visible = matching(state).map(rowId);
      const ids = payload === 'all' ? visible : payload;
      if (!visible.length || !Array.isArray(ids) || new Set(ids).size !== ids.length) return false;
      for (const id of ids) if (!visible.includes(id)) return false;
      return update({ ...state, selected: [...ids], restored: undefined });
    },
    archive() {
      if (!state.selected.length) return false;
      return update({ ...state, history: [...state.history, state.selected], selected: [] });
    },
    undo() {
      const { history, selected } = state;
      if (!history.length || selected.length) return false;
      return update({ ...state, history: history.slice(0, -1), restored: history.at(-1) });
    },
  };

  return {
    read: () => state,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    actions,
    setSort({ column, direction }: { column: string; direction: LibraryState['sort']['direction'] }) {
      if (column !== 'reads' && column !== 'updated' && column !== 'title') return false;
      return update({ ...state, sort: { column, direction } });
    },
    resetFilters: () => refine({ query: '', filter: 'All' }),
    reset() {
      update(initial());
    },
    dispose: () => listeners.clear(),
  };
}
export type LibrarySession = ReturnType<typeof createLibrary>;
