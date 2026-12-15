import {
  cloneVNode, computed, defineComponent, getCurrentInstance, h, inject, mergeProps, onMounted,
  onUpdated, provide, ref, Text, watch,
  type ButtonHTMLAttributes, type ComputedRef, type HTMLAttributes, type InjectionKey, type PropType,
  type SlotsType, type VNode,
} from 'vue';
import { disclosure } from './internal/core.ts';
import { icon, type NativeControl } from './forms.ts';
import { pressEvents, useJuiceMotion, useModel } from './runtime.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';

type WithAttrs<C extends new () => { $props: object }> = C & (new () => InstanceType<C> & {
  $props: InstanceType<C>['$props'] & Omit<HTMLAttributes, keyof InstanceType<C>['$props']>;
});
type AccordionSlots = SlotsType<{ default?: (props: { expanded: boolean }) => VNode[] }>;
type TabSlots = SlotsType<{ default?: (props: { active: boolean }) => VNode[] }>;

// Vue 3.4 has no useId. Count within a render tree so unrelated SSR requests
// never share a sequence. An explicit id also namespaces independent app roots.
const groupIds = new WeakMap<object, number>();
function useGroupId(prefix: string, id: () => string | undefined) {
  const root = getCurrentInstance()!.root;
  const index = (groupIds.get(root) ?? 0) + 1;
  groupIds.set(root, index);
  return computed(() => id() ?? `juice-${prefix}-${index}`);
}

function parent<T>(key: InjectionKey<T>, name: string): T {
  const scope = inject(key, null);
  if (scope === null) throw new Error(`${name} requires its parent slot`);
  return scope;
}

const accordionKey: InjectionKey<ComputedRef<ReturnType<typeof disclosure.accordionState> & { id: string }>> = Symbol('JAccordion');
const itemKey: InjectionKey<ComputedRef<{
  id: string; value: string; expanded: boolean; disabled: boolean;
}>> = Symbol('JAccordion.Item');

const AccordionRoot = /* @__PURE__ */ defineComponent({
  name: 'JAccordion',
  inheritAttrs: false,
  props: {
    id: String,
    type: { type: String as PropType<disclosure.AccordionType>, default: 'single' },
    modelValue: [String, Array] as PropType<disclosure.AccordionValue>,
    defaultValue: [String, Array] as PropType<disclosure.AccordionValue>,
    collapsible: Boolean,
    disabled: Boolean,
  },
  emits: { 'update:modelValue': (_value: disclosure.AccordionValue) => true },
  setup(props, { attrs, emit, slots }) {
    const id = useGroupId('accordion', () => props.id);
    const { active } = useJuiceMotion();
    const model = useModel(() => props.modelValue, props.defaultValue ?? (props.type === 'multiple' ? [] : ''),
      value => emit('update:modelValue', value));
    provide(accordionKey, computed(() => ({
      id: id.value,
      ...disclosure.accordionState({
        value: model.value, type: props.type, collapsible: props.collapsible, disabled: props.disabled,
      }, value => { model.value = value; }),
    })));
    return () => h('div', mergeProps({
      ...pressEvents,
      style: { display: 'grid', gap: 'var(--juice-space-4)' },
    }, attrs, {
      id: id.value,
      'data-accordion-root': '',
      'data-animate': active.value ? undefined : 'off',
      onKeydown(event: KeyboardEvent) {
        disclosure.moveAccordionFocus(event.currentTarget as HTMLElement, event);
      },
    }), slots.default?.());
  },
});

const AccordionItem = /* @__PURE__ */ defineComponent({
  name: 'JAccordionItem',
  props: { value: { type: String, required: true }, disabled: Boolean },
  slots: Object as AccordionSlots,
  setup(props, { slots }) {
    const root = parent(accordionKey, 'JAccordion.Item');
    const item = computed(() => ({
      id: disclosure.itemId(root.value.id, props.value),
      value: props.value,
      expanded: root.value.expanded.includes(props.value),
      disabled: props.disabled || root.value.disabled,
    }));
    provide(itemKey, item);
    return () => h('div', {
      class: 'j-acc-item', 'data-state': item.value.expanded ? 'open' : 'closed',
    }, slots.default?.({ expanded: item.value.expanded }));
  },
});

const AccordionHeader = /* @__PURE__ */ defineComponent({
  name: 'JAccordionHeader',
  setup(_, { slots }) {
    return () => h('h3', { style: { margin: 0 } }, slots.default?.());
  },
});

const AccordionTrigger = /* @__PURE__ */ defineComponent({
  name: 'JAccordionTrigger',
  inheritAttrs: false,
  props: { disabled: Boolean },
  slots: Object as AccordionSlots,
  setup(props, { attrs, slots, expose }) {
    const root = parent(accordionKey, 'JAccordion.Trigger');
    const item = parent(itemKey, 'JAccordion.Trigger');
    const button = ref<HTMLButtonElement | null>(null);
    expose({ focus: (options?: FocusOptions) => button.value?.focus(options) });
    return () => {
      const { id, expanded, value } = item.value;
      const disabled = props.disabled || item.value.disabled;
      const content = slots.default?.({ expanded });
      return h('button', mergeProps(attrs, {
        ref: button, type: 'button', class: 'j-acc-trigger', id: id + '-trigger',
        'data-accordion-trigger': '',
        'aria-expanded': expanded,
        'aria-controls': id + '-panel',
        disabled,
        'aria-disabled': disabled || (expanded && root.value.locked) || undefined,
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented && !disabled) root.value.toggle(value);
        },
      }), [
        content,
        content?.length === 1 && content[0]?.type === Text && h('span', { class: 'j-acc-caret', 'aria-hidden': true }, [
          cloneVNode(icon([h('path', { d: 'm6 9 6 6 6-6' })], 18), { class: 'j-reveal-arrow' }),
        ]),
      ]);
    };
  },
});

const AccordionPanel = /* @__PURE__ */ defineComponent({
  name: 'JAccordionPanel',
  inheritAttrs: false,
  slots: Object as AccordionSlots,
  setup(_, { attrs, slots }) {
    const item = parent(itemKey, 'JAccordion.Panel');
    const panel = ref<HTMLElement | null>(null);
    watch(() => item.value.expanded, expanded => {
      if (!expanded) disclosure.restorePanelFocus(panel.value);
    });
    return () => {
      const { id, expanded } = item.value;
      const { class: className, ...rest } = attrs;
      return h('div', {
        ...rest, ref: panel, class: 'j-reveal', role: 'region',
        id: id + '-panel', 'aria-labelledby': id + '-trigger',
        'aria-hidden': !expanded, inert: expanded ? undefined : '', 'data-open': expanded,
      }, [h('div', [h('div', { class: ['j-acc-body', className] }, slots.default?.({ expanded }))])]);
    };
  },
});

// Keep v-model narrow in strict templates, including the implicit single mode.
type AccordionInstance = InstanceType<typeof AccordionRoot>;
type Model<T> = { modelValue?: T; defaultValue?: T; 'onUpdate:modelValue'?: (value: T) => void };
type AccordionProps = Omit<AccordionInstance['$props'], 'type' | keyof Model<unknown>> & HTMLAttributes & (
  | ({ type?: 'single' } & Model<string>)
  | ({ type: 'multiple' } & Model<string[]>)
);
const Accordion = AccordionRoot as new (props: AccordionProps) =>
  Omit<AccordionInstance, '$props'> & { $props: AccordionProps };

export const JAccordion = /* @__PURE__ */ Object.assign(Accordion, {
  Root: Accordion,
  Item: AccordionItem as WithAttrs<typeof AccordionItem>,
  Header: AccordionHeader as WithAttrs<typeof AccordionHeader>,
  Trigger: AccordionTrigger as NativeControl<typeof AccordionTrigger, Omit<ButtonHTMLAttributes, 'type'>>,
  Panel: AccordionPanel as WithAttrs<typeof AccordionPanel>,
});

type TabsVariant = 'pill' | 'line';
const tabsKey: InjectionKey<ComputedRef<ReturnType<typeof disclosure.tabsState> & {
  id: string; keepMounted: boolean; variant: TabsVariant; animate: boolean;
}>> = Symbol('JTabs');
const indicatorKey: InjectionKey<ComputedRef<boolean>> = Symbol('JTabs.List');

const TabsRoot = /* @__PURE__ */ defineComponent({
  name: 'JTabs',
  props: {
    id: String,
    modelValue: String,
    defaultValue: String,
    keepMounted: Boolean,
    orientation: { type: String as PropType<disclosure.Orientation>, default: 'horizontal' },
    variant: { type: String as PropType<TabsVariant>, default: 'pill' },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { emit, slots }) {
    const id = useGroupId('tabs', () => props.id);
    const { active } = useJuiceMotion();
    const model = useModel(() => props.modelValue, props.defaultValue, next => {
      if (next !== undefined) emit('update:modelValue', next);
    });
    provide(tabsKey, computed(() => ({
      id: id.value, keepMounted: props.keepMounted, variant: props.variant, animate: active.value,
      ...disclosure.tabsState({
        value: model.value, controlled: props.modelValue !== undefined, orientation: props.orientation,
      }, next => { model.value = next; }),
    })));
    return () => h('div', {
      ...pressEvents, id: id.value, 'data-variant': props.variant,
      'data-motion': active.value || undefined, 'data-animate': active.value ? undefined : 'off',
    }, slots.default?.());
  },
});

const TabsList = /* @__PURE__ */ defineComponent({
  name: 'JTabsList',
  inheritAttrs: false,
  props: { variant: String as PropType<TabsVariant> },
  setup(props, { attrs, slots }) {
    const tabs = parent(tabsKey, 'JTabs.List');
    const list = ref<HTMLElement | null>(null);
    const rail = ref<HTMLElement | null>(null);
    const pill = ref<HTMLElement | null>(null);
    const buttons = new Map<string, HTMLButtonElement>();
    function sync() {
      if (!list.value?.querySelectorAll) return;
      const items = tabs.value.sync(list.value);
      buttons.clear();
      for (const item of items) buttons.set(item.dataset.value!, item as HTMLButtonElement);
    }
    onMounted(sync);
    onUpdated(sync);

    const variant = computed(() => props.variant ?? tabs.value.variant);
    const ready = useSegmentedIndicator(rail, pill, buttons, computed(() => tabs.value.value), computed(() => tabs.value.animate));
    provide(indicatorKey, computed(() => ready.value));

    return () => {
      const { orientation } = tabs.value;
      return h('div', mergeProps({
        style: orientation === 'vertical' ? { flexDirection: 'column' } : undefined,
      }, attrs, {
        ref: list, role: 'tablist', class: 'j-seg j-tabs-list',
        'aria-orientation': orientation, 'data-orientation': orientation, 'data-variant': variant.value,
        onKeydown(event: KeyboardEvent) {
          tabs.value.navigate(event.currentTarget as HTMLElement, event);
        },
      }), [
        h('span', {
          ref: rail, class: 'j-seg-indicator', 'aria-hidden': true,
          style: { visibility: ready.value ? undefined : 'hidden' },
        }, [h('span', { ref: pill, class: 'j-tab-frame' }, [h('span', { class: 'j-morph-pill' })])]),
        slots.default?.(),
      ]);
    };
  },
});

const TabsTrigger = /* @__PURE__ */ defineComponent({
  name: 'JTabsTrigger',
  inheritAttrs: false,
  props: { value: { type: String, required: true }, disabled: Boolean },
  slots: Object as TabSlots,
  setup(props, { attrs, slots, expose }) {
    const tabs = parent(tabsKey, 'JTabs.Trigger');
    const indicator = parent(indicatorKey, 'JTabs.Trigger');
    const button = ref<HTMLButtonElement | null>(null);
    expose({ focus: (options?: FocusOptions) => button.value?.focus(options) });
    return () => {
      const id = disclosure.itemId(tabs.value.id, props.value);
      const active = tabs.value.value === props.value;
      return h('button', mergeProps(attrs, {
        ref: button, type: 'button', class: 'j-seg-btn', role: 'tab', disabled: props.disabled,
        id: id + '-tab', 'aria-controls': id + '-panel', 'aria-selected': active,
        tabindex: active && !props.disabled ? 0 : -1,
        'data-value': props.value, 'data-active': active, 'data-motion': indicator.value || undefined,
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented && !props.disabled && !button.value?.matches('[aria-disabled="true"]')) {
            tabs.value.select(props.value);
          }
        },
      }), [h('span', { class: 'j-seg-label' }, slots.default?.({ active }))]);
    };
  },
});

const TabsPanel = /* @__PURE__ */ defineComponent({
  name: 'JTabsPanel',
  inheritAttrs: false,
  props: { value: { type: String, required: true }, keepMounted: { type: Boolean, default: undefined } },
  slots: Object as TabSlots,
  setup(props, { attrs, slots }) {
    const tabs = parent(tabsKey, 'JTabs.Panel');
    const panel = ref<HTMLElement | null>(null);
    watch(() => tabs.value.value === props.value, active => {
      const { id, value } = tabs.value;
      if (!active && value !== undefined) disclosure.restorePanelFocus(panel.value, disclosure.itemId(id, value) + '-tab');
    });
    return () => {
      const id = disclosure.itemId(tabs.value.id, props.value);
      const active = tabs.value.value === props.value;
      return h('div', mergeProps(attrs, {
        ref: panel, role: 'tabpanel', id: id + '-panel', 'aria-labelledby': id + '-tab', tabindex: 0,
        hidden: !active, style: active ? undefined : { display: 'none' },
      }), active || (props.keepMounted ?? tabs.value.keepMounted) ? slots.default?.({ active }) : undefined);
    };
  },
});

export const JTabs = /* @__PURE__ */ Object.assign(TabsRoot as WithAttrs<typeof TabsRoot>, {
  Root: TabsRoot as WithAttrs<typeof TabsRoot>,
  List: TabsList as WithAttrs<typeof TabsList>,
  Trigger: TabsTrigger as NativeControl<typeof TabsTrigger, Omit<ButtonHTMLAttributes, 'type'>>,
  Panel: TabsPanel as WithAttrs<typeof TabsPanel>,
});
