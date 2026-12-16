import { describe, expect, it } from 'vitest';
import {
  folderItems,
  initialMailbox,
  mailbox,
  visibleMail,
  type MailAction,
  type Mailbox,
} from '../src/mail/mailbox.ts';

function run(...actions: MailAction[]) {
  return actions.reduce(mailbox, initialMailbox());
}
const inbox = (state: Mailbox) => folderItems(state.items, 'Inbox');
const reply: MailAction = { type: 'compose', device: 'desktop', reply: 'sicily' };

describe('Juice Mail demo', () => {
  it('leaves the site accent and theme live through other appearance edits and undo', () => {
    const state = run(
      { type: 'look', patch: { font: 'Mono' } },
      { type: 'archive', id: 'sicily' },
      { type: 'look', patch: { corners: 'Round' } },
      { type: 'undo' },
    );
    expect(state.look).toEqual({ font: 'Mono', corners: 'Round' });
  });

  it('distinguishes an explicit Juice accent from inheritance across reset and undo', () => {
    const customized = run(
      { type: 'look', patch: { accent: 'juice', theme: 'dark' } },
      reply,
      { type: 'edit', id: 'draft-1', patch: { body: 'Keep my reply.' } },
    );
    expect(customized.look).toMatchObject({ accent: 'juice', theme: 'dark' });
    const reset = mailbox(customized, { type: 'reset' });
    expect(reset.look).toEqual({ font: 'Inter', corners: 'Soft' });
    expect(mailbox(reset, { type: 'undo' })).toEqual(customized);
  });

  it('shares flags and mail but lets each window keep its own search and reading position', () => {
    const state = run(
      { type: 'filter', device: 'phone', patch: { query: '  SAMPLEs ' } },
      { type: 'open', device: 'phone', id: 'print' },
      { type: 'star', id: 'print' },
    );
    expect(visibleMail(state.items, state.phone)).toMatchObject([{ id: 'print', unread: false, starred: true }]);
    expect(state.desktop.selected).toBe('sicily');
    expect(visibleMail(state.items, state.desktop)).toHaveLength(8);
    expect(folderItems(state.items, 'Starred').map((item) => item.id)).toContain('print');
    expect(inbox(state).filter((m) => m.unread)).toHaveLength(3);
  });

  it('does not drop an open message out of the unread view until back', () => {
    const reading = run(
      { type: 'filter', device: 'phone', patch: { unread: true } },
      { type: 'open', device: 'phone', id: 'print' },
    );
    expect(visibleMail(reading.items, reading.phone)).toHaveLength(4);
    const back = mailbox(reading, { type: 'back', device: 'phone' });
    expect(visibleMail(back.items, back.phone)).toHaveLength(3);
    expect(back.phone.unread).toBe(true);
  });

  it('restores the original position and star across windows, keeping the new theme', () => {
    const archived = run(
      { type: 'star', id: 'sicily' },
      { type: 'open', device: 'phone', id: 'sicily' },
      { type: 'archive', id: 'sicily' },
      { type: 'look', patch: { accent: 'cobalt', theme: 'dark' } },
    );
    expect(inbox(archived)).toHaveLength(7);
    expect(archived.phone.selected).toBeUndefined();
    const restored = mailbox(archived, { type: 'undo' });
    expect(inbox(restored)[0]).toMatchObject({ id: 'sicily', starred: true });
    expect(restored.desktop.selected).toBe('sicily');
    expect(restored.phone.selected).toBeUndefined();
    expect(restored.look).toMatchObject({ accent: 'cobalt', theme: 'dark' });
    expect(mailbox(restored, { type: 'undo' })).toBe(restored);
  });

  it('keeps the desktop reader at the removed row in the filtered list without reading ahead', () => {
    const reading = run(
      { type: 'filter', device: 'desktop', patch: { unread: true } },
      { type: 'open', device: 'desktop', id: 'type' },
    );
    const moved = mailbox(reading, { type: 'archive', id: 'type', keepReading: true });
    expect(moved.desktop.selected).toBe('keys');
    expect(moved.items.find((row) => row.id === 'keys')?.unread).toBe(true);
    expect(moved.notice?.letterId).toBe('type');
    expect(mailbox(moved, { type: 'undo' })).toEqual(reading);
  });

  it('uses the preceding row at the end and preserves the other preview', () => {
    const moved = run(
      { type: 'open', device: 'phone', id: 'print' },
      { type: 'open', device: 'desktop', id: 'credits' },
      { type: 'archive', id: 'credits', keepReading: true },
    );
    expect(moved.desktop.selected).toBe('dinner');
    expect(moved.phone.selected).toBe('print');
    const unstarred = run(
      { type: 'folder', device: 'desktop', folder: 'Starred' },
      { type: 'open', device: 'desktop', id: 'dinner' },
      { type: 'star', id: 'dinner', keepReading: true },
    );
    expect(unstarred.desktop.selected).toBe('lisbon');
  });

  it('shares one reply draft and sends it once, even if both views submit', () => {
    const draft = run(
      reply,
      { type: 'edit', id: 'draft-1', patch: { body: 'Go with that photo.' } },
      { type: 'compose', device: 'phone', reply: 'sicily' },
    );
    expect(draft.desktop.editing).toBe(draft.phone.editing);
    expect(folderItems(draft.items, 'Drafts')).toHaveLength(1);
    const deliver: MailAction = { type: 'send', id: 'draft-1' };
    const sent = mailbox(draft, deliver);
    expect(mailbox(sent, deliver)).toBe(sent);
    expect(mailbox(sent, { type: 'edit', id: 'draft-1', patch: { body: 'late change' } })).toBe(sent);
    expect(folderItems(sent.items, 'Sent')[0]).toMatchObject({ replyTo: 'sicily', body: 'Go with that photo.' });
    expect(sent.desktop.editing).toBeUndefined();
    expect(sent.phone.editing).toBeUndefined();
    expect(mailbox(sent, { type: 'undo' })).toEqual(draft);
  });

  it('only adds drafts after an edit and never discards an open draft on the other device', () => {
    const empty = run(reply, { type: 'back', device: 'desktop' });
    expect(folderItems(empty.items, 'Drafts')).toHaveLength(0);
    const edited = run(
      reply,
      { type: 'edit', id: 'draft-1', patch: { subject: 'Another cover' } },
      { type: 'compose', device: 'phone' },
      { type: 'back', device: 'phone' },
    );
    expect(folderItems(edited.items, 'Drafts')).toMatchObject([{ subject: 'Another cover' }]);
    expect(mailbox(edited, { type: 'send', id: 'draft-1' })).toBe(edited);
    const reset = mailbox(edited, { type: 'reset' });
    expect(reset.items).toEqual(initialMailbox().items);
    expect(mailbox(reset, { type: 'undo' })).toEqual(edited);
  });

  it('clears stale undo when newer edits would be lost', () => {
    const state = run(
      reply,
      { type: 'archive', id: 'keys' },
      { type: 'edit', id: 'draft-1', patch: { body: 'Keep this.' } },
      { type: 'undo' },
    );
    expect(folderItems(state.items, 'Drafts')[0]?.body).toBe('Keep this.');
    expect(inbox(state).some((item) => item.id === 'keys')).toBe(false);
  });

  it('does not reopen a removed starred message when the other window stars it later', () => {
    const state = run(
      { type: 'folder', device: 'phone', folder: 'Starred' },
      { type: 'open', device: 'phone', id: 'lisbon' },
      { type: 'star', id: 'lisbon' },
      { type: 'star', id: 'lisbon' },
    );
    expect(state.phone.selected).toBeUndefined();
    expect(visibleMail(state.items, state.phone)).toHaveLength(2);
  });
});
