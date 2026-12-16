"use client";
import {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type Ref,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { clsx } from 'clsx';
import { checkboxMark, rovingIndex, slideKeyAction, startSlideGesture } from './track.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';
import { numberColumns, numberReading, syncNumber, syncSteps } from './rolling.ts';
import { useContentHeight } from './height-motion.ts';
import { createTransferActions, returnActionFocus, transferFeedback, type TransferStage } from './feedback.ts';
import { Button } from './button.tsx';
import { guardActionKey, pressEvents } from './press.ts';
import { inertValue } from './react-compat.ts';
import {
  ArrowRight,
  Check,
  ChevronDown,
  House,
  Folder,
  Rocket,
  Files,
  Copy,
  FilePlus,
  Archive,
  Users,
  Settings,
  Bell,
  Sun,
  History,
  type LucideIcon,
  Loader2,
  Mic,
  MoveHorizontal,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  composeRefs,
  JUICE_SPRINGS,
  JuiceMotionAdapterContext,
  useControllableState,
  useJuice,
  useJuiceAgentNode,
  useIsomorphicLayoutEffect,
  useJuiceMotionEnabled,
  resolveJuiceSpring,
  useRovingFocus,
  useScrubDrag,
  type JuiceSpring,
  type JuiceSpringPreset,
} from './behaviors.tsx';

// ---------------------------------------------------------------------------
// Shared Primitives: Kbd, Badge, SegmentedControl, Switch
// ---------------------------------------------------------------------------

export function Kbd({ children, className, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd className={clsx('j-kbd', className)} {...rest}>
      {children}
    </kbd>
  );
}

export type BadgeTone = 'neutral' | 'signal' | 'ok' | 'warn' | 'danger' | 'info';
export type BadgeVariant = 'soft' | 'solid' | 'outline';
export type BadgeSize = 'xs' | 'sm' | 'md';

export function Badge({
  tone = 'neutral',
  variant = 'soft',
  size = 'sm',
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  size?: BadgeSize;
}) {
  return (
    <span
      className={clsx('j-badge', className)}
      data-tone={tone}
      data-variant={variant}
      data-size={size}
      {...rest}
    >
      {children}
    </span>
  );
}

export type TagProps = Omit<HTMLAttributes<HTMLElement>, 'onSelect'> & {
  selected?: boolean;
  onSelect?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  icon?: ReactNode;
  tone?: BadgeTone;
  size?: BadgeSize;
  disabled?: boolean;
};

export function Tag({
  selected = false,
  onSelect,
  onRemove,
  removeLabel = 'Remove',
  icon,
  tone = 'neutral',
  size = 'sm',
  disabled = false,
  className,
  children,
  onClick,
  ...rest
}: TagProps) {
  const { playSound } = useJuice();

  const handleSelect = () => {
    if (disabled) return;
    playSound('tap');
    onSelect?.();
  };

  const handleRemove = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (disabled) return;
    playSound('tap');
    onRemove?.();
  };

  if (onSelect && !onRemove) {
    return (
      <button
        type="button"
        {...pressEvents}
        {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
        disabled={disabled}
        aria-pressed={selected}
        data-tone={tone}
        data-size={size}
        data-selected={selected ? 'true' : undefined}
        data-interactive="true"
        className={clsx('j-tag', className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) handleSelect();
        }}
      >
        {icon}
        <span>{children}</span>
      </button>
    );
  }

  return (
    <span
      {...pressEvents}
      {...rest}
      data-tone={tone}
      data-size={size}
      data-selected={selected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      data-interactive={onSelect ? 'true' : undefined}
      className={clsx('j-tag', className)}
      onClick={onClick}
    >
      {onSelect ? (
        <button
          type="button"
          className="j-tag-main"
          disabled={disabled}
          aria-pressed={selected}
          onClick={handleSelect}
        >
          {icon}
          <span>{children}</span>
        </button>
      ) : (
        <>
          {icon}
          <span>{children}</span>
        </>
      )}
      {onRemove && (
        <button
          type="button"
          className="j-tag-remove"
          aria-label={removeLabel}
          disabled={disabled}
          onClick={handleRemove}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export const Chip = Tag;

export type SegmentedOption<T extends string = string> = {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  title?: string;
  'data-testid'?: string;
};

export function SegmentedControl<T extends string = string>({
  id,
  options,
  value: controlledValue,
  defaultValue,
  onChange,
  className,
  style,
  role = 'tablist',
  spring = 'bouncy',
  'aria-label': ariaLabel,
}: {
  id?: string;
  options: readonly SegmentedOption<T>[];
  value?: T | null;
  defaultValue?: T;
  onChange?: (value: T) => void;
  className?: string;
  style?: CSSProperties;
  role?: 'tablist' | 'group';
  spring?: JuiceSpringPreset | JuiceSpring;
  'aria-label'?: string;
}) {
  const { playSound } = useJuice();
  const enabled = useMemo(() => options.filter((opt) => !opt.disabled).map((opt) => opt.value), [options]);
  const [selection, setValue] = useControllableState<T | null>({
    value: controlledValue,
    defaultValue: defaultValue ?? enabled[0] ?? null,
    onChange: (next) => { if (next !== null) onChange?.(next); },
  });
  const value = controlledValue === undefined && (selection === null || !enabled.includes(selection))
    ? enabled[0] ?? null : selection;
  const [buttons] = useState(() => new Map<T, HTMLButtonElement>());
  const { animate, rail, pill, ready } = useSegmentedIndicator(buttons, value, spring);
  const currentSelection = useRef(value);
  useIsomorphicLayoutEffect(() => {
    currentSelection.current = value;
  });
  const tabStop = value !== null && enabled.includes(value) ? value : enabled[0];
  const select = (next: T) => {
    if (next === currentSelection.current || !enabled.includes(next) || buttons.get(next)?.matches(':disabled')) return false;
    if (controlledValue === undefined) currentSelection.current = next;
    playSound('tap');
    setValue(next);
    return true;
  };
  useJuiceAgentNode(id, 'SegmentedControl', { value }, { select });

  return (
    <div {...pressEvents} id={id} role={role} aria-label={ariaLabel} data-juice-segmented="true"
      data-animate={animate ? undefined : 'off'}
      className={clsx('j-seg', className)} style={style}>
      <span ref={rail} className="j-seg-indicator" aria-hidden="true" style={{visibility:ready ? undefined : 'hidden'}}>
        <span ref={pill} className="j-morph-pill" data-part="indicator" />
      </span>
      {options.map((opt) => {
        const active = opt.value === value;
        const isTab = role === 'tablist';
        return (
          <button
            key={opt.value}
            ref={(button) => {
              if (button) buttons.set(opt.value, button);
              else buttons.delete(opt.value);
            }}
            type="button"
            role={isTab ? 'tab' : undefined}
            aria-selected={isTab ? active : undefined}
            aria-pressed={isTab ? undefined : active}
            tabIndex={isTab && opt.value !== tabStop ? -1 : undefined}
            disabled={opt.disabled}
            title={opt.title}
            data-testid={opt['data-testid']}
            data-active={active ? 'true' : undefined}
            data-motion={ready ? 'true' : undefined}
            className="j-seg-btn" data-part="option"
            onKeyDown={event => {
              if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
              // Focus moves immediately, even when React batches two arrow keys into one render.
              const button = event.currentTarget;
              const rtl = (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
                button.ownerDocument.defaultView?.getComputedStyle(button).direction === 'rtl';
              const index = rovingIndex(event.key, enabled.indexOf(opt.value), enabled.length, 'horizontal', rtl);
              const next = index === undefined ? undefined : enabled[index];
              if (next === undefined) return;
              event.preventDefault();
              buttons.get(next)?.focus();
              select(next);
            }}
            onClick={() => select(opt.value)}
          >
            <span className="j-seg-label" data-part="label">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export type ToggleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> & {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: ReactNode;
  spring?: JuiceSpringPreset | JuiceSpring;
  name?: string;
  value?: string;
  required?: boolean;
};

type CheckboxProps = ToggleProps & {
  indeterminate?: boolean;
};

function ToggleButton({
  kind, buttonRef, id, checked: controlledChecked, defaultChecked = false, onChange,
  className, disabled, onClick, children, label = children, spring,
  name, value, required, indeterminate = false, ...rest
}: CheckboxProps & { kind: 'Switch' | 'Checkbox'; buttonRef: Ref<HTMLButtonElement> }) {
  const { playSound } = useJuice();
  const animate = useJuiceMotionEnabled();
  const adapter = useContext(JuiceMotionAdapterContext);
  const [checked, setChecked] = useControllableState({ value: controlledChecked, defaultValue: defaultChecked, onChange });
  const input = useRef<HTMLInputElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const ref = useMemo(() => composeRefs(control, buttonRef), [buttonRef]);
  const current = useRef(checked);
  useIsomorphicLayoutEffect(() => { current.current = checked; });
  function commit(next: boolean) {
    if (controlledChecked === undefined) current.current = next;
    setChecked(next);
  }
  const isDisabled = () => disabled || control.current?.matches(':disabled');
  const toggle = () => {
    if (isDisabled()) return false;
    playSound(current.current ? 'tap' : 'latch');
    commit(!current.current);
    return true;
  };
  useJuiceAgentNode(id, kind, { checked, indeterminate: kind === 'Checkbox' ? indeterminate : undefined }, {
    toggle,
    set(next: unknown) {
      if (isDisabled() || typeof next !== 'boolean' || next === current.current) return false;
      commit(next);
      return true;
    },
  });

  // A native form can reset the hidden checkbox without clicking the visible
  // button. Follow its owner (including form="…") and keep controlled values.
  useEffect(() => {
    const owner = input.current?.form;
    if (!owner) return;
    function reset(event: Event) {
      queueMicrotask(() => {
        const node = input.current;
        if (!node || node.form !== owner || event.defaultPrevented) return;
        node.checked = controlledChecked === undefined ? defaultChecked : current.current;
        if (controlledChecked === undefined && checked !== defaultChecked) setChecked(defaultChecked);
      });
    }
    owner.addEventListener('reset', reset);
    return () => owner.removeEventListener('reset', reset);
  }, [name, rest.form, checked, controlledChecked, defaultChecked, setChecked]);

  const isSwitch = kind === 'Switch';
  const Path = adapter?.path ?? 'path';
  const pathState = (visible: boolean, duration: number) => adapter?.path
    ? { initial: false, animate: { pathLength: Number(visible), opacity: Number(visible) }, transition: { duration: animate ? duration : 0, ease: [0.22, 1, 0.36, 1] as const } }
    : { pathLength: 1, style: checkboxMark(visible) };
  const config = resolveJuiceSpring(animate ? spring ?? 'tactile' : 'instant', { bounded: true });
  // The default switch uses the shared CSS track. Preserve custom timing by
  // scaling the duration with the natural period, without overshooting the rail.
  const tactile = JUICE_SPRINGS.tactile;
  const period = 'stiffness' in config
    ? Math.sqrt(config.mass * tactile.stiffness / (config.stiffness * tactile.mass))
    : 0;
  const timing = period === 1 || !Number.isFinite(period) ? undefined
    : { '--j-thumb-duration': `calc(var(--juice-duration-shift) * ${period})` } as CSSProperties;
  const isIndeterminate = !isSwitch && indeterminate;
  const hiddenInput = name ? (
    <input
      ref={input}
      type="checkbox"
      className="j-sr-only"
      form={rest.form}
      name={name}
      value={value ?? 'on'}
      checked={checked}
      required={required}
      disabled={disabled}
      onChange={() => {}}
      onInvalid={event => {
        event.preventDefault();
        control.current?.focus();
      }}
      tabIndex={-1}
      aria-hidden="true"
    />
  ) : null;

  const button = (
    <button
      role={isSwitch ? 'switch' : 'checkbox'}
      {...pressEvents}
      {...rest}
      type="button"
      id={id}
      ref={ref}
      aria-required={name && required ? true : rest['aria-required']}
      className={clsx(isSwitch ? 'j-switch' : 'j-checkbox', className)}
      disabled={disabled}
      aria-checked={isIndeterminate ? 'mixed' : checked}
      data-checked={isIndeterminate ? 'indeterminate' : checked}
      data-indeterminate={isIndeterminate ? 'true' : undefined}
      data-motion="true"
      data-animate={animate ? undefined : 'off'}
      onKeyDown={event => {
        rest.onKeyDown?.(event);
        guardActionKey(event.nativeEvent);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
    >
      {isSwitch ? (
        adapter ? (
          <adapter.span
            animate={{ '--j-switch-progress': Number(checked) }}
            initial={false}
            transition={config}
            className="j-switch-thumb" data-part="thumb"
          />
        ) : (
          <i className="j-switch-thumb" data-part="thumb" aria-hidden="true" style={timing} />
        )
      ) : (
        <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <Path d="m4 12 5 5L20 6" {...pathState(checked && !isIndeterminate, 0.18)} />
          <Path d="M5 12h14" {...pathState(isIndeterminate, 0.15)} />
        </svg>
      )}
    </button>
  );
  const visible = label == null ? button : <label className="j-toggle-label">{button}{label}</label>;
  return hiddenInput ? <span className="j-toggle-wrap">{visible}{hiddenInput}</span> : visible;
}

export const Switch = /* @__PURE__ */ forwardRef<HTMLButtonElement, ToggleProps>(function Switch(props, ref) {
  return <ToggleButton {...props} kind="Switch" buttonRef={ref} />;
});

export const Checkbox = /* @__PURE__ */ forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(props, ref) {
  return <ToggleButton {...props} kind="Checkbox" buttonRef={ref} />;
});

// ---------------------------------------------------------------------------
// 1. RollingNumber (NumberFlow-style Odometer with Deterministic Snapshot)
// ---------------------------------------------------------------------------

export function RollingNumber({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  reserveDigits = 0,
  motion = 'roll',
  format,
  className,
  style,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Reserve whole digits for a bounded, unsigned reading, including grouping marks. */
  reserveDigits?: number;
  /** Keep stepped readings legible as a single unit during rapid input. */
  motion?: 'roll' | 'step';
  format?: (value: number) => string;
  className?: string;
  style?: CSSProperties;
}) {
  const active = useJuiceMotionEnabled();
  const { formatted, display } = useMemo(() => numberReading(value, decimals, reserveDigits, format),
    [value, decimals, reserveDigits, format]);
  const custom = !!format && format !== String;
  const root = useRef<HTMLSpanElement>(null);
  const [turn, setTurn] = useState<string[]>([]);
  useIsomorphicLayoutEffect(() => {
    if (motion === 'step') syncSteps(root.current, value, active);
    else {
      const places = root.current;
      syncNumber(places, active, formatted, value);
      // A carry rolls two complete readings. Each needs its own scale and cents.
      if (places?.dataset?.upper && places.dataset.lower && places.closest('.j-state-amount')) {
        const frames = [places.dataset.upper, places.dataset.lower];
        setTurn(frames);
        const clear = () => setTurn(current => current === frames ? [] : current);
        void places.getAnimations()[0]?.finished.then(clear, clear);
      }
    }
  }, [active, display, formatted, format, motion, value]);

  return (
    <span className={clsx('j-rolling-num', className)} style={style}>
      <span className="j-sr-only">{prefix}{formatted}{suffix}</span>
      {prefix && <span data-part="prefix" aria-hidden="true" style={{ whiteSpace: 'pre' }}>{prefix}</span>}
      {motion === 'step' ? (
        <span ref={root} className="j-rolling-step" aria-hidden="true"
          data-reserve={display !== formatted ? display : undefined}>
          {formatted}
        </span>
      ) : (
        <span className="j-rolling-window" aria-hidden="true">
          <span className="j-rolling-places" ref={root}>
            <span className="j-rolling-columns">
              {numberColumns(display, custom).map(({ character, digit, key }, index) => {
                const blank = index < display.length - formatted.length;
                if (digit === undefined) {
                  return <span aria-hidden="true" key={key} data-blank={blank || undefined}
                    data-part={!custom && character === '.' ? 'decimal' : undefined}>{character}</span>;
                }
                return (
                  <span aria-hidden="true" key={key} className="j-rolling-digit-col" data-digit={digit}
                    data-part={key.startsWith('fraction-') ? 'fraction' : undefined}
                    data-blank={blank || undefined}>
                    <span
                      className="j-rolling-digit-ribbon"
                      style={{ transform: `translateY(-${digit * 10}%)` }}
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <span key={n}>{n}</span>
                      ))}
                    </span>
                  </span>
                );
              })}
            </span>
            {turn.map((text, index) => {
              const [whole, cents] = text.split('.');
              return (
                <span key={index} data-part={index ? 'lower' : 'upper'}
                  style={{ '--j-places': text.length + 1 } as CSSProperties}>
                  {whole}{cents && <span data-part="fraction">.{cents}</span>}
                </span>
              );
            })}
          </span>
        </span>
      )}
      {suffix && <span data-part="suffix" aria-hidden="true" style={{ whiteSpace: 'pre' }}>{suffix}</span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// 2. StateButton (Review, confirm and recover a transfer)
// ---------------------------------------------------------------------------

export type ActionButtonStage = TransferStage;

export function StateButton({
  id = 'confirm-send',
  title = 'Wire Transfer',
  recipient = 'studio@joplo.app',
  amount = 1280,
  className,
  style,
  stage: controlledStage,
  defaultStage = 'idle',
  onStageChange,
}: {
  id?: string;
  title?: string;
  recipient?: string;
  amount?: number;
  className?: string;
  style?: CSSProperties;
  /** When supplied, the caller owns the outcome after a pending request. */
  stage?: ActionButtonStage;
  defaultStage?: ActionButtonStage;
  onStageChange?: (stage: ActionButtonStage) => void;
}) {
  const { playSound } = useJuice();
  const animate = useJuiceMotionEnabled();
  const [stage, setStage] = useControllableState<ActionButtonStage>({
    value: controlledStage, defaultValue: defaultStage, onChange: onStageChange,
  });
  const { status, tone, label, busy, unavailable, amountLength } = transferFeedback(stage, amount);
  const action = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useCallback((node: HTMLButtonElement | null) => {
    if (!node) returnActionFocus(cancel.current, action.current);
    cancel.current = node;
  }, []);
  const current = { id, amount, recipient, stage, controlled: controlledStage !== undefined, update: setStage, playSound };
  const latest = useRef(current);
  const [{ actions, activate, keyDown, clear }] = useState(() => createTransferActions(
    () => latest.current, () => returnActionFocus(cancel.current, action.current),
  ));
  useIsomorphicLayoutEffect(() => {
    const previous = latest.current;
    latest.current = current;
    // A review or simulated reply belongs only to the details that were shown.
    if (!current.controlled && stage !== 'idle' &&
        (previous.id !== id || !Object.is(previous.amount, amount) || previous.recipient !== recipient)) {
      actions.setStage('idle');
    }
  });
  useIsomorphicLayoutEffect(() => clear, [clear, controlledStage]);
  useJuiceAgentNode(id, 'StateButton', { stage, amount, recipient }, actions);

  return (
    <div id={id} className={clsx('j-slab j-state-card', className)} data-state={stage} {...pressEvents}
      style={{ ...style, '--j-amount-length': amountLength } as CSSProperties}
      data-animate={animate ? undefined : 'off'} onKeyDown={event => {
        guardActionKey(event.nativeEvent);
        keyDown(event);
      }}>
      <div className="j-state-meta">
        <div className="j-state-title" data-part="title">{title}</div>
        <div className="j-state-amount" data-part="amount" dir="ltr"><RollingNumber value={amount} prefix="$" decimals={2} /></div>
        <span role="status" className={stage === 'confirming' ? 'j-sr-only' : undefined}>
          <Badge tone={tone}>{status}</Badge>
        </span>
      </div>
      <div className="j-state-recipient">
        <span>Recipient</span>
        <span data-part="recipient" dir="auto">{recipient}</span>
      </div>
      <button ref={action} type="button" className="j-state-btn" data-part="action" data-state={stage}
        aria-disabled={busy || unavailable || undefined} aria-busy={busy || undefined}
        onClick={event => activate(event.nativeEvent)}>
        <span className="j-action-face" data-confirm={transferFeedback('confirming', amount).label}
          data-settled={transferFeedback('success', amount).label}>
          <span className="j-action-label" data-part="label" key={stage}>
            <span dir="auto">{label}</span>
            {stage === 'idle' && !unavailable && (
              <svg width="34" height="20" viewBox="0 0 34 20" fill="none" stroke="currentColor"
                strokeWidth="2.15" strokeLinecap="round" aria-hidden="true">
                <path d="M1 10h30M23 2l8 8-8 8" />
              </svg>
            )}
            {stage === 'confirming' && !unavailable && <ShieldCheck size={20} aria-hidden="true" />}
            {busy && <Loader2 size={20} className="j-spin" aria-hidden="true" />}
            {stage === 'success' && <Check size={20} aria-hidden="true" />}
            {stage === 'error' && !unavailable && <RotateCcw size={20} aria-hidden="true" />}
          </span>
        </span>
      </button>
      {stage === 'confirming' && (
        <button ref={cancelRef} type="button" className="j-state-cancel j-chip" data-part="cancel"
          aria-label="Cancel confirmation" onClick={actions.reset}><span>Cancel</span></button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. ScrubPanel (Bencho PathPanel Concentric Scrubbing Settings Card)
// ---------------------------------------------------------------------------

const ACCENT_SWATCHES = [
  { id: 'cobalt', color: '#2249df', label: 'Cobalt' },
  { id: 'emerald', color: '#15803d', label: 'Emerald' },
  { id: 'ember', color: '#d23f12', label: 'Ember' },
  { id: 'violet', color: '#7c3aed', label: 'Violet' },
] as const;

export function ScrubPanel({
  id = 'scrub-panel',
  tension: controlledTension,
  defaultTension = 72,
  radius: controlledRadius,
  defaultRadius = 14,
  swatch: controlledSwatch,
  defaultSwatch = 'cobalt',
  snapGrid: controlledSnap,
  defaultSnapGrid = true,
  onTensionChange,
  onRadiusChange,
  onSwatchChange,
  onSnapGridChange,
}: {
  id?: string;
  tension?: number;
  defaultTension?: number;
  radius?: number;
  defaultRadius?: number;
  swatch?: string;
  defaultSwatch?: string;
  snapGrid?: boolean;
  defaultSnapGrid?: boolean;
  onTensionChange?: (v: number) => void;
  onRadiusChange?: (v: number) => void;
  onSwatchChange?: (value: string) => void;
  onSnapGridChange?: (enabled: boolean) => void;
}) {
  const { playSound } = useJuice();
  const [rawTension, setTension] = useControllableState({
    value: controlledTension,
    defaultValue: defaultTension,
    onChange: onTensionChange,
  });
  const [rawRadius, setRadiusVal] = useControllableState({
    value: controlledRadius,
    defaultValue: defaultRadius,
    onChange: onRadiusChange,
  });
  const [requestedSwatch, setSwatch] = useControllableState({
    value: controlledSwatch,
    defaultValue: defaultSwatch,
    onChange: onSwatchChange,
  });
  const [snapGrid, setSnapGrid] = useControllableState({
    value: controlledSnap,
    defaultValue: defaultSnapGrid,
    onChange: onSnapGridChange,
  });
  const tension = Number.isFinite(rawTension) ? Math.max(10, Math.min(rawTension, 100)) : 72;
  const radiusVal = Number.isFinite(rawRadius) ? Math.max(0, Math.min(rawRadius, 24)) : 14;
  const signal = ACCENT_SWATCHES.find(option => option.id === requestedSwatch) ?? ACCENT_SWATCHES[0];
  const swatch = signal.id;
  const swatches = useRef<HTMLDivElement>(null);
  const selectSwatch = (next: string) => {
    if (!ACCENT_SWATCHES.some(option => option.id === next) || swatch === next) return false;
    playSound('pop');
    setSwatch(next);
  };
  const swatchKeys = useRovingFocus({
    items: ACCENT_SWATCHES.map(option => option.id),
    active: swatch,
    orientation: 'both',
    onSelect(next) {
      swatches.current?.querySelector<HTMLButtonElement>(`[data-swatch="${next}"]`)?.focus({ preventScroll: true });
      selectSwatch(next);
    },
  });

  const tensionScrub = useScrubDrag({
    value: tension,
    panY: true,
    min: 10,
    max: 100,
    step: snapGrid ? 2 : 1,
    onChange: setTension,
    onScrubSound: () => playSound('scrub'),
  });

  const radiusScrub = useScrubDrag({
    value: radiusVal,
    panY: true,
    min: 0,
    max: 24,
    step: snapGrid ? 2 : 1,
    onChange: setRadiusVal,
    onScrubSound: () => playSound('tick'),
  });

  useJuiceAgentNode(
    id,
    'ScrubPanel',
    { tension, radius: radiusVal, swatch, snapGrid },
    {
      setTension: (v: number) => Number.isFinite(v) && v >= 10 && v <= 100 && setTension(v),
      setRadius: (v: number) => Number.isFinite(v) && v >= 0 && v <= 24 && setRadiusVal(v),
      setSwatch: selectSwatch,
      toggleSnap: () => setSnapGrid((prev) => !prev),
    },
  );

  return (
    <div id={id} className="j-slab j-scrub-panel"
      style={{ '--juice-control-active': signal.color, '--j-scrub-radius': radiusVal + 'px' } as CSSProperties}>
      <div className="j-scrub-rows">
        {/* Row 1: Spring Tension Scrub Slider */}
        <div
          ref={(el) => {
            tensionScrub.trackRef.current = el;
          }}
          className="j-scrub-row"
          data-kind="slider"
          aria-label="Spring Tension"
          aria-valuetext={tension + '%'}
          {...tensionScrub.scrubProps}
        >
          <span className="j-scrub-fill" style={{ width: `${tensionScrub.percent}%` }} />
          <span className="j-scrub-label">Tension</span>
          <span className="j-scrub-dots" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="j-scrub-value"><RollingNumber value={tension} suffix="%" motion="step" /></span>
        </div>

        {/* Row 2: Corner Radius Scrub Slider */}
        <div
          ref={(el) => {
            radiusScrub.trackRef.current = el;
          }}
          className="j-scrub-row"
          data-kind="slider"
          aria-label="Corner Radius"
          aria-valuetext={radiusVal + 'px'}
          {...radiusScrub.scrubProps}
        >
          <span className="j-scrub-fill" style={{ width: `${radiusScrub.percent}%` }} />
          <span className="j-scrub-label">Corner</span>
          <span className="j-scrub-dots" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="j-scrub-value"><RollingNumber value={radiusVal} suffix="px" motion="step" /></span>
        </div>

        {/* Row 3: Accent Swatch Selector */}
        <div className="j-scrub-row" style={{ cursor: 'default' }}>
          <span className="j-scrub-label">Signal</span>
          <div className="j-swatch-group" role="radiogroup" aria-label="Signal color" ref={swatches} {...swatchKeys} {...pressEvents}>
            {ACCENT_SWATCHES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={swatch === s.id}
                tabIndex={swatch === s.id ? 0 : -1}
                data-swatch={s.id}
                aria-label={s.label}
                data-active={swatch === s.id ? 'true' : undefined}
                className="j-swatch-dot"
                style={{ '--j-swatch': s.color } as CSSProperties}
                onClick={() => selectSwatch(s.id)}
              />
            ))}
          </div>
        </div>

        {/* Row 4: Optical Grid Snap Switch */}
        <label className="j-scrub-row">
          <span className="j-scrub-label">Optical Snap</span>
          <Switch aria-label="Optical Snap" checked={snapGrid} onChange={setSnapGrid} />
        </label>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. SlideConfirm (Bencho WakeSlider / High-Consequence Drag-to-Commit)
// ---------------------------------------------------------------------------

export function SlideConfirm({
  id = 'slide-confirm',
  label = 'Slide to deploy production',
  releaseLabel = 'Release to confirm',
  confirmedLabel = 'Production deployed · v2.4.0',
  confirmed: controlledConfirmed,
  defaultConfirmed = false,
  onConfirmChange,
}: {
  id?: string;
  label?: string;
  releaseLabel?: string;
  confirmedLabel?: string;
  confirmed?: boolean;
  defaultConfirmed?: boolean;
  onConfirmChange?: (confirmed: boolean) => void;
}) {
  const { playSound } = useJuice();
  const [confirmed, setConfirmed] = useControllableState({
    value: controlledConfirmed,
    defaultValue: defaultConfirmed,
    onChange: onConfirmChange,
  });
  const [preview, setPreview] = useState<{ progress: number; ready: boolean } | null>(null);
  const dragging = preview !== null;
  const ready = !confirmed && preview?.ready;
  const pointer = useRef<ReturnType<typeof startSlideGesture> | null>(null);
  const suppressClick = useRef(false);
  const effectiveProgress = confirmed ? 1 : preview?.progress ?? 0;

  const finishDrag = () => {
    const drag = pointer.current;
    pointer.current = null;
    drag?.dispose();
    setPreview(null);
  };
  useEffect(() => () => pointer.current?.dispose(), []);
  useIsomorphicLayoutEffect(() => {
    if (confirmed && pointer.current) finishDrag();
  }, [confirmed]);

  const commitConfirm = () => {
    finishDrag();
    if (confirmed) return;
    setConfirmed(true);
    playSound('landed');
  };

  const resetConfirm = () => {
    finishDrag();
    if (!confirmed) return;
    setConfirmed(false);
    playSound('tap');
  };

  useJuiceAgentNode(id, 'SlideConfirm', { confirmed, progress: effectiveProgress }, {
    confirm: commitConfirm,
    reset: resetConfirm,
  });

  const motionEnabled = useJuiceMotionEnabled();
  return (
    <div id={id} className="j-slab j-slide-wrap" data-animate={motionEnabled ? undefined : 'off'}>
      <div
        dir="ltr"
        className="j-slide-track"
        data-confirmed={confirmed}
        data-ready={ready || undefined}
        data-dragging={dragging || undefined}
        style={{ '--j-slide-progress': effectiveProgress } as CSSProperties}
      >
        <div className="j-slide-progress">
          <button
            {...pressEvents}
            type="button"
            className="j-slide-thumb"
            data-dragging={dragging || undefined}
            aria-label={confirmed ? 'Reset confirmation' : label}
            onClick={(event) => {
              if (pointer.current) return;
              if (event.detail === 0) {
                if (confirmed) resetConfirm();
                else commitConfirm();
              } else if (confirmed && !suppressClick.current) resetConfirm();
              suppressClick.current = false;
            }}
            onKeyDown={(event) => {
              const action = slideKeyAction(event.nativeEvent, confirmed, !!pointer.current);
              if (!action) return;
              event.preventDefault();
              if (action === 'confirm') commitConfirm();
              else resetConfirm();
            }}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0 || pointer.current) return;
              suppressClick.current = false;
              if (confirmed) return;
              const drag = startSlideGesture(event.currentTarget, event, finishDrag);
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer.current = drag;
              setPreview(drag.preview(event.clientX, event.clientY));
              playSound('lift');
            }}
            onPointerMove={(event) => {
              const drag = pointer.current;
              if (drag?.id === event.pointerId) setPreview(drag.preview(event.clientX, event.clientY));
            }}
            onPointerUp={(event) => {
              const drag = pointer.current;
              if (drag?.id !== event.pointerId) return;
              if (drag.committed(event.clientX, event.clientY)) {
                suppressClick.current = true;
                commitConfirm();
              } else {
                finishDrag();
                playSound('drop');
              }
            }}
            onPointerCancel={(event) => { if (pointer.current?.id === event.pointerId) finishDrag(); }}
            onLostPointerCapture={(event) => { if (pointer.current?.id === event.pointerId) finishDrag(); }}
          >
            {confirmed ? <Check size={17} /> : <ArrowRight size={17} />}
          </button>
        </div>
        <div
          dir="auto"
          className="j-slide-label"
          aria-live="polite"
          style={{ opacity: confirmed || ready ? 1 : Math.max(0.2, 1 - effectiveProgress * 1.15) }}
        >
          {confirmed ? confirmedLabel : ready ? releaseLabel : label}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. DynamicIsland (Multi-State Morphing Status Capsule with Static-Safe Bars)
// ---------------------------------------------------------------------------

export type IslandMode = 'compact' | 'active' | 'expanded';

export function DynamicIsland({
  id = 'dynamic-island',
  mode: controlledMode,
  defaultMode = 'active',
  onModeChange,
}: {
  id?: string;
  mode?: IslandMode;
  defaultMode?: IslandMode;
  onModeChange?: (mode: IslandMode) => void;
}) {
  const { playSound } = useJuice();
  const [mode, setMode] = useControllableState<IslandMode>({
    value: controlledMode,
    defaultValue: defaultMode,
    onChange: onModeChange,
  });

  const compact = mode === 'compact';
  const expanded = mode === 'expanded';
  const trigger = useRef<HTMLButtonElement>(null);
  const [reviewed, setReviewed] = useState(false);

  function cycleMode(next: IslandMode) {
    if (next !== 'compact' && next !== 'active' && next !== 'expanded') return false;
    if (next === mode) return;
    if (expanded && trigger.current?.nextElementSibling?.contains(trigger.current.ownerDocument.activeElement)) {
      trigger.current.focus({ preventScroll: true });
    }
    playSound(next === 'expanded' ? 'pop' : 'tap');
    setMode(next);
    if (next !== 'active') setReviewed(false);
  }

  useJuiceAgentNode(id, 'DynamicIsland', { mode }, { setMode: cycleMode });

  return (
    <div id={id} className="j-island-stage" {...pressEvents}>
      <SegmentedControl
        role="group"
        aria-label="Island mode"
        options={[
          { value: 'compact', label: 'Compact' },
          { value: 'active', label: 'Active' },
          { value: 'expanded', label: 'Expanded' },
        ]}
        value={mode}
        onChange={cycleMode}
      />
      <div className="j-island-well">
        <div className="j-island" data-mode={mode} onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) {
            event.stopPropagation();
            cycleMode('active');
          }
        }}>
          <button type="button" ref={trigger} className="j-island-trigger j-press-row"
            aria-controls={id + '-detail'} aria-expanded={expanded}
            onClick={() => cycleMode(mode === 'active' ? 'expanded' : 'active')}>
            <span className="j-island-title">
              <span aria-hidden={!compact}><span className="j-status-dot" data-tone="ok" />Agent ready</span>
              <span aria-hidden={compact || reviewed}><Mic size={16} aria-hidden="true" />Voice review</span>
              <span aria-hidden={!reviewed}><Check size={16} aria-hidden="true" />Step approved</span>
            </span>
            <span className="j-island-signal" aria-hidden="true">
              <span aria-hidden={!compact}>00:42</span>
              <span className="j-wave-bars" aria-hidden={compact}>
                {[7, 13, 9, 15, 11, 6].map((height, i) =>
                  <span className="j-wave-bar" key={i} style={{ height, animationDelay: i * 110 + 'ms' }} />
                )}
              </span>
            </span>
            <ChevronDown size={15} className="j-reveal-arrow" aria-hidden="true" />
          </button>
          <div className="j-reveal" id={id + '-detail'} data-open={expanded}
            aria-hidden={!expanded} inert={expanded ? undefined : inertValue}>
            <div>
              <div className="j-island-detail">
                <strong>Live design walkthrough</strong>
                <span>Step 3 of 5 · Syncing feedback</span>
                <div className="j-island-actions">
                  <button type="button" className="j-chip" onClick={() => cycleMode('compact')}>Minimize</button>
                  <button type="button" className="j-chip" onClick={() => {
                    trigger.current?.focus({ preventScroll: true });
                    playSound('paid');
                    setReviewed(true);
                    setMode('active');
                  }}>Approve step</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. MorphCard (Motion-Primitives Style In-Place Disclosure & Quick Edit)
// ---------------------------------------------------------------------------

export function MorphCard({
  id = 'morph-card',
  opened: controlledOpened,
  defaultOpened = false,
  onOpenedChange,
}: {
  id?: string;
  opened?: boolean;
  defaultOpened?: boolean;
  onOpenedChange?: (opened: boolean) => void;
}) {
  const { playSound } = useJuice();
  const [opened, setOpened] = useControllableState({
    value: controlledOpened,
    defaultValue: defaultOpened,
    onChange: onOpenedChange,
  });
  const [limit, setLimit] = useState(2500);
  const trigger = useRef<HTMLButtonElement>(null);
  const [savedLimit, setSavedLimit] = useState<number | null>(null);

  function show(next: boolean) {
    if (opened === next) return;
    if (!next && trigger.current?.nextElementSibling?.contains(trigger.current.ownerDocument.activeElement)) {
      trigger.current.focus({ preventScroll: true });
    }
    playSound(next ? 'pop' : 'tap');
    setOpened(next);
  }

  function selectLimit(next: number) {
    if (!Number.isFinite(next) || next < 0) return false;
    if (next === limit) return;
    playSound('tick');
    setLimit(next);
  }

  const toggle = () => show(!opened);
  useJuiceAgentNode(id, 'MorphCard', { opened, limit }, {
    open: () => show(true), close: () => show(false), toggle, setLimit: selectLimit,
  });

  return (
    <div id={id} className="j-slab j-morph-card" data-opened={opened} {...pressEvents}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && opened) {
          event.stopPropagation();
          show(false);
        }
      }}>
      <button type="button" ref={trigger} className="j-morph-summary" aria-expanded={opened}
        aria-controls={id + '-budget'} onClick={toggle}>
        <span className="j-morph-symbol"><Zap size={16} aria-hidden="true" /></span>
        <span className="j-morph-title">
          <span>Worker budget</span>
          <span aria-live="polite">{savedLimit === limit ? 'Updated just now' : 'Edit monthly limit'}</span>
        </span>
        <Badge tone="signal"><RollingNumber value={limit} prefix="$" /></Badge>
        <ChevronDown size={15} aria-hidden="true" className="j-reveal-arrow" />
      </button>
      <div className="j-reveal" id={id + '-budget'} data-open={opened}
        aria-hidden={!opened} inert={opened ? undefined : inertValue}>
        <div>
          <div className="j-morph-detail">
            <span>Monthly limit</span>
            <div className="j-morph-options" role="group" aria-label="Monthly limit">
              {[1000, 2500, 5000].map(preset => (
                <Button key={preset} size="sm" variant="secondary" pressed={limit === preset}
                  onClick={() => selectLimit(preset)}>
                  ${preset.toLocaleString('en-US')}
                </Button>
              ))}
            </div>
            <Button leftIcon={<Check size={14} />} onClick={() => {
              trigger.current?.focus({ preventScroll: true });
              playSound('paid');
              setSavedLimit(limit);
              setOpened(false);
            }}>
              Apply cap
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. MetricRibbon (Bencho IncomeFlow + RollingNumber Interactive Scrub Chart)
// ---------------------------------------------------------------------------

const DEFAULT_SERIES = [
  { key: 'Jun', value: 42800, delta: '+6.4%' },
  { key: 'Jul', value: 48200, delta: '+12.6%' },
  { key: 'Aug', value: 53900, delta: '+11.8%' },
  { key: 'Sep', value: 61400, delta: '+13.9%' },
  { key: 'Oct', value: 74200, delta: '+20.8%' },
  { key: 'Nov', value: 89600, delta: '+20.7%' },
] as const;

export function MetricRibbon({
  id = 'metric-ribbon',
  activeMonth: controlledMonth,
  defaultMonth = 'Nov',
  onMonthChange,
}: {
  id?: string;
  activeMonth?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
}) {
  const { playSound } = useJuice();
  const [month, setMonth] = useControllableState({
    value: controlledMonth,
    defaultValue: defaultMonth,
    onChange: onMonthChange,
  });

  const current = DEFAULT_SERIES.find((d) => d.key === month) ?? DEFAULT_SERIES[DEFAULT_SERIES.length - 1]!;
  const maxVal = Math.max(...DEFAULT_SERIES.map((d) => d.value));

  const selectMonth = (m: string) => {
    if (!DEFAULT_SERIES.some(item => item.key === m)) return false;
    if (m !== current.key) {
      playSound('tick');
      setMonth(m);
    }
  };

  useJuiceAgentNode(id, 'MetricRibbon', { month: current.key, value: current.value }, { selectMonth });

  return (
    <div id={id} className="j-slab j-task-card j-metric-card">
      <div className="j-kit-heading">
        <strong>Recurring volume</strong>
        <Badge tone="ok">{current.delta}</Badge>
      </div>
      <div className="j-metric-reading" role="tabpanel" id={id + '-value'} aria-labelledby={id + '-' + current.key}>
        <RollingNumber value={current.value} prefix="$" motion="step" />
        <span>{current.key}</span>
      </div>
      <div className="j-metric-bars" role="tablist" aria-label="Monthly volume" {...pressEvents}
        onKeyDown={event => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          const tabs = Array.from(event.currentTarget.querySelectorAll('button'));
          const index = tabs.indexOf(event.target as HTMLButtonElement);
          if (index < 0) return;
          const next = rovingIndex(event.key, index, tabs.length, 'horizontal',
            getComputedStyle(event.currentTarget).direction === 'rtl');
          if (next === undefined) return;
          event.preventDefault();
          tabs[next]?.focus();
          selectMonth(DEFAULT_SERIES[next]!.key);
        }}>
        {DEFAULT_SERIES.map((item) => {
          const active = item.key === current.key;
          const heightPct = Math.round((item.value / maxVal) * 100);
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={id + '-' + item.key}
              aria-controls={id + '-value'}
              tabIndex={active ? 0 : -1}
              aria-selected={active}
              data-active={active || undefined}
              className="j-metric-bar-btn"
              onPointerEnter={event => { if (event.pointerType !== 'touch') selectMonth(item.key); }}
              onClick={() => selectMonth(item.key)}
            >
              <span className="j-metric-plot"><span className="j-metric-bar-fill" style={{ height: `${heightPct}%` }} /></span>
              <span className="j-metric-bar-label">{item.key}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { Composer } from './components-composer.tsx';

// ---------------------------------------------------------------------------
// 9. ThinkingMorph (Prompt-Kit Style Reasoning Bar -> Steps -> Artifact)
// ---------------------------------------------------------------------------

export function ThinkingMorph({
  id = 'thinking-morph',
  step: controlledStep,
  defaultStep = 2,
  onStepChange,
}: {
  id?: string;
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
}) {
  const { playSound } = useJuice();
  const [requested, setStep] = useControllableState({
    value: controlledStep,
    defaultValue: defaultStep,
    onChange: onStepChange,
  });
  const step = Number.isInteger(requested) && requested >= 0 && requested <= 2 ? requested : 2;
  const [expanded, setExpanded] = useState(true);

  const go = (next: number) => {
    if (!Number.isInteger(next) || next < 0 || next > 2) return false;
    if (next === step) return;
    playSound(next === 2 ? 'paid' : 'tap');
    setStep(next);
  };
  const nextStep = () => go((step + 1) % 3);
  const disclose = (open: boolean) => {
    if (typeof open !== 'boolean') return false;
    if (open !== expanded) playSound('tap');
    setExpanded(open);
  };
  useJuiceAgentNode(id, 'ThinkingMorph', { step, expanded }, { nextStep, setStep: go, setExpanded: disclose });

  return (
    <div id={id} className="j-slab j-thinking-card" data-step={step} {...pressEvents}>
      <button type="button" className="j-thinking-header" aria-controls={id + '-steps'}
        aria-expanded={expanded} onClick={() => disclose(!expanded)}>
        <span className="j-status-dot" data-tone={step === 2 ? 'ok' : 'signal'} data-pulse={step < 2 || undefined} />
        <span aria-live="polite" className={step < 2 ? 'j-text-shimmer' : undefined}>
          {['Checking contrast…', 'Applying spacing…', 'Checks complete'][step]}
        </span>
        <ChevronDown size={16} className="j-reveal-arrow" aria-hidden="true" />
      </button>
      <div className="j-reveal" id={id + '-steps'} data-open={expanded}
        aria-hidden={!expanded} inert={expanded ? undefined : inertValue}>
        <div>
          <ol className="j-thinking-steps">
            {['Check contrast', 'Apply spacing'].map((label, index) => (
              <li key={label} className="j-thinking-step"
                data-status={index < step ? 'done' : index === step ? 'running' : 'waiting'}
                aria-current={index === step ? 'step' : undefined}>
                <Check size={14} aria-hidden="true" />
                <span>{label}</span>
                <span>{index < step ? ['12 ms', '28 ms'][index] : index === step ? 'Active' : 'Waiting'}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="j-artifact-pill">
        <span>
          <code>juice-tokens.css</code>
          <span>{step === 2 ? 'Ready to use' : 'In progress'}</span>
        </span>
        <Button size="sm" variant="secondary" onClick={nextStep}>
          {step === 2 ? 'Replay' : 'Next'}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 10. CommandPalette (UI SDK Roving Focus + Instant Filter + Kbd Badges)
// ---------------------------------------------------------------------------

type CommandItem = { id: string; group: string; label: string; shortcut?: string; keywords?: string[] };

const COMMAND_ITEMS: readonly CommandItem[] = [
  { id: 'home', group: 'Navigation', label: 'Go to home', shortcut: 'G H' },
  { id: 'projects', group: 'Navigation', label: 'Browse projects', shortcut: 'G P' },
  { id: 'deployments', group: 'Navigation', label: 'View deployments', shortcut: 'G D' },
  { id: 'history', group: 'Navigation', label: 'Open activity history', shortcut: 'G A' },
  { id: 'create', group: 'Actions', label: 'Create a project', shortcut: 'P N' },
  { id: 'copy', group: 'Actions', label: 'Copy project link', shortcut: 'P L', keywords: ['share', 'url'] },
  { id: 'duplicate', group: 'Actions', label: 'Duplicate project', shortcut: 'P D' },
  { id: 'archive', group: 'Actions', label: 'Archive project', shortcut: 'P A' },
  { id: 'members', group: 'Workspace', label: 'Manage members', shortcut: 'W M', keywords: ['team', 'invite'] },
  { id: 'settings', group: 'Workspace', label: 'Open workspace settings', shortcut: 'W S' },
  { id: 'notifications', group: 'Workspace', label: 'Edit notifications', shortcut: 'W N' },
  { id: 'theme', group: 'Workspace', label: 'Change appearance', shortcut: 'W T', keywords: ['dark', 'light', 'theme'] },
];

const commandIcons: Record<string, LucideIcon> = {
  home: House, projects: Folder, deployments: Rocket, history: History, create: FilePlus,
  copy: Copy, duplicate: Files, archive: Archive, members: Users, settings: Settings,
  notifications: Bell, theme: Sun,
};

export function CommandPalette({
  id = 'command-palette', items = COMMAND_ITEMS, onExecute, onUndo,
}: {
  id?: string;
  items?: ReadonlyArray<CommandItem>;
  onExecute?: (commandId: string) => void;
  onUndo?: (commandId: string) => void;
}) {
  const { playSound } = useJuice();
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<CommandItem[]>([]);
  const lastExecuted = history.at(-1);
  const groups = useMemo(() => {
    const result = new Map<string, CommandItem[]>();
    const q = query.trim().toLowerCase();
    for (const item of items) {
      if (![item.label, item.group, item.id, ...(item.keywords ?? [])].some(text => text.toLowerCase().includes(q))) continue;
      if (!result.has(item.group)) result.set(item.group, []);
      result.get(item.group)!.push(item);
    }
    return result;
  }, [items, query]);
  const ids = useMemo(() => Array.from(groups.values()).flat().map(item => item.id), [groups]);
  const currentActive = ids.includes(activeId) ? activeId : ids[0];
  const list = useContentHeight(useJuiceMotionEnabled());
  const { onKeyDown } = useRovingFocus({
    items: ids, active: currentActive ?? '', onSelect: next => {
      setActiveId(next);
      list.current?.ownerDocument.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' });
    },
  });

  function search(value: string) {
    setQuery(value);
    setActiveId('');
    if (list.current) list.current.scrollTop = 0;
  }
  const execute = (commandId?: string) => {
    const command = items.find(item => item.id === commandId);
    if (!command) return;
    playSound('pop');
    onExecute?.(command.id);
    setHistory(previous => [...previous, command]);
  };
  const undo = () => {
    if (!lastExecuted) return;
    onUndo?.(lastExecuted.id);
    setHistory(previous => previous.slice(0, -1));
  };
  useJuiceAgentNode(id, 'CommandPalette', { query, activeId: currentActive, lastExecuted: lastExecuted?.id ?? null }, {
    search: (q: string) => search(String(q)), execute: (commandId?: string) => execute(commandId ?? currentActive), undo,
  });
  return (
    <div id={id} className="j-slab j-cmd">
      <div className="j-cmd-input-row">
        <Search size={14} aria-hidden="true" />
        <input ref={input} type="text" aria-label="Filter commands" role="combobox" aria-expanded="true"
          aria-controls={id + '-list'} aria-activedescendant={currentActive ? id + '-' + currentActive : undefined}
          className="j-cmd-input" placeholder="Search commands…" value={query}
          onChange={event => search(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && query) {
              event.preventDefault();
              event.stopPropagation();
              search('');
              return;
            }
            onKeyDown(event);
            if (event.key === 'Enter' && currentActive) {
              event.preventDefault();
              execute(currentActive);
            }
          }}
        />
        {query && <Button variant="ghost" size="sm" aria-label="Clear search"
          onClick={() => { search(''); input.current?.focus(); }}>Clear</Button>}
      </div>
      <div className="j-cmd-results"><div ref={list} id={id + '-list'} className="j-cmd-list" role="listbox" aria-label="Commands">
        {Array.from(groups, ([group, commands]) => (
          <div role="group" aria-label={group} key={group}>
            <div className="j-menu-label" aria-hidden="true">{group}</div>
            {commands.map(item => {
              const Icon = commandIcons[item.id] ?? ArrowRight;
              return (
                <button id={id + '-' + item.id} key={item.id} type="button" role="option" tabIndex={-1}
                  aria-selected={item.id === currentActive} data-highlighted={item.id === currentActive || undefined}
                  className="j-cmd-item" style={{ width: '100%' }}
                  onPointerEnter={() => setActiveId(item.id)} onMouseDown={event => event.preventDefault()}
                  onClick={() => execute(item.id)}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Icon size={13} aria-hidden="true" />{item.label}
                  </span>
                  {item.shortcut && <Kbd>{item.shortcut}</Kbd>}
                </button>
              );
            })}
          </div>
        ))}
        {!ids.length && <div className="j-select-empty">No matching commands</div>}
      </div></div>
      <div className="j-cmd-input-row">
        {lastExecuted ? (
          <>
            <span role="status" style={{ color: 'var(--fill-on)' }}>Ran: {lastExecuted.label}</span>
            <Button variant="ghost" size="sm" onClick={() => { undo(); input.current?.focus(); }}>Undo</Button>
          </>
        ) : (
          <span className="j-cmd-help"><Kbd>↑</Kbd><Kbd>↓</Kbd> Move <Kbd>Enter</Kbd> Run</span>
        )}
      </div>
    </div>
  );
}

export { ToastStack } from './components-toasts.tsx';

// ---------------------------------------------------------------------------
// 12. SplitCompare (Interactive Before / After Craft Comparison)
// ---------------------------------------------------------------------------

export function SplitCompare({
  id = 'split-compare',
  split: controlledSplit,
  defaultSplit = 54,
}: {
  id?: string;
  split?: number;
  defaultSplit?: number;
}) {
  const { playSound } = useJuice();
  const [requestedSplit, setSplit] = useControllableState({
    value: controlledSplit,
    defaultValue: defaultSplit,
  });
  const min = 12;
  const max = 88;
  const split = Number.isFinite(requestedSplit) ? Math.max(min, Math.min(max, requestedSplit)) : 54;

  const scrub = useScrubDrag({
    panY: true,
    value: split,
    continuous: true,
    min,
    max,
    step: 2,
    onChange: setSplit,
    onScrubSound: () => playSound('scrub'),
  });

  useJuiceAgentNode(id, 'SplitCompare', { split }, {
    setSplit: (v: number) => {
      if (!Number.isFinite(v) || v < min || v > max) return false;
      setSplit(v);
    },
  });

  return (
    <div id={id} className="j-slab j-split-card">
      <div
        className="j-split-viewport"
        aria-label="Before and after UI craft comparison"
        aria-valuetext={`${Math.round(split)}% before, ${100 - Math.round(split)}% after`}
        {...scrub.scrubProps}
      >
        {/* The value is a percentage of the image. Restrict only pointer travel. */}
        <span aria-hidden="true" ref={el => { scrub.trackRef.current = el; }}
          style={{ position: 'absolute', inset: `0 ${100 - max}% 0 ${min}%`, pointerEvents: 'none' }} />
        {/* Keep the data and its coordinates identical across the seam. */}
        {(['after', 'before'] as const).map(side => (
          <div key={side} className="j-split-pane" data-side={side} aria-hidden="true"
            style={side === 'before' ? { clipPath: `inset(0 ${100 - split}% 0 0)` } : undefined}>
            <div><span>Uptime</span><strong>99.4%</strong></div>
            <svg width="100%" height="94" viewBox="0 0 320 94" preserveAspectRatio="none">
              <path d="M0 16H320M0 45H320M0 74H320" fill="none" stroke="var(--juice-w12)" strokeDasharray="3 4" />
              <path d="M0 65 Q20 66 34 50 T72 46 T112 31 T156 47 T202 39 T240 26 T274 25 T320 6 V94 H0Z" fill="currentColor" opacity=".13" />
              <path d="M0 65 Q20 66 34 50 T72 46 T112 31 T156 47 T202 39 T240 26 T274 25 T320 6"
                fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            </svg>
            <span>{side === 'before' ? 'Wireframe' : 'Juice UI'}</span>
          </div>
        ))}
        <div className="j-split-divider" style={{ left: `${split}%` }} />
        <div className="j-split-knob" style={{ left: `${split}%` }}>
          <MoveHorizontal size={14} />
        </div>
      </div>
    </div>
  );
}
