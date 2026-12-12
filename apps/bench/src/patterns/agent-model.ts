const original = { title: 'December update', summary: 'This release improves how you work with notes.' };
const proposals = {
  highlights: {
    title: 'Faster search and shared views',
    summary: 'Find notes as you type. Share a link that keeps your filters in place.',
  },
  all: {
    title: 'Search, sharing and CSV exports',
    summary: 'Find notes as you type, share a filtered view or export selected notes to CSV.',
  },
};
const options = [
  { value: 'highlights', label: 'Highlights' },
  { value: 'all', label: 'All changes' },
] as const;
export const references = [
  {
    id: 184,
    label: 'Instant search',
    detail: 'Results update with each keystroke, including when you clear the search.',
  },
  { id: 191, label: 'Shared views', detail: 'Links now preserve the filters selected by the person sharing a view.' },
  {
    id: 203,
    label: 'CSV export',
    detail: 'Export just the selected notes, keeping their titles, tags and last edit dates.',
  },
] as const;

export const limits = { title: 100, summary: 500 } as const;

type Scope = keyof typeof proposals;
export type Draft = typeof original;
type ReleaseState = {
  scope: Scope;
  versions: Record<Scope, Draft>;
  expanded: string[];
  showOriginal: boolean;
  source: number | null;
  link: 'failed' | 'checking' | 'verified';
  editor: Draft | null;
  invalid: keyof Draft | null;
  document: Draft;
  previous: Draft | null;
  restored: boolean;
};

export function describeRelease(view: ReleaseState) {
  const { scope, expanded, link, editor, invalid, restored, showOriginal } = view;
  const applied = view.previous !== null;
  const before = view.previous ?? view.document;
  const draft = applied ? view.document : view.versions[scope];
  const verified = scope === 'highlights' || link === 'verified';
  const checking = !verified && link === 'checking';
  const status: 'done' | 'waiting' | 'running' | 'failed' = applied
    ? 'done'
    : verified
      ? 'waiting'
      : checking
        ? 'running'
        : 'failed';
  const completed = applied ? 4 : verified ? 3 : 2;
  const sources = references.slice(0, scope === 'highlights' ? 2 : 3);
  const source = sources.find((item) => item.id === view.source);
  const edited = draft.title !== proposals[scope].title || draft.summary !== proposals[scope].summary;
  const titleChanged = Boolean(editor && editor.title !== draft.title);
  const changed = titleChanged || Boolean(editor && editor.summary !== draft.summary);
  const statusLabel = applied
    ? 'Applied locally'
    : checking
      ? 'Checking the CSV link'
      : !verified
        ? 'CSV link timed out'
        : restored
          ? 'Original restored'
          : editor
            ? 'Editing draft'
            : 'Ready for review';

  return {
    applied,
    before,
    checking,
    draft,
    edited,
    sources,
    source,
    status,
    completed,
    verified,
    statusLabel,
    heading: applied
      ? 'Local draft'
      : editor
        ? scope === 'all'
          ? 'Edit all changes'
          : 'Edit highlights'
        : restored
          ? 'Proposed draft'
          : edited
            ? 'Edited draft'
            : 'Draft',
    choices: applied || editor ? undefined : options,
    steps: [
      { id: 'changes', label: 'Merged changes', status: 'done', meta: '3 pull requests' },
      { id: 'date', label: 'Release date', status: 'done', meta: 'Dec 12, 2026' },
      {
        id: 'sources',
        label: 'References',
        status: verified ? 'done' : status,
        meta: verified ? sources.length + ' verified' : undefined,
        statusLabel: verified ? undefined : checking ? 'Checking CSV' : 'CSV timed out',
      },
      {
        id: 'review',
        label: 'Review draft',
        status: applied ? 'done' : editor || verified ? 'waiting' : 'paused',
        statusLabel: applied
          ? 'Saved locally'
          : editor
            ? 'Editing'
            : restored
              ? 'Original restored'
              : verified
                ? 'Your turn'
                : 'Pending',
      },
    ] as const,
    // The bridge can verify the result without reading either draft.
    snapshot: {
      status,
      completed,
      scope,
      expanded: [...expanded],
      showOriginal,
      verified,
      source: view.source,
      editing: Boolean(editor),
      changed,
      titleChanged,
      edited,
      invalid,
      applied,
      restored,
    },
  };
}

export function createRelease() {
  const initial = (): ReleaseState => ({
    scope: 'highlights',
    versions: proposals,
    expanded: [],
    showOriginal: false,
    source: null,
    link: 'failed',
    editor: null,
    invalid: null,
    document: original,
    previous: null,
    restored: false,
  });
  let view = initial();
  const listeners = new Set<() => void>();
  const manual = new Set<keyof Draft>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function update(patch: Partial<ReleaseState>) {
    view = { ...view, ...patch };
    listeners.forEach((notify) => notify());
    return true;
  }

  function change(payload: unknown, direct = false) {
    const { editor, invalid } = view;
    if (!editor || !payload || typeof payload !== 'object' || !('field' in payload) || !('value' in payload))
      return false;
    const { field, value } = payload;
    if ((field !== 'title' && field !== 'summary') || typeof value !== 'string') return false;
    if (value.length > limits[field] || (field === 'title' && /[\r\n\u2028\u2029]/.test(value))) return false;
    if (!direct && manual.has(field)) return false;
    if (direct) {
      if (value === view.versions[view.scope][field]) manual.delete(field);
      else manual.add(field);
    }
    return update({ editor: { ...editor, [field]: value }, invalid: invalid === field ? null : invalid });
  }

  const actions = {
    inspect(ids: unknown) {
      if (!Array.isArray(ids) || ids.some((id) => !['changes', 'date', 'sources'].includes(id))) return false;
      return update({ expanded: [...new Set<string>(ids)] });
    },
    compare: (open: unknown) => typeof open === 'boolean' && update({ showOriginal: open }),
    source(id: unknown) {
      if (
        view.editor ||
        (id !== null && (typeof id !== 'number' || !describeRelease(view).sources.some((item) => item.id === id)))
      )
        return false;
      return update({ source: id });
    },
    select(scope: unknown) {
      if ((scope !== 'highlights' && scope !== 'all') || view.previous || view.editor || scope === view.scope)
        return false;
      return update({ scope, source: null, restored: false });
    },
    retry() {
      if (view.scope !== 'all' || view.link !== 'failed') return false;
      // Simulate the one failed reference locally. Leave the other checks and the editor alone.
      timer = setTimeout(() => update({ link: 'verified' }), 750);
      return update({ link: 'checking' });
    },
    edit() {
      if (view.previous || view.editor) return false;
      manual.clear();
      return update({ editor: { ...view.versions[view.scope] }, source: null, restored: false });
    },
    change: (payload: unknown) => change(payload),
    cancel() {
      if (!view.editor) return false;
      return update({ editor: null, invalid: null });
    },
    save() {
      if (!view.editor) return false;
      const next = { title: view.editor.title.trim(), summary: view.editor.summary.trim() };
      if (!next.title || !next.summary) {
        update({ invalid: next.title ? 'summary' : 'title' });
        return false;
      }
      return update({ versions: { ...view.versions, [view.scope]: next }, editor: null, invalid: null });
    },
    apply() {
      if (view.previous || view.editor || !describeRelease(view).verified) return false;
      return update({ previous: view.document, document: view.versions[view.scope], restored: false });
    },
    restore() {
      if (!view.previous) return false;
      return update({ document: view.previous, previous: null, restored: true, showOriginal: true, source: null });
    },
  };

  return {
    read: () => view,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    actions,
    input: (field: keyof Draft, value: string) => change({ field, value }, true),
    reset() {
      clearTimeout(timer);
      manual.clear();
      update(initial());
    },
    dispose: () => clearTimeout(timer),
  };
}
export type ReleaseSession = ReturnType<typeof createRelease>;
