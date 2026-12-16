import {
  computed, defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, type PropType,
} from 'vue';
import {
  createScrubControl, numberFieldReading, scrubReading, sliderRuler, type ScrubPreview,
} from './internal/core.ts';
import { icon } from './forms.ts';
import { JRollingNumber } from './primitives.ts';
import { pressEvents, useJuice, useJuiceMotion, useModel } from './runtime.ts';

const fieldProps = {
  id: String,
  label: { type: String, required: true as const },
  name: String,
  disabled: Boolean,
  modelValue: Number,
  defaultValue: Number,
  step: { type: Number, default: 1 },
};

function validStep(step: number) {
  return Number.isFinite(step) && step > 0 ? step : 1;
}

// As in JAccordion, keep Vue 3.4 SSR counters local to each render tree.
const fieldIds = /* @__PURE__ */ new WeakMap<object, number>();
function useLabelId(props: { id?: string }) {
  const root = getCurrentInstance()!.root;
  const index = (fieldIds.get(root) ?? 0) + 1;
  fieldIds.set(root, index);
  return computed(() => (props.id ?? 'juice-field-' + index) + '-label');
}

export const JSlider = /* @__PURE__ */ defineComponent({
  name: 'JSlider',
  props: {
    ...fieldProps,
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    description: String,
    unit: String,
    getValueText: Function as PropType<(value: number) => string>,
  },
  emits: {
    'update:modelValue': (_value: number) => true,
    commit: (_value: number) => true,
  },
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const { active } = useJuiceMotion();
    const labelId = useLabelId(props);
    const model = useModel(() => props.modelValue, props.defaultValue ?? props.min, value => emit('update:modelValue', value));
    const track = shallowRef<HTMLElement | null>(null);
    const fieldsetDisabled = ref(false);
    const thumb = ref<HTMLElement | null>(null);
    const preview = shallowRef<ScrubPreview | null>(null);
    let origins: number[] = [];
    let lastTick = -Infinity;

    const increment = computed(() => validStep(props.step));
    const options = computed(() => ({
      value: model.value, min: props.min, max: props.max, step: increment.value,
      withThumb: true, panY: true, disabled: props.disabled,
      onChange(value: number) { model.value = value; },
      onValueCommit(value: number) { emit('commit', value); },
      onScrubSound() {
        const now = performance.now();
        if (now - lastTick < 45) return;
        lastTick = now;
        playSound('tick');
      },
    }));
    const reading = computed(() => scrubReading(options.value));
    const control = createScrubControl(() => options.value, next => {
      // A quick second grab must not move the previous, still fading origin.
      if (next && next.origin !== origins[0]) origins = [next.origin, ...origins.slice(0, 1)];
      preview.value = next;
    }, disabled => { fieldsetDisabled.value = disabled; });
    const sync = () => control.sync(track.value);
    onMounted(sync);
    onUpdated(sync);
    onBeforeUnmount(control.dispose);

    // Reuse the normalized bounds without rebuilding marks on each value change.
    const minimum = computed(() => reading.value.lower);
    const maximum = computed(() => reading.value.upper);
    const ruler = computed(() => {
      const { intervals, ticks } = sliderRuler(minimum.value, maximum.value, increment.value);
      return {
        intervals,
        ticks: ticks.map(({ index, major }) =>
          h('i', { key: index, 'data-major': major || undefined, style: { '--tick': index } })),
      };
    });

    return () => {
      const { value, lower, upper, percent, format } = reading.value;
      const { description, unit } = props;
      const disabled = props.disabled || fieldsetDisabled.value;
      const suffix = unit ? ' ' + unit : '';
      const held = preview.value !== null;
      const position = preview.value?.position;
      const reserveDigits = lower >= 0 && Number.isInteger(increment.value) && Number.isSafeInteger(upper)
        ? String(upper).length : 0;
      return h('div', {
        id: props.id, class: 'j-field j-slider', 'data-animate': active.value ? undefined : 'off',
        'data-dragging': held || undefined, 'data-disabled': disabled || undefined,
      }, [
        props.name && h('input', { type: 'hidden', name: props.name, value, disabled: props.disabled }),
        h('div', { class: 'j-field-label-row j-number-row' }, [
          h('span', [
            h('span', { id: labelId.value }, props.label),
            description && h('span', { class: 'j-slider-description', id: labelId.value + '-description' }, description),
          ]),
          h('span', { class: 'j-slider-value', 'data-part': 'value', 'aria-hidden': true }, [
            h(JRollingNumber, { value, format, motion: 'step', reserveDigits }),
            unit && h('span', { class: 'j-slider-unit', 'data-part': 'unit' }, suffix),
          ]),
        ]),
        h('div', {
          ref: track, class: 'j-slider-track', 'data-part': 'track', role: 'slider', tabindex: disabled ? -1 : 0,
          'data-held': held || undefined, 'data-following': position != null || undefined,
          style: { '--j-slider-position': position ?? percent },
          'aria-labelledby': labelId.value, 'aria-describedby': description ? labelId.value + '-description' : undefined,
          'aria-disabled': disabled || undefined, 'aria-valuemin': lower, 'aria-valuemax': upper,
          'aria-valuenow': value, 'aria-valuetext': props.getValueText?.(value) ?? format(value) + suffix,
          onPointerdown(event: PointerEvent) { control.down(event.currentTarget as HTMLElement, event, thumb.value); },
          onPointermove: control.move, onPointerup: control.end, onPointercancel: control.end,
          onLostpointercapture: control.end, onKeydown: control.key,
        }, [
          h('div', { class: 'j-slider-rail', 'data-part': 'rail', 'aria-hidden': true }, [
            h('div', { class: 'j-slider-fill', 'data-part': 'fill' }),
          ]),
          h('span', {
            class: 'j-slider-ticks', 'data-part': 'ticks', 'aria-hidden': true, style: { '--intervals': ruler.value.intervals },
          }, [
            ...origins.map(origin => h('span', {
              key: 'origin-' + origin, class: 'j-slider-origin', style: { '--origin': origin },
              'data-visible': origin === preview.value?.origin && percent !== 0 && percent !== 100 || undefined,
            })),
            ...ruler.value.ticks,
          ]),
          h('div', { ref: thumb, class: 'j-slider-thumb', 'data-part': 'thumb', 'aria-hidden': true }, [
            h('span', { class: 'j-slider-grip', 'data-part': 'grip' }),
          ]),
        ]),
        h('div', { class: 'j-slider-limits', 'data-part': 'limits', 'aria-hidden': true, dir: 'ltr' }, [
          h('span', format(lower) + suffix), h('span', format(upper) + suffix),
        ]),
      ]);
    };
  },
});

export const JNumberField = /* @__PURE__ */ defineComponent({
  name: 'JNumberField',
  props: {
    ...fieldProps,
    min: { type: Number, default: -Infinity },
    max: { type: Number, default: Infinity },
  },
  emits: { 'update:modelValue': (_value: number) => true },
  setup(props, { emit }) {
    const { playSound } = useJuice();
    const labelId = useLabelId(props);
    const model = useModel(() => props.modelValue, props.defaultValue ?? 0, value => emit('update:modelValue', value));
    const reading = computed(() => numberFieldReading(model.value, props.min, props.max, props.step));

    function button(direction: -1 | 1) {
      const { value, decrease, increase } = reading.value;
      const next = direction < 0 ? decrease : increase;
      const disabled = props.disabled || next === value;
      return h('button', {
        type: 'button', class: 'j-num-btn j-press-icon', 'data-motion-press': 'true',
        'data-part': direction < 0 ? 'decrease' : 'increase',
        'aria-label': (direction < 0 ? 'Decrease ' : 'Increase ') + props.label,
        disabled,
        onClick() {
          if (disabled) return;
          playSound('tap');
          model.value = next;
        },
      }, icon([h('path', { d: direction < 0 ? 'M5 12h14' : 'M5 12h14M12 5v14' })], 14));
    }

    return () => h('div', { id: props.id, class: 'j-field-label-row j-number-row' }, [
      h('span', { 'data-part': 'label', id: labelId.value }, props.label),
      h('div', {
        class: 'j-num-stepper', 'data-part': 'stepper', ...pressEvents, role: 'group', 'aria-labelledby': labelId.value,
      }, [
        props.name && h('input', { type: 'hidden', name: props.name, value: reading.value.value, disabled: props.disabled }),
        button(-1),
        h('output', { class: 'j-num-val', 'data-part': 'value', 'aria-label': props.label + ': ' + reading.value.value }, [
          h('span', { 'aria-hidden': true }, [
            h(JRollingNumber, { value: reading.value.value, decimals: reading.value.decimals }),
          ]),
        ]),
        button(1),
      ]),
    ]);
  },
});
