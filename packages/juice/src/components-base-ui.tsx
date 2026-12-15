"use client";
import {
  Fragment,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type FieldsetHTMLAttributes,
  type FormEvent,
  type FormHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react';
import { clsx } from 'clsx';
import {
  Check,
  ExternalLink,
  Minus,
  MoveHorizontal,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  useControllableState,
  useJuice,
  useJuiceAgentNode,
  useIsomorphicLayoutEffect,
  useJuiceMotion,
  useJuiceMotionEnabled,
  useRovingFocus,
  useScrubDrag,
} from './behaviors.tsx';
import {
  Badge,
  Checkbox,
  Kbd,
  RollingNumber,
  SegmentedControl,
} from './components.tsx';

import { JuicePortal } from './components-composable.tsx';
import { floatingEntrance, floatingRest, placeFloating } from './components-portal-floating.tsx';
import { inertValue } from './react-compat.ts';
import { juiceTiming } from './motion-tokens.ts';
import { pressEvents } from './press.ts';

// ---------------------------------------------------------------------------
// Shared Layout Helpers (320px Concentric Slab Geometry: 20px -> 14px -> 10px)
// ---------------------------------------------------------------------------

const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

const betweenStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
};

const surfaceStyle: CSSProperties = {
  borderRadius: 'var(--juice-r-inner-card)',
  background: 'var(--juice-w6)',
  padding: '9px 10px',
  display: 'flex',
  flexDirection: 'column',
  gap: 7,
};

function clampSnap(raw: number, min: number, max: number, step: number, decimals = 4): number {
  if (!Number.isFinite(raw)) return min;
  const bounded = Math.min(max, Math.max(min, raw));
  const snapped = Math.round((bounded - min) / step) * step + min;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
}

// ---------------------------------------------------------------------------
// 0. Base UI Compound Primitives: Form, Fieldset, Field, Meter, Progress,
//    Autocomplete, CheckboxGroup, ScrubNumberField, PreviewCard
// ---------------------------------------------------------------------------

type FormContextValue = {
  errors: Record<string, string | undefined>;
  clearError: (name: string) => void;
};

const FormContext = createContext<FormContextValue | null>(null);

export type FormProps = FormHTMLAttributes<HTMLFormElement> & {
  errors?: Record<string, string | undefined>;
  onClearErrors?: (next: Record<string, string | undefined>) => void;
};

export function Form({
  errors = {},
  onClearErrors,
  children,
  noValidate = true,
  onSubmit,
  ...rest
}: FormProps) {
  const form = useRef<HTMLFormElement>(null);
  const [submission, setSubmission] = useState(0);
  const focusPending = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (!focusPending.current) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)');
    if (invalid) {
      invalid.focus();
      focusPending.current = false;
    }
  }, [errors, submission]);
  const clearError = useCallback(
    (name: string) => {
      if (!onClearErrors || !errors[name]) return;
      const next = { ...errors };
      delete next[name];
      onClearErrors(next);
    },
    [errors, onClearErrors],
  );

  const ctx = useMemo<FormContextValue>(() => ({ errors, clearError }), [errors, clearError]);

  return (
    <FormContext.Provider value={ctx}>
      <form noValidate={noValidate} {...rest}
        onChangeCapture={(event) => { focusPending.current = false; rest.onChangeCapture?.(event); }}
        onSubmit={(event) => {
          form.current = event.currentTarget;
          focusPending.current = true;
          onSubmit?.(event);
          setSubmission((count) => count + 1);
        }}>
        {children}
      </form>
    </FormContext.Provider>
  );
}

type FieldsetContextValue = {
  legendId: string;
  disabled: boolean;
  setLabelledBy: (id: string | undefined) => void;
};

const FieldsetContext = createContext<FieldsetContextValue | null>(null);

function FieldsetRoot({
  disabled = false,
  className,
  style,
  children,
  ...rest
}: FieldsetHTMLAttributes<HTMLFieldSetElement>) {
  const legendId = useId();
  const [labelledBy, setLabelledBy] = useState<string>();

  const ctx = useMemo<FieldsetContextValue>(
    () => ({ legendId, disabled, setLabelledBy }),
    [legendId, disabled],
  );

  return (
    <FieldsetContext.Provider value={ctx}>
      <fieldset
        {...rest}
        disabled={disabled}
        aria-labelledby={rest['aria-labelledby'] ?? labelledBy}
        data-disabled={disabled ? 'true' : undefined}
        className={className}
        style={{
          border: 0,
          margin: 0,
          padding: 0,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          ...style,
        }}
      >
        {children}
      </fieldset>
    </FieldsetContext.Provider>
  );
}

function FieldsetLegend({
  id,
  className,
  style,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  const ctx = useContext(FieldsetContext);
  const legendId = id ?? ctx?.legendId;
  const setLabelledBy = ctx?.setLabelledBy;
  useIsomorphicLayoutEffect(() => {
    setLabelledBy?.(legendId);
    return () => setLabelledBy?.(undefined);
  }, [legendId, setLabelledBy]);

  return (
    <div
      {...rest}
      id={id ?? ctx?.legendId}
      data-disabled={ctx?.disabled ? 'true' : undefined}
      className={className}
      style={{
        fontSize: '0.9375rem',
        fontWeight: 625,
        letterSpacing: '-0.016em',
        ...betweenStyle,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export const Fieldset = {
  Root: FieldsetRoot,
  Legend: FieldsetLegend,
};

type FieldContextValue = {
  name?: string;
  controlId: string;
  descriptionId: string;
  errorId: string;
  describedBy?: string;
  invalid: boolean;
  dirty: boolean;
  touched: boolean;
  disabled: boolean;
  resolvedError?: string;
  setDescription: (id: string | undefined) => void;
  setError: (id: string | undefined) => void;
  setControl: (id: string | undefined) => void;
  labelledControl: string;
  notifyChange: () => void;
};

const FieldContext = createContext<FieldContextValue | null>(null);

function FieldRoot({
  name,
  invalid: invalidProp,
  dirty = false,
  touched = false,
  disabled: disabledProp = false,
  error,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  name?: string;
  invalid?: boolean;
  dirty?: boolean;
  touched?: boolean;
  disabled?: boolean;
  error?: string;
}) {
  const formCtx = useContext(FormContext);
  const fieldsetCtx = useContext(FieldsetContext);
  const controlId = useId();
  const descriptionId = `${controlId}-description`;
  const errorId = `${controlId}-error`;
  const [description, setDescription] = useState<string>();
  const [errorElement, setError] = useState<string>();
  const [control, setControl] = useState<string>();

  const formError = name ? formCtx?.errors[name] : undefined;
  const resolvedError = error ?? formError;
  const invalid = Boolean(invalidProp || resolvedError);
  const disabled = Boolean(disabledProp || fieldsetCtx?.disabled);
  const describedBy = clsx(description, errorElement) || undefined;

  const notifyChange = useCallback(() => {
    if (name) formCtx?.clearError(name);
  }, [formCtx, name]);

  const ctx = useMemo<FieldContextValue>(
    () => ({
      name,
      controlId,
      descriptionId,
      errorId,
      describedBy,
      invalid,
      dirty,
      touched,
      disabled,
      resolvedError,
      setDescription, setError, setControl, labelledControl: control ?? controlId,
      notifyChange,
    }),
    [
      name,
      controlId,
      descriptionId,
      errorId,
      describedBy,
      invalid,
      dirty,
      touched,
      disabled,
      resolvedError,
      control,
      notifyChange,
    ],
  );

  return (
    <FieldContext.Provider value={ctx}>
      <div
        {...rest}
        className={clsx('j-field', className)}
        data-invalid={invalid ? 'true' : undefined}
        data-dirty={dirty ? 'true' : undefined}
        data-touched={touched ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
      >
        {children}
      </div>
    </FieldContext.Provider>
  );
}

function FieldLabel({
  htmlFor,
  className,
  children,
  ...rest
}: LabelHTMLAttributes<HTMLLabelElement>) {
  const ctx = useContext(FieldContext);
  return (
    <label
      {...rest}
      htmlFor={htmlFor ?? ctx?.labelledControl}
      className={className}
      data-invalid={ctx?.invalid ? 'true' : undefined}
      data-dirty={ctx?.dirty ? 'true' : undefined}
      data-touched={ctx?.touched ? 'true' : undefined}
      data-disabled={ctx?.disabled ? 'true' : undefined}
    >
      {children}
    </label>
  );
}

function FieldControl({
  id,
  name,
  disabled,
  className,
  onChange,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  const ctx = useContext(FieldContext);
  const isDisabled = disabled ?? ctx?.disabled;
  const setControl = ctx?.setControl;
  useIsomorphicLayoutEffect(() => {
    setControl?.(id);
    return () => setControl?.(undefined);
  }, [id, setControl]);
  const describedBy = clsx(rest['aria-describedby'], ctx?.describedBy) || undefined;

  return (
    <input
      {...rest}
      id={id ?? ctx?.controlId}
      name={name ?? ctx?.name}
      disabled={isDisabled}
      className={clsx('j-input-el', className)}
      aria-invalid={rest['aria-invalid'] ?? (ctx?.invalid ? true : undefined)}
      aria-describedby={describedBy}
      data-invalid={ctx?.invalid ? 'true' : undefined}
      data-dirty={ctx?.dirty ? 'true' : undefined}
      data-touched={ctx?.touched ? 'true' : undefined}
      onChange={(event) => {
        ctx?.notifyChange();
        onChange?.(event);
      }}
    />
  );
}

function FieldDescription({
  id,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  const ctx = useContext(FieldContext);
  const descriptionId = id ?? ctx?.descriptionId;
  const setDescription = ctx?.setDescription;
  useIsomorphicLayoutEffect(() => {
    setDescription?.(descriptionId);
    return () => setDescription?.(undefined);
  }, [setDescription, descriptionId]);

  return (
    <div
      {...rest}
      id={id ?? ctx?.descriptionId}
      className={clsx('j-field-hint', className)}
      data-invalid={ctx?.invalid ? 'true' : undefined}
      data-dirty={ctx?.dirty ? 'true' : undefined}
      data-touched={ctx?.touched ? 'true' : undefined}
    >
      {children}
    </div>
  );
}

function FieldError({
  id,
  match,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  match?: boolean;
}) {
  const ctx = useContext(FieldContext);
  const jm = useJuiceMotion();
  const errorId = id ?? ctx?.errorId;
  const setError = ctx?.setError;
  const content = children ?? ctx?.resolvedError;
  const visible = match ?? Boolean(ctx?.invalid && content);

  useIsomorphicLayoutEffect(() => {
    setError?.(visible ? errorId : undefined);
    return () => setError?.(undefined);
  }, [setError, visible, errorId]);

  return (
    <jm.adapter.AnimatePresence initial={false}>
      {visible && (
        <jm.adapter.div
          key="field-error"
          initial={jm.active ? { height: 0, opacity: 0 } : false}
          animate={{ height: 'auto', opacity: 1 }}
          exit={jm.active ? { height: 0, opacity: 0 } : undefined}
          transition={jm.spring('fluid')}
          style={{ overflow: 'hidden' }}
        >
          <div
            {...rest}
            id={errorId}
            role="alert"
            aria-live="polite"
            className={clsx('j-field-error', className)}
            data-invalid="true"
          >
            {content}
          </div>
        </jm.adapter.div>
      )}
    </jm.adapter.AnimatePresence>
  );
}

export const Field = {
  Root: FieldRoot,
  Label: FieldLabel,
  Control: FieldControl,
  Description: FieldDescription,
  Error: FieldError,
};

function rangeMetrics(value: number | null, min: number, max: number) {
  const low = Number.isFinite(min) ? min : 0;
  const high = Number.isFinite(max) ? Math.max(low, max) : Math.max(low, 100);
  const bounded = value !== null && Number.isFinite(value) ? Math.max(low, Math.min(value, high)) : low;
  return { low, high, bounded, percent: high > low ? 100 * (bounded - low) / (high - low) : 0 };
}

function GaugeFill({ percent, color }: { percent: number; color: string }) {
  const jm = useJuiceMotion();
  return <jm.adapter.div className="j-slider-fill" initial={false} animate={{ width: `${percent}%` }}
    transition={{ duration: jm.active ? 0.32 : 0, ease: [0.22, 1, 0.36, 1] }} style={{ insetInlineStart: 0, background: color }} />;
}

export function Meter({
  value,
  min = 0,
  max = 100,
  label,
  valueLabel,
}: {
  value: number;
  min?: number;
  max?: number;
  label: string;
  valueLabel?: string;
}) {
  const labelId = useId();
  const { low, high, bounded, percent: pct } = rangeMetrics(value, min, max);
  const tone: 'ok' | 'warn' | 'danger' = pct >= 90 ? 'danger' : pct >= 75 ? 'warn' : 'ok';
  const fillColor =
    tone === 'danger'
      ? 'var(--juice-danger)'
      : tone === 'warn'
        ? 'var(--juice-warn)'
        : 'var(--juice-ok)';
  const displayValue = valueLabel ?? `${Math.round(pct)}%`;

  return (
    <div className="j-field" data-status={tone}>
      <div className="j-field-label-row">
        <span id={labelId} style={{ color: 'var(--juice-soft)', fontWeight: 510 }}>
          {label}
        </span>
        <span style={{ font: 'var(--juice-type-item)', fontVariantNumeric: 'tabular-nums', color: 'var(--fill-on)' }}>
          {displayValue}
        </span>
      </div>
      <div
        role="meter"
        aria-labelledby={labelId}
        aria-valuemin={low}
        aria-valuemax={high}
        aria-valuenow={bounded}
        aria-valuetext={displayValue}
        data-status={tone}
        className="j-slider-rail"
        style={{ height: 7 }}
      >
        <GaugeFill percent={pct} color={fillColor} />
      </div>
    </div>
  );
}

export function Progress({
  value,
  min = 0,
  max = 100,
  label,
  valueLabel,
  compact = false,
  indeterminateLabel = 'In progress',
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  className,
  style,
}: {
  value: number | null;
  min?: number;
  max?: number;
  label?: string;
  compact?: boolean;
  indeterminateLabel?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  style?: CSSProperties;
  valueLabel?: string;
} & ({ label: string } | { 'aria-label': string } | { 'aria-labelledby': string } | { compact: true })) {
  const labelId = useId();
  const indeterminate = value === null || !Number.isFinite(value);
  const motionEnabled = useJuiceMotionEnabled();
  const { low, high, bounded, percent: pct } = rangeMetrics(value, min, max);
  const complete = !indeterminate && bounded >= high;
  const displayValue = indeterminate ? indeterminateLabel : (valueLabel ?? `${Math.round(pct)}%`);
  const visibleLabel = !compact && label && !ariaLabel ? labelId : undefined;
  const compactLabel = compact && !labelledBy ? label ?? 'Progress' : undefined;

  const track = (
    <div
      role="progressbar"
      aria-labelledby={labelledBy ?? visibleLabel}
      aria-label={ariaLabel ?? compactLabel}
      aria-valuemin={low}
      aria-valuemax={high}
      aria-valuenow={indeterminate ? undefined : bounded}
      aria-valuetext={displayValue}
      data-indeterminate={indeterminate ? 'true' : undefined}
      data-complete={complete ? 'true' : undefined}
      className={clsx('j-slider-rail', compact && className)}
      style={{ height: 7, ...(compact && style) }}
    >
      {indeterminate ? (
        <div className="j-skel-bar" style={{ width: '100%', height: '100%', borderRadius: 99, animation: motionEnabled ? undefined : 'none' }} />
      ) : (
        <GaugeFill percent={pct} color={complete ? 'var(--juice-ok)' : 'var(--juice-signal)'} />
      )}
    </div>
  );
  if (compact) return track;

  return (
    <div
      className={clsx('j-field', className)}
      style={style}
      data-indeterminate={indeterminate ? 'true' : undefined}
      data-complete={complete ? 'true' : undefined}
    >
      <div className="j-field-label-row">
        {label && (
          <span id={labelId} style={{ color: 'var(--juice-soft)', fontWeight: 510 }}>
            {label}
          </span>
        )}
        <span style={{ font: 'var(--juice-type-item)', fontVariantNumeric: 'tabular-nums', color: 'var(--fill-on)' }}>
          {displayValue}
        </span>
      </div>
      {track}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. FieldsetFormKit (id = 'fieldset-form-kit')
// ---------------------------------------------------------------------------

const INITIAL_SLUG = 'orders-api';
const INITIAL_ORIGIN = 'https://orders.example.com';

const SERVER_ERROR_PRESET: Record<string, string> = {
  slug: 'This route name is already taken. Choose another.',
  origin: 'The origin did not respond. Check the address.',
};

function validateRouteFields(slug: string, origin: string): Record<string, string | undefined> {
  const next: Record<string, string | undefined> = {};
  const trimmedSlug = slug.trim();
  const trimmedOrigin = origin.trim();

  if (trimmedSlug.length < 3 || !/^[a-z0-9-]+$/.test(trimmedSlug)) {
    next.slug = 'Use 3+ lowercase letters, digits, or hyphens.';
  }
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmedOrigin)) {
    next.origin = 'Origin must be a valid https:// endpoint URL.';
  }
  return next;
}

export function FieldsetFormKit({ id = 'fieldset-form-kit' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [slug, setSlug] = useState(INITIAL_SLUG);
  const [origin, setOrigin] = useState(INITIAL_ORIGIN);
  const [touched, setTouched] = useState<{ slug: boolean; origin: boolean }>({
    slug: false,
    origin: false,
  });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [status, setStatus] = useState<'idle' | 'submitted' | 'error'>('idle');

  const saveButton = useRef<HTMLButtonElement>(null);
  const dirtySlug = slug !== INITIAL_SLUG;
  const dirtyOrigin = origin !== INITIAL_ORIGIN;
  const errorEntries = Object.entries(errors).filter(
    (entry): entry is [string, string] => Boolean(entry[1]),
  );

  const submitValid = useCallback(() => {
    const validSlug =
      slug.trim().length >= 3 && /^[a-z0-9-]+$/.test(slug.trim()) ? slug.trim() : INITIAL_SLUG;
    const validOrigin = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(origin.trim())
      ? origin.trim()
      : INITIAL_ORIGIN;
    setSlug(validSlug);
    setOrigin(validOrigin);
    setTouched({ slug: true, origin: true });
    setErrors({});
    setStatus('submitted');
    playSound('paid');
  }, [origin, playSound, slug]);

  const injectError = useCallback(() => {
    setTouched({ slug: true, origin: true });
    setErrors({ ...SERVER_ERROR_PRESET });
    setStatus('error');
    playSound('deny');
  }, [playSound]);

  const clearErrors = useCallback(() => {
    setErrors({});
    setStatus('idle');
    playSound('tap');
  }, [playSound]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({ slug: true, origin: true });
    const schemaErrors = validateRouteFields(slug, origin);
    if (Object.keys(schemaErrors).length > 0) {
      setErrors(schemaErrors);
      setStatus('error');
      playSound('deny');
      return;
    }
    setErrors({});
    setStatus('submitted');
    playSound('paid');
  };

  useJuiceAgentNode(
    id,
    'FieldsetFormKit',
    {
      slug,
      origin,
      dirty: { slug: dirtySlug, origin: dirtyOrigin },
      touched,
      errors,
      errorCount: errorEntries.length,
      status,
    },
    { submitValid, injectError, clearErrors },
  );


  return (
    <div id={id} className="j-slab j-fnd-card">
      <Form errors={errors} onClearErrors={setErrors} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Fieldset.Root>
          <Fieldset.Legend style={{ padding: '1px 2px' }}>
            <span>API route</span>
            <Badge tone={errorEntries.length > 0 ? 'danger' : status === 'submitted' ? 'ok' : 'neutral'}>
              {errorEntries.length > 0
                ? `${errorEntries.length} ${errorEntries.length === 1 ? 'error' : 'errors'}`
                : status === 'submitted'
                  ? 'Saved'
                  : 'Ready'}
            </Badge>
          </Fieldset.Legend>

          <Field.Root name="slug" dirty={dirtySlug} touched={touched.slug}>
            <div className="j-field-label-row">
              <Field.Label>Route name</Field.Label>
            </div>
            <div className="j-input-box" data-invalid={errors.slug ? 'true' : undefined}>
              <Field.Control
                value={slug}
                placeholder="orders-api"
                spellCheck={false}
                onBlur={() => setTouched((prev) => ({ ...prev, slug: true }))}
                onChange={(e) => {
                  setSlug(e.currentTarget.value);
                  if (status === 'submitted') setStatus('idle');
                }}
              />
            </div>
            <Field.Description>Choose a name for this route.</Field.Description>
            <Field.Error />
          </Field.Root>

          <Field.Root name="origin" dirty={dirtyOrigin} touched={touched.origin}>
            <div className="j-field-label-row">
              <Field.Label>Origin URL</Field.Label>
            </div>
            <div className="j-input-box" data-invalid={errors.origin ? 'true' : undefined}>
              <Field.Control
                value={origin}
                placeholder="https://orders.example.com" type="url"
                spellCheck={false}
                onBlur={() => setTouched((prev) => ({ ...prev, origin: true }))}
                onChange={(e) => {
                  setOrigin(e.currentTarget.value);
                  if (status === 'submitted') setStatus('idle');
                }}
              />
            </div>
            <Field.Description>Requests are forwarded to this HTTPS address.</Field.Description>
            <Field.Error />
          </Field.Root>
        </Fieldset.Root>

        <div className="j-reveal" data-open={!!errorEntries.length} aria-hidden={!errorEntries.length}
          inert={errorEntries.length ? undefined : inertValue} style={{ alignSelf: 'stretch', marginTop: -8 }}>
          <div><div
            role="status"
            className="j-alert"
            data-tone="danger"
            style={{ marginTop: 8, padding: '7px 9px', fontSize: '0.8125rem', alignItems: 'center' }}
          >
            <span>Check the highlighted fields.</span>
            <button
              type="button"
              className="j-btn"
              data-size="xs"
              data-variant="ghost"
              aria-label="Clear form errors"
              onClick={() => { saveButton.current?.focus({ preventScroll: true }); clearErrors(); }}
              style={{ height: 22, padding: '0 6px' }}
            >
              <RotateCcw size={11} aria-hidden="true" />
              Clear
            </button>
          </div></div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button ref={saveButton} type="submit" className="j-btn" data-size="sm" data-variant="primary" style={{ flex: 1 }}>
            Save route
          </button>
          <button
            type="button"
            className="j-btn"
            data-size="sm"
            data-variant="danger"
            onClick={injectError}
          >
            Preview errors
          </button>
        </div>
      </Form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Autocomplete & AutocompleteKit (id = 'autocomplete-kit')
// ---------------------------------------------------------------------------

export type AutocompleteSuggestion = {
  value: string;
  category?: string;
};

const HEADER_SUGGESTIONS: readonly AutocompleteSuggestion[] = [
  { value: 'cache-control: max-age=3600', category: 'Cache' },
  { value: 'content-type: application/json', category: 'MIME' },
  { value: 'x-edge-region: global', category: 'Edge' },
  { value: 'strict-transport-security', category: 'TLS' },
] as const;

const SurfaceOpen = createContext(true);

function SurfacePresence({ open, children }: { open: boolean; children: ReactNode }) {
  const jm = useJuiceMotion();
  return (
    <SurfaceOpen.Provider value={open}>
      <jm.adapter.AnimatePresence>
        {(open || !jm.active) && <Fragment key="surface">{open && children}</Fragment>}
      </jm.adapter.AnimatePresence>
    </SurfaceOpen.Provider>
  );
}

function FloatingSurface({ anchor, surface, matchWidth = false, inline = false, highlighted,
  className, style, children, ...rest }: HTMLAttributes<HTMLDivElement> & {
  anchor: RefObject<HTMLElement | null>; surface: RefObject<HTMLDivElement | null>;
  matchWidth?: boolean; inline?: boolean; highlighted?: string;
}) {
  const jm = useJuiceMotion();
  const open = useContext(SurfaceOpen);
  useIsomorphicLayoutEffect(() => {
    const node = surface.current;
    const trigger = anchor.current;
    const win = node?.ownerDocument.defaultView;
    if (!open || inline || !node || !trigger || !win) return;
    const viewport = node.ownerDocument.documentElement;
    const position = () => {
      const rect = trigger.getBoundingClientRect();
      const width = viewport.clientWidth;
      const height = viewport.clientHeight;
      if (matchWidth) node.style.width = `${Math.min(rect.width, width - 16)}px`;
      const room = Math.max(rect.top, height - rect.bottom) - 14;
      node.style.maxHeight = `${Math.min(height - 16, Math.max(48, room))}px`;
      const { x, y, side } = placeFloating(rect, { width: node.offsetWidth, height: node.offsetHeight },
        { width, height }, 'bottom-start', 6);
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.dataset.side = side;
      node.style.transformOrigin = side === 'top' ? 'bottom left' : 'top left';
      node.style.setProperty('--j-enter-y', side === 'top' ? 'var(--juice-lift)' : 'calc(-1 * var(--juice-lift))');
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(trigger);
    observer.observe(node);
    win.addEventListener('scroll', position, true);
    win.addEventListener('resize', position);
    return () => {
      observer.disconnect();
      win.removeEventListener('scroll', position, true);
      win.removeEventListener('resize', position);
    };
  }, [anchor, surface, inline, matchWidth, open]);
  useIsomorphicLayoutEffect(() => {
    const node = surface.current;
    const option = highlighted && node?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!node || !option) return;
    const top = option.offsetTop;
    if (top < node.scrollTop) node.scrollTop = top;
    else if (top + option.offsetHeight > node.scrollTop + node.clientHeight) node.scrollTop = top + option.offsetHeight - node.clientHeight;
  }, [highlighted, surface]);

  return (
    <jm.adapter.div {...pressEvents} {...rest} ref={surface} className={clsx('j-floating-pop', className)}
      inert={open ? rest.inert : inertValue} aria-hidden={open ? rest['aria-hidden'] : true}
      initial={jm.active && floatingEntrance} animate={floatingRest} transition={jm.spring('sheet', { bounded: true })}
      exit={{ ...floatingEntrance, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] } }}
      style={{ position: inline ? 'relative' : 'fixed', zIndex: inline ? undefined : 1002, maxWidth: 'calc(100vw - 16px)',
        overflow: 'auto', overscrollBehavior: 'contain', ...style, animation: 'none' }}>
      {children}
    </jm.adapter.div>
  );
}

export function Autocomplete({
  label,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  suggestions,
  placeholder = 'Search suggestions…',
  onAccept,
}: {
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  suggestions: readonly AutocompleteSuggestion[];
  placeholder?: string;
  onAccept?: (value: string) => void;
}) {
  const { playSound } = useJuice();
  const inputId = useId();
  const listId = `${inputId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const [value, setValue] = useControllableState({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [highlighted, setHighlighted] = useState<string>('');

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return suggestions;
    return suggestions.filter(
      (item) =>
        item.value.toLowerCase().includes(q) ||
        (item.category?.toLowerCase().includes(q) ?? false),
    );
  }, [suggestions, value]);

  const itemValues = useMemo(() => filtered.map((item) => item.value), [filtered]);
  const activeSuggestion =
    (highlighted && itemValues.includes(highlighted) ? highlighted : itemValues[0]) ?? '';

  const inlineSuffix = useMemo(() => {
    if (!value || value.length > 24 || !activeSuggestion) return '';
    if (activeSuggestion.toLowerCase().startsWith(value.toLowerCase()) && activeSuggestion !== value) {
      return activeSuggestion.slice(value.length);
    }
    return '';
  }, [activeSuggestion, value]);

  const { onKeyDown: onRoveKeyDown } = useRovingFocus({
    items: itemValues,
    active: activeSuggestion,
    onSelect: (next) => {
      playSound('tick');
      setHighlighted(next);
    },
    orientation: 'vertical',
  });

  const accept = useCallback(
    (next: string) => {
      playSound('latch');
      setValue(next);
      setHighlighted(next);
      setOpen(false);
      onAccept?.(next);
      inputRef.current?.focus();
    },
    [onAccept, playSound, setOpen, setValue],
  );

  useEffect(() => {
    if (!open) return;
    const doc = inputRef.current?.ownerDocument;
    const dismiss = (event: PointerEvent) => {
      const path = event.composedPath();
      if (anchor.current && !path.includes(anchor.current) && !(list.current && path.includes(list.current))) setOpen(false);
    };
    doc?.addEventListener('pointerdown', dismiss, true);
    return () => doc?.removeEventListener('pointerdown', dismiss, true);
  }, [open, setOpen]);

  const canCompleteActive = Boolean(activeSuggestion && activeSuggestion !== value);

  return (
    <div
      className="j-field"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && !list.current?.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <div className="j-field-label-row">
        <label htmlFor={inputId}>{label}</label>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Kbd>↑↓</Kbd>
          <Kbd>Tab</Kbd>
        </span>
      </div>

      <div className="j-input-box" ref={anchor} style={{ position: 'relative' }}>
        <Search size={14} color="var(--juice-mute)" aria-hidden="true" style={{ flexShrink: 0 }} />
        <div style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
          {open && inlineSuffix && (
            <div
              className="j-autocomplete-suffix"
              dir="auto"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                pointerEvents: 'none',
                fontFamily: 'var(--juice-font-mono)',
                whiteSpace: 'pre',
                overflow: 'hidden',
              }}
            >
              <span style={{ color: 'transparent' }}>{value}</span>
              <span style={{ color: 'var(--juice-faint)' }}>{inlineSuffix}</span>
            </div>
          )}
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            dir="auto"
            aria-autocomplete="both"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={
              open && activeSuggestion
                ? `${listId}-${itemValues.indexOf(activeSuggestion)}`
                : undefined
            }
            autoComplete="off"
            spellCheck={false}
            className="j-input-el"
            placeholder={placeholder}
            value={value}
            style={{ fontFamily: 'var(--juice-font-mono)', position: 'relative' }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onChange={(event) => {
              setValue(event.currentTarget.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'Escape' && open) {
                event.preventDefault();
                setOpen(false);
                return;
              }
              if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !open) {
                event.preventDefault();
                setHighlighted((event.key === 'ArrowUp' ? itemValues.at(-1) : itemValues[0]) ?? '');
                setOpen(true);
                return;
              }
              if (open && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End')) {
                onRoveKeyDown(event);
                return;
              }
              if (event.key === 'Tab' && open && canCompleteActive) {
                event.preventDefault();
                accept(activeSuggestion);
                return;
              }
              if (event.key === 'Enter' && open) {
                event.preventDefault();
                if (open && canCompleteActive) {
                  accept(activeSuggestion);
                } else if (value.trim()) {
                  accept(value.trim());
                }
              }
            }}
          />
        </div>
      </div>

      <SurfacePresence open={open}>
        <JuicePortal>
          <FloatingSurface anchor={anchor} surface={list} matchWidth highlighted={activeSuggestion}
            id={listId} role="listbox" aria-label={`${label} suggestions`} className="j-menu-list"
            style={{ background: 'var(--juice-raised)', minWidth: 0 }}>
            {filtered.map((item, idx) => {
              const isHighlighted = item.value === activeSuggestion;
              const isExact = item.value === value;
              return (
                <button
                  key={item.value}
                  id={`${listId}-${idx}`}
                  type="button"
                  role="option" tabIndex={-1}
                  aria-selected={isHighlighted}
                  data-highlighted={isHighlighted ? 'true' : undefined}
                  className="j-menu-item"
                  style={{ flexShrink: 0, flexWrap: 'wrap', gap: '3px 8px', padding: '6px 8px' }}
                  onMouseMove={() => setHighlighted(item.value)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => accept(item.value)}
                >
                  <span
                    style={{
                      fontFamily: 'var(--juice-font-mono)',
                      fontSize: '0.8125rem',
                      overflowWrap: 'anywhere',
                      whiteSpace: 'normal',
                    }}
                  >
                    {item.value}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                    {item.category && (
                      <span style={{ font: 'var(--juice-type-micro)', color: 'var(--juice-mute)' }}>{item.category}</span>
                    )}
                    {isExact && <Check size={12} strokeWidth={2.5} aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && <div role="option" aria-disabled="true" aria-selected="false"
              style={{ padding: '8px 10px', color: 'var(--juice-soft)' }}>No matching results</div>}
          </FloatingSurface>
        </JuicePortal>
      </SurfacePresence>
    </div>
  );
}

export function AutocompleteKit({ id = 'autocomplete-kit' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [input, setInputState] = useState('');
  const [open, setOpen] = useState(false);
  const [committed, setCommitted] = useState('cache-control: max-age=3600');

  const isPresetMatch = HEADER_SUGGESTIONS.some((item) => item.value === committed);

  const setInput = useCallback(
    (val: string) => {
      if (typeof val !== 'string') return;
      playSound('tap');
      setInputState(val);
      setOpen(true);
    },
    [playSound],
  );

  const acceptSuggestion = useCallback(
    (s: string) => {
      if (typeof s !== 'string') return;
      const trimmed = s.trim();
      const matched =
        HEADER_SUGGESTIONS.find((item) => item.value.toLowerCase() === trimmed.toLowerCase())?.value ??
        trimmed;
      if (!matched) return;
      playSound('latch');
      setInputState(matched);
      setCommitted(matched);
      setOpen(false);
    },
    [playSound],
  );

  useJuiceAgentNode(
    id,
    'AutocompleteKit',
    {
      input,
      committed,
      open,
      mode: HEADER_SUGGESTIONS.some((item) => item.value === input) ? 'preset' : 'custom',
    },
    { setInput, acceptSuggestion },
  );

  return (
    <div id={id} className="j-slab j-fnd-card">
      <Autocomplete
        label="Response header" placeholder="Find or enter a header…"
        value={input}
        onValueChange={setInputState}
        open={open}
        onOpenChange={setOpen}
        suggestions={HEADER_SUGGESTIONS}
        onAccept={setCommitted}
      />

      <div
        style={{
          borderRadius: 'var(--juice-r-control)',
          background: 'var(--juice-w6)',
          padding: '7px 10px',
          ...betweenStyle,
        }}
      >
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ font: 'var(--juice-type-micro)', color: 'var(--juice-mute)' }}>Applied header</span>
          <code
            style={{
              fontFamily: 'var(--juice-font-mono)',
              fontSize: '0.8125rem',
              color: 'var(--fill-on)',
              lineHeight: 1.45,
              overflowWrap: 'anywhere',
            }}
          >
            {committed}
          </code>
        </div>
        <Badge tone={isPresetMatch ? 'signal' : 'neutral'}>
          {isPresetMatch ? 'Preset' : 'Custom'}
        </Badge>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. CheckboxGroup & CheckboxGroupKit (id = 'checkbox-group-kit')
// ---------------------------------------------------------------------------

type CheckboxGroupContextValue = {
  value: readonly string[];
  allValues: readonly string[];
  allChecked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  toggleParent: () => void;
  toggleItem: (item: string, silent?: boolean) => void;
};

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

function CheckboxGroupRoot({
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  allValues,
  disabled = false,
  label,
  children,
}: {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (next: string[]) => void;
  allValues: readonly string[];
  disabled?: boolean;
  label: string;
  children: ReactNode;
}) {
  const { playSound } = useJuice();
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: (next) => onValueChange?.([...next]),
  });

  const allChecked = allValues.length > 0 && allValues.every((item) => value.includes(item));
  const someChecked = allValues.some((item) => value.includes(item));
  const indeterminate = someChecked && !allChecked;

  const toggleParent = useCallback(() => {
    if (disabled) return;
    if (allChecked) {
      playSound('tap');
      setValue([]);
    } else {
      playSound('latch');
      setValue([...allValues]);
    }
  }, [allChecked, allValues, disabled, playSound, setValue]);

  const toggleItem = useCallback(
    (item: string, silent = false) => {
      if (disabled) return;
      const exists = value.includes(item);
      if (!silent) playSound(exists ? 'tap' : 'latch');
      setValue(exists ? value.filter((v) => v !== item) : [...value, item]);
    },
    [disabled, playSound, setValue, value],
  );

  const ctx = useMemo<CheckboxGroupContextValue>(
    () => ({
      value,
      allValues,
      allChecked,
      indeterminate,
      disabled,
      toggleParent,
      toggleItem,
    }),
    [value, allValues, allChecked, indeterminate, disabled, toggleParent, toggleItem],
  );

  return (
    <CheckboxGroupContext.Provider value={ctx}>
      <div
        role="group"
        aria-label={label}
        data-disabled={disabled ? 'true' : undefined}
        className="j-menu-list"
        style={{ padding: 6, gap: 3 }}
      >
        {children}
      </div>
    </CheckboxGroupContext.Provider>
  );
}

function CheckboxGroupParent({
  label,
  hint,
}: {
  label: ReactNode;
  hint?: ReactNode;
}) {
  const ctx = useContext(CheckboxGroupContext);
  const allChecked = ctx?.allChecked ?? false;
  const indeterminate = ctx?.indeterminate ?? false;
  const jm = useJuiceMotion();
  const labelId = useId();

  return (
    <div
      style={{
        ...betweenStyle,
        padding: '5px 6px 7px',
        borderBottom: '1px solid var(--juice-edge)',
        marginBottom: 2,
      }}
    >
      <div
        style={{ ...rowStyle, cursor: ctx?.disabled ? 'default' : 'pointer', flex: 1, minWidth: 0 }}
        onClick={() => ctx?.toggleParent()}
      >
        <button
          type="button"
          role="checkbox"
          aria-labelledby={labelId}
          aria-checked={indeterminate ? 'mixed' : allChecked}
          disabled={ctx?.disabled}
          data-checked={allChecked}
          data-indeterminate={indeterminate || undefined}
          className="j-checkbox"
          style={{ position: 'relative', transform: jm.active ? undefined : 'none', transition: jm.active ? undefined : 'none' }}
          onClick={(event) => {
            event.stopPropagation();
            ctx?.toggleParent();
          }}
        >
          {[{ visible: indeterminate, Icon: Minus }, { visible: allChecked, Icon: Check }].map(({ visible, Icon }, index) => (
            <jm.adapter.span key={index} aria-hidden="true" initial={false}
              animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 0.72 }} transition={jm.spring('snappy')}
              style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
              <Icon size={11} strokeWidth={2.75} />
            </jm.adapter.span>
          ))}
        </button>
        <span id={labelId} style={{ font: 'var(--juice-type-item)', color: 'var(--fill-on)' }}>{label}</span>
      </div>
      {hint}
    </div>
  );
}

function CheckboxGroupItem({
  value,
  description,
}: {
  value: string;
  description?: string;
}) {
  const ctx = useContext(CheckboxGroupContext);
  const checked = ctx?.value.includes(value) ?? false;
  const motionEnabled = useJuiceMotionEnabled();

  return (
    <div
      style={{
        ...betweenStyle,
        minHeight: 36,
        padding: '4px 6px',
        borderRadius: 9,
        flexWrap: 'wrap',
        gap: '2px 10px',
        cursor: ctx?.disabled ? 'default' : 'pointer',
      }}
      onClick={() => ctx?.toggleItem(value)}
    >
      <div style={{ ...rowStyle, minWidth: 0 }} onClick={(e) => e.stopPropagation()}>
        <Checkbox
          checked={checked}
          disabled={ctx?.disabled}
          style={motionEnabled ? undefined : { transform: 'none', transition: 'none' }}
          aria-label={value}
          onChange={() => ctx?.toggleItem(value, true)}
        />
        <code
          onClick={() => ctx?.toggleItem(value)}
          style={{
            fontFamily: 'var(--juice-font-mono)',
            fontSize: '0.8125rem',
            fontWeight: 530,
            overflowWrap: 'anywhere',
            color: checked ? 'var(--fill-on)' : 'var(--juice-soft)',
            cursor: 'pointer',
          }}
        >
          {value}
        </code>
      </div>
      {description && <span style={{ font: 'var(--juice-type-caption)', color: 'var(--juice-mute)', marginInlineStart: 25, flex: '1 1 100%' }}>{description}</span>}
    </div>
  );
}

export const CheckboxGroup = {
  Root: CheckboxGroupRoot,
  Parent: CheckboxGroupParent,
  Item: CheckboxGroupItem,
};

const PERMISSIONS = [
  { key: 'read:workers', desc: 'Inspect scripts' },
  { key: 'write:kv', desc: 'Edit stored values' },
  { key: 'deploy:stage', desc: 'Promote builds' },
  { key: 'admin:billing', desc: 'Manage invoices' },
] as const;

type PermissionKey = (typeof PERMISSIONS)[number]['key'];
const ALL_PERMISSION_KEYS: readonly PermissionKey[] = PERMISSIONS.map((p) => p.key);

export function CheckboxGroupKit({ id = 'checkbox-group-kit' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [selected, setSelected] = useState<string[]>(['read:workers', 'write:kv']);

  const allChecked = ALL_PERMISSION_KEYS.every((k) => selected.includes(k));
  const indeterminate = selected.length > 0 && !allChecked;
  const parentState = allChecked ? 'checked' : indeterminate ? 'indeterminate' : 'unchecked';

  const toggleParent = useCallback(() => {
    if (allChecked) {
      playSound('tap');
      setSelected([]);
    } else {
      playSound('latch');
      setSelected([...ALL_PERMISSION_KEYS]);
    }
  }, [allChecked, playSound]);

  const togglePermission = useCallback(
    (perm: string) => {
      if (typeof perm !== 'string') return;
      const match = ALL_PERMISSION_KEYS.find((k) => k.toLowerCase() === perm.trim().toLowerCase());
      if (!match) return;
      setSelected((prev) => {
        const exists = prev.includes(match);
        playSound(exists ? 'tap' : 'latch');
        return exists ? prev.filter((item) => item !== match) : [...prev, match];
      });
    },
    [playSound],
  );

  const selectSubset = useCallback(() => {
    playSound('latch');
    setSelected((prev) =>
      prev.length === 2 && prev.includes('read:workers') && prev.includes('deploy:stage')
        ? ['read:workers', 'write:kv']
        : ['read:workers', 'deploy:stage'],
    );
  }, [playSound]);

  useJuiceAgentNode(
    id,
    'CheckboxGroupKit',
    {
      selected,
      parentState,
      indeterminate,
      allChecked,
      count: selected.length,
      total: ALL_PERMISSION_KEYS.length,
    },
    { toggleParent, togglePermission, selectSubset },
  );

  return (
    <div id={id} className="j-slab j-fnd-card">
      <CheckboxGroup.Root
        label="API Token Permissions"
        allValues={ALL_PERMISSION_KEYS}
        value={selected}
        onValueChange={setSelected}
      >
        <CheckboxGroup.Parent
          label="Token Scopes"
          hint={
            <Badge tone={allChecked ? 'ok' : indeterminate ? 'signal' : 'neutral'}>
              {allChecked ? 'All 4' : indeterminate ? `${selected.length}/4 mixed` : 'None'}
            </Badge>
          }
        />
        {PERMISSIONS.map((perm) => (
          <CheckboxGroup.Item key={perm.key} value={perm.key} description={perm.desc} />
        ))}
      </CheckboxGroup.Root>

      <div style={{ ...betweenStyle, padding: '0 2px' }}>
        <span style={{ font: 'var(--juice-type-caption)', fontVariantNumeric: 'tabular-nums', color: 'var(--juice-mute)' }}>
          {selected.length} of {ALL_PERMISSION_KEYS.length} permissions
        </span>
        <button
          type="button"
          className="j-btn"
          data-size="xs"
          data-variant="ghost"
          onClick={selectSubset}
        >
          Apply preset
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. ScrubNumberField & NumberScrubFieldKit (id = 'number-scrub-field-kit')
// ---------------------------------------------------------------------------

type ScrubNumberFieldContextValue = {
  labelId: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals: number;
  suffix: string;
  scrub: ReturnType<typeof useScrubDrag>;
  decrement: () => void;
  increment: () => void;
};

const ScrubNumberFieldContext = createContext<ScrubNumberFieldContextValue | null>(null);

function ScrubNumberRoot({
  value: controlledValue,
  defaultValue = 0,
  min = 0,
  max = 100,
  step = 1,
  decimals = 0,
  suffix = '',
  onValueChange,
  children,
}: {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  decimals?: number;
  suffix?: string;
  onValueChange?: (next: number) => void;
  children: ReactNode;
}) {
  const { playSound } = useJuice();
  const labelId = useId();
  const [value, setValue] = useControllableState({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });

  const commit = useCallback(
    (raw: number) => {
      const snapped = clampSnap(raw, min, max, step, decimals);
      setValue(snapped);
    },
    [decimals, max, min, setValue, step],
  );

  const scrub = useScrubDrag({
    value,
    min,
    max,
    step,
    panY: true,
    onChange: commit,
    onScrubSound: () => playSound('scrub'),
  });

  const decrement = useCallback(() => {
    const next = clampSnap(value - step, min, max, step, decimals);
    if (next !== value) {
      playSound('tap');
      setValue(next);
    }
  }, [decimals, max, min, playSound, setValue, step, value]);

  const increment = useCallback(() => {
    const next = clampSnap(value + step, min, max, step, decimals);
    if (next !== value) {
      playSound('tap');
      setValue(next);
    }
  }, [decimals, max, min, playSound, setValue, step, value]);

  const ctx = useMemo<ScrubNumberFieldContextValue>(
    () => ({ labelId, value, min, max, step, decimals, suffix, scrub, decrement, increment }),
    [labelId, value, min, max, step, decimals, suffix, scrub, decrement, increment],
  );

  return (
    <ScrubNumberFieldContext.Provider value={ctx}>
      <div style={{ ...surfaceStyle, padding: '8px 9px', gap: 6 }}>{children}</div>
    </ScrubNumberFieldContext.Provider>
  );
}

function ScrubNumberScrubArea({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const motionEnabled = useJuiceMotionEnabled();
  const ctx = useContext(ScrubNumberFieldContext);
  if (!ctx) return null;

  return (
    <div
      ref={(node) => {
        ctx.scrub.trackRef.current = node;
      }}
      {...ctx.scrub.scrubProps}
      aria-label={`${label} scrub control`}
      data-scrubbing={ctx.scrub.held ? 'true' : undefined}
      style={{
        position: 'relative',
        minHeight: 'var(--juice-target-min)',
        boxShadow: ctx.scrub.held ? 'inset 0 0 0 1px var(--juice-signal)' : undefined,
        padding: '0 8px',
        borderRadius: 9,
        background: 'var(--juice-w6)',
        overflow: 'hidden',
        cursor: 'ew-resize',
        touchAction: 'pan-y pinch-zoom',
        userSelect: 'none',
        ...betweenStyle,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '0 auto 0 0',
          width: `${ctx.scrub.percent}%`,
          background: ctx.scrub.held
            ? 'color-mix(in oklab, var(--juice-control-active, var(--juice-signal)) 34%, transparent)'
            : 'color-mix(in oklab, var(--juice-control-active, var(--juice-signal)) 22%, transparent)',
          boxShadow: ctx.scrub.percent > 0
            ? 'inset -2px 0 0 var(--juice-control-active, var(--juice-signal))'
            : undefined,
          transition: ctx.scrub.held || !motionEnabled ? 'none' : 'width var(--juice-swap), background-color var(--juice-fade)',
          pointerEvents: 'none',
        }}
      />
      <span
        id={ctx.labelId}
        style={{
          position: 'relative',
          font: 'var(--juice-type-label)',
          color: 'var(--fill-on)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
        }}
      >
        <MoveHorizontal
          size={12}
          color={ctx.scrub.held ? 'var(--juice-signal)' : 'var(--juice-mute)'}
          aria-hidden="true"
        />
        {children}
      </span>
      <span
        style={{
          position: 'relative',
          fontFamily: 'var(--juice-font-mono)',
          fontSize: '0.75rem',
          color: 'var(--juice-mute)',
        }}
      >
        drag
      </span>
    </div>
  );
}

function ScrubNumberGroup({ label }: { label: string }) {
  const ctx = useContext(ScrubNumberFieldContext);
  const motionEnabled = useJuiceMotionEnabled();
  if (!ctx) return null;

  const formatted = `${ctx.value.toFixed(ctx.decimals)}${ctx.suffix}`;

  return (
    <div style={{ ...betweenStyle, flexWrap: 'wrap', gap: 6 }}>
      <span style={{ font: 'var(--juice-type-caption)', color: 'var(--juice-mute)', fontVariantNumeric: 'tabular-nums' }}>
        {ctx.min}–{ctx.max}{ctx.suffix}
      </span>
      <div className="j-num-stepper" role="group" aria-labelledby={ctx.labelId} {...pressEvents} data-animate={motionEnabled ? undefined : 'off'}>
        <button
          type="button"
          className="j-num-btn j-press-icon" data-motion-press="true"
          aria-label={`Decrease ${label}`}
          disabled={ctx.value <= ctx.min}
          onClick={ctx.decrement}
        >
          <Minus size={13} aria-hidden="true" />
        </button>
        <output className="j-num-val" aria-label={formatted} style={{ fontVariantNumeric: 'tabular-nums', minWidth: 58, padding: '0 4px' }}>
          {motionEnabled ? <RollingNumber value={ctx.value} decimals={ctx.decimals} suffix={ctx.suffix} /> : formatted}
        </output>
        <button
          type="button"
          className="j-num-btn j-press-icon" data-motion-press="true"
          aria-label={`Increase ${label}`}
          disabled={ctx.value >= ctx.max}
          onClick={ctx.increment}
        >
          <Plus size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export const ScrubNumberField = {
  Root: ScrubNumberRoot,
  ScrubArea: ScrubNumberScrubArea,
  Group: ScrubNumberGroup,
};

const FPS_BOUNDS = { min: 15, max: 240, step: 1, defaultValue: 60 } as const;
const DAMPING_BOUNDS = { min: 0.1, max: 2.0, step: 0.02, defaultValue: 0.82 } as const;

export function NumberScrubFieldKit({ id = 'number-scrub-field-kit' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [fps, setFpsState] = useState<number>(FPS_BOUNDS.defaultValue);
  const [damping, setDampingState] = useState<number>(DAMPING_BOUNDS.defaultValue);

  const setFps = useCallback(
    (next: number) => {
      if (!Number.isFinite(next)) return;
      playSound('scrub');
      setFpsState(clampSnap(next, FPS_BOUNDS.min, FPS_BOUNDS.max, FPS_BOUNDS.step, 0));
    },
    [playSound],
  );

  const setDamping = useCallback(
    (next: number) => {
      if (!Number.isFinite(next)) return;
      playSound('scrub');
      setDampingState(clampSnap(next, DAMPING_BOUNDS.min, DAMPING_BOUNDS.max, 0.01, 2));
    },
    [playSound],
  );

  const resetDefaults = () => {
    playSound('tap');
    setFpsState(FPS_BOUNDS.defaultValue);
    setDampingState(DAMPING_BOUNDS.defaultValue);
  };

  const frameBudgetMs = (1000 / fps).toFixed(1);
  const springRegime =
    damping < 0.75 ? 'Bouncy' : damping <= 1.05 ? 'Critically damped' : 'Overdamped';

  useJuiceAgentNode(
    id,
    'NumberScrubFieldKit',
    {
      fps,
      damping,
      formattedFps: `Frame Rate: ${fps} fps`,
      formattedDamping: `Damping Ratio: ${damping.toFixed(2)}`,
      frameBudgetMs: Number(frameBudgetMs),
      springRegime,
    },
    { setFps, setDamping },
  );

  return (
    <div id={id} className="j-slab j-fnd-card">
      <ScrubNumberField.Root
        value={fps}
        min={FPS_BOUNDS.min}
        max={FPS_BOUNDS.max}
        step={FPS_BOUNDS.step}
        decimals={0}
        suffix=" fps"
        onValueChange={setFpsState}
      >
        <ScrubNumberField.ScrubArea label="Frame Rate">Frame Rate</ScrubNumberField.ScrubArea>
        <ScrubNumberField.Group label="Frame Rate" />
      </ScrubNumberField.Root>

      <ScrubNumberField.Root
        value={damping}
        min={DAMPING_BOUNDS.min}
        max={DAMPING_BOUNDS.max}
        step={DAMPING_BOUNDS.step}
        decimals={2}
        onValueChange={setDampingState}
      >
        <ScrubNumberField.ScrubArea label="Damping Ratio">Damping Ratio</ScrubNumberField.ScrubArea>
        <ScrubNumberField.Group label="Damping Ratio" />
      </ScrubNumberField.Root>

      <div style={{ ...betweenStyle, padding: '0 3px', font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' }}>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {frameBudgetMs} ms/frame · {springRegime}
        </span>
        {(fps !== FPS_BOUNDS.defaultValue || damping !== DAMPING_BOUNDS.defaultValue) && (
          <button
            type="button"
            className="j-btn"
            data-size="xs"
            data-variant="ghost"
            aria-label="Reset scrub fields"
            onClick={resetDefaults}
            style={{ height: 22, padding: '0 6px' }}
          >
            <RotateCcw size={11} aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. MeterProgressKit (id = 'meter-progress-kit')
// ---------------------------------------------------------------------------

const PROGRESS_MODES = [
  { value: 'determinate', label: 'Running' },
  { value: 'indeterminate', label: 'Queued' },
] as const;

type ProgressMode = (typeof PROGRESS_MODES)[number]['value'];

export function MeterProgressKit({ id = 'meter-progress-kit' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [meterLoad, setMeterLoadState] = useState(64);
  const [progressVal, setProgressValState] = useState(72);
  const [mode, setMode] = useState<ProgressMode>('determinate');

  const meterTone: 'ok' | 'warn' | 'danger' =
    meterLoad >= 90 ? 'danger' : meterLoad >= 75 ? 'warn' : 'ok';
  const meterStatus =
    meterTone === 'danger' ? 'Critical' : meterTone === 'warn' ? 'High' : 'Normal';

  const isIndeterminate = mode === 'indeterminate';
  const progressTone: 'ok' | 'signal' | 'neutral' = isIndeterminate
    ? 'neutral'
    : progressVal >= 100
      ? 'ok'
      : 'signal';
  const progressStatus = isIndeterminate ? 'Queued' : progressVal >= 100 ? 'Ready' : 'Building';

  const setMeterLoad = useCallback(
    (pct: number) => {
      if (!Number.isFinite(pct)) return;
      const bounded = Math.max(0, Math.min(100, Math.round(pct)));
      playSound(bounded >= 90 ? 'deny' : 'tap');
      setMeterLoadState(bounded);
    },
    [playSound],
  );

  const setProgressVal = useCallback(
    (pct: number) => {
      if (pct === null || !Number.isFinite(pct) || pct < 0) {
        playSound('tap');
        setMode('indeterminate');
        return;
      }
      const bounded = Math.max(0, Math.min(100, Math.round(pct)));
      playSound(bounded >= 100 ? 'paid' : 'tap');
      setMode('determinate');
      setProgressValState(bounded);
    },
    [playSound],
  );

  useJuiceAgentNode(
    id,
    'MeterProgressKit',
    {
      meterLoad,
      meterTone,
      progressVal,
      indeterminate: isIndeterminate,
      progressRole: 'progressbar',
      meterRole: 'meter',
    },
    { setMeterLoad, setProgressVal },
  );

  const miniChipStyle: CSSProperties = {
    flex: 1,
    padding: 0,
    fontSize: '0.8125rem',
    fontVariantNumeric: 'tabular-nums',
  };

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div style={{ ...betweenStyle, padding: '0 2px', flexWrap: 'wrap' }}>
        <span style={{ font: 'var(--juice-type-item)' }}>Build monitor</span>
        <SegmentedControl
          options={PROGRESS_MODES}
          value={mode}
          onChange={setMode}
        />
      </div>

      <div className="j-ai-grid-2">
        <div className="j-ai-col" style={{ justifyContent: 'space-between', gap: 8 }}>
          <div style={betweenStyle}>
            <code style={{ font: 'var(--juice-type-micro)', color: 'var(--juice-mute)' }}>
              Server
            </code>
            <Badge tone={meterTone}>{meterStatus}</Badge>
          </div>

          <Meter label="CPU Load" value={meterLoad} min={0} max={100} />

          <div style={{ display: 'flex', gap: 4 }}>
            {[42, 82, 95].map((preset) => (
              <button
                key={preset}
                type="button"
                className="j-btn"
                data-size="xs"
                data-variant={meterLoad === preset ? 'primary' : 'secondary'}
                style={miniChipStyle}
                onClick={() => setMeterLoad(preset)}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>

        <div className="j-ai-col" style={{ justifyContent: 'space-between', gap: 8 }}>
          <div style={betweenStyle}>
            <code style={{ font: 'var(--juice-type-micro)', color: 'var(--juice-mute)' }}>
              Release
            </code>
            <Badge tone={progressTone}>{progressStatus}</Badge>
          </div>

          <Progress
            label="Build progress"
            value={isIndeterminate ? null : progressVal}
            min={0}
            max={100}
          />

          <div style={{ display: 'flex', gap: 4 }}>
            {[35, 72, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                className="j-btn"
                data-size="xs"
                data-variant={!isIndeterminate && progressVal === preset ? 'primary' : 'secondary'}
                style={miniChipStyle}
                onClick={() => setProgressVal(preset)}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. PreviewCard & PreviewCardKit (id = 'preview-card-kit')
// ---------------------------------------------------------------------------

type PreviewCardContextValue = {
  popupId: string;
  open: boolean;
  anchor: HTMLAnchorElement | null;
  setAnchor: (anchor: HTMLAnchorElement) => void;
  surface: RefObject<HTMLDivElement | null>;
  openWithDelay: (immediate?: boolean) => void;
  closeWithDelay: () => void;
  cancelTimers: () => void;
};

const PreviewCardContext = createContext<PreviewCardContextValue | null>(null);

function PreviewCardRoot({
  open: controlledOpen, defaultOpen = false, onOpenChange, delay = 110, closeDelay = 160, children,
}: {
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  delay?: number; closeDelay?: number; children: ReactNode;
}) {
  const popupId = useId();
  const [open, setOpen] = useControllableState({ value: controlledOpen, defaultValue: defaultOpen, onChange: onOpenChange });
  const [anchor, setAnchor] = useState<HTMLAnchorElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelTimers = useCallback(() => { clearTimeout(timer.current); }, []);
  useEffect(() => cancelTimers, [cancelTimers]);
  const openWithDelay = useCallback((immediate = false) => {
    cancelTimers();
    if (open) return;
    if (immediate || delay <= 0) setOpen(true);
    else timer.current = setTimeout(() => setOpen(true), delay);
  }, [cancelTimers, delay, open, setOpen]);
  const closeWithDelay = useCallback(() => {
    cancelTimers();
    if (closeDelay <= 0) setOpen(false);
    else timer.current = setTimeout(() => setOpen(false), closeDelay);
  }, [cancelTimers, closeDelay, setOpen]);

  useIsomorphicLayoutEffect(() => {
    if (surface.current) surface.current.inert = !open;
    if (open && !anchor) {
      const first = root.current?.querySelector<HTMLAnchorElement>('[data-preview-trigger]');
      if (first) setAnchor(first);
    }
  }, [open, anchor]);

  useEffect(() => {
    if (!open || !anchor) return;
    const doc = anchor.ownerDocument;
    let crossing = false;
    const onMove = (event: PointerEvent) => {
      const popup = surface.current;
      if (!popup || event.pointerType === 'touch') return;
      const a = anchor.getBoundingClientRect();
      const b = popup.getBoundingClientRect();
      const above = b.bottom <= a.top + 1;
      const inGap = event.clientY >= (above ? b.bottom : a.bottom) - 1 &&
        event.clientY <= (above ? a.top : b.top) + 1 &&
        event.clientX >= Math.min(a.left, b.left) && event.clientX <= Math.max(a.right, b.right);
      if (inGap) cancelTimers();
      else if (crossing && !event.composedPath().some((el) => el === anchor || el === popup)) closeWithDelay();
      crossing = inGap;
    };
    const dismiss = () => { cancelTimers(); setOpen(false); };
    const onOutside = (event: PointerEvent) => {
      const path = event.composedPath();
      if (!(root.current && path.includes(root.current)) && !(surface.current && path.includes(surface.current))) dismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      if (surface.current?.contains(doc.activeElement)) anchor.focus();
      dismiss();
    };
    doc.addEventListener('pointermove', onMove);
    doc.addEventListener('pointerdown', onOutside, true);
    doc.addEventListener('keydown', onKey);
    return () => {
      doc.removeEventListener('pointermove', onMove);
      doc.removeEventListener('pointerdown', onOutside, true);
      doc.removeEventListener('keydown', onKey);
    };
  }, [open, anchor, cancelTimers, closeWithDelay, setOpen]);

  return (
    <PreviewCardContext.Provider value={{ popupId, open, anchor, setAnchor, surface, openWithDelay, closeWithDelay, cancelTimers }}>
      <div ref={root} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 8 }}
        onBlur={(event) => {
          if (!root.current?.contains(event.relatedTarget) && !surface.current?.contains(event.relatedTarget)) closeWithDelay();
        }}>
        {children}
      </div>
    </PreviewCardContext.Provider>
  );
}

function PreviewCardTrigger({ active = false, onActivate, children, style, onClick, onPointerEnter,
  onPointerLeave, onFocus, onKeyDown, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & {
  active?: boolean; onActivate?: () => void;
}) {
  const ctx = useContext(PreviewCardContext);
  const ref = useRef<HTMLAnchorElement>(null);
  const setAnchor = ctx?.setAnchor;
  const motionEnabled = useJuiceMotionEnabled();
  useIsomorphicLayoutEffect(() => {
    if (active && ref.current) setAnchor?.(ref.current);
  }, [active, setAnchor]);
  const expanded = ctx?.open && ref.current === ctx.anchor;
  const activate = (immediate = false) => {
    if (ref.current) setAnchor?.(ref.current);
    onActivate?.();
    ctx?.openWithDelay(immediate);
  };
  return (
    <a {...rest} ref={ref} className={clsx('j-press-row', rest.className)} data-preview-trigger="" tabIndex={rest.tabIndex ?? (rest.href ? undefined : 0)}
      aria-describedby={clsx(rest['aria-describedby'], expanded && ctx.popupId) || undefined}
      data-popup-open={expanded || undefined}
      style={{ color: expanded ? 'var(--juice-signal-ink)' : 'var(--fill-on)', fontWeight: 600,
        textDecoration: 'underline', textUnderlineOffset: 3, borderRadius: 4,
        transition: motionEnabled ? 'var(--juice-paint)' : 'none', ...style }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (!event.defaultPrevented && event.pointerType !== 'touch') activate();
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (!event.defaultPrevented && event.pointerType !== 'touch') ctx?.closeWithDelay();
      }}
      onFocus={(event) => { onFocus?.(event); if (!event.defaultPrevented) activate(true); }}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        activate(true);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || !expanded || event.key !== 'Tab' || event.shiftKey) return;
        const first = ctx.surface.current?.querySelector<HTMLElement>('a[href], button:enabled, [tabindex="0"]');
        if (first) { event.preventDefault(); first.focus(); }
      }}>
      {children}
    </a>
  );
}

function PreviewCardPopup({ inline = false, onPointerEnter, onPointerLeave, onFocus, onKeyDown, ...rest }:
  HTMLAttributes<HTMLDivElement> & { inline?: boolean }) {
  const ctx = useContext(PreviewCardContext);
  const anchor = useMemo(() => ({ current: ctx?.anchor ?? null }), [ctx?.anchor]);
  if (!ctx) return null;
  const panel = (
    <FloatingSurface {...rest} id={ctx.popupId} role={rest.role ?? 'region'} data-open="true"
      anchor={anchor} surface={ctx.surface} inline={inline} style={{ width: inline ? undefined : 270, padding: '10px 12px', ...rest.style }}
      onPointerEnter={(event) => { onPointerEnter?.(event); ctx.cancelTimers(); }}
      onPointerLeave={(event) => { onPointerLeave?.(event); if (!event.defaultPrevented) ctx.closeWithDelay(); }}
      onFocus={(event) => { onFocus?.(event); ctx.cancelTimers(); }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.key !== 'Tab' || !ctx.anchor) return;
        const stops = event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:enabled, [tabindex="0"]');
        if (event.shiftKey && event.target === stops[0]) { event.preventDefault(); ctx.anchor.focus(); }
        else if (!event.shiftKey && event.target === stops[stops.length - 1]) {
          // Continue native Tab order from the link that owns this portal.
          ctx.anchor.focus();
        }
      }} />
  );
  return <SurfacePresence open={ctx.open && (inline || !!anchor.current)}>
    {inline ? panel : <JuicePortal>{panel}</JuicePortal>}
  </SurfacePresence>;
}

export const PreviewCard = {
  Root: PreviewCardRoot,
  Trigger: PreviewCardTrigger,
  Popup: PreviewCardPopup,
};

export type PreviewPackageName = '@base-ui/react' | '@juice-ui/core' | '@ui-sdk/core';

// Bridge clients keep their original target keys while the example previews publishing guides.
const guides = {
  '@base-ui/react': { title: 'Crop artwork', href: '#/components/aspect-ratio-kit', tag: 'Artwork',
    summary: 'Choose a square crop for the feed or a widescreen crop for the cover.' },
  '@juice-ui/core': { title: 'Format the caption', href: '#/components/toggle-toolbar-kit', tag: 'Copy',
    summary: 'Set alignment and emphasis for the caption that appears alongside the cover.' },
  '@ui-sdk/core': { title: 'Trim the audio', href: '#/components/audio-wave-trim', tag: 'Audio',
    summary: 'Set the start and end of the audio excerpt before publishing.' },
} satisfies Record<PreviewPackageName, { title: string; href: string; tag: string; summary: string }>;

const previewAliases: Record<string, PreviewPackageName> = {
  '@juice-ui/react': '@base-ui/react', '@juice-ui/vue': '@juice-ui/core', 'joplo-core': '@ui-sdk/core',
};

export function PreviewCardKit({ id = 'preview-card-kit' }: { id?: string } = {}) {
  const [target, setTarget] = useState<PreviewPackageName>('@base-ui/react');
  const [open, setOpen] = useState(false);
  const previewTarget = (input: PreviewPackageName) => {
    const key = Object.hasOwn(guides, input) ? input : previewAliases[input];
    if (!key || !Object.hasOwn(guides, key)) return;
    setTarget(key);
    setOpen(true);
  };
  const guide = guides[target];
  useJuiceAgentNode(id, 'PreviewCardKit', { target, open, package: { name: target, ...guide } }, { previewTarget });
  return (
    <div id={id} className="j-slab j-fnd-card">
      <PreviewCard.Root open={open} onOpenChange={setOpen} delay={110} closeDelay={220}>
        <div style={surfaceStyle}>
          <strong>Prepare a release</strong>
          <ul style={{ margin: 0, paddingInlineStart: 18, lineHeight: 1.9 }}>
            {(Object.keys(guides) as PreviewPackageName[]).map((key) => (
              <li key={key}><PreviewCard.Trigger href={guides[key].href} active={target === key}
                onActivate={() => setTarget(key)}>{guides[key].title}</PreviewCard.Trigger></li>
            ))}
          </ul>
        </div>
        <PreviewCard.Popup aria-label={guide.title} style={{ display: 'grid', gap: 7 }}>
          <div style={betweenStyle}><strong>{guide.title}</strong><Badge>{guide.tag}</Badge></div>
          <p style={{ margin: 0, color: 'var(--juice-soft)', lineHeight: 1.45 }}>{guide.summary}</p>
          <a href={guide.href} style={{ ...rowStyle, color: 'var(--juice-signal-ink)' }}>
            Open example <ExternalLink aria-hidden="true" size={12} />
          </a>
        </PreviewCard.Popup>
      </PreviewCard.Root>
    </div>
  );
}
