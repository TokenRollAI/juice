import {
  cloneVNode,
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  type PropType,
  type Ref,
  type VNodeChild,
} from 'vue';
import {
  feedback,
  guardActionKey,
  onDragInterrupt,
  slideKeyAction,
  startScrubGesture,
  startSlideGesture,
  type JuiceSoundName,
} from './internal/core.ts';
import { icon, JButton, JSwitch } from './forms.ts';
import { pressEvents, useJuice, useJuiceMotion, useJuiceAgentNode, useModel } from './runtime.ts';
export { JProvider, useJuice, useJuiceMotion, useJuiceAgentNode, type JuiceConfig } from './runtime.ts';
export { JSwitch, JCheckbox, JButton, JIconButton, JTextField, JTextarea, type JButtonVariant, type JButtonSize } from './forms.ts';
export { JSlider, JNumberField } from './slider.ts';
import { JBadge, JRollingNumber, JSegmentedControl, type BadgeTone } from './primitives.ts';
export { JBadge, JProgress, JRollingNumber, JSegmentedControl, JKbd, type SegmentedOption, type BadgeTone, type BadgeSize, type BadgeVariant } from './primitives.ts';
export { JAccordion, JTabs } from './disclosure.ts';
export { JBreadcrumbs, JPagination, type BreadcrumbItem, type PaginationLabels } from './navigation.ts';

export type ActionButtonStage = feedback.TransferStage;
export type IslandMode = 'compact' | 'active' | 'expanded';

export {
  createJuiceAccent,
  type JuiceAccent,
  observeJuiceContact,
  type JuiceContact,
  JUICE_SOUND_CATALOG,
  ensureJuiceAgentBridge,
  isJuiceSoundEnabled,
  playJuiceSound,
  registerJuiceAgentNode,
  setJuiceSoundEnabled,
  syncJuicePalette,
  unregisterJuiceAgentNode,
} from './internal/core.ts';

export type {
  JuiceAgentBridge, JuiceAgentNodeEntry, JuiceAgentResult, JuiceAgentStep, JuiceFill, JuiceSoundName, JuiceTheme,
} from './internal/core.ts';

function button(label: string, className: string, onClick: () => void, attrs = {}) {
  return h('button', { type: 'button', class: className, ...pressEvents, onClick, ...attrs },
    label ? [h('span', label)] : undefined);
}

const transferIcons = {
  idle: 'M1 10h30M23 2l8 8-8 8',
  confirming: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z M9 12l2 2 4-4',
  pending: 'M21 12a9 9 0 1 1-9-9',
  success: 'M5 12l4 4L19 6',
  error: 'M3 10a9 9 0 1 1 1 7M3 4v6h6',
};

export const JStateButton = /* @__PURE__ */ defineComponent({
  name: 'JStateButton',
  props: {
    id: String,
    title: { type: String, default: 'Wire Transfer' },
    recipient: { type: String, default: 'studio@joplo.app' },
    amount: { type: Number, default: 1280 },
    stage: String as PropType<ActionButtonStage>,
  },
  emits: ['update:stage'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const { active } = useJuiceMotion();
    const stage = useModel<ActionButtonStage>(() => props.stage, 'idle', value => emit('update:stage', value));
    const action = ref<HTMLButtonElement | null>(null);
    const cancel = ref<HTMLButtonElement | null>(null);
    const { actions, activate, keyDown, clear } = feedback.createTransferActions(() => ({
      stage: stage.value, amount: props.amount, controlled: props.stage !== undefined,
      update: value => { stage.value = value; }, playSound,
    }), () => feedback.returnActionFocus(cancel.value, action.value));
    watch(() => props.stage, clear);
    watch([() => props.id, () => props.amount, () => props.recipient], () => {
      if (props.stage === undefined && stage.value !== 'idle') actions.setStage('idle');
    });
    onBeforeUnmount(clear);
    watch(stage, value => {
      if (value !== 'confirming') feedback.returnActionFocus(cancel.value, action.value);
    });
    useJuiceAgentNode(() => props.id, 'StateButton', () => ({
      stage: stage.value, amount: props.amount, recipient: props.recipient,
    }), actions);

    return () => {
      const current = stage.value;
      const { status, tone, label, busy, unavailable, amountLength } = feedback.transferFeedback(current, props.amount);
      const mark = icon([h('path', { d: transferIcons[current] })], 20);
      return h('div', {
        id: props.id, class: 'j-slab j-state-card', 'data-state': current, ...pressEvents,
        style: { '--j-amount-length': amountLength },
        'data-animate': active.value ? undefined : 'off',
        onKeydown(event: KeyboardEvent) {
          guardActionKey(event);
          keyDown(event);
        },
      }, [
        h('div', { class: 'j-state-meta' }, [
          h('div', { class: 'j-state-title', 'data-part': 'title' }, props.title),
          h('div', { class: 'j-state-amount', 'data-part': 'amount', dir: 'ltr' }, [h(JRollingNumber, { value: props.amount, prefix: '$', decimals: 2 })]),
          h('span', { role: 'status', class: current === 'confirming' ? 'j-sr-only' : undefined },
            h(JBadge, { tone }, () => status)),
        ]),
        h('div', { class: 'j-state-recipient' }, [
          h('span', 'Recipient'), h('span', { 'data-part': 'recipient', dir: 'auto' }, props.recipient),
        ]),
        h('button', {
          ref: action, type: 'button', class: 'j-state-btn', 'data-part': 'action', 'data-state': current,
          'aria-disabled': busy || unavailable || undefined, 'aria-busy': busy || undefined, onClick: activate,
        }, h('span', {
          class: 'j-action-face', 'data-confirm': feedback.transferFeedback('confirming', props.amount).label,
          'data-settled': feedback.transferFeedback('success', props.amount).label,
        }, h('span', { key: current, class: 'j-action-label', 'data-part': 'label' }, [
          h('span', { dir: 'auto' }, label),
          unavailable ? null : current === 'idle' ? cloneVNode(mark, {
            width: 34, viewBox: '0 0 34 20', 'stroke-width': 2.15, 'stroke-linejoin': 'miter',
          }) : busy ? cloneVNode(mark, { class: 'j-spin' }) : mark,
        ]))),
        current === 'confirming' && h('button', {
          ref: cancel, type: 'button', class: 'j-state-cancel j-chip', 'data-part': 'cancel', 'aria-label': 'Cancel confirmation', onClick: actions.reset,
        }, h('span', 'Cancel')),
      ]);
    };
  },
});

const swatches = [
  { id: 'cobalt', color: '#2249df', label: 'Cobalt' },
  { id: 'emerald', color: '#15803d', label: 'Emerald' },
  { id: 'ember', color: '#d23f12', label: 'Ember' },
  { id: 'violet', color: '#7c3aed', label: 'Violet' },
];

function useScrubRow(label: string, value: Ref<number>, min: number, max: number, suffix: string, snap: Ref<boolean>, onChange: (value: number) => void) {
  const pointer = shallowRef<ReturnType<typeof startScrubGesture>>();
  let initial: number;
  let stopListening: (() => void) | undefined;
  onBeforeUnmount(() => stopListening?.());

  function move(event: PointerEvent) {
    const x = pointer.value?.read(event, event.type === 'pointerup');
    if (x === undefined) return;
    const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (!width) return;
    const ratio = Math.min(1, Math.max(0, (x - left) / width));
    const step = snap.value ? 2 : 1;
    onChange(min + Math.round((ratio * (max - min)) / step) * step);
  }

  function finish(row: HTMLElement, canceled: boolean) {
    const drag = pointer.value;
    if (!drag) return;
    pointer.value = undefined;
    stopListening?.();
    stopListening = undefined;
    if (row.hasPointerCapture(drag.id)) row.releasePointerCapture(drag.id);
    if (canceled && initial !== value.value) onChange(initial);
  }

  function stop(event: PointerEvent) {
    if (pointer.value?.id !== event.pointerId) return;
    if (event.type === 'pointerup' && event.pointerType === 'touch') move(event);
    finish(event.currentTarget as HTMLElement, event.type !== 'pointerup');
  }

  return () => h('div', {
    class: 'j-scrub-row',
    role: 'slider',
    tabindex: 0,
    'data-kind': 'slider',
    'data-held': pointer.value === undefined ? undefined : 'true',
    'aria-label': label,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value.value,
    'aria-valuetext': `${value.value}${suffix}`,
    onPointerdown(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || pointer.value !== undefined) return;
      const row = event.currentTarget as HTMLElement;
      row.focus({ preventScroll: true });
      row.setPointerCapture(event.pointerId);
      initial = value.value;
      pointer.value = startScrubGesture(event);
      stopListening = onDragInterrupt(row, () => finish(row, true));
      move(event);
    },
    onPointermove: move,
    onPointerup: stop,
    onPointercancel: stop,
    onLostpointercapture: stop,
    onKeydown(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      const step = snap.value ? 2 : 1;
      let next: number;
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown': next = value.value - step; break;
        case 'ArrowRight':
        case 'ArrowUp': next = value.value + step; break;
        case 'PageDown': next = value.value - Math.max(step, (max - min) / 10); break;
        case 'PageUp': next = value.value + Math.max(step, (max - min) / 10); break;
        case 'Home': next = min; break;
        case 'End': next = max; break;
        default: return;
      }
      event.preventDefault();
      if (pointer.value) return;
      onChange(Math.max(min, Math.min(max, min + Math.round((next - min) / step) * step)));
    },
  }, [
    h('span', { class: 'j-scrub-fill', style: { width: `${(100 * (value.value - min)) / (max - min)}%` } }),
    h('span', { class: 'j-scrub-label' }, label),
    h('span', { class: 'j-scrub-dots', 'aria-hidden': 'true' }, Array.from({ length: 5 }, (_, key) => h('i', { key }))),
    h('span', { class: 'j-scrub-value' }, [h(JRollingNumber, { value: value.value, suffix, motion: 'step' })]),
  ]);
}

export const JScrubPanel = /* @__PURE__ */ defineComponent({
  name: 'JScrubPanel',
  props: {
    id: String,
    tension: Number,
    radius: Number,
    swatch: String,
    snapGrid: { type: Boolean, default: undefined },
  },
  emits: ['update:tension', 'update:radius', 'update:swatch', 'update:snapGrid'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const tension = useModel(() => props.tension === undefined ? undefined :
      Number.isFinite(props.tension) ? Math.min(100, Math.max(10, props.tension)) : 72,
      72, value => emit('update:tension', value));
    const radius = useModel(() => props.radius === undefined ? undefined :
      Number.isFinite(props.radius) ? Math.min(24, Math.max(0, props.radius)) : 14,
      14, value => emit('update:radius', value));
    const swatch = useModel(() => props.swatch === undefined ? undefined :
      swatches.some(item => item.id === props.swatch) ? props.swatch : 'cobalt',
      'cobalt', value => emit('update:swatch', value));
    const snapGrid = useModel(() => props.snapGrid, true, value => emit('update:snapGrid', value));

    function setNumber(value: unknown, model: Ref<number>, min: number, max: number, sound: JuiceSoundName) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) return false;
      if (value === model.value) return;
      model.value = value;
      playSound(sound);
    }

    const setTension = (value: unknown) => setNumber(value, tension, 10, 100, 'scrub');
    const setRadius = (value: unknown) => setNumber(value, radius, 0, 24, 'tick');
    const tensionRow = useScrubRow('Tension', tension, 10, 100, '%', snapGrid, setTension);
    const radiusRow = useScrubRow('Corner radius', radius, 0, 24, 'px', snapGrid, setRadius);

    function setSwatch(value: unknown) {
      if (typeof value !== 'string' || !swatches.some(option => option.id === value) || swatch.value === value) return false;
      swatch.value = value;
      playSound('pop');
    }

    function swatchKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      const group = event.currentTarget as HTMLElement;
      const rtl = getComputedStyle(group).direction === 'rtl';
      let index = swatches.findIndex(item => item.id === swatch.value);
      switch (event.key) {
        case 'Home': index = 0; break;
        case 'End': index = swatches.length - 1; break;
        case 'ArrowUp': index--; break;
        case 'ArrowDown': index++; break;
        case 'ArrowRight': index += rtl ? -1 : 1; break;
        case 'ArrowLeft': index += rtl ? 1 : -1; break;
        default: return;
      }
      event.preventDefault();
      index = (index + swatches.length) % swatches.length;
      group.querySelectorAll('button')[index]?.focus({ preventScroll: true });
      setSwatch(swatches[index]!.id);
    }

    function toggleSnap() {
      const next = !snapGrid.value;
      snapGrid.value = next;
      playSound(next ? 'latch' : 'tap');
    }

    useJuiceAgentNode(() => props.id, 'ScrubPanel', () => ({
      tension: tension.value, radius: radius.value, swatch: swatch.value, snapGrid: snapGrid.value,
    }), { setTension, setRadius, setSwatch, toggleSnap });

    return () => h('div', {
      id: props.id, class: 'j-slab j-scrub-panel',
      style: { '--juice-control-active': swatches.find(option => option.id === swatch.value)?.color, '--j-scrub-radius': radius.value + 'px' },
    }, [
      h('div', { class: 'j-scrub-rows' }, [
        tensionRow(),
        radiusRow(),
        h('div', { class: 'j-scrub-row' }, [
          h('span', { class: 'j-scrub-label' }, 'Signal'),
          h('div', { class: 'j-swatch-group', ...pressEvents, role: 'radiogroup', 'aria-label': 'Signal color', onKeydown: swatchKey }, swatches.map(option =>
            button('', 'j-swatch-dot', () => setSwatch(option.id), {
              key: option.id, role: 'radio', 'aria-label': option.label, 'aria-checked': swatch.value === option.id,
              tabindex: swatch.value === option.id ? 0 : -1,
              'data-active': swatch.value === option.id ? 'true' : undefined,
              style: { '--j-swatch': option.color },
            }),
          )),
        ]),
        h('label', { class: 'j-scrub-row' }, [
          h('span', { class: 'j-scrub-label' }, 'Optical Snap'),
          h(JSwitch, {
            'aria-label': 'Optical Snap', modelValue: snapGrid.value,
            'onUpdate:modelValue': (value: boolean) => { snapGrid.value = value; },
          }),
        ]),
      ]),
    ]);
  },
});

export const JSlideConfirm = /* @__PURE__ */ defineComponent({
  name: 'JSlideConfirm',
  props: {
    id: String,
    label: { type: String, default: 'Slide to deploy production' },
    releaseLabel: { type: String, default: 'Release to confirm' },
    confirmedLabel: { type: String, default: 'Production deployed' },
    confirmed: { type: Boolean, default: undefined },
  },
  emits: ['update:confirmed'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const confirmed = useModel(() => props.confirmed, false, value => emit('update:confirmed', value));
    const { active } = useJuiceMotion();
    const preview = shallowRef<{ progress: number; ready: boolean }>();
    const pointer = shallowRef<ReturnType<typeof startSlideGesture>>();
    const progress = computed(() => confirmed.value ? 1 : preview.value?.progress ?? 0);
    let suppressClick = false;

    function finishDrag() {
      const drag = pointer.value;
      pointer.value = undefined;
      drag?.dispose();
      preview.value = undefined;
    }
    onBeforeUnmount(() => pointer.value?.dispose());
    watch(confirmed, value => { if (value && pointer.value) finishDrag(); });

    function confirm() {
      finishDrag();
      if (confirmed.value) return;
      confirmed.value = true;
      playSound('landed');
    }

    function reset() {
      finishDrag();
      if (!confirmed.value) return;
      confirmed.value = false;
      playSound('tap');
    }

    function cancel(event: PointerEvent) {
      if (pointer.value?.id !== event.pointerId) return;
      finishDrag();
      playSound('drop');
    }

    useJuiceAgentNode(() => props.id, 'SlideConfirm', () => ({
      confirmed: confirmed.value, progress: progress.value,
    }), { confirm, reset });

    return () => h('div', { id: props.id, class: 'j-slab j-slide-wrap', 'data-animate': active.value ? undefined : 'off' }, [
      h('div', {
        dir: 'ltr', class: 'j-slide-track', 'data-confirmed': String(confirmed.value),
        'data-ready': preview.value?.ready || undefined,
        'data-dragging': pointer.value ? 'true' : undefined, style: { '--j-slide-progress': progress.value },
      }, [
        h('div', { class: 'j-slide-progress' }, [
          h('button', {
            ...pressEvents,
            type: 'button',
            class: 'j-slide-thumb',
            'aria-label': confirmed.value ? 'Reset confirmation' : props.label,
            'data-dragging': pointer.value ? 'true' : undefined,
            onClick(event: MouseEvent) {
              if (pointer.value) return;
              if (event.detail === 0) {
                if (confirmed.value) reset();
                else confirm();
              } else if (confirmed.value && !suppressClick) reset();
              suppressClick = false;
            },
            onKeydown(event: KeyboardEvent) {
              const action = slideKeyAction(event, confirmed.value, !!pointer.value);
              if (!action) return;
              event.preventDefault();
              if (action === 'confirm') confirm();
              else reset();
            },
            onPointerdown(event: PointerEvent) {
              if (!event.isPrimary || event.button !== 0 || pointer.value) return;
              suppressClick = false;
              if (confirmed.value) return;
              const thumb = event.currentTarget as HTMLElement;
              pointer.value = startSlideGesture(thumb, event, finishDrag);
              thumb.setPointerCapture(event.pointerId);
              preview.value = pointer.value.preview(event.clientX, event.clientY);
              playSound('lift');
            },
            onPointermove(event: PointerEvent) {
              if (pointer.value?.id === event.pointerId) preview.value = pointer.value.preview(event.clientX, event.clientY);
            },
            onPointerup(event: PointerEvent) {
              if (pointer.value?.id !== event.pointerId) return;
              if (pointer.value.committed(event.clientX, event.clientY)) {
                suppressClick = true;
                confirm();
              } else cancel(event);
            },
            onPointercancel: cancel,
            onLostpointercapture: cancel,
          }, [icon([h('path', { d: confirmed.value ? 'M5 12l4 4L19 6' : 'M5 12h14m-7-7 7 7-7 7' })], 17)]),
        ]),
        h('div', {
          class: 'j-slide-label', dir: 'auto', 'aria-live': 'polite',
          style: { opacity: confirmed.value || preview.value?.ready ? 1 : Math.max(0.2, 1 - progress.value * 1.15) },
        }, confirmed.value ? props.confirmedLabel : preview.value?.ready ? props.releaseLabel : props.label),
      ]),
    ]);
  },
});

const islandModes: Array<{ value: IslandMode; label: string }> = [
  { value: 'compact', label: 'Compact' },
  { value: 'active', label: 'Active' },
  { value: 'expanded', label: 'Expanded' },
];
function disclosureArrow() {
  return cloneVNode(icon([h('path', { d: 'm6 9 6 6 6-6' })], 15), { class: 'j-reveal-arrow' });
}

function checkIcon() {
  return icon([h('path', { d: 'M5 12l4 4L19 6' })], 14);
}

function disclosure(open: boolean, id: string | undefined, content: VNodeChild) {
  return h('div', {
    id, class: 'j-reveal', 'data-open': open, 'aria-hidden': !open, inert: open ? undefined : '',
  }, [h('div', [content])]);
}

function restoreDisclosureFocus(button: HTMLButtonElement | null) {
  if (button?.nextElementSibling?.contains(button.ownerDocument.activeElement)) button.focus({ preventScroll: true });
}

export const JDynamicIsland = /* @__PURE__ */ defineComponent({
  name: 'JDynamicIsland',
  props: { id: String, mode: String as PropType<IslandMode> },
  emits: ['update:mode'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const mode = useModel<IslandMode>(() => props.mode, 'active', value => emit('update:mode', value));
    const reviewed = ref(false);
    const trigger = shallowRef<HTMLButtonElement | null>(null);

    function setMode(value: string) {
      const next = islandModes.find(option => option.value === value)?.value;
      if (next === undefined) return false;
      if (next === mode.value) return;
      if (mode.value === 'expanded') restoreDisclosureFocus(trigger.value);
      mode.value = next;
      playSound(next === 'expanded' ? 'pop' : 'tap');
      if (next !== 'active') reviewed.value = false;
    }
    useJuiceAgentNode(() => props.id, 'DynamicIsland', () => ({ mode: mode.value }), { setMode });

    return () => {
      const compact = mode.value === 'compact';
      const expanded = mode.value === 'expanded';
      const detailId = props.id ? props.id + '-detail' : undefined;
      return h('div', { id: props.id, class: 'j-island-stage', 'data-mode': mode.value, ...pressEvents }, [
        h(JSegmentedControl, {
          options: islandModes, modelValue: mode.value, role: 'group', 'aria-label': 'Island mode',
          'onUpdate:modelValue': setMode,
        }),
        h('div', { class: 'j-island-well' }, [
          h('div', {
            class: 'j-island', 'data-mode': mode.value,
            onKeydown(event: KeyboardEvent) {
              if (event.key === 'Escape' && expanded) {
                event.stopPropagation();
                setMode('active');
              }
            },
          }, [
            h('button', {
              ref: trigger, type: 'button', class: 'j-island-trigger j-press-row',
              'aria-expanded': expanded, 'aria-controls': detailId,
              onClick: () => setMode(mode.value === 'active' ? 'expanded' : 'active'),
            }, [
              h('span', { class: 'j-island-title' }, [
                h('span', { 'aria-hidden': !compact }, [h('span', { class: 'j-status-dot', 'data-tone': 'ok' }), 'Agent ready']),
                h('span', { 'aria-hidden': compact || reviewed.value }, [
                  icon([h('rect', { x: 9, y: 2, width: 6, height: 12, rx: 3 }),
                    h('path', { d: 'M5 10v1a7 7 0 0 0 14 0v-1M12 18v4' })], 16),
                  'Voice review',
                ]),
                h('span', { 'aria-hidden': !reviewed.value }, [checkIcon(), 'Step approved']),
              ]),
              h('span', { class: 'j-island-signal', 'aria-hidden': true }, [
                h('span', { 'aria-hidden': !compact }, '00:42'),
                h('span', { class: 'j-wave-bars', 'aria-hidden': compact },
                  [7, 13, 9, 15, 11, 6].map((height, key) => h('span', {
                    key, class: 'j-wave-bar', style: { height: height + 'px', animationDelay: key * 110 + 'ms' },
                  })),
                ),
              ]),
              disclosureArrow(),
            ]),
            disclosure(expanded, detailId, h('div', { class: 'j-island-detail' }, [
              h('strong', 'Live design walkthrough'),
              h('span', 'Step 3 of 5 · Syncing feedback'),
              h('div', { class: 'j-island-actions' }, [
                button('Minimize', 'j-chip', () => setMode('compact')),
                button('Approve step', 'j-chip', () => {
                  trigger.value?.focus({ preventScroll: true });
                  playSound('paid');
                  reviewed.value = true;
                  mode.value = 'active';
                }),
              ]),
            ])),
          ]),
        ]),
      ]);
    };
  },
});

export const JMorphCard = /* @__PURE__ */ defineComponent({
  name: 'JMorphCard',
  props: {
    id: String,
    opened: { type: Boolean, default: undefined },
    limit: Number,
  },
  emits: ['update:opened', 'update:limit'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const opened = useModel(() => props.opened, false, value => emit('update:opened', value));
    const limit = useModel(() => props.limit, 2500, value => emit('update:limit', value));
    const savedLimit = ref<number | null>(null);
    const trigger = shallowRef<HTMLButtonElement | null>(null);

    function setOpened(value: boolean) {
      if (opened.value === value) return;
      if (!value) restoreDisclosureFocus(trigger.value);
      opened.value = value;
      playSound(value ? 'pop' : 'tap');
    }

    function setLimit(value: unknown) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return false;
      if (value === limit.value) return;
      limit.value = value;
      playSound('tick');
    }

    const toggle = () => setOpened(!opened.value);
    useJuiceAgentNode(() => props.id, 'MorphCard', () => ({
      opened: opened.value, limit: limit.value,
    }), { open: () => setOpened(true), close: () => setOpened(false), toggle, setLimit });

    return () => {
      const detailId = props.id ? props.id + '-budget' : undefined;
      return h('div', {
        id: props.id, class: 'j-slab j-morph-card', 'data-opened': opened.value, ...pressEvents,
        onKeydown(event: KeyboardEvent) {
          if (event.key === 'Escape' && opened.value) {
            event.stopPropagation();
            setOpened(false);
          }
        },
      }, [
        h('button', {
          type: 'button', ref: trigger, class: 'j-morph-summary', 'aria-expanded': opened.value,
          'aria-controls': detailId, onClick: toggle,
        }, [
          h('span', { class: 'j-morph-symbol' }, [icon([h('path', { d: 'm13 2-10 12h8l-1 8 11-13h-9l1-7Z' })], 16)]),
          h('span', { class: 'j-morph-title' }, [
            h('span', 'Worker budget'),
            h('span', { 'aria-live': 'polite' }, savedLimit.value === limit.value ? 'Updated just now' : 'Edit monthly limit'),
          ]),
          h(JBadge, { tone: 'signal' }, () => h(JRollingNumber, { value: limit.value, prefix: '$' })),
          disclosureArrow(),
        ]),
        disclosure(opened.value, detailId, h('div', { class: 'j-morph-detail' }, [
          h('span', 'Monthly limit'),
          h('div', { class: 'j-morph-options', role: 'group', 'aria-label': 'Monthly limit' }, [1000, 2500, 5000].map(preset =>
            h(JButton, {
              key: preset, size: 'sm', variant: 'secondary', pressed: limit.value === preset, onClick: () => setLimit(preset),
            }, () => '$' + preset.toLocaleString('en-US')),
          )),
          h(JButton, {
            onClick() {
              trigger.value?.focus({ preventScroll: true });
              playSound('paid');
              savedLimit.value = limit.value;
              opened.value = false;
            },
          }, () => [checkIcon(), 'Apply cap']),
        ])),
      ]);
    };
  },
});

export * from './toasts.ts';

export * from './composer.ts';

const thinkingLabels = ['Checking contrast…', 'Applying spacing…', 'Checks complete'];
const thinkingSteps = ['Check contrast', 'Apply spacing'];

export const JThinkingMorph = /* @__PURE__ */ defineComponent({
  name: 'JThinkingMorph',
  props: { id: String, step: Number },
  emits: ['update:step'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const requested = useModel(() => props.step, 2, value => emit('update:step', value));
    const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < thinkingLabels.length;
    const step = computed(() => valid(requested.value) ? requested.value : 2);
    const expanded = ref(true);

    function setStep(value: unknown) {
      if (typeof value !== 'number' || !valid(value)) return false;
      if (value === step.value) return;
      requested.value = value;
      playSound(value === 2 ? 'paid' : 'tap');
    }
    function setExpanded(open: unknown) {
      if (typeof open !== 'boolean') return false;
      if (open !== expanded.value) playSound('tap');
      expanded.value = open;
    }
    const nextStep = () => setStep((step.value + 1) % thinkingLabels.length);
    useJuiceAgentNode(() => props.id, 'ThinkingMorph', () => ({
      step: step.value, expanded: expanded.value,
    }), { nextStep, setStep, setExpanded });

    return () => {
      const detailId = props.id ? props.id + '-steps' : undefined;
      return h('div', { id: props.id, class: 'j-slab j-thinking-card', 'data-step': step.value, ...pressEvents }, [
        h('button', {
          type: 'button', class: 'j-thinking-header', 'aria-controls': detailId, 'aria-expanded': expanded.value,
          onClick: () => setExpanded(!expanded.value),
        }, [
          h('span', { class: 'j-status-dot', 'data-tone': step.value === 2 ? 'ok' : 'signal', 'data-pulse': step.value < 2 || undefined }),
          h('span', { 'aria-live': 'polite', class: step.value < 2 ? 'j-text-shimmer' : undefined }, thinkingLabels[step.value]),
          disclosureArrow(),
        ]),
        disclosure(expanded.value, detailId, h('ol', { class: 'j-thinking-steps' }, thinkingSteps.map((label, i) =>
          h('li', {
            key: label, class: 'j-thinking-step', 'aria-current': i === step.value ? 'step' : undefined,
            'data-status': i < step.value ? 'done' : i === step.value ? 'running' : 'waiting',
          }, [checkIcon(), h('span', label), h('span', i < step.value ? ['12 ms', '28 ms'][i] : i === step.value ? 'Active' : 'Waiting')]),
        ))),
        h('div', { class: 'j-artifact-pill' }, [
          h('span', [h('code', 'juice-tokens.css'), h('span', step.value === 2 ? 'Ready to use' : 'In progress')]),
          h(JButton, { size: 'sm', variant: 'secondary', onClick: nextStep }, () => step.value === 2 ? 'Replay' : 'Next'),
        ]),
      ]);
    };
  },
});

function aiHeader(title: string, aside: VNodeChild) {
  return h('header', { class: 'j-ai-header' }, [h('span', { class: 'j-ai-title' }, title), aside]);
}

type ApprovalStatus = 'pending' | 'approved' | 'denied';
const approvalLabels: Record<ApprovalStatus, [string, BadgeTone]> = {
  pending: ['Pending', 'warn'], approved: ['Approved', 'ok'], denied: ['Denied', 'danger'],
};

export const JToolApprovalGate = /* @__PURE__ */ defineComponent({
  name: 'JToolApprovalGate',
  props: {
    id: String,
    status: String as PropType<ApprovalStatus>,
    tool: { type: String, default: 'reports.export' },
    command: { type: String, default: 'Export the weekly usage report as a CSV file.' },
    allowAgentDecision: Boolean,
  },
  emits: ['update:status'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const status = useModel<ApprovalStatus>(() => props.status, 'pending', value => emit('update:status', value));

    function resolve(next: ApprovalStatus, sound: JuiceSoundName) {
      if (status.value !== 'pending') return false;
      status.value = next;
      playSound(sound);
    }

    const firstAction = shallowRef<{ focus(opts?: FocusOptions): void } | null>(null);
    function choose(action: () => void) {
      const before = status.value;
      action();
      void nextTick(() => {
        if (status.value !== before) firstAction.value?.focus?.({ preventScroll: true });
      });
    }

    const approve = () => resolve('approved', 'paid');
    const deny = () => resolve('denied', 'deny');
    const reset = () => { status.value = 'pending'; playSound('tap'); };

    useJuiceAgentNode(() => props.id, 'ToolApprovalGate', () => ({
      status: status.value, tool: props.tool,
    }), (): Record<string, () => unknown> => props.allowAgentDecision ? { approve, deny, reset } : {});

    return () => {
      const [label, tone] = approvalLabels[status.value];
      return h('div', { id: props.id, class: 'j-slab j-ai-card', 'data-state': status.value }, [
        aiHeader('Tool approval', h(JBadge, { tone, role: 'status' }, () => label)),
        h('div', { class: 'j-ai-mono-box j-ai-command' }, [
          h('strong', props.tool),
          h('code', props.command),
        ]),
        h('div', {
          class: 'j-ai-actions',
          onKeydown(event: KeyboardEvent) {
            // Focus follows the outcome. A held key must not activate Reset.
            if (event.repeat && event.key === 'Enter') event.preventDefault();
          },
        }, status.value === 'pending'
          ? [
            h(JButton, { key: 'approve', ref: firstAction, onClick: () => choose(approve) }, () => 'Approve'),
            h(JButton, { key: 'deny', variant: 'secondary', onClick: () => choose(deny) }, () => 'Deny'),
          ]
          : [h(JButton, { key: 'reset', ref: firstAction, variant: 'secondary', onClick: () => choose(reset) }, () => 'Reset')],
        ),
      ]);
    };
  },
});

const citations = [
  { id: 1, source: 'bencho.dev/tokens', excerpt: 'Concentric radii keep nested surfaces visually aligned.' },
  { id: 2, source: 'ui-sdk.dev/behaviors', excerpt: 'Shared actions coordinate keyboard, pointer and agent inputs.' },
  { id: 3, source: 'aisdkagents.com/patterns', excerpt: 'Inline citations keep the source close to the answer.' },
];

export const JGroundedAnswer = /* @__PURE__ */ defineComponent({
  name: 'JGroundedAnswer',
  props: { id: String, activeCitation: Number },
  emits: ['update:activeCitation'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const activeCitation = useModel(() => props.activeCitation, 1, value => emit('update:activeCitation', value));

    function selectCitation(value: unknown) {
      if (!citations.some(citation => citation.id === value) || typeof value !== 'number') return;
      if (value === activeCitation.value) return;
      activeCitation.value = value;
      playSound('tick');
    }

    useJuiceAgentNode(() => props.id, 'GroundedAnswer', () => ({
      activeCitation: activeCitation.value,
    }), { selectCitation });

    function citationPill(id: number) {
      const active = activeCitation.value === id;
      return button(`[${id}]`, 'j-cite-pill', () => selectCitation(id), {
        'data-active': active ? 'true' : undefined,
        'aria-label': `Show citation ${id}`, 'aria-pressed': active,
      });
    }

    return () => {
      const source = citations.find(citation => citation.id === activeCitation.value);
      return h('div', { id: props.id, class: 'j-slab j-ai-card', 'data-citation': activeCitation.value }, [
        aiHeader('Grounded answer', h(JBadge, null, () => '3 sources')),
        h('div', { class: 'j-ai-surface' }, [
          h('span', [
            'Use concentric surfaces', citationPill(1),
            ', share interaction actions', citationPill(2),
            ', and keep sources in context', citationPill(3), '.',
          ]),
        ]),
        source && h('div', { class: 'j-ai-mono-box', 'aria-live': 'polite' }, [
          h('strong', source.source), h('span', source.excerpt),
        ]),
      ]);
    };
  },
});

const budgetSegments = [
  { label: 'System', color: 'var(--fill-on)', full: 12, compact: 12 },
  { label: 'Files', color: 'var(--juice-signal)', full: 38, compact: 15 },
  { label: 'Chat', color: 'var(--juice-ok)', full: 28, compact: 11 },
  { label: 'Reasoning', color: 'var(--juice-warn)', full: 16, compact: 4 },
];
const tokenBudget = 128;

export const JContextBudgetMeter = /* @__PURE__ */ defineComponent({
  name: 'JContextBudgetMeter',
  props: { id: String, compacted: { type: Boolean, default: undefined } },
  emits: ['update:compacted'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const compacted = useModel(() => props.compacted, false, value => emit('update:compacted', value));
    const tokens = (segment: typeof budgetSegments[number]) => compacted.value ? segment.compact : segment.full;
    const total = computed(() => budgetSegments.reduce((sum, segment) => sum + tokens(segment), 0));

    function setCompacted(value: boolean) {
      if (compacted.value === value) return;
      compacted.value = value;
      playSound(value ? 'paid' : 'tap');
    }

    const compact = () => setCompacted(true);
    const restore = () => setCompacted(false);
    useJuiceAgentNode(() => props.id, 'ContextBudgetMeter', () => ({
      compacted: compacted.value, used: total.value, budget: tokenBudget,
    }), { compact, restore });

    return () => h('div', { id: props.id, class: 'j-slab j-ai-card', 'data-compacted': String(compacted.value) }, [
      aiHeader('Context budget', h(JRollingNumber, { value: total.value, suffix: `k / ${tokenBudget}k` })),
      h('div', { class: 'j-ai-surface' }, [
        h('div', {
          class: 'j-ai-stack-bar', role: 'meter', 'aria-label': 'Context budget',
          'aria-valuemin': 0, 'aria-valuemax': tokenBudget, 'aria-valuenow': total.value,
          'aria-valuetext': `${total.value} thousand of ${tokenBudget} thousand tokens`,
        }, budgetSegments.map(segment => h('span', {
          key: segment.label, class: 'j-ai-stack-seg',
          style: { width: `${100 * tokens(segment) / tokenBudget}%`, background: segment.color },
        }))),
        ...budgetSegments.map(segment => h('div', { key: segment.label, class: 'j-ai-row' }, [
          h('span', segment.label), h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, `${tokens(segment)}k`),
        ])),
        compacted.value
          ? button('Restore', 'j-ai-pill-btn', restore)
          : button('Compact context', 'j-ai-pill-btn', compact, { 'data-primary': 'true' }),
      ]),
    ]);
  },
});

const workers = [
  { name: 'Carbon', task: 'UI review', progress: 72 },
  { name: 'Sol-1', task: 'Vue adapter', progress: 54 },
  { name: 'Sol-2', task: 'Agent components', progress: 38 },
];

export const JSubagentSwarmBoard = /* @__PURE__ */ defineComponent({
  name: 'JSubagentSwarmBoard',
  props: { id: String, allDone: { type: Boolean, default: undefined } },
  emits: ['update:allDone'],
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const allDone = useModel(() => props.allDone, false, value => emit('update:allDone', value));
    const selected = ref<string>();
    const workerState = computed(() =>
      workers.map(worker => ({ name: worker.name, progress: allDone.value ? 100 : worker.progress })),
    );

    function setAllDone(value: boolean) {
      if (allDone.value === value) return;
      allDone.value = value;
      playSound(value ? 'landed' : 'tap');
    }

    function selectWorker(id: unknown) {
      const worker = workers.find(item => item.name.toLowerCase() === id);
      if (!worker) return false;
      selected.value = worker.name;
      playSound('tap');
    }
    const completeAll = () => setAllDone(true);
    const resetSwarm = () => { selected.value = undefined; setAllDone(false); };

    useJuiceAgentNode(() => props.id, 'SubagentSwarmBoard', () => ({
      allDone: allDone.value,
      workers: workerState.value,
      selected: selected.value?.toLowerCase() ?? null,
    }), { completeAll, resetSwarm, selectWorker });

    return () => h('div', {
      id: props.id, class: 'j-slab j-ai-card', 'data-state': allDone.value ? 'done' : 'working',
    }, [
      aiHeader('Subagent swarm', h(JBadge, { tone: allDone.value ? 'ok' : 'neutral', role: 'status' },
        () => allDone.value ? '3 completed' : '3 in progress',
      )),
      h('div', { class: 'j-ai-surface' }, [
        ...workers.map(worker => button(
          `${worker.name} · ${worker.task} · ${allDone.value ? 100 : worker.progress}%`,
          'j-ai-row', () => {
            selected.value = selected.value === worker.name ? undefined : worker.name;
            playSound('tap');
          }, {
            key: worker.name, 'aria-pressed': selected.value === worker.name,
          },
        )),
        selected.value && h('div', { class: 'j-ai-mono-box', 'aria-live': 'polite' },
          `${selected.value} · ${allDone.value ? 'Task complete' : 'Working'}`,
        ),
        allDone.value
          ? button('Reset swarm', 'j-ai-pill-btn', resetSwarm)
          : button('Complete all', 'j-ai-pill-btn', completeAll, { 'data-primary': 'true' }),
      ]),
    ]);
  },
});

export { JChangeReview, type ReviewChange, type ChangeReviewLabels } from "./review.ts";

export { JErrorSummary, JSaveBar, type ErrorSummaryItem, type SaveBarStatus, type SaveBarLabels } from './settings.ts';
export { JResourceTable, type ResourceTableColumn, type ResourceTableSort, type ResourceTableLabels, type ResourceTableProps } from './library.ts';
export { JProse, JCallout, JPageOutline, type PageOutlineItem, type PageOutlineHandle } from './reading.ts';

export * from './inbox.ts';
export * from './actions.ts';
export * from './stream.ts';
export * from './wheel.ts';
export * from './agent.ts';
export * from './delight.ts';
export * from './workspace.ts';
export * from './swipe.ts';
