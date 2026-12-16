'use client';

import {
  useId, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent,
} from 'react';
import { clsx } from 'clsx';
import { ArrowDownRight, ArrowUpRight, ChartColumn, Scan, Table2, X } from 'lucide-react';
import { useControllableState, useIsomorphicLayoutEffect, useJuiceAgentNode, useJuiceMotion, useJuiceMotionEnabled } from './behaviors.tsx';
import { Button, IconButton } from './button.tsx';
import { RollingNumber } from './components.tsx';
import { pressEvents } from './press.ts';
import { isReading, formatReading, difference, inBounds, validRange, orderedRange, sameRange, rangeText, chartScale, hasPart, tickLayout, type TrendPoint, type TrendRange, type TrendView, type ChartGesture } from './trends.ts';

export type { TrendPoint, TrendRange, TrendView } from './trends.ts';

export type MetricCardProps = {
  /** Opt into the agent bridge by providing a unique id. */
  id?: string;
  className?: string;
  label: string;
  value: number | null;
  previous?: number | null;
  comparisonLabel?: string;
  /** Oldest first. Null leaves a gap. */
  trend?: readonly (number | null)[];
  formatValue?: (value: number) => string;
  /** Which direction means an improvement? */
  better?: 'up' | 'down' | 'neutral';
  selectable?: boolean;
  selected?: boolean;
  defaultSelected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  disabled?: boolean;
};

/** A readout by default. Set selectable for an independent toggle or control it as part of a group. */
export function MetricCard({
  id, className, label, value, previous, comparisonLabel = 'previous period',
  trend, formatValue = formatReading, better = 'up', selectable, selected: controlled,
  defaultSelected, onSelectedChange, disabled = false,
}: MetricCardProps) {
  const motionEnabled = useJuiceMotionEnabled();
  const [selected, setSelected] = useControllableState({
    value: controlled, defaultValue: defaultSelected ?? false, onChange: onSelectedChange,
  });
  const interactive = selectable ?? (onSelectedChange !== undefined || controlled !== undefined || defaultSelected !== undefined);
  const amount = isReading(value) ? formatValue(value) : '—';
  const baseline = isReading(previous) ? formatValue(previous) : null;
  const delta = isReading(value) && isReading(previous) ? value - previous : null;
  const direction = delta === null || !delta ? 'flat' : delta > 0 ? 'up' : 'down';
  const change = isReading(value) && isReading(previous) ? difference(value, previous) : null;
  const tone = better === 'neutral' || direction === 'flat' ? 'neutral' : direction === better ? 'good' : 'bad';
  const comparison = baseline === null || delta === null ? '' : (change === null
    ? (delta > 0 ? '+' : '−') + formatValue(Math.abs(delta)) : (delta > 0 ? '+' : delta < 0 ? '−' : '') + change);
  const high = trend?.reduce<number>((max, n) => isReading(n) ? Math.max(max, n) : max, 0) ?? 0;
  const low = trend?.reduce<number>((min, n) => isReading(n) ? Math.min(min, n) : min, 0) ?? 0;
  const span = high - low || 1;
  const visibleChange = direction === 'flat' || change === null ? comparison : change;
  const movement = direction === 'flat' ? 'unchanged' : direction;
  const description = comparison ? `${label} ${amount} ${visibleChange} vs ${baseline}, ${movement} from ${comparisonLabel}` : `${label} ${amount}`;
  function select(next: unknown) {
    if (disabled || !interactive || typeof next !== 'boolean') return false;
    if (next !== selected) setSelected(next);
  }
  useJuiceAgentNode(id, 'MetricCard', {
    value: isReading(value) ? value : null, previous: isReading(previous) ? previous : null, selected,
  }, interactive ? { setSelected: select } : {});

  const props = {
    id, className: clsx('j-workspace-metric', className),
    'data-selected': selected || undefined, 'data-animate': motionEnabled ? undefined : 'off',
    'aria-label': description,
  };
  const content = (
    <span className="j-workspace-metric-body" aria-hidden="true">
      <span className="j-workspace-metric-label">{label}</span>{' '}
      <span className="j-workspace-metric-line">
        <strong className="j-workspace-value">
          {isReading(value) ? <RollingNumber motion="step" value={value} format={formatValue} /> : amount}
        </strong>
        {trend && trend.length > 0 && (
          <span className="j-workspace-spark" style={{ '--j-points': trend.length } as CSSProperties}>
            {trend.map((n, i) => (
              <span key={i}>
                {isReading(n) && <i style={{
                  bottom: `${(Math.min(0, n) - low) / span * 100}%`,
                  height: `${Math.abs(n) / span * 100}%`,
                }} />}
              </span>
            ))}
          </span>
        )}
      </span>{' '}
      {comparison && (
        <span className="j-workspace-compare-line">
          <span className="j-workspace-change" data-tone={tone}>
            {direction === 'up' && <ArrowUpRight size={14} />}
            {direction === 'down' && <ArrowDownRight size={14} />}
            {visibleChange}
          </span>{' '}
          <span className="j-workspace-baseline">vs {baseline}</span>
        </span>
      )}
    </span>
  );
  return interactive ? (
    <button {...props} {...pressEvents} type="button" disabled={disabled} aria-pressed={selected}
      onClick={() => select(!selected)}>{content}</button>
  ) : <div {...props} role="group">{content}</div>;
}

export type TrendChartProps = {
  id?: string;
  className?: string;
  label: string;
  /** Equally spaced samples, oldest first. Missing values keep their place. */
  data: readonly TrendPoint[];
  compare?: boolean;
  comparisonLabel?: string;
  highlightLabel?: string;
  formatValue?: (value: number) => string;
  selection?: TrendRange | null;
  defaultSelection?: TrendRange | null;
  onSelectionChange?: (selection: TrendRange | null) => void;
  view?: TrendView;
  defaultView?: TrendView;
  onViewChange?: (view: TrendView) => void;
  emptyLabel?: string;
};

/** Hover and arrow keys preview a reading. A tap, drag, Enter or range gesture commits a focus. */
export function TrendChart({
  id, className, label, data, compare = false, comparisonLabel = 'Previous', highlightLabel = 'Contribution',
  formatValue = formatReading, selection: controlled, defaultSelection = null, onSelectionChange,
  view: controlledView, defaultView = 'chart', onViewChange, emptyLabel = 'No readings in this period.',
}: TrendChartProps) {
  const jm = useJuiceMotion();
  const hintId = useId();
  const plot = useRef<HTMLDivElement>(null);
  const gesture = useRef<ChartGesture | null>(null);
  const [stored, setSelection] = useControllableState<TrendRange | null>({
    value: controlled, defaultValue: defaultSelection, onChange: onSelectionChange,
  });
  const [view, setView] = useControllableState<TrendView>({
    value: controlledView, defaultValue: defaultView, onChange: onViewChange,
  });
  const count = data.length;
  const selection = useMemo(() => validRange(stored, count) ? orderedRange(...stored) : null, [stored, count]);
  const comparing = compare && data.some(p => isReading(p.previous));
  const split = data.some(hasPart);
  const scale = useMemo(() => chartScale(data, comparing), [data, comparing]);
  const [preview, setPreview] = useState<number | null>(null);
  const [draft, setDraft] = useState<TrendRange | null>(null);
  // One click for each endpoint is an alternative to dragging, including in table view.
  const [picking, setPicking] = useState(false);
  const [start, setStart] = useState<number | null>(null);
  const cursor = inBounds(preview, count) ? preview : null;
  const focused = validRange(draft, count) ? draft : inBounds(start, count) ? orderedRange(start, cursor ?? start) : selection;
  const readingRange = validRange(draft, count) && draft[0] !== draft[1] ? rangeText(data, draft) : null;
  const active = cursor ?? selection?.[1] ?? Math.max(0, scale.peak);
  const point = data[active];
  const format = (value: unknown) => isReading(value) ? formatValue(value) : '—';
  const read = (p: TrendPoint) => p.label + ', ' + format(p.value)
    + (comparing ? ', ' + comparisonLabel + ' ' + format(p.previous) : '')
    + (hasPart(p) ? ', ' + highlightLabel + ' ' + format(p.highlight) : '');
  const selectedAt = (i: number) => !!focused && i >= focused[0] && i <= focused[1];

  function release() {
    const drag = gesture.current;
    gesture.current = null;
    if (drag && plot.current?.hasPointerCapture(drag.id)) plot.current.releasePointerCapture(drag.id);
    setDraft(null);
  }
  function resetPreview() {
    release();
    setPreview(null);
    setStart(null);
    setPicking(false);
  }
  useIsomorphicLayoutEffect(() => {
    resetPreview();
    // A range outside a shorter, replacement dataset must not reappear on expansion.
    if (controlled === undefined && stored !== null && !validRange(stored, count)) setSelection(null);
  }, [count, view, label]);
  useIsomorphicLayoutEffect(() => {
    const win = plot.current?.ownerDocument.defaultView;
    if (!win) return;
    const stop = () => { release(); setPreview(null); };
    win.addEventListener('blur', stop);
    return () => win.removeEventListener('blur', stop);
  }, [count, view, scale.peak]);

  function commit(next: TrendRange | null) {
    resetPreview();
    if (!sameRange(next, selection)) setSelection(next);
  }
  function selectRange(payload: unknown) {
    if (!validRange(payload, count) || scale.peak < 0) return false;
    commit(orderedRange(...payload));
  }
  function changeView(next: unknown) {
    if (next !== 'chart' && next !== 'table') return false;
    if (next !== view) { resetPreview(); setView(next); }
  }
  function choose(index: number, shift = false) {
    if (start !== null) commit(orderedRange(start, index));
    else if (picking) { setStart(index); setPreview(index); }
    else if (shift && selection) commit(orderedRange(selection[0], index));
    else commit(selection?.[0] === index && selection[1] === index ? null : [index, index]);
  }
  function clear() {
    commit(null);
  }
  function escape() {
    if (gesture.current || picking) resetPreview();
    else clear();
  }

  useJuiceAgentNode(id, 'TrendChart', { count, selection, view, compare: comparing }, {
    selectRange, clearSelection: clear, setView: changeView,
  });

  function indexAt(e: PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect();
    const x = bounds.width ? (e.clientX - bounds.left) / bounds.width : 0;
    return Math.max(0, Math.min(count - 1, Math.floor(x * count)));
  }
  function begin(e: PointerEvent<HTMLDivElement>) {
    if (gesture.current || e.button !== 0 || !e.isPrimary) return;
    const index = indexAt(e);
    const anchor = start ?? (e.shiftKey && selection ? selection[0] : index);
    gesture.current = { id: e.pointerId, index, anchor, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setPreview(index);
    setDraft(orderedRange(anchor, index));
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    const drag = gesture.current;
    if (!drag) {
      if (e.pointerType !== 'touch' && !e.buttons) setPreview(indexAt(e));
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
    if (!drag.moved && e.pointerType === 'touch' && dy > dx && dy > 6) {
      release();
      setPreview(null);
      return;
    }
    if (!drag.moved && dx < (e.pointerType === 'touch' ? 6 : 2)) return;
    drag.moved = true;
    const index = indexAt(e);
    setPreview(index);
    setDraft(orderedRange(drag.anchor, index));
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || e.pointerId !== drag.id) return;
    const index = drag.moved ? indexAt(e) : drag.index;
    release();
    if (drag.moved && index !== drag.index) commit(orderedRange(drag.anchor, index));
    else choose(index, e.shiftKey);
  }
  function cancel(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== gesture.current?.id) return;
    release();
    setPreview(null);
  }
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
    const step = Math.max(1, Math.round(count / 10));
    const targets: Record<string, number> = {
      ArrowLeft: active - 1, ArrowDown: active - 1, ArrowRight: active + 1, ArrowUp: active + 1,
      Home: 0, End: count - 1, PageUp: active + step, PageDown: active - step,
    };
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) choose(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      escape();
    } else if (Object.hasOwn(targets, e.key)) {
      e.preventDefault();
      const next = Math.min(count - 1, Math.max(0, targets[e.key]!));
      if (e.shiftKey) {
        const anchor = selection && active === selection[1] ? selection[0]
          : selection && active === selection[0] ? selection[1] : active;
        commit(orderedRange(start ?? anchor, next));
      }
      setPreview(next);
    }
  }
  const hasSamples = scale.peak >= 0;
  const percent = (active + 0.5) / Math.max(1, count) * 100;
  const delta = point && isReading(point.value) && isReading(point.previous) ? difference(point.value, point.previous) : null;
  const tipSide = percent > 50 ? 'left' : 'right';
  const rangeMode = picking ? (start === null ? 'Choose start' : 'Choose end') : 'Select range';
  const bar = (value: number, previous: boolean, part?: number) => {
    const edge = scale.position(value);
    return <jm.adapter.span className={previous ? 'j-workspace-before' : 'j-workspace-bar'}
      data-zero={value === 0 || undefined} data-ceiling={value === 0 && scale.zero === 100 || undefined}
      initial={false}
      animate={{ height: `${Math.abs(edge - scale.zero)}%`, bottom: `${Math.min(edge, scale.zero)}%` }}
      transition={jm.spring('bouncy', { bounded: true })}>
      {!previous && <span className="j-workspace-part" style={{ height: (value > 0 && part ? part / value * 100 : 0) + '%' }} />}
    </jm.adapter.span>;
  };

  return (
    <section id={id} className={clsx('j-workspace-trend', className)} aria-label={label}
      data-animate={jm.active ? undefined : 'off'} data-comparing={comparing || undefined}
      data-dense={count > 14 || undefined} data-split={split || undefined}
      onKeyDown={e => {
        if (e.key === 'Escape' && picking) { e.stopPropagation(); resetPreview(); }
      }}>
      <div className="j-workspace-tools">
        <div className="j-workspace-legend">
          <span><i />{label}</span>
          {comparing && <span><i />{comparisonLabel}</span>}
          {split && <span className="j-workspace-key"><i />{highlightLabel}</span>}
        </div>
        {count > 0 && <div className="j-workspace-actions">
          {hasSamples && count > 1 && (
            <Button variant="ghost" size="sm" className="j-workspace-pick" pressed={picking}
              aria-label={rangeMode} title={picking ? 'Cancel range selection' : 'Select a start and end without dragging'}
              onClick={() => { resetPreview(); setPicking(!picking); }}>
              <Scan size={16} aria-hidden="true" />
              <span>{rangeMode}</span>
            </Button>
          )}
          <IconButton variant="ghost" size="md" label={view === 'chart' ? 'Show data table' : 'Show chart'}
            title={view === 'chart' ? 'Show data table' : 'Show chart'}
            onClick={() => changeView(view === 'chart' ? 'table' : 'chart')}>
            {view === 'chart' ? <Table2 size={16} /> : <ChartColumn size={16} />}
          </IconButton>
        </div>}
      </div>
      {view === 'table' && count > 0 ? (
        <div className="j-workspace-table-scroll" tabIndex={0} role="region" aria-label={label + ' data'}
          onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); escape(); } }}>
          <table aria-label={label}>
            <thead><tr><th scope="col">Date</th><th scope="col">{label}</th>
              {comparing && <th scope="col">{comparisonLabel}</th>}
              {split && <th scope="col">{highlightLabel}</th>}</tr></thead>
            <tbody>{data.map((entry, i) => (
              <tr key={i} data-selected={selectedAt(i) || undefined}>
                <th scope="row">
                  <button type="button" className="j-workspace-date j-press-row" {...pressEvents}
                    disabled={!hasSamples} aria-pressed={selectedAt(i)}
                    onClick={e => choose(i, e.shiftKey)}>{entry.label}</button>
                </th>
                <td data-label={label}>{format(entry.value)}</td>
                {comparing && <td data-label={comparisonLabel}>{format(entry.previous)}</td>}
                {split && <td data-label={highlightLabel}>{hasPart(entry) ? format(entry.highlight) : '—'}</td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : !hasSamples || !point ? (
        <p className="j-workspace-empty">{emptyLabel}</p>
      ) : (
        <div className="j-workspace-chart">
          <span id={hintId} className="j-sr-only">
            Use the arrow keys, Home or End to explore. Enter focuses a date. Shift and arrows extend the selection.
            Escape clears it. You can also drag across dates or choose Select range.
          </span>
          <div className="j-workspace-axis" aria-hidden="true">
            {scale.ticks.map((v, i) => <span key={i} style={{ bottom: `${scale.position(v)}%` }}>{format(v)}</span>)}
          </div>
          <div ref={plot} role="slider" aria-orientation="horizontal" tabIndex={0}
            className="j-workspace-plot" aria-label={label + ' by date'} aria-describedby={hintId}
            aria-valuemin={0} aria-valuemax={count - 1} aria-valuenow={active} aria-valuetext={read(point)}
            data-exploring={cursor !== null || undefined} data-dragging={draft !== null || undefined}
            onPointerDown={begin} onPointerMove={move} onPointerUp={finish}
            onPointerCancel={cancel} onLostPointerCapture={cancel}
            onPointerLeave={() => { if (!gesture.current) setPreview(null); }}
            onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setPreview(active); }}
            onBlur={() => { release(); setPreview(null); }}
            onKeyDown={navigate}>
            {scale.ticks.map((v, i) => (
              <span key={i} className="j-workspace-grid" data-baseline={v === 0 || undefined}
                style={{ bottom: `${scale.position(v)}%` }} />
            ))}
            {cursor !== null && <span className="j-workspace-guide" style={{ left: `${percent}%` }} />}
            {focused && <span className="j-workspace-band" style={{
              left: `${focused[0] / count * 100}%`, width: `${(focused[1] - focused[0] + 1) / count * 100}%`,
            }} />}
            {data.map((entry, index) => (
              <span key={index} className="j-workspace-bin"
                data-active={cursor === index || undefined} data-selected={selectedAt(index) || undefined}
                data-peak={!focused && cursor === null && index === scale.peak || undefined}>
                {comparing && isReading(entry.previous) && bar(entry.previous, true)}
                {isReading(entry.value) && bar(entry.value, false, hasPart(entry) ? entry.highlight : undefined)}
              </span>
            ))}
            {cursor !== null && (
              <span aria-hidden="true" className="j-workspace-tip" data-side={tipSide}
                data-wide={point.label.length > 20 || label.length > 15 || comparisonLabel.length > 16 || undefined}
                style={{ '--j-workspace-x': `${percent}%` } as CSSProperties}>
                <span className="j-workspace-tip-title">{point.label}</span>
                <span><i />{label}<b>{format(point.value)}</b></span>
                {comparing && <span><i />{comparisonLabel}<b>{format(point.previous)}</b></span>}
                {split && <span className="j-workspace-key"><i />{highlightLabel}<b>{hasPart(point) ? format(point.highlight) : '—'}</b></span>}
                {comparing && delta !== null && <span className="j-workspace-delta">Change
                  <b>{point.value! > point.previous! ? '+' : point.value! < point.previous! ? '−' : ''}{delta}</b></span>}
              </span>
            )}
          </div>
          {[7, count > 7 ? 3 : 4].map((limit, index) => (
            <div key={limit} className="j-workspace-ticks" aria-hidden="true" data-compact={index === 1}>
              {tickLayout(count, limit).map(({ index: i, style }) => (
                <span key={i} style={style} data-selected={selectedAt(i) || cursor === i || undefined}>
                  {data[i]!.tick ?? data[i]!.label}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
      {hasSamples && <div className="j-workspace-focus">
        <span aria-live={draft ? 'off' : 'polite'} aria-atomic="true">
          {readingRange ?? (picking ? rangeMode : selection ? rangeText(data, selection) : count === 1 ? '1 date' : 'All ' + count + ' dates')}
        </span>
        {selection || picking ? (
          <Button variant="ghost" size="sm" onClick={() => {
            if (picking) resetPreview(); else clear();
            plot.current?.focus({ preventScroll: true });
          }}>
            <X size={14} aria-hidden="true" />{picking ? 'Cancel' : 'Clear focus'}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => choose(scale.peak)}>
            Peak · {data[scale.peak]!.tick ?? data[scale.peak]!.label} · {format(data[scale.peak]!.value)}
          </Button>
        )}
      </div>}
    </section>
  );
}
