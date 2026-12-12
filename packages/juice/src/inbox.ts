/** Shared data and motion for the React and Vue inboxes. */
export type InboxItem = {
  id: string;
  kind: 'mention' | 'reply' | 'release' | 'export' | 'task';
  title: string;
  detail: string;
  time: string;
  unread: boolean;
};

export type InboxView = 'all' | 'unread' | 'mentions';
export type InboxUndo =
  | { kind: 'read' | 'unread'; ids: string[] }
  | { kind: 'archive'; item: InboxItem; before?: string };

export function unreadCount(count: number) {
  return Number.isFinite(count) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(count))) : 0;
}

export function badgeText(count: number, max: number) {
  const cap = unreadCount(max) || 99;
  const total = unreadCount(count);
  return total > cap ? cap + '+' : String(total);
}

export function filterInbox(items: readonly InboxItem[], filter: InboxView) {
  return items.filter((item) => filter === 'all' || (filter === 'unread' ? item.unread : item.kind === 'mention'));
}

/** Store only what changed. Undoing an older action should not lose mail
 * that arrived in the meantime, or recreate a row deleted on another device. */
export function editInbox(items: InboxItem[], kind: 'read' | 'unread' | 'archive', id?: string) {
  if (kind === 'archive') {
    const index = items.findIndex((item) => item.id === id);
    const item = items[index];
    if (!item) return;
    const undo: InboxUndo = { kind: 'archive', item, before: items[index + 1]?.id };
    return { items: items.filter((entry) => entry.id !== id), undo };
  }
  const ids: string[] = [];
  const unread = kind === 'unread';
  const next = items.map((item) => {
    if ((id !== undefined && item.id !== id) || item.unread === unread) return item;
    ids.push(item.id);
    return { ...item, unread };
  });
  if (!ids.length) return;
  const undo: InboxUndo = { kind, ids };
  return { items: next, undo };
}

export function undoInboxEdit(items: InboxItem[], change: InboxUndo) {
  if (change.kind === 'archive') {
    if (items.some((item) => item.id === change.item.id)) return items;
    const index = items.findIndex((item) => item.id === change.before);
    const next = items.slice();
    next.splice(index < 0 ? items.length : index, 0, change.item);
    return next;
  }
  const ids = new Set(change.ids);
  return items.map((item) => ids.has(item.id) ? { ...item, unread: change.kind === 'read' } : item);
}

// A bell is struck twice, with a smaller return impulse. Each new strike
// continues the residual motion of the previous one on the browser's clock.
// Sum angles before limiting travel so a rapid burst can't snap or drift.
const decay = 20 / (2 * 0.9);
const frequency = Math.sqrt(280 / 0.9 - decay ** 2);
const response = (t: number) => t > 0 ? Math.exp(-decay * t) * Math.sin(frequency * t) : 0;
type Impulse = { age: number; amplitude: number };

function bellFrames(impulses: Impulse[], clapper = false) {
  const limit = clapper ? 36 : 28;
  return Array.from({ length: 43 }, (_, i) => {
    const elapsed = i / 60 - (clapper ? 0.032 : 0);
    const angle = impulses.reduce((sum, { age, amplitude }) => {
      const t = elapsed + age;
      return sum + amplitude * (response(t) - 0.92 * response(t - 0.099));
    }, 0);
    const degrees = i === 42 ? 0 : limit * Math.tanh(angle * (clapper ? -3.77 : 2.6) / limit);
    return { transform: `rotate(${degrees}deg)` };
  });
}

export function createBellFeedback(root: HTMLElement, initial: number) {
  const bell = root.querySelector<SVGElement>('[data-bell-body]');
  const clapper = root.querySelector<SVGElement>('[data-bell-clapper]');
  const echo = root.querySelector<SVGElement>('[data-bell-echo]');
  let animations: Animation[] = [];
  let previous = initial;
  let impulses: Impulse[] = [];
  let energy = 0;
  let direction = 1;
  function stop() {
    for (const animation of animations) animation.cancel();
    animations = [];
    impulses = [];
    energy = 0;
  }
  function update(count: number, enabled: boolean) {
    const delta = count - previous;
    previous = count;
    if (!enabled || !count) return stop();
    if (delta <= 0 || !bell?.animate) return;
    const last = animations[0];
    const age = last && last.playState !== 'finished' ? Number(last.currentTime ?? 0) / 1000 : Infinity;
    energy = Math.min(4, energy * Math.exp(-age / 0.44) + delta);
    direction = age < 0.34 ? -direction : 1;
    impulses = impulses.map((note) => ({ ...note, age: note.age + age })).filter(note => note.age < 0.7).slice(-12);
    impulses.push({ age: 0, amplitude: direction * (12 + 5 * energy) });
    for (const animation of animations) animation.cancel();
    const timing = { duration: 700, easing: 'linear' };
    animations = [bell.animate(bellFrames(impulses), timing)];
    if (clapper) animations.push(clapper.animate(bellFrames(impulses, true), timing));
    if (echo) animations.push(echo.animate([
      { opacity: 0, scale: '0.82' }, { opacity: 0.95, scale: '0.98', offset: 0.28 }, { opacity: 0, scale: '1.1' },
    ], { duration: 360, easing: 'ease-out' }));
  }
  return { update, stop };
}

export function createBadgeFeedback(root: HTMLElement, initial: number) {
  let previous = initial;
  let motion: Animation[] = [];
  const number = root.querySelector<HTMLElement>('[data-current]')!;
  const outgoing = root.querySelector<HTMLElement>('[data-previous]')!;
  let lastText = number.textContent;
  function stop() {
    for (const animation of motion) animation.cancel();
    motion = [];
  }
  function update(count: number, enabled: boolean) {
    const from = previous;
    previous = count;
    const before = lastText;
    lastText = number.textContent;
    if (!enabled || !root.animate) { stop(); return; }
    if (count === from) return;
    stop();
    const sign = count < from ? -1 : 1;
    const timing = { duration: 230, easing: 'cubic-bezier(0.22, 0.8, 0.28, 1)' };
    if (!count || !from || !before || !lastText) return;
    if (before !== lastText) {
      outgoing.textContent = before;
      motion.push(outgoing.animate([{ transform: 'translateY(0)', opacity: 1 },
        { transform: `translateY(${-sign * 104}%)`, opacity: 0 }], timing));
      motion.push(number.animate([{ transform: `translateY(${sign * 104}%)`, opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 }], timing));
    }
    if (count > from) motion.push(root.animate([{ scale: '1' }, { scale: '1.14', offset: 0.35 }, { scale: '1' }], timing));
  }
  return { update, stop };
}

export const inboxLabels = {
  all: 'All', unread: 'Unread', mentions: 'Mentions', filter: 'Filter notifications',
  mute: 'Mute notifications', unmute: 'Unmute notifications', add: 'New activity',
  markRead: 'Mark as read', markUnread: 'Mark as unread', markAll: 'Mark all read',
  empty: 'All caught up', noMentions: 'No mentions', showAll: 'Show all',
  archived: 'Notification archived', read: 'Marked as read', markedUnread: 'Marked as unread',
  undo: 'Undo', archive: 'Archive', restored: 'Restored', muted: 'Muted', inbox: 'Inbox',
  unreadTotal: (count: number) => count + ' unread',
};
export type InboxLabels = typeof inboxLabels;
export const initialInbox: InboxItem[] = [
  { id: 'mention', kind: 'mention', title: 'Linnea mentioned you', detail: 'Can you check the focus order in the reader?', time: '6m', unread: true },
  { id: 'approved', kind: 'reply', title: 'New reply on your review', detail: 'The keyboard shortcuts are ready to test.', time: '24m', unread: true },
  { id: 'published', kind: 'release', title: 'Reader 2.4 is live', detail: 'The new version is available on the web.', time: '1h', unread: false },
];

type InboxState = {
  items: InboxItem[];
  filter: InboxView;
  muted: boolean;
  change?: InboxUndo;
};

export function inboxState({ items, filter, change, muted }: InboxState) {
  return {
    // Keep message copy out of the agent snapshot.
    notifications: items.map(({ id, kind, unread }) => ({ id, kind, unread })),
    filter, muted,
    unread: items.filter(item => item.unread).length,
    visibleIds: filterInbox(items, filter).map(item => item.id),
    canUndo: Boolean(change),
  };
}

export function inboxActions(read: () => InboxState, update: {
  items: (items: InboxItem[]) => void;
  filter: (filter: InboxView) => void;
  muted: (muted: boolean) => void;
  change: (change?: InboxUndo) => void;
  receive?: () => void;
}) {
  function apply(kind: 'read' | 'unread' | 'archive', id?: string) {
    const result = editInbox(read().items, kind, id);
    if (!result) return false;
    update.items(result.items);
    update.change(result.undo);
  }
  function undo() {
    const { items, change } = read();
    if (!change) return false;
    update.items(undoInboxEdit(items, change));
    update.change();
  }
  return {
    setFilter: (filter: InboxView) => {
      if (filter !== 'all' && filter !== 'unread' && filter !== 'mentions') return false;
      update.filter(filter);
    },
    setMuted: (next: boolean) => {
      if (typeof next !== 'boolean') return false;
      update.muted(next);
    },
    markRead: (id: string) => typeof id === 'string' && apply('read', id),
    markUnread: (id: string) => typeof id === 'string' && apply('unread', id),
    markAllRead: () => apply('read'),
    archive: (id: string) => typeof id === 'string' && apply('archive', id),
    undo,
    restore: undo,
    ...(update.receive && { receive: update.receive }),
  };
}

function focusInsideInbox(section: Element, target?: HTMLElement | null) {
  const control = target ?? section.querySelector<HTMLElement>('.j-inbox-filter [aria-pressed="true"]');
  if (!control) return;
  control.focus({ preventScroll: true });
  const list = control.closest('.j-inbox-list');
  if (!list) return;
  const field = list.getBoundingClientRect();
  const row = control.getBoundingClientRect();
  if (row.bottom > field.bottom - 5) list.scrollTop += row.bottom - field.bottom + 5;
  else if (row.top < field.top + 5) list.scrollTop += row.top - field.top - 5;
}

export function focusNextNotification(button: HTMLElement) {
  if (button.ownerDocument.activeElement !== button) return;
  const section = button.closest('.j-inbox');
  const row = button.closest('[role="listitem"]');
  if (!section || !row) return;
  const rows = Array.from(section.querySelectorAll('[role="listitem"]:not([inert])'));
  const index = rows.indexOf(row);
  if (index === -1) return;
  const adjacent = rows[index + 1] ?? rows[index - 1];
  focusInsideInbox(section, adjacent?.querySelector<HTMLElement>('.j-inbox-read'));
}

export function restoreInboxFocus(button: HTMLElement, change?: InboxUndo) {
  if (button.ownerDocument.activeElement !== button) return;
  const section = button.closest('.j-inbox');
  const id = change?.kind === 'archive' ? change.item.id : change?.ids[0];
  if (!section) return;
  // React and Vue commit before the next frame. Do not steal focus if
  // another action, e.g. fast Tab, already moved it.
  button.ownerDocument.defaultView?.requestAnimationFrame(() => {
    const doc = section.ownerDocument;
    if (!section.isConnected || (doc.activeElement !== doc.body && doc.activeElement !== button)) return;
    const row = Array.from(section.querySelectorAll<HTMLElement>('[data-inbox-id]:not([inert])'))
      .find(entry => entry.dataset.inboxId === id);
    focusInsideInbox(section, row?.querySelector<HTMLElement>('.j-inbox-read'));
  });
}

export const bellPaths = {
  body: 'M15.6 7a2.4 2.4 0 0 1 4.8 0c4.25 1.16 7 4.88 7.12 9.3.09 3.49.78 4.38 2.09 6.43 1.37 2.15.16 4.19-2.35 4.19H8.74c-2.51 0-3.72-2.04-2.35-4.19 1.31-2.05 2-2.94 2.09-6.43C8.6 11.88 11.35 8.16 15.6 7Z',
  clapper: 'M14 28.6h8a4.1 4.1 0 0 1-8 0Z',
  echo: 'M7.8 5.7A15 15 0 0 0 3.3 15M28.2 5.7a15 15 0 0 1 4.5 9.3',
  slash: 'M5 5l26 26',
} as const;
