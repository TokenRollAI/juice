'use client';

import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { ArrowUp, ChevronsUpDown, X } from 'lucide-react';
import { useControllableState, useJuiceMotion } from './behaviors.tsx';
import { Checkbox } from './components.tsx';
import { Button, IconButton } from './button.tsx';
import { pressEvents } from './press.ts';

export type ResourceTableColumn<T> = {
  id: string;
  label: string;
  cell: (row: T) => ReactNode;
  /** Supply an ascending comparator to make this column sortable. */
  compare?: (a: T, b: T) => number;
  align?: 'start' | 'end';
  width?: CSSProperties['width'];
  /** Use false for self-describing values such as a date or status. */
  compactLabel?: string | false;
};

export type ResourceTableSort = {
  column: string;
  direction: 'ascending' | 'descending';
};

export type ResourceTableSelection<T> = {
  ids: readonly string[];
  /** A complete checkbox name, e.g. "Select Keyboard shortcuts". */
  label: (row: T) => string;
  onChange: (ids: string[]) => void;
  /** Only selected rows in the current view are passed to batch actions. */
  actions?: (rows: readonly T[]) => ReactNode;
};

export type ResourceTableLabels = {
  selectAll?: string;
  selected?: (count: number) => string;
  clearSelection?: string;
  sortBy?: (column: string) => string;
  loading?: string;
  retry?: string;
};

export type ResourceTableProps<T> = {
  label: string;
  rows: readonly T[];
  /** The first column provides the row header and the compact layout's title. */
  columns: readonly ResourceTableColumn<T>[];
  getRowId: (row: T) => string;
  /** Controlled, scoped to `rows`. Hidden IDs never enter actions or change events. */
  selection?: ResourceTableSelection<T>;
  sort?: ResourceTableSort | null;
  defaultSort?: ResourceTableSort | null;
  onSortChange?: (sort: ResourceTableSort) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: ReactNode;
  labels?: ResourceTableLabels;
  className?: string;
};

/** A native table for a caller-supplied view. Filtering and mutations stay with the owner. */
export function ResourceTable<T>({
  label,
  rows,
  columns,
  getRowId,
  selection,
  sort: controlledSort,
  defaultSort = null,
  onSortChange,
  loading = false,
  error,
  onRetry,
  empty = 'No items',
  labels = {},
  className,
}: ResourceTableProps<T>) {
  const jm = useJuiceMotion();
  const table = useRef<HTMLTableElement>(null);
  const selectAll = useRef<HTMLButtonElement>(null);
  const [sort, setSort] = useControllableState<ResourceTableSort | null>({
    value: controlledSort,
    defaultValue: defaultSort,
    onChange: (next) => {
      if (next) onSortChange?.(next);
    },
  });
  const compare = columns.find((column) => column.id === sort?.column)?.compare;
  const ordered = useMemo(() => {
    if (!compare) return rows;
    const sign = sort?.direction === 'descending' ? -1 : 1;
    return [...rows].sort((a, b) => sign * compare(a, b));
  }, [rows, compare, sort?.direction]);
  const checked = new Set(selection?.ids);
  const selected = selection ? ordered.filter((row) => checked.has(getRowId(row))) : [];
  const all = selected.length > 0 && selected.length === rows.length;
  const ready = !loading && !error && rows.length > 0;

  return (
    <div className={clsx('j-library-table', className)} data-animate={jm.active ? undefined : 'off'}>
      {/* Explicit native roles preserve table navigation when compact rows use flex layout. */}
      <table ref={table} tabIndex={-1} role="table" aria-label={label} aria-busy={loading || undefined}>
        <colgroup>
          {selection && <col className="j-library-check-column" />}
          {columns.map((column) => (
            <col key={column.id} style={{ width: column.width }} />
          ))}
        </colgroup>
        <thead role="rowgroup">
          <tr role="row">
            {selection && (
              <th role="columnheader" scope="col" className="j-library-pick">
                <Checkbox
                  ref={selectAll}
                  aria-label={labels.selectAll ?? 'Select all visible rows'}
                  disabled={!ready}
                  checked={ready && all}
                  indeterminate={ready && !all && selected.length > 0}
                  onChange={(next) => selection.onChange(next ? ordered.map(getRowId) : [])}
                />
              </th>
            )}
            {columns.map((column) => {
              const direction = column.compare && sort?.column === column.id ? sort.direction : undefined;
              const Icon = direction ? ArrowUp : ChevronsUpDown;
              return (
                <th
                  key={column.id}
                  role="columnheader"
                  scope="col"
                  aria-label={column.label}
                  aria-sort={direction}
                  className="j-library-heading"
                  data-align={column.align}
                  data-sortable={Boolean(column.compare)}
                >
                  {column.compare ? (
                    <button
                      {...pressEvents}
                      type="button"
                      className="j-library-sort j-press-row"
                      disabled={loading || Boolean(error)}
                      aria-label={labels.sortBy?.(column.label) ?? `Sort by ${column.label}`}
                      onClick={() =>
                        setSort({
                          column: column.id,
                          direction: direction === 'ascending' ? 'descending' : 'ascending',
                        })
                      }
                    >
                      <span>{column.label}</span>
                      <Icon size={14} aria-hidden="true" />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {!ready && (
            <tr role="row" className="j-library-placeholder">
              <td role="cell" colSpan={columns.length + Number(Boolean(selection))}>
                <div className="j-library-state">
                  {loading ? (
                    <span role="status">{labels.loading ?? 'Loading…'}</span>
                  ) : error ? (
                    <>
                      <span role="alert">{error}</span>
                      {onRetry && (
                        <Button
                          variant="secondary"
                          onClick={() => {
                            table.current?.focus({ preventScroll: true });
                            onRetry();
                          }}
                        >
                          {labels.retry ?? 'Retry'}
                        </Button>
                      )}
                    </>
                  ) : (
                    empty
                  )}
                </div>
              </td>
            </tr>
          )}
          {ready &&
            ordered.map((row) => {
              const id = getRowId(row);
              const active = checked.has(id);
              return (
                <tr key={id} role="row" data-selected={active || undefined}>
                  {selection && (
                    <td role="cell" className="j-library-pick">
                      <Checkbox
                        aria-label={selection.label(row)}
                        checked={active}
                        onChange={(next) =>
                          selection.onChange(
                            ordered.map(getRowId).filter((key) => (key === id ? next : checked.has(key))),
                          )
                        }
                      />
                    </td>
                  )}
                  {columns.map((column, index) =>
                    index === 0 ? (
                      <th
                        key={column.id}
                        role="rowheader"
                        scope="row"
                        className="j-library-title"
                        data-align={column.align}
                      >
                        {column.cell(row)}
                      </th>
                    ) : (
                      <td key={column.id} role="cell" className="j-library-value" data-align={column.align}>
                        {column.compactLabel !== false && (
                          <span aria-hidden="true" className="j-library-caption">
                            {column.compactLabel ?? column.label}
                          </span>
                        )}
                        {column.cell(row)}
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
        </tbody>
      </table>
      {ready && selection?.actions && selected.length > 0 && (
        <jm.adapter.div
          className="j-library-batch"
          initial={jm.active ? { y: 4 } : false}
          animate={{ y: 0 }}
          transition={jm.spring('bouncy', { bounded: true })}
        >
          <span role="status">{labels.selected?.(selected.length) ?? `${selected.length} selected`}</span>
          <IconButton
            variant="ghost"
            label={labels.clearSelection ?? 'Clear selection'}
            onClick={() => {
              selection.onChange([]);
              selectAll.current?.focus();
            }}
          >
            <X size={15} aria-hidden="true" />
          </IconButton>
          <div className="j-library-actions">{selection.actions(selected)}</div>
        </jm.adapter.div>
      )}
    </div>
  );
}
