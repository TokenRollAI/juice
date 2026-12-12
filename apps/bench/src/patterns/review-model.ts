const edits = [
  { id: 'title', label: 'Title', before: 'March update', after: 'What changed in March' },
  {
    id: 'summary',
    label: 'Summary',
    before: 'New features for your team.',
    after: 'Filter saved searches and export reports.',
  },
  {
    id: 'audience',
    label: 'Audience',
    before: 'Editors only',
    after: 'All members',
  },
];

// Selection is locked when applied. Undo reopens the same choices for review.
function describeReview(selected: readonly string[], applied = false) {
  const audienceNote = !selected.includes('audience')
    ? 'Only editors can read this draft.'
    : applied
      ? 'All members can read this draft.'
      : 'All members could read this draft.';
  const changes = edits.map((edit) => ({
    ...edit,
    after: applied && !selected.includes(edit.id) ? 'Unchanged' : edit.after,
    note: edit.id === 'audience' ? audienceNote : undefined,
  }));
  return {
    selected,
    changes,
    status: applied ? 'applied' : 'pending',
    labels: applied ? { before: 'Original', after: 'Draft' } : { apply: 'Apply to draft' },
    message: applied
      ? 'Your draft is updated. Nothing was published.'
      : 'Choose edits for your draft. Nothing will be published.',
    // Expose field IDs and counts, never the contents of an article.
    snapshot: {
      selected: [...selected],
      applied: applied ? [...selected] : [],
      remaining: edits.length - (applied ? selected.length : 0),
    },
  } as const;
}

export function createReview() {
  const initial = () => describeReview(['title', 'summary']);
  let current = initial();
  const listeners = new Set<() => void>();

  function update(next: typeof current) {
    current = next;
    listeners.forEach((notify) => notify());
    return true;
  }

  // This example only changes a local draft. Real writes require authorization.
  const actions = {
    choose(ids: unknown) {
      if (current.status === 'applied' || !Array.isArray(ids)) return false;
      const selected = [...new Set<string>(ids)];
      if (!selected.every((id) => edits.some((edit) => edit.id === id))) return false;
      return update(describeReview(selected));
    },
    apply() {
      if (current.status === 'applied' || !current.selected.length) return false;
      return update(describeReview(current.selected, true));
    },
    undo() {
      if (current.status !== 'applied') return false;
      return update(describeReview(current.selected));
    },
  };

  return {
    read: () => current,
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
export type ReviewSession = ReturnType<typeof createReview>;
