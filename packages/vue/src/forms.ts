import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  vModelText,
  withDirectives,
  type PropType,
  type VNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
} from 'vue';
import { pressEvents, useJuice, useJuiceMotion, useJuiceAgentNode, useModel } from './runtime.ts';
import { checkboxMark } from './internal/core.ts';

// Vue forwards native attributes at runtime. Include the same attributes in
// strict template types without shadowing the component's own props.
export type NativeControl<C extends new () => { $props: object }, A> = C &
  (new () => InstanceType<C> & {
    $props: InstanceType<C>['$props'] & Omit<A, keyof InstanceType<C>['$props']>;
    focus: (options?: FocusOptions) => void;
  });

export function icon(children: VNode[], size: number) {
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': size === 11 ? 2.75 : 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': true,
    },
    children,
  );
}
// Switch and Checkbox share native form ownership, reset and agent behavior.
function createToggle(kind: 'Switch' | 'Checkbox') {
  const checkbox = kind === 'Checkbox';
  return defineComponent({
    name: 'J' + kind,
    inheritAttrs: false,
    props: {
      id: String,
      modelValue: { type: Boolean, default: undefined },
      defaultChecked: Boolean,
      indeterminate: Boolean,
      disabled: Boolean,
      label: String,
      name: String,
      value: { type: String, default: 'on' },
      required: Boolean,
      form: String,
    },
    emits: { 'update:modelValue': (_value: boolean) => true },
    setup(props, { attrs, emit, slots, expose }) {
      const { playSound } = useJuice();
      const { active } = useJuiceMotion();
      const checked = useModel(
        () => props.modelValue,
        props.defaultChecked,
        (value) => emit('update:modelValue', value),
      );
      const buttonRef = ref<HTMLButtonElement | null>(null);
      const input = ref<HTMLInputElement | null>(null);
      let form: HTMLFormElement | null = null;

      function set(value: unknown) {
        if (
          typeof value !== 'boolean' ||
          props.disabled ||
          buttonRef.value?.matches?.(':disabled') ||
          checked.value === value
        )
          return false;
        checked.value = value;
        playSound(value ? 'latch' : 'tap');
        return true;
      }

      const toggle = () => set(!checked.value);

      function reset(event: Event) {
        void nextTick(async () => {
          if (event.defaultPrevented || !input.value) return;
          if (props.modelValue === undefined && checked.value !== props.defaultChecked)
            checked.value = props.defaultChecked;
          await nextTick();
          if (input.value) input.value.checked = checked.value;
        });
      }

      function syncForm() {
        const owner = input.value?.form ?? null;
        if (owner === form) return;
        form?.removeEventListener('reset', reset);
        form = owner;
        form?.addEventListener('reset', reset);
      }

      onMounted(syncForm);
      onUpdated(syncForm);
      onBeforeUnmount(() => form?.removeEventListener('reset', reset));
      expose({ focus: (opts?: FocusOptions) => buttonRef.value?.focus(opts) });
      useJuiceAgentNode(
        () => props.id,
        kind,
        () => ({
          checked: checked.value,
          ...(checkbox && { indeterminate: props.indeterminate }),
        }),
        { toggle, set },
      );

      return () => {
        const mixed = checkbox && props.indeterminate;
        const control = h(
          'button',
          mergeProps(attrs, {
            ...pressEvents,
            ref: buttonRef,
            id: props.id,
            type: 'button',
            role: checkbox ? 'checkbox' : 'switch',
            disabled: props.disabled,
            'aria-checked': mixed ? 'mixed' : checked.value,
            'data-animate': active.value ? undefined : 'off',
            'aria-required': props.name && props.required ? 'true' : undefined,
            'data-checked': mixed ? 'indeterminate' : String(checked.value),
            'data-indeterminate': mixed || undefined,
            class: checkbox ? 'j-checkbox' : 'j-switch',
            onClick: (event: MouseEvent) => {
              if (!event.defaultPrevented) toggle();
            },
          }),
          [
            checkbox
              ? icon(
                  [
                    h('path', { d: 'm4 12 5 5L20 6', pathLength: 1, style: checkboxMark(checked.value && !mixed) }),
                    h('path', { d: 'M5 12h14', pathLength: 1, style: checkboxMark(mixed) }),
                  ],
                  11,
                )
              : h('i', { class: 'j-switch-thumb', 'aria-hidden': 'true' }),
          ],
        );
        const label = slots.default?.() ?? props.label;
        const content = label == null ? control : h('label', { class: 'j-toggle-label' }, [control, label]);
        if (!props.name) return content;

        return h('span', { class: 'j-toggle-wrap' }, [
          content,
          h('input', {
            ref: input,
            type: 'checkbox',
            class: 'j-sr-only',
            'aria-hidden': 'true',
            tabindex: -1,
            name: props.name,
            value: props.value,
            form: props.form,
            checked: checked.value,
            required: props.required,
            disabled: props.disabled,
            onInvalid(event: Event) {
              event.preventDefault();
              buttonRef.value?.focus();
            },
          }),
        ]);
      };
    },
  });
}
type Toggle = NativeControl<ReturnType<typeof createToggle>, Omit<ButtonHTMLAttributes, 'role' | 'type'>>;
export const JSwitch = /* @__PURE__ */ createToggle('Switch') as Toggle;
export const JCheckbox = /* @__PURE__ */ createToggle('Checkbox') as Toggle;

export type JButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'signal' | 'link';
export type JButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';

const ButtonControl = /* @__PURE__ */ defineComponent({
  name: 'JButton',
  props: {
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    variant: { type: String as PropType<JButtonVariant>, default: 'primary' },
    size: { type: String as PropType<JButtonSize>, default: 'md' },
    disabled: Boolean,
    loading: { type: Boolean, default: undefined },
    pressed: { type: Boolean, default: undefined },
  },
  setup(props, { slots, expose }) {
    const button = ref<HTMLButtonElement | null>(null);
    const { active } = useJuiceMotion();
    expose({ focus: (options?: FocusOptions) => button.value?.focus(options) });
    return () => {
      const lead = slots.leading?.();
      const reserve = !!lead?.length && !props.size.startsWith('icon');
      const spinner = props.loading !== undefined && h('span', {
        class: ['j-btn-spinner', { 'j-btn-spinner-spin': props.loading && active.value }],
        'aria-hidden': true,
      }, icon([h('path', { d: 'M21 12a9 9 0 1 1-9-9' })], 14));
      return h(
        'button',
        {
          ref: button,
          type: props.type,
          class: 'j-btn',
          ...pressEvents,
          'data-animate': active.value ? undefined : 'off',
          'data-pressed': props.pressed,
          'data-size': props.size,
          'data-variant': props.variant,
          'data-loading': props.loading,
          'data-has-leading': reserve || undefined,
          'aria-busy': props.loading || undefined,
          'aria-pressed': props.pressed,
          'aria-disabled': props.loading || undefined,
          disabled: props.disabled,
          onClickCapture: (event: MouseEvent) => {
            if (props.disabled || props.loading || button.value?.getAttribute('aria-disabled') === 'true') {
              event.preventDefault();
              event.stopImmediatePropagation();
              return;
            }
            pressEvents.onClickCapture(event);
          },
        },
        [
          !reserve && spinner,
          h('span', { class: 'j-btn-content' }, [
            reserve ? h('span', { class: 'j-btn-leading' }, [h('span', lead), spinner]) : lead,
            slots.default?.(),
            slots.trailing?.(),
          ]),
        ],
      );
    };
  },
});

export const JButton = ButtonControl as NativeControl<typeof ButtonControl, ButtonHTMLAttributes>;

/** A named, square button sharing the same pending and press states as JButton. */
const IconControl = /* @__PURE__ */ defineComponent({
  name: 'JIconButton',
  props: {
    label: { type: String, required: true },
    variant: { type: String as PropType<JButtonVariant>, default: 'secondary' },
    size: { type: String as PropType<'xs' | 'sm' | 'md' | 'lg'>, default: 'sm' },
    pressed: { type: Boolean, default: undefined },
    loading: { type: Boolean, default: undefined },
  },
  setup(props, { slots, expose }) {
    const control = ref<{ focus: (options?: FocusOptions) => void }>();
    expose({ focus: (options?: FocusOptions) => control.value?.focus(options) });
    return () => h(JButton, {
      ref: control, 'aria-label': props.label, class: 'j-icon-btn',
      variant: props.variant, size: props.size, pressed: props.pressed, loading: props.loading,
    }, slots);
  },
});
export const JIconButton = IconControl as NativeControl<typeof IconControl, ButtonHTMLAttributes>;

let generatedId = 0;
const TextControl = /* @__PURE__ */ defineComponent({
  name: 'JTextField',
  inheritAttrs: false,
  props: {
    id: String,
    modelValue: String,
    defaultValue: { type: String, default: '' },
    label: String,
    disabled: Boolean,
    readonly: Boolean,
    hint: String,
    error: String,
    clearable: Boolean,
    clearLabel: String,
    wrapperClassName: String,
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const field = ref<HTMLInputElement | null>(null);
    const value = useModel(
      () => props.modelValue,
      props.defaultValue,
      (next) => emit('update:modelValue', next),
    );
    // Vue 3.4 has no useId. Explicit IDs work during SSR, generated ones are local to the client.
    const generated = ref<string>();
    const focus = (options?: FocusOptions) => field.value?.focus(options);
    expose({ focus });
    let form: HTMLFormElement | null = null;
    function reset(e: Event) {
      void nextTick(async () => {
        if (e.defaultPrevented || !field.value) return;
        if (props.modelValue === undefined && value.value !== props.defaultValue) value.value = props.defaultValue;
        await nextTick();
        if (field.value) field.value.value = value.value;
      });
    }
    function updateOwner() {
      const owner = field.value?.form ?? null;
      if (owner === form) return;
      form?.removeEventListener('reset', reset);
      form = owner;
      form?.addEventListener('reset', reset);
    }
    onMounted(() => {
      generated.value = 'juice-field-' + ++generatedId;
      updateOwner();
    });
    onUpdated(updateOwner);
    onBeforeUnmount(() => form?.removeEventListener('reset', reset));
    return () => {
      const id = props.id ?? generated.value;
      const invalid = props.error ? true : attrs['aria-invalid'];
      const hint = id && props.hint ? id + '-hint' : undefined;
      const error = id ? id + '-error' : undefined;
      // The native model directive keeps IME composition intact, including CJK keyboards.
      const input = withDirectives(
        h(
          'input',
          mergeProps(attrs, {
            id,
            ref: field,
            class: 'j-input-el',
            disabled: props.disabled,
            readonly: props.readonly,
            'aria-invalid': invalid,
            'aria-describedby':
              [attrs['aria-describedby'], hint, props.error && error].filter(Boolean).join(' ') || undefined,
            'onUpdate:modelValue': (next: string | number) => {
              value.value = String(next);
            },
          }),
        ),
        [[vModelText, value.value]],
      );
      const clear = props.clearable && value.value && !props.disabled && !props.readonly;
      return h('div', { class: ['j-field', props.wrapperClassName] }, [
        props.label && h('div', { class: 'j-field-label-row' }, h('label', { for: id }, props.label)),
        h('div', { class: 'j-input-box', 'data-invalid': invalid && invalid !== 'false' ? true : undefined }, [
          slots.prefix?.(),
          input,
          slots.suffix?.(),
          clear &&
            h(
              JButton,
              {
                variant: 'ghost',
                size: 'icon-xs',
                class: 'j-icon-btn j-input-clear',
                'aria-label': props.clearLabel ?? 'Clear ' + (props.label ?? attrs['aria-label'] ?? 'input'),
                onMousedown: (event: MouseEvent) => event.preventDefault(),
                onClick: () => {
                  value.value = '';
                  focus({ preventScroll: true });
                },
              },
              () => icon([h('path', { d: 'M6 6l12 12M6 18 18 6' })], 16),
            ),
        ]),
        props.hint && h('div', { id: hint, class: 'j-field-hint' }, props.hint),
        h(
          'div',
          {
            class: 'j-field-error',
            id: error,
            'aria-live': 'polite',
            style: props.error ? undefined : { display: 'contents' },
          },
          props.error,
        ),
      ]);
    };
  },
});

export const JTextField = TextControl as NativeControl<
  typeof TextControl,
  Omit<InputHTMLAttributes, 'value' | 'checked'>
>;
