import { computed, defineComponent, h, nextTick, onBeforeUnmount, ref, watch, type PropType } from 'vue';
import { JButton, icon } from './forms.ts';
import { useJuiceMotion, useModel } from './runtime.ts';
import { feedback } from './internal/core.ts';

const { marks, defaultReactions, placePicker, holdLabels, trackHold, progressLabels } = feedback;
export type ReactionKind = feedback.ReactionKind;
export type ReactionItem = feedback.ReactionItem;
type HoldPhase = feedback.HoldPhase;
export type ProgressButtonStatus = feedback.ProgressButtonStatus;

function reactionMark(kind: ReactionKind, selected: boolean) {
  const { shape, detail, accent } = marks[kind];
  return h('svg', {
    class: 'j-delight-mark', width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true,
  }, [
    h('path', { d: shape, fill: selected ? 'currentColor' : 'none' }),
    accent && h('path', { d: accent }),
    detail && h('path', { d: detail, class: selected ? 'j-delight-cut' : undefined }),
    kind === 'clap' && selected && h('path', { class: 'j-delight-cut', 'stroke-width': 1.4,
      d: 'M4.7 11.9l2.4 2.5M5.7 7.9l3.7 4.5M8.9 6.2l3 4.5' }),
  ]);
}

export const JReactionButton = defineComponent({
  name: 'JReactionButton',
  props: {
    kind: { type: String as PropType<ReactionKind>, default: 'heart' },
    baseCount: { type: Number, default: 0 },
    label: String,
    disabled: Boolean,
    defaultPressed: Boolean,
    modelValue: { type: Boolean, default: undefined },
  },
  emits: { 'update:modelValue': (_value: boolean) => true },
  setup(props, { emit }) {
    const { active } = useJuiceMotion();
    const selected = useModel(() => props.modelValue, props.defaultPressed, value => emit('update:modelValue', value));
    const base = computed(() => Number.isFinite(props.baseCount)
      ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER - 1, Math.floor(props.baseCount))) : 0);
    const count = computed(() => base.value + Number(selected.value));
    const direction = ref<'up' | 'down'>();
    watch(count, (next, prev) => { direction.value = next > prev ? 'up' : 'down'; });

    return () => {
      const label = props.label ?? marks[props.kind].label;
      return h(JButton, {
        variant: 'secondary', pressed: selected.value, disabled: props.disabled,
        class: 'j-delight-vote', 'data-change': direction.value, 'aria-label': label + ' ' + count.value, title: label,
        onClick: () => { if (!props.disabled) selected.value = !selected.value; },
      }, () => [
        h('span', { class: 'j-delight-glyph', 'aria-hidden': true }, [
          h('span', { class: 'j-delight-spring' }, reactionMark(props.kind, selected.value)),
          active.value && selected.value &&
            h('span', { class: 'j-delight-rays' }, [h('i'), h('i'), h('i'), h('i')]),
        ]),
        h('span', { class: 'j-delight-count', style: { minInlineSize: String(base.value + 1).length + 'ch' } },
          h('span', { key: count.value }, count.value)),
      ]);
    };
  },
});

function navigatePicker(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const panel = event.currentTarget as HTMLDivElement;
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('button:enabled'));
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const rtl = getComputedStyle(panel).direction === 'rtl';
  const step = (event.key === 'ArrowLeft') !== rtl ? -1 : 1;
  buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
    (index + step + buttons.length) % buttons.length]?.focus({ preventScroll: true });
}

export const JReactionBar = defineComponent({
  name: 'JReactionBar',
  props: {
    id: String,
    items: { type: Array as PropType<readonly ReactionItem[]>, default: () => defaultReactions },
    modelValue: Array as PropType<readonly ReactionKind[]>,
    defaultValue: { type: Array as PropType<readonly ReactionKind[]>, default: () => [] },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    visibleCount: { type: Number, default: 2 },
    label: { type: String, default: 'Reactions' },
    pickerLabel: { type: String, default: 'Choose a reaction' },
    disabled: Boolean,
  },
  emits: {
    'update:modelValue': (_value: ReactionKind[]) => true,
    'update:open': (_value: boolean) => true,
  },
  setup(props, { emit }) {
    const { active } = useJuiceMotion();
    const selected = useModel(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', [...value]));
    const expanded = useModel(() => props.open, props.defaultOpen, value => emit('update:open', value));
    const arrival = ref<ReactionKind>();
    const root = ref<HTMLDivElement | null>(null);
    const picker = ref<HTMLDivElement | null>(null);
    const trigger = () => root.value?.querySelector<HTMLButtonElement>('.j-delight-more');
    // Adding or removing a chip can move the trigger while Vue patches the row.
    const restoreFocus = () => nextTick(() => trigger()?.focus({ preventScroll: true }));
    const unique = computed(() => props.items.filter((item, i) =>
      props.items.findIndex(other => other.kind === item.kind) === i));
    let focusFirst = false;
    function toggle(kind: ReactionKind) {
      selected.value = selected.value.includes(kind)
        ? selected.value.filter(key => key !== kind)
        : [...selected.value, kind];
      if (expanded.value) expanded.value = false;
    }

    watch(picker, (panel, _, onCleanup) => {
      const anchor = trigger();
      if (!anchor || !panel) return;
      const clean = placePicker(anchor, panel);
      const doc = panel.ownerDocument;
      const outside = (event: Event) => {
        if (!root.value?.contains(event.target as Node)) expanded.value = false;
      };
      const escape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        anchor.focus({ preventScroll: true });
        expanded.value = false;
      };
      doc.addEventListener('pointerdown', outside, true);
      doc.addEventListener('focusin', outside);
      doc.addEventListener('keydown', escape);
      if (focusFirst) panel.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
      focusFirst = false;
      onCleanup(() => {
        doc.removeEventListener('pointerdown', outside, true);
        doc.removeEventListener('focusin', outside);
        doc.removeEventListener('keydown', escape);
        clean();
      });
    }, { flush: 'post' });

    return () => {
      const limit = Number.isFinite(props.visibleCount) ? Math.max(0, Math.floor(props.visibleCount)) : 2;
      const showPicker = limit < unique.value.length;
      const isOpen = expanded.value && showPicker && !props.disabled;
      const pickerId = props.id ? props.id + '-picker' : undefined;
      return h('div', { ref: root, id: props.id, class: 'j-delight-bar', role: 'group', 'aria-label': props.label,
        'data-animate': active.value ? undefined : 'off' }, [
        ...unique.value.map((item, i) => {
          const pressed = selected.value.includes(item.kind);
          if (i >= limit && !pressed) return null;
          return h(JReactionButton, {
            ...item, key: item.kind, modelValue: pressed, disabled: props.disabled || item.disabled,
            class: i >= limit && item.kind === arrival.value ? 'j-delight-arrival' : undefined,
            'onUpdate:modelValue': () => {
              toggle(item.kind);
              if (i >= limit && pressed) void restoreFocus();
            },
          });
        }),
        showPicker && h(JButton, {
          key: 'add', class: 'j-icon-btn j-delight-more', size: 'icon', variant: 'secondary', disabled: props.disabled,
          'aria-label': props.pickerLabel, title: props.pickerLabel, 'aria-expanded': isOpen,
          'aria-controls': isOpen ? pickerId : undefined,
          onClick: (e: MouseEvent) => {
            focusFirst = !isOpen && e.detail === 0;
            expanded.value = !isOpen;
          },
          onKeydown: (e: KeyboardEvent) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault();
            if (isOpen) picker.value?.querySelector<HTMLButtonElement>('button:enabled')?.focus();
            else { focusFirst = true; expanded.value = true; }
          },
        }, () => icon([h('path', { d: 'M12 5v14M5 12h14' })], 17)),
        isOpen && h('div', {
          ref: picker, id: pickerId, role: 'group', class: 'j-delight-picker',
          'aria-label': props.pickerLabel, onKeydown: navigatePicker,
        }, unique.value.map(item => {
          const pressed = selected.value.includes(item.kind);
          const label = item.label ?? marks[item.kind].label;
          return h(JButton, {
            key: item.kind, class: 'j-icon-btn', size: 'icon', variant: 'ghost', pressed,
            disabled: item.disabled, 'aria-label': label, title: label,
            onClick: () => {
              arrival.value = pressed ? undefined : item.kind;
              toggle(item.kind);
              void restoreFocus();
            },
          }, () => reactionMark(item.kind, pressed));
        })),
      ]);
    };
  },
});
export const JHoldToConfirm = defineComponent({
  name: 'JHoldToConfirm',
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<'primary' | 'secondary'>, default: 'primary' },
    modelValue: { type: Boolean, default: undefined },
    defaultConfirmed: Boolean,
    duration: { type: Number, default: 1100 },
    allowUndo: { type: Boolean, default: true },
    disabled: Boolean,
    labels: Object as PropType<Partial<typeof holdLabels>>,
  },
  emits: { 'update:modelValue': (_value: boolean) => true },
  setup(props, { emit, attrs }) {
    const done = useModel(() => props.modelValue, props.defaultConfirmed, value => emit('update:modelValue', value));
    const phase = ref<HoldPhase>('idle');
    let gesture: (() => void) | null = null;
    let undoPress = false;
    function reset() {
      gesture?.();
      gesture = null;
      phase.value = 'idle';
    }
    watch([done, () => props.disabled, () => props.duration], reset);
    onBeforeUnmount(reset);
    watch(phase, (current, _, onCleanup) => {
      if (current === 'early') {
        const timer = window.setTimeout(() => { phase.value = 'idle'; }, 1250);
        onCleanup(() => window.clearTimeout(timer));
      }
      if (current !== 'armed') return;
      window.addEventListener('blur', reset);
      document.addEventListener('visibilitychange', reset);
      onCleanup(() => {
        window.removeEventListener('blur', reset);
        document.removeEventListener('visibilitychange', reset);
      });
    });

    function start(button: HTMLButtonElement, pointer: number | null) {
      if (props.disabled || done.value || gesture) return;
      const ms = Number.isFinite(props.duration) && props.duration > 0 ? props.duration : 1100;
      phase.value = 'holding';
      gesture = trackHold(button, pointer, ms, () => { phase.value = 'ready'; }, result => {
        gesture = null;
        phase.value = result === 'early' ? 'early' : 'idle';
        if (result === 'confirm') done.value = true;
      });
    }
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape' && phase.value === 'armed') {
        event.preventDefault();
        phase.value = 'idle';
      }
      if (event.key !== ' ' && event.key !== 'Enter') return;
      if (event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || gesture) {
        event.preventDefault();
        return;
      }
      if (event.key === ' ' && !done.value && phase.value !== 'armed') {
        event.preventDefault();
        start(event.currentTarget as HTMLButtonElement, null);
      }
    }
    function activate(event: MouseEvent) {
      if (props.disabled || gesture) return;
      if (done.value) {
        if (props.allowUndo && (event.detail === 0 || undoPress)) done.value = false;
        undoPress = false;
      } else if (event.detail === 0) {
        if (phase.value === 'armed') { phase.value = 'idle'; done.value = true; }
        else phase.value = 'armed';
      }
    }
    return () => {
      const text = { ...holdLabels, ...props.labels };
      const current = done.value ? 'confirmed' : phase.value;
      const { class: className, style, ...buttonAttrs } = attrs;
      return h('span', { class: ['j-delight-hold', className], style }, [
        h(JButton, {
          ...buttonAttrs,
          variant: props.variant, disabled: props.disabled, 'aria-disabled': done.value && !props.allowUndo || undefined,
          'aria-description': !done.value ? text.instructions : undefined, 'data-phase': current,
          onPointerdown: (event: PointerEvent) => {
            if (!event.isPrimary || event.button !== 0 || event.ctrlKey) return;
            undoPress = done.value;
            if (!done.value) start(event.currentTarget as HTMLButtonElement, event.pointerId);
          },
          onKeydown: keydown,
          onBlur: () => { if (phase.value === 'armed') phase.value = 'idle'; },
          onClick: activate,
        }, () => [
          h('span', { class: 'j-delight-hold-icon', 'aria-hidden': true }, [
            done.value || phase.value === 'ready'
              ? icon([h('path', { d: 'm5 12 4 4L19 6' })], 17)
              : icon([
                h('path', { d: 'M4.5 8v10.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8M9.5 12h5' }),
                h('rect', { x: 2.5, y: 3.5, width: 19, height: 4.5, rx: 1.4 }),
              ], 19),
          ]),
          h('span', { class: 'j-delight-caption', key: current }, text[current]),
          done.value && props.allowUndo && h('span', { class: 'j-delight-undo' }, [
            icon([h('path', { d: 'M9 5 3 11l6 6M3 11h12a5.5 5.5 0 1 1 0 11h-3' })], 14), text.undo,
          ]),
          h('span', { class: 'j-delight-track', 'aria-hidden': true }, h('span')),
        ]),
        h('span', { class: 'j-delight-measure', 'aria-hidden': true }, [
          ...(['idle', 'holding', 'early', 'armed', 'ready'] as const).map(key =>
            h('span', { key, 'data-copy': text[key] })),
          h('span', { 'data-copy': text.confirmed, 'data-undo': props.allowUndo ? text.undo : undefined }),
        ]),
        h('span', { class: 'j-sr-only', role: 'status' }, current !== 'idle' && current !== 'holding' ? text[current] : ''),
      ]);
    };
  },
});

export const JProgressButton = defineComponent({
  name: 'JProgressButton',
  props: {
    id: String,
    status: { type: String as PropType<ProgressButtonStatus>, required: true },
    progress: Number as PropType<number | null>,
    onStart: { type: Function as PropType<() => void>, required: true },
    onCancel: Function as PropType<() => void>,
    onRetry: Function as PropType<() => void>,
    onSuccessAction: Function as PropType<() => void>,
    disabled: Boolean,
    labels: Object as PropType<Partial<typeof progressLabels>>,
  },
  setup(props) {
    const { active } = useJuiceMotion();
    const root = ref<HTMLSpanElement | null>(null);
    const focusButton = () => root.value?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    watch(() => props.status === 'pending' && !!props.onCancel, visible => {
      const cancel = root.value?.querySelector('.j-delight-cancel');
      if (!visible && cancel && cancel.ownerDocument.activeElement === cancel) focusButton();
    });
    return () => {
      const text = { ...progressLabels, ...props.labels };
      const pending = props.status === 'pending';
      const success = props.status === 'success';
      const failed = props.status === 'error';
      const percentage = typeof props.progress === 'number' && Number.isFinite(props.progress)
        ? Math.max(0, Math.min(100, props.progress)) : null;
      const action = pending ? undefined : success ? props.onSuccessAction : failed ? props.onRetry ?? props.onStart : props.onStart;
      return h('span', {
        class: 'j-delight-progress', ref: root, 'data-status': props.status,
        'data-animate': active.value ? undefined : 'off', 'data-cancel': pending && !!props.onCancel || undefined,
      }, [
        h(JButton, {
          id: props.id, disabled: props.disabled, 'aria-disabled': !action || undefined,
          'aria-busy': pending || undefined, onClick: () => action?.(),
        }, () => [
          pending ? null :
            icon([h('path', { d: success ? 'm5 12 4 4L19 6' :
              failed ? 'M20 10a8 8 0 1 0 0 5M20 4v6h-6' : 'M12 3v12m-5-5 5 5 5-5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2' })], 17),
          h('span', { key: props.status, class: 'j-delight-caption' }, text[props.status]),
          failed && h('span', { class: 'j-delight-retry' }, text.retry),
          pending && percentage !== null && h('span', { class: 'j-delight-number' }, Math.floor(percentage) + '%'),
          (pending || success) && h('span', { class: 'j-delight-track', 'aria-hidden': true, 'data-unknown': pending && percentage === null || undefined },
            h('span', { style: { '--j-delight-charge': success ? 1 : (percentage ?? 35) / 100 } })),
        ]),
        pending && props.onCancel && h(JButton, {
          disabled: props.disabled, variant: 'ghost', size: 'icon', class: 'j-icon-btn j-delight-cancel',
          'aria-label': text.cancel, title: text.cancel, onClick: () => { focusButton(); props.onCancel?.(); },
        }, () => icon([h('path', { d: 'M6 6l12 12M6 18 18 6' })], 16)),
        h('span', { class: 'j-delight-measure', 'aria-hidden': true }, [
          h('span', { 'data-copy': text.idle }),
          h('span', { 'data-copy': text.pending, 'data-room': props.onCancel ? 'cancel' : 'percent' }),
          h('span', { 'data-copy': text.success }),
          h('span', { 'data-copy': text.error, 'data-retry': text.retry }),
        ]),
        pending && h('span', {
          class: 'j-sr-only', role: 'progressbar', 'aria-label': text.pending, 'aria-valuemin': 0,
          'aria-valuemax': 100, 'aria-valuenow': percentage ?? undefined,
        }),
        h('span', { class: 'j-sr-only', role: 'status' }, props.status === 'idle' ? '' : text[props.status]),
      ]);
    };
  },
});
