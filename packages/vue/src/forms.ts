import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  ssrContextKey,
  vModelText,
  withDirectives,
  type PropType,
  type VNode,
  type VNodeChild,
  type ButtonHTMLAttributes,
  type ExtractPropTypes,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'vue';
import { pressEvents, useJuice, useJuiceMotion, useJuiceAgentNode, useModel } from './runtime.ts';
import { checkboxMark, guardActionKey } from './internal/core.ts';

// Vue forwards native attributes at runtime. Include the same attributes in
// strict template types without shadowing the component's own props.
export type NativeControl<C extends new () => { $props: object }, A, Methods = unknown> = C &
  (new () => InstanceType<C> & Methods & {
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
            onKeydown: guardActionKey,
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
              : h('i', { class: 'j-switch-thumb', 'data-part': 'thumb', 'aria-hidden': 'true' }),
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
      const trailing = slots.trailing?.();
      const reserve = !!lead?.length && !props.size.startsWith('icon');
      const reserveEnd = !reserve && props.loading !== undefined && !!trailing?.length && !props.size.startsWith('icon');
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
          'data-has-trailing': reserveEnd || undefined,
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
          !reserve && !reserveEnd && spinner,
          h('span', { class: 'j-btn-content', 'data-part': 'content' }, [
            reserve ? h('span', { class: 'j-btn-leading' }, [h('span', lead), spinner]) : lead,
            slots.default?.(),
            reserveEnd ? h('span', { class: 'j-btn-leading' }, [h('span', trailing), spinner]) : trailing,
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

const textProps = {
  id: String,
  modelValue: String,
  defaultValue: { type: String, default: '' },
  label: String,
  disabled: Boolean,
  readonly: Boolean,
  hint: String,
  error: String,
  wrapperClassName: String,
};
const textEmits = { 'update:modelValue': (_value: string) => true };

// Both native controls use the same IME, form reset and accessible description behavior.
function useTextControl(
  tag: 'input' | 'textarea',
  props: ExtractPropTypes<typeof textProps>,
  attrs: Record<string, unknown>,
  emit: (event: 'update:modelValue', value: string) => void,
) {
  const field = shallowRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  // HTML parsing consumes the first newline immediately after a textarea start tag.
  const ssrTextarea = tag === 'textarea' && !!inject(ssrContextKey, null);
  const value = useModel(
    () => props.modelValue,
    props.defaultValue,
    (next) => emit('update:modelValue', next),
  );
  const focus = (options?: FocusOptions) => field.value?.focus(options);
  const select = () => field.value?.select();
  let form: HTMLFormElement | null = null;
  function reset(e: Event) {
    const input = field.value;
    const before = value.value;
    function restore() {
      if (!input || e.defaultPrevented || field.value !== input || input.form !== e.target) return;
      if (props.modelValue === undefined && value.value === before && before !== props.defaultValue) {
        value.value = props.defaultValue;
      }
      if (input.value !== value.value) input.value = value.value;
    }
    void nextTick(() => {
      // A native reset button can flush microtasks between event listeners,
      // before cancellation and the browser's own reset have taken effect.
      if (e.eventPhase !== Event.NONE) requestAnimationFrame(restore);
      else restore();
    });
  }
  function updateOwner() {
    const owner = field.value?.form ?? null;
    if (owner === form) return;
    form?.removeEventListener('reset', reset);
    form = owner;
    form?.addEventListener('reset', reset);
  }
  onMounted(updateOwner);
  onUpdated(updateOwner);
  onBeforeUnmount(() => form?.removeEventListener('reset', reset));

  function render(id: string | undefined, decorate?: (input: VNode) => VNodeChild[]) {
    const invalid = props.error ? true : attrs['aria-invalid'];
    const hint = id && props.hint ? id + '-hint' : undefined;
    const error = id ? id + '-error' : undefined;
    const input = withDirectives(
      h(tag, mergeProps(attrs, {
        id,
        ref: field,
        class: 'j-input-el',
        disabled: props.disabled,
        readonly: props.readonly,
        'aria-invalid': invalid,
        'aria-describedby': [attrs['aria-describedby'], hint, props.error && error].filter(Boolean).join(' ') || undefined,
        'onUpdate:modelValue': (next: string | number) => {
          const text = String(next);
          value.value = text;
          // If a parent normalizes a paste back to the previous string, Vue
          // skips the render. Reconcile only that edit, never a newer one.
          if (tag === 'textarea' && props.modelValue !== undefined && text !== props.modelValue) {
            void nextTick(() => {
              if (field.value?.value === text && value.value !== text) field.value.value = value.value;
            });
          }
        },
      })),
      [[vModelText, ssrTextarea && /^[\r\n]/.test(value.value) ? '\n' + value.value : value.value]],
    );
    return h('div', { class: ['j-field', props.wrapperClassName] }, [
      props.label && h('div', { class: 'j-field-label-row' }, h('label', { for: id }, props.label)),
      h('div', {
        class: tag === 'textarea' ? 'j-input-box j-textarea-box' : 'j-input-box',
        'data-invalid': invalid && invalid !== 'false' ? true : undefined,
      }, decorate ? decorate(input) : [input]),
      props.hint && h('div', { id: hint, class: 'j-field-hint' }, props.hint),
      h('div', {
        class: 'j-field-error',
        id: error,
        'aria-live': 'polite',
        'data-error-open': !!props.error,
      }, h('span', props.error)),
    ]);
  }
  return { value, focus, select, render };
}

let generatedId = 0;
const TextControl = /* @__PURE__ */ defineComponent({
  name: 'JTextField',
  inheritAttrs: false,
  props: {
    ...textProps,
    clearable: Boolean,
    clearLabel: String,
  },
  emits: textEmits,
  setup(props, { attrs, slots, emit, expose }) {
    const { value, focus, render } = useTextControl('input', props, attrs, emit);
    expose({ focus });
    // Vue 3.4 has no useId. Explicit IDs work during SSR, generated ones are local to the client.
    const generated = ref<string>();
    onMounted(() => {
      generated.value = 'juice-field-' + ++generatedId;
    });
    return () => render(props.id ?? generated.value, (input) => {
      const clear = props.clearable && (value.value || slots.suffix) && !props.disabled && !props.readonly;
      return [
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
              'aria-hidden': !value.value || undefined,
              disabled: !value.value,
              'aria-label': props.clearLabel ?? 'Clear ' + (props.label ?? attrs['aria-label'] ?? 'input'),
              onMousedown: (event: MouseEvent) => event.preventDefault(),
              onClick: () => {
                value.value = '';
                focus({ preventScroll: true });
              },
            },
            () => icon([h('path', { d: 'M6 6l12 12M6 18 18 6' })], 16),
          ),
      ];
    });
  },
});

export const JTextField = TextControl as NativeControl<
  typeof TextControl,
  Omit<InputHTMLAttributes, 'value' | 'checked'>
>;

// Vue 3.4 has no useId. Match JAccordion's per-tree sequence during SSR and hydration.
const textareaIds = /* @__PURE__ */ new WeakMap<object, number>();
const TextareaControl = /* @__PURE__ */ defineComponent({
  name: 'JTextarea',
  inheritAttrs: false,
  props: textProps,
  emits: textEmits,
  setup(props, { attrs, emit, expose }) {
    const root = getCurrentInstance()!.root;
    const index = (textareaIds.get(root) ?? 0) + 1;
    textareaIds.set(root, index);
    const { focus, select, render } = useTextControl('textarea', props, attrs, emit);
    expose({ focus, select });
    return () => render(props.id ?? 'juice-textarea-' + index);
  },
});

export const JTextarea = TextareaControl as NativeControl<
  typeof TextareaControl,
  Omit<TextareaHTMLAttributes, 'value'>,
  { select(): void }
>;
