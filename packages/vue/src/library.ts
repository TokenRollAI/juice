import {
  computed,
  defineComponent,
  h,
  ref,
  shallowRef,
  watch,
  type PropType,
  type SlotsType,
  type VNodeChild,
} from 'vue';
import { JButton, JCheckbox } from './forms.ts';
import { pressEvents, useJuiceMotion } from './runtime.ts';

export type ResourceTableColumn<T> = {
  id: string;
  label: string;
  cell: (row: T) => VNodeChild;
  /** Supply an ascending comparator to enable sorting. */
  compare?: (a: T, b: T) => number;
  align?: 'start' | 'end';
  width?: string | number;
  /** Set to false for self-describing values in the compact view. */
  compactLabel?: string | false;
};

export type ResourceTableSort = { column: string; direction: 'ascending' | 'descending' };
export type ResourceTableLabels = {
  selectAll?: string;
  selected?: (count: number) => string;
  clearSelection?: string;
  sortBy?: (column: string) => string;
  loading?: string;
  retry?: string;
  empty?: string;
};

function icon(path: string, size = 14) {
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': true,
    },
    [h('path', { d: path })],
  );
}

function createTable<T>() {
  return defineComponent({
    name: 'JResourceTable',
    props: {
      label: { type: String, required: true },
      rows: { type: Array as PropType<readonly T[]>, required: true },
      columns: { type: Array as PropType<readonly ResourceTableColumn<T>[]>, required: true },
      getRowId: { type: Function as PropType<(row: T) => string>, required: true },
      selectedIds: Array as PropType<readonly string[]>,
      selectionLabel: Function as PropType<(row: T) => string>,
      sort: Object as PropType<ResourceTableSort | null>,
      defaultSort: Object as PropType<ResourceTableSort | null>,
      loading: Boolean,
      error: String as PropType<string | null>,
      onRetry: Function as PropType<() => void>,
      labels: Object as PropType<ResourceTableLabels>,
    },
    emits: {
      'update:sort': (_sort: ResourceTableSort) => true,
      'update:selectedIds': (_ids: string[]) => true,
    },
    slots: Object as SlotsType<{
      actions?: (selection: { rows: readonly T[] }) => VNodeChild;
      empty?: () => VNodeChild;
      /** Supply a native template for an individual column, e.g. #cell-updated. */
      [name: `cell-${string}`]: (cell: { row: T; column: ResourceTableColumn<T>; value: VNodeChild }) => VNodeChild;
    }>,
    setup(props, { emit, slots }) {
      const { active } = useJuiceMotion();
      const table = ref<HTMLTableElement | null>(null);
      const selectAll = ref<{ focus(): void } | null>(null);
      const batch = ref<HTMLElement | null>(null);
      const localSort = shallowRef(props.defaultSort);
      // An explicit null means the caller wants the original order.
      const sort = computed(() => (props.sort === undefined ? localSort.value : props.sort));
      const ordered = computed(() => {
        const compare = props.columns.find((column) => column.id === sort.value?.column)?.compare;
        const sign = sort.value?.direction === 'descending' ? -1 : 1;
        const rows = compare ? [...props.rows].sort((a, b) => sign * compare(a, b)) : props.rows;
        return rows.map((row) => ({ id: props.getRowId(row), row }));
      });

      watch(
        [batch, active],
        ([bar, animate], [previous], onCleanup) => {
          if (!bar || bar === previous || !animate) return;
          // Keep the actions readable from the first frame.
          const enter = bar.animate?.(
            { transform: ['translateY(4px)', 'translateY(0)'] },
            { duration: 200, easing: 'cubic-bezier(.22,.72,.24,1)' },
          );
          onCleanup(() => enter?.cancel());
        },
        { flush: 'post' },
      );

      function heading(column: ResourceTableColumn<T>) {
        const direction = column.compare && column.id === sort.value?.column ? sort.value.direction : undefined;
        function toggle() {
          const next: ResourceTableSort = {
            column: column.id,
            direction: direction === 'ascending' ? 'descending' : 'ascending',
          };
          if (props.sort === undefined) localSort.value = next;
          emit('update:sort', next);
        }
        return h(
          'th',
          {
            key: column.id,
            role: 'columnheader',
            scope: 'col',
            class: 'j-library-heading',
            'aria-label': column.label,
            'aria-sort': direction,
            'data-align': column.align,
            'data-sortable': Boolean(column.compare),
          },
          column.compare
            ? [
                h(
                  'button',
                  {
                    type: 'button',
                    ...pressEvents,
                    class: 'j-library-sort j-press-row',
                    disabled: props.loading || Boolean(props.error),
                    'aria-label': props.labels?.sortBy?.(column.label) ?? `Sort by ${column.label}`,
                    onClick: toggle,
                  },
                  [h('span', column.label), icon(direction ? 'M12 19V5m-7 7 7-7 7 7' : 'm8 9 4-4 4 4m-8 6 4 4 4-4')],
                ),
              ]
            : column.label,
        );
      }

      function placeholder() {
        if (props.loading) return h('span', { role: 'status' }, props.labels?.loading ?? 'Loading…');
        if (!props.error) return slots.empty?.() ?? props.labels?.empty ?? 'No items';
        return [
          h('span', { role: 'alert' }, props.error),
          props.onRetry &&
            h(
              JButton,
              {
                variant: 'secondary',
                onClick() {
                  table.value?.focus({ preventScroll: true });
                  props.onRetry?.();
                },
              },
              () => props.labels?.retry ?? 'Retry',
            ),
        ];
      }

      return () => {
        const { columns, labels, loading, error, selectedIds } = props;
        const selectable = selectedIds !== undefined;
        const ready = !loading && !error && props.rows.length > 0;
        const visible = ready ? ordered.value : [];
        const checked = new Set(selectedIds);
        const selected = visible.filter((entry) => checked.has(entry.id));
        const all = ready && selected.length === visible.length;
        // Rebuild from the current view so hidden IDs never reach events or batch actions.
        function select(next: boolean, rowId?: string) {
          emit(
            'update:selectedIds',
            visible
              .filter(({ id }) => (rowId === undefined || id === rowId ? next : checked.has(id)))
              .map((entry) => entry.id),
          );
        }

        return h('div', { class: 'j-library-table', 'data-animate': active.value ? undefined : 'off' }, [
          // Keep explicit roles when the compact layout switches rows to flex.
          h(
            'table',
            {
              ref: table,
              tabindex: -1,
              role: 'table',
              'aria-label': props.label,
              'aria-busy': loading || undefined,
            },
            [
              h('colgroup', [
                selectable && h('col', { class: 'j-library-check-column' }),
                ...columns.map(({ id, width }) =>
                  h('col', {
                    key: id,
                    style: { width: typeof width === 'number' ? `${width}px` : width },
                  }),
                ),
              ]),
              h('thead', { role: 'rowgroup' }, [
                h('tr', { role: 'row' }, [
                  selectable &&
                    h('th', { class: 'j-library-pick', role: 'columnheader', scope: 'col' }, [
                      h(JCheckbox, {
                        ref: selectAll,
                        'aria-label': labels?.selectAll ?? 'Select all visible rows',
                        disabled: !ready,
                        modelValue: all,
                        indeterminate: !all && selected.length > 0,
                        'onUpdate:modelValue': (next: boolean) => select(next),
                      }),
                    ]),
                  ...columns.map(heading),
                ]),
              ]),
              h(
                'tbody',
                { role: 'rowgroup' },
                ready
                  ? visible.map(({ id, row }) =>
                      h(
                        'tr',
                        {
                          key: id,
                          role: 'row',
                          'data-selected': checked.has(id) || undefined,
                        },
                        [
                          selectable &&
                            h('td', { class: 'j-library-pick', role: 'cell' }, [
                              h(JCheckbox, {
                                'aria-label': props.selectionLabel?.(row) ?? `Select ${id}`,
                                modelValue: checked.has(id),
                                'onUpdate:modelValue': (next: boolean) => select(next, id),
                              }),
                            ]),
                          ...columns.map((column, index) => {
                            const attrs = { key: column.id, 'data-align': column.align };
                            const value = column.cell(row);
                            const content = slots[`cell-${column.id}`]?.({ row, column, value }) ?? value;
                            if (index === 0)
                              return h(
                                'th',
                                {
                                  ...attrs,
                                  class: 'j-library-title',
                                  role: 'rowheader',
                                  scope: 'row',
                                },
                                [content],
                              );
                            return h('td', { ...attrs, class: 'j-library-value', role: 'cell' }, [
                              column.compactLabel !== false &&
                                h(
                                  'span',
                                  {
                                    class: 'j-library-caption',
                                    'aria-hidden': true,
                                  },
                                  column.compactLabel ?? column.label,
                                ),
                              content,
                            ]);
                          }),
                        ],
                      ),
                    )
                  : [
                      h('tr', { role: 'row', class: 'j-library-placeholder' }, [
                        h('td', { role: 'cell', colspan: columns.length + Number(selectable) }, [
                          h('div', { class: 'j-library-state' }, [placeholder()]),
                        ]),
                      ]),
                    ],
              ),
            ],
          ),
          slots.actions &&
            selected.length > 0 &&
            h('div', { ref: batch, class: 'j-library-batch' }, [
              h('span', { role: 'status' }, labels?.selected?.(selected.length) ?? `${selected.length} selected`),
              h(
                JButton,
                {
                  variant: 'ghost',
                  size: 'icon',
                  class: 'j-icon-btn',
                  'aria-label': labels?.clearSelection ?? 'Clear selection',
                  onClick() {
                    select(false);
                    selectAll.value?.focus();
                  },
                },
                () => icon('M6 6l12 12M6 18 18 6', 15),
              ),
              h('div', { class: 'j-library-actions' }, [slots.actions({ rows: selected.map((entry) => entry.row) })]),
            ]),
        ]);
      };
    },
  });
}

// Preserve the same row type for columns, ID and label callbacks, and the actions slot.
type TableInstance<T> = InstanceType<ReturnType<typeof createTable<T>>>;
export type ResourceTableProps<T> = TableInstance<T>['$props'];
export const JResourceTable = createTable() as new <T>(props: ResourceTableProps<T>) => TableInstance<T>;
