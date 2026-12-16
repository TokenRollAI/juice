'use client';

import { useRef, useState, type KeyboardEvent as ReactKeyEvent, type ReactNode } from 'react';
import { Archive, ArrowLeft, ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { clsx } from 'clsx';
import { RollingNumber } from './components.tsx';
import { Button } from './button.tsx';
import { useControllableState, useIsomorphicLayoutEffect, useJuice, useJuiceAgentNode, resolveJuiceSpring, useJuiceMotionEnabled } from './behaviors.tsx';
import { demoRows, attachSwipe, nextSide, updateRows, publicRows, type SwipeSide, type SwipeCommand, type SwipeTone, type Outcome, type SwipeItem, type SwipeOpen, type SwipeLabels, type SwipeConfig, type SwipeResult } from './swipe.ts';

export type { SwipeSide, SwipeStatus, SwipeCommand, SwipeTone, SwipeItem, SwipeOpen, SwipeLabels, SwipeResult } from './swipe.ts';

export type SwipeAction = {
  label: string;
  icon?: ReactNode;
  tone?: SwipeTone;
  disabled?: boolean;
  /** Return false or reject to keep the action available for retry. */
  onSelect: (signal: AbortSignal) => Outcome;
};

export type SwipeRowProps = {
  label: string;
  /** A button occupying the row can opt into dragging with data-swipe-handle.
   * Taps still click the button. A completed horizontal drag only reveals the action. */
  children: ReactNode;
  className?: string;
  startAction?: SwipeAction;
  endAction?: SwipeAction;
  open?: SwipeSide | null;
  defaultOpen?: SwipeSide | null;
  onOpenChange?: (side: SwipeSide | null) => void;
  disabled?: boolean;
  result?: SwipeResult | null;
  labels?: SwipeLabels;
};

export function SwipeRow({
  label, children, className, startAction, endAction, open: controlled, defaultOpen = null,
  onOpenChange, disabled = false, result, labels = {},
}: SwipeRowProps) {
  const motionEnabled = useJuiceMotionEnabled();
  const { playSound } = useJuice();
  const [stored, setOpen] = useControllableState<SwipeSide | null>({
    value: controlled, defaultValue: defaultOpen, onChange: onOpenChange,
  });
  const root = useRef<HTMLDivElement>(null);
  const run = useRef<AbortController | null>(null);
  const [working, setWorking] = useState<SwipeSide | 'undo' | null>(null);
  const [failed, setFailed] = useState(false);
  const restore = useRef<SwipeSide | 'undo' | null>(null);
  const origin = useRef<SwipeSide>(startAction ? 'start' : 'end');
  const wideLabels = Math.max(startAction?.label.length ?? 0, endAction?.label.length ?? 0, labels.undo?.length ?? 0) > 8;
  const enabled = !disabled && !result;
  const start = enabled && !!startAction && !startAction.disabled;
  const end = enabled && !!endAction && !endAction.disabled;
  const open = (stored === 'start' ? start : end) ? stored : null;
  const spring = resolveJuiceSpring(motionEnabled ? 'bouncy' : 'instant', { bounded: true });
  function reveal(side: SwipeSide | null) {
    if (working || open === side || side === 'start' && !start || side === 'end' && !end) return;
    setFailed(false);
    if (side) playSound('swipe');
    setOpen(side);
  }
  const config: SwipeConfig = {
    open, start: start && !working, end: end && !working, reveal, animate: motionEnabled,
    rate: 'stiffness' in spring ? Math.sqrt(spring.stiffness / spring.mass) : 0,
  };
  const latest = useRef(config);
  const controller = useRef<ReturnType<typeof attachSwipe> | null>(null);
  useIsomorphicLayoutEffect(() => {
    const row = root.current!;
    const instance = attachSwipe(row, () => latest.current);
    controller.current = instance;
    return () => {
      run.current?.abort();
      instance.dispose();
      controller.current = null;
    };
  }, []);
  useIsomorphicLayoutEffect(() => {
    latest.current = config;
    controller.current?.sync();
    if (restore.current && root.current) {
      const side = restore.current;
      restore.current = null;
      const row = root.current;
      const focus = row.querySelector<HTMLButtonElement>(`[data-swipe-side="${side}"]:not(:disabled)`)
        ?? row.querySelector<HTMLButtonElement>('button:not(:disabled)');
      (focus ?? row).focus({ preventScroll: true });
    }
  });
  useIsomorphicLayoutEffect(() => {
    if (!open || working) return;
    const row = root.current!;
    const doc = row.ownerDocument;
    function outside(event: Event) {
      if (!event.composedPath().includes(row)) latest.current.reveal(null);
    }
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);
    return () => {
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside, true);
    };
  }, [open, working]);

  async function activate(side: SwipeSide | 'undo', operation: SwipeAction['onSelect']) {
    if (run.current || disabled) return;
    const abort = new AbortController();
    run.current = abort;
    const row = root.current!;
    const hadFocus = row.contains(row.ownerDocument.activeElement);
    setFailed(false);
    try {
      const outcome = operation(abort.signal);
      if (outcome instanceof Promise) setWorking(side);
      const ok = outcome instanceof Promise ? await outcome : outcome;
      if (abort.signal.aborted) return;
      if (ok === false) { setFailed(true); playSound('deny'); return; }
      if (side !== 'undo') origin.current = side;
      if (hadFocus && row.contains(row.ownerDocument.activeElement)) restore.current = side === 'undo' ? origin.current : 'undo';
      if (latest.current.open) setOpen(null);
      playSound(side === 'undo' ? 'tap' : side === 'start' ? 'latch' : 'drop');
    } catch {
      if (!abort.signal.aborted) { setFailed(true); playSound('deny'); }
    } finally {
      if (!abort.signal.aborted) { run.current = null; setWorking(null); }
    }
  }
  function navigate(e: ReactKeyEvent<HTMLDivElement>) {
    const button = (e.target as Element).closest('button[data-swipe-side]');
    if (!button || working) return;
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }
    if (result) return;
    const next = nextSide(e.nativeEvent, e.currentTarget, open);
    if (next === undefined || next === 'start' && !start || next === 'end' && !end) return;
    e.preventDefault();
    e.stopPropagation();
    const target = next ?? open;
    if (target) e.currentTarget.querySelector<HTMLButtonElement>(`[data-swipe-side="${target}"]`)?.focus();
    reveal(next);
  }
  function actionButton(side: SwipeSide, action?: SwipeAction) {
    const confirming = open === side;
    const closing = open !== null && !confirming;
    if (!action && !closing) return null;
    const name = closing ? labels.close ?? 'Close actions' : confirming ? action!.label
      : labels.reveal?.(action!.label) ?? `Reveal ${action!.label.toLowerCase()} action`;
    return (
      <Button key={side} variant="ghost" className="j-swipe-side" data-swipe-side={side}
        data-tone={action?.tone ?? 'neutral'} aria-label={name} title={name}
        aria-expanded={closing ? undefined : confirming}
        disabled={disabled || (!closing && action?.disabled)}
        loading={working === side || undefined} aria-disabled={working !== null || undefined}
        onClick={e => {
          if (working || e.detail > 1) return;
          if (closing) reveal(null);
          else if (confirming) void activate(side, action!.onSelect);
          else reveal(side);
        }}>
        <span className="j-swipe-symbol" aria-hidden="true">
          {closing ? <X size={17} /> : action?.icon ?? (side === 'start' ? <ArrowRight size={17} /> : <ArrowLeft size={17} />)}
        </span>
        <span className="j-swipe-verb" aria-hidden="true">{action?.label}</span>
      </Button>
    );
  }
  return (
    <div ref={root} role="group" tabIndex={-1} aria-label={label} aria-busy={working !== null}
      data-wide={wideLabels || undefined} data-long={label.length > 24 || undefined}
      data-open={open ?? undefined} data-result={result ? result.tone ?? 'neutral' : undefined}
      data-animate={motionEnabled ? undefined : 'off'} data-disabled={disabled || undefined}
      className={clsx('j-swipe-row', className)} onKeyDown={navigate}>
      <div className="j-swipe-stage">
        <span className="j-swipe-measure" aria-hidden="true" />
        <span className="j-swipe-rail" aria-hidden="true">
          <span data-tone={startAction?.tone ?? 'neutral'} />
          <span data-tone={endAction?.tone ?? 'neutral'} />
        </span>
        {!result && actionButton('start', startAction)}
        <div className="j-swipe-content" onClick={e => {
          if (open && !(e.target as Element).closest('button, a, input, select, textarea, [contenteditable]')) reveal(null);
        }}>{children}</div>
        {!result && actionButton('end', endAction)}
        {result && <span className="j-swipe-status" aria-hidden="true">
          {result.tone === 'positive' ? <Check size={18} /> : <Archive size={17} />}
          <span>{result.label}</span>
        </span>}
        {result?.onUndo && (
          <Button variant="secondary" className="j-swipe-undo" data-swipe-side="undo"
            disabled={disabled} loading={working === 'undo' || undefined} onClick={e => {
              if (e.detail <= 1) void activate('undo', result.onUndo!);
            }}>
            <RotateCcw size={14} aria-hidden="true" />{labels.undo ?? 'Undo'}
          </Button>
        )}
      </div>
      <span className="j-sr-only" role="status">{result?.label ?? (open ? (open === 'start' ? startAction : endAction)?.label : '')}</span>
      {failed && <div className="j-swipe-error" role="alert">{labels.error ?? 'Couldn’t save. Try again.'}</div>}
    </div>
  );
}

export type SwipeCardProps = {
  id?: string;
  className?: string;
  items?: readonly SwipeItem[];
  defaultItems?: readonly SwipeItem[];
  onItemsChange?: (items: SwipeItem[]) => void;
  /** Called before changing a row. Return false or reject to keep the previous status. */
  onAction?: (id: string, command: SwipeCommand, signal: AbortSignal) => Outcome;
  open?: SwipeOpen | null;
  defaultOpen?: SwipeOpen | null;
  onOpenChange?: (open: SwipeOpen | null) => void;
  disabled?: boolean;
  allowUndo?: boolean;
  labels?: SwipeLabels;
};

/** A review queue. Only the built-in, in-memory example exposes approval actions to the bridge. */
export function SwipeCard({
  id, className, items: controlled, defaultItems, onItemsChange, onAction, open: controlledOpen,
  defaultOpen = null, onOpenChange, disabled = false, allowUndo = true, labels = {},
}: SwipeCardProps = {}) {
  const demo = controlled === undefined && defaultItems === undefined && !onItemsChange && !onAction
    && controlledOpen === undefined && !onOpenChange;
  const nodeId = id ?? (demo ? 'swipe-card' : undefined);
  const [items, setItems] = useControllableState<readonly SwipeItem[]>({
    value: controlled, defaultValue: defaultItems ?? demoRows, onChange: next => onItemsChange?.([...next]),
  });
  const [stored, setOpen] = useControllableState<SwipeOpen | null>({
    value: controlledOpen, defaultValue: defaultOpen, onChange: onOpenChange,
  });
  const open = !disabled && stored && items.some(item => item.id === stored.id && !item.disabled &&
    (!item.status || item.status === 'pending')) ? stored : null;
  const pending = items.filter(item => !item.status || item.status === 'pending').length;
  const live = useRef({ items, open, disabled });
  const batch = useRef<readonly SwipeItem[] | null>(null);
  useIsomorphicLayoutEffect(() => { live.current = { items, open, disabled }; });

  function changeOpen(next: SwipeOpen | null) {
    const current = live.current.open;
    if (next?.side === current?.side && next?.id === current?.id) return;
    if (controlledOpen === undefined) live.current.open = next;
    setOpen(next);
  }
  function apply(item: SwipeItem, command: SwipeCommand, signal: AbortSignal): Outcome {
    const accepted = onAction?.(item.id, command, signal);
    function finish(ok: boolean | void) {
      if (ok === false || signal.aborted) return false;
      const rows = batch.current ?? live.current.items;
      const current = rows.find(entry => entry.id === item.id);
      if (!current || current.status !== item.status || current.disabled || live.current.disabled) return false;
      const next = updateRows(rows, item.id, command);
      // Two promises can settle in one batch, before the host renders its controlled list.
      batch.current = next;
      queueMicrotask(() => { if (batch.current === next) batch.current = null; });
      if (controlled === undefined) live.current.items = next;
      setItems(next);
      if (live.current.open?.id === item.id) changeOpen(null);
    }
    return accepted instanceof Promise ? accepted.then(finish) : finish(accepted);
  }
  function demoAction(command: 'peekApprove' | 'approveFirst' | 'reset') {
    if (!demo || disabled) return false;
    const current = live.current.items;
    const first = current[0];
    if (!first) return false;
    const rows = command === 'reset' ? current.map(item => ({ ...item, status: 'pending' as const }))
      : updateRows(current, first.id, command === 'approveFirst' ? 'approve' : 'undo');
    live.current.items = rows;
    setItems(rows);
    changeOpen(command === 'peekApprove' ? { id: first.id, side: 'start' } : null);
  }
  useJuiceAgentNode(nodeId, 'SwipeCard', demo ? { items: publicRows(items, open) } : { count: items.length, pending },
    demo ? {
      peekApprove: () => demoAction('peekApprove'), approveFirst: () => demoAction('approveFirst'),
      reset: () => demoAction('reset'),
    } : {},
  );

  return (
    <section id={nodeId} className={clsx('j-slab j-swipe-card', className)} aria-label={labels.heading ?? 'Review queue'}>
      <header className="j-swipe-head">
        <h3>{labels.heading ?? 'Review queue'}</h3>
        {items.length > 0 && (
          <span className="j-swipe-counter" role="status" data-done={pending === 0 || undefined}>
            {pending === 0 && <Check size={14} aria-hidden="true" />}
            {labels.remaining?.(pending) ?? (pending ? <><RollingNumber value={pending} motion="step" /> pending</> : 'All reviewed')}
          </span>
        )}
      </header>
      {!items.length && <p className="j-swipe-empty">{labels.empty ?? 'No changes to review.'}</p>}
      {items.map(item => {
        const approved = item.status === 'approved';
        const done = approved || item.status === 'archived';
        const message = approved ? labels.approved ?? 'Approved' : labels.archived ?? 'Archived';
        return (
          <SwipeRow key={item.id} label={item.title} labels={labels} disabled={disabled || item.disabled}
            open={open?.id === item.id ? open.side : null}
            onOpenChange={side => {
              if (side) changeOpen({ id: item.id, side });
              else if (live.current.open?.id === item.id) changeOpen(null);
            }}
            startAction={{
              label: labels.approve ?? 'Approve', tone: 'positive', icon: <Check size={18} />,
              onSelect: signal => apply(item, 'approve', signal),
            }}
            endAction={{
              label: labels.archive ?? 'Archive', tone: 'signal', icon: <Archive size={17} />,
              onSelect: signal => apply(item, 'archive', signal),
            }}
            result={done ? { label: message, tone: approved ? 'positive' : 'neutral',
              onUndo: allowUndo ? signal => apply(item, 'undo', signal) : undefined } : null}>
            <strong className="j-swipe-title">{item.title}</strong>
            <span className="j-swipe-subline">
              {item.meta && <span className="j-swipe-meta" aria-hidden={done || undefined}>{item.meta}</span>}
              {done && <span className="j-swipe-meta j-swipe-message">{message}</span>}
            </span>
          </SwipeRow>
        );
      })}
    </section>
  );
}
