import {
  computed, defineComponent, h, onBeforeUnmount, onMounted, ref, TransitionGroup, watch, type PropType, type ButtonHTMLAttributes,
} from 'vue';
import {
  badgeText, bellPaths, createBadgeFeedback, createBellFeedback, filterInbox, focusNextNotification, restoreInboxFocus,
  inboxActions, inboxLabels, inboxState, initialInbox, unreadCount,
  type InboxItem, type InboxLabels, type InboxUndo, type InboxView,
} from './internal/core.ts';
import { icon, JButton, type NativeControl } from './forms.ts';
import { JSegmentedControl } from './primitives.ts';
import { pressEvents, useJuiceMotion, useJuiceAgentNode, useModel } from './runtime.ts';

export type InboxNotification = InboxItem;
export type NotificationCenterLabels = InboxLabels;
export type NotificationFilter = InboxView;
export type NotificationUndo = InboxUndo;

function useArrivalMotion(create: typeof createBadgeFeedback, read: () => number, enabled: () => boolean) {
  const node = ref<HTMLElement | null>(null);
  let effect: ReturnType<typeof create> | undefined;
  onMounted(() => {
    if (node.value) effect = create(node.value, read());
  });
  watch([read, enabled], () => effect?.update(read(), enabled()), { flush: 'post' });
  onBeforeUnmount(() => effect?.stop());
  return node;
}

const badgeType = String as PropType<'count' | 'dot'>;
export const JNotificationBadge = defineComponent({
  name: 'JNotificationBadge',
  props: { count: { type: Number, required: true }, max: { type: Number, default: 99 }, variant: { type: badgeType, default: 'count' } },
  setup(props) {
    const { active } = useJuiceMotion();
    const total = computed(() => unreadCount(props.count));
    const node = useArrivalMotion(createBadgeFeedback, () => total.value, () => active.value);
    return () => {
      const text = badgeText(total.value, props.max);
      return h('span', {
        ref: node, dir: 'ltr', class: 'j-notification-badge', 'data-variant': props.variant, 'data-length': text.length,
        'data-empty': !total.value, 'data-animate': active.value ? undefined : 'off', 'aria-hidden': !total.value || undefined,
      }, [h('span', { class: 'j-notification-digits' }, [
        h('span', { 'data-previous': '', 'aria-hidden': 'true' }),
        h('span', { 'data-current': '' }, text),
      ])]);
    };
  },
});

const BellControl = defineComponent({
  name: 'JNotificationBell',
  props: {
    count: { type: Number, required: true }, max: Number, badge: badgeType, size: { type: Number, default: 44 },
    muted: Boolean, label: { type: String, default: 'Notifications' }, disabled: Boolean,
  },
  setup(props, { expose }) {
    const { active } = useJuiceMotion();
    const total = computed(() => unreadCount(props.count));
    const node = useArrivalMotion(createBellFeedback, () => total.value, () => active.value && !props.muted);
    const control = ref<{ focus: (options?: FocusOptions) => void }>();
    expose({ focus: (options?: FocusOptions) => control.value?.focus(options) });
    return () => h(JButton, {
      ref: control,
      variant: 'ghost', size: 'icon', class: 'j-notification-bell', 'data-muted': props.muted,
      disabled: props.disabled, 'aria-label': `${props.label}, ${total.value} unread`,
      style: { '--j-icon-size': (Number.isFinite(props.size) ? Math.max(36, props.size) : 44) + 'px' },
    }, () => h('span', { ref: node, class: 'j-notification-glyph', 'aria-hidden': 'true' }, [
      h('svg', { viewBox: '0 0 36 36', fill: 'currentColor' }, [
        h('g', { 'data-bell-body': '' }, [
          h('path', { d: bellPaths.body }),
          h('path', { 'data-bell-clapper': '', d: bellPaths.clapper }),
        ]),
        h('path', { 'data-bell-echo': '', d: bellPaths.echo }),
        h('path', { 'data-bell-slash': '', pathLength: 1, d: bellPaths.slash }),
      ]),
      h(JNotificationBadge, { count: total.value, max: props.max, variant: props.badge }),
    ]));
  },
});

export const JNotificationBell = BellControl as NativeControl<typeof BellControl, ButtonHTMLAttributes>;

const marks = {
  archive: 'M3 4h18v4H3zM5 8v12h14V8m-9 4h4',
  export: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  mention: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0m0-4v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-5 8.66',
  release: 'M4 4h8l9 9-8 8-9-9zM8 8h.01',
  reply: 'M20 14a8 8 0 1 0-15 1l-2 6 6-2a8 8 0 0 0 11-5Z',
  task: 'M5 12l4 4L19 6',
  add: 'M12 5v14M5 12h14',
  read: 'm2 13 4 4L16 7m-5 8 2 2L23 7',
  undo: 'M3 10h11a6 6 0 0 1 0 12H9M8 5l-5 5 5 5',
  inbox: 'M3 13l4-9h10l4 9v6H3zM3 13h6l2 3h2l2-3h6',
};
const glyph = (name: keyof typeof marks, size = 16) => icon([h('path', { d: marks[name] })], size);
const viewType = String as PropType<InboxView>;
const itemsType = Array as PropType<InboxItem[]>;

export const JNotificationCenter = defineComponent({
  name: 'JNotificationCenter',
  props: {
    id: String, title: String, embedded: Boolean,
    notifications: itemsType, defaultNotifications: itemsType,
    undoEntry: Object as PropType<NotificationUndo | null>,
    filter: viewType, defaultFilter: { type: viewType, default: 'all' },
    muted: { type: Boolean, default: undefined }, defaultMuted: Boolean,
    onReceive: Function as PropType<() => void>,
    labels: Object as PropType<Partial<InboxLabels>>,
  },
  emits: {
    'update:notifications': (_items: InboxItem[]) => true,
    'update:undoEntry': (_entry: NotificationUndo | null) => true,
    'update:filter': (_filter: InboxView) => true,
    'update:muted': (_muted: boolean) => true,
  },
  setup(props, { emit }) {
    const { active } = useJuiceMotion();
    const nodeId = computed(() => props.id ?? (!props.notifications && !props.defaultNotifications ? 'notification-center' : undefined));
    const items = useModel(() => props.notifications, props.defaultNotifications ?? initialInbox, value => emit('update:notifications', value));
    const filter = useModel<InboxView>(() => props.filter, props.defaultFilter, value => emit('update:filter', value));
    const muted = useModel(() => props.muted, props.defaultMuted, value => emit('update:muted', value));
    const change = useModel<NotificationUndo | null>(() => props.undoEntry, null, entry => emit('update:undoEntry', entry));
    const read = () => ({ items: items.value, filter: filter.value, muted: muted.value, change: change.value ?? undefined });
    const snapshot = computed(() => inboxState(read()));
    const controls = computed(() => inboxActions(read, {
      items: value => { items.value = value; },
      filter: value => { filter.value = value; },
      muted: value => { muted.value = value; },
      change: value => { change.value = value ?? null; },
      receive: props.onReceive,
    }));
    useJuiceAgentNode(nodeId, 'NotificationCenter', () => snapshot.value, controls);
    return () => {
      const copy = { ...inboxLabels, ...props.labels };
      const actions = controls.value;
      const current = change.value;
      const unread = snapshot.value.unread;
      const title = props.title ?? copy.inbox;
      const visible = filterInbox(items.value, filter.value);
      const status = current
        ? current.kind === 'archive' ? copy.archived : current.kind === 'read' ? copy.read : copy.markedUnread
        : copy.unreadTotal(unread);
      return h('section', {
        id: nodeId.value, class: ['j-inbox', !props.embedded && 'j-slab'], 'aria-label': title,
        'data-embedded': props.embedded || undefined, 'data-animate': active.value ? undefined : 'off',
      }, [
        h('header', { class: 'j-inbox-header' }, [
          h('div', { class: 'j-inbox-name' }, [h('h2', title), muted.value && h('span', copy.muted)]),
          h('div', { class: 'j-inbox-tools' }, [
            props.onReceive && h(JButton, { variant: 'secondary', size: 'sm', onClick: props.onReceive }, () => [glyph('add', 15), copy.add]),
            h(JNotificationBell, {
              count: unread, muted: muted.value, size: props.embedded ? 44 : 38,
              'aria-label': `${muted.value ? copy.unmute : copy.mute}, ${copy.unreadTotal(unread)}`,
              title: muted.value ? copy.unmute : copy.mute, onClick: () => actions.setMuted(!muted.value),
            }),
          ]),
        ]),
        h('div', { class: 'j-inbox-toolbar' }, [
          h(JSegmentedControl, {
            class: 'j-inbox-filter', role: 'group', 'aria-label': copy.filter, modelValue: filter.value,
            options: (['all', 'unread', 'mentions'] as const).map(value => ({ value, label: copy[value] })),
            'onUpdate:modelValue': (value: string) => actions.setFilter(value as InboxView),
          }),
          h(JButton, { size: 'sm', variant: 'ghost', 'aria-disabled': !unread, onClick: () => actions.markAllRead() },
            () => [glyph('read', 15), copy.markAll]),
        ]),
        h(TransitionGroup, {
          tag: 'div', class: 'j-inbox-list', role: visible.length ? 'list' : 'group', 'aria-label': title, name: 'j-inbox-motion',
          css: active.value,
          onBeforeLeave: (node: Element) => {
            node.setAttribute('inert', '');
            node.setAttribute('aria-hidden', 'true');
          },
          onLeaveCancelled: (node: Element) => {
            node.removeAttribute('inert');
            node.removeAttribute('aria-hidden');
          },
        }, () => visible.length ? visible.map(item => h('div', {
          key: 'row:' + item.id, class: 'j-inbox-entry', role: 'listitem', 'data-inbox-id': item.id, 'data-unread': item.unread,
        }, [h('div', [h('div', { class: 'j-inbox-row' }, [
          h('button', {
            ...pressEvents, type: 'button', class: 'j-inbox-read j-press-row',
            onClick: (event: MouseEvent) => {
              if (filter.value === 'unread') focusNextNotification(event.currentTarget as HTMLElement);
              if (item.unread) actions.markRead(item.id);
              else actions.markUnread(item.id);
            },
          }, [
            h('span', { class: 'j-inbox-symbol', 'data-kind': item.kind, 'aria-hidden': true }, [glyph(item.kind, 17)]),
            h('span', { class: 'j-inbox-message' }, [h('strong', item.title), h('span', item.detail)]),
            h('span', { class: 'j-inbox-when' }, item.time),
            h('span', { class: 'j-sr-only' }, item.unread ? copy.markRead : copy.markUnread),
          ]),
          h(JButton, { class: 'j-inbox-archive', size: 'icon', variant: 'ghost', title: copy.archive,
            'aria-label': copy.archive + ' ' + item.title, onClick: (event: MouseEvent) => {
              focusNextNotification(event.currentTarget as HTMLElement);
              actions.archive(item.id);
            },
          }, () => glyph('archive')),
        ])])])) : [h('div', { class: 'j-inbox-entry', key: 'empty' }, [h('div', [
          h('div', { class: 'j-inbox-empty' }, [
            glyph('inbox', 24), h('span', filter.value === 'mentions' ? copy.noMentions : copy.empty),
            filter.value !== 'all' && h(JButton, { size: 'sm', variant: 'secondary', onClick: (event: MouseEvent) => {
              restoreInboxFocus(event.currentTarget as HTMLElement);
              actions.setFilter('all');
            } }, () => copy.showAll),
          ]),
        ])])]),
        h('footer', { class: 'j-inbox-foot' }, [
          h('span', { role: 'status', 'aria-atomic': 'true' }, status),
          current && h(JButton, { size: 'sm', variant: 'ghost', onClick: (event: MouseEvent) => {
            restoreInboxFocus(event.currentTarget as HTMLElement, current);
            actions.undo();
          } }, () => [glyph('undo', 14), copy.undo]),
        ]),
      ]);
    };
  },
});
