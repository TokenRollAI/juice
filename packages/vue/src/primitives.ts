import { computed, defineComponent, h, ref, watch, type PropType, type SlotsType } from 'vue';
import { pressEvents, useJuice, useJuiceAgentNode, useJuiceMotion, useModel } from './runtime.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';
import { feedback, numberColumns, numberReading, rovingIndex, syncNumber, syncSteps } from './internal/core.ts';

export const JKbd = /* @__PURE__ */ defineComponent({
  name: 'JKbd',
  setup(_, { slots }) {
    return () => h('kbd', { class: 'j-kbd' }, slots.default?.());
  },
});

export type BadgeTone = 'neutral' | 'ok' | 'warn' | 'danger' | 'signal' | 'info';
export type BadgeVariant = 'soft' | 'solid' | 'outline';
export type BadgeSize = 'xs' | 'sm' | 'md';

export const JBadge = /* @__PURE__ */ defineComponent({
  name: 'JBadge',
  props: {
    tone: { type: String as PropType<BadgeTone>, default: 'neutral' },
    variant: { type: String as PropType<BadgeVariant>, default: 'soft' },
    size: { type: String as PropType<BadgeSize>, default: 'sm' },
  },
  setup(props, { slots }) {
    return () => h('span', {
      class: 'j-badge', 'data-tone': props.tone, 'data-variant': props.variant, 'data-size': props.size,
    }, slots.default?.());
  },
});

export type SegmentedOption = {
  value: string;
  label: string;
  disabled?: boolean;
  id?: string;
  controls?: string;
  title?: string;
};

export const JSegmentedControl = /* @__PURE__ */ defineComponent({
  name: 'JSegmentedControl',
  props: {
    id: String,
    options: { type: Array as PropType<readonly SegmentedOption[]>, required: true },
    modelValue: String,
    defaultValue: String,
    disabled: Boolean,
    role: { type: String as PropType<'tablist' | 'group'>, default: 'tablist' },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  slots: Object as SlotsType<{ option?: { option: SegmentedOption; active: boolean } }>,
  setup(props, { emit, slots }) {
    const { playSound } = useJuice();
    const { active: animate } = useJuiceMotion();
    const buttons = new Map<string, HTMLButtonElement>();
    const rail = ref<HTMLElement | null>(null);
    const pill = ref<HTMLElement | null>(null);
    const enabled = computed(() => props.options.filter(option => !option.disabled));
    const selection = useModel(() => props.modelValue, props.defaultValue, value => {
      if (value !== undefined) emit('update:modelValue', value);
    });
    const selected = computed(() => {
      const option = props.options.find(item => item.value === selection.value);
      if (option && (!option.disabled || props.modelValue !== undefined)) return option.value;
      return enabled.value[0]?.value;
    });
    const tabStop = computed(() => enabled.value.find(option => option.value === selected.value)?.value
      ?? enabled.value[0]?.value);
    const indicator = useSegmentedIndicator(rail, pill, buttons, selected, animate);

    function select(value: unknown) {
      if (typeof value !== 'string' || props.disabled || value === selected.value ||
        !enabled.value.some(option => option.value === value) ||
        buttons.get(value)?.matches?.(':disabled')) return false;
      selection.value = value;
      playSound('tap');
      return true;
    }

    function onKeyDown(event: KeyboardEvent, value: string) {
      const options = enabled.value;
      if (props.disabled || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      const current = options.findIndex(option => option.value === value);
      if (current < 0) return;

      const button = buttons.get(value);
      const rtl = (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        button?.ownerDocument.defaultView?.getComputedStyle(button).direction === 'rtl';
      const next = rovingIndex(event.key, current, options.length, 'horizontal', rtl);
      if (next === undefined) return;
      const option = options[next];
      if (!option) return;
      event.preventDefault();
      buttons.get(option.value)?.focus();
      select(option.value);
    }

    useJuiceAgentNode(() => props.id, 'SegmentedControl', () => ({ value: selected.value }), { select });

    return () => h('div', {
      id: props.id,
      role: props.role,
      class: 'j-seg',
      ...pressEvents,
      'aria-disabled': props.disabled || undefined,
      'data-juice-segmented': 'true',
      'data-animate': animate.value ? undefined : 'off',
    }, [
      h('span', {
        ref: rail,
        class: 'j-seg-indicator',
        'aria-hidden': 'true',
        style: { visibility: indicator.value ? undefined : 'hidden' },
      }, [h('span', { ref: pill, class: 'j-morph-pill', 'data-part': 'indicator' })]),
      ...props.options.map(option => {
        const active = option.value === selected.value;
        const isTab = props.role === 'tablist';
        const disabled = props.disabled || option.disabled;
        return h('button', {
          key: option.value,
          ref(element) {
            if (element) buttons.set(option.value, element as HTMLButtonElement);
            else buttons.delete(option.value);
          },
          id: option.id,
          type: 'button',
          role: isTab ? 'tab' : undefined,
          class: 'j-seg-btn', 'data-part': 'option',
          title: option.title,
          disabled,
          'aria-controls': option.controls,
          'aria-selected': isTab ? active : undefined,
          'aria-pressed': isTab ? undefined : active,
          'data-active': active ? 'true' : undefined,
          'data-motion': indicator.value ? 'true' : undefined,
          tabindex: isTab ? (option.value === tabStop.value && !disabled ? 0 : -1) : undefined,
          onClick: () => select(option.value),
          onKeydown: (event: KeyboardEvent) => onKeyDown(event, option.value),
        }, [h('span', { class: 'j-seg-label', 'data-part': 'label' }, slots.option?.({ option, active }) ?? option.label)]);
      }),
    ]);
  },
});

const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export const JRollingNumber = /* @__PURE__ */ defineComponent({
  name: 'JRollingNumber',
  props: {
    value: { type: Number, required: true },
    prefix: { type: String, default: '' },
    suffix: { type: String, default: '' },
    decimals: { type: Number, default: 0 },
    format: Function as PropType<(value: number) => string>,
    reserveDigits: { type: Number, default: 0 },
    motion: { type: String as PropType<'roll' | 'step'>, default: 'roll' },
  },
  setup(props) {
    const reading = computed(() => numberReading(props.value, props.decimals, props.reserveDigits, props.format));
    const custom = computed(() => !!props.format && props.format !== String);
    const columns = computed(() => numberColumns(reading.value.display, custom.value));
    const root = ref<HTMLSpanElement | null>(null);
    const turn = ref<string[]>([]);
    const step = ref<HTMLSpanElement | null>(null);
    const { active } = useJuiceMotion();
    watch([root, step, reading, active], () => {
      if (props.motion === 'step') syncSteps(step.value, props.value, active.value);
      else {
        const places = root.value;
        syncNumber(places, active.value, reading.value.formatted, props.value);
        if (places?.dataset?.upper && places.dataset.lower && places.closest('.j-state-amount')) {
          turn.value = [places.dataset.upper, places.dataset.lower];
          const frames = turn.value;
          const clear = () => { if (turn.value === frames) turn.value = []; };
          void places.getAnimations()[0]?.finished.then(clear, clear);
        }
      }
    }, { flush: 'post' });

    return () => h('span', {
      class: 'j-rolling-num',
      role: 'img',
      'aria-label': `${props.prefix}${reading.value.formatted}${props.suffix}`,
    }, [
      props.prefix && h('span', { 'data-part': 'prefix', style: { whiteSpace: 'pre' }, 'aria-hidden': 'true' }, props.prefix),
      props.motion === 'step' ? h('span', {
        ref: step, class: 'j-rolling-step', 'aria-hidden': 'true',
        'data-reserve': reading.value.display !== reading.value.formatted ? reading.value.display : undefined,
      }, reading.value.formatted) : h('span', { class: 'j-rolling-window', 'aria-hidden': 'true' }, [
        h('span', { ref: root, class: 'j-rolling-places' }, [
          h('span', { class: 'j-rolling-columns' }, columns.value.map(({ character, key, digit }, index) => {
            const blank = index < reading.value.display.length - reading.value.formatted.length;
            const attrs = { key, 'aria-hidden': 'true', 'data-blank': blank || undefined };
            if (digit === undefined) return h('span', {
              ...attrs, 'data-part': !custom.value && character === '.' ? 'decimal' : undefined,
            }, character);
            return h('span', {
              ...attrs, class: 'j-rolling-digit-col', 'data-digit': digit,
              'data-part': key.startsWith('fraction-') ? 'fraction' : undefined,
            }, [h('span', {
              class: 'j-rolling-digit-ribbon',
              style: { transform: `translateY(-${digit * 10}%)` },
            }, digits.map(digit => h('span', { key: digit }, String(digit))))]);
          })),
          ...turn.value.map((text, index) => {
            const [whole, cents] = text.split('.');
            return h('span', {
              key: index, 'data-part': index ? 'lower' : 'upper', style: { '--j-places': text.length + 1 },
            }, [whole, cents && h('span', { 'data-part': 'fraction' }, '.' + cents)]);
          }),
        ]),
      ]),
      props.suffix && h('span', { 'data-part': 'suffix', style: { whiteSpace: 'pre' }, 'aria-hidden': 'true' }, props.suffix),
    ]);
  },
});

export const JProgress = /* @__PURE__ */ defineComponent({
  name: 'JProgress',
  props: {
    value: { type: [Number, null] as PropType<number | null>, required: true },
    min: Number,
    max: Number,
    label: String,
    compact: Boolean,
    status: String as PropType<feedback.ProgressStatus>,
    valueLabel: String,
    indeterminateLabel: String,
    ariaLabel: String,
    ariaLabelledby: String,
  },
  setup(props) {
    const { active } = useJuiceMotion();
    const fill = ref<HTMLDivElement | null>(null);
    const reading = computed(() => feedback.progressReading(props));
    watch([fill, () => reading.value.percent], () => feedback.syncProgress(fill.value, reading.value.percent), { flush: 'post' });
    return () => {
      const { percent, rounded, state, attributes, text } = reading.value;
      const ui = {
        'data-animate': active.value ? undefined : 'off',
        'data-indeterminate': attributes['data-indeterminate'],
        'data-complete': attributes['data-complete'],
        'data-status': state,
      };
      const track = h('div', {
        ...ui, ...attributes, role: 'progressbar', class: 'j-slider-rail j-progress-rail', 'data-part': 'track',
        style: { '--juice-position': percent === null ? undefined : percent + '%' },
        'aria-label': props.ariaLabel ?? (props.ariaLabelledby ? undefined : props.label ?? 'Progress'),
        'aria-labelledby': props.ariaLabelledby,
      }, [h('div', { ref: fill, class: 'j-progress-fill', 'data-part': 'fill', style: { width: (percent ?? 0) + '%' } })]);
      if (props.compact) return track;
      return h('div', { ...ui, class: 'j-field j-progress' }, [
        h('div', { class: 'j-field-label-row' }, [
          props.label && h('span', props.label),
          h('span', { class: 'j-progress-value', 'data-part': 'value', 'aria-hidden': 'true' },
            rounded !== null && props.valueLabel === undefined && (state === 'active' || state === 'complete')
              ? [h(JRollingNumber, { value: rounded, motion: 'step', suffix: '%' })] : text),
        ]),
        track,
      ]);
    };
  },
});
