import type { Accent } from '../palette.ts';

export const people = [
  ['Yuna Ito', 'yuna@studio.example'],
  ['Sol Rivera', 'sol@offset.example'],
  ['Flo Ellis', 'flo@studio.example'],
  ['Nia Brooks', 'nia@fieldwork.example'],
  ['Ken Sato', 'ken@studio.example'],
  ['Marcus Bell', 'marcus@radio.example'],
  ['Oona Grey', 'oona@studio.example'],
  ['Enzo Rosa', 'enzo@lab.example'],
  ['Alex Lane', 'alex@fieldwork.example'],
] as const;
export const owner = 8;
export const labels = ['Editorial', 'Studio', 'Travel'] as const;
type Label = (typeof labels)[number];
export const folders = ['Inbox', 'Starred', 'Sent', 'Drafts', 'Archive'] as const;
export type Folder = (typeof folders)[number] | Label;
export type Device = 'desktop' | 'phone';
type DraftFields = { to: string; subject: string; body: string };
export type Letter = DraftFields & {
  id: string;
  author: number;
  time: string;
  folder: Exclude<Folder, 'Starred' | Label>;
  unread?: boolean;
  starred?: boolean;
  label?: Label;
  replyTo?: string;
};

function incoming(
  id: string,
  author: number,
  subject: string,
  body: string,
  time: string,
  label: Label,
  flags?: Partial<Letter>,
): Letter {
  return { id, author, subject, body, time, label, folder: 'Inbox', to: people[owner][1], ...flags };
}
const samples: Letter[] = [
  incoming(
    'sicily',
    0,
    'A week in Sicily',
    'The first rolls are back from the lab. Can we use this shot for the cover?',
    '9:41',
    'Travel',
  ),
  incoming(
    'print',
    1,
    'Print samples are here',
    'We tried the uncoated paper you liked. The blues hold up beautifully on it.\n\nI left the proofs on the long table. Could you mark your pick by noon?',
    '9:18',
    'Studio',
    { unread: true },
  ),
  incoming(
    'type',
    2,
    'A new face for Fieldwork',
    'I set the contents page in a new serif. The headings can run a little longer now.\n\nCould you send me the final place names for the map?',
    '8:52',
    'Editorial',
    { unread: true },
  ),
  incoming(
    'lisbon',
    3,
    'Lisbon, on foot',
    'A slower route through the old city, starting at the ferry and ending at the book market.\n\nI walked it yesterday. We should leave room for a stop at the little bakery on Rua das Flores.',
    'Tue',
    'Travel',
    { starred: true },
  ),
  incoming(
    'keys',
    4,
    'Studio keys',
    'I left both keys in the front desk drawer. The printer is here until six if you want to check the binding sample.',
    'Mon',
    'Studio',
    { unread: true },
  ),
  incoming(
    'songs',
    5,
    'Sunday listening',
    'Here’s our playlist for the drive north. I put your field recording from the harbour right at the beginning.\n\nWhat should we close with?',
    'Mon',
    'Editorial',
    { unread: true },
  ),
  incoming(
    'dinner',
    6,
    'Table for six',
    'I got the table by the window for Friday at seven. Can you let the rest of the team know?',
    'Sun',
    'Studio',
    { starred: true },
  ),
  incoming(
    'credits',
    7,
    'Photo credits',
    'The full contact sheet is ready. The last frame was taken just after sunrise, before the boats came in.\n\nPlease credit the lab on the inside cover.',
    'Sat',
    'Editorial',
  ),
  incoming(
    'route',
    3,
    'The ferry timetable',
    'Good news. The last ferry runs until ten in September. We have time to stay for the evening light.',
    'Fri',
    'Travel',
    { folder: 'Archive' },
  ),
  {
    id: 'brief',
    author: owner,
    to: people[0][1],
    subject: 'The summer issue',
    time: 'Thu',
    folder: 'Sent',
    body: 'I’d love a photo that feels like the first swim of the summer. Do you have anything from Sicily?',
  },
];
export type Look = {
  // Absent color preferences follow the site, including after a cached visit.
  accent?: Accent;
  font: 'Inter' | 'Serif' | 'Mono';
  corners: 'Square' | 'Soft' | 'Round';
  theme?: 'light' | 'dark';
};
export type View = { folder: Folder; query: string; unread: boolean; selected?: string; editing?: string };
type Snapshot = { items: Letter[]; desktop: View; phone: View; look: Look; serial: number };
export const notices = {
  reset: 'Demo reset',
  send: 'Sent in demo',
  discard: 'Draft discarded',
  restore: 'Moved to inbox',
  archive: 'Message archived',
} as const;
export type Mailbox = Snapshot & { notice?: { kind: keyof typeof notices; before: Snapshot; letterId?: string } };
export function initialMailbox(): Mailbox {
  return {
    items: samples,
    desktop: { folder: 'Inbox', query: '', unread: false, selected: 'sicily' },
    phone: { folder: 'Inbox', query: '', unread: false },
    look: { font: 'Inter', corners: 'Soft' },
    serial: 0,
  };
}

export function correspondent(item: Letter) {
  if (item.author !== owner) return people[item.author]![0];
  return people.find(([, email]) => email === item.to)?.[0] || item.to || 'No recipient';
}
function replyFields(parent?: Letter) {
  return {
    to: parent ? (parent.author === owner ? parent.to : people[parent.author]![1]) : '',
    subject: parent ? 'Re: ' + parent.subject.replace(/^Re: /i, '') : '',
  };
}
function emptyDraft(item: Letter, items: Letter[]) {
  if (item.folder !== 'Drafts' || item.body.trim()) return false;
  const original = replyFields(item.replyTo ? items.find((m) => m.id === item.replyTo) : undefined);
  return original.to === item.to.trim() && original.subject === item.subject.trim();
}
export function folderItems(items: Letter[], folder: Folder) {
  return items.filter((item) => {
    if (folder === 'Starred') return item.starred;
    if (folder === 'Drafts') return item.folder === folder && !emptyDraft(item, items);
    return item.folder === folder || item.label === folder;
  });
}
export function visibleMail(items: Letter[], view: View) {
  const q = view.query.trim().toLowerCase();
  return folderItems(items, view.folder).filter(
    (item) =>
      // An opened unread message stays in place until the reader moves on.
      (!view.unread || item.unread || view.selected === item.id) &&
      (!q ||
        [correspondent(item), item.to, people[item.author]![1], item.subject, item.body].some((v) =>
          v.toLowerCase().includes(q),
        )),
  );
}

// A row disappears from a filtered list at its current index. Prefer its
// successor, or the preceding row when the last visible message leaves.
export function adjacentMail(rows: Letter[], id: string) {
  const i = rows.findIndex((row) => row.id === id);
  return i < 0 ? undefined : (rows[i + 1] ?? rows[i - 1])?.id;
}

export type MailAction =
  | { type: 'look'; patch: Partial<Look> }
  | { type: 'folder'; device: Device; folder: Folder }
  | { type: 'filter'; device: Device; patch: Partial<Pick<View, 'query' | 'unread'>> }
  | { type: 'open'; device: Device; id: string }
  | { type: 'compose'; device: Device; reply?: string }
  | { type: 'back'; device: Device }
  | { type: 'edit'; id: string; patch: Partial<DraftFields> }
  | { type: 'star' | 'archive'; id: string; keepReading?: boolean }
  | { type: 'mark'; id: string }
  | { type: 'send' | 'discard'; id: string }
  | { type: 'reset' }
  | { type: 'undo' | 'dismiss' };

export function mailbox(state: Mailbox, action: MailAction): Mailbox {
  const { notice, ...before } = state;
  const { items } = state;
  const current = 'id' in action ? items.find((m) => m.id === action.id) : undefined;
  const update = (m: Letter) => items.map((item) => (item.id === m.id ? m : item));
  const removeSelection = (v: View, id: string, keepReading?: boolean) => {
    if (v.selected !== id) return v;
    return { ...v, selected: keepReading ? adjacentMail(visibleMail(items, v), id) : undefined };
  };
  const move = (device: Device, view: View, data = items): Mailbox => {
    const other = state[device === 'phone' ? 'desktop' : 'phone'];
    // Untouched compose windows are ephemeral. Keep a draft open on the other device.
    const next = data.filter((m) => m.id === other.editing || m.id === view.editing || !emptyDraft(m, data));
    return { ...before, items: next, [device]: view };
  };
  switch (action.type) {
    case 'undo':
      return notice?.before ?? state;
    case 'dismiss':
      return before;
    case 'reset':
      return { ...initialMailbox(), notice: { kind: 'reset', before } };
    case 'look':
      return {
        ...state,
        look: { ...state.look, ...action.patch },
        notice: notice && { ...notice, before: { ...notice.before, look: { ...notice.before.look, ...action.patch } } },
      };
    case 'folder':
      return move(action.device, { folder: action.folder, query: '', unread: false });
    case 'filter':
      return move(action.device, { ...state[action.device], ...action.patch, selected: undefined, editing: undefined });
    case 'back': {
      const view = state[action.device];
      return move(action.device, { ...view, editing: undefined, selected: view.editing ? view.selected : undefined });
    }
    case 'open': {
      if (!current) return state;
      const view = state[action.device];
      if (current.folder === 'Drafts') return move(action.device, { ...view, editing: current.id });
      return move(
        action.device,
        { ...view, selected: current.id, editing: undefined },
        current.unread ? update({ ...current, unread: false }) : items,
      );
    }
    case 'compose': {
      const parent = action.reply ? items.find((m) => m.id === action.reply) : undefined;
      const existing = parent && items.find((m) => m.folder === 'Drafts' && m.replyTo === parent.id);
      const view = state[action.device];
      if (existing) return move(action.device, { ...view, editing: existing.id });
      const draft: Letter = {
        id: 'draft-' + (state.serial + 1),
        time: 'Now',
        author: owner,
        folder: 'Drafts',
        body: '',
        replyTo: parent?.id,
        ...replyFields(parent),
      };
      return { ...move(action.device, { ...view, editing: draft.id }, [draft, ...items]), serial: state.serial + 1 };
    }
    case 'edit':
      if (current?.folder !== 'Drafts') return state;
      return { ...before, items: update({ ...current, ...action.patch }) };
    case 'discard':
    case 'send': {
      if (current?.folder !== 'Drafts') return state;
      const send = action.type === 'send';
      if (send && (!current.to.trim() || !current.subject.trim() || !current.body.trim())) return state;
      const remaining = items.filter((m) => m !== current);
      const next: Letter[] = send
        ? [{ ...current, to: current.to.trim(), subject: current.subject.trim(), folder: 'Sent' }, ...remaining]
        : remaining;
      const close = (v: View) => (v.editing === current.id ? { ...v, editing: undefined } : v);
      return {
        ...before,
        items: next,
        desktop: close(state.desktop),
        phone: close(state.phone),
        notice: { kind: action.type, before },
      };
    }
    case 'archive': {
      if (!current || (current.folder !== 'Inbox' && current.folder !== 'Archive')) return state;
      const restore = current.folder === 'Archive';
      const phone = removeSelection(state.phone, current.id);
      const movedOut = state.desktop.folder === 'Inbox' || state.desktop.folder === 'Archive';
      return {
        ...before,
        items: update({ ...current, folder: restore ? 'Inbox' : 'Archive' }),
        phone,
        desktop: movedOut ? removeSelection(state.desktop, current.id, action.keepReading) : state.desktop,
        notice: { kind: restore ? 'restore' : 'archive', before: { ...before, phone }, letterId: current.id },
      };
    }
    case 'mark':
    case 'star': {
      if (!current || current.folder === 'Drafts') return state;
      if (action.type === 'mark') return { ...before, items: update({ ...current, unread: !current.unread }) };
      const unpin = (v: View, keepReading?: boolean) =>
        current.starred && v.folder === 'Starred' ? removeSelection(v, current.id, keepReading) : v;
      return {
        ...before,
        phone: unpin(state.phone),
        desktop: unpin(state.desktop, action.keepReading),
        items: update({ ...current, starred: !current.starred }),
      };
    }
  }
}
