'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Archive, Search, Undo2 } from 'lucide-react';
import { Button, ResourceTable, SegmentedControl, TextField, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { articleTable, createLibrary, describeLibrary, type LibrarySession } from './library-model.ts';

const table = articleTable((date, label) => <time dateTime={date}>{label}</time>);

export default function ContentLibrary({ session }: { session?: LibrarySession } = {}) {
  const [model] = useState(() => session ?? createLibrary());
  const state = useSyncExternalStore(model.subscribe, model.read, model.read);
  const view = useMemo(() => describeLibrary(state), [state]);
  const { actions } = model;
  const count = useRef<HTMLSpanElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLSpanElement>(null);
  useJuiceAgentNode('pattern-library', 'ContentLibrary', view.snapshot, actions);

  function resetFilters() {
    model.resetFilters();
    // Announce the restored view without opening a touch keyboard.
    requestAnimationFrame(() => count.current?.focus());
  }

  return (
    <section className="j-pattern-surface j-library-demo">
      <div className="j-library-overview">
        <h2>Articles</h2>
        <span ref={count} tabIndex={-1} role="status" aria-label="Articles" aria-atomic="true">
          {view.count}
        </span>
      </div>
      <div className="j-library-tools">
        <TextField
          type="search"
          aria-label="Search articles"
          placeholder="Search articles"
          wrapperClassName="j-library-search"
          prefix={<Search size={17} aria-hidden="true" />}
          value={state.query}
          onChange={actions.search}
          clearable
          clearLabel="Clear search"
        />
        <SegmentedControl
          role="group"
          aria-label="Article status"
          className="j-library-filters"
          spring="bouncy"
          options={table.options}
          value={state.filter}
          onChange={actions.filter}
        />
      </div>
      <ResourceTable
        label="Articles"
        rows={view.rows}
        columns={table.columns}
        getRowId={table.rowId}
        sort={state.sort}
        onSortChange={model.setSort}
        labels={{ selectAll: 'Select all visible articles' }}
        selection={{
          ids: state.selected,
          label: table.selectionLabel,
          onChange: actions.select,
          actions: () => (
            <Button
              leftIcon={<Archive size={16} aria-hidden="true" />}
              onClick={() => {
                actions.archive();
                requestAnimationFrame(() => undoButton.current?.focus());
              }}
            >
              Archive
            </Button>
          ),
        }}
        empty={
          <>
            <span>{view.empty}</span>
            {view.remaining > 0 && (
              <Button variant="secondary" onClick={resetFilters}>
                Reset filters
              </Button>
            )}
          </>
        }
      />
      {view.notice && (
        <div className="j-library-notice">
          <span role="status" aria-atomic="true" ref={result} tabIndex={-1}>
            {view.notice}
            {view.hidden > 0 && <span>{view.hidden} hidden by filters</span>}
          </span>
          {view.undoLabel ? (
            <Button
              ref={undoButton}
              variant="secondary"
              leftIcon={<Undo2 size={16} aria-hidden="true" />}
              onClick={() => {
                actions.undo();
                requestAnimationFrame(() => result.current?.focus());
              }}
            >
              {view.undoLabel}
            </Button>
          ) : view.hidden && view.rows.length ? (
            <Button variant="secondary" onClick={resetFilters}>
              Show all
            </Button>
          ) : null}
        </div>
      )}
    </section>
  );
}
