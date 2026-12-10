"use client";
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type Ref,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { clsx } from 'clsx';
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  House, Folder, Rocket, Files, Copy, FilePlus, Archive, Users, Settings, Bell, Sun, History,
  type LucideIcon,
  FileCode2,
  Loader2,
  Mic,
  MoveHorizontal,
  Paperclip,
  RotateCcw,
  Search,
  ShieldCheck,
  Terminal,
  Undo2,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  useControllableState,
  useJuice,
  useJuiceAgentNode,
  useIsomorphicLayoutEffect,
  useJuiceMotion,
  useRovingFocus,
  useScrubDrag,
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
          <X size={11} aria-hidden="true" />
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
  'aria-label'?: string;
}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const segId = useId();
  const enabled = useMemo(() => options.filter((opt) => !opt.disabled).map((opt) => opt.value), [options]);
  const [value, setValue] = useControllableState<T | null>({
    value: controlledValue,
    defaultValue: defaultValue ?? enabled[0] ?? null,
    onChange: (next) => { if (next !== null) onChange?.(next); },
  });
  const buttons = useRef(new Map<T, HTMLButtonElement>());
  const [focused, setFocused] = useState<T>();
  const tabStop = value !== null && enabled.includes(value) ? value : enabled[0];
  const select = (next: T) => {
    if (next !== value && enabled.includes(next)) {
      playSound('tap');
      setValue(next);
    }
  };
  const { onKeyDown } = useRovingFocus({
    items: enabled,
    active: focused ?? tabStop ?? ('' as T),
    onSelect: (next) => {
      buttons.current.get(next)?.focus();
      select(next);
    },
    orientation: 'horizontal',
  });

  useJuiceAgentNode(id, 'SegmentedControl', { value }, { select });

  return (
    <div id={id} role={role} aria-label={ariaLabel} className={clsx('j-seg', className)} style={style} onKeyDown={onKeyDown}>
      {options.map((opt) => {
        const active = opt.value === value;
        const isTab = role === 'tablist';
        return (
          <button
            key={opt.value}
            ref={(button) => {
              if (button) buttons.current.set(opt.value, button);
              else buttons.current.delete(opt.value);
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
            data-motion={jm.adapter ? 'true' : undefined}
            className="j-seg-btn"
            onFocus={() => setFocused(opt.value)}
            onClick={() => select(opt.value)}
          >
            {active && jm.adapter && (
              <jm.adapter.span
                aria-hidden="true"
                initial={false}
                layoutId={jm.active ? `j-seg-${segId}` : undefined}
                transition={jm.spring('tactile')}
                className="j-morph-pill"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 'inherit',
                  pointerEvents: 'none',
                }}
              />
            )}
            <span className="j-seg-label">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

type ToggleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> & {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: ReactNode;
  name?: string;
  value?: string;
  required?: boolean;
};

type CheckboxProps = ToggleProps & {
  indeterminate?: boolean;
};

function ToggleButton({
  kind, buttonRef, id, checked: controlledChecked, defaultChecked = false, onChange,
  className, disabled, onClick, children, label = children,
  name, value, required, indeterminate = false, ...rest
}: CheckboxProps & { kind: 'Switch' | 'Checkbox'; buttonRef: Ref<HTMLButtonElement> }) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const toggleId = useId();
  const [checked, setChecked] = useControllableState({ value: controlledChecked, defaultValue: defaultChecked, onChange });
  const toggle = () => {
    if (disabled) return;
    playSound(checked ? 'tap' : 'latch');
    setChecked(!checked);
  };
  useJuiceAgentNode(id, kind, { checked, indeterminate: kind === 'Checkbox' ? indeterminate : undefined }, {
    toggle,
    set: (next: boolean) => { if (!disabled) setChecked(Boolean(next)); },
  });

  const isSwitch = kind === 'Switch';
  const Path = jm.adapter.path ?? 'path';
  const pathState = (visible: boolean, duration: number) => jm.adapter.path
    ? { initial: false, animate: { pathLength: Number(visible), opacity: Number(visible) }, transition: { duration: jm.active ? duration : 0, ease: [0.22, 1, 0.36, 1] as const } }
    : { opacity: Number(visible) };
  const isIndeterminate = !isSwitch && indeterminate;
  const hiddenInput = name ? (
    <input
      type="checkbox"
      className="j-sr-only"
      name={name}
      value={value ?? 'on'}
      checked={checked}
      required={required}
      disabled={disabled}
      readOnly
      tabIndex={-1}
      aria-hidden="true"
    />
  ) : null;

  const button = (
    <button
      type="button"
      role={isSwitch ? 'switch' : 'checkbox'}
      {...rest}
      id={id}
      ref={buttonRef}
      className={clsx(isSwitch ? 'j-switch' : 'j-checkbox', className)}
      disabled={disabled}
      aria-checked={isIndeterminate ? 'mixed' : checked}
      data-checked={isIndeterminate ? 'indeterminate' : checked}
      data-indeterminate={isIndeterminate ? 'true' : undefined}
      data-motion={jm.enabled || undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
    >
      {isSwitch ? (
        jm.adapter ? (
          <jm.adapter.span
            layout={jm.active ? 'position' : false}
            layoutId={jm.active ? `j-switch-${toggleId}` : undefined}
            initial={false}
            transition={jm.spring('tactile')}
            className="j-switch-thumb"
          />
        ) : (
          <i className="j-switch-thumb" />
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
  if (label == null) {
    return hiddenInput ? (
      <span className="j-toggle-wrap">
        {button}
        {hiddenInput}
      </span>
    ) : button;
  }
  return (
    <label className="j-toggle-label">
      {button}
      {hiddenInput}
      {label}
    </label>
  );
}

export const Switch = forwardRef<HTMLButtonElement, ToggleProps>(function Switch(props, ref) {
  return <ToggleButton {...props} kind="Switch" buttonRef={ref} />;
});

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(props, ref) {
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
  format,
  className,
  style,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  format?: (value: number) => string;
  className?: string;
  style?: CSSProperties;
}) {
  const { active } = useJuiceMotion();
  const formatted = useMemo(() => {
    if (format) return format(value);
    const fixed = Number.isFinite(value) ? value.toFixed(decimals) : '0';
    const [intPart = '0', decPart] = fixed.split('.');
    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
  }, [value, decimals, format]);

  const chars = useMemo(() => formatted.split(''), [formatted]);

  return (
    <span className={clsx('j-rolling-num', className)} style={style}>
      <span className="j-sr-only">{prefix}{formatted}{suffix}</span>
      {prefix && <span aria-hidden="true" style={{ whiteSpace: 'pre' }}>{prefix}</span>}
      {chars.map((ch, idx) => {
        const digit = /\d/.test(ch) ? Number(ch) : null;
        if (digit === null) {
          return <span aria-hidden="true" key={`sep-${idx}`}>{ch}</span>;
        }
        return (
          <span aria-hidden="true" key={`col-${chars.length - idx}`} className="j-rolling-digit-col">
            <span
              className="j-rolling-digit-ribbon"
              style={{ transform: `translateY(-${digit * 10}%)`, transition: active ? undefined : 'none' }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
      {suffix && <span aria-hidden="true" style={{ whiteSpace: 'pre' }}>{suffix}</span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// 2. StateButton (Bencho ConfirmSend / Multi-stage Tactile Payment & Action)
// ---------------------------------------------------------------------------

export type ActionButtonStage = 'idle' | 'confirming' | 'pending' | 'success' | 'error';

export function StateButton({
  id = 'confirm-send',
  title = 'Wire Transfer',
  recipient = 'studio@joplo.app',
  amount = 1280,
  stage: controlledStage,
  defaultStage = 'idle',
  onStageChange,
}: {
  id?: string;
  title?: string;
  recipient?: string;
  amount?: number;
  stage?: ActionButtonStage;
  defaultStage?: ActionButtonStage;
  onStageChange?: (stage: ActionButtonStage) => void;
}) {
  const { playSound, animate } = useJuice();
  const jm = useJuiceMotion();
  const [stage, setStage] = useControllableState<ActionButtonStage>({
    value: controlledStage,
    defaultValue: defaultStage,
    onChange: onStageChange,
  });
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const advance = () => {
    if (stage === 'idle') {
      playSound('tap');
      setStage('confirming');
    } else if (stage === 'confirming') {
      playSound('latch');
      if (!animate) {
        setStage('success');
        return;
      }
      setStage('pending');
      timerRef.current = window.setTimeout(() => {
        playSound('paid');
        setStage('success');
      }, 650);
    } else if (stage === 'success' || stage === 'error') {
      playSound('tap');
      setStage('idle');
    }
  };

  const reset = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    playSound('tap');
    setStage('idle');
  };

  useJuiceAgentNode(
    id,
    'StateButton',
    { stage, amount, recipient },
    {
      press: advance,
      setStage: (s: ActionButtonStage) => setStage(s),
      reset,
    },
  );

  return (
    <div id={id} className="j-slab j-state-card" data-state={stage}>
      <div className="j-state-meta">
        <div>
          <div style={{ fontSize: 12, color: 'var(--juice-mute)', marginBottom: 2 }}>{title}</div>
          <div className="j-state-amount">
            <RollingNumber value={amount} prefix="$" decimals={2} />
          </div>
        </div>
        <Badge tone={stage === 'success' ? 'ok' : stage === 'confirming' ? 'signal' : stage === 'error' ? 'danger' : 'neutral'}>
          {stage === 'idle' && 'Ready'}
          {stage === 'confirming' && 'Confirm'}
          {stage === 'pending' && 'Signing…'}
          {stage === 'success' && 'Settled'}
          {stage === 'error' && 'Failed'}
        </Badge>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 11px',
          borderRadius: 'var(--juice-r-control)',
          background: 'var(--juice-w6)',
          fontSize: 12.5,
        }}
      >
        <span style={{ color: 'var(--juice-mute)' }}>Recipient</span>
        <span style={{ fontWeight: 500, fontFamily: 'var(--juice-font-mono)' }}>{recipient}</span>
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        {(() => {
          const stageContent = (
            <>
              {stage === 'idle' && (
                <>
                  <span>Send Transfer</span>
                  <ArrowRight size={15} />
                </>
              )}
              {stage === 'confirming' && (
                <>
                  <ShieldCheck size={16} />
                  <span>Tap again to confirm ${amount}</span>
                </>
              )}
              {stage === 'pending' && (
                <>
                  <Loader2 size={16} className="j-spin" />
                  <span>Broadcasting…</span>
                </>
              )}
              {stage === 'success' && (
                <>
                  <Check size={16} />
                  <span>Receipt #8841 · Reset</span>
                </>
              )}
              {stage === 'error' && (
                <>
                  <RotateCcw size={15} />
                  <span>Retry transfer</span>
                </>
              )}
            </>
          );
          if (jm.adapter) {
            const MotionButton = jm.adapter.button;
            const MotionSpan = jm.adapter.span;
            const Presence = jm.adapter.AnimatePresence;
            return (
              <>
                <MotionButton
                  type="button"
                  layout={jm.active}
                  data-motion-press={jm.active && stage !== 'pending' || undefined}
                  whileTap={jm.active && stage !== 'pending' ? { scale: 0.975, y: 0.5 } : undefined}
                  transition={jm.spring('snappy')}
                  className="j-state-btn"
                  data-state={stage}
                  disabled={stage === 'pending'}
                  onClick={advance}
                >
                  <Presence mode="popLayout" initial={false}>
                    <MotionSpan
                      key={stage}
                      initial={jm.active ? { opacity: 0, y: 7, filter: 'blur(2px)' } : false}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={jm.active ? { opacity: 0, y: -7, filter: 'blur(2px)' } : undefined}
                      transition={jm.spring('snappy')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    >
                      {stageContent}
                    </MotionSpan>
                  </Presence>
                </MotionButton>
                <Presence initial={false}>
                  {stage === 'confirming' && (
                    <MotionButton
                      key="cancel-confirm"
                      type="button"
                      className="j-btn"
                      data-variant="secondary"
                      aria-label="Cancel confirmation"
                      onClick={reset}
                      initial={jm.active ? { opacity: 0, scale: 0.84, width: 0 } : false}
                      animate={{ opacity: 1, scale: 1, width: 44 }}
                      exit={jm.active ? { opacity: 0, scale: 0.84, width: 0 } : undefined}
                      transition={jm.spring('snappy')}
                      style={{
                        height: 44,
                        borderRadius: 'var(--juice-r-control)',
                        padding: 0,
                        flexShrink: 0,
                        overflow: 'hidden',
                      }}
                    >
                      <X size={16} />
                    </MotionButton>
                  )}
                </Presence>
              </>
            );
          }
          return (
            <>
              <button
                type="button"
                className="j-state-btn"
                data-state={stage}
                disabled={stage === 'pending'}
                onClick={advance}
              >
                {stageContent}
              </button>
              {stage === 'confirming' && (
                <button
                  type="button"
                  className="j-btn"
                  data-variant="secondary"
                  aria-label="Cancel confirmation"
                  onClick={reset}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--juice-r-control)',
                    padding: 0,
                    flexShrink: 0,
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. ScrubPanel (Bencho PathPanel Concentric Scrubbing Settings Card)
// ---------------------------------------------------------------------------

const ACCENT_SWATCHES = [
  { id: 'cobalt', color: '#2249df', label: 'Cobalt' },
  { id: 'emerald', color: '#15803d', label: 'Emerald' },
  { id: 'ember', color: '#d94314', label: 'Ember' },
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
}) {
  const { playSound } = useJuice();
  const [tension, setTension] = useControllableState({
    value: controlledTension,
    defaultValue: defaultTension,
    onChange: onTensionChange,
  });
  const [radiusVal, setRadiusVal] = useControllableState({
    value: controlledRadius,
    defaultValue: defaultRadius,
    onChange: onRadiusChange,
  });
  const [swatch, setSwatch] = useControllableState({
    value: controlledSwatch,
    defaultValue: defaultSwatch,
  });
  const [snapGrid, setSnapGrid] = useControllableState({
    value: controlledSnap,
    defaultValue: defaultSnapGrid,
  });

  const tensionScrub = useScrubDrag({
    value: tension,
    min: 10,
    max: 100,
    step: 2,
    onChange: setTension,
    onScrubSound: () => playSound('scrub'),
  });

  const radiusScrub = useScrubDrag({
    value: radiusVal,
    min: 0,
    max: 24,
    step: 2,
    onChange: setRadiusVal,
    onScrubSound: () => playSound('tick'),
  });

  useJuiceAgentNode(
    id,
    'ScrubPanel',
    { tension, radius: radiusVal, swatch, snapGrid },
    {
      setTension: (v: number) => setTension(Number(v)),
      setRadius: (v: number) => setRadiusVal(Number(v)),
      setSwatch: (s: string) => setSwatch(String(s)),
      toggleSnap: () => setSnapGrid((prev) => !prev),
    },
  );

  return (
    <div id={id} className="j-slab j-scrub-panel">
      <div className="j-scrub-rows">
        {/* Row 1: Spring Tension Scrub Slider */}
        <div
          ref={(el) => {
            tensionScrub.trackRef.current = el;
          }}
          className="j-scrub-row"
          data-kind="slider"
          aria-label="Spring Tension"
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
          <span className="j-scrub-value">{tension}%</span>
        </div>

        {/* Row 2: Corner Radius Scrub Slider */}
        <div
          ref={(el) => {
            radiusScrub.trackRef.current = el;
          }}
          className="j-scrub-row"
          data-kind="slider"
          aria-label="Corner Radius"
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
          <span className="j-scrub-value">{radiusVal}px</span>
        </div>

        {/* Row 3: Accent Swatch Selector */}
        <div className="j-scrub-row" style={{ cursor: 'default' }}>
          <span className="j-scrub-label">Signal</span>
          <div className="j-swatch-group" role="radiogroup" aria-label="Signal color">
            {ACCENT_SWATCHES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={swatch === s.id}
                aria-label={s.label}
                data-active={swatch === s.id ? 'true' : undefined}
                className="j-swatch-dot"
                style={{ background: s.color }}
                onClick={() => {
                  playSound('pop');
                  setSwatch(s.id);
                }}
              />
            ))}
          </div>
        </div>

        {/* Row 4: Optical Grid Snap Switch */}
        <div
          className="j-scrub-row"
          onClick={() => {
            const next = !snapGrid;
            playSound(next ? 'latch' : 'tap');
            setSnapGrid(next);
          }}
        >
          <span className="j-scrub-label">Optical Snap</span>
          <div style={{ marginLeft: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <Switch
              aria-label="Optical Snap"
              checked={snapGrid}
              onChange={(v) => setSnapGrid(v)}
            />
          </div>
        </div>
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
  confirmedLabel = 'Production deployed · v2.4.0',
  confirmed: controlledConfirmed,
  defaultConfirmed = false,
  onConfirmChange,
}: {
  id?: string;
  label?: string;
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
  const [dragProgress, setDragProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const thumbRef = useRef<HTMLButtonElement>(null);
  const pointer = useRef<{ id: number; start: number } | null>(null);
  const suppressClick = useRef(false);
  const [geometry, setGeometry] = useState({ travel: 0, inset: 0, thumb: 0 });

  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const measure = () => {
      const css = getComputedStyle(track);
      const inset = parseFloat(css.paddingLeft) || 0;
      const travel = Math.max(0, track.clientWidth - inset - (parseFloat(css.paddingRight) || 0) - thumb.offsetWidth);
      setGeometry({ travel, inset, thumb: thumb.offsetWidth });
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : undefined;
    observer?.observe(track);
    observer?.observe(thumb);
    return () => observer?.disconnect();
  }, []);

  const effectiveProgress = confirmed ? 1 : dragProgress;

  const commitConfirm = () => {
    setConfirmed(true);
    setDragProgress(0);
    setDragging(false);
    playSound('landed');
  };

  const resetConfirm = () => {
    setConfirmed(false);
    setDragProgress(0);
    playSound('tap');
  };

  useJuiceAgentNode(
    id,
    'SlideConfirm',
    { confirmed, progress: effectiveProgress },
    {
      confirm: commitConfirm,
      reset: resetConfirm,
    },
  );

  const jm = useJuiceMotion();
  const x = effectiveProgress * geometry.travel;
  const fill = geometry.inset + geometry.thumb + x;

  return (
    <div id={id} className="j-slab j-slide-wrap" style={{ maxWidth: '100%' }}>
      <div
        ref={trackRef}
        dir="ltr"
        className="j-slide-track"
        data-confirmed={confirmed ? 'true' : 'false'}
      >
        <jm.adapter.div
          className="j-slide-progress"
          initial={false}
          animate={{ width: fill }}
          transition={dragging ? { duration: 0 } : jm.spring('bouncy')}
        />
        <div
          className="j-slide-label"
          style={{ opacity: confirmed ? 1 : Math.max(0.2, 1 - dragProgress * 1.15) }}
        >
          {confirmed ? confirmedLabel : label}
        </div>
        <jm.adapter.button
          ref={thumbRef}
          type="button"
          className="j-slide-thumb"
          data-dragging={dragging ? 'true' : undefined}
          aria-label={confirmed ? 'Reset deployment' : label}
          initial={false}
          animate={{ x }}
          transition={dragging ? { duration: 0 } : jm.spring('bouncy')}
          style={{ transitionProperty: 'background-color, box-shadow' }}
          onClick={() => {
            if (confirmed && !suppressClick.current) resetConfirm();
            suppressClick.current = false;
          }}
          onKeyDown={(e: ReactKeyboardEvent<HTMLButtonElement>) => {
            if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && !confirmed) {
              e.preventDefault();
              commitConfirm();
            } else if ((e.key === 'Escape' || e.key === 'ArrowLeft') && confirmed) {
              e.preventDefault();
              resetConfirm();
            }
          }}
          onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
            if (!e.isPrimary || e.button !== 0) return;
            suppressClick.current = false;
            if (confirmed) return;
            pointer.current = { id: e.pointerId, start: e.clientX - x };
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            playSound('lift');
          }}
          onPointerMove={(e: ReactPointerEvent<HTMLButtonElement>) => {
            const drag = pointer.current;
            if (!drag || e.pointerId !== drag.id || confirmed || !geometry.travel) return;
            const progress = Math.min(1, Math.max(0, (e.clientX - drag.start) / geometry.travel));
            setDragProgress(progress);
            if (progress >= 0.92) {
              suppressClick.current = true;
              pointer.current = null;
              commitConfirm();
            }
          }}
          onLostPointerCapture={() => {
            pointer.current = null;
            setDragging(false);
            setDragProgress(0);
          }}
          onPointerUp={() => {
            if (!dragging) return;
            setDragging(false);
            if (!confirmed) {
              if (dragProgress >= 0.85) {
                suppressClick.current = true;
                commitConfirm();
              } else {
                playSound('drop');
                setDragProgress(0);
              }
            }
          }}
        >
          {confirmed ? <Check size={17} /> : <ArrowRight size={17} />}
        </jm.adapter.button>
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

  const cycleMode = (next: IslandMode) => {
    playSound(next === 'expanded' ? 'pop' : 'tap');
    setMode(next);
  };

  useJuiceAgentNode(id, 'DynamicIsland', { mode }, { setMode: (m: IslandMode) => cycleMode(m) });

  // Non-zero base heights so static screenshots / storyboards at t=0 look energetic
  const barHeights = [7, 13, 9, 15, 11, 6];
  const jm = useJuiceMotion();
  const IslandShell = jm.adapter ? jm.adapter.div : 'div';
  const IslandPresence = jm.adapter?.AnimatePresence;
  const MotionDiv = jm.adapter?.div;

  const islandContent = (
    <>
      {mode === 'compact' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 500 }}>
            <span className="j-status-dot" data-tone="ok" />
            <span>Agent Ready</span>
          </span>
          <span style={{ color: 'var(--juice-mute)', fontVariantNumeric: 'tabular-nums', fontSize: 12 }}>00:42</span>
        </div>
      )}

      {mode === 'active' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
            <Mic size={14} style={{ color: 'var(--juice-ok)' }} />
            <span>Voice Review</span>
          </span>
          <div className="j-wave-bars" aria-hidden="true">
            {barHeights.map((h, i) => (
              <span
                key={i}
                className="j-wave-bar"
                style={{ height: `${h}px`, animationDelay: `${i * 110}ms` }}
              />
            ))}
          </div>
        </div>
      )}

      {mode === 'expanded' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: 'color-mix(in srgb, var(--juice-ok) 15%, var(--fill-slab))',
                  color: 'var(--juice-ok)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Volume2 size={15} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Live Design Walkthrough</div>
                <div style={{ fontSize: 11.5, color: 'var(--juice-mute)' }}>Step 3 of 5 · Syncing feedback</div>
              </div>
            </div>
            <div className="j-wave-bars" aria-hidden="true">
              {barHeights.map((h, i) => (
                <span
                  key={i}
                  className="j-wave-bar"
                  style={{ height: `${h}px`, animationDelay: `${i * 110}ms` }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="j-chip"
              style={{ flex: 1, height: 32, justifyContent: 'center' }}
              onClick={(e) => {
                e.stopPropagation();
                cycleMode('compact');
              }}
            >
              Minimize
            </button>
            <button
              type="button"
              className="j-chip"
              style={{
                flex: 1,
                height: 32,
                justifyContent: 'center',
                background: 'var(--fill-on)',
                color: 'var(--fill-slab)',
              }}
              onClick={(e) => {
                e.stopPropagation();
                playSound('paid');
                cycleMode('active');
              }}
            >
              Approve Step
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div id={id} className="j-island-stage">
      <div className="j-island-well">
        <IslandShell
          className="j-island"
          data-mode={mode}
          {...(jm.adapter ? { layout: jm.active, transition: jm.spring('fluid') } : {})}
          onClick={() => {
            if (mode === 'compact') cycleMode('active');
            else if (mode === 'active') cycleMode('expanded');
          }}
        >
          {IslandPresence && MotionDiv ? (
            <IslandPresence mode="popLayout" initial={false}>
              <MotionDiv
                key={mode}
                initial={jm.active ? { opacity: 0, scale: 0.97 } : false}
                animate={{ opacity: 1, scale: 1 }}
                exit={jm.active ? { opacity: 0, scale: 0.97 } : undefined}
                transition={{ duration: jm.active ? 0.18 : 0, ease: [0.22, 1, 0.36, 1] }}
              >
                {islandContent}
              </MotionDiv>
            </IslandPresence>
          ) : (
            islandContent
          )}
        </IslandShell>
      </div>

      <SegmentedControl
        options={[
          { value: 'compact', label: 'Compact' },
          { value: 'active', label: 'Active' },
          { value: 'expanded', label: 'Expanded' },
        ]}
        value={mode}
        onChange={cycleMode}
      />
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
  const [savedNotice, setSavedNotice] = useState(false);

  const toggle = () => {
    const next = !opened;
    playSound(next ? 'pop' : 'tap');
    setOpened(next);
  };

  useJuiceAgentNode(
    id,
    'MorphCard',
    { opened, limit },
    {
      open: () => setOpened(true),
      close: () => setOpened(false),
      toggle,
      setLimit: (v: number) => setLimit(Number(v)),
    },
  );

  const jm = useJuiceMotion();
  const MorphShell = jm.adapter ? jm.adapter.div : 'div';
  const MorphPresence = jm.adapter?.AnimatePresence;
  const MotionDiv = jm.adapter?.div;

  return (
    <MorphShell
      id={id}
      className="j-slab j-morph-card"
      data-opened={opened ? 'true' : 'false'}
      {...(jm.adapter ? { layout: jm.active, transition: jm.spring('fluid') } : {})}
    >
      <button
        type="button"
        className="j-morph-summary"
        aria-expanded={opened}
        onClick={toggle}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'var(--juice-w12)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Zap size={15} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.01em' }}>Spend Cap · Edge Workers</div>
            <div style={{ fontSize: 12, color: 'var(--juice-mute)' }}>
              {savedNotice ? 'Updated just now' : 'Click to morph inline inspector'}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Badge tone="signal">
            <RollingNumber value={limit} prefix="$" />
          </Badge>
          <ChevronDown
            size={15}
            style={{
              color: 'var(--juice-mute)',
              transform: opened ? 'rotate(180deg)' : 'none',
              transition: 'transform 200ms var(--juice-out)',
            }}
          />
        </div>
      </button>

      {(() => {
        const detailBody = (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ color: 'var(--juice-mute)' }}>Monthly Hard Limit</span>
              <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>${limit} / mo</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1000, 2500, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="j-chip"
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    background: limit === preset ? 'var(--fill-on)' : 'var(--juice-w6)',
                    color: limit === preset ? 'var(--fill-slab)' : 'var(--juice-soft)',
                  }}
                  onClick={() => {
                    playSound('tick');
                    setLimit(preset);
                  }}
                >
                  ${preset}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 2 }}>
              <button
                type="button"
                className="j-chip"
                onClick={() => {
                  playSound('paid');
                  setSavedNotice(true);
                  setOpened(false);
                }}
                style={{
                  background: 'var(--fill-on)',
                  color: 'var(--fill-slab)',
                  padding: '0 12px',
                }}
              >
                <Check size={13} />
                <span>Apply Cap</span>
              </button>
            </div>
          </>
        );
        if (MorphPresence && MotionDiv) {
          return (
            <MorphPresence initial={false}>
              {opened && (
                <MotionDiv
                  key="morph-detail"
                  initial={jm.active ? { height: 0, opacity: 0 } : false}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={jm.active ? { height: 0, opacity: 0 } : undefined}
                  transition={jm.spring('fluid')}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="j-morph-detail" style={{ animation: 'none' }}>
                    {detailBody}
                  </div>
                </MotionDiv>
              )}
            </MorphPresence>
          );
        }
        return opened ? <div className="j-morph-detail">{detailBody}</div> : null;
      })()}
    </MorphShell>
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
    if (m !== month) {
      playSound('tick');
      setMonth(m);
    }
  };

  useJuiceAgentNode(id, 'MetricRibbon', { month, value: current.value }, { selectMonth });

  return (
    <div id={id} className="j-slab j-metric-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--juice-mute)', marginBottom: 3 }}>
            Net Recurring Volume · {current.key}
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.03em' }}>
            <RollingNumber value={current.value} prefix="$" />
          </div>
        </div>
        <Badge tone="ok">{current.delta}</Badge>
      </div>

      <div className="j-metric-bars" role="tablist" aria-label="Monthly volume">
        {DEFAULT_SERIES.map((item) => {
          const active = item.key === current.key;
          const heightPct = Math.round((item.value / maxVal) * 100);
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              data-active={active ? 'true' : undefined}
              className="j-metric-bar-btn"
              onPointerEnter={() => selectMonth(item.key)}
              onClick={() => selectMonth(item.key)}
            >
              <span className="j-metric-bar-fill" style={{ height: `${heightPct}%` }} />
              <span className="j-metric-bar-label">{item.key}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Composer (Prompt Kit + Bencho AiChatInput Multi-Modal Agent Composer)
// ---------------------------------------------------------------------------

export function Composer({
  id = 'ai-composer',
  value: controlledValue,
  defaultValue = 'Refactor the checkout drawer into an inline morph card',
  model: controlledModel,
  defaultModel = 'Frontier Pro',
  onSend,
}: {
  id?: string;
  value?: string;
  defaultValue?: string;
  model?: string;
  defaultModel?: string;
  onSend?: (prompt: string) => void;
}) {
  const { playSound } = useJuice();
  const [text, setText] = useControllableState({
    value: controlledValue,
    defaultValue,
  });
  const [model, setModel] = useControllableState({
    value: controlledModel,
    defaultValue: defaultModel,
  });
  const [sentCount, setSentCount] = useState(0);
  const [attached, setAttached] = useState(true);

  const models = ['Frontier Pro', 'Fast Vision', 'Compact Edge'];
  const cycleModel = () => {
    const next = models[(models.indexOf(model) + 1) % models.length]!;
    playSound('tap');
    setModel(next);
  };

  const submit = () => {
    if (!text.trim()) return;
    playSound('pop');
    setSentCount((c) => c + 1);
    onSend?.(text);
  };

  useJuiceAgentNode(
    id,
    'Composer',
    { text, model, attached, sentCount },
    {
      type: (v: string) => setText(String(v)),
      cycleModel,
      submit,
    },
  );

  return (
    <div id={id} className="j-slab j-composer">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div className="j-composer-chips">
          {attached && (
            <button
              type="button"
              className="j-chip"
              onClick={() => {
                playSound('tap');
                setAttached(false);
              }}
            >
              <FileCode2 size={13} />
              <span>CheckoutDrawer.tsx</span>
              <X size={11} style={{ opacity: 0.6 }} />
            </button>
          )}
          {!attached && (
            <button
              type="button"
              className="j-chip"
              onClick={() => {
                playSound('tap');
                setAttached(true);
              }}
            >
              <Paperclip size={12} />
              <span>Attach context</span>
            </button>
          )}
        </div>
        <Badge tone={sentCount > 0 ? 'ok' : 'neutral'}>
          {sentCount > 0 ? `Dispatched #${sentCount}` : '18% ctx'}
        </Badge>
      </div>

      <textarea
        aria-label="Agent Prompt"
        className="j-composer-textarea"
        value={text}
        placeholder="Ask agent to build or refine UI…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            submit();
          }
        }}
      />

      <div className="j-composer-footer">
        <div className="j-composer-chips">
          <button type="button" className="j-chip" onClick={cycleModel}>
            <span className="j-status-dot" data-tone="ok" />
            <span>{model}</span>
          </button>
          <button
            type="button"
            className="j-chip"
            onClick={() => {
              playSound('tap');
              setText('Add concentric 20px -> 14px radii and Web Audio tap feedback');
            }}
          >
            <span>+ Polish tokens</span>
          </button>
        </div>

        <button
          type="button"
          className="j-send-circle"
          aria-label="Send prompt"
          disabled={!text.trim()}
          onClick={submit}
        >
          <ArrowUp size={15} />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. ThinkingMorph (Prompt-Kit Style Reasoning Bar -> Steps -> Artifact)
// ---------------------------------------------------------------------------

export function ThinkingMorph({
  id = 'thinking-morph',
  step: controlledStep,
  defaultStep = 2,
}: {
  id?: string;
  step?: number;
  defaultStep?: number;
}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const [step, setStep] = useControllableState({
    value: controlledStep,
    defaultValue: defaultStep,
  });
  const [expanded, setExpanded] = useState(true);

  const nextStep = () => {
    const next = (step + 1) % 3;
    playSound(next === 2 ? 'paid' : 'tap');
    setStep(next);
  };

  useJuiceAgentNode(id, 'ThinkingMorph', { step, expanded }, { nextStep, setStep: (s: number) => setStep(Number(s)) });

  return (
    <div id={id} className="j-slab j-thinking-card">
      <button
        type="button"
        className="j-thinking-header"
        onClick={() => {
          playSound('tap');
          setExpanded((e) => !e);
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span
            className="j-status-dot"
            data-tone={step === 2 ? 'ok' : 'signal'}
            data-pulse={step < 2 ? 'true' : undefined}
          />
          <span className={step < 2 ? 'j-text-shimmer' : undefined}>
            {step === 0 && 'Analyzing layout hierarchy…'}
            {step === 1 && 'Applying concentric 14px row tokens…'}
            {step === 2 && 'Thought for 3.2s · 2 steps completed'}
          </span>
        </span>
        <ChevronRight
          size={14}
          style={{
            color: 'var(--juice-mute)',
            transform: expanded ? 'rotate(90deg)' : 'none',
            transition: 'transform 180ms var(--juice-out)',
          }}
        />
      </button>

      <jm.adapter.AnimatePresence initial={false}>
        {expanded && (
          <jm.adapter.div
            key="thinking-steps"
            initial={jm.active ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={jm.active ? { height: 0, opacity: 0 } : undefined}
            transition={jm.spring('fluid')}
            style={{ overflow: 'hidden' }}
          >
            <div className="j-thinking-steps">
              <div className="j-thinking-step" data-status={step === 0 ? 'running' : 'done'}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <Check size={12} style={{ color: 'var(--juice-mute)' }} />
                  <span>Inspect token contrast ramp</span>
                </span>
                <Kbd>12ms</Kbd>
              </div>
              <div className="j-thinking-step" data-status={step === 1 ? 'running' : 'done'}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <Terminal size={12} style={{ color: 'var(--juice-mute)' }} />
                  <span>Write concentric 14px row styles</span>
                </span>
                <Kbd>{step >= 1 ? '28ms' : 'Wait'}</Kbd>
              </div>
            </div>
          </jm.adapter.div>
        )}
      </jm.adapter.AnimatePresence>

      <div style={{ minHeight: 52, display: 'flex', alignItems: 'center' }}>
        {step === 2 ? (
          <div className="j-artifact-pill" style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <FileCode2 size={15} style={{ color: 'var(--juice-soft)' }} />
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, fontFamily: 'var(--juice-font-mono)' }}>juice-tokens.css</div>
                <div style={{ fontSize: 11.5, color: 'var(--juice-mute)' }}>v2 · Ready for stage</div>
              </div>
            </div>
            <button type="button" className="j-chip" onClick={nextStep}>
              Replay
            </button>
          </div>
        ) : (
          <button type="button" className="j-chip" style={{ width: '100%', height: 36, justifyContent: 'center' }} onClick={nextStep}>
            Advance Agent Step ({step + 1}/3) →
          </button>
        )}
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
  const list = useRef<HTMLDivElement>(null);
  const { onKeyDown } = useRovingFocus({
    items: ids, active: currentActive ?? '', onSelect: next => {
      setActiveId(next);
      list.current?.ownerDocument.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' });
    },
  });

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
    search: (q: string) => setQuery(String(q)), execute: (commandId?: string) => execute(commandId ?? currentActive), undo,
  });
  return (
    <div id={id} className="j-slab j-cmd">
      <div className="j-cmd-input-row">
        <Search size={14} aria-hidden="true" />
        <input type="text" aria-label="Filter commands" role="combobox" aria-expanded="true"
          aria-controls={id + '-list'} aria-activedescendant={currentActive ? id + '-' + currentActive : undefined}
          className="j-cmd-input" placeholder="Search commands…" value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            onKeyDown(event);
            if (event.key === 'Enter' && currentActive) {
              event.preventDefault();
              execute(currentActive);
            }
          }}
        />
      </div>
      <div ref={list} id={id + '-list'} className="j-cmd-list" role="listbox" aria-label="Commands"
        style={{ maxHeight: 264, overflowY: 'auto' }}>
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
      </div>
      <div className="j-cmd-input-row" style={{ minHeight: 36, justifyContent: 'space-between', fontSize: 12 }}>
        {lastExecuted ? (
          <>
            <span role="status" style={{ color: 'var(--fill-on)' }}>Ran: {lastExecuted.label}</span>
            <button type="button" className="j-chip" onClick={undo}>Undo</button>
          </>
        ) : (
          <span style={{ color: 'var(--juice-mute)' }}>Use ↑↓ and Enter to run</span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 11. ToastStack (Emil Kowalski / Sonner Z-Axis Layered Stack with Undo)
// ---------------------------------------------------------------------------

type ToastEntry = { id: string; title: string; detail: string };

const INITIAL_TOASTS: ToastEntry[] = [
  { id: 't1', title: 'Theme tokens synced', detail: '6 color-mix steps active' },
  { id: 't2', title: 'Voice synthesis cached', detail: '12 procedural cues ready' },
  { id: 't3', title: 'Branch archived', detail: 'feat/concentric-slab' },
];

export function ToastStack({ id = 'toast-stack' }: { id?: string }) {
  const { playSound } = useJuice();
  const [toasts, setToasts] = useState<ToastEntry[]>(INITIAL_TOASTS);
  const [expanded, setExpanded] = useState(false);
  const counterRef = useRef(4);

  const pushToast = () => {
    const n = counterRef.current++;
    playSound('pop');
    setToasts((prev) => [
      ...prev.slice(-2),
      {
        id: `t${n}`,
        title: `Snapshot #${n} exported`,
        detail: 'Deterministic frame verified',
      },
    ]);
  };

  const undoTop = () => {
    playSound('tap');
    if (toasts.length <= 1) {
      setToasts(INITIAL_TOASTS);
    } else {
      setToasts((prev) => prev.slice(0, -1));
    }
  };

  useJuiceAgentNode(id, 'ToastStack', { count: toasts.length, expanded }, { pushToast, undoTop, setExpanded });

  const jm = useJuiceMotion();
  const ToastPresence = jm.adapter?.AnimatePresence;
  const ToastMotionDiv = jm.adapter?.div;

  const toastNodes = toasts.map((t, idx) => {
    const depth = toasts.length - 1 - idx; // 0 = front
    const yOffset = expanded ? depth * -46 : depth * -10;
    const scale = expanded ? 1 : 1 - depth * 0.045;
    const opacity = depth > 2 ? 0 : 1 - depth * 0.18;
    const content = (
      <>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{t.title}</div>
          <div style={{ fontSize: 11.5, color: 'var(--juice-mute)' }}>{t.detail}</div>
        </div>
        {depth === 0 && (
          <button type="button" className="j-chip" onClick={undoTop}>
            <Undo2 size={12} />
            <span>Undo</span>
          </button>
        )}
      </>
    );

    if (ToastMotionDiv) {
      return (
        <ToastMotionDiv
          key={t.id}
          className="j-toast-item"
          initial={jm.active ? { opacity: 0, y: 18, scale: 0.94 } : false}
          animate={{ opacity, y: yOffset, scale }}
          exit={jm.active ? { opacity: 0, y: -12, scale: 0.94 } : undefined}
          transition={jm.spring('bouncy')}
          style={{ zIndex: idx + 1, transition: 'box-shadow 180ms var(--juice-out)' }}
        >
          {content}
        </ToastMotionDiv>
      );
    }

    return (
      <div
        key={t.id}
        className="j-toast-item"
        style={{
          zIndex: idx + 1,
          transform: `translateY(${yOffset}px) scale(${scale})`,
          opacity,
        }}
      >
        {content}
      </div>
    );
  });

  return (
    <div id={id} className="j-toast-stage">
      <div
        className="j-toast-stack"
        onPointerEnter={() => setExpanded(true)}
        onPointerLeave={() => setExpanded(false)}
      >
        {ToastPresence ? <ToastPresence initial={false}>{toastNodes}</ToastPresence> : toastNodes}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className="j-chip" onClick={pushToast}>
          + Trigger Event Toast
        </button>
        <button
          type="button"
          className="j-chip"
          onClick={() => {
            playSound('tap');
            setExpanded((e) => !e);
          }}
        >
          {expanded ? 'Collapse Stack' : 'Fan Out (Hover)'}
        </button>
      </div>
    </div>
  );
}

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
  const [split, setSplit] = useControllableState({
    value: controlledSplit,
    defaultValue: defaultSplit,
  });

  const scrub = useScrubDrag({
    value: split,
    min: 12,
    max: 88,
    step: 2,
    onChange: setSplit,
    onScrubSound: () => playSound('scrub'),
  });

  useJuiceAgentNode(id, 'SplitCompare', { split }, { setSplit: (v: number) => setSplit(Number(v)) });

  return (
    <div id={id} className="j-slab j-split-card">
      <div
        ref={(el) => {
          scrub.trackRef.current = el;
        }}
        className="j-split-viewport"
        aria-label="Before and after UI craft comparison"
        {...scrub.scrubProps}
      >
        {/* Right / Base Layer: Juice Concentric Craft */}
        <div
          className="j-split-pane"
          style={{
            background: 'var(--fill-slab)',
            color: 'var(--fill-on)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Badge tone="neutral">Legacy Wireframe</Badge>
            <Badge tone="ok">Juice Concentric</Badge>
          </div>
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: 'var(--juice-w6)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 500 }}>Zero-border tonal slab</span>
            <span style={{ fontSize: 14, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>99.4%</span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--juice-mute)', textAlign: 'right' }}>
            color-mix(in srgb, var(--fill-on) 6.5%, var(--fill-slab))
          </div>
        </div>

        {/* Left Clipped Layer: Legacy Dashed Wireframe */}
        <div
          className="j-split-pane"
          style={{
            clipPath: `inset(0 ${100 - scrub.percent}% 0 0)`,
            background: 'var(--juice-w12)',
            color: 'var(--fill-on)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Badge tone="neutral">Legacy Wireframe</Badge>
          </div>
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 4,
              border: '1.5px dashed var(--juice-faint)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 13 }}>Boxy 1px border card</span>
            <span style={{ fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>99.4%</span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--juice-mute)' }}>Drag handle to compare →</div>
        </div>

        <div className="j-split-divider" style={{ left: `${scrub.percent}%` }} />
        <div className="j-split-knob" style={{ left: `${scrub.percent}%` }}>
          <MoveHorizontal size={14} />
        </div>
      </div>
    </div>
  );
}
