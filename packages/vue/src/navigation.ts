import {
  cloneVNode, computed, defineComponent, h, onMounted, onUpdated, ref,
  type HTMLAttributes, type PropType, type SlotsType, type VNodeChild,
} from 'vue';
import { navigation } from './internal/core.ts';
import { icon, JButton, JIconButton } from './forms.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';
import { pressEvents, useJuiceMotion, useModel } from './runtime.ts';

type NavElement<C extends new () => { $props: object }> = C & (new () => InstanceType<C> & {
  $props: InstanceType<C>['$props'] & Omit<HTMLAttributes, keyof InstanceType<C>['$props']>;
});

export type BreadcrumbItem = navigation.BreadcrumbItem<VNodeChild>;
export type PaginationLabels = navigation.PaginationLabels;

const Breadcrumbs = /* @__PURE__ */ defineComponent({
  name: 'JBreadcrumbs',
  props: {
    items: Array as PropType<readonly BreadcrumbItem[]>,
    segments: Array as PropType<readonly string[]>,
    current: Number,
    separator: String,
    ariaLabel: { type: String, default: 'Breadcrumbs' },
    // Only create buttons when the caller actually supplies a navigation handler.
    onNavigate: Function as PropType<(index: number) => void>,
  },
  slots: Object as SlotsType<{
    item?: (props: { item: BreadcrumbItem; index: number; isCurrent: boolean }) => VNodeChild;
    separator?: (props: { index: number }) => VNodeChild;
  }>,
  setup(props, { slots }) {
    function separator(index: number) {
      if (slots.separator || props.separator !== undefined) {
        return h('span', { class: 'j-breadcrumbs-sep', 'aria-hidden': true }, [slots.separator?.({ index }) ?? props.separator]);
      }
      return cloneVNode(icon([h('path', { d: 'm9 18 6-6-6-6' })], 11), { class: 'j-breadcrumbs-sep' });
    }
    return () => h('nav', { ...pressEvents, class: 'j-breadcrumbs', 'aria-label': props.ariaLabel }, [
      h('ol', { class: 'j-breadcrumbs-list' }, navigation.breadcrumbTrail<VNodeChild>(props).map(
        ({ item, index, isCurrent, itemTitle, showSep }) => {
          const link = item.href || item.onClick;
          const marker = {
            title: itemTitle,
            'aria-current': isCurrent ? 'page' : undefined,
            'data-current': isCurrent ? 'true' : undefined,
          };
          return h('li', { key: index, class: 'j-breadcrumbs-item' }, [
            showSep && separator(index),
            slots.item?.({ item, index, isCurrent }) ?? h(item.href ? 'a' : link ? 'button' : 'span', link ? {
              ...marker,
              ...(item.href ? { href: item.href } : { type: 'button' }),
              class: 'j-btn j-breadcrumbs-link',
              'data-size': 'xs',
              'data-variant': isCurrent ? 'secondary' : 'ghost',
              onClick: item.onClick,
            } : { ...marker, class: 'j-breadcrumbs-text', style: { minWidth: 0, overflowWrap: 'anywhere' } }, [
              item.icon != null && h('span', { class: 'j-breadcrumbs-icon', 'aria-hidden': true }, [item.icon]),
              link ? h('span', { class: 'j-breadcrumbs-label' }, [item.label]) : item.label,
            ]),
          ]);
        },
      )),
    ]);
  },
});

export const JBreadcrumbs = Breadcrumbs as NavElement<typeof Breadcrumbs>;

const Pagination = /* @__PURE__ */ defineComponent({
  name: 'JPagination',
  props: {
    pageCount: { type: Number, required: true },
    modelValue: Number,
    defaultPage: { type: Number, default: 1 },
    siblingCount: Number,
    labels: Object as PropType<PaginationLabels>,
  },
  emits: { 'update:modelValue': (_page: number) => true },
  setup(props, { emit }) {
    const page = useModel(() => props.modelValue, props.defaultPage, value => emit('update:modelValue', value));

    const pages = computed(() => navigation.paginationState(page.value, props.pageCount, props.siblingCount, props.labels));
    const rail = ref<HTMLElement | null>(null);
    const pill = ref<HTMLElement | null>(null);
    const buttons = new Map<string, HTMLButtonElement>();
    const { active } = useJuiceMotion();
    function syncPages() {
      buttons.clear();
      rail.value?.parentElement?.querySelectorAll<HTMLButtonElement>('[data-page]').forEach(button => {
        buttons.set(button.dataset.page!, button);
      });
    }
    onMounted(syncPages);
    onUpdated(syncPages);
    const ready = useSegmentedIndicator(rail, pill, buttons, computed(() => String(pages.value.current)), active);

    function step(label: string, target: number | undefined, path: string) {
      return h(JIconButton, {
        label, variant: 'ghost', disabled: target === undefined,
        onClick() { if (target !== undefined) page.value = target; },
      }, () => icon([h('path', { d: path })], 14));
    }

    return () => {
      const state = pages.value;
      return h('nav', {
        class: 'j-pagination', 'aria-label': state.navLabel,
        'data-indicator': ready.value || undefined, 'data-animate': active.value ? undefined : 'off',
      }, [
        h('span', { class: 'j-seg-indicator', ref: rail, 'aria-hidden': true,
          style: { visibility: ready.value ? undefined : 'hidden' } }, [
          h('span', { class: 'j-page-indicator', ref: pill }),
        ]),
        step(state.prevLabel, state.previous, 'm15 18-6-6 6-6'),
        ...state.items.map((item, index) => item === 'ellipsis'
          ? h('span', { key: 'ellipsis-' + index, class: 'j-pagination-ellipsis', 'aria-hidden': true }, state.ellipsisText)
          : h(JButton, {
              key: item, size: 'sm', class: 'j-pagination-btn', variant: 'ghost',
              'aria-label': state.pageLabel(item),
              'aria-current': state.current === item ? 'page' : undefined,
              'data-page': item,
              onKeydown: navigation.movePageFocus,
              onClick() { page.value = item; },
            }, () => String(item))),
        step(state.nextLabel, state.next, 'm9 18 6-6-6-6'),
      ]);
    };
  },
});

export const JPagination = Pagination as NavElement<typeof Pagination>;
