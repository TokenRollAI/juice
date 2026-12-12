import {
  computed, defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref, type PropType,
} from 'vue';
import { useJuice, useJuiceAgentNode, useJuiceMotion } from './runtime.ts';
import { wheel } from './internal/core.ts';

const { rangeOf, durationRange, snap, indexOfValue, fieldValue, fieldBounds, wheelRows, wheelActions, columnLabel, connectWheel } = wheel;
type Range = wheel.Range;
type Column = wheel.Column;

const Reel = defineComponent({
  name: 'WheelColumn',
  props: { config: { type: Object as PropType<Column>, required: true } },
  setup(props) {
    const root = ref<HTMLDivElement | null>(null);
    const position = ref(indexOfValue(props.config));
    let binding: ReturnType<typeof connectWheel> | undefined;
    onMounted(() => {
      binding = connectWheel(root.value!, () => props.config, next => { position.value = next; });
    });
    onUpdated(() => binding?.sync());
    onBeforeUnmount(() => binding?.dispose());

    return () => {
      const config = props.config;
      const [min, max] = fieldBounds(config);
      const current = fieldValue(config.part, config.preview ?? config.value);
      const text = [config.format(config.preview ?? config.value), config.unit].filter(Boolean).join(' ');
      return h('div', {
        ref: root, class: 'j-wheel-column', 'data-part': config.part, 'data-unit': !!config.unit || undefined,
      }, [
        h('div', { class: 'j-wheel-strip' }, [
          h('div', { 'aria-hidden': true, class: 'j-wheel-slots' }, wheelRows(config, position.value).map(row =>
            h('span', { key: row.index, class: 'j-wheel-row', style: row.style }, row.text))),
          h('input', {
            type: 'text', role: 'spinbutton', class: 'j-wheel-entry', autocomplete: 'off',
            inputmode: config.part === 'number' ? 'decimal' : 'numeric',
            'aria-label': config.label, 'aria-valuenow': current, 'aria-valuetext': text,
            'aria-valuemin': min, 'aria-valuemax': max, 'aria-disabled': config.disabled || undefined,
            'aria-description': 'Use the arrows or type a number. Enter confirms and Escape cancels.',
            disabled: config.disabled, value: binding?.draft ?? String(current),
          }),
        ]),
        config.unit && h('span', { class: 'j-wheel-unit', 'aria-hidden': true, title: config.unit }, config.unit),
      ]);
    };
  },
});

const pickerProps = {
  id: String,
  name: String,
  label: String,
  modelValue: Number,
  defaultValue: Number,
  min: Number,
  max: Number,
  disabled: Boolean,
};

type PickerBase = {
  id?: string;
  name?: string;
  label?: string;
  min?: number;
  max?: number;
  modelValue?: number;
  defaultValue?: number;
  disabled: boolean;
};

function usePicker(props: PickerBase, limits: () => Range, duration: boolean, publish: (value: number) => void) {
  const { active } = useJuiceMotion();
  const { playSound } = useJuice();
  const range = computed(limits);
  const stored = ref(props.defaultValue ?? range.value.min);
  const value = computed(() => snap(range.value, props.modelValue ?? stored.value));
  let pending: number | undefined;
  const read = () => pending ?? value.value;
  function change(next: number) {
    if (props.disabled) return;
    const normalized = snap(range.value, next);
    if (normalized === read()) return;
    if (props.modelValue === undefined) stored.value = normalized;
    else {
      pending = normalized;
      queueMicrotask(() => { pending = undefined; });
    }
    publish(normalized);
  }
  useJuiceAgentNode(() => props.id, duration ? 'DurationPicker' : 'WheelPicker', () => ({
    value: value.value, min: range.value.min, max: range.value.max, disabled: props.disabled,
    ...(duration ? { hours: Math.floor(value.value / 60), minutes: value.value % 60, minuteStep: range.value.step }
      : { step: range.value.step }),
  }), () => wheelActions(range.value, read, change, props.disabled));

  const shared = computed(() => ({
    disabled: props.disabled, animate: active.value, rate: Math.sqrt(280 / .9), tick: () => playSound('tick'),
  }));
  const root = computed(() => ({
    id: props.id, class: 'j-wheel-root', 'data-duration': duration || undefined,
    'data-disabled': props.disabled || undefined, 'data-animate': active.value ? undefined : 'off',
  }));
  const field = () => props.name ? h('input', {
    type: 'hidden', name: props.name, disabled: props.disabled, value: value.value,
  }) : null;
  return { root, value, range, change, shared, field };
}

export const JWheelPicker = defineComponent({
  name: 'JWheelPicker',
  props: {
    ...pickerProps, step: Number, unit: String,
    formatValue: Function as PropType<(value: number) => string>,
  },
  emits: { 'update:modelValue': (_value: number) => true },
  setup(props, { emit }) {
    const picker = usePicker(props, () => rangeOf(props.min, props.max, props.step), false, next => emit('update:modelValue', next));
    return () => h('div', picker.root.value, [
      h(Reel, { config: {
        ...picker.shared.value, part: 'number', label: props.label ?? (props.unit || 'Value'), unit: props.unit ?? '',
        value: picker.value.value, range: picker.range.value, format: props.formatValue ?? String, onChange: picker.change,
      } }),
      picker.field(),
    ]);
  },
});

export const JDurationPicker = defineComponent({
  name: 'JDurationPicker',
  props: {
    ...pickerProps, minuteStep: Number, hoursLabel: String, minutesLabel: String,
  },
  emits: { 'update:modelValue': (_value: number) => true },
  setup(props, { emit }) {
    const picker = usePicker(props, () => durationRange(props.min, props.max, props.minuteStep), true,
      next => emit('update:modelValue', next));
    const preview = ref<number>();
    return () => {
      const value = picker.value.value;
      const range = picker.range.value;
      const shown = preview.value ?? value;
      return h('div', { ...picker.root.value, role: 'group', 'aria-label': props.label ?? 'Duration' }, [
        h(Reel, { config: {
          ...picker.shared.value, part: 'hours', label: props.hoursLabel ?? 'Hours',
          unit: columnLabel('hours', Math.floor(shown / 60), props.hoursLabel), value: Math.floor(value / 60),
          preview: preview.value === undefined ? undefined : Math.floor(preview.value / 60),
          onPreview: n => { preview.value = n === undefined ? undefined : snap(range, n * 60 + value % 60); },
          range: rangeOf(Math.floor(range.min / 60), Math.floor(range.max / 60)),
          format: String, onChange: next => picker.change(next * 60 + value % 60),
        } }),
        h(Reel, { config: {
          ...picker.shared.value, part: 'minutes', label: props.minutesLabel ?? 'Minutes',
          unit: columnLabel('minutes', shown % 60, props.minutesLabel),
          preview: preview.value, onPreview: n => { preview.value = n; },
          value, range, format: v => String(v % 60).padStart(2, '0'), onChange: picker.change,
        } }),
        picker.field(),
      ]);
    };
  },
});

export type WheelPickerProps = InstanceType<typeof JWheelPicker>['$props'];
export type DurationPickerProps = InstanceType<typeof JDurationPicker>['$props'];
