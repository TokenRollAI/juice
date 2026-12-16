import { computed, defineComponent, h, onBeforeUnmount, onUpdated, ref, watch, type PropType } from 'vue';
import { JButton, JIconButton, icon } from './forms.ts';
import { useJuice, useJuiceAgentNode, useJuiceMotion } from './runtime.ts';
import { toastQueue } from './internal/core.ts';

const { createToastState, followToastHeight, swipeToast } = toastQueue;
export type ToastStackItem = toastQueue.ToastStackItem;
export type ToastDismissReason = toastQueue.ToastDismissReason;
export type ToastStackLabels = toastQueue.ToastStackLabels;
export type ToastStackProps = toastQueue.ToastStackProps;
export type ToastActionResult = toastQueue.ToastActionResult;

function toastIcon(path: string, size = 15) {
  return icon([h('path', { d: path })], size);
}
const tick = 'm5 12 4.5 4.5 9.5-10';
function toastSymbol(tone: ToastStackItem['tone']) {
  if (tone === 'loading') return h('span', { class: 'j-toasts-spinner' });
  if (tone === 'archive') return toastIcon('M3 4h18v4H3zM5 8v11q0 1 1 1h12q1 0 1-1V8m-9 4h4', 17);
  if (tone === 'ok') return toastIcon(tick, 17);
  return icon([
    h('circle', { cx: 12, cy: 12, r: 9.5 }),
    h('path', { d: tone === 'warn' || tone === 'danger' ? 'M12 7v6m0 3.5v.1' : 'M12 7v.1m0 3.5V17' }),
  ], 17);
}

export const JToastStack = defineComponent({
  name: 'JToastStack',
  props: {
    id: String,
    items: Array as PropType<readonly ToastStackItem[]>,
    defaultItems: Array as PropType<readonly ToastStackItem[]>,
    expanded: { type: Boolean, default: undefined },
    defaultExpanded: Boolean,
    onAction: Function as PropType<ToastStackProps['onAction']>,
    swipe: { type: Boolean, default: true },
    labels: Object as PropType<Partial<ToastStackLabels>>,
  },
  emits: {
    'update:items': (_items: ToastStackItem[]) => true,
    'update:expanded': (_expanded: boolean) => true,
    dismiss: (_item: ToastStackItem, _reason: ToastDismissReason) => true,
  },
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const { active } = useJuiceMotion();
    const root = ref<HTMLDivElement | null>(null);
    const list = ref<HTMLDivElement | null>(null);
    const frame = ref<HTMLDivElement | null>(null);
    let stopSwipe: (() => void) | undefined;
    const revision = ref(0);
    const read = (): ToastStackProps => ({
      ...props,
      onItemsChange: items => emit('update:items', items),
      onExpandedChange: open => emit('update:expanded', open),
      onDismiss: (item, reason) => emit('dismiss', item, reason),
    });
    const queue = createToastState(read, () => { revision.value++; }, () => root.value, playSound);
    const view = computed(() => {
      void revision.value;
      return queue.view(props);
    });
    const id = computed(() => props.id ?? (view.value.demo ? 'toast-stack' : undefined));
    onUpdated(queue.sync);
    watch([active, list, frame], (_, __, onCleanup) => {
      if (!active.value || !list.value || !frame.value) return;
      const stop = followToastHeight(frame.value, list.value);
      if (stop) onCleanup(stop);
    }, { flush: 'post' });
    onBeforeUnmount(() => { stopSwipe?.(); queue.dispose(); });
    function actions(): Record<string, (payload?: unknown) => boolean> {
      return view.value.demo
        ? { pushToast: queue.pushToast, undoTop: queue.undoTop, setExpanded: queue.setExpanded }
        : { setExpanded: queue.setExpanded };
    }
    useJuiceAgentNode(id, 'ToastStack', () => view.value.snapshot, actions);

    return () => {
      const { demo, visible, labels, open, count, running, failed, receipt, operation, archived } = view.value;
      const listId = id.value ? id.value + '-items' : undefined;
      const front = visible[0];
      const announcement = receipt || (front ? [front.title, front.detail].filter(Boolean).join('. ') : labels.empty);
      return h('div', {
        ref: root, id: id.value, class: 'j-toast-stage j-toasts', role: 'region', 'aria-label': labels.region, tabindex: -1,
        'data-expanded': String(open), 'data-animate': active.value ? undefined : 'off',
        'data-depth': open ? 0 : Math.max(0, Math.min(2, count - 1)),
        onKeydown: (event: KeyboardEvent) => {
          if (event.repeat && event.key === 'Enter') event.preventDefault();
          if (open && event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            root.value?.querySelector<HTMLButtonElement>('[data-expand]')?.focus({ preventScroll: true });
            queue.setExpanded(false);
          }
        },
      }, [
        (demo || count > 1) && h('div', { class: 'j-toasts-tools' }, [
          count > 1 ? h(JButton, {
            variant: 'ghost', 'data-expand': '', 'aria-controls': listId, 'aria-expanded': open,
            'data-attention': operation === 'failure' || undefined,
            onClick: () => queue.setExpanded(!open),
          }, () => [
            toastIcon('m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5'),
            open ? labels.collapse : labels.expand + ' ' + count,
            h('span', { class: 'j-toasts-turn j-reveal-arrow', 'aria-hidden': true }, toastIcon('m6 9 6 6 6-6', 16)),
          ]) : h('span', { class: 'j-toasts-summary' }, archived + ' archived'),
          demo && h(JButton, {
            variant: 'secondary', 'data-add': '', onClick: () => queue.pushToast(),
          }, () => [toastIcon('M12 5v14M5 12h14'), 'Archive draft']),
        ]),
        h('div', { class: 'j-toasts-frame', ref: frame }, h('div', { class: 'j-toasts-pile', ref: list }, [
          h('div', { class: 'j-toasts-list', role: 'list', id: listId }, visible.map(item => {
            const pending = running.has(item.id);
            const error = failed.has(item.id);
            const action = item.action && (demo || props.onAction);
            const tone = error ? 'danger' : item.tone ?? 'neutral';
            return h('div', {
              role: 'listitem', class: 'j-toasts-row', key: item.id, 'data-message': item.id,
              'data-tone': tone, 'data-swipe': props.swipe && !pending || undefined,
              onPointerdown: (event: PointerEvent) => {
                if (!props.swipe || pending || !event.isPrimary) return;
                stopSwipe?.();
                stopSwipe = swipeToast(event.currentTarget as HTMLElement, event, () => queue.remove(item, 'swipe'));
              },
            }, [
              h('span', { class: 'j-toasts-symbol', 'aria-hidden': true }, [toastSymbol(tone)]),
              h('div', { class: 'j-toasts-content' }, [
                h('div', { class: 'j-toasts-body' }, [
                  h('strong', item.title),
                  item.detail && h('span', item.detail),
                  error && h('span', { role: 'alert', 'aria-hidden': pending || undefined }, item.errorMessage ?? labels.failure),
                ]),
                action && h(JButton, {
                  variant: 'secondary', 'data-action': '', loading: pending, 'aria-description': item.title,
                  onClick: () => queue.act(item),
                }, () => error ? labels.retry : item.action),
              ]),
              h(JIconButton, {
                label: labels.dismiss + ' ' + item.title, 'data-close': '', variant: 'ghost',
                'aria-disabled': pending || undefined, onClick: () => queue.remove(item, 'dismiss'),
              }, () => toastIcon('M6 6l12 12M6 18 18 6')),
            ]);
          })),
          !count && demo && h('div', { class: 'j-toasts-empty' }, [
            toastIcon(tick, 17), h('span', [labels.empty, receipt && h('small', receipt)]),
          ]),
        ])),
        h('div', { class: receipt && (count > 0 || !demo) ? 'j-toasts-result' : 'j-sr-only',
          role: 'status', 'aria-atomic': true, 'data-result': operation }, [
          receipt && operation === 'action' && toastIcon(tick),
          operation === 'failure' && toastSymbol('danger'),
          h('span', announcement),
        ]),
      ]);
    };
  },
});
