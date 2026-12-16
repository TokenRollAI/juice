"use client";
import {
  Children,
  Fragment,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ChangeEventHandler,
  type CSSProperties,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  type TextareaHTMLAttributes,
} from 'react';
import { clsx } from 'clsx';
import { Blocks, Bookmark, Building2, Calendar, Check, Globe2, KeyRound, Link2, Sprout, ChevronDown, File, FileCode2, Image as ImageIcon, MessageCircle, Minus, Plus, Rocket, Search, ShieldCheck, Upload, X } from 'lucide-react';
import {
  chainEvent,
  composeRefs,
  useControllableState,
  useIsomorphicLayoutEffect,
  useJuice,
  useJuiceAgentNode,
  useJuiceMotion,
  useJuiceMotionEnabled,
  useRovingFocus,
} from './behaviors.tsx';
import { Button, IconButton, type ButtonVariant } from './button.tsx';
import { Badge, Checkbox, Kbd, RollingNumber, SegmentedControl, Switch, Tag } from './components.tsx';
import { floatingEntrance, floatingRest, useFloatingPosition, type FloatingPlacement } from './components-portal-floating.tsx';
import { Progress } from './components-base-ui.tsx';
import { JuicePortal } from './components-composable.tsx';
import { inertValue } from './react-compat.ts';
import { juiceTiming } from './motion-tokens.ts';
import { useContentHeight } from './height-motion.ts';
import { pressEvents } from './press.ts';
import { createStepScale, numberFieldReading } from './track.ts';
import { Slider } from './slider.tsx';

export { Slider, type SliderProps } from './slider.tsx';

// Keep existing local form imports working while the button can load independently.
export { Button, IconButton, Link, type LinkProps, type ButtonVariant, type ButtonSize, type ButtonProps, type IconButtonProps } from './button.tsx';

// Bare Input primitive (Issue #21)
export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
};

export const Input = /* @__PURE__ */ forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', invalid, className, ...rest },
  forwardedRef,
) {
  const isInvalid = invalid || (rest['aria-invalid'] != null && rest['aria-invalid'] !== false && rest['aria-invalid'] !== 'false');
  return (
    <input
      {...rest}
      ref={forwardedRef}
      data-size={size}
      data-invalid={isInvalid ? 'true' : undefined}
      aria-invalid={isInvalid || rest['aria-invalid']}
      className={clsx('j-input', className)}
    />
  );
});

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'prefix'> & {
  label?: string;
  hint?: ReactNode;
  error?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  prefix?: ReactNode;
  suffix?: ReactNode;
  clearable?: boolean;
  clearLabel?: string;
  wrapperClassName?: string;
};

type FieldDescriptionProps = { id: string; hint?: ReactNode; error?: string };

function describedBy(id: string, hint?: ReactNode, error?: string, externalId?: string) {
  return clsx(externalId, hint != null && hint !== false && `${id}-hint`, error && `${id}-error`) || undefined;
}

function FieldDescription({ id, hint, error }: FieldDescriptionProps) {
  return (
    <>
      {hint != null && hint !== false && <div id={`${id}-hint`} className="j-field-hint">{hint}</div>}
      <div id={`${id}-error`} aria-live="polite" className="j-field-error" data-error-open={!!error}>
        <span>{error}</span>
      </div>
    </>
  );
}

function FieldSurfaceStyles() {
  return (
    <style href="juice-foundation-field-surface" precedence="default">{`
      .j-fnd-card .j-input-box:not(:focus-within):not([data-invalid]) {
        background: var(--fill-slab);
      }
    `}</style>
  );
}

export const TextField = /* @__PURE__ */ forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    id,
    label,
    hint,
    error,
    value: controlledValue,
    defaultValue = '',
    onChange,
    prefix,
    suffix,
    clearable = false,
    clearLabel,
    wrapperClassName,
    className,
    disabled,
    readOnly,
    ...rest
  },
  forwardedRef,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useControllableState({ value: controlledValue, defaultValue, onChange });
  const invalid = error ? true : rest['aria-invalid'];

  return (
    <div className={clsx('j-field', wrapperClassName)}>
      <FieldSurfaceStyles />
      {label && (
        <div className="j-field-label-row">
          <label htmlFor={inputId}>{label}</label>
        </div>
      )}
      <div className="j-input-box" style={{ opacity: disabled ? 0.55 : undefined }} data-invalid={invalid && invalid !== 'false' ? true : undefined}>
        {prefix}
        <input
          {...rest}
          ref={composeRefs(inputRef, forwardedRef)}
          id={inputId}
          className={clsx('j-input-el', className)}
          disabled={disabled}
          readOnly={readOnly}
          value={value}
          aria-describedby={describedBy(inputId, hint, error, rest['aria-describedby'])}
          aria-invalid={invalid}
          onChange={(event) => setValue(event.currentTarget.value)}
        />
        {suffix}
        {clearable && (value || suffix != null) && !disabled && !readOnly && (
          <IconButton
            className="j-input-clear"
            aria-hidden={!value || undefined}
            disabled={!value}
            label={clearLabel ?? `Clear ${label ?? rest['aria-label'] ?? 'input'}`}
            variant="ghost"
            size="xs"
            // Keep focus through a tap so blur validation never sees the old value.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setValue('');
              inputRef.current?.focus({ preventScroll: true });
            }}
          >
            <X size={16} aria-hidden="true" />
          </IconButton>
        )}
      </div>
      <FieldDescription id={inputId} hint={hint} error={error} />
    </div>
  );
});

type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onChange'> & {
  label?: string;
  hint?: ReactNode;
  error?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onNativeChange?: ChangeEventHandler<HTMLTextAreaElement>;
};

export const Textarea = /* @__PURE__ */ forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({
  id, label, hint, error, className, disabled, onChange, onNativeChange, ...rest
}, ref) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const invalid = error ? true : rest['aria-invalid'];

  return (
    <div className="j-field">
      <FieldSurfaceStyles />
      {label && <div className="j-field-label-row"><label htmlFor={inputId}>{label}</label></div>}
      <div className="j-input-box j-textarea-box" data-invalid={invalid && invalid !== 'false' ? true : undefined}>
        <textarea
          {...rest}
          ref={ref}
          id={inputId}
          disabled={disabled}
          className={clsx('j-input-el', className)}
          aria-invalid={invalid}
          aria-describedby={describedBy(inputId, hint, error, rest['aria-describedby'])}
          onChange={(event) => {
            onChange?.(event.currentTarget.value);
            onNativeChange?.(event);
          }}
        />
      </div>
      <FieldDescription id={inputId} hint={hint} error={error} />
    </div>
  );
});

// ---------------------------------------------------------------------------
// Portalled Composable Select + Legacy Combobox Select + SimpleSelect (Issue #20)
// ---------------------------------------------------------------------------

export type SelectOption<T extends string = string> = {
  value: T;
  label: string;
  hint?: ReactNode;
  disabled?: boolean;
};

export type SimpleSelectOption<T extends string = string> = {
  value: T;
  label: ReactNode;
  textValue?: string;
  hint?: ReactNode;
  disabled?: boolean;
};

export type SimpleSelectGroup<T extends string = string> = {
  label: ReactNode;
  options: readonly SimpleSelectOption<T>[];
};

type SelectContextValue = {
  id: string;
  value: string | undefined;
  select: (next: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  name?: string;
  size: 'default' | 'sm';
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  labels: Map<string, ReactNode>;
  registerLabel: (val: string, label: ReactNode) => () => void;
  labelVersion: number;
};

const SelectContext = createContext<SelectContextValue | null>(null);

function useSelectContext(slot: string): SelectContextValue {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error(`Select.${slot} requires Select.Root`);
  return ctx;
}

export type SelectRootProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  name?: string;
  size?: 'default' | 'sm';
  labels?: Record<string, ReactNode>;
  children?: ReactNode;
};

function collectSelectItemLabels(nodes: ReactNode, map: Map<string, ReactNode>) {
  Children.forEach(nodes, (child) => {
    if (!isValidElement<{ value?: unknown; textValue?: string; children?: ReactNode }>(child)) return;
    if (child.type === SelectItem && typeof child.props.value === 'string') {
      map.set(child.props.value, child.props.textValue ?? child.props.children);
      return;
    }
    if (child.props.children !== undefined) {
      collectSelectItemLabels(child.props.children, map);
    }
  });
}

function SelectRoot({
  value: controlledValue,
  defaultValue,
  onValueChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  name,
  size = 'default',
  labels: explicitLabels,
  children,
}: SelectRootProps) {
  const id = useId();
  const { playSound } = useJuice();
  const [value, setValue] = useControllableState<string | undefined>({
    value: controlledValue,
    defaultValue,
    onChange: (next) => {
      if (next !== undefined) onValueChange?.(next);
    },
  });
  const [open, setOpenState] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<Map<string, ReactNode>>(new Map());
  const [labelVersion, setLabelVersion] = useState(0);

  const registerLabel = useCallback((val: string, label: ReactNode) => {
    const prev = labelsRef.current.get(val);
    if (prev !== label) {
      labelsRef.current.set(val, label);
      setLabelVersion((v) => v + 1);
    }
    return () => {
      if (labelsRef.current.get(val) === label) {
        labelsRef.current.delete(val);
      }
    };
  }, []);

  const mergedLabels = useMemo(() => {
    const map = new Map<string, ReactNode>();
    collectSelectItemLabels(children, map);
    for (const [k, v] of labelsRef.current) {
      map.set(k, v);
    }
    if (explicitLabels) {
      for (const [k, v] of Object.entries(explicitLabels)) {
        map.set(k, v);
      }
    }
    return map;
  }, [children, explicitLabels, labelVersion]);

  const setOpen = useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      setOpenState(next);
    },
    [disabled, setOpenState],
  );

  const select = useCallback(
    (next: string) => {
      if (disabled) return;
      if (next !== value) {
        playSound('tap');
        setValue(next);
      }
      setOpen(false);
      triggerRef.current?.focus({ preventScroll: true });
    },
    [disabled, playSound, setOpen, setValue, value],
  );

  const ctx = useMemo<SelectContextValue>(
    () => ({
      id,
      value,
      select,
      open: open && !disabled,
      setOpen,
      disabled,
      name,
      size,
      triggerRef,
      contentRef,
      labels: mergedLabels,
      registerLabel,
      labelVersion,
    }),
    [disabled, id, labelVersion, mergedLabels, name, open, registerLabel, select, setOpen, size, value],
  );

  return (
    <SelectContext.Provider value={ctx}>
      {children}
      {name && value !== undefined && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </SelectContext.Provider>
  );
}

type SelectTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: 'default' | 'sm';
};

const SelectTrigger = /* @__PURE__ */ forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
  { className, size, disabled, children, onClick, onKeyDown, ...rest },
  forwardedRef,
) {
  const ctx = useSelectContext('Trigger');
  const motionEnabled = useJuiceMotionEnabled();
  const isDisabled = Boolean(ctx.disabled || disabled);
  const resolvedSize = size ?? ctx.size;

  return (
    <button
      type="button"
      {...pressEvents}
      data-motion={motionEnabled || undefined}
      data-animate={motionEnabled ? undefined : 'off'}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? `${ctx.id}-content` : undefined}
      disabled={isDisabled}
      data-size={resolvedSize}
      data-state={ctx.open ? 'open' : 'closed'}
      {...rest}
      id={rest.id ?? `${ctx.id}-trigger`}
      ref={composeRefs(ctx.triggerRef, forwardedRef)}
      className={clsx('j-select-trigger', className)}
      onClick={chainEvent(onClick, () => {
        if (!isDisabled) ctx.setOpen(!ctx.open);
      })}
      onKeyDown={chainEvent(onKeyDown, (event) => {
        if (isDisabled) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === ' ' || event.key === 'Enter') {
          if (!ctx.open) {
            event.preventDefault();
            ctx.setOpen(true);
          }
        }
      })}
    >
      <span className="j-select-trigger-value">{children}</span>
      <ChevronDown size={16} aria-hidden="true" className="j-select-chevron j-reveal-arrow" />
    </button>
  );
});

function SelectValue({
  placeholder,
  children,
  className,
}: {
  placeholder?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const ctx = useSelectContext('Value');
  const hasSelection = ctx.value !== undefined && ctx.labels.has(ctx.value);
  const resolved = children ?? (hasSelection ? ctx.labels.get(ctx.value!) : undefined);
  const isPlaceholder = resolved === undefined;
  return (
    <span className={clsx('j-select-value', className)} data-placeholder={isPlaceholder ? 'true' : undefined}>
      {isPlaceholder ? placeholder : resolved}
    </span>
  );
}

// Keep one exit owner whether Content is inline or portalled. Retained
// children read the current open state even as their props are held by Motion.
const SelectVisibility = createContext<{ id: string; open: boolean } | null>(null);

function SelectPresence({ id, open, children }: { id: string; open: boolean; children: ReactNode }) {
  const jm = useJuiceMotion();
  const owner = useContext(SelectVisibility);
  if (owner?.id === id) return <>{children}</>;
  return (
    <SelectVisibility.Provider value={{ id, open }}>
      <jm.adapter.AnimatePresence>
        {(open || !jm.active) && <Fragment key={id}>{open && children}</Fragment>}
      </jm.adapter.AnimatePresence>
    </SelectVisibility.Provider>
  );
}

function SelectPortal({ children, container }: { children?: ReactNode; container?: Element | null }) {
  const ctx = useSelectContext('Portal');
  return (
    <SelectPresence id={ctx.id} open={ctx.open}>
      <JuicePortal container={container}>{children}</JuicePortal>
    </SelectPresence>
  );
}

type SelectContentProps = HTMLAttributes<HTMLDivElement> & {
  side?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  placement?: FloatingPlacement;
};

type SelectSurfaceProps = HTMLAttributes<HTMLDivElement> & {
  anchorRef: RefObject<HTMLElement | null>;
  surfaceRef: RefObject<HTMLDivElement | null>;
  placement: FloatingPlacement;
  gap: number;
};

const SelectSurface = /* @__PURE__ */ forwardRef<HTMLDivElement, SelectSurfaceProps>(function SelectSurface(
  { anchorRef, surfaceRef, placement, gap, style, ...props }, ref,
) {
  const jm = useJuiceMotion();
  const open = useContext(SelectVisibility)?.open ?? false;
  useFloatingPosition(open, anchorRef, surfaceRef, placement, gap, true);
  return <jm.adapter.div {...props} ref={composeRefs(surfaceRef, ref)}
    inert={open ? props.inert : inertValue} aria-hidden={open ? props['aria-hidden'] : true}
    initial={jm.active ? floatingEntrance : false} animate={floatingRest}
    exit={{ ...floatingEntrance, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] } }}
    transition={jm.spring('sheet', { bounded: true })} style={{ position: 'fixed', zIndex: 1002, ...style, animation: 'none' }} />;
});

const SelectContent = /* @__PURE__ */ forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
  { side = 'bottom', align = 'start', sideOffset = 6, placement, className, style, onKeyDown, children, ...rest },
  forwardedRef,
) {
  const ctx = useSelectContext('Content');
  const preferred = placement ?? ((align === 'center' ? side : `${side}-${align}`) as FloatingPlacement);

  useIsomorphicLayoutEffect(() => {
    const node = ctx.contentRef.current;
    if (!ctx.open || !node) return;
    const doc = node.ownerDocument;
    const options = Array.from(node.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"]):not(:disabled)'));
    const selectedEl = options.find((el) => el.getAttribute('aria-selected') === 'true');
    const searchInput = node.querySelector<HTMLInputElement>('input[data-select-search]');
    (searchInput ?? selectedEl ?? options[0] ?? node).focus({ preventScroll: true });

    const onOutside = (event: MouseEvent) => {
      const path = event.composedPath();
      if (path.includes(node) || (ctx.triggerRef.current && path.includes(ctx.triggerRef.current))) return;
      ctx.setOpen(false);
    };
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      ctx.setOpen(false);
      ctx.triggerRef.current?.focus({ preventScroll: true });
    };
    doc.addEventListener('pointerdown', onOutside, true);
    doc.addEventListener('keydown', onEscape);
    return () => {
      doc.removeEventListener('pointerdown', onOutside, true);
      doc.removeEventListener('keydown', onEscape);
    };
  }, [ctx.open, ctx.contentRef, ctx.triggerRef, ctx.setOpen]);

  return (
    <SelectPresence id={ctx.id} open={ctx.open}>
      <SelectSurface
        anchorRef={ctx.triggerRef} surfaceRef={ctx.contentRef} placement={preferred} gap={sideOffset}
        role="listbox"
        tabIndex={-1}
        {...rest}
        id={rest.id ?? `${ctx.id}-content`}
        ref={forwardedRef}
        data-juice-floating="true"
        className={clsx('j-floating-pop', 'j-menu-list', 'j-select-content', className)}
        style={style}
        onKeyDown={chainEvent(onKeyDown, (event: ReactKeyboardEvent<HTMLDivElement>) => {
          if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
            // Consume dismissal before a surrounding form or dialog handles it.
            event.preventDefault();
            event.stopPropagation();
            ctx.setOpen(false);
            ctx.triggerRef.current?.focus({ preventScroll: true });
            return;
          }
          if (event.key === 'Tab') {
            ctx.setOpen(false);
            return;
          }
          const options = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"]):not(:disabled)'),
          );
          if (options.length === 0) return;
          const idx = options.indexOf(event.target as HTMLElement);
          let next: HTMLElement | undefined;
          if (event.key === 'ArrowDown') {
            next = options[(idx + 1) % options.length];
          } else if (event.key === 'ArrowUp') {
            next = options[(idx - 1 + options.length) % options.length];
          } else if (event.key === 'Home') {
            next = options[0];
          } else if (event.key === 'End') {
            next = options.at(-1);
          } else {
            return;
          }
          event.preventDefault();
          next?.focus();
        })}
      >
        {children}
      </SelectSurface>
    </SelectPresence>
  );
});

function SelectGroup({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div role="group" {...props} className={clsx('j-menu-group', className)} />;
}

function SelectLabel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={clsx('j-menu-label', className)} />;
}

type SelectItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> & {
  value: string;
  hint?: ReactNode;
  textValue?: string;
};

const SelectItem = /* @__PURE__ */ forwardRef<HTMLButtonElement, SelectItemProps>(function SelectItem(
  { value, hint, textValue, disabled = false, className, children, onClick, ...rest },
  forwardedRef,
) {
  const ctx = useSelectContext('Item');
  const selected = ctx.value === value;
  const displayLabel = textValue ?? children;

  useIsomorphicLayoutEffect(() => {
    return ctx.registerLabel(value, displayLabel);
  }, [ctx.registerLabel, value, displayLabel]);

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      tabIndex={-1}
      data-selected={selected ? 'true' : undefined}
      data-value={value}
      {...rest}
      ref={forwardedRef}
      className={clsx('j-menu-item', 'j-select-item', className)}
      onClick={chainEvent(onClick, () => {
        if (!disabled) ctx.select(value);
      })}
    >
      <span className="j-select-item-body">
        <span className="j-select-item-label">{children}</span>
        {hint != null && <span className="j-select-item-hint">{hint}</span>}
      </span>
      {selected && <Check size={14} aria-hidden="true" className="j-select-check" />}
    </button>
  );
});

function SelectSeparator({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div role="separator" {...props} className={clsx('j-menu-separator', className)} />;
}

export const SelectMenu = {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Portal: SelectPortal,
  Content: SelectContent,
  Group: SelectGroup,
  Label: SelectLabel,
  Item: SelectItem,
  Separator: SelectSeparator,
};

export type SimpleSelectProps<T extends string = string> = {
  id?: string;
  name?: string;
  options?: readonly SimpleSelectOption<T>[];
  groups?: readonly SimpleSelectGroup<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  onChange?: (value: T) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyLabel?: ReactNode;
  size?: 'default' | 'sm';
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  labels?: {
    searchPlaceholder?: string;
    empty?: ReactNode;
    listbox?: string;
  };
};

export function SimpleSelect<T extends string = string>({
  id,
  name,
  options = [],
  groups = [],
  value,
  defaultValue,
  onValueChange,
  onChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  placeholder = 'Select…',
  searchable = false,
  searchPlaceholder,
  emptyLabel,
  size = 'default',
  disabled = false,
  className,
  contentClassName,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  labels,
}: SimpleSelectProps<T>) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [query, setQuery] = useState('');

  const [selectedValue, setSelectedValue] = useControllableState<T | undefined>({ value, defaultValue });

  const handleSelect = (next: string) => {
    setSelectedValue(next as T);
    setQuery('');
    onValueChange?.(next as T);
    onChange?.(next as T);
  };

  const allOptions = useMemo(() => {
    const list: SimpleSelectOption<T>[] = [...options];
    for (const group of groups) {
      list.push(...group.options);
    }
    return list;
  }, [groups, options]);

  const matches = useCallback(
    (opt: SimpleSelectOption<T>) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      const text = opt.textValue ?? (typeof opt.label === 'string' ? opt.label : opt.value);
      const hintText = typeof opt.hint === 'string' ? opt.hint : '';
      return text.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q) || hintText.toLowerCase().includes(q);
    },
    [query],
  );

  const filteredOptions = useMemo(() => options.filter(matches), [matches, options]);
  const filteredGroups = useMemo(
    () => groups.map((g) => ({ ...g, options: g.options.filter(matches) })).filter((g) => g.options.length > 0),
    [groups, matches],
  );
  const totalVisible = filteredOptions.length + filteredGroups.reduce((acc, g) => acc + g.options.length, 0);

  const resolvedSearchPlaceholder = labels?.searchPlaceholder ?? searchPlaceholder ?? 'Search…';
  const resolvedEmpty = labels?.empty ?? emptyLabel ?? 'No matching options';

  return (
    <SelectRoot
      value={selectedValue}
      onValueChange={handleSelect}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery('');
      }}
      disabled={disabled}
      name={name}
      size={size}
    >
      <SelectTrigger
        id={id}
        size={size}
        className={className}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
      >
        <SelectValue placeholder={placeholder}>
          {allOptions.find(option => option.value === selectedValue)?.label}
        </SelectValue>
      </SelectTrigger>
      <SelectPortal>
        <SelectContent className={contentClassName} aria-label={labels?.listbox ?? ariaLabel}>
          {searchable && (
            <div className="j-select-search-wrap">
              <Search size={13} aria-hidden="true" className="j-select-search-icon" />
              <input
                type="text"
                data-select-search=""
                className="j-select-search-input"
                value={query}
                placeholder={resolvedSearchPlaceholder}
                aria-label={resolvedSearchPlaceholder}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </div>
          )}
          {filteredOptions.map((opt) => (
            <SelectItem
              key={`opt-${opt.value}`}
              value={opt.value}
              disabled={opt.disabled}
              hint={opt.hint}
              textValue={opt.textValue}
            >
              {opt.label}
            </SelectItem>
          ))}
          {filteredGroups.map((group, groupIndex) => (
            <SelectGroup key={`grp-${groupIndex}`}>
              {(groupIndex > 0 || filteredOptions.length > 0) && <SelectSeparator />}
              <SelectLabel>{group.label}</SelectLabel>
              {group.options.map((opt) => (
                <SelectItem
                  key={`gopt-${groupIndex}-${opt.value}`}
                  value={opt.value}
                  disabled={opt.disabled}
                  hint={opt.hint}
                  textValue={opt.textValue}
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
          {totalVisible === 0 && (
            <div role="status" className="j-select-empty">
              {resolvedEmpty}
            </div>
          )}
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  );
}

type LegacySelectProps<T extends string> = {
  id?: string;
  name?: string;
  label?: string;
  options: readonly SelectOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  toggleLabel?: string;
  hint?: ReactNode;
  error?: string;
  disabled?: boolean;
  query?: string;
  onQueryChange?: (query: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  style?: CSSProperties;
};

function LegacySelect<T extends string>({
  id,
  name,
  label,
  options,
  value: controlledValue,
  defaultValue,
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search options',
  emptyLabel = 'No matching options',
  toggleLabel,
  hint,
  error,
  disabled = false,
  query: controlledQuery,
  onQueryChange,
  open: controlledOpen,
  onOpenChange,
  className,
  style,
}: LegacySelectProps<T>) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const fieldRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = `${inputId}-options`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useControllableState<T | undefined>({
    value: controlledValue,
    defaultValue,
    onChange: onChange && ((next) => { if (next !== undefined) onChange(next); }),
  });
  const [query, setQuery] = useControllableState({ value: controlledQuery, defaultValue: '', onChange: onQueryChange });
  const [open, setOpen] = useControllableState({ value: controlledOpen, defaultValue: false, onChange: onOpenChange });
  const [highlighted, setHighlighted] = useState<T>();
  const expanded = open && !disabled;
  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return options.filter((option) => option.label.toLowerCase().includes(search) || option.value.toLowerCase().includes(search));
  }, [options, query]);
  const items = useMemo(() => filtered.filter((opt) => !opt.disabled).map((option) => option.value), [filtered]);
  const active = items.find((item) => item === highlighted)
    ?? items.find((item) => item === value) ?? items[0];
  const { onKeyDown } = useRovingFocus({ items, active: active ?? ('' as T), onSelect: setHighlighted });
  const { playSound } = useJuice();

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setHighlighted(undefined);
  }, [setOpen, setQuery]);

  useEffect(() => {
    if (!expanded) return;
    const doc = fieldRef.current?.ownerDocument;
    if (!doc) return;
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const path = event.composedPath();
      if (
        (fieldRef.current && path.includes(fieldRef.current)) ||
        (popoverRef.current && path.includes(popoverRef.current))
      ) return;
      close();
    };
    doc.addEventListener('pointerdown', onPointerDown, true);
    return () => doc.removeEventListener('pointerdown', onPointerDown, true);
  }, [expanded, close]);

  useEffect(() => {
    if (!expanded || active === undefined) return;
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>(`[data-option-value="${CSS.escape ? CSS.escape(active) : active}"]`);
    if (!list || !option || list.scrollHeight <= list.clientHeight) return;
    const bounds = list.getBoundingClientRect();
    const item = option.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [active, items, expanded]);

  function choose(next: T) {
    if (next !== value) {
      playSound('tap');
      setValue(next);
    }
    close();
    inputRef.current?.focus();
  }

  return (
    <div
      ref={fieldRef}
      className={clsx('j-field', className)}
      style={style}
      onBlur={(event) => {
        const nextFocus = event.relatedTarget as Node | null;
        if (
          expanded &&
          nextFocus &&
          !event.currentTarget.contains(nextFocus) &&
          !popoverRef.current?.contains(nextFocus)
        ) {
          close();
        }
      }}
    >
      <FieldSurfaceStyles />
      {label && <div className="j-field-label-row"><label htmlFor={inputId}>{label}</label></div>}
      {name && <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />}
      <div ref={anchorRef} className="j-input-box" data-invalid={error ? true : undefined} style={{ opacity: disabled ? 0.55 : undefined }}>
        <input
          ref={inputRef}
          id={inputId}
          role="combobox"
          className="j-input-el"
          autoComplete="off"
          disabled={disabled}
          value={expanded ? query : selected?.label ?? ''}
          placeholder={expanded ? searchPlaceholder : placeholder}
          aria-describedby={describedBy(inputId, hint, error)}
          aria-invalid={error ? true : undefined}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={expanded && active !== undefined ? `${listId}-${filtered.findIndex((o) => o.value === active)}` : undefined}
          onFocus={(event) => { if (!expanded) event.currentTarget.select(); }}
          onClick={() => { if (!expanded) setOpen(true); }}
          onChange={(event) => {
            setOpen(true);
            setQuery(event.currentTarget.value);
            setHighlighted(undefined);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && expanded) {
              event.preventDefault();
              event.stopPropagation();
              close();
              return;
            }
            if (event.key === 'Enter' && expanded) {
              event.preventDefault();
              if (active !== undefined) choose(active);
              return;
            }
            if (!expanded && ['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
              event.preventDefault();
              setOpen(true);
              if (event.key === 'ArrowUp') setHighlighted(items.at(-1));
              return;
            }
            if (expanded && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) onKeyDown(event);
          }}
        />
        <IconButton
          label={toggleLabel ?? `${expanded ? 'Close' : 'Open'} ${label ?? 'options'}`}
          aria-expanded={expanded}
          size="xs"
          variant="ghost"
          disabled={disabled}
          tabIndex={-1}
          onClick={() => {
            if (expanded) close();
            else setOpen(true);
            inputRef.current?.focus();
          }}
        >
          <ChevronDown size={16} aria-hidden="true" className="j-reveal-arrow" />
        </IconButton>
      </div>
      <SelectPresence id={listId} open={expanded}>
        <JuicePortal>
          <SelectSurface surfaceRef={popoverRef} anchorRef={anchorRef} placement="bottom-start" gap={6} data-juice-floating="true" className="j-floating-pop j-menu-list j-select-content">
            <div ref={listRef} id={listId} role="listbox" aria-label={label ?? placeholder} style={{ maxHeight: 184, overflowY: 'auto' }}>
              {filtered.map((option, index) => (
                <div
                  key={option.value}
                  id={`${listId}-${index}`}
                  role="option"
                  data-option-value={option.value}
                  aria-selected={option.value === value}
                  aria-disabled={option.disabled || undefined}
                  className="j-menu-item j-select-item"
                  data-highlighted={option.value === active || undefined}
                  onMouseMove={() => { if (!option.disabled) setHighlighted(option.value); }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => { if (!option.disabled) choose(option.value); }}
                >
                  <span className="j-select-item-body">
                    <span className="j-select-item-label">{option.label}</span>
                    {option.hint != null && <span className="j-select-item-hint">{option.hint}</span>}
                  </span>
                  {option.value === value && <Check size={14} aria-hidden="true" className="j-select-check" />}
                </div>
              ))}
            </div>
            {filtered.length === 0 && <div role="status" className="j-select-empty">{emptyLabel}</div>}
          </SelectSurface>
        </JuicePortal>
      </SelectPresence>
      <FieldDescription id={inputId} hint={hint} error={error} />
    </div>
  );
}

function SelectComponent<T extends string = string>(props: LegacySelectProps<T> | SelectRootProps) {
  if ('options' in props && Array.isArray(props.options)) {
    return <LegacySelect {...(props as LegacySelectProps<T>)} />;
  }
  return <SelectRoot {...(props as SelectRootProps)} />;
}

export const Select = /* @__PURE__ */ Object.assign(SelectComponent, SelectMenu);

const radioCardStyles = `
  .j-radio-card:has(> input:focus-visible) {
    outline: 2px solid var(--juice-signal);
    outline-offset: 2px;
  }
  .j-radio-card:has(> input:disabled) { cursor: default; opacity: 0.55; }
`;

export function RadioCard({
  label,
  children,
  className,
  checked: controlledChecked,
  defaultChecked = false,
  disabled,
  onChange,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'children' | 'className'> & {
  label: ReactNode;
  children?: ReactNode;
  className?: string;
  onChange?: InputHTMLAttributes<HTMLInputElement>['onChange'];
}) {
  return (
    <>
      <style href="juice-foundation-radio-card" precedence="default">{radioCardStyles}</style>
      <label
        {...pressEvents}
        data-juice-pressable=""
        data-disabled={disabled || undefined}
        className={clsx('j-radio-card', className)}
        data-checked={controlledChecked ? true : undefined}
        style={{ position: 'relative' }}
      >
        <input
          {...rest}
          type="radio"
          checked={controlledChecked}
          defaultChecked={controlledChecked === undefined ? defaultChecked : undefined}
          disabled={disabled}
          onChange={onChange}
          style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
        />
        <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{label}</span>
        {children}
        <span className="j-radio-dot" aria-hidden="true">
          <span className="j-radio-dot-inner" />
        </span>
      </label>
    </>
  );
}

export function NumberField({
  id,
  label,
  name,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  value: controlledValue,
  defaultValue = 0,
  onChange,
  disabled = false,
}: {
  id?: string;
  label: string;
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}) {
  const { playSound } = useJuice();
  const labelId = useId();
  const [raw, setValue] = useControllableState({ value: controlledValue, defaultValue, onChange });
  const { value, decrease, increase, decimals } = numberFieldReading(raw, min, max, step);

  function change(next: number) {
    playSound('tap');
    setValue(next);
  }

  return (
    <div id={id} className="j-field-label-row j-number-row">
      <span data-part="label" id={labelId}>{label}</span>
      <div className="j-num-stepper" data-part="stepper" {...pressEvents} role="group" aria-labelledby={labelId}>
        {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        <button className="j-num-btn j-press-icon" data-part="decrease" data-motion-press="true" type="button"
          aria-label={`Decrease ${label}`} disabled={disabled || decrease >= value} onClick={() => change(decrease)}>
          <Minus size={14} aria-hidden="true" />
        </button>
        <output className="j-num-val" data-part="value" aria-label={`${label}: ${value}`}>
          <span aria-hidden="true"><RollingNumber value={value} decimals={decimals} /></span>
        </output>
        <button className="j-num-btn j-press-icon" data-part="increase" data-motion-press="true" type="button"
          aria-label={`Increase ${label}`} disabled={disabled || increase <= value} onClick={() => change(increase)}>
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

type ShowcaseProps = { id?: string };

const variants = ['primary', 'secondary', 'signal', 'outline', 'ghost', 'danger', 'link'] as const;
const variantOptions = variants.map((v) => ({ value: v, label: `${v[0]!.toUpperCase()}${v.slice(1)}` }));
const sizeOptions = [
  { value: 'xs', label: 'XS' },
  { value: 'sm', label: 'SM' },
  { value: 'md', label: 'MD' },
  { value: 'lg', label: 'LG' },
] as const;

export function ButtonKit({ id = 'button-kit' }: ShowcaseProps = {}) {
  const button = useRef<HTMLButtonElement>(null);
  const [variant, setVariant] = useState<ButtonVariant>('primary');
  const [size, setSize] = useState<(typeof sizeOptions)[number]['value']>('md');
  const [loading, setLoading] = useState(false);
  const [presses, setPresses] = useState(0);
  const saved = presses % 2 === 1;

  useJuiceAgentNode(id, 'ButtonKit', { variant, size, loading, presses, saved }, {
    setVariant: (value: string) => {
      const next = variants.find((item) => item === value);
      if (!next) return false;
      setVariant(next);
    },
    setSize: (value: string) => {
      const next = sizeOptions.find((item) => item.value === value);
      if (!next) return false;
      setSize(next.value);
    },
    toggleLoading: () => setLoading((current) => !current),
    triggerPress: () => {
      if (loading || !button.current) return false;
      button.current.click();
    },
  });

  return (
    <div id={id} className="j-slab j-task-card j-button-kit">
      <div className="j-kit-heading">
        <strong>Reading list</strong>
        <span className="j-button-swap" role="status" aria-atomic="true">
          <span aria-hidden={saved}>0 articles</span>
          <span aria-hidden={!saved}>1 article</span>
        </span>
      </div>
      <div className="j-button-controls">
        <div className="j-button-preview">
          <Button
            ref={button}
            variant={variant}
            size={size}
            loading={loading}
            pressed={saved}
            sound
            onClick={() => setPresses((current) => current + 1)}
            leftIcon={
              <span className="j-button-swap" aria-hidden="true">
                <Bookmark size={15} aria-hidden={saved} />
                <Check size={15} aria-hidden={!saved} />
              </span>
            }
          >
            <span className="j-button-swap">
              <span aria-hidden={saved}>Save article</span>
              <span aria-hidden={!saved}>Saved to list</span>
            </span>
          </Button>
        </div>
        <SegmentedControl
          className="j-button-variants"
          options={variantOptions}
          value={variant}
          onChange={setVariant}
          aria-label="Button variant"
        />
        <div className="j-field-label-row">
          <span>Size</span>
          <SegmentedControl options={sizeOptions} value={size} onChange={setSize} aria-label="Button size" />
        </div>
        <label className="j-field-label-row" style={{ cursor: 'pointer', minHeight: 32 }}>
          <span>Loading</span>
          <Switch checked={loading} onChange={setLoading} aria-label="Loading" />
        </label>
      </div>
    </div>
  );
}

const defaultSlug = 'juice-bench';

export function InputFields({ id = 'input-fields' }: ShowcaseProps = {}) {
  const [slug, setSlug] = useState(defaultSlug);
  const [secret, setSecret] = useState('whsec_demo_secret');
  const secretId = useId();
  const error = !slug.trim() ? 'Enter a project slug.' : /\s/.test(slug) ? 'A slug cannot contain spaces.' : undefined;

  useJuiceAgentNode(id, 'InputFields', { slug, error, hasSecret: secret.length > 0 }, {
    setSlug: (value: string) => { if (typeof value === 'string') setSlug(value); },
    triggerError: () => setSlug('invalid slug'),
    resetValid: () => setSlug(defaultSlug),
  });

  return (
    <div id={id} className="j-slab j-task-card j-credentials">
      <div className="j-kit-heading">
        <strong>Project credentials</strong>
        <Badge tone={error ? 'danger' : 'neutral'}>{error ? 'Check slug' : 'Settings'}</Badge>
      </div>
      <div className="j-credentials-fields" onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          const secretInput = event.currentTarget.querySelector<HTMLInputElement>(`[id="${secretId}"]`);
          secretInput?.focus();
        }
      }}>
        <TextField label="Project Slug" prefix={<Link2 size={16} aria-hidden="true" />} value={slug} onChange={setSlug} placeholder="my-project" error={error} spellCheck={false} />
        <TextField
          id={secretId}
          label="Webhook Secret"
          prefix={<KeyRound size={16} aria-hidden="true" />}
          type="password"
          value={secret}
          onChange={setSecret}
          placeholder="whsec_…"
          aria-keyshortcuts="Meta+K Control+K"
          suffix={<Kbd>⌘K</Kbd>}
          clearable
        />
      </div>
    </div>
  );
}

const regionCities = [
  { value: 'us-east-1', city: 'Virginia' },
  { value: 'eu-central-1', city: 'Frankfurt' },
  { value: 'ap-northeast-1', city: 'Tokyo' },
  { value: 'us-west-2', city: 'Oregon' },
] as const;

const regions = regionCities.map(({ value, city }) => ({ value, label: `${value} · ${city}` }));
const westToEast = [regionCities[3], regionCities[0], regionCities[1], regionCities[2]];
type Region = (typeof regionCities)[number]['value'];

export function SelectCombobox({ id = 'select-combobox' }: ShowcaseProps = {}) {
  const [region, setRegion] = useState<Region>('us-east-1');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  useJuiceAgentNode(id, 'SelectCombobox', { region, query, open }, {
    selectRegion: (value: string) => {
      const selected = regions.find((option) => option.value === value);
      if (!selected) return;
      setRegion(selected.value);
      setQuery('');
      setOpen(false);
    },
    filterQuery: (value: string) => {
      if (typeof value !== 'string') return;
      setQuery(value);
      setOpen(true);
    },
  });

  return (
    <div id={id} className="j-slab j-task-card j-region">
      <div className="j-kit-heading">
        <strong>Deployment target</strong>
        <Badge><Globe2 size={13} aria-hidden="true" /> {regions.length} regions</Badge>
      </div>
      <div className="j-region-route" aria-hidden="true">
        {westToEast.map(({ value, city }) => (
          <span key={value} data-current={region === value || undefined}>
            <i />{city}
          </span>
        ))}
      </div>
      <div>
        <Select
          label="Deployment Region"
          options={regions}
          value={region}
          onChange={setRegion}
          query={query}
          onQueryChange={setQuery}
          open={open}
          onOpenChange={setOpen}
        />
      </div>
    </div>
  );
}

const plans = [
  { value: 'hobby', label: 'Hobby', icon: Sprout, price: '$0' },
  { value: 'pro', label: 'Pro', icon: Blocks, price: '$20' },
  { value: 'enterprise', label: 'Enterprise', icon: Building2, price: 'Custom' },
] as const;
const addons = [
  { key: 'edge-cache', label: 'Edge Cache' },
  { key: 'ddos-shield', label: 'DDoS Shield' },
] as const;
type Plan = (typeof plans)[number]['value'];
type AddonKey = (typeof addons)[number]['key'];

export function ChoiceCards({ id = 'choice-cards' }: ShowcaseProps = {}) {
  const radioName = useId();
  const { playSound } = useJuice();
  const [plan, setPlan] = useState<Plan>('hobby');
  const [enabledAddons, setEnabledAddons] = useState<AddonKey[]>([]);
  const allEnabled = enabledAddons.length === addons.length;

  function selectPlan(next: Plan) {
    if (next === plan || !plans.some((option) => option.value === next)) return;
    playSound('latch');
    setPlan(next);
  }

  function setAddon(key: AddonKey, checked: boolean) {
    setEnabledAddons((current) => {
      if (checked) return current.includes(key) ? current : [...current, key];
      return current.filter((item) => item !== key);
    });
  }

  useJuiceAgentNode(id, 'ChoiceCards', { plan, addons: enabledAddons, allEnabled }, {
    selectPlan,
    toggleAddon: (name: string) => {
      if (typeof name !== 'string') return;
      const addon = addons.find(({ key, label }) => key === name || label.toLowerCase() === name.toLowerCase());
      if (!addon) return;
      const checked = !enabledAddons.includes(addon.key);
      playSound(checked ? 'latch' : 'tap');
      setAddon(addon.key, checked);
    },
  });

  return (
    <div id={id} className="j-slab j-task-card j-plans">
      <div className="j-kit-heading">
        <strong>Deployment plan</strong>
        <span role="status">{plans.find((item) => item.value === plan)?.label}</span>
      </div>
      <div className="j-plans-options" role="radiogroup" aria-label="Deployment plan">
        {plans.map(({ value, label, price, icon: Icon }) => (
          <RadioCard
            key={value}
            name={radioName}
            value={value}
            checked={plan === value}
            label={<span className="j-plan-name"><Icon size={17} aria-hidden="true" />{label} <span>{price}</span></span>}
            onChange={() => selectPlan(value)}
          />
        ))}
      </div>
      <div className="j-plan-extras" role="group" aria-label="Plan add-ons">
        <label className="j-field-label-row">
          <span>Select all add-ons <span className="j-field-hint">(<RollingNumber value={enabledAddons.length} motion="step" />/{addons.length})</span></span>
          <Checkbox
            checked={allEnabled}
            indeterminate={enabledAddons.length > 0 && !allEnabled}
            aria-label="Select all add-ons"
            onChange={(checked) => setEnabledAddons(checked ? addons.map(({ key }) => key) : [])}
          />
        </label>
        {addons.map(({ key, label }) => (
          <label key={key} className="j-field-label-row">
            <span>{label}</span>
            <Checkbox checked={enabledAddons.includes(key)} aria-label={label} onChange={(checked) => setAddon(key, checked)} />
          </label>
        ))}
      </div>
    </div>
  );
}

const instanceRange = { min: 1, max: 32, step: 1 };
const memoryRange = { min: 512, max: 8192, step: 256 };

export function RangeNumberKit({ id = 'range-number-kit' }: ShowcaseProps = {}) {
  const [instances, setInstances] = useState(8);
  const [memory, setMemory] = useState(2048);

  useJuiceAgentNode(id, 'RangeNumberKit', { instances, memory }, {
    setInstances: (value: number) => {
      if (!Number.isFinite(value)) return false;
      setInstances(createStepScale(instanceRange.min, instanceRange.max, instanceRange.step).snap(value));
    },
    setMemory: (value: number) => {
      if (!Number.isFinite(value)) return false;
      setMemory(createStepScale(memoryRange.min, memoryRange.max, memoryRange.step).snap(value));
    },
  });

  return (
    <div id={id} className="j-slab j-task-card j-compute-limits">
      <Slider label="Memory" description="256 MB per step" {...memoryRange} value={memory} onChange={setMemory} unit="MB" />
      <NumberField label="Max instances" {...instanceRange} value={instances} onChange={setInstances} />
    </div>
  );
}

const days = [18, 19, 20, 21, 22, 23, 24];

export function TagCalendarKit({ id = 'tag-calendar-kit' }: ShowcaseProps = {}) {
  const { playSound } = useJuice();
  const tagInputId = useId();
  const tagInputRef = useRef<HTMLInputElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const tagArea = useContentHeight(useJuiceMotionEnabled());
  const [tags, setTags] = useState(['react', 'vue', 'typescript']);
  const [editing, setEditing] = useState(false);
  const [draftTag, setDraftTag] = useState('');
  const [dates, setDates] = useState({ start: 18, end: 24, pickingEnd: false });

  useEffect(() => {
    if (editing) tagInputRef.current?.focus();
  }, [editing]);

  function addTag(tag: string) {
    if (typeof tag !== 'string') return;
    const next = tag.trim();
    if (!next || tags.some((item) => item.toLowerCase() === next.toLowerCase())) return;
    setTags((current) => [...current, next]);
    playSound('latch');
  }

  function removeTag(tag: string) {
    if (!tags.includes(tag)) return;
    setTags((current) => current.filter((item) => item !== tag));
  }

  function finishEditing() {
    setDraftTag('');
    setEditing(false);
    addButtonRef.current?.focus();
  }

  function selectDate(day: number) {
    if (!days.includes(day)) return;
    playSound('tap');
    setDates(({ start, pickingEnd }) => pickingEnd
      ? { start: Math.min(start, day), end: Math.max(start, day), pickingEnd: false }
      : { start: day, end: day, pickingEnd: true });
  }

  const dateLabel = (dates.start === dates.end) ? `Nov ${dates.start}` : `Nov ${dates.start} – Nov ${dates.end}`;
  const canAddTag = Boolean(draftTag.trim()) && !tags.some((tag) => tag.toLowerCase() === draftTag.trim().toLowerCase());

  useJuiceAgentNode(id, 'TagCalendarKit', { tags, dates }, { addTag, removeTag, selectDate });

  return (
    <div id={id} className="j-slab j-task-card j-release-filters">
      <div className="j-kit-heading">
        <strong>Release filters</strong>
        <span role="status"><RollingNumber value={tags.length} motion="step" /> {tags.length === 1 ? 'tag' : 'tags'}</span>
      </div>
      <div><div className="j-tag-editor" ref={tagArea}>
        <div role="group" aria-label="Tags">
          {tags.map((tag) => (
            <Tag
              key={tag}
              removeLabel={`Remove ${tag} tag`}
              onRemove={() => {
                removeTag(tag);
                (editing ? tagInputRef.current : addButtonRef.current)?.focus();
              }}
            >
              {tag}
            </Tag>
          ))}
          <Button
            ref={addButtonRef}
            variant="outline"
            size="xs"
            aria-expanded={editing}
            aria-controls={editing ? tagInputId : undefined}
            onClick={() => { if (editing) finishEditing(); else setEditing(true); }}
            leftIcon={<Plus size={12} aria-hidden="true" />}
          >
            Add tag
          </Button>
        </div>
        {editing && (
          <TextField
            id={tagInputId}
            ref={tagInputRef}
            aria-label="New tag"
            placeholder="New tag"
            value={draftTag}
            onChange={setDraftTag}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'Escape' || event.key === 'Enter') event.preventDefault();
              if (event.key === 'Escape') finishEditing();
              if (event.key === 'Enter' && canAddTag) {
                addTag(draftTag);
                finishEditing();
              }
            }}
            suffix={<Button size="xs" disabled={!canAddTag} onClick={() => {
              addTag(draftTag);
              finishEditing();
            }}>Add</Button>}
          />
        )}
      </div></div>
      <div className="j-release-calendar">
        <div className="j-field-label-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Calendar size={13} aria-hidden="true" /> {dates.pickingEnd ? 'Pick end date' : 'Date range'}</span>
          <output>{dateLabel}</output>
        </div>
        <div role="group" aria-label="November date range" className="j-date-range">
          {days.map((day) => {
            const endpoint = day === dates.start || day === dates.end;
            const included = day >= dates.start && day <= dates.end;
            return (
              <Button
                key={day}
                size="sm"
                variant={endpoint ? 'signal' : included ? 'secondary' : 'ghost'}
                data-range-start={day === dates.start || undefined}
                data-range-end={day === dates.end || undefined}
                aria-label={`November ${day}`}
                aria-pressed={included}
                onClick={() => selectDate(day)}
              >
                {day}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const settings = [
  { key: 'zero-downtime-deploy', label: 'Zero-Downtime Deploy', detail: 'Keep the current version live until ready.', icon: Rocket },
  { key: 'preview-comments', label: 'Preview Comments', detail: 'Let reviewers comment on previews.', icon: MessageCircle },
  { key: 'strict-typecheck', label: 'Strict Typecheck', detail: 'Block releases with type errors.', icon: ShieldCheck },
] as const;

type SettingKey = (typeof settings)[number]['key'];

export function SettingsRows({ id = 'settings-rows' }: ShowcaseProps = {}) {
  const { playSound } = useJuice();
  const [enabled, setEnabled] = useState<Record<SettingKey, boolean>>({
    'zero-downtime-deploy': true,
    'preview-comments': false,
    'strict-typecheck': true,
  });
  const activeCount = settings.filter(({ key }) => enabled[key]).length;

  useJuiceAgentNode(id, 'SettingsRows', { settings: enabled, activeCount }, {
    toggleSetting: (value: string) => {
      if (typeof value !== 'string') return;
      const setting = settings.find(({ key, label }) => key === value || label.toLowerCase() === value.toLowerCase());
      if (!setting) return;
      playSound(enabled[setting.key] ? 'tap' : 'latch');
      setEnabled((current) => ({ ...current, [setting.key]: !current[setting.key] }));
    },
    enableAll: () => {
      if (activeCount === settings.length) return;
      playSound('latch');
      setEnabled({ 'zero-downtime-deploy': true, 'preview-comments': true, 'strict-typecheck': true });
    },
  });

  const descriptionId = useId();
  return (
    <div id={id} className="j-slab j-task-card j-deploy-options">
      <div className="j-kit-heading">
        <strong>Deployment settings</strong>
        <span role="status" aria-atomic="true">
          <RollingNumber value={activeCount} />/{settings.length} active
        </span>
      </div>
      <div>
        {settings.map(({ key, label, detail, icon: Icon }) => (
          <label key={key} className="j-deploy-option" data-setting={key} data-on={enabled[key] || undefined}>
            <span className="j-deploy-icon" aria-hidden="true"><Icon size={20} /></span>
            <span>
              <strong>{label}</strong>
              <span id={descriptionId + key}>{detail}</span>
            </span>
            <Switch checked={enabled[key]} aria-label={label} aria-describedby={descriptionId + key}
              onChange={(checked) => setEnabled((current) => ({ ...current, [key]: checked }))} />
          </label>
        ))}
      </div>
    </div>
  );
}

type UploadFile = { id: string; name: string; size: string; progress: number };

const sampleFiles: UploadFile[] = [
  { id: 'sample-tokens', name: 'tokens.json', size: '4.2 KB', progress: 0 },
  { id: 'sample-schema', name: 'schema.sql', size: '18.6 KB', progress: 0 },
];

function formatFileSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function FileDropzone({ id = 'file-dropzone' }: ShowcaseProps = {}) {
  const { playSound } = useJuice();
  const animate = useJuiceMotionEnabled();
  const list = useContentHeight(animate);
  const fileInput = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const nextFileId = useRef(0);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<UploadFile[]>([]);
  const uploading = files.some(file => file.progress < 100);
  const status = !files.length ? 'idle' : uploading ? 'uploading' : 'complete';
  const progress = files.length ? Math.floor(files.reduce((sum, file) => sum + file.progress, 0) / files.length) : 0;

  // Local demo only. Keep finished rows intact when adding another batch.
  useEffect(() => {
    if (!uploading) return;
    const timer = setInterval(() => setFiles(current => current.map(file => {
      if (file.progress === 100) return file;
      const increment = file.id === 'sample-schema' ? 4 : 6;
      return { ...file, progress: Math.min(100, file.progress + increment) };
    })), 100);
    return () => clearInterval(timer);
  }, [uploading]);

  function acceptFiles(selectedFiles: FileList | null) {
    if (!selectedFiles?.length) return;
    const next = Array.from(selectedFiles, file => ({
      id: `upload-${nextFileId.current++}`,
      name: file.name,
      size: formatFileSize(file.size),
      progress: 0,
    }));
    setFiles(current => [...current, ...next]);
    playSound('tap');
  }

  function simulateUpload() {
    if (uploading) return;
    setFiles(current => [...current.filter(file => !sampleFiles.some(sample => sample.id === file.id)), ...sampleFiles]);
    playSound('tap');
  }
  function clearFiles() { setFiles([]); }

  useJuiceAgentNode(id, 'FileDropzone', { status, files, progress }, { simulateUpload, clearFiles });

  return (
    <div id={id} className="j-slab j-task-card j-upload" data-animate={animate ? undefined : 'off'}>
      <div className="j-kit-heading">
        <strong>Project assets</strong>
        <span className="j-upload-total">
          <span role="status" aria-atomic="true">
            <RollingNumber value={files.length} /> {files.length === 1 ? 'file' : 'files'}
            {files.length > 0 && <span className="j-sr-only">{uploading ? ' · Uploading assets' : ' · Upload complete'}</span>}
          </span>
          {uploading && <span aria-hidden="true"> · <RollingNumber value={progress} suffix="%" motion="step" /></span>}
          {status === 'complete' && <Check size={15} aria-hidden="true" />}
        </span>
      </div>
      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          acceptFiles(event.currentTarget.files);
          event.currentTarget.value = '';
        }}
      />
      <div
        className="j-upload-target"
        data-dragging={dragging || undefined}
        onDragEnter={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          acceptFiles(event.dataTransfer.files);
        }}
      >
        <span className="j-upload-folder" aria-hidden="true">
          <span><FileCode2 size={19} /></span>
          <span><ImageIcon size={18} /></span>
          <i />
        </span>
        <strong>{dragging ? 'Release to add files' : 'Drop assets here'}</strong>
        <Button ref={chooseButton} leftIcon={<Upload size={15} aria-hidden="true" />} onClick={() => fileInput.current?.click()}>
          Choose files
        </Button>
      </div>
      <div>
        <div ref={list} className="j-upload-list">
          {files.map(file => (
            <div key={file.id} className="j-upload-row" data-done={file.progress === 100 || undefined}>
              <span className="j-upload-kind" aria-hidden="true">
                {file.progress === 100 ? <Check size={17} /> :
                  /\.(png|webp|jpe?g|gif|svg|avif)$/i.test(file.name) ? <ImageIcon size={17} /> :
                    /\.(json|sql|tsx?|jsx?|css|html)$/i.test(file.name) ? <FileCode2 size={17} /> : <File size={17} />}
              </span>
              <div>
                <div className="j-upload-info">
                  <bdi>{file.name}</bdi>
                  <span>{file.size}</span>
                </div>
                <Progress compact label={`Upload progress for ${file.name}`} value={file.progress} />
              </div>
              <IconButton label={`Remove ${file.name}`} variant="ghost" onClick={() => {
                setFiles(current => current.filter(item => item.id !== file.id));
                chooseButton.current?.focus();
              }}>
                <X size={15} aria-hidden="true" />
              </IconButton>
            </div>
          ))}
        </div>
      </div>
      <div className="j-upload-actions">
        <Button variant="ghost" size="sm" disabled={uploading} onClick={simulateUpload}>Simulate upload</Button>
        {files.length > 0 ? <Button variant="ghost" size="sm" onClick={() => {
          clearFiles();
          chooseButton.current?.focus();
        }}>Clear files</Button> : <span>Local demo</span>}
      </div>
    </div>
  );
}
