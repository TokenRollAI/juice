import { computed, defineComponent, h, ref, type PropType, type SlotsType } from 'vue';
import { pressEvents, useJuice, useJuiceAgentNode, useJuiceMotion, useModel } from './runtime.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';
import { rovingIndex } from './internal/core.ts';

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
      }, [h('span', { ref: pill, class: 'j-morph-pill' })]),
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
          class: 'j-seg-btn',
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
        }, [h('span', { class: 'j-seg-label' }, slots.option?.({ option, active }) ?? option.label)]);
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
  },
  setup(props) {
    const formatted = computed(() => {
      if (props.format) return props.format(props.value);
      const decimals = Number.isFinite(props.decimals) ? Math.min(100, Math.max(0, Math.trunc(props.decimals))) : 0;
      const fixed = Number.isFinite(props.value) ? props.value.toFixed(decimals) : '0';
      return fixed.replace(/^-?\d+/, value => value.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
    });
    const columns = computed(() => {
      const text = formatted.value;
      // Custom formats can use different decimal marks. Keep those keyed from the right.
      const decimal = props.format ? -1 : text.indexOf('.');
      const whole = decimal === -1 ? text : text.slice(0, decimal);
      let integerPlace = whole.match(/\d/g)?.length ?? 0;
      let fractionalPlace = 0;
      return Array.from(text, (character, index) => {
        if (!/\d/.test(character)) return { character, key: `sep-${index}` };
        const key = decimal === -1 || index < decimal
          ? `whole-${--integerPlace}`
          : `fraction-${++fractionalPlace}`;
        return { character, key, digit: Number(character) };
      });
    });

    return () => h('span', {
      class: 'j-rolling-num',
      role: 'img',
      'aria-label': `${props.prefix}${formatted.value}${props.suffix}`,
    }, [
      props.prefix && h('span', { style: { whiteSpace: 'pre' }, 'aria-hidden': 'true' }, props.prefix),
      ...columns.value.map(({ character, key, digit }) => {
        if (digit === undefined) return h('span', { key, 'aria-hidden': 'true' }, character);
        return h('span', {
          key, class: 'j-rolling-digit-col', 'aria-hidden': 'true',
        }, [h('span', {
          class: 'j-rolling-digit-ribbon',
          style: { transform: `translateY(-${digit * 10}%)` },
        }, digits.map(digit => h('span', { key: digit }, String(digit))))]);
      }),
      props.suffix && h('span', { style: { whiteSpace: 'pre' }, 'aria-hidden': 'true' }, props.suffix),
    ]);
  },
});
