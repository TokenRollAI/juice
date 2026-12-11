"use client";
import {
  Children,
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
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  type TextareaHTMLAttributes,
} from 'react';
import { clsx } from 'clsx';
import { Calendar, Check, ChevronDown, Loader2, Minus, Plus, Search, Upload, X } from 'lucide-react';
import {
  chainEvent,
  composeRefs,
  renderSlottedElement,
  useControllableState,
  useIsomorphicLayoutEffect,
  useJuice,
  useJuiceAgentNode,
  useJuiceMotion,
  useRovingFocus,
  useScrubDrag,
  type SlottableProps,
} from './behaviors.tsx';
import { playJuiceSound, type JuiceSoundName } from './sound.ts';
import { Badge, Checkbox, Kbd, RollingNumber, SegmentedControl, Switch } from './components.tsx';
import { floatingEntrance, floatingRest, useFloatingPosition, type FloatingPlacement } from './components-portal-floating.tsx';
import { JuicePortal } from './components-composable.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'signal' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    pressed?: boolean;
    sound?: boolean | JuiceSoundName;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    pressed,
    sound = false,
    leftIcon,
    rightIcon,
    asChild,
    render,
    children,
    className,
    disabled,
    type = 'button',
    onClick,
    ...rest
  },
  forwardedRef,
) {
  const jm = useJuiceMotion();
  const isIcon = size.startsWith('icon') || className?.split(/\s+/).includes('j-icon-btn');
  const isDisabled = Boolean(disabled || loading);

  const buttonProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
    'data-pressed': pressed ?? rest['aria-pressed'],
    ...rest,
    type,
    className: clsx('j-btn', className),
    'data-variant': variant,
    'data-size': size,
    disabled: isDisabled,
    style: loading ? {
      ...(variant === 'danger' && { background: 'var(--juice-danger-ink, var(--juice-danger))' }),
      ...rest.style,
      opacity: 1,
    } : rest.style,
    'aria-busy': loading || rest['aria-busy'],
    'aria-pressed': pressed ?? rest['aria-pressed'],
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (sound && !disabled && !loading) {
        playJuiceSound(sound === true ? 'tap' : sound);
      }
      onClick?.(e);
    },
  };

  if (typeof render === 'function') {
    return render({ ...buttonProps, children, ref: forwardedRef });
  }

  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as ReactElement, buttonProps, forwardedRef, {
      asChild,
      children,
      wrapChildren:
        leftIcon || rightIcon
          ? (inner) => (
              <>
                {leftIcon}
                {inner}
                {rightIcon}
              </>
            )
          : undefined,
    });
  }

  const press = jm.active && !isDisabled;
  // Keep the same DOM button (and focus/ref) when loading or policy changes.
  return (
    <jm.adapter.button {...buttonProps} ref={forwardedRef}
      data-motion={jm.active || undefined}
      data-motion-press={press || undefined}
      whileTap={press ? { scale: isIcon ? 0.96 : 0.985, y: 0.75 } : undefined}
      transition={jm.spring('snappy')}
    >
      {loading && (
        <Loader2
          size={14}
          aria-hidden="true"
          className={clsx('j-btn-spinner', jm.active && 'j-btn-spinner-spin')}
          style={{ position: 'static', flexShrink: 0 }}
        />
      )}
      {(!loading || !isIcon) && (
        <span className="j-btn-content">{leftIcon}{children}{rightIcon}</span>
      )}
    </jm.adapter.button>
  );
});

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }> & {
    label: string;
    variant?: ButtonVariant;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    loading?: boolean;
    pressed?: boolean;
    sound?: boolean | JuiceSoundName;
  };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
    variant = 'secondary',
    size = 'sm',
    children,
    className,
    style,
    ...rest
  },
  forwardedRef,
) {
  return (
    <Button
      {...rest}
      ref={forwardedRef}
      variant={variant}
      size={size}
      className={clsx('j-icon-btn', className)}
      aria-label={label}
      style={style}
    >
      {children}
    </Button>
  );
});

// Bare Input primitive (Issue #21)
export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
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
      <div id={`${id}-error`} aria-live="polite" className="j-field-error" style={{ display: error ? undefined : 'contents' }}>
        {error}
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

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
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
        {clearable && value && !disabled && !readOnly && (
          <IconButton
            label={clearLabel ?? `Clear ${label ?? rest['aria-label'] ?? 'input'}`}
            variant="ghost"
            size="xs"
            onClick={() => {
              setValue('');
              inputRef.current?.focus();
            }}
          >
            <X size={13} aria-hidden="true" />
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

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({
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

const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
  { className, size, disabled, children, onClick, onKeyDown, ...rest },
  forwardedRef,
) {
  const ctx = useSelectContext('Trigger');
  const jm = useJuiceMotion();
  const isDisabled = Boolean(ctx.disabled || disabled);
  const resolvedSize = size ?? ctx.size;

  return (
    <button
      type="button"
      data-motion={jm.active || undefined}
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
      <ChevronDown size={14} aria-hidden="true" className="j-select-chevron" data-open={ctx.open ? 'true' : undefined} />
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

function SelectPortal({ children, container }: { children?: ReactNode; container?: Element | null }) {
  const ctx = useSelectContext('Portal');
  return <JuicePortal open={ctx.open} container={container}>{children}</JuicePortal>;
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
  open: boolean;
  placement: FloatingPlacement;
  gap: number;
};

const SelectSurface = forwardRef<HTMLDivElement, SelectSurfaceProps>(function SelectSurface(
  { anchorRef, surfaceRef, placement, gap, open, style, ...props }, ref,
) {
  const jm = useJuiceMotion();
  useFloatingPosition(open, anchorRef, surfaceRef, placement, gap, true);
  return <jm.adapter.div {...props} ref={composeRefs(surfaceRef, ref)}
    initial={jm.active ? floatingEntrance : false} animate={floatingRest}
    transition={jm.spring('snappy')} style={{ position: 'fixed', zIndex: 1002, ...style, animation: 'none' }} />;
});

const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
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

  if (!ctx.open) return null;

  return (
    <SelectSurface
      anchorRef={ctx.triggerRef} surfaceRef={ctx.contentRef} placement={preferred} gap={sideOffset} open={ctx.open}
      role="listbox"
      tabIndex={-1}
      {...rest}
      id={rest.id ?? `${ctx.id}-content`}
      ref={forwardedRef}
      data-juice-floating="true"
      className={clsx('j-floating-pop', 'j-menu-list', 'j-select-content', className)}
      style={style}
      onKeyDown={chainEvent(onKeyDown, (event: ReactKeyboardEvent<HTMLDivElement>) => {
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

const SelectItem = forwardRef<HTMLButtonElement, SelectItemProps>(function SelectItem(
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
          <ChevronDown size={14} aria-hidden="true" style={{ transform: expanded ? 'rotate(180deg)' : undefined }} />
        </IconButton>
      </div>
      <JuicePortal open={expanded}>
        <SelectSurface surfaceRef={popoverRef} anchorRef={anchorRef} open={expanded} placement="bottom-start" gap={6} data-juice-floating="true" className="j-floating-pop j-menu-list j-select-content">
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

export const Select = Object.assign(SelectComponent, SelectMenu);

const radioCardStyles = `
  .j-radio-card > .j-radio-dot > .j-radio-dot-inner { visibility: hidden; }
  .j-radio-card:has(> input:checked) .j-radio-dot-inner { visibility: visible; }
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

function snapNumber(value: number, min: number, max: number, step: number) {
  const origin = Number.isFinite(min) ? min : 0;
  const bounded = Math.min(max, Math.max(min, value));
  if (bounded === min || bounded === max) return bounded;
  const snapped = origin + Math.round((bounded - origin) / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toPrecision(15))));
}

export function NumberField({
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
  const [value, setValue] = useControllableState({ value: controlledValue, defaultValue, onChange });
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const [mantissa, exponent = '0'] = String(value).split('e');
  const decimals = Math.max(0, (mantissa?.split('.')[1]?.length ?? 0) - Number(exponent));
  const decrease = snapNumber(value - increment, min, max, increment);
  const increase = snapNumber(value + increment, min, max, increment);

  function change(next: number) {
    playSound('tap');
    setValue(next);
  }

  return (
    <div className="j-field-label-row">
      <span id={labelId}>{label}</span>
      <div className="j-num-stepper" role="group" aria-labelledby={labelId} style={{ background: 'var(--juice-w12)' }}>
        {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        <button className="j-num-btn" type="button" aria-label={`Decrease ${label}`} disabled={disabled || decrease >= value} style={{ opacity: disabled || decrease >= value ? 0.4 : undefined }} onClick={() => change(decrease)}>
          <Minus size={14} aria-hidden="true" />
        </button>
        <output className="j-num-val" aria-label={`${label}: ${value}`}>
          <span aria-hidden="true"><RollingNumber value={value} decimals={Math.min(100, decimals)} /></span>
        </output>
        <button className="j-num-btn" type="button" aria-label={`Increase ${label}`} disabled={disabled || increase <= value} style={{ opacity: disabled || increase <= value ? 0.4 : undefined }} onClick={() => change(increase)}>
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function Slider({ label, value, min = 0, max = 100, step = 1, unit, onChange }: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const labelId = useId();
  const valueText = unit ? `${value} ${unit}` : String(value);
  const scrub = useScrubDrag({
    value, min, max, step, onChange,
    onScrubSound: () => playSound('tap'),
  });

  return (
    <div className="j-field">
      <div className="j-field-label-row">
        <span id={labelId}>{label}</span>
        <span style={{ color: 'var(--fill-on)', fontVariantNumeric: 'tabular-nums' }}>{valueText}</span>
      </div>
      <div
        {...scrub.scrubProps}
        className="j-slider-track"
        style={{ marginInline: 8, borderRadius: 8 }}
        aria-labelledby={labelId}
        aria-valuetext={unit ? valueText : undefined}
        ref={(element) => { scrub.trackRef.current = element; }}
      >
        <div className="j-slider-rail" aria-hidden="true">
          <div className="j-slider-fill" style={{ width: `${scrub.percent}%` }} />
        </div>
        <div className="j-slider-thumb" aria-hidden="true" style={{ left: `${scrub.percent}%`, display: 'grid', placeItems: 'center' }}>
          <jm.adapter.span initial={false} animate={{ scale: scrub.held && jm.active ? 1.08 : 1 }}
            transition={jm.spring('snappy')}
            style={{ width: '50%', height: '50%', borderRadius: '50%', background: 'var(--juice-control-active, var(--fill-on))' }} />
        </div>
      </div>
    </div>
  );
}

type ShowcaseProps = { id?: string };

const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  minHeight: 30,
  fontSize: 12,
} as const;

const variants = ['primary', 'signal', 'secondary', 'outline', 'ghost', 'danger'] as const;
const variantOptions = variants.map((v) => ({ value: v, label: `${v[0]!.toUpperCase()}${v.slice(1)}` }));
const sizeOptions = [
  { value: 'xs', label: 'XS' },
  { value: 'sm', label: 'SM' },
  { value: 'md', label: 'MD' },
] as const;

export function ButtonKit({ id = 'button-kit' }: ShowcaseProps = {}) {
  const { playSound } = useJuice();
  const [variant, setVariant] = useState<ButtonVariant>('primary');
  const [size, setSize] = useState<(typeof sizeOptions)[number]['value']>('md');
  const [loading, setLoading] = useState(false);
  const [presses, setPresses] = useState(0);

  function triggerPress() {
    if (loading) return;
    playSound('tap');
    setPresses((current) => current + 1);
  }

  useJuiceAgentNode(id, 'ButtonKit', { variant, size, loading, presses }, {
    setVariant: (value: string) => {
      const next = variants.find((item) => item === value);
      if (next) setVariant(next);
    },
    toggleLoading: () => setLoading((current) => !current),
    triggerPress,
  });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Deploy action</span>
        <span className="j-ai-sub" role="status">{presses} {presses === 1 ? 'press' : 'presses'}</span>
      </div>
      <div className="j-ai-surface">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 52 }}>
          <Button variant={variant} size={size} loading={loading} onClick={triggerPress}>Deploy</Button>
        </div>
        <SegmentedControl
          options={variantOptions}
          value={variant}
          onChange={setVariant}
          aria-label="Button variant"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        />
        <div className="j-field-label-row">
          <span>Button size</span>
          <SegmentedControl options={sizeOptions} value={size} onChange={setSize} />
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
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Project credentials</span>
        <span className="j-ai-sub">{error ? 'Check slug' : 'Project settings'}</span>
      </div>
      <div className="j-ai-surface" onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          const secretInput = event.currentTarget.querySelector<HTMLInputElement>(`[id="${secretId}"]`);
          secretInput?.focus();
        }
      }}>
        <TextField label="Project Slug" value={slug} onChange={setSlug} placeholder="my-project" error={error} spellCheck={false} />
        <TextField
          id={secretId}
          label="Webhook Secret"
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

const regions = [
  { value: 'us-east-1', label: 'us-east-1 · Virginia' },
  { value: 'eu-central-1', label: 'eu-central-1 · Frankfurt' },
  { value: 'ap-northeast-1', label: 'ap-northeast-1 · Tokyo' },
  { value: 'us-west-2', label: 'us-west-2 · Oregon' },
] as const;

type Region = (typeof regions)[number]['value'];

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
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Deployment target</span>
        <span className="j-ai-sub">{regions.length} regions</span>
      </div>
      <div className="j-ai-surface">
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
  { value: 'hobby', label: 'Hobby', price: '$0' },
  { value: 'pro', label: 'Pro', price: '$20' },
  { value: 'enterprise', label: 'Enterprise', price: 'Custom' },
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
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Deployment plan</span>
        <span className="j-ai-sub">{plans.find((item) => item.value === plan)?.label}</span>
      </div>
      <div className="j-ai-surface" role="radiogroup" aria-label="Deployment plan">
        {plans.map(({ value, label, price }) => (
          <RadioCard
            key={value}
            name={radioName}
            value={value}
            checked={plan === value}
            label={<span style={{ fontSize: 13 }}>{label} <span className="j-field-hint">· {price}</span></span>}
            onChange={() => selectPlan(value)}
          />
        ))}
      </div>
      <div className="j-ai-surface" role="group" aria-label="Plan add-ons">
        <label className="j-field-label-row" style={{ minHeight: 32, paddingInline: 5, cursor: 'pointer' }}>
          <span>Select all add-ons <span className="j-field-hint">({enabledAddons.length}/{addons.length})</span></span>
          <Checkbox
            checked={allEnabled}
            indeterminate={enabledAddons.length > 0 && !allEnabled}
            aria-label="Select all add-ons"
            onChange={(checked) => setEnabledAddons(checked ? addons.map(({ key }) => key) : [])}
          />
        </label>
        {addons.map(({ key, label }) => (
          <label key={key} className="j-field-label-row" style={{ minHeight: 32, paddingInline: 5, cursor: 'pointer' }}>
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
      if (Number.isFinite(value)) setInstances(snapNumber(value, instanceRange.min, instanceRange.max, instanceRange.step));
    },
    setMemory: (value: number) => {
      if (Number.isFinite(value)) setMemory(snapNumber(value, memoryRange.min, memoryRange.max, memoryRange.step));
    },
  });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Compute limits</span>
        <span className="j-ai-sub">Per deployment</span>
      </div>
      <div className="j-ai-surface">
        <NumberField label="Max Instances" {...instanceRange} value={instances} onChange={setInstances} />
        <Slider label="Memory Allocation" {...memoryRange} value={memory} onChange={setMemory} unit="MB" />
      </div>
    </div>
  );
}

const days = [18, 19, 20, 21, 22, 23, 24];

export function TagCalendarKit({ id = 'tag-calendar-kit' }: ShowcaseProps = {}) {
  const { playSound } = useJuice();
  const tagInputId = useId();
  const tagInputRef = useRef<HTMLInputElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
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
    playSound('tap');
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
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Release filters</span>
        <span className="j-ai-sub">{tags.length} {tags.length === 1 ? 'tag' : 'tags'}</span>
      </div>
      <div className="j-ai-surface">
        <div role="group" aria-label="Tags" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
          {tags.map((tag) => (
            <Badge key={tag} style={{ height: 'auto', minHeight: 26, maxWidth: '100%', boxSizing: 'border-box', paddingRight: 2, background: 'var(--fill-slab)' }}>
              <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{tag}</span>
              <IconButton label={`Remove ${tag} tag`} size="xs" variant="ghost" onClick={() => {
                removeTag(tag);
                (editing ? tagInputRef.current : addButtonRef.current)?.focus();
              }}>
                <X size={11} aria-hidden="true" />
              </IconButton>
            </Badge>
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
          <div className="j-input-box" onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' || event.key === 'Enter') event.preventDefault();
            if (event.key === 'Escape') finishEditing();
            if (event.key === 'Enter' && canAddTag) {
              addTag(draftTag);
              finishEditing();
            }
          }}>
            <FieldSurfaceStyles />
            <input
              id={tagInputId}
              ref={tagInputRef}
              className="j-input-el"
              aria-label="New tag"
              placeholder="New tag"
              value={draftTag}
              onChange={(event) => setDraftTag(event.currentTarget.value)}
            />
            <Button size="xs" disabled={!canAddTag} onClick={() => {
              addTag(draftTag);
              finishEditing();
            }}>Add</Button>
          </div>
        )}
      </div>
      <div className="j-ai-surface">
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
  { key: 'zero-downtime-deploy', label: 'Zero-Downtime Deploy' },
  { key: 'preview-comments', label: 'Preview Comments' },
  { key: 'strict-typecheck', label: 'Strict Typecheck' },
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

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Deployment settings</span>
        <span className="j-ai-sub" role="status">{activeCount}/{settings.length} active</span>
      </div>
      <div className="j-ai-surface">
        {settings.map(({ key, label }) => (
          <label key={key} style={{ ...rowStyle, minHeight: 34, cursor: 'pointer' }}>
            <span>{label}</span>
            <Switch checked={enabled[key]} aria-label={label} onChange={(checked) => setEnabled((current) => ({ ...current, [key]: checked }))} />
          </label>
        ))}
      </div>
    </div>
  );
}

type UploadFile = { id: string; name: string; size: string };

const sampleFiles: UploadFile[] = [
  { id: 'sample-tokens', name: 'tokens.json', size: '4.2 KB' },
  { id: 'sample-schema', name: 'schema.sql', size: '18.6 KB' },
];

function formatFileSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function FileDropzone({ id = 'file-dropzone' }: ShowcaseProps = {}) {
  const { playSound } = useJuice();
  const fileInput = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const nextFileId = useRef(0);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [progress, setProgress] = useState(0);
  const status = files.length === 0 ? 'idle' : progress < 100 ? 'uploading' : 'complete';
  const uploading = status === 'uploading';

  useEffect(() => {
    if (!uploading) return;
    const timer = setInterval(() => setProgress((current) => Math.min(100, current + 10)), 100);
    return () => clearInterval(timer);
  }, [uploading]);

  function acceptFiles(selectedFiles: FileList | null) {
    if (!selectedFiles?.length) return;
    const next = Array.from(selectedFiles, (file) => ({
      id: `upload-${nextFileId.current++}`,
      name: file.name,
      size: formatFileSize(file.size),
    }));
    setFiles((current) => [...current, ...next]);
    setProgress(0);
    playSound('tap');
  }

  function simulateUpload() {
    setFiles((current) => {
      const samples = sampleFiles.filter((file) => !current.some((item) => item.id === file.id));
      return [...current, ...samples];
    });
    setProgress(0);
    playSound('tap');
  }

  function clearFiles() {
    setFiles([]);
    setProgress(0);
  }

  useJuiceAgentNode(id, 'FileDropzone', { status, files, progress: status === 'idle' ? 0 : progress }, { simulateUpload, clearFiles });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Project assets</span>
        <span className="j-ai-sub">{files.length} {files.length === 1 ? 'file' : 'files'}</span>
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
        className="j-ai-surface"
        style={{ alignItems: 'center', justifyContent: 'center', minHeight: 84, background: dragging ? 'var(--juice-w20)' : undefined }}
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
        <span style={{ fontSize: 13, fontWeight: 500 }}>{dragging ? 'Release to add files' : 'Drop assets here'}</span>
        <Button ref={chooseButton} variant="secondary" size="sm" leftIcon={<Upload size={14} aria-hidden="true" />} onClick={() => fileInput.current?.click()}>
          Choose files
        </Button>
      </div>
      {status !== 'idle' && (
        <div className="j-field">
          <div className="j-field-label-row">
            <span role="status">{uploading ? 'Uploading assets' : 'Upload complete'}</span>
            <span>{progress}%</span>
          </div>
          <div
            className="j-slider-rail"
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="j-slider-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      {files.map((file) => (
        <div key={file.id} style={{ ...rowStyle, paddingInline: 4 }}>
          <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{file.name} <span className="j-field-hint">· {file.size}</span></span>
          <IconButton
            label={`Remove ${file.name}`}
            size="xs"
            variant="ghost"
            style={{ flexShrink: 0 }}
            onClick={() => {
              setFiles((current) => current.filter((item) => item.id !== file.id));
              chooseButton.current?.focus();
            }}
          >
            <X size={13} aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <div className="j-field-label-row">
        <Button variant="ghost" size="xs" disabled={uploading} onClick={simulateUpload}>Simulate upload</Button>
        {files.length > 0 && <Button variant="ghost" size="xs" onClick={() => {
          clearFiles();
          chooseButton.current?.focus();
        }}>Clear files</Button>}
      </div>
    </div>
  );
}
