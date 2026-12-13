import {
  cloneVNode, defineComponent, h,
  type HTMLAttributes, type PropType, type SlotsType, type VNodeChild,
} from 'vue';
import { navigation } from './internal/core.ts';
import { icon, JButton, JIconButton } from './forms.ts';
import { pressEvents, useModel } from './runtime.ts';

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

    function step(label: string, target: number | undefined, path: string) {
      return h(JIconButton, {
        label, variant: 'ghost', disabled: target === undefined,
        onClick() { if (target !== undefined) page.value = target; },
      }, () => icon([h('path', { d: path })], 14));
    }

    return () => {
      const state = navigation.paginationState(page.value, props.pageCount, props.siblingCount, props.labels);
      return h('nav', { class: 'j-pagination', 'aria-label': state.navLabel }, [
        step(state.prevLabel, state.previous, 'm15 18-6-6 6-6'),
        ...state.items.map((item, index) => item === 'ellipsis'
          ? h('span', { key: 'ellipsis-' + index, class: 'j-pagination-ellipsis', 'aria-hidden': true }, state.ellipsisText)
          : h(JButton, {
              key: item, size: 'sm', class: 'j-pagination-btn', variant: state.current === item ? 'primary' : 'ghost',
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
