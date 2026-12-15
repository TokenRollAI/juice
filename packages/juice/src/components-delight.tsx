'use client';

import { forwardRef, useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Check, Download, Plus, RotateCw, Undo2, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button, IconButton } from './button.tsx';
import { useControllableState, useIsomorphicLayoutEffect, useJuiceMotion, useJuiceMotionEnabled } from './behaviors.tsx';
import { marks, defaultReactions, placePicker, holdLabels, trackHold, progressLabels, type ReactionKind, type ReactionItem, type HoldPhase, type ProgressButtonStatus } from './feedback.ts';

export type { ReactionKind, ReactionItem, ProgressButtonStatus } from './feedback.ts';

function ReactionMark({ kind, selected }: { kind: ReactionKind; selected: boolean }) {
  const { shape, accent, detail } = marks[kind];
  return (
    <svg className="j-delight-mark" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={shape} fill={selected ? 'currentColor' : 'none'} />
      {accent && <path d={accent} />}
      {detail && <path d={detail} className={selected ? 'j-delight-cut' : undefined} />}
      {kind === 'clap' && selected && <path className="j-delight-cut" strokeWidth="1.4"
        d="M4.7 11.9l2.4 2.5M5.7 7.9l3.7 4.5M8.9 6.2l3 4.5" />}
    </svg>
  );
}

export type ReactionButtonProps = Omit<ReactionItem, 'kind'> & {
  kind?: ReactionKind;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  className?: string;
  id?: string;
};

export const ReactionButton = /* @__PURE__ */ forwardRef<HTMLButtonElement, ReactionButtonProps>(function ReactionButton({
  kind = 'heart', label = marks[kind].label, baseCount = 0, disabled, pressed, defaultPressed = false,
  onPressedChange, className, id,
}, ref) {
  const [selected, setSelected] = useControllableState({
    value: pressed, defaultValue: defaultPressed, onChange: onPressedChange,
  });
  const jm = useJuiceMotion();
  const Mark = jm.adapter.span;
  const base = Number.isFinite(baseCount) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER - 1, Math.floor(baseCount))) : 0;
  const count = base + Number(selected);
  const [direction, setDirection] = useState<'up' | 'down'>();
  const previous = useRef(count);
  useIsomorphicLayoutEffect(() => {
    if (previous.current === count) return;
    setDirection(count > previous.current ? 'up' : 'down');
    previous.current = count;
  }, [count]);

  return (
    <Button ref={ref} id={id} variant="secondary" disabled={disabled} pressed={selected}
      className={clsx('j-delight-vote', className)} data-change={direction}
      aria-label={`${label} ${count}`} title={label} onClick={() => setSelected(value => !value)}>
      <span className="j-delight-glyph" aria-hidden="true">
        <Mark initial={false} animate={{ scale: selected ? 1.1 : 1, rotate: selected ? -7 : 0 }} transition={jm.spring('bouncy')}>
          <ReactionMark kind={kind} selected={selected} />
        </Mark>
        {jm.active && selected && (
          <span className="j-delight-rays"><i /><i /><i /><i /></span>
        )}
      </span>
      <span className="j-delight-count" style={{ minInlineSize: `${String(base + 1).length}ch` }}>
        <span key={count}>{count}</span>
      </span>
    </Button>
  );
});

export type ReactionBarProps = {
  items?: readonly ReactionItem[];
  value?: readonly ReactionKind[];
  defaultValue?: readonly ReactionKind[];
  onChange?: (next: ReactionKind[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keep the first few reactions visible. Selections are always reachable. */
  visibleCount?: number;
  label?: string;
  pickerLabel?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
};

export function ReactionBar({
  items = defaultReactions, value, defaultValue = [], onChange, visibleCount = 2, label = 'Reactions',
  pickerLabel = 'Choose a reaction', open, defaultOpen = false, onOpenChange, disabled, className, id,
}: ReactionBarProps = {}) {
  const [selected, setSelected] = useControllableState<readonly ReactionKind[]>({
    value, defaultValue, onChange: next => onChange?.([...next]),
  });
  const [expanded, setExpanded] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const [arrival, setArrival] = useState<ReactionKind>();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const focusFirst = useRef(false);
  const pickerId = useId();
  const motionEnabled = useJuiceMotionEnabled();
  const unique = items.filter((item, i) => items.findIndex(other => other.kind === item.kind) === i);
  const limit = Number.isFinite(visibleCount) ? Math.max(0, Math.floor(visibleCount)) : 2;
  const showPicker = limit < unique.length;
  const isOpen = expanded && showPicker && !disabled;
  const toggle = (kind: ReactionKind) => setSelected(prev =>
    prev.includes(kind) ? prev.filter(key => key !== kind) : [...prev, kind]);
  const latest = useRef(setExpanded);
  useIsomorphicLayoutEffect(() => { latest.current = setExpanded; });
  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !picker.current || !trigger.current) return;
    const panel = picker.current;
    const clean = placePicker(trigger.current, panel);
    const doc = panel.ownerDocument;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) latest.current(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      trigger.current?.focus({ preventScroll: true });
      latest.current(false);
    };
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside);
    doc.addEventListener('keydown', escape);
    if (focusFirst.current) panel.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
    focusFirst.current = false;
    return () => {
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside);
      doc.removeEventListener('keydown', escape);
      clean();
    };
  }, [isOpen]);

  return (
    <div ref={root} id={id} role="group" aria-label={label} className={clsx('j-delight-bar', className)}
      data-animate={motionEnabled ? undefined : 'off'}>
      {unique.map((item, i) => {
        const active = selected.includes(item.kind);
        if (i >= limit && !active) return null;
        return <ReactionButton key={item.kind} {...item} pressed={active} disabled={disabled || item.disabled}
          className={i >= limit && item.kind === arrival ? 'j-delight-arrival' : undefined}
          onPressedChange={() => {
            if (active && i >= limit) trigger.current?.focus({ preventScroll: true });
            toggle(item.kind);
            if (isOpen) setExpanded(false);
          }} />;
      })}
      {showPicker && <IconButton ref={trigger} label={pickerLabel} title={pickerLabel} disabled={disabled}
        className="j-delight-more" aria-expanded={isOpen} aria-controls={isOpen ? pickerId : undefined}
        onClick={event => {
          focusFirst.current = !isOpen && event.detail === 0;
          setExpanded(!isOpen);
        }} onKeyDown={event => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          focusFirst.current = true;
          if (!isOpen) setExpanded(true);
          else picker.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus();
        }}><Plus size={17} aria-hidden="true" /></IconButton>}
      {isOpen && <div role="group" aria-label={pickerLabel} id={pickerId} ref={picker} className="j-delight-picker"
        onKeyDown={event => {
          const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
          if (!keys.includes(event.key)) return;
          const list = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
          const i = list.indexOf(event.target as HTMLButtonElement);
          if (i < 0) return;
          event.preventDefault();
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const step = (event.key === 'ArrowLeft') !== rtl ? -1 : 1;
          list[event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1 :
            (i + step + list.length) % list.length]?.focus({ preventScroll: true });
        }}>
        {unique.map(item => {
          const active = selected.includes(item.kind);
          const title = item.label ?? marks[item.kind].label;
          return (
            <IconButton key={item.kind} variant="ghost" pressed={active} label={title} title={title}
              disabled={item.disabled} onClick={() => {
                trigger.current?.focus({ preventScroll: true });
                setArrival(active ? undefined : item.kind);
                toggle(item.kind);
                setExpanded(false);
              }}>
              <ReactionMark kind={item.kind} selected={active} />
            </IconButton>
          );
        })}
      </div>}
    </div>
  );
}

export type HoldToConfirmProps = {
  /** Use secondary alongside another primary action. */
  variant?: 'primary' | 'secondary';
  confirmed?: boolean;
  defaultConfirmed?: boolean;
  onConfirmedChange?: (confirmed: boolean) => void;
  /** Milliseconds until a release inside the control can confirm. */
  duration?: number;
  disabled?: boolean;
  allowUndo?: boolean;
  labels?: Partial<Record<HoldPhase | 'confirmed' | 'undo' | 'instructions', string>>;
  className?: string;
  id?: string;
};

export function HoldToConfirm({
  variant = 'primary', confirmed, defaultConfirmed = false, onConfirmedChange, duration = 1100, disabled = false, allowUndo = true,
  labels, className, id,
}: HoldToConfirmProps = {}) {
  const [done, setDone] = useControllableState({
    value: confirmed, defaultValue: defaultConfirmed, onChange: onConfirmedChange,
  });
  const [phase, setPhase] = useState<HoldPhase>('idle');
  const text = { ...holdLabels, ...labels };
  const hintId = useId();
  const gesture = useRef<(() => void) | null>(null);
  const undoPress = useRef(false);
  const commit = useRef(setDone);
  useIsomorphicLayoutEffect(() => { commit.current = setDone; });
  useIsomorphicLayoutEffect(() => {
    setPhase('idle');
    return () => {
      gesture.current?.();
      gesture.current = null;
    };
  }, [disabled, done, duration]);
  useEffect(() => {
    if (phase === 'early') {
      const timer = window.setTimeout(() => setPhase('idle'), 1250);
      return () => window.clearTimeout(timer);
    }
    if (phase !== 'armed') return;
    const clear = () => setPhase('idle');
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [phase]);

  function start(button: HTMLButtonElement, pointer: number | null) {
    if (disabled || done || gesture.current) return;
    const ms = Number.isFinite(duration) && duration > 0 ? duration : 1100;
    setPhase('holding');
    gesture.current = trackHold(button, pointer, ms, () => setPhase('ready'), result => {
      gesture.current = null;
      setPhase(result === 'early' ? 'early' : 'idle');
      if (result === 'confirm') commit.current(true);
    });
  }
  const current = done ? 'confirmed' : phase;
  return (
    <span className={clsx('j-delight-hold', className)}>
      <Button id={id} variant={variant} disabled={disabled} aria-disabled={done && !allowUndo || undefined}
        aria-describedby={!done ? hintId : undefined} data-phase={current}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || event.ctrlKey) return;
          undoPress.current = done;
          if (!done) start(event.currentTarget, event.pointerId);
        }}
        onKeyDown={event => {
          if (event.key === 'Escape' && phase === 'armed') {
            event.preventDefault();
            setPhase('idle');
          }
          if (event.key !== ' ' && event.key !== 'Enter') return;
          if (event.repeat || event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey || gesture.current) {
            event.preventDefault();
            return;
          }
          if (event.key === ' ' && !done && phase !== 'armed') {
            event.preventDefault();
            start(event.currentTarget, null);
          }
        }}
        onBlur={() => { if (phase === 'armed') setPhase('idle'); }}
        onClick={event => {
          // Pointer release may have just confirmed. Its ensuing click cannot undo it.
          if (gesture.current) return;
          if (done) {
            if (allowUndo && (event.detail === 0 || undoPress.current)) setDone(false);
            undoPress.current = false;
          } else if (event.detail === 0) {
            if (phase === 'armed') { setPhase('idle'); setDone(true); }
            else setPhase('armed');
          }
        }}>
        <span className="j-delight-hold-icon" aria-hidden="true">
          {done || phase === 'ready' ? <Check size={17} /> : (
            <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 8v10.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8M9.5 12h5" />
              <rect x="2.5" y="3.5" width="19" height="4.5" rx="1.4" />
            </svg>
          )}
        </span>
        <span className="j-delight-caption" key={current}>{text[current]}</span>
        {done && allowUndo && <span className="j-delight-undo"><Undo2 size={14} aria-hidden="true" />{text.undo}</span>}
        <span className="j-delight-track" aria-hidden="true"><span /></span>
      </Button>
      {/* Reserve the tallest translated caption. Moving the target under a
          stationary finger would turn a valid release into a cancellation. */}
      <span className="j-delight-measure" aria-hidden="true">
        {(['idle', 'holding', 'early', 'armed', 'ready'] as const).map(key =>
          <span key={key} data-copy={text[key]} />)}
        <span data-copy={text.confirmed} data-undo={allowUndo ? text.undo : undefined} />
      </span>
      <span className="j-sr-only" id={hintId}>{text.instructions}</span>
      <span className="j-sr-only" role="status">{current !== 'idle' && current !== 'holding' ? text[current] : ''}</span>
    </span>
  );
}
export type ProgressButtonProps = {
  /** The task owns its outcome. Reaching 100% never implies success. */
  status: ProgressButtonStatus;
  /** From 0 to 100, or null when the amount of work is not yet known. */
  progress?: number | null;
  onStart: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  onSuccessAction?: () => void;
  disabled?: boolean;
  labels?: Partial<Record<ProgressButtonStatus | 'retry' | 'cancel', string>>;
  className?: string;
  id?: string;
};

export function ProgressButton({
  status, progress, onStart, onCancel, onRetry, onSuccessAction, disabled, labels, className, id,
}: ProgressButtonProps) {
  const text = { ...progressLabels, ...labels };
  const pending = status === 'pending';
  const success = status === 'success';
  const failed = status === 'error';
  const percentage = typeof progress === 'number' && Number.isFinite(progress)
    ? Math.max(0, Math.min(100, progress)) : null;
  const button = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useCallback((node: HTMLButtonElement | null) => {
    // Completion can race the user's next key while focus is on Cancel.
    const old = cancel.current;
    if (!node && old && old.ownerDocument.activeElement === old) button.current?.focus({ preventScroll: true });
    cancel.current = node;
  }, []);
  const motionEnabled = useJuiceMotionEnabled();
  const action = pending ? undefined : success ? onSuccessAction : failed ? onRetry ?? onStart : onStart;
  return (
    <span className={clsx('j-delight-progress', className)} data-status={status}
      data-animate={motionEnabled ? undefined : 'off'} data-cancel={pending && !!onCancel || undefined}>
      <Button ref={button} id={id} disabled={disabled} onClick={action}
        aria-disabled={!action || undefined} aria-busy={pending || undefined}>
        {pending ? null :
          success ? <Check size={17} aria-hidden="true" /> :
          failed ? <RotateCw size={16} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
        <span className="j-delight-caption" key={status}>{text[status]}</span>
        {failed && <span className="j-delight-retry">{text.retry}</span>}
        {pending && percentage !== null && <span className="j-delight-number">{Math.floor(percentage)}%</span>}
        {(pending || success) && <span className="j-delight-track" aria-hidden="true" data-unknown={pending && percentage === null || undefined}>
          <span style={{ '--j-delight-charge': success ? 1 : (percentage ?? 35) / 100 } as CSSProperties} />
        </span>}
      </Button>
      {pending && onCancel && <IconButton ref={cancelRef} label={text.cancel} title={text.cancel} disabled={disabled}
        className="j-delight-cancel" variant="ghost" onClick={() => {
          button.current?.focus({ preventScroll: true });
          onCancel();
        }}><X size={16} aria-hidden="true" /></IconButton>}
      <span className="j-delight-measure" aria-hidden="true">
        <span data-copy={text.idle} />
        <span data-copy={text.pending} data-room={onCancel ? 'cancel' : 'percent'} />
        <span data-copy={text.success} />
        <span data-copy={text.error} data-retry={text.retry} />
      </span>
      {pending && <span className="j-sr-only" role="progressbar" aria-label={text.pending}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage ?? undefined} />}
      <span className="j-sr-only" role="status">{status === 'idle' ? '' : text[status]}</span>
    </span>
  );
}
