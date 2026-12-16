import {
  computed, defineComponent, h, nextTick, onBeforeUnmount, onMounted, onUpdated,
  ref, shallowRef, watch, type PropType, type VNodeChild,
} from 'vue';
import { JRollingNumber } from './primitives.ts';
import { JButton } from './forms.ts';
import { useJuice, useJuiceAgentNode, useJuiceMotion } from './runtime.ts';
import { swipe } from './internal/core.ts';

const { demoRows, attachSwipe, nextSide, updateRows, publicRows } = swipe;
export type SwipeSide = swipe.SwipeSide;
export type SwipeCommand = swipe.SwipeCommand;
export type SwipeTone = swipe.SwipeTone;
type Outcome = swipe.Outcome;
export type SwipeItem = swipe.SwipeItem;
export type SwipeOpen = swipe.SwipeOpen;
export type SwipeLabels = swipe.SwipeLabels;
export type SwipeResult = swipe.SwipeResult;
export type SwipeStatus = swipe.SwipeStatus;

export type SwipeAction = {
  label: string;
  icon?: VNodeChild;
  tone?: SwipeTone;
  disabled?: boolean;
  onSelect: (signal: AbortSignal) => Outcome;
};

const paths = {
  check: 'm5 12 4 4L19 6',
  archive: 'M3 4h18v5H3zM5 9v11h14V9m-9 4h4',
  undo: 'M3 4v6h6M3 10a9 9 0 1 1 .5 6',
  close: 'M6 6 18 18M6 18 18 6',
  start: 'M4 12h16m-7-7 7 7-7 7',
  end: 'M20 12H4m7-7-7 7 7 7',
};

function glyph(name: keyof typeof paths, size = 17) {
  return h('svg', {
    width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, fill: 'none',
    stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, [h('path', { d: paths[name] })]);
}

export const JSwipeRow = defineComponent({
  name: 'JSwipeRow',
  props: {
    label: { type: String, required: true },
    startAction: Object as PropType<SwipeAction>,
    endAction: Object as PropType<SwipeAction>,
    open: String as PropType<SwipeSide | null>,
    defaultOpen: String as PropType<SwipeSide | null>,
    disabled: Boolean,
    result: Object as PropType<SwipeResult | null>,
    labels: { type: Object as PropType<SwipeLabels>, default: () => ({}) },
  },
  emits: { 'update:open': (_next: SwipeSide | null) => true },
  setup(props, { emit, slots }) {
    const { active } = useJuiceMotion();
    const { playSound } = useJuice();
    const root = ref<HTMLDivElement | null>(null);
    const local = shallowRef<SwipeSide | null>(props.defaultOpen ?? null);
    const working = ref<SwipeSide | 'undo' | null>(null);
    const failed = ref(false);
    let run: AbortController | null = null;
    let origin: SwipeSide = props.startAction ? 'start' : 'end';
    let controller: ReturnType<typeof attachSwipe> | undefined;
    const start = computed(() => !props.disabled && !props.result && !!props.startAction && !props.startAction.disabled);
    const end = computed(() => !props.disabled && !props.result && !!props.endAction && !props.endAction.disabled);
    const open = computed(() => {
      const stored = props.open === undefined ? local.value : props.open;
      return (stored === 'start' ? start.value : end.value) ? stored : null;
    });
    function setOpen(side: SwipeSide | null) {
      if (props.open === undefined) local.value = side;
      emit('update:open', side);
    }
    function reveal(side: SwipeSide | null) {
      if (working.value || open.value === side || side === 'start' && !start.value || side === 'end' && !end.value) return;
      failed.value = false;
      if (side) playSound('swipe');
      setOpen(side);
    }

    onMounted(() => {
      controller = attachSwipe(root.value!, () => ({
        open: open.value, start: start.value && !working.value, end: end.value && !working.value,
        animate: active.value, rate: Math.sqrt(280 / .9), reveal,
      }));
    });
    onUpdated(() => controller?.sync());
    onBeforeUnmount(() => { run?.abort(); controller?.dispose(); });
    watch([open, working, root], ([side, busy, row], _, cleanup) => {
      if (!row || !side || busy) return;
      const doc = row.ownerDocument;
      function outside(event: Event) {
        if (!event.composedPath().includes(row!)) reveal(null);
      }
      doc.addEventListener('pointerdown', outside, true);
      doc.addEventListener('focusin', outside, true);
      cleanup(() => {
        doc.removeEventListener('pointerdown', outside, true);
        doc.removeEventListener('focusin', outside, true);
      });
    }, { flush: 'post' });

    async function activate(side: SwipeSide | 'undo', operation: SwipeAction['onSelect']) {
      if (run || props.disabled) return;
      const abort = new AbortController();
      run = abort;
      const row = root.value!;
      const hadFocus = row.contains(row.ownerDocument.activeElement);
      failed.value = false;
      try {
        const outcome = operation(abort.signal);
        if (outcome instanceof Promise) working.value = side;
        const ok = outcome instanceof Promise ? await outcome : outcome;
        if (abort.signal.aborted) return;
        if (ok === false) { failed.value = true; playSound('deny'); return; }
        if (side !== 'undo') origin = side;
        const restore = hadFocus && row.contains(row.ownerDocument.activeElement);
        if (open.value) setOpen(null);
        playSound(side === 'undo' ? 'tap' : side === 'start' ? 'latch' : 'drop');
        if (restore) {
          await nextTick();
          if (abort.signal.aborted) return;
          const target = side === 'undo' ? origin : 'undo';
          const focus = row.querySelector<HTMLButtonElement>(`[data-swipe-side="${target}"]:not(:disabled)`)
            ?? row.querySelector<HTMLButtonElement>('button:not(:disabled)');
          (focus ?? row).focus({ preventScroll: true });
        }
      } catch {
        if (!abort.signal.aborted) { failed.value = true; playSound('deny'); }
      } finally {
        if (!abort.signal.aborted) { run = null; working.value = null; }
      }
    }

    function navigate(e: KeyboardEvent) {
      const button = (e.target as Element).closest('button[data-swipe-side]');
      if (!button || working.value) return;
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }
      if (props.result) return;
      const next = nextSide(e, root.value!, open.value);
      if (next === undefined || next === 'start' && !start.value || next === 'end' && !end.value) return;
      e.preventDefault();
      e.stopPropagation();
      const target = next ?? open.value;
      if (target) root.value?.querySelector<HTMLButtonElement>(`[data-swipe-side="${target}"]`)?.focus();
      reveal(next);
    }

    function actionButton(side: SwipeSide, action?: SwipeAction) {
      const confirming = open.value === side;
      const closing = open.value !== null && !confirming;
      if (!action && !closing) return null;
      const name = closing ? props.labels.close ?? 'Close actions' : confirming ? action!.label
        : props.labels.reveal?.(action!.label) ?? `Reveal ${action!.label.toLowerCase()} action`;
      return h(JButton, {
        key: side, variant: 'ghost', class: 'j-swipe-side', 'data-swipe-side': side,
        'data-tone': action?.tone ?? 'neutral', 'aria-label': name, title: name,
        'aria-expanded': closing ? undefined : confirming,
        disabled: props.disabled || (!closing && action?.disabled),
        loading: working.value === side || undefined, 'aria-disabled': working.value !== null || undefined,
        onClick: (e: MouseEvent) => {
          if (working.value || e.detail > 1) return;
          if (closing) reveal(null);
          else if (confirming) void activate(side, action!.onSelect);
          else reveal(side);
        },
      }, () => [
        h('span', { class: 'j-swipe-symbol', 'aria-hidden': true }, [
          closing ? glyph('close') : action?.icon ?? glyph(side),
        ]),
        h('span', { class: 'j-swipe-verb', 'aria-hidden': true }, action?.label),
      ]);
    }

    return () => {
      const { labels, label, disabled, startAction, endAction, result } = props;
      const wide = Math.max(startAction?.label.length ?? 0, endAction?.label.length ?? 0, labels.undo?.length ?? 0) > 8;
      const status = result?.label ?? (open.value ? (open.value === 'start' ? startAction : endAction)?.label : '');
      return h('div', {
        ref: root, class: 'j-swipe-row', role: 'group', tabindex: -1, 'aria-label': label,
        'aria-busy': working.value !== null, 'data-animate': active.value ? undefined : 'off',
        'data-disabled': disabled || undefined, 'data-open': open.value ?? undefined,
        'data-result': result ? result.tone ?? 'neutral' : undefined,
        'data-long': label.length > 24 || undefined, 'data-wide': wide || undefined, onKeydown: navigate,
      }, [
        h('div', { class: 'j-swipe-stage' }, [
          h('span', { class: 'j-swipe-measure', 'aria-hidden': true }),
          h('span', { class: 'j-swipe-rail', 'aria-hidden': true }, [
            h('span', { 'data-tone': startAction?.tone ?? 'neutral' }),
            h('span', { 'data-tone': endAction?.tone ?? 'neutral' }),
          ]),
          !result && actionButton('start', startAction),
          h('div', { class: 'j-swipe-content', onClick: (e: MouseEvent) => {
            if (open.value && !(e.target as Element).closest('button, a, input, select, textarea, [contenteditable]')) reveal(null);
          } }, slots.default?.()),
          !result && actionButton('end', endAction),
          result && h('span', { class: 'j-swipe-status', 'aria-hidden': true }, [
            result.tone === 'positive' ? glyph('check', 18) : glyph('archive'), h('span', result.label),
          ]),
          result?.onUndo && h(JButton, {
            variant: 'secondary', class: 'j-swipe-undo', 'data-swipe-side': 'undo',
            disabled, loading: working.value === 'undo' || undefined,
            onClick: (e: MouseEvent) => { if (e.detail <= 1) void activate('undo', result.onUndo!); },
          }, () => [glyph('undo', 14), labels.undo ?? 'Undo']),
        ]),
        h('span', { class: 'j-sr-only', role: 'status' }, status),
        failed.value && h('div', { class: 'j-swipe-error', role: 'alert' }, labels.error ?? 'Couldn’t save. Try again.'),
      ]);
    };
  },
});

export type SwipeRowProps = InstanceType<typeof JSwipeRow>['$props'];

export const JSwipeCard = defineComponent({
  name: 'JSwipeCard',
  props: {
    id: String,
    items: Array as PropType<readonly SwipeItem[]>,
    defaultItems: Array as PropType<readonly SwipeItem[]>,
    onAction: Function as PropType<(id: string, command: SwipeCommand, signal: AbortSignal) => Outcome>,
    open: Object as PropType<SwipeOpen | null>,
    defaultOpen: Object as PropType<SwipeOpen | null>,
    disabled: Boolean,
    allowUndo: { type: Boolean, default: true },
    labels: { type: Object as PropType<SwipeLabels>, default: () => ({}) },
  },
  emits: {
    'update:items': (_items: SwipeItem[]) => true,
    'update:open': (_open: SwipeOpen | null) => true,
  },
  setup(props, { emit }) {
    const local = shallowRef<readonly SwipeItem[]>(props.defaultItems ?? demoRows);
    let batch: readonly SwipeItem[] | null = null;
    const localOpen = shallowRef<SwipeOpen | null>(props.defaultOpen ?? null);
    const items = computed(() => props.items ?? local.value);
    const open = computed(() => {
      const saved = props.open === undefined ? localOpen.value : props.open;
      return !props.disabled && saved && items.value.some(item => item.id === saved.id &&
        !item.disabled && (!item.status || item.status === 'pending')) ? saved : null;
    });
    const demo = computed(() => props.items === undefined && props.defaultItems === undefined &&
      !props.onAction && props.open === undefined);
    const nodeId = computed(() => props.id ?? (demo.value ? 'swipe-card' : undefined));
    const pending = computed(() => items.value.filter(item => !item.status || item.status === 'pending').length);
    function changeOpen(next: SwipeOpen | null) {
      if (open.value?.id === next?.id && open.value?.side === next?.side) return;
      if (props.open === undefined) localOpen.value = next;
      emit('update:open', next);
    }
    function setItems(next: SwipeItem[]) {
      if (props.items === undefined) local.value = next;
      emit('update:items', [...next]);
    }
    function apply(item: SwipeItem, command: SwipeCommand, signal: AbortSignal): Outcome {
      const status = item.status;
      const accepted = props.onAction?.(item.id, command, signal);
      function finish(ok: boolean | void) {
        if (ok === false || signal.aborted) return false;
        const rows = batch ?? items.value;
        const current = rows.find(entry => entry.id === item.id);
        if (!current || current.status !== status || current.disabled || props.disabled) return false;
        if (open.value?.id === item.id) changeOpen(null);
        const next = updateRows(rows, item.id, command);
        batch = next;
        queueMicrotask(() => { if (batch === next) batch = null; });
        setItems(next);
      }
      return accepted instanceof Promise ? accepted.then(finish) : finish(accepted);
    }
    function demoAction(command: 'peekApprove' | 'approveFirst' | 'reset') {
      if (!demo.value || props.disabled) return false;
      const first = items.value[0];
      if (!first) return false;
      // The example bridge must never dispatch a host's approval callback.
      local.value = command === 'reset' ? items.value.map(item => ({ ...item, status: 'pending' }))
        : updateRows(items.value, first.id, command === 'approveFirst' ? 'approve' : 'undo');
      localOpen.value = command === 'peekApprove' ? { id: first.id, side: 'start' } : null;
    }
    const actions = {
      peekApprove: () => demoAction('peekApprove'), approveFirst: () => demoAction('approveFirst'),
      reset: () => demoAction('reset'),
    };
    const state = computed(() => demo.value ? { items: publicRows(items.value, open.value) }
      : { count: items.value.length, pending: pending.value });
    useJuiceAgentNode(nodeId, 'SwipeCard', () => state.value,
      (): Record<string, () => unknown> => demo.value ? actions : {});

    return () => {
      const { labels, allowUndo, disabled } = props;
      const heading = labels.heading ?? 'Review queue';
      return h('section', { id: nodeId.value, class: 'j-slab j-swipe-card', 'aria-label': heading }, [
        h('header', { class: 'j-swipe-head' }, [
          h('h3', heading),
          items.value.length > 0 && h('span', {
            class: 'j-swipe-counter', role: 'status', 'data-done': pending.value === 0 || undefined,
          }, [
            pending.value === 0 && glyph('check', 14),
            labels.remaining?.(pending.value) ?? (pending.value ? [h(JRollingNumber, { value: pending.value, motion: 'step' }), ' pending'] : 'All reviewed'),
          ]),
        ]),
        !items.value.length && h('p', { class: 'j-swipe-empty' }, labels.empty ?? 'No changes to review.'),
        ...items.value.map(item => {
          const approved = item.status === 'approved';
          const done = approved || item.status === 'archived';
          const message = approved ? labels.approved ?? 'Approved' : labels.archived ?? 'Archived';
          return h(JSwipeRow, {
            key: item.id, label: item.title, labels, disabled: disabled || item.disabled,
            open: open.value?.id === item.id ? open.value.side : null,
            'onUpdate:open': (side: SwipeSide | null) => {
              if (side) changeOpen({ id: item.id, side });
              else if (open.value?.id === item.id) changeOpen(null);
            },
            startAction: {
              label: labels.approve ?? 'Approve', tone: 'positive', icon: glyph('check', 18),
              onSelect: (signal: AbortSignal) => apply(item, 'approve', signal),
            },
            endAction: {
              label: labels.archive ?? 'Archive', tone: 'signal', icon: glyph('archive'),
              onSelect: (signal: AbortSignal) => apply(item, 'archive', signal),
            },
            result: done ? {
              label: message, tone: approved ? 'positive' : 'neutral',
              onUndo: allowUndo ? (signal: AbortSignal) => apply(item, 'undo', signal) : undefined,
            } : null,
          }, () => [
            h('strong', { class: 'j-swipe-title' }, item.title),
            h('span', { class: 'j-swipe-subline' }, [
              item.meta && h('span', { class: 'j-swipe-meta', 'aria-hidden': done || undefined }, item.meta),
              done && h('span', { class: 'j-swipe-meta j-swipe-message' }, message),
            ]),
          ]);
        }),
      ]);
    };
  },
});

export type SwipeCardProps = InstanceType<typeof JSwipeCard>['$props'];
