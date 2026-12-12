type Activity = {
  id: string;
  kind: 'mention' | 'reply' | 'release' | 'export' | 'task';
  title: string;
  detail: string;
  time: string;
  unread: boolean;
};
type InboxState = {
  items: Activity[];
  filter: 'all' | 'unread' | 'mentions';
  muted: boolean;
  next: number;
  undoEntry: { kind: 'archive'; item: Activity; before?: string } | { kind: 'read' | 'unread'; ids: string[] } | null;
};

// Describe the edit, not the current unread count. New arrivals never change the undo target.
export function describeInbox({ items, undoEntry }: InboxState) {
  return {
    add: 'New update',
    empty: items.length ? 'No unread updates' : 'All updates archived',
    noMentions: 'No mentions in your inbox',
    showAll: items.length ? 'Show all ' + items.length : 'Back to inbox',
    archived: undoEntry?.kind === 'archive' ? undoEntry.item.title + ' archived' : 'Notification archived',
    read:
      undoEntry?.kind === 'read' && undoEntry.ids.length > 1
        ? 'Marked ' + undoEntry.ids.length + ' as read'
        : 'Marked as read',
  };
}

export function createInbox() {
  const initial = (): InboxState => ({
    items: [
      {
        id: 'export',
        kind: 'export',
        title: 'Analytics export',
        detail: 'Your Dec 7–13 report is ready.',
        time: '16m',
        unread: true,
      },
      {
        id: 'comment',
        kind: 'mention',
        title: 'Mention in release notes',
        detail: 'Is the date for v2.4 correct?',
        time: '2h',
        unread: true,
      },
      {
        id: 'recap',
        kind: 'reply',
        title: 'Weekly recap',
        detail: '243 saves, up 38 from last week.',
        time: '1d',
        unread: false,
      },
    ],
    filter: 'all',
    muted: false,
    next: 1,
    undoEntry: null,
  });
  let state = initial();
  const listeners = new Set<() => void>();
  function update(patch: Partial<InboxState>) {
    state = { ...state, ...patch };
    listeners.forEach((notify) => notify());
  }

  return {
    read: () => state,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    // NotificationCenter owns the actions and only exposes IDs, kinds and flags to the bridge.
    actions: {
      setItems: (items: Activity[]) => update({ items }),
      setFilter: (filter: InboxState['filter']) => update({ filter }),
      setMuted: (muted: boolean) => update({ muted }),
      setUndo: (undoEntry: InboxState['undoEntry']) => update({ undoEntry }),
      receive() {
        const { next, items, filter } = state;
        const item: Activity = {
          id: 'draft-' + next,
          kind: 'release',
          title: 'Release draft ' + next,
          detail: 'Review the revised summary.',
          time: 'Now',
          unread: true,
        };
        // Reveal a manually requested draft even when only mentions were visible.
        update({ items: [item, ...items], next: next + 1, filter: filter === 'mentions' ? 'all' : filter });
      },
    },
    reset: () => update(initial()),
    dispose: () => listeners.clear(),
  };
}
export type InboxSession = ReturnType<typeof createInbox>;
