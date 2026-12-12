import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { NotificationBadge, NotificationBell, NotificationCenter } from '../src/components-inbox.tsx';
import {
  badgeText, createBellFeedback, editInbox, filterInbox, inboxActions, inboxState, initialInbox, undoInboxEdit,
  type InboxItem, type InboxUndo, type InboxView,
} from '../src/inbox.ts';

const arrival: InboxItem = {
  id: 'arrival', kind: 'mention', unread: true, title: 'New draft', detail: 'Private details', time: 'Now',
};

describe('notification inbox', () => {
  it('restores the undo control independently of the current message list', () => {
    const undoEntry = { kind: 'archive', item: arrival } as const;
    const html = renderToStaticMarkup(<NotificationCenter notifications={[]} undoEntry={undoEntry} />);
    expect(html).toContain('Undo');
    expect(html).not.toContain(arrival.detail);
    expect(renderToStaticMarkup(<NotificationCenter notifications={[]} undoEntry={null} />)).not.toContain('Undo');
  });

  it('undoes only the unread flags it changed, even if the list changed again', () => {
    const original = structuredClone(initialInbox);
    const { items, undo } = editInbox(original, 'read')!;
    expect(editInbox(items, 'read')).toBeUndefined();
    expect(original).toEqual(initialInbox);
    const latest = [arrival, ...items.slice(1)];
    const restored = undoInboxEdit(latest, undo);
    expect(restored).toEqual([arrival, ...original.slice(1)]);
    expect(filterInbox(restored, 'mentions')).toEqual([arrival]);
    expect(filterInbox(restored, 'unread')).toEqual([arrival, original[1]]);
  });

  it('restores an archive in sequence without replacing an updated or reintroduced item', () => {
    const result = editInbox(initialInbox, 'archive', initialInbox[1]!.id)!;
    expect(undoInboxEdit([arrival, ...result.items], result.undo)).toEqual([arrival, ...initialInbox]);
    const newer = [{ ...initialInbox[1]!, title: 'Edited elsewhere' }, ...result.items];
    expect(undoInboxEdit(newer, result.undo)).toBe(newer);
    expect(editInbox([], 'archive', 'absent')).toBeUndefined();
  });

  it('keeps message copy out of snapshots and validates payloads before edits', () => {
    const read = () => ({ items: [arrival], filter: 'unread' as InboxView, muted: false });
    const change = vi.fn<(change?: InboxUndo) => void>();
    const actions = inboxActions(read, { items: vi.fn(), filter: vi.fn(), muted: vi.fn(), change });
    expect(inboxState(read())).toEqual({
      notifications: [{ id: 'arrival', kind: 'mention', unread: true }],
      filter: 'unread', muted: false, canUndo: false, visibleIds: ['arrival'], unread: 1,
    });
    expect(actions.setMuted('false' as unknown as boolean)).toBe(false);
    expect(actions.setFilter('other' as InboxView)).toBe(false);
    expect(actions.archive('missing')).toBe(false);
    expect(actions.undo()).toBe(false);
    expect(actions.receive).toBeUndefined();
    expect(change).not.toHaveBeenCalled();
    actions.markRead(arrival.id);
    expect(change).toHaveBeenCalledWith({ kind: 'read', ids: ['arrival'] });
  });

  it('announces the actual count and retains the empty target during server rendering', () => {
    expect(badgeText(Infinity, 10)).toBe('0');
    expect(badgeText(-1, 10)).toBe('0');
    expect(badgeText(9.9, 9)).toBe('9');
    expect(badgeText(12, 9)).toBe('9+');
    const html = renderToStaticMarkup(<NotificationBell count={102} muted />);
    expect(html).toContain('Notifications, 102 unread');
    expect(html).toContain('data-muted="true"');
    expect(html).toContain('99+');
    expect(renderToStaticMarkup(<NotificationBadge count={0} />)).toContain('data-empty="true"');
    const empty = renderToStaticMarkup(<NotificationCenter notifications={[]} defaultFilter="mentions" />);
    expect(empty).toContain('No mentions');
    expect(empty).toContain('Show all');
  });

  it('continues a strike from the current frame and stops all movement when muted', () => {
    const strikes: Array<{ frames: Keyframe[]; cancel: ReturnType<typeof vi.fn> }> = [];
    const body = {
      animate(frames: Keyframe[]) {
        const strike = { frames, cancel: vi.fn(), currentTime: 100, playState: 'running' };
        strikes.push(strike);
        return strike;
      },
    };
    const root = { querySelector: (selector: string) => selector === '[data-bell-body]' ? body : null };
    const effect = createBellFeedback(root as unknown as HTMLElement, 5);
    effect.update(5, true);
    effect.update(4, true);
    expect(strikes).toHaveLength(0);
    effect.update(5, true);
    effect.update(6, true);
    expect(strikes[0]!.cancel).toHaveBeenCalledOnce();
    expect(strikes[1]!.frames[0]).toEqual(strikes[0]!.frames[6]);
    for (let n = 7; n < 43; n++) effect.update(n, true);
    for (const { frames } of strikes) {
      expect(frames.at(-1)?.transform).toBe('rotate(0deg)');
      expect(frames.every(frame => Math.abs(parseFloat(String(frame.transform).slice(7))) <= 28)).toBe(true);
    }
    const count = strikes.length;
    effect.update(44, false);
    effect.update(44, true);
    expect(strikes.at(-1)?.cancel).toHaveBeenCalledOnce();
    expect(strikes).toHaveLength(count);
  });
});
