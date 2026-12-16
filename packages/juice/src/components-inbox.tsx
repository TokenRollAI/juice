'use client';
import {
  forwardRef, useRef, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type ReactNode,
} from 'react';
import { useIsPresent } from 'motion/react';
import { clsx } from 'clsx';
import { Archive, AtSign, Check, CheckCheck, Download, Inbox, MessageSquare, Plus, Tag, Undo2 } from 'lucide-react';
import { Button, IconButton } from './button.tsx';
import { SegmentedControl } from './components.tsx';
import { useControllableState, useIsomorphicLayoutEffect, useJuiceAgentNode, useJuiceMotion, useJuiceMotionEnabled } from './behaviors.tsx';
import { inertValue } from './react-compat.ts';
import { pressEvents } from './press.ts';
import {
  badgeText, bellPaths, createBadgeFeedback, createBellFeedback, filterInbox, focusNextNotification, restoreInboxFocus, inboxActions,
  inboxLabels, inboxState, initialInbox, unreadCount, type InboxItem, type InboxLabels, type InboxUndo, type InboxView,
} from './inbox.ts';

export type NotificationBadgeProps = HTMLAttributes<HTMLSpanElement> & {
  count: number;
  max?: number;
  variant?: 'count' | 'dot';
};

function useArrivalMotion(create: typeof createBadgeFeedback, total: number, active: boolean) {
  const node = useRef<HTMLSpanElement>(null);
  const effect = useRef<ReturnType<typeof create> | undefined>(undefined);
  useIsomorphicLayoutEffect(() => {
    const element = node.current;
    if (!element) return;
    const controller = create(element, total);
    effect.current = controller;
    return () => controller.stop();
  }, [create]);
  useIsomorphicLayoutEffect(() => effect.current?.update(total, active), [total, active]);
  return node;
}

export function NotificationBadge({ count, max = 99, variant = 'count', className, ...rest }: NotificationBadgeProps) {
  const total = unreadCount(count);
  const active = useJuiceMotionEnabled();
  const ref = useArrivalMotion(createBadgeFeedback, total, active);
  const text = badgeText(total, max);
  return (
    <span {...rest} ref={ref} className={clsx('j-notification-badge', className)}
      dir="ltr" data-variant={variant} data-length={text.length} data-empty={!total}
      data-animate={active ? undefined : 'off'} aria-hidden={total ? rest['aria-hidden'] : true}>
      <span className="j-notification-digits">
        <span data-previous="" aria-hidden="true" />
        <span data-current="">{text}</span>
      </span>
    </span>
  );
}

export type NotificationBellProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  count: number;
  max?: number;
  badge?: 'count' | 'dot';
  size?: number;
  muted?: boolean;
  label?: string;
};

export const NotificationBell = forwardRef<HTMLButtonElement, NotificationBellProps>(function NotificationBell(
  { count, max, badge, size = 44, muted = false, label = 'Notifications', className, style, ...rest }, ref,
) {
  const active = useJuiceMotionEnabled();
  const total = unreadCount(count);
  const icon = useArrivalMotion(createBellFeedback, total, active && !muted);
  const diameter = Number.isFinite(size) ? Math.max(36, size) : 44;
  return (
    <Button
      type="button" variant="ghost" size="icon"
      aria-label={`${label}, ${total} unread`}
      {...rest}
      className={clsx('j-notification-bell', className)}
      data-muted={muted}
      ref={ref}
      style={{ '--j-icon-size': diameter + 'px', ...style } as CSSProperties}
    >
      <span className="j-notification-glyph" ref={icon} aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="currentColor">
          <g data-bell-body="">
            <path d={bellPaths.body} />
            <path data-bell-clapper="" d={bellPaths.clapper} />
          </g>
          <path data-bell-echo="" d={bellPaths.echo} />
          <path data-bell-slash="" pathLength={1} d={bellPaths.slash} />
        </svg>
        <NotificationBadge count={total} max={max} variant={badge} />
      </span>
    </Button>
  );
});

export type InboxNotification = InboxItem;
export type NotificationCenterLabels = InboxLabels;
export type NotificationFilter = InboxView;
export type NotificationUndo = InboxUndo;
export type NotificationCenterProps = {
  id?: string;
  title?: string;
  className?: string;
  embedded?: boolean;
  notifications?: InboxNotification[];
  defaultNotifications?: InboxNotification[];
  onNotificationsChange?: (items: InboxNotification[]) => void;
  /** Keep the last reversible edit with the list across remounts. Pass null to clear it. */
  undoEntry?: NotificationUndo | null;
  onUndoEntryChange?: (entry: NotificationUndo | null) => void;
  filter?: NotificationFilter;
  defaultFilter?: NotificationFilter;
  onFilterChange?: (filter: NotificationFilter) => void;
  onReceive?: () => void;
  muted?: boolean;
  defaultMuted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  labels?: Partial<NotificationCenterLabels>;
};

const inboxIcons = { mention: AtSign, reply: MessageSquare, release: Tag, export: Download, task: Check };

// Keep the row in flow while closing, but immediately remove its actions
// from keyboard navigation, pointer hit testing and the accessibility tree.
function InboxTransition({ item, children }: { item?: InboxItem; children: ReactNode }) {
  const present = useIsPresent();
  const motion = useJuiceMotion();
  const MotionItem = motion.adapter.div;
  const collapsed = { height: 0, opacity: 0 };
  return (
    <MotionItem
      className="j-inbox-entry"
      role={item ? 'listitem' : undefined}
      data-inbox-id={item?.id}
      data-unread={item?.unread}
      inert={present ? undefined : inertValue}
      aria-hidden={!present || undefined}
      initial={motion.active ? collapsed : false}
      animate={{ height: 'auto', opacity: 1 }}
      exit={motion.active ? collapsed : undefined}
      transition={{ ...motion.spring('bouncy', { bounded: true }), restDelta: 0.65, restSpeed: 12, opacity: { duration: motion.active ? 0.16 : 0 } }}
    >
      {children}
    </MotionItem>
  );
}

export function NotificationCenter({
  id, title, className, embedded, notifications, defaultNotifications, onNotificationsChange, filter: selected,
  undoEntry, onUndoEntryChange,
  defaultFilter = 'all', onFilterChange, muted: quiet, defaultMuted = false, onMutedChange, onReceive, labels,
}: NotificationCenterProps = {}) {
  const nodeId = id ?? (!notifications && !defaultNotifications ? 'notification-center' : undefined);
  const jm = useJuiceMotion();
  const copy = { ...inboxLabels, ...labels };
  const [items, setItems] = useControllableState({
    value: notifications, defaultValue: defaultNotifications ?? initialInbox, onChange: onNotificationsChange,
  });
  const [filter, setFilter] = useControllableState({ value: selected, defaultValue: defaultFilter, onChange: onFilterChange });
  const [muted, setMuted] = useControllableState({ value: quiet, defaultValue: defaultMuted, onChange: onMutedChange });
  const [change, setChange] = useControllableState<NotificationUndo | null>({
    value: undoEntry, defaultValue: null, onChange: onUndoEntryChange,
  });
  const state = { items, filter, muted, change: change ?? undefined };
  const actions = inboxActions(() => state, {
    items: setItems, filter: setFilter, muted: setMuted, change: entry => setChange(entry ?? null), receive: onReceive,
  });
  const snapshot = inboxState(state);
  const visible = filterInbox(items, filter);
  const unread = snapshot.unread;
  const filters = (['all', 'unread', 'mentions'] as const).map((value) => ({ value, label: copy[value] }));
  const Presence = jm.adapter.AnimatePresence;
  const status = change
    ? change.kind === 'archive' ? copy.archived : change.kind === 'read' ? copy.read : copy.markedUnread
    : copy.unreadTotal(unread);
  useJuiceAgentNode(nodeId, 'NotificationCenter', snapshot, actions);
  return (
    <section id={nodeId} aria-label={title ?? copy.inbox}
      className={clsx('j-inbox', !embedded && 'j-slab', className)} data-embedded={embedded || undefined}
      data-animate={jm.active ? undefined : 'off'}>
      <header className="j-inbox-header">
        <div className="j-inbox-name"><h2>{title ?? copy.inbox}</h2>{muted && <span>{copy.muted}</span>}</div>
        <div className="j-inbox-tools">
          {onReceive && <Button variant="secondary" size="sm" leftIcon={<Plus size={15} />} onClick={onReceive}>{copy.add}</Button>}
          <NotificationBell count={unread} muted={muted} size={embedded ? 44 : 38}
            aria-label={`${muted ? copy.unmute : copy.mute}, ${copy.unreadTotal(unread)}`}
            title={muted ? copy.unmute : copy.mute} onClick={() => setMuted(!muted)} />
        </div>
      </header>
      <div className="j-inbox-toolbar">
        <SegmentedControl className="j-inbox-filter" role="group" aria-label={copy.filter}
          value={filter} options={filters} onChange={setFilter} />
        <Button size="sm" variant="ghost" leftIcon={<CheckCheck size={15} />} aria-disabled={!unread}
          onClick={actions.markAllRead}>{copy.markAll}</Button>
      </div>
      <div className="j-inbox-list" role={visible.length ? 'list' : 'group'} aria-label={title ?? copy.inbox}>
        <Presence initial={false}>
          {visible.map((item) => {
            const Icon = inboxIcons[item.kind];
            return (
              <InboxTransition key={'row:' + item.id} item={item}>
                <div className="j-inbox-row">
                  <button {...pressEvents} type="button" className="j-inbox-read j-press-row"
                    onClick={(event) => {
                      if (filter === 'unread') focusNextNotification(event.currentTarget);
                      if (item.unread) actions.markRead(item.id);
                      else actions.markUnread(item.id);
                    }}>
                    <span className="j-inbox-symbol" data-kind={item.kind} aria-hidden="true"><Icon size={17} /></span>
                    <span className="j-inbox-message"><strong>{item.title}</strong><span>{item.detail}</span></span>
                    <span className="j-inbox-when">{item.time}</span>
                    <span className="j-sr-only">{item.unread ? copy.markRead : copy.markUnread}</span>
                  </button>
                  <IconButton className="j-inbox-archive" variant="ghost" size="md" label={copy.archive + ' ' + item.title}
                    title={copy.archive} onClick={(event) => {
                      focusNextNotification(event.currentTarget);
                      actions.archive(item.id);
                    }}><Archive size={16} /></IconButton>
                </div>
              </InboxTransition>
            );
          })}
          {!visible.length && (
            <InboxTransition key="empty">
              <div className="j-inbox-empty">
                <Inbox size={24} aria-hidden="true" />
                <span>{filter === 'mentions' ? copy.noMentions : copy.empty}</span>
                {filter !== 'all' && <Button size="sm" variant="secondary" onClick={event => {
                  restoreInboxFocus(event.currentTarget);
                  setFilter('all');
                }}>{copy.showAll}</Button>}
              </div>
            </InboxTransition>
          )}
        </Presence>
      </div>
      <footer className="j-inbox-foot">
        <span role="status" aria-atomic="true">{status}</span>
        {change && <Button size="sm" variant="ghost" leftIcon={<Undo2 size={14} />} onClick={event => {
          restoreInboxFocus(event.currentTarget, change);
          actions.undo();
        }}>{copy.undo}</Button>}
      </footer>
    </section>
  );
}
