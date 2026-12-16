"use client";
import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type LabelHTMLAttributes,
  type MouseEvent as ReactMouseEvent, type PointerEvent, type ReactElement, type ReactNode, type Ref, type RefObject,
} from 'react';
import { clsx } from 'clsx';
import { useIsPresent } from 'motion/react';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowUpRight, Bold, Check, ChevronDown, Code, Copy, Grid, Italic, KeyRound,
  Maximize2, MousePointerClick, Pin, RefreshCw, ShieldAlert, Trash2, Underline,
} from 'lucide-react';
import {
  chainEvent,
  composeRefs,
  renderSlottedElement,
  useControllableState,
  useIsomorphicLayoutEffect,
  useJuice,
  useJuiceAgentNode,
  useJuiceMotion,
  useJuiceMotionEnabled,
  useRovingFocus,
  type SlottableProps,
} from './behaviors.tsx';
import { inertValue } from './react-compat.ts';
import { pressEvents } from './press.ts';
import { createRangeScale, onDragInterrupt, startScrubGesture } from './track.ts';
import { juiceTiming } from './motion-tokens.ts';
import { Button } from './button.tsx';
import { Badge, Checkbox, Kbd, RollingNumber, SegmentedControl } from './components.tsx';
import { floatingEntrance, floatingRest, placeFloating } from './components-portal-floating.tsx';
import { JuicePortal, useBodyScrollLock } from './components-composable.tsx';

const row = { display: 'flex', alignItems: 'center', gap: 6 } as const;
const between = { ...row, justifyContent: 'space-between' } as const;
const inset = { background: 'var(--juice-w6)', borderRadius: 'calc(var(--juice-r-inner-card) * var(--juice-corner-scale))', cornerShape: 'var(--juice-corner-shape)', padding: 10 } as const;
const muted = { color: 'var(--juice-mute)', font: 'var(--juice-type-caption)' } as const;
const caption = { font: 'var(--juice-type-item)', letterSpacing: 'var(--juice-tracking-item)' } as const;
const visuallyHidden = {
  position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap',
} as const;

export function Separator({ orientation = 'horizontal', decorative = true, className, style }: {
  orientation?: 'horizontal' | 'vertical'; decorative?: boolean; className?: string; style?: CSSProperties;
}) {
  return (
    <div
      className={className}
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      data-orientation={orientation}
      style={{
        background: 'var(--juice-w12)', flexShrink: 0, alignSelf: 'stretch',
        ...(orientation === 'vertical' ? { width: 1, minHeight: 16 } : { height: 1, width: '100%' }),
        ...style,
      }}
    />
  );
}

export function AspectRatio({ ratio = 16 / 9, children, style }: {
  ratio?: number; children: ReactNode; style?: CSSProperties;
}) {
  const jm = useJuiceMotion();
  const aspectRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9;
  return (
    <jm.adapter.div layout={jm.active} layoutDependency={aspectRatio} transition={jm.spring('fluid')}
      style={{ position: 'relative', width: '100%', aspectRatio, overflow: 'hidden', ...style }}>
      <div style={{ position: 'absolute', inset: 0 }}>{children}</div>
    </jm.adapter.div>
  );
}

export function Label(props: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} />;
}

type CollapsibleContextValue = {
  open: boolean;
  setOpen: (next: boolean) => void;
  disabled: boolean;
  contentId: string;
  trigger: RefObject<HTMLButtonElement | null>;
};

const CollapsibleContext = createContext<CollapsibleContextValue | null>(null);

export type CollapsibleRootProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  children?: ReactNode;
};

function CollapsibleRoot({
  open,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
  children,
  ...rest
}: CollapsibleRootProps) {
  const contentId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const active = useJuiceMotionEnabled();
  const [expanded, setExpanded] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const toggle = useCallback((next: boolean) => {
    if (!disabled) setExpanded(next);
  }, [disabled, setExpanded]);

  return (
    <CollapsibleContext.Provider value={{ open: expanded, setOpen: toggle, disabled, contentId, trigger }}>
      <div
        {...pressEvents}
        data-animate={active ? undefined : 'off'}
        {...rest}
        className={clsx('j-collapsible', className)}
        data-state={expanded ? 'open' : 'closed'}
        data-disabled={disabled ? 'true' : undefined}
      >
        {children}
      </div>
    </CollapsibleContext.Provider>
  );
}

type CollapsibleTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }>;

const CollapsibleTrigger = /* @__PURE__ */ forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(function CollapsibleTrigger(
  { asChild, render, disabled, onClick, className, children, ...rest },
  forwardedRef,
) {
  const ctx = useContext(CollapsibleContext);
  if (!ctx) throw new Error('Collapsible.Trigger requires Collapsible.Root');
  const isDisabled = Boolean(ctx.disabled || disabled);
  const ref = composeRefs(ctx.trigger, forwardedRef);
  const simple = !asChild && render === undefined && (typeof children === 'string' || typeof children === 'number');
  const triggerProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
    ...rest,
    disabled: isDisabled,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.contentId,
    'data-state': ctx.open ? 'open' : 'closed',
    className: clsx('j-collapsible-trigger', simple && 'j-acc-trigger', className),
    onClick: chainEvent(onClick, () => {
      if (!isDisabled) ctx.setOpen(!ctx.open);
    }),
  };

  if (typeof render === 'function') return render({ type: 'button', ...triggerProps, children, ref });
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as ReactElement, triggerProps, ref, { asChild, children });
  }
  return (
    <button type="button" {...triggerProps} ref={ref}>
      {children}
      {simple && <span className="j-acc-caret" aria-hidden="true"><ChevronDown size={18} className="j-reveal-arrow" /></span>}
    </button>
  );
});

export type CollapsibleContentProps = HTMLAttributes<HTMLDivElement> & {
  preview?: ReactNode;
};

const CollapsibleContent = /* @__PURE__ */ forwardRef<HTMLDivElement, CollapsibleContentProps>(function CollapsibleContent(
  { preview, className, children, ...rest },
  forwardedRef,
) {
  const ctx = useContext(CollapsibleContext);
  if (!ctx) throw new Error('Collapsible.Content requires Collapsible.Root');
  const body = useRef<HTMLDivElement>(null);
  const { open, trigger } = ctx;
  useIsomorphicLayoutEffect(() => {
    const node = body.current;
    if (!open && node?.contains(node.ownerDocument.activeElement)) {
      trigger.current?.focus({ preventScroll: true });
    }
  }, [open, trigger]);
  return (
    <div
      {...rest}
      ref={forwardedRef}
      className={clsx('j-collapsible-content', className)}
      data-state={ctx.open ? 'open' : 'closed'}
    >
      {preview != null && !open && <div className="j-collapsible-preview">{preview}</div>}
      <div ref={body} id={ctx.contentId} className="j-reveal" data-open={open}
        data-state={open ? 'open' : 'closed'} aria-hidden={!open} inert={open ? undefined : inertValue}>
        <div className="j-collapsible-inner">{children}</div>
      </div>
    </div>
  );
});

type LegacyCollapsibleProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
};

function LegacyCollapsible({ open, defaultOpen = false, onOpenChange, trigger, children, className }: LegacyCollapsibleProps) {
  return (
    <CollapsibleRoot open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} className={clsx('j-acc-item', className)}>
      <CollapsibleTrigger className="j-acc-trigger">
        {trigger}
        <span className="j-acc-caret" aria-hidden="true"><ChevronDown className="j-reveal-arrow" size={18} /></span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="j-acc-body">{children}</div>
      </CollapsibleContent>
    </CollapsibleRoot>
  );
}

function CollapsibleComponent(props: LegacyCollapsibleProps | CollapsibleRootProps) {
  if ('trigger' in props && props.trigger !== undefined) {
    return <LegacyCollapsible {...(props as LegacyCollapsibleProps)} />;
  }
  return <CollapsibleRoot {...(props as CollapsibleRootProps)} />;
}

export const Collapsible = /* @__PURE__ */ Object.assign(CollapsibleComponent, {
  Root: CollapsibleRoot,
  Trigger: CollapsibleTrigger,
  Content: CollapsibleContent,
});

// Menus share selection, positioning, and keyboard behavior.

export type MenuItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
  keepOpen?: boolean;
  onSelect: () => void;
};

export type MenuEntry = MenuItem | { label: string; items: readonly MenuItem[] } | { separator: true };

type MenuAnchor = { x: number; y: number } | (() => DOMRect | undefined);

function MenuPanel({ id, label, entries, anchor, onClose, initialFocus = 'first',
  onHorizontalArrow, panelRef }: {
  id: string; label: string; entries: readonly MenuEntry[]; anchor: MenuAnchor;
  onClose: (restoreFocus: boolean) => void; initialFocus?: 'first' | 'last';
  panelRef?: RefObject<HTMLDivElement | null>;
  onHorizontalArrow?: (key: 'ArrowLeft' | 'ArrowRight') => void;
}) {
  const jm = useJuiceMotion();
  const present = useIsPresent();
  const localPanel = useRef<HTMLDivElement>(null);
  const panel = panelRef ?? localPanel;
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const search = useRef({ value: '', at: 0 });
  const items = entries.flatMap((entry) => 'items' in entry ? entry.items : 'separator' in entry ? [] : [entry]);
  const itemIds = items.filter((item) => !item.disabled).map((item) => item.id);
  const [active, setActive] = useState<string | undefined>();
  const activeId = active && itemIds.includes(active) ? active : itemIds[0];

  function focusItem(item: string) {
    const button = buttons.current.get(item);
    if (!button || !panel.current) return;
    button.focus({ preventScroll: true });
    const bounds = panel.current.getBoundingClientRect();
    const target = button.getBoundingClientRect();
    if (target.top < bounds.top) panel.current.scrollTop += target.top - bounds.top;
    else if (target.bottom > bounds.bottom) panel.current.scrollTop += target.bottom - bounds.bottom;
  }

  const roving = useRovingFocus({ items: itemIds, active: activeId ?? '', onSelect: focusItem });

  useIsomorphicLayoutEffect(() => {
    const element = panel.current;
    if (!element || !present) return;
    if ('showPopover' in element && !element.matches(':popover-open')) element.showPopover();
    const firstItem = initialFocus === 'last'
      ? Array.from(buttons.current.values()).findLast((button) => !button.disabled)
      : Array.from(buttons.current.values()).find((button) => !button.disabled);
    (firstItem ?? element).focus({ preventScroll: true });
  }, [initialFocus, panel, present]);

  useIsomorphicLayoutEffect(() => {
    const element = panel.current;
    if (!element || !present) return;
    const position = () => {
      const viewport = element.ownerDocument.documentElement;
      const rect = typeof anchor === 'function' ? anchor() : {
        left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y,
      };
      if (!rect) return;
      const { x, y, side } = placeFloating(rect, { width: element.offsetWidth, height: element.offsetHeight },
        { width: viewport.clientWidth, height: viewport.clientHeight }, 'bottom-start', typeof anchor === 'function' ? 4 : 0, 8);
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      element.dataset.side = side;
      element.style.setProperty('--j-enter-y', side === 'top' ? 'var(--juice-lift)' : 'calc(-1 * var(--juice-lift))');
    };
    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [anchor, panel, present]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
      return;
    }
    if (event.key === 'Tab') {
      // Move back to the trigger so native Tab continues from its place in the page.
      onClose(true);
      return;
    }
    if (onHorizontalArrow && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      onHorizontalArrow(event.key);
      return;
    }
    roving.onKeyDown(event);
    if (event.defaultPrevented || event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const at = Date.now();
    const previous = at - search.current.at < 700 ? search.current.value : '';
    const value = previous === key ? key : previous + key;
    search.current = { value, at };
    const enabled = items.filter((item) => !item.disabled);
    const start = value.length === 1 ? itemIds.indexOf(activeId ?? '') + 1 : 0;
    const match = [...enabled.slice(start), ...enabled.slice(0, start)]
      .find((item) => item.label.toLowerCase().startsWith(value));
    if (match) focusItem(match.id);
  }

  function renderItem(item: MenuItem, radio = false) {
    return (
      <button key={item.id} ref={(element) => {
        if (element) buttons.current.set(item.id, element);
        else buttons.current.delete(item.id);
      }} type="button" role={radio ? 'menuitemradio' : item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
        aria-checked={radio ? Boolean(item.checked) : item.checked} className="j-menu-item" disabled={item.disabled}
        tabIndex={item.id === activeId ? 0 : -1} data-highlighted={item.id === activeId ? 'true' : undefined} data-menu-item={item.id}
        data-tone={item.danger ? 'danger' : undefined} onFocus={() => setActive(item.id)}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' && item.id !== activeId) event.currentTarget.focus({ preventScroll: true });
        }} onClick={() => {
          item.onSelect();
          if (!item.keepOpen) onClose(true);
        }}>
        <span style={row}>{item.icon}{item.label}</span>
        {item.shortcut && <Kbd>{item.shortcut}</Kbd>}
        {item.checked && <Check size={13} aria-hidden="true" />}
      </button>
    );
  }

  return (
    <jm.adapter.div ref={panel} initial={jm.active && (onHorizontalArrow ? floatingEntrance : { opacity: 0, scale: 0.965 })}
      animate={floatingRest} transition={jm.spring('sheet', { bounded: true })}
      exit={{ opacity: 0, scale: 0.985, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 1, 0.36, 1] } }}
      id={id} role="menu" aria-label={label} popover="manual" tabIndex={-1}
      aria-hidden={!present || undefined} inert={present ? undefined : inertValue}
      className="j-menu-list" onKeyDown={onKeyDown}
      style={{
        position: 'fixed', animation: 'none', zIndex: 1002, inset: 'auto', margin: 0, border: 0, color: 'var(--fill-on)',
        background: 'var(--juice-raised, var(--fill-slab))', boxShadow: 'var(--juice-shadow-pop)',
        minWidth: 'min(174px, calc(100vw - 16px))', maxWidth: 'calc(100vw - 16px)',
        maxHeight: 'calc(100dvh - 16px)', overflow: 'auto', boxSizing: 'border-box',
      }}>
      {entries.map((entry, index) => {
        if ('separator' in entry) return <Separator key={index} decorative={false} style={{ marginBlock: 2 }} />;
        if (!('items' in entry)) return renderItem(entry);
        return (
          <div key={entry.label} role="group" aria-label={entry.label} style={{ display: 'grid', gap: 2 }}>
            <div aria-hidden="true" style={{ ...muted, padding: '4px 10px 0' }}>{entry.label}</div>
            {entry.items.map((item) => renderItem(item, true))}
          </div>
        );
      })}
    </jm.adapter.div>
  );
}

function useOutsidePointer(ref: { current: HTMLElement | null }, enabled: boolean, onOutside: () => void, extra?: RefObject<HTMLElement | null>) {
  const handler = useRef(onOutside);
  handler.current = onOutside;
  useEffect(() => {
    if (!enabled) return;
    const document = ref.current?.ownerDocument;
    const dismiss = (event: globalThis.PointerEvent) => {
      const path = event.composedPath();
      if (ref.current && !path.includes(ref.current) && !(extra?.current && path.includes(extra.current))) handler.current();
    };
    document?.addEventListener('pointerdown', dismiss, true);
    return () => document?.removeEventListener('pointerdown', dismiss, true);
  }, [ref, enabled, extra]);
}

type ComposableContextMenuValue = {
  id: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  point: { x: number; y: number } | null;
  openAt: (point: { x: number; y: number } | null) => void;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
};

const ComposableContextMenuContext = createContext<ComposableContextMenuValue | null>(null);
const ContextMenuIndicatorContext = createContext<{ checked: boolean | 'indeterminate' } | null>(null);
const ContextMenuRadioContext = createContext<{ value: string | undefined; onValueChange: (val: string) => void } | null>(null);

function ContextMenuRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}) {
  const id = useId();
  const [open, setOpenState] = useControllableState({ value: controlledOpen, defaultValue: defaultOpen, onChange: onOpenChange });
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const setOpen = useCallback((next: boolean) => {
    setOpenState(next);
    if (!next) setPoint(null);
  }, [setOpenState]);

  const openAt = useCallback((loc: { x: number; y: number } | null) => {
    setPoint(loc);
    setOpenState(true);
  }, [setOpenState]);

  return (
    <ComposableContextMenuContext.Provider value={{ id, open, setOpen, point, openAt, triggerRef, contentRef }}>
      {children}
    </ComposableContextMenuContext.Provider>
  );
}

const ContextMenuTrigger = /* @__PURE__ */ forwardRef<HTMLElement, HTMLAttributes<HTMLElement> & SlottableProps<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>>(
  function ContextMenuTrigger({ asChild, render, children, onContextMenu, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onKeyDown, ...rest }, forwardedRef) {
    const ctx = useContext(ComposableContextMenuContext);
    if (!ctx) throw new Error('ContextMenu.Trigger requires ContextMenu.Root');
    const pressRef = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);

    const cancelPress = () => {
      if (pressRef.current) clearTimeout(pressRef.current.timer);
      pressRef.current = null;
    };
    useEffect(() => cancelPress, []);

    const triggerProps: HTMLAttributes<HTMLElement> = {
      tabIndex: 0,
      'aria-haspopup': 'menu',
      'aria-expanded': ctx.open,
      'aria-controls': ctx.open ? ctx.id : undefined,
      ...rest,
      onContextMenu: chainEvent(onContextMenu, (event) => {
        event.preventDefault();
        cancelPress();
        ctx.openAt({ x: event.clientX, y: event.clientY });
      }),
      onPointerDown: chainEvent(onPointerDown, (event) => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
        cancelPress();
        const loc = { x: event.clientX, y: event.clientY };
        pressRef.current = { ...loc, timer: setTimeout(() => ctx.openAt(loc), 550) };
      }),
      onPointerMove: chainEvent(onPointerMove, (event) => {
        if (pressRef.current && Math.hypot(event.clientX - pressRef.current.x, event.clientY - pressRef.current.y) > 8) {
          cancelPress();
        }
      }),
      onPointerUp: chainEvent(onPointerUp, cancelPress),
      onPointerCancel: chainEvent(onPointerCancel, cancelPress),
      onKeyDown: chainEvent(onKeyDown, (event) => {
        if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
          event.preventDefault();
          ctx.openAt(null);
        }
      }),
    };

    const mergedRef = composeRefs<HTMLElement>((node) => { ctx.triggerRef.current = node; }, forwardedRef);
    if (typeof render === 'function') return render({ ...triggerProps, children, ref: mergedRef });
    const slotEl = asChild ? children : render;
    if (slotEl !== undefined) {
      return renderSlottedElement(slotEl as ReactElement, triggerProps, mergedRef, { asChild, children });
    }
    return <div {...triggerProps} ref={mergedRef as Ref<HTMLDivElement>}>{children}</div>;
  },
);

const PresenceOwner = createContext<string | null>(null);

// Place the state reader inside Presence. Inline and portalled surfaces both
// become inert at close, even when Motion retains their last rendered props.
function PrimitivePresence({ id, open, children }: { id: string; open: boolean; children?: ReactNode }) {
  const jm = useJuiceMotion();
  const owner = useContext(PresenceOwner);
  if (owner === id) return <>{children}</>;
  return (
    <jm.adapter.AnimatePresence>
      {(open || !jm.active) && (
        <PresenceOwner.Provider key={id} value={id}>{open && children}</PresenceOwner.Provider>
      )}
    </jm.adapter.AnimatePresence>
  );
}

function PresencePortal({ id, open, container, children }: { id: string; open: boolean; container?: Element | null; children?: ReactNode }) {
  return <PrimitivePresence id={id} open={open}><JuicePortal container={container}>{children}</JuicePortal></PrimitivePresence>;
}

function ContextMenuPortal({ children, container }: { children?: ReactNode; container?: Element | null }) {
  const ctx = useContext(ComposableContextMenuContext);
  if (!ctx) throw new Error('ContextMenu.Portal requires ContextMenu.Root');
  return <PresencePortal id={ctx.id} open={ctx.open} container={container}>{children}</PresencePortal>;
}

type ContextMenuContentProps = HTMLAttributes<HTMLDivElement> & { loop?: boolean };
const ContextMenuContent = /* @__PURE__ */ forwardRef<HTMLDivElement, ContextMenuContentProps>(function ContextMenuContent(props, ref) {
  const ctx = useContext(ComposableContextMenuContext);
  if (!ctx) throw new Error('ContextMenu.Content requires ContextMenu.Root');
  return <PrimitivePresence id={ctx.id} open={ctx.open}><ContextMenuPanel {...props} ref={ref} /></PrimitivePresence>;
});

const ContextMenuPanel = /* @__PURE__ */ forwardRef<HTMLDivElement, ContextMenuContentProps>(
  function ContextMenuPanel({ loop = true, className, style, onKeyDown, ...rest }, forwardedRef) {
    const ctx = useContext(ComposableContextMenuContext);
    if (!ctx) throw new Error('ContextMenu.Content requires ContextMenu.Root');
    const jm = useJuiceMotion();
    const typeahead = useRef({ value: '', at: 0 });

    useIsomorphicLayoutEffect(() => {
      const node = ctx.contentRef.current;
      if (!ctx.open || !node) return;
      const doc = node.ownerDocument;
      const win = doc.defaultView;
      if (!win) return;
      const position = () => {
        const anchorRect = ctx.point
          ? { left: ctx.point.x, top: ctx.point.y, right: ctx.point.x, bottom: ctx.point.y, width: 0, height: 0 }
          : ctx.triggerRef.current?.getBoundingClientRect() ?? { left: 16, top: 16, right: 16, bottom: 16, width: 0, height: 0 };
        const { x, y, side } = placeFloating(
          anchorRect,
          { width: node.offsetWidth, height: node.offsetHeight },
          { width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight },
          'bottom-start',
          2,
        );
        node.style.top = `${y}px`;
        node.style.left = `${x}px`;
        node.dataset.side = side;
        node.style.setProperty('--j-enter-y', side === 'top' ? 'var(--juice-lift)' : 'calc(-1 * var(--juice-lift))');
      };
      position();
      const items = Array.from(node.querySelectorAll<HTMLElement>('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]'))
        .filter((el) => !el.matches(':disabled,[aria-disabled="true"]'));
      (items[0] ?? node).focus({ preventScroll: true });

      const onPointerDown = (event: globalThis.PointerEvent) => {
        if (!event.composedPath().includes(node)) ctx.setOpen(false);
      };
      const onEscape = (event: globalThis.KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      };
      const observer = new ResizeObserver(position);
      observer.observe(node);
      win.addEventListener('scroll', position, true);
      win.addEventListener('resize', position);
      doc.addEventListener('pointerdown', onPointerDown, true);
      doc.addEventListener('keydown', onEscape);
      return () => {
        observer.disconnect();
        win.removeEventListener('scroll', position, true);
        win.removeEventListener('resize', position);
        doc.removeEventListener('pointerdown', onPointerDown, true);
        doc.removeEventListener('keydown', onEscape);
      };
    }, [ctx.open, ctx.point, ctx.contentRef, ctx.triggerRef, ctx.setOpen]);

    return (
      <jm.adapter.div initial={jm.active ? floatingEntrance : false} animate={floatingRest}
        exit={{ ...floatingEntrance, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] } }}
        transition={jm.spring('sheet', { bounded: true })}
        role="menu"
        tabIndex={-1}
        {...pressEvents}
        {...rest}
        id={rest.id ?? ctx.id}
        ref={composeRefs(ctx.contentRef, forwardedRef)}
        className={clsx('j-floating-pop', 'j-menu-list', 'j-menu-content', className)}
        inert={ctx.open ? undefined : inertValue}
        aria-hidden={!ctx.open || undefined}
        style={{ position: 'fixed', maxWidth: 'calc(100vw - 16px)', minWidth: 'min(180px, calc(100vw - 16px))',
          maxHeight: 'calc(100dvh - 16px)', overflow: 'auto', ...style, animation: 'none' }}
        onKeyDown={chainEvent(onKeyDown, (event: KeyboardEvent<HTMLDivElement>) => {
          const items = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]'),
          ).filter((el) => !el.matches(':disabled,[aria-disabled="true"]'));
          if (event.key === 'Tab') {
            ctx.triggerRef.current?.focus({ preventScroll: true });
            ctx.setOpen(false);
            return;
          }
          if (items.length === 0) return;
          const idx = items.indexOf(event.target as HTMLElement);
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            let target: HTMLElement | undefined;
            if (event.key === 'Home') target = items[0];
            else if (event.key === 'End') target = items.at(-1);
            else if (event.key === 'ArrowDown') target = loop ? items[(idx + 1) % items.length] : items[Math.min(items.length - 1, idx + 1)];
            else target = loop ? items[(idx - 1 + items.length) % items.length] : items[Math.max(0, idx - 1)];
            target?.focus();
            return;
          }
          if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const ch = event.key.toLowerCase();
            const now = Date.now();
            const prev = now - typeahead.current.at < 700 ? typeahead.current.value : '';
            const query = prev === ch ? ch : prev + ch;
            typeahead.current = { value: query, at: now };
            const start = query.length === 1 ? idx + 1 : 0;
            const ordered = [...items.slice(start), ...items.slice(0, start)];
            const match = ordered.find((el) => (el.textContent ?? '').trim().toLowerCase().startsWith(query));
            if (match) {
              event.preventDefault();
              match.focus();
            }
          }
        })}
      />
    );
  },
);

type ContextMenuItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onSelect'> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }> & {
    tone?: 'neutral' | 'danger';
    onSelect?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  };

const ContextMenuItem = /* @__PURE__ */ forwardRef<HTMLButtonElement, ContextMenuItemProps>(function ContextMenuItem(
  { tone, disabled, onSelect, onClick, asChild, render, className, children, ...rest },
  forwardedRef,
) {
  const ctx = useContext(ComposableContextMenuContext);
  if (!ctx) throw new Error('ContextMenu.Item requires ContextMenu.Root');
  const itemProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
    tabIndex: -1,
    ...rest,
    role: 'menuitem',
    'data-tone': tone,
    disabled,
    'aria-disabled': disabled || undefined,
    className: clsx('j-menu-item', className),
    onClick: chainEvent(onClick, (event: ReactMouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      onSelect?.(event);
      if (!event.defaultPrevented) {
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      }
    }),
  };
  if (typeof render === 'function') return render({ type: 'button', ...itemProps, children, ref: forwardedRef });
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as ReactElement, itemProps, forwardedRef, { asChild, children });
  }
  return <button type="button" {...itemProps} ref={forwardedRef}>{children}</button>;
});

const ContextMenuCheckboxItem = /* @__PURE__ */ forwardRef<HTMLButtonElement, ContextMenuItemProps & { checked?: boolean | 'indeterminate'; onCheckedChange?: (checked: boolean) => void }>(
  function ContextMenuCheckboxItem({ checked = false, onCheckedChange, disabled, onSelect, onClick, asChild, render, className, children, ...rest }, forwardedRef) {
    const ctx = useContext(ComposableContextMenuContext);
    if (!ctx) throw new Error('ContextMenu.CheckboxItem requires ContextMenu.Root');
    const itemProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
      tabIndex: -1,
      ...rest,
      role: 'menuitemcheckbox',
      'aria-checked': checked === 'indeterminate' ? 'mixed' : Boolean(checked),
      disabled,
      'aria-disabled': disabled || undefined,
      className: clsx('j-menu-item', 'j-menu-check-item', className),
      onClick: chainEvent(onClick, (event: ReactMouseEvent<HTMLButtonElement>) => {
        if (disabled) return;
        onCheckedChange?.(checked === 'indeterminate' ? true : !checked);
        onSelect?.(event);
        if (!event.defaultPrevented) {
          ctx.setOpen(false);
          ctx.triggerRef.current?.focus({ preventScroll: true });
        }
      }),
    };
    const inner = typeof render === 'function'
      ? render({ type: 'button', ...itemProps, children, ref: forwardedRef })
      : (asChild || render)
        ? renderSlottedElement((asChild ? children : render) as ReactElement, itemProps, forwardedRef, { asChild, children })
        : <button type="button" {...itemProps} ref={forwardedRef}>{children}</button>;
    return <ContextMenuIndicatorContext.Provider value={{ checked }}>{inner}</ContextMenuIndicatorContext.Provider>;
  },
);

function ContextMenuRadioGroup({ value, defaultValue, onValueChange, className, ...rest }: HTMLAttributes<HTMLDivElement> & { value?: string; defaultValue?: string; onValueChange?: (val: string) => void }) {
  const [current, setCurrent] = useControllableState<string | undefined>({
    value, defaultValue, onChange: (next) => { if (next !== undefined) onValueChange?.(next); },
  });
  return (
    <ContextMenuRadioContext.Provider value={{ value: current, onValueChange: setCurrent }}>
      <div role="group" {...rest} className={clsx('j-menu-group', className)} />
    </ContextMenuRadioContext.Provider>
  );
}

const ContextMenuRadioItem = /* @__PURE__ */ forwardRef<HTMLButtonElement, ContextMenuItemProps & { value: string }>(
  function ContextMenuRadioItem({ value, disabled, onSelect, onClick, asChild, render, className, children, ...rest }, forwardedRef) {
    const ctx = useContext(ComposableContextMenuContext);
    const group = useContext(ContextMenuRadioContext);
    if (!ctx || !group) throw new Error('ContextMenu.RadioItem requires ContextMenu.RadioGroup');
    const checked = group.value === value;
    const itemProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
      tabIndex: -1,
      ...rest,
      role: 'menuitemradio',
      'aria-checked': checked,
      disabled,
      'aria-disabled': disabled || undefined,
      className: clsx('j-menu-item', 'j-menu-radio-item', className),
      onClick: chainEvent(onClick, (event: ReactMouseEvent<HTMLButtonElement>) => {
        if (disabled) return;
        group.onValueChange(value);
        onSelect?.(event);
        if (!event.defaultPrevented) {
          ctx.setOpen(false);
          ctx.triggerRef.current?.focus({ preventScroll: true });
        }
      }),
    };
    const inner = typeof render === 'function'
      ? render({ type: 'button', ...itemProps, children, ref: forwardedRef })
      : (asChild || render)
        ? renderSlottedElement((asChild ? children : render) as ReactElement, itemProps, forwardedRef, { asChild, children })
        : <button type="button" {...itemProps} ref={forwardedRef}>{children}</button>;
    return <ContextMenuIndicatorContext.Provider value={{ checked }}>{inner}</ContextMenuIndicatorContext.Provider>;
  },
);

function ContextMenuItemIndicator({ forceMount = false, className, children, ...rest }: HTMLAttributes<HTMLSpanElement> & { forceMount?: boolean }) {
  const ctx = useContext(ContextMenuIndicatorContext);
  if (!forceMount && (!ctx || ctx.checked === false)) return null;
  return <span {...rest} className={clsx('j-menu-indicator', className)} aria-hidden="true">{children ?? <Check size={13} />}</span>;
}

function ContextMenuShortcut({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={clsx('j-menu-shortcut', className)} />;
}

function ContextMenuSeparator({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div role="separator" {...rest} className={clsx('j-menu-separator', className)} />;
}

function ContextMenuLabel({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={clsx('j-menu-label', className)} />;
}

function ContextMenuGroup({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div role="group" {...rest} className={clsx('j-menu-group', className)} />;
}

type LegacyContextMenuProps = {
  trigger: ReactNode;
  children: ReactNode;
  items: readonly MenuEntry[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: string;
};

function LegacyContextMenu({ trigger, children, items, open, onOpenChange, label = 'Context menu' }: LegacyContextMenuProps) {
  const menuId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; point: { x: number; y: number } } | null>(null);
  const [expanded, setExpanded] = useControllableState({ value: open, defaultValue: false, onChange: onOpenChange });
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const anchor = useMemo<MenuAnchor>(() => point ?? (() => button.current?.getBoundingClientRect()), [point]);
  const close = (restoreFocus: boolean) => {
    if (restoreFocus) button.current?.focus({ preventScroll: true });
    setExpanded(false);
    setPoint(null);
  };
  const show = (location: typeof point) => {
    setPoint(location);
    setExpanded(true);
  };
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(() => cancelPress, []);
  useOutsidePointer(root, expanded, () => close(false), panel);
  useIsomorphicLayoutEffect(() => { if (panel.current) panel.current.inert = !expanded; }, [expanded]);

  return (
    <div ref={root}
      onBlur={(event) => {
        if (expanded && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && !panel.current?.contains(event.relatedTarget)) close(false);
      }}>
      <div onContextMenu={(event) => {
        event.preventDefault();
        cancelPress();
        show({ x: event.clientX, y: event.clientY });
      }} onPointerDown={(event) => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
        cancelPress();
        const location = { x: event.clientX, y: event.clientY };
        press.current = { point: location, timer: setTimeout(() => show(location), 550) };
      }} onPointerMove={(event) => {
        const origin = press.current?.point;
        if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 8) cancelPress();
      }} onPointerUp={cancelPress} onPointerCancel={cancelPress} onPointerLeave={cancelPress}>
        {children}
      </div>
      <Button ref={button} variant="secondary"
        style={{ marginTop: 8 }} aria-haspopup="menu" aria-expanded={expanded} aria-controls={expanded ? menuId : undefined}
        onClick={() => expanded ? close(true) : show(null)} onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault();
            show(null);
          }
        }}>
        {trigger}
      </Button>
      <PresencePortal id={menuId} open={expanded}><MenuPanel id={menuId} panelRef={panel} label={label} entries={items} anchor={anchor} onClose={close} /></PresencePortal>
    </div>
  );
}

function ContextMenuComponent(props: LegacyContextMenuProps | { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; children?: ReactNode }) {
  if ('items' in props && Array.isArray(props.items)) {
    return <LegacyContextMenu {...(props as LegacyContextMenuProps)} />;
  }
  return <ContextMenuRoot {...props} />;
}

export const ContextMenu = /* @__PURE__ */ Object.assign(ContextMenuComponent, {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Portal: ContextMenuPortal,
  Content: ContextMenuContent,
  Item: ContextMenuItem,
  CheckboxItem: ContextMenuCheckboxItem,
  RadioGroup: ContextMenuRadioGroup,
  RadioItem: ContextMenuRadioItem,
  ItemIndicator: ContextMenuItemIndicator,
  Shortcut: ContextMenuShortcut,
  Separator: ContextMenuSeparator,
  Label: ContextMenuLabel,
  Group: ContextMenuGroup,
});

export type MenubarMenu<T extends string> = { value: T; label: string; items: readonly MenuEntry[] };

export function Menubar<T extends string>({ menus, value, defaultValue = null, onValueChange, label = 'Application menu' }: {
  menus: readonly MenubarMenu<T>[]; value?: T | null; defaultValue?: T | null;
  onValueChange?: (value: T | null) => void; label?: string;
}) {
  const id = useId();
  const jm = useJuiceMotion();
  const root = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<T, HTMLButtonElement>());
  const [open, setOpen] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const [focused, setFocused] = useState<T>();
  const [initialFocus, setInitialFocus] = useState<'first' | 'last'>('first');
  const values = menus.map((menu) => menu.value);
  const current = menus.find((menu) => menu.value === open);
  const tabStop = focused && values.includes(focused) ? focused : current?.value ?? values[0];
  const anchor = useMemo(() => () => open === null ? undefined : triggers.current.get(open)?.getBoundingClientRect(), [open]);

  function close(restoreFocus: boolean) {
    if (restoreFocus && open !== null) triggers.current.get(open)?.focus({ preventScroll: true });
    setOpen(null);
  }

  function moveFocus(next: T) {
    if (current) setOpen(next);
    setInitialFocus('first');
    triggers.current.get(next)?.focus({ preventScroll: true });
  }

  const roving = useRovingFocus({ items: values, active: tabStop ?? ('' as T), onSelect: moveFocus, orientation: 'horizontal' });
  useOutsidePointer(root, Boolean(current), () => close(false));

  return (
    <div ref={root} data-animate={jm.active ? undefined : 'off'} {...pressEvents} onBlur={(event) => {
      if (current && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(false);
    }}>
      <div role="menubar" className="j-menubar" aria-label={label} aria-orientation="horizontal">
        {menus.map((menu, index) => {
          const expanded = current?.value === menu.value;
          const menuId = `${id}-${index}`;
          return (
            <button key={menu.value} ref={(element) => {
              if (element) triggers.current.set(menu.value, element);
              else triggers.current.delete(menu.value);
            }} type="button" role="menuitem" className="j-btn" data-size="sm"
              data-variant={expanded ? 'secondary' : 'ghost'} tabIndex={tabStop === menu.value ? 0 : -1}
              aria-haspopup="menu" aria-expanded={expanded} aria-controls={expanded ? menuId : undefined}
              onFocus={() => setFocused(menu.value)} onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && current && !expanded) {
                  setInitialFocus('first');
                  setOpen(menu.value);
                }
              }} onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  setInitialFocus(event.key === 'ArrowUp' ? 'last' : 'first');
                  setOpen(menu.value);
                  return;
                }
                roving.onKeyDown(event);
              }} onClick={() => {
                setInitialFocus('first');
                if (expanded) close(true);
                else setOpen(menu.value);
              }}>
              <span className="j-btn-content">{menu.label}</span>
            </button>
          );
        })}
      </div>
      <jm.adapter.AnimatePresence initial={false}>
        {current && <MenuPanel key={current.value} id={`${id}-${menus.indexOf(current)}`} label={current.label} entries={current.items}
          anchor={anchor} initialFocus={initialFocus} onClose={close} onHorizontalArrow={(key) => {
            const rtl = root.current && getComputedStyle(root.current).direction === 'rtl';
            const offset = (key === 'ArrowRight') !== rtl ? 1 : -1;
            const next = values[(values.indexOf(current.value) + offset + values.length) % values.length];
            if (next !== undefined) moveFocus(next);
          }} />}
      </jm.adapter.AnimatePresence>
    </div>
  );
}

export type NavigationMenuSection<T extends string> = { value: T; label: string; children: ReactNode };

export function NavigationMenu<T extends string>({ sections, value, defaultValue = null, onValueChange, label = 'Navigation' }: {
  sections: readonly NavigationMenuSection<T>[]; value?: T | null; defaultValue?: T | null;
  onValueChange?: (value: T | null) => void; label?: string;
}) {
  const viewportId = useId();
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<T, HTMLButtonElement>());
  const [selected, setSelected] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const [focusContent, setFocusContent] = useState(false);
  const jm = useJuiceMotion();
  const navIndicatorId = useId();
  const active = sections.find((section) => section.value === selected);
  const sectionValues = sections.map((section) => section.value);
  const [lastSection, setLastSection] = useState(active?.value);
  const visible = active ?? sections.find(section => section.value === lastSection);

  // Keep the outgoing links only while the grid closes. A quick reopen cancels
  // that exit and lets the same grid reverse from its current height.
  useIsomorphicLayoutEffect(() => {
    if (active) {
      setLastSection(active.value);
      return;
    }
    const panel = viewport.current;
    if (!panel || lastSection === undefined) return;
    if (panel.contains(panel.ownerDocument.activeElement)) triggers.current.get(lastSection)?.focus({ preventScroll: true });
    const closing = panel.getAnimations?.().find(a => 'transitionProperty' in a && a.transitionProperty === 'grid-template-rows');
    if (!closing) {
      setLastSection(undefined);
      return;
    }
    let cancelled = false;
    const finish = () => { if (!cancelled) setLastSection(undefined); };
    closing.finished.then(finish, finish);
    return () => { cancelled = true; };
  }, [active?.value, lastSection]);

  function contentLinks() {
    return Array.from(viewport.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
  }

  useIsomorphicLayoutEffect(() => {
    if (!active || !focusContent) return;
    contentLinks()[0]?.focus();
    setFocusContent(false);
  }, [active, focusContent]);
  useOutsidePointer(root, Boolean(active), () => setSelected(null));

  return (
    <nav ref={root} className="j-nav-menu" data-animate={jm.active ? undefined : 'off'} {...pressEvents}
      aria-label={label} onBlur={(event) => {
      if (active && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setSelected(null);
    }} onKeyDown={(event) => {
      if (event.key === 'Escape' && active) {
        event.preventDefault();
        event.stopPropagation();
        triggers.current.get(active.value)?.focus();
        setSelected(null);
      }
    }}>
      <ul className="j-nav-triggers">
        {sections.map((section, index) => {
          const expanded = active?.value === section.value;
          return (
            <li key={section.value}>
              <button id={`${viewportId}-trigger-${index}`} ref={(element) => {
                if (element) triggers.current.set(section.value, element);
                else triggers.current.delete(section.value);
              }} type="button" className="j-btn" data-size="sm" data-variant={expanded ? 'secondary' : 'ghost'}
                aria-expanded={expanded} aria-controls={viewportId}
                onClick={() => setSelected(expanded ? null : section.value)} onKeyDown={(event) => {
                  const left = event.key === 'ArrowLeft';
                  if (left || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
                    event.preventDefault();
                    const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
                    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? sections.length - 1
                      : (index + (left ? -direction : direction) + sections.length) % sections.length;
                    const next = sectionValues[nextIndex];
                    if (next !== undefined) {
                      triggers.current.get(next)?.focus();
                      if (active) setSelected(next);
                    }
                  } else if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setSelected(section.value);
                    setFocusContent(true);
                  } else if (event.key === 'Tab' && !event.shiftKey && expanded) {
                    const firstLink = contentLinks()[0];
                    if (!firstLink) return;
                    event.preventDefault();
                    firstLink.focus();
                  }
                }}>
                {expanded && (
                  <jm.adapter.span
                    aria-hidden="true"
                    layoutId={jm.active ? `j-nav-line-${navIndicatorId}` : undefined}
                    transition={jm.spring('tactile', { bounded: true })}
                    style={{
                      position: 'absolute', left: 6, right: 6, bottom: 1, height: 'var(--juice-indicator)',
                      borderRadius: 'var(--juice-r-pill)', background: 'var(--juice-signal)', pointerEvents: 'none',
                    }}
                  />
                )}
                <span className="j-btn-content">{section.label}<ChevronDown aria-hidden="true" size={16} className="j-reveal-arrow" /></span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="j-reveal j-inline-panel" id={viewportId} ref={viewport}
        data-open={!!active} aria-hidden={!active} inert={active ? undefined : inertValue}
        aria-labelledby={active ? `${viewportId}-trigger-${sections.indexOf(active)}` : undefined}>
        <div>
          {visible && (
            <div style={{ ...inset, padding: 'var(--juice-space-6)' }} onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
                if (!active) return;
                const links = contentLinks();
                const index = links.indexOf(event.target as HTMLElement);
                if (index === -1) return;
                if (event.key === 'Tab' && event.shiftKey && index === 0) {
                  event.preventDefault();
                  triggers.current.get(active.value)?.focus();
                  return;
                }
                const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
                const next = { Home: 0, End: links.length - 1, ArrowRight: index + direction, ArrowLeft: index - direction,
                  ArrowDown: index + 1, ArrowUp: index - 1 }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                links[(next + links.length) % links.length]?.focus();
              }}>
              <jm.adapter.div key={visible.value}
                initial={jm.active && lastSection !== undefined && lastSection !== visible.value ? { y: 4, opacity: 0.7 } : false}
                animate={{ y: 0, opacity: 1 }} transition={{ duration: jm.active ? juiceTiming.swap.duration / 1000 : 0, ease: [0.22, 1, 0.36, 1] }}>
                {visible.children}
              </jm.adapter.div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

const RovingButtonsContext = createContext(false);

type Orientation = 'horizontal' | 'vertical';
type RovingButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { 'data-roving-button'?: string };

function RovingButton({ tabIndex, ...props }: RovingButtonProps) {
  const roving = useContext(RovingButtonsContext);
  const { active } = useJuiceMotion();
  return <button type="button" {...pressEvents} {...props} data-animate={active ? undefined : 'off'}
    tabIndex={roving ? -1 : tabIndex} data-roving-button={roving ? '' : undefined} />;
}

function RovingButtons({ role, label, orientation, children, className }: {
  className?: string;
  role: 'toolbar' | 'group' | 'radiogroup'; label?: string; orientation: Orientation; children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLButtonElement>(null);
  // Direct Juice buttons can participate alongside ToolbarButton, without
  // taking over any nested radio group or menu's own keyboard navigation.
  const findButtons = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>(
    role === 'toolbar' ? '[data-roving-button]:not(:disabled), :scope > button.j-btn:not(:disabled)' : '[data-roving-button]:not(:disabled)',
  ) ?? []);

  function setTabStop(target: HTMLButtonElement | undefined) {
    if (!target) return;
    const previous = current.current;
    if (previous && previous !== target) previous.tabIndex = -1;
    target.tabIndex = 0;
    current.current = target;
  }

  useIsomorphicLayoutEffect(() => {
    if (!root.current) return;
    const sync = () => {
      const buttons = findButtons();
      const first = role === 'radiogroup' ? buttons.find((button) => button.getAttribute('aria-checked') === 'true') : undefined;
      const stop = current.current && buttons.includes(current.current) ? current.current : first ?? buttons[0];
      if (role === 'toolbar') for (const item of buttons) if (item !== stop) item.tabIndex = -1;
      setTabStop(stop);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root.current, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
    return () => observer.disconnect();
  }, [role]);

  return (
    <RovingButtonsContext.Provider value>
      <div ref={root} className={className} role={role} aria-label={label} aria-orientation={role === 'toolbar' ? orientation : undefined}
        style={{ ...row, gap: 3, flexDirection: orientation === 'vertical' ? 'column' : 'row' }}
        onFocus={(event) => {
          if (event.target instanceof HTMLButtonElement && findButtons().includes(event.target)) setTabStop(event.target);
        }} onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const buttons = findButtons();
          const index = buttons.indexOf(event.target as HTMLButtonElement);
          if (index === -1) return;
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const previous = orientation === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
          const next = orientation === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
          const destination = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
            : event.key === previous ? index - 1 : event.key === next ? index + 1 : undefined;
          if (destination === undefined) return;
          event.preventDefault();
          const button = buttons[(destination + buttons.length) % buttons.length];
          button?.focus();
          if (role === 'radiogroup' && button?.getAttribute('aria-checked') === 'false') button.click();
        }}>
        {children}
      </div>
    </RovingButtonsContext.Provider>
  );
}

function toggleAppearance(disabled?: boolean): CSSProperties {
  return {
    justifyContent: 'center', minWidth: 'var(--juice-compact-height)', paddingInline: 5,
    opacity: disabled ? 0.5 : undefined,
  };
}

export function Toggle({ pressed, defaultPressed = false, onPressedChange, disabled, children, 'aria-label': ariaLabel }: {
  pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean; children: ReactNode; 'aria-label'?: string;
}) {
  const { playSound } = useJuice();
  const [active, setActive] = useControllableState({ value: pressed, defaultValue: defaultPressed, onChange: onPressedChange });
  return (
    <RovingButton className="j-chip" aria-label={ariaLabel} aria-pressed={active} disabled={disabled}
      data-state={active ? 'on' : 'off'} style={toggleAppearance(disabled)} onClick={() => {
        playSound(active ? 'tap' : 'latch');
        setActive(!active);
      }}>
      {children}
    </RovingButton>
  );
}

export function Toolbar({ label, orientation = 'horizontal', className, children }: {
  className?: string;
  label: string; orientation?: Orientation; children: ReactNode;
}) {
  return <RovingButtons role="toolbar" className={className} label={label} orientation={orientation}>{children}</RovingButtons>;
}

export function ToolbarButton({ className = 'j-chip', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <RovingButton className={className} {...props} />;
}

const ToggleGroupContext = createContext<{
  type: 'single' | 'multiple'; selected: readonly string[]; toggle: (value: string) => void; disabled?: boolean;
} | null>(null);

type ToggleGroupProps = {
  label: string; children: ReactNode; disabled?: boolean; orientation?: Orientation;
} & ({ type: 'single'; value?: string; defaultValue?: string; onValueChange?: (value: string) => void }
  | { type: 'multiple'; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void });

export function ToggleGroup({ label, children, disabled, orientation = 'horizontal', ...props }: ToggleGroupProps) {
  const inToolbar = useContext(RovingButtonsContext);
  const [value, setValue] = useControllableState<string | string[]>({
    value: props.value, defaultValue: props.defaultValue ?? (props.type === 'single' ? '' : []),
    onChange: (next) => {
      if (props.type === 'single' && typeof next === 'string') props.onValueChange?.(next);
      if (props.type === 'multiple' && Array.isArray(next)) props.onValueChange?.(next);
    },
  });
  const selected = typeof value === 'string' ? (value ? [value] : []) : value;
  const toggle = (item: string) => {
    const active = selected.includes(item);
    if (props.type === 'single') setValue(active ? '' : item);
    else setValue(active ? selected.filter((entry) => entry !== item) : [...selected, item]);
  };
  const role = props.type === 'single' ? 'radiogroup' : 'group';
  return (
    <ToggleGroupContext.Provider value={{ type: props.type, selected, toggle, disabled }}>
      {inToolbar
        ? <div role={role} aria-label={label} style={{ ...row, gap: 3 }}>{children}</div>
        : <RovingButtons role={role} label={label} orientation={orientation}>{children}</RovingButtons>}
    </ToggleGroupContext.Provider>
  );
}

export function ToggleGroupItem({ value, children, disabled, 'aria-label': ariaLabel }: {
  value: string; children: ReactNode; disabled?: boolean; 'aria-label'?: string;
}) {
  const group = useContext(ToggleGroupContext);
  const { playSound } = useJuice();
  if (!group) throw new Error('ToggleGroupItem must be used within ToggleGroup');
  const active = group.selected.includes(value);
  const single = group.type === 'single';
  const isDisabled = disabled || group.disabled;
  return (
    <RovingButton className="j-chip" role={single ? 'radio' : undefined} aria-checked={single ? active : undefined}
      aria-pressed={single ? undefined : active} aria-label={ariaLabel} data-state={active ? 'on' : 'off'}
      disabled={isDisabled} style={toggleAppearance(isDisabled)} onClick={() => {
        playSound(active ? 'tap' : 'latch');
        group.toggle(value);
      }}>
      {children}
    </RovingButton>
  );
}

// Composable AlertDialog built on JuicePortal (outside click does NOT dismiss, Cancel auto-focuses)
type AlertDialogContextValue = {
  id: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  dismissOnEscape: boolean;
  triggerRef: RefObject<HTMLElement | null>;
  cancelRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  titleId: string | undefined;
  setTitleId: (id: string | undefined) => void;
  descriptionId: string | undefined;
  setDescriptionId: (id: string | undefined) => void;
};

const AlertDialogContext = createContext<AlertDialogContextValue | null>(null);

function useAlertDialogContext(slot: string): AlertDialogContextValue {
  const ctx = useContext(AlertDialogContext);
  if (!ctx) throw new Error(`AlertDialog.${slot} requires AlertDialog.Root`);
  return ctx;
}

export type AlertDialogRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  dismissOnEscape?: boolean;
  children?: ReactNode;
};

function AlertDialogRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  dismissOnEscape = true,
  children,
}: AlertDialogRootProps) {
  const id = useId();
  const [open, setOpen] = useControllableState({ value: controlledOpen, defaultValue: defaultOpen, onChange: onOpenChange });
  const triggerRef = useRef<HTMLElement>(null);
  const cancelRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [titleId, setTitleId] = useState<string | undefined>();
  const [descriptionId, setDescriptionId] = useState<string | undefined>();

  const value = useMemo<AlertDialogContextValue>(
    () => ({
      id, open, setOpen, dismissOnEscape, triggerRef, cancelRef, contentRef,
      titleId, setTitleId, descriptionId, setDescriptionId,
    }),
    [descriptionId, dismissOnEscape, id, open, setOpen, titleId],
  );

  return <AlertDialogContext.Provider value={value}>{children}</AlertDialogContext.Provider>;
}

type AlertSlotButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }>;

const AlertDialogTrigger = /* @__PURE__ */ forwardRef<HTMLButtonElement, AlertSlotButtonProps>(function AlertDialogTrigger(
  { asChild, render, children, onClick, ...rest },
  forwardedRef,
) {
  const ctx = useAlertDialogContext('Trigger');
  const mergedRef = composeRefs<HTMLButtonElement>((node) => { ctx.triggerRef.current = node; }, forwardedRef);
  const triggerProps: ButtonHTMLAttributes<HTMLButtonElement> = {
    ...rest,
    'aria-haspopup': 'dialog',
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.id : undefined,
    onClick: chainEvent(onClick, () => ctx.setOpen(true)),
  };
  if (typeof render === 'function') return render({ type: 'button', ...triggerProps, children, ref: mergedRef });
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) return renderSlottedElement(slotEl as ReactElement, triggerProps, mergedRef, { asChild, children });
  return <button type="button" {...triggerProps} ref={mergedRef}>{children}</button>;
});

function AlertDialogPortal({ children, container }: { children?: ReactNode; container?: Element | null }) {
  const ctx = useAlertDialogContext('Portal');
  return <PresencePortal id={ctx.id} open={ctx.open} container={container}>{children}</PresencePortal>;
}

function AlertDialogOverlay(props: HTMLAttributes<HTMLDivElement>) {
  const ctx = useAlertDialogContext('Overlay');
  return <PrimitivePresence id={ctx.id} open={ctx.open}><AlertBackdrop {...props} /></PrimitivePresence>;
}

function AlertBackdrop({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ctx = useAlertDialogContext('Overlay');
  const jm = useJuiceMotion();
  // Intentionally does NOT close on click: AlertDialog requires an explicit Cancel or Action.
  return <jm.adapter.div aria-hidden="true" {...rest} className={clsx('j-overlay', className)}
    initial={jm.active && { opacity: 0 }} animate={{ opacity: 1 }}
    exit={{ opacity: 0 }} transition={{ duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] }}
    style={{ ...rest.style, animation: 'none', pointerEvents: ctx.open ? rest.style?.pointerEvents : 'none' }} />;
}

const alertFocusableSelector =
  'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]';

function makeCancelableEvent(type: string): Event {
  if (typeof Event === 'function') return new Event(type, { cancelable: true });
  let prevented = false;
  return {
    type,
    cancelable: true,
    get defaultPrevented() { return prevented; },
    preventDefault() { prevented = true; },
  } as unknown as Event;
}

type AlertDialogContentProps = HTMLAttributes<HTMLDivElement> & {
  onEscapeKeyDown?: (event: globalThis.KeyboardEvent) => void;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
};
const AlertDialogContent = /* @__PURE__ */ forwardRef<HTMLDivElement, AlertDialogContentProps>(function AlertDialogContent(props, ref) {
  const ctx = useAlertDialogContext('Content');
  return <PrimitivePresence id={ctx.id} open={ctx.open}><AlertPanel {...props} ref={ref} /></PrimitivePresence>;
});

const AlertPanel = /* @__PURE__ */ forwardRef<HTMLDivElement, AlertDialogContentProps>(function AlertPanel(
  { className, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus, ...rest }, forwardedRef,
) {
  const ctx = useAlertDialogContext('Content');
  const jm = useJuiceMotion();
  const latest = useRef({ ctx, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus });
  useIsomorphicLayoutEffect(() => {
    latest.current = { ctx, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus };
  });
  useBodyScrollLock(ctx.open, ctx.contentRef);

  useIsomorphicLayoutEffect(() => {
    const node = ctx.contentRef.current;
    if (!ctx.open || !node) return;
    const doc = node.ownerDocument;
    const previousFocus =
      ctx.triggerRef.current ??
      (doc.activeElement instanceof HTMLElement && doc.activeElement !== doc.body && !node.contains(doc.activeElement)
        ? doc.activeElement
        : null);

    const tabbables = () =>
      Array.from(node.querySelectorAll<HTMLElement>(alertFocusableSelector)).filter(
        (el) => el.tabIndex >= 0 && el.getClientRects().length && !el.closest('[inert],[hidden]'),
      );

    const openEv = makeCancelableEvent('openAutoFocus');
    latest.current.onOpenAutoFocus?.(openEv);
    if (!openEv.defaultPrevented) {
      const target = ctx.cancelRef.current ?? tabbables()[0] ?? node;
      target.focus({ preventScroll: true });
    }

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        latest.current.onEscapeKeyDown?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (latest.current.ctx.dismissOnEscape) {
          latest.current.ctx.setOpen(false);
        }
      } else if (event.key === 'Tab') {
        const list = tabbables();
        const first = list[0] ?? node;
        const last = list.at(-1) ?? node;
        if (event.shiftKey ? doc.activeElement === first || doc.activeElement === node : doc.activeElement === last) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      if (!event.composedPath().includes(node)) {
        (ctx.cancelRef.current ?? tabbables()[0] ?? node).focus();
      }
    };
    doc.addEventListener('keydown', onKeyDown);
    doc.addEventListener('focusin', onFocusIn);
    return () => {
      doc.removeEventListener('keydown', onKeyDown);
      doc.removeEventListener('focusin', onFocusIn);
      const closeEv = makeCancelableEvent('closeAutoFocus');
      latest.current.onCloseAutoFocus?.(closeEv);
      if (!closeEv.defaultPrevented && previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
        // The commit may restore the old focused button before inert takes
        // effect. Never steal focus from a new layer or an outside control.
        queueMicrotask(() => {
          if (doc.activeElement === doc.body && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
        });
      }
    };
  }, [ctx.open, ctx.contentRef, ctx.triggerRef, ctx.cancelRef]);

  return (
    <jm.adapter.div initial={jm.active && { y: 10, scale: 0.965, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }} transition={jm.spring('sheet', { bounded: true })}
      exit={{ y: 6, scale: 0.975, opacity: 0, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] } }}
      tabIndex={-1}
      aria-labelledby={rest['aria-label'] ? undefined : ctx.titleId}
      aria-describedby={ctx.descriptionId}
      {...rest}
      id={rest.id ?? ctx.id}
      ref={composeRefs(ctx.contentRef, forwardedRef)}
      role="alertdialog" aria-modal="true" inert={ctx.open ? undefined : inertValue}
      aria-hidden={!ctx.open || undefined}
      transformTemplate={(_: unknown, transform: string) => `translate(-50%, -50%) ${transform === 'none' ? '' : transform}`}
      style={{ position: 'fixed', top: '50%', left: '50%', ...rest.style, animation: 'none' }}
      className={clsx('j-slab', 'j-dialog-content', 'j-alert-dialog', className)}
    />
  );
});

function AlertDialogHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={clsx('j-dialog-header', className)} />;
}

function AlertDialogTitle({ id, className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  const ctx = useAlertDialogContext('Title');
  const generated = useId();
  const resolved = id ?? generated;
  useIsomorphicLayoutEffect(() => {
    ctx.setTitleId(resolved);
    return () => ctx.setTitleId(undefined);
  }, [ctx.setTitleId, resolved]);
  return <h2 {...rest} id={resolved} className={clsx('j-dialog-title', className)} />;
}

function AlertDialogDescription({ id, className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  const ctx = useAlertDialogContext('Description');
  const generated = useId();
  const resolved = id ?? generated;
  useIsomorphicLayoutEffect(() => {
    ctx.setDescriptionId(resolved);
    return () => ctx.setDescriptionId(undefined);
  }, [ctx.setDescriptionId, resolved]);
  return <p {...rest} id={resolved} className={clsx('j-dialog-description', className)} />;
}

function AlertDialogFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={clsx('j-dialog-footer', className)} />;
}

const AlertDialogCancel = /* @__PURE__ */ forwardRef<HTMLButtonElement, AlertSlotButtonProps>(function AlertDialogCancel(
  { asChild, render, className, onClick, children, ...rest },
  forwardedRef,
) {
  const ctx = useAlertDialogContext('Cancel');
  const mergedRef = composeRefs<HTMLButtonElement>((node) => { ctx.cancelRef.current = node; }, forwardedRef);
  const cancelProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
    ...rest,
    className: asChild || render ? className : clsx('j-btn', className),
    'data-size': asChild || render ? undefined : 'md',
    'data-variant': asChild || render ? undefined : 'ghost',
    onClick: chainEvent(onClick, () => ctx.setOpen(false)),
  };
  if (typeof render === 'function') return render({ type: 'button', ...cancelProps, children, ref: mergedRef });
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) return renderSlottedElement(slotEl as ReactElement, cancelProps, mergedRef, { asChild, children });
  return <button type="button" {...pressEvents} {...cancelProps} ref={mergedRef}><span className="j-btn-content">{children}</span></button>;
});

const AlertDialogAction = /* @__PURE__ */ forwardRef<HTMLButtonElement, AlertSlotButtonProps>(function AlertDialogAction(
  { asChild, render, className, onClick, children, ...rest },
  forwardedRef,
) {
  const ctx = useAlertDialogContext('Action');
  const actionProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
    ...rest,
    className: asChild || render ? className : clsx('j-btn', className),
    'data-size': asChild || render ? undefined : 'md',
    'data-variant': asChild || render ? undefined : 'danger',
    onClick: chainEvent(onClick, () => ctx.setOpen(false)),
  };
  if (typeof render === 'function') return render({ type: 'button', ...actionProps, children, ref: forwardedRef });
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) return renderSlottedElement(slotEl as ReactElement, actionProps, forwardedRef, { asChild, children });
  return <button type="button" {...pressEvents} {...actionProps} ref={forwardedRef}><span className="j-btn-content">{children}</span></button>;
});

type LegacyAlertDialogProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: ReactNode;
  title: ReactNode;
  description: ReactNode;
  action: () => void;
  cancelLabel?: string;
  actionLabel?: string;
  dismissOnEscape?: boolean;
};

function LegacyAlertDialog({
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  title,
  description,
  action,
  cancelLabel = 'Cancel',
  actionLabel = 'Confirm',
  dismissOnEscape = true,
}: LegacyAlertDialogProps) {
  const { playSound } = useJuice();
  return (
    <AlertDialogRoot open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} dismissOnEscape={dismissOnEscape}>
      <AlertDialogTrigger asChild>
        <Button variant="danger" onClick={() => playSound('tap')}>
          {trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogPortal>
        <AlertDialogOverlay />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="j-alert-dialog-title-row">{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => playSound('tap')}>{cancelLabel}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { playSound('tap'); action(); }}>{actionLabel}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialogRoot>
  );
}

function AlertDialogComponent(props: LegacyAlertDialogProps | AlertDialogRootProps) {
  if ('trigger' in props && props.trigger !== undefined && 'title' in props) {
    return <LegacyAlertDialog {...(props as LegacyAlertDialogProps)} />;
  }
  return <AlertDialogRoot {...(props as AlertDialogRootProps)} />;
}

export const AlertDialog = /* @__PURE__ */ Object.assign(AlertDialogComponent, {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Portal: AlertDialogPortal,
  Overlay: AlertDialogOverlay,
  Content: AlertDialogContent,
  Header: AlertDialogHeader,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Footer: AlertDialogFooter,
  Action: AlertDialogAction,
  Cancel: AlertDialogCancel,
});

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export type ScrollAreaProps = {
  children: ReactNode;
  label: string;
  className?: string;
  style?: CSSProperties;
  viewportRef?: Ref<HTMLDivElement>;
  /** Skip a short reading region in sequential keyboard navigation until it can scroll. */
  tabStop?: 'always' | 'overflow';
  /** The scrollable element, e.g. tabIndex={-1} for a list managing its own focus. */
  viewportProps?: Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dangerouslySetInnerHTML' | 'aria-label'>;
  onScrollProgress?: (progress: number) => void;
};

export function ScrollArea({ children, label, className, style, viewportRef, viewportProps, tabStop = 'always', onScrollProgress }: ScrollAreaProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; offset: number } | null>(null);
  const [metrics, setMetrics] = useState({ progress: 0, ratio: 1, trackHeight: 0, verticalOnly: false });
  const progressListener = useRef(onScrollProgress);
  progressListener.current = onScrollProgress;
  useImperativeHandle(viewportRef, () => viewport.current!, []);

  function measure() {
    const element = viewport.current;
    if (!element) return;
    const maximum = element.scrollHeight - element.clientHeight;
    const progress = maximum > 0 ? clamp(element.scrollTop / maximum, 0, 1) : 0;
    const ratio = element.scrollHeight > 0 ? element.clientHeight / element.scrollHeight : 1;
    const trackHeight = track.current?.clientHeight ?? 0;
    const verticalOnly = element.scrollWidth <= element.clientWidth;
    setMetrics(previous => previous.progress === progress && previous.ratio === ratio &&
      previous.trackHeight === trackHeight && previous.verticalOnly === verticalOnly
      ? previous : { progress, ratio, trackHeight, verticalOnly });
    progressListener.current?.(progress);
  }

  useIsomorphicLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    if (viewport.current) observer.observe(viewport.current);
    if (content.current) observer.observe(content.current);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, []);

  const thumbSize = clamp(metrics.ratio * metrics.trackHeight, Math.min(28, metrics.trackHeight), metrics.trackHeight);
  const thumbTravel = metrics.trackHeight - thumbSize;
  const scrollToPointer = (event: PointerEvent<HTMLDivElement>, offset: number) => {
    const element = viewport.current;
    if (!element || thumbTravel <= 0) return;
    const y = event.clientY - event.currentTarget.getBoundingClientRect().top - offset;
    element.scrollTop = clamp(y / thumbTravel, 0, 1) * (element.scrollHeight - element.clientHeight);
  };

  return (
    <div className={clsx('j-scroll-area', className)} style={style}
      data-overflow={metrics.verticalOnly && metrics.ratio < 1 && metrics.trackHeight > 0}>
      <div role="region" tabIndex={tabStop === 'always' || metrics.ratio < 1 || !metrics.verticalOnly ? 0 : undefined} {...viewportProps} ref={viewport}
        className={clsx('j-scroll-viewport', viewportProps?.className)} aria-label={label}
        onScroll={chainEvent(measure, viewportProps?.onScroll)}>
        <div ref={content} className="j-scroll-content">{children}</div>
      </div>
      <div ref={track} aria-hidden="true" className="j-scroll-track" onPointerDown={(event) => {
          if (event.button !== 0 || drag.current) return;
          event.preventDefault();
          const top = event.currentTarget.getBoundingClientRect().top + metrics.progress * thumbTravel;
          const offset = event.target === event.currentTarget ? thumbSize / 2 : event.clientY - top;
          drag.current = { pointer: event.pointerId, offset };
          event.currentTarget.setPointerCapture(event.pointerId);
          scrollToPointer(event, offset);
        }} onPointerMove={(event) => {
          if (drag.current?.pointer === event.pointerId) scrollToPointer(event, drag.current.offset);
        }} onLostPointerCapture={(event) => {
          if (drag.current?.pointer === event.pointerId) drag.current = null;
        }}>
        <div className="j-scroll-thumb" style={{ transform: `translateY(${metrics.progress * thumbTravel}px)`, height: thumbSize }} />
      </div>
    </div>
  );
}

type RangeValue = [number, number];
type ThumbIndex = 0 | 1;

function normalizeRange(value: RangeValue, scale: ReturnType<typeof createRangeScale>): RangeValue {
  const a = scale.toIndex(value[0]);
  const b = scale.toIndex(value[1]);
  const low = Math.min(a, b, scale.steps - scale.gap);
  return [low, Math.max(low + scale.gap, a, b)];
}

export function DualRangeSlider({ value, defaultValue, onValueChange, onValueCommit, min = 0, max = 100, step = 1,
  minStepsBetweenThumbs = 0, disabled = false, thumbIds, thumbLabelIds, thumbLabels = ['Minimum', 'Maximum'],
  formatValue, name }: {
  value?: RangeValue; defaultValue?: RangeValue; onValueChange?: (value: RangeValue) => void;
  onValueCommit?: (value: RangeValue) => void; min?: number; max?: number; step?: number;
  minStepsBetweenThumbs?: number; disabled?: boolean; thumbIds?: [string, string]; thumbLabelIds?: [string, string];
  thumbLabels?: [string, string]; formatValue?: (value: number) => string; name?: string;
}) {
  const scale = createRangeScale(min, max, step, minStepsBetweenThumbs);
  const [rawValues, setValues] = useControllableState({ value, defaultValue: defaultValue ?? [min, max], onChange: onValueChange });
  const values = normalizeRange(rawValues, scale);
  const thumbs = useRef<[HTMLButtonElement | null, HTMLButtonElement | null]>([null, null]);
  const drag = useRef<{
    thumb: ThumbIndex; gesture: ReturnType<typeof startScrubGesture>; offset: number;
    initial: RangeValue; current: RangeValue; track: HTMLDivElement;
  } | null>(null);
  const lastThumb = useRef<ThumbIndex>(0);
  const [held, setHeld] = useState<ThumbIndex | null>(null);
  const jm = useJuiceMotion();

  function change(thumb: ThumbIndex, index: number, current: RangeValue) {
    const low = thumb === 0 ? clamp(index, 0, current[1] - scale.gap) : current[0];
    const high = thumb === 1 ? clamp(index, current[0] + scale.gap, scale.steps) : current[1];
    if (low === current[0] && high === current[1]) return current;
    setValues([scale.toValue(low), scale.toValue(high)]);
    return [low, high] satisfies RangeValue;
  }

  const pointerIndex = (event: PointerEvent<HTMLDivElement>, offset = 0) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return bounds.width > 0 ? scale.fromFraction(clamp((event.clientX - bounds.left - offset) / bounds.width, 0, 1)) : 0;
  };

  function updatePointer(event: PointerEvent<HTMLDivElement>) {
    const activeDrag = drag.current;
    if (!activeDrag || disabled || activeDrag.gesture.read(event, event.type === 'pointerup') === undefined) return;
    activeDrag.current = change(activeDrag.thumb, pointerIndex(event, activeDrag.offset), activeDrag.current);
  }

  function endPointer(pointerId: number, canceled: boolean) {
    const activeDrag = drag.current;
    if (!activeDrag || activeDrag.gesture.id !== pointerId) return;
    drag.current = null;
    setHeld(null);
    if (activeDrag.track.hasPointerCapture(pointerId)) activeDrag.track.releasePointerCapture(pointerId);
    const [low, high] = activeDrag.current;
    if (low === activeDrag.initial[0] && high === activeDrag.initial[1]) return;
    if (canceled) setValues([scale.toValue(activeDrag.initial[0]), scale.toValue(activeDrag.initial[1])]);
    else onValueCommit?.([scale.toValue(low), scale.toValue(high)]);
  }

  useIsomorphicLayoutEffect(() => {
    const active = drag.current;
    if (!active || held === null) return;
    const cancel = () => endPointer(active.gesture.id, true);
    if (disabled) return cancel();
    return onDragInterrupt(thumbs.current[held] ?? active.track, cancel);
  }, [held, disabled, setValues, min, max, step, minStepsBetweenThumbs]);

  function moveThumb(event: KeyboardEvent<HTMLButtonElement>, thumb: ThumbIndex) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.nativeEvent.isComposing) return;
    const current = values[thumb];
    const next = { ArrowLeft: current - 1, ArrowDown: current - 1, ArrowRight: current + 1, ArrowUp: current + 1,
      PageDown: current - 10, PageUp: current + 10, Home: 0, End: scale.steps }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (drag.current) return;
    const updated = change(thumb, next, values);
    if (updated !== values) onValueCommit?.([scale.toValue(updated[0]), scale.toValue(updated[1])]);
  }

  return (
    <>
      <div className="j-slider-track" data-part="track" data-held={held !== null || undefined}
        data-disabled={disabled || undefined} data-orientation="horizontal"
        style={{ marginInline: 9, cursor: disabled ? 'default' : undefined, opacity: disabled ? 0.5 : undefined }}
        onPointerDown={(event) => {
          if (disabled || !event.isPrimary || event.button !== 0 || drag.current) return;
          const index = pointerIndex(event);
          const target = (event.target as Element).closest('.j-range-handle');
          const lowerDistance = Math.abs(index - values[0]);
          const upperDistance = Math.abs(index - values[1]);
          let thumb = lastThumb.current;
          if (target === thumbs.current[0] || target === thumbs.current[1]) thumb = target === thumbs.current[0] ? 0 : 1;
          else if (values[0] === values[1] && index !== values[0]) thumb = index < values[0] ? 0 : 1;
          else if (lowerDistance !== upperDistance) thumb = lowerDistance < upperDistance ? 0 : 1;
          event.preventDefault();
          thumbs.current[thumb]?.focus({ preventScroll: true });
          setHeld(thumb);
          const directThumb = target === thumbs.current[thumb];
          const bounds = event.currentTarget.getBoundingClientRect();
          const offset = directThumb ? event.clientX - bounds.left - bounds.width * scale.toPercent(values[thumb]) / 100 : 0;
          const gesture = startScrubGesture(event);
          drag.current = { thumb, gesture, offset, initial: values, track: event.currentTarget,
            current: directThumb || gesture.read(event) === undefined ? values : change(thumb, index, values) };
          event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerMove={updatePointer} onPointerUp={(event) => {
          updatePointer(event);
          endPointer(event.pointerId, disabled);
        }} onPointerCancel={(event) => endPointer(event.pointerId, true)} onLostPointerCapture={(event) => endPointer(event.pointerId, true)}>
        <div className="j-slider-rail" data-part="rail" aria-hidden="true">
          <div className="j-slider-fill" data-part="fill" style={{ left: `${scale.toPercent(values[0])}%`, right: `${100 - scale.toPercent(values[1])}%` }} />
        </div>
        {([0, 1] as const).map((thumb) => {
          const numericValue = scale.toValue(values[thumb]);
          return (
            <button key={thumb} ref={(element) => { thumbs.current[thumb] = element; }} id={thumbIds?.[thumb]}
              type="button" role="slider" className="j-range-handle" disabled={disabled}
              aria-label={thumbLabelIds?.[thumb] ? undefined : thumbLabels[thumb]} aria-labelledby={thumbLabelIds?.[thumb]}
              aria-valuemin={scale.toValue(thumb === 0 ? 0 : values[0] + scale.gap)}
              aria-valuemax={scale.toValue(thumb === 0 ? values[1] - scale.gap : scale.steps)}
              aria-valuenow={numericValue} aria-valuetext={formatValue?.(numericValue)} aria-orientation="horizontal"
              style={{ position: 'absolute', top: '50%', left: `${scale.toPercent(values[thumb])}%`, translate: '-50% -50%',
                width: 28, height: 36, background: 'transparent', border: 0, padding: 0, cursor: 'inherit',
                zIndex: (held ?? lastThumb.current) === thumb ? 1 : undefined }}
              onFocus={() => { lastThumb.current = thumb; }} onKeyDown={(event) => moveThumb(event, thumb)}>
              <jm.adapter.span aria-hidden="true" className="j-slider-thumb" data-part="thumb" initial={false}
                animate={{ scale: held === thumb && jm.active ? 1.08 : 1 }} transition={jm.spring('snappy')}
                transformTemplate={(_: unknown, transform: string) => `translate(-50%, -50%) ${transform === 'none' ? '' : transform}`}
                style={{ left: '50%', transition: 'none' }} />
            </button>
          );
        })}
      </div>
      {name && values.map((index, thumb) => (
        <input key={thumb} type="hidden" name={`${name}[]`} value={scale.toValue(index)} disabled={disabled} />
      ))}
    </>
  );
}

export const RangeSlider = DualRangeSlider;

// Bench showcases

type KitProps = { id?: string };
type ZoomLevel = '100%' | '200%';
const contextCommands = [
  { id: 'reload', label: 'Reload', shortcut: '⌘R', icon: RefreshCw },
  { id: 'copy-selector', label: 'Copy Selector', shortcut: '⌘C', icon: Copy },
  { id: 'delete-layer', label: 'Delete Layer', shortcut: '⌫', icon: Trash2, danger: true },
] as const;

function commandId(command: string) {
  return typeof command === 'string' ? command.trim().toLowerCase().replace(/\s+/g, '-') : '';
}

export function ContextMenuKit({ id = 'context-menu-kit' }: KitProps = {}) {
  const { playSound } = useJuice();
  const [open, setOpen] = useState(false);
  const [grid, setGrid] = useState(false);
  const [zoomLevel, setZoom] = useState<ZoomLevel>('100%');
  const [deleted, setDeleted] = useState(false);
  const [notice, setNotice] = useState('');
  const feedbackVersion = useRef(0);
  const layerId = `${id}-layer`;

  const toggleGrid = () => {
    playSound(grid ? 'tap' : 'latch');
    setGrid((previous) => !previous);
  };
  const setZoomLevel = (level: ZoomLevel) => {
    if ((level !== '100%' && level !== '200%') || level === zoomLevel) return;
    playSound('tap');
    setZoom(level);
  };

  async function triggerAction(action: string) {
    const command = contextCommands.find((item) => item.id === commandId(action));
    if (!command || (deleted && command.id !== 'reload')) return;
    const version = ++feedbackVersion.current;
    setOpen(false);
    playSound('tap');
    if (command.id === 'reload') {
      setDeleted(false);
      setNotice('Layer reloaded');
    } else if (command.id === 'delete-layer') {
      setDeleted(true);
      setNotice('Layer deleted');
    } else {
      try {
        const selector = `#${CSS.escape(layerId)}`;
        await navigator.clipboard.writeText(selector);
        if (version === feedbackVersion.current) setNotice('Selector copied');
      } catch {
        if (version === feedbackVersion.current) setNotice('Clipboard unavailable');
      }
    }
  }

  const commands = contextCommands.map(({ icon: Icon, ...command }) => ({ ...command,
    icon: <Icon size={13} aria-hidden="true" />, disabled: deleted && command.id !== 'reload',
    onSelect: () => { void triggerAction(command.id); },
  }));
  const items: MenuEntry[] = [
    ...commands.slice(0, 2),
    { separator: true },
    { id: 'grid', label: 'Show Pixel Grid', icon: <Grid size={13} aria-hidden="true" />,
      checked: grid, onSelect: toggleGrid, keepOpen: true },
    { label: 'Zoom', items: (['100%', '200%'] as const).map((level) => ({ id: level, label: level,
      checked: zoomLevel === level, onSelect: () => setZoomLevel(level), keepOpen: true })) },
    { separator: true },
    ...commands.slice(2),
  ];
  useJuiceAgentNode(id, 'ContextMenuKit', { open, grid, zoomLevel, deleted, notice }, {
    openContextMenu: () => setOpen(true), toggleGrid, setZoomLevel, triggerAction,
  });

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading"><strong>Layer actions</strong><Badge>{zoomLevel}</Badge></div>
      <div onKeyDown={(event) => {
        if (!open || event.defaultPrevented || event.altKey || event.shiftKey) return;
        const key = event.key.toLowerCase();
        const command = (event.metaKey || event.ctrlKey) ? { r: 'reload', c: 'copy-selector' }[key]
          : key === 'backspace' ? 'delete-layer' : undefined;
        if (!command) return;
        const selected = items.find((item) => 'id' in item && item.id === command);
        if (!selected || !('id' in selected) || selected.disabled) return;
        event.preventDefault();
        // The menu handles focus restoration on selection, including shortcuts.
        const menu = (event.target as HTMLElement).closest('[role="menu"]');
        const button = menu?.querySelector<HTMLButtonElement>(`[data-menu-item="${command}"]`);
        button?.click();
      }}>
        <ContextMenu trigger={<><MousePointerClick size={13} aria-hidden="true" /> Open layer menu</>}
          label="Layer actions" items={items} open={open} onOpenChange={setOpen}>
          <div className="j-layer-canvas" style={{
            backgroundImage: grid ? 'linear-gradient(var(--juice-w12) 1px, transparent 1px), linear-gradient(90deg, var(--juice-w12) 1px, transparent 1px)' : undefined,
            backgroundSize: zoomLevel === '200%' ? '16px 16px' : '8px 8px' }}>
            {deleted ? <Button variant="secondary" onClick={() => void triggerAction('reload')}>Restore layer</Button> : (
              <span id={layerId} className="j-layer-selection" data-zoomed={zoomLevel === '200%'}>
                Hero layer
                {['0%','100%'].flatMap((left) => ['0%','100%'].map((top) => (
                  <i key={left + top} aria-hidden="true" style={{ position: 'absolute', left, top, translate: '-50% -50%',
                    width: 5, height: 5, background: 'var(--fill-slab)', outline: '1px solid var(--juice-signal-ink)' }} />
                )))}
              </span>
            )}
          </div>
        </ContextMenu>
      </div>
      <span role="status" style={muted}>{notice || 'Right-click or hold the layer for commands.'}</span>
    </div>
  );
}

const menuNames = ['File', 'Edit', 'View', 'Profiles'] as const;
type MenuName = (typeof menuNames)[number];

function downloadSampleSvg(preview: SVGSVGElement) {
  const svg = preview.cloneNode(true) as SVGSVGElement;
  const colors = getComputedStyle(preview);
  svg.style.color = colors.color;
  svg.style.background = colors.backgroundColor;
  svg.setAttribute('fill', colors.fill);
  const sun = preview.querySelector('circle');
  if (sun) svg.querySelectorAll('circle').forEach((node) => { node.style.fill = getComputedStyle(sun).fill; });
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'workspace.svg';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function MenubarKit({ id = 'menubar-kit' }: KitProps = {}) {
  const { playSound } = useJuice();
  const [menu, setMenu] = useState<MenuName | null>(null);
  const [history, setHistory] = useState({ counts: [1], index: 0 });
  const windows = history.counts[history.index] ?? 1;
  const recordCount = (count: number) => setHistory(({ counts, index }) =>
    ({ counts: [...counts.slice(0, index + 1), count], index: index + 1 }));
  const [grid, setGrid] = useState(false);
  const [zoom, setZoom] = useState(1);
  const preview = useRef<SVGSVGElement>(null);
  const [rulers, setRulers] = useState(true);
  const profiles = ['Studio', 'Minimal', 'Review', 'Timeline'] as const;
  const [profile, setProfile] = useState<(typeof profiles)[number]>('Studio');
  const [notice, setNotice] = useState('');
  const runCommand = (input: string) => {
    const command = commandId(input);
    if (command === 'new-window' || command === 'duplicate-window') {
      recordCount(windows + 1);
      setNotice(command === 'new-window' ? 'Window added' : 'Window duplicated');
    } else if (command === 'close-window' && windows > 1) {
      recordCount(windows - 1);
      setNotice('Window closed');
    } else if (command === 'clear-extra' && windows > 1) {
      recordCount(1);
      setNotice('Extra windows closed');
    } else if ((command === 'undo' && history.index > 0) || (command === 'redo' && history.index < history.counts.length - 1)) {
      setHistory(({ counts, index }) => ({ counts, index: index + (command === 'undo' ? -1 : 1) }));
      setNotice(command === 'undo' ? 'Window change undone' : 'Window change restored');
    } else if (command === 'toggle-grid') {
      setGrid(!grid);
      setNotice(grid ? 'Grid hidden' : 'Grid visible');
    } else if (command === 'zoom-in' || command === 'fit') {
      setZoom(command === 'fit' ? 1 : 1.4);
      setNotice(command === 'fit' ? 'Canvas fits the window' : 'Zoomed to 140%');
    } else if (command === 'export-svg') {
      if (!preview.current) return;
      downloadSampleSvg(preview.current);
      setNotice('Workspace SVG exported');
    } else if (command === 'toggle-rulers') {
      setRulers((previous) => !previous);
      setNotice(rulers ? 'Rulers hidden' : 'Rulers visible');
    } else if (command === 'reset-layout') {
      setProfile('Studio');
      setGrid(false);
      setZoom(1);
      setRulers(true);
      setNotice('Default layout restored');
    } else {
      const nextProfile = profiles.find((name) => commandId(name) === command);
      if (!nextProfile) return;
      setProfile(nextProfile);
      setNotice('Profile applied');
    }
    playSound('tap');
  };
  useJuiceAgentNode(id, 'MenubarKit', { menu, windows, rulers, profile, notice }, {
    openMenu: (name: MenuName) => { if (menuNames.includes(name)) setMenu(name); }, runCommand,
  });
  const item = (id: string, label: string, shortcut?: string, disabled?: boolean): MenuItem =>
    ({ id, label, shortcut, disabled, onSelect: () => runCommand(id) });
  const menus: MenubarMenu<MenuName>[] = [
    { value: 'File', label: 'File', items: [
      item('new-window', 'New Window', '⌘N'), item('duplicate-window', 'Duplicate Window'),
      item('close-window', 'Close Window', undefined, windows <= 1), { separator: true }, item('export-svg', 'Export SVG', '⇧⌘E'),
    ] },
    { value: 'Edit', label: 'Edit', items: [
      item('undo', 'Undo Window Change', '⌘Z', history.index === 0),
      item('redo', 'Redo Window Change', '⇧⌘Z', history.index === history.counts.length - 1), { separator: true },
      item('duplicate-window', 'Duplicate Window'), item('clear-extra', 'Remove Extra Windows', undefined, windows <= 1),
    ] },
    { value: 'View', label: 'View', items: [
      { ...item('toggle-rulers', 'Show Rulers', '⇧R'), checked: rulers },
      { ...item('toggle-grid', 'Show Grid', '⇧G'), checked: grid }, { separator: true },
      item('zoom-in', 'Zoom to 140%', undefined, zoom > 1), item('fit', 'Fit to Window', undefined, zoom === 1),
    ] },
    { value: 'Profiles', label: 'Profiles', items: [
      { label: 'Layout', items: profiles.map((name, index) => ({ ...item(name, name, `⌘${index + 1}`), checked: profile === name })) },
      { separator: true }, item('reset-layout', 'Restore Default Layout', undefined, profile === 'Studio' && rulers && !grid && zoom === 1),
    ] },
  ];

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading"><strong>Workspace</strong><Badge>{profile}</Badge></div>
      <div className="j-window-editor" onKeyDown={(event) => {
        if (event.defaultPrevented || event.altKey) return;
        const key = event.key.toLowerCase();
        const bindings: Record<string, string> = event.metaKey || event.ctrlKey
          ? event.shiftKey ? { e: 'export-svg', z: 'redo' } : { n: 'new-window', z: 'undo', 1: 'studio', 2: 'minimal', 3: 'review', 4: 'timeline' }
          : event.shiftKey ? { r: 'toggle-rulers', g: 'toggle-grid' } : {};
        const shortcut = bindings[key];
        if (!shortcut) return;
        event.preventDefault();
        if (menu) event.currentTarget.querySelector<HTMLButtonElement>('[role="menubar"] [aria-expanded="true"]')?.focus();
        setMenu(null);
        runCommand(shortcut);
      }}>
        <Menubar menus={menus} value={menu} onValueChange={setMenu} label="Workspace commands" />
        <svg ref={preview} viewBox={zoom === 1 ? '0 0 280 82' : '40 12 200 59'} width="100%" height="116" role="img"
          aria-label={`${profile} workspace with ${windows} ${windows === 1 ? 'window' : 'windows'} and rulers ${rulers ? 'on' : 'off'}`}
          fill="var(--fill-slab)" style={{ display: 'block', color: 'var(--fill-on)', background: 'var(--juice-w6)' }}>
          {grid && Array.from({ length: 20 }, (_, i) => (
            <path key={i} d={`M${i * 16} 0v82 M0 ${i * 16}h280`} stroke="currentColor" opacity=".12" />
          ))}
          {rulers && <path d="M0 2H280" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="4" strokeDasharray="1 7" />}
          {Array.from({ length: Math.min(windows, 3) }, (_, i) => (
            <g key={i} transform={`translate(${84 + i * 8} ${17 + i * 4})`}>
              <rect width="108" height="45" rx="4" stroke="currentColor" strokeOpacity=".48" />
              <path d="M1 9H107" stroke="currentColor" strokeOpacity=".25" />
              <path d="M5 5h8" stroke="currentColor" strokeLinecap="round" strokeDasharray="0 4" strokeWidth="2" opacity=".45" />
              <circle cx="58" cy="22" r="7" style={{ fill: 'var(--juice-signal)' }} />
              <path d="M45 30l10-8 6 4 5-6 9 10Z" fill="currentColor" />
              {profile === 'Review' && <rect x="84" y="10" width="23" height="34" fill="currentColor" opacity=".16" />}
              {profile === 'Timeline' && <rect x="1" y="32" width="106" height="12" fill="currentColor" opacity=".16" />}
              {profile === 'Studio' && <rect x="1" y="10" width="24" height="34" fill="currentColor" opacity=".08" />}
            </g>
          ))}
        </svg>
      </div>
      <div style={{ ...between, ...muted, paddingInline: 3 }}>
        <span>{windows} {windows === 1 ? 'window' : 'windows'}</span>
        <span>Rulers {rulers ? 'on' : 'off'}</span>
      </div>
      <span role="status" style={muted}>{notice || 'Shift + R toggles rulers. Shift + G toggles the grid.'}</span>
    </div>
  );
}

const navigationSections = [
  { value: 'primitives', label: 'Controls', links: [
    { target: 'button-kit', name: 'Buttons', description: 'Sizes, variants, and loading states.' },
    { target: 'dialog-modal', name: 'Dialog', description: 'A focused confirmation flow.' },
  ] },
  { value: 'behaviors', label: 'Editing', links: [
    { target: 'scrub-panel', name: 'Scrub', description: 'Drag to adjust a numerical value.' },
    { target: 'morph-card', name: 'Detail view', description: 'Expand a summary to read the details.' },
  ] },
  { value: 'audio', label: 'Media', links: [
    { target: 'audio-wave-trim', name: 'Wave Trim', description: 'Set in and out points on a waveform.' },
    { target: 'slide-confirm', name: 'Slide to confirm', description: 'Slide to the end to approve an action.' },
  ] },
] as const;
type Section = (typeof navigationSections)[number]['value'];

export function NavigationMenuKit({ id = 'navigation-menu-kit' }: KitProps = {}) {
  const { playSound } = useJuice();
  const [section, setSection] = useState<Section | null>('primitives');
  const [selected, setSelected] = useState<string | null>(null);
  const selectSection = (input: string | null) => {
    const name = commandId(input ?? '');
    const next = navigationSections.find(({ value }) => value === (name === 'patterns' ? 'behaviors' : name))?.value ?? null;
    if (input !== null && next === null) return;
    if (next !== section) playSound('tap');
    setSection(next);
  };
  useJuiceAgentNode(id, 'NavigationMenuKit', { section, selected }, { selectSection });

  return (
    <div id={id} className="j-slab j-task-card">
      <NavigationMenu label="Browse editor tools" value={section} onValueChange={selectSection}
        sections={navigationSections.map(({ links, ...item }) => ({ ...item, children: (
          <div className="j-nav-links j-tool-links">
            {links.map((link) => (
              <a className="j-press-row" key={link.target} href={`#/components/${link.target}`} aria-current={selected === link.target ? 'location' : undefined}
                onClick={() => { setSelected(link.target); playSound('tap'); }}>
                <span style={{ ...between, ...caption }}>{link.name}{selected === link.target
                  ? <Check size={13} aria-hidden="true" /> : <ArrowUpRight size={13} aria-hidden="true" />}</span>
                <span style={{ ...muted, lineHeight: 1.35 }}>{link.description}</span>
              </a>
            ))}
          </div>
        ) }))} />
    </div>
  );
}

const textStyles = [
  { value: 'bold', label: 'Bold', icon: Bold },
  { value: 'italic', label: 'Italic', icon: Italic },
  { value: 'underline', label: 'Underline', icon: Underline },
  { value: 'code', label: 'Inline code', icon: Code },
] as const;
const alignments = [
  { value: 'left', label: 'Align left', icon: AlignLeft },
  { value: 'center', label: 'Align center', icon: AlignCenter },
  { value: 'right', label: 'Align right', icon: AlignRight },
] as const;
type TextStyle = (typeof textStyles)[number]['value'];
type Alignment = (typeof alignments)[number]['value'];

export function ToggleToolbarKit({ id = 'toggle-toolbar-kit' }: KitProps = {}) {
  const [styles, setStyles] = useState<string[]>([]);
  const [align, updateAlign] = useState<Alignment>('left');
  const [pinned, setPinned] = useState(false);
  const setAlign = (value: string) => {
    const alignment = alignments.find((item) => item.value === value);
    if (alignment) updateAlign(alignment.value);
  };
  useJuiceAgentNode(id, 'ToggleToolbarKit', { styles, align, pinned }, {
    toggleStyle: (style: TextStyle) => {
      if (textStyles.some((item) => item.value === style)) {
        setStyles((current) => current.includes(style) ? current.filter((item) => item !== style) : [...current, style]);
      }
    }, setAlign, togglePin: () => setPinned((current) => !current),
  });

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading"><strong>Text formatting</strong>{pinned && <Badge>Pinned</Badge>}</div>
      <div className="j-format-toolbar j-editor-strip">
        <Toolbar label="Text formatting">
          <ToggleGroup label="Text style" type="multiple" value={styles} onValueChange={setStyles}>
            {textStyles.map(({ value, label, icon: Icon }) => (
              <ToggleGroupItem key={value} value={value} aria-label={label}><Icon size={14} aria-hidden="true" /></ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Separator orientation="vertical" style={{ marginInline: 3 }} />
          <ToggleGroup label="Text alignment" type="single" value={align} onValueChange={setAlign}>
            {alignments.map(({ value, label, icon: Icon }) => (
              <ToggleGroupItem key={value} value={value} aria-label={label}><Icon size={14} aria-hidden="true" /></ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Separator orientation="vertical" style={{ marginInline: 3 }} />
          <Toggle pressed={pinned} onPressedChange={setPinned} aria-label="Pin preview"><Pin size={14} aria-hidden="true" /></Toggle>
        </Toolbar>
      </div>
      <div className="j-format-sample" style={{ textAlign: align,
        letterSpacing: '-0.04em', fontFamily: styles.includes('code') ? 'var(--juice-font-mono)' : undefined,
        fontWeight: styles.includes('bold') ? 750 : 400,
        fontStyle: styles.includes('italic') ? 'italic' : undefined, textDecoration: styles.includes('underline') ? 'underline' : undefined }}>
        Notes from the studio.
      </div>
    </div>
  );
}

const eventLog = [
  ['10:42:08', 'Workspace resumed'], ['10:42:09', 'Session authenticated'],
  ['10:42:11', 'Opened campaign artwork'], ['10:42:15', 'Linked cover photo'],
  ['10:42:16', 'Updated cover caption'], ['10:42:18', 'Thumbnail ready'],
  ['10:42:20', 'Canvas synced'], ['10:42:21', 'Snapshot saved'],
  ['10:42:25', 'Export queued'], ['10:42:26', 'Export ready'],
] as const;
const scrollStops = [
  { value: 'top', label: 'Top', fraction: 0 }, { value: 'middle', label: 'Middle', fraction: 0.5 },
  { value: 'bottom', label: 'Bottom', fraction: 1 },
] as const;
type ScrollPosition = (typeof scrollStops)[number]['value'];

export function ScrollAreaKit({ id = 'scroll-area-kit' }: KitProps = {}) {
  const motionEnabled = useJuiceMotionEnabled();
  const viewport = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const scrollToPos = (position: ScrollPosition | 'mid') => {
    const stop = scrollStops.find(({ value }) => value === (position === 'mid' ? 'middle' : position));
    const element = viewport.current;
    if (!stop || !element) return false;
    element.scrollTo({ top: (element.scrollHeight - element.clientHeight) * stop.fraction,
      behavior: motionEnabled ? 'smooth' : 'instant' });
  };
  useJuiceAgentNode(id, 'ScrollAreaKit', { progress }, { scrollToPos });

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading">
        <strong>Event log</strong>
        <span style={{ ...muted, fontVariantNumeric: 'tabular-nums' }} role="meter" aria-label="Scroll position"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${progress}%`}>
          <span aria-hidden="true">{motionEnabled ? <RollingNumber value={progress} motion="step" suffix="%" /> : `${progress}%`}</span>
        </span>
      </div>
      <ScrollArea label="Workspace events" viewportRef={viewport} onScrollProgress={(value) => setProgress(Math.round(value * 100))}>
        <ol className="j-tool-events">
          {eventLog.map(([time, message]) => (
            <li key={time}>
              <time style={{ ...muted, fontFamily: 'var(--juice-font-mono)', fontSize: '0.75rem', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{time}</time>
              <span>{message}</span>
            </li>
          ))}
        </ol>
      </ScrollArea>
      <div role="group" aria-label="Jump to log position" style={{ ...row, gap: 3 }}>
        {scrollStops.map((stop) => (
          <Button key={stop.value} variant={progress === Math.round(stop.fraction * 100) ? 'secondary' : 'ghost'}
            aria-pressed={progress === Math.round(stop.fraction * 100)}
            style={{ flex: 1, paddingInline: 6 }} onClick={() => scrollToPos(stop.value)}>{stop.label}</Button>
        ))}
      </div>
    </div>
  );
}

const ratios = [
  { value: '16:9', label: '16:9', name: 'Widescreen', ratio: 16 / 9 },
  { value: '4:3', label: '4:3', name: 'Classic', ratio: 4 / 3 },
  { value: '1:1', label: '1:1', name: 'Square', ratio: 1 },
  { value: '21:9', label: '21:9', name: 'Cinema', ratio: 21 / 9 },
  { value: '9:16', label: '9:16', name: 'Portrait', ratio: 9 / 16 },
] as const;
type Ratio = (typeof ratios)[number]['value'];

export function AspectRatioKit({ id = 'aspect-ratio-kit' }: KitProps = {}) {
  const [ratio, updateRatio] = useState<Ratio>('16:9');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const preview = useRef<HTMLDivElement>(null);
  const current = ratios.find((option) => option.value === ratio) ?? ratios[0];
  const setRatio = (next: Ratio) => { if (ratios.some((option) => option.value === next)) updateRatio(next); };

  useIsomorphicLayoutEffect(() => {
    const element = preview.current;
    if (!element) return;
    const measure = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const next = { width: Math.round(width), height: Math.round(height) };
      setSize((previous) => previous.width === next.width && previous.height === next.height ? previous : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useJuiceAgentNode(id, 'AspectRatioKit', { ratio, ...size }, { setRatio });
  const jm = useJuiceMotion();
  const stageH = 224;
  const frameWidth = `min(100%, ${Math.round(stageH * current.ratio)}px)`;

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading">
        <strong style={row}><Maximize2 size={13} aria-hidden="true" /> Crop frame</strong>
        <span style={{ ...muted, fontFamily: 'var(--juice-font-mono)' }}>{size.width > 0 ? `${size.width} × ${size.height} px` : '—'}</span>
      </div>
      <SegmentedControl role="group" aria-label="Crop aspect ratio" options={ratios} value={ratio} onChange={setRatio} />
      <div style={{ height: stageH, width: '100%', display: 'grid', placeItems: 'center' }}>
        <jm.adapter.div layout={jm.active} transition={jm.spring('fluid')} style={{ width: frameWidth, maxHeight: stageH }}>
          <AspectRatio ratio={current.ratio} style={{ width: '100%' }}>
            <div ref={preview} className="j-crop-art">
              <svg aria-hidden="true" viewBox="0 0 400 224" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                <circle cx="192" cy="93" r="64" fill="var(--juice-signal)" />
                <path d="M0 75Q49 52 144 120T400 96V224H0Z" fill="currentColor" opacity=".23" />
                <path d="M0 187Q72 201 225 118T400 72V224H0Z" fill="currentColor" opacity=".52" />
                <path d="M0 142Q93 99 216 174T400 159V224H0Z" fill="currentColor" />
              </svg>
              {[1, 2].map((line) => (
                <div key={line} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                  <i style={{ position: 'absolute', top: 0, bottom: 0, left: `${line * 100 / 3}%`, width: 1, background: 'rgb(255 255 255 / .44)' }} />
                  <i style={{ position: 'absolute', left: 0, right: 0, top: `${line * 100 / 3}%`, height: 1, background: 'rgb(255 255 255 / .44)' }} />
                </div>
              ))}
              <span style={{ ...muted, position: 'absolute', right: 8, bottom: 8, padding: '3px 6px',
                borderRadius: 5, background: 'var(--fill-slab)' }}>{current.name}</span>
            </div>
          </AspectRatio>
        </jm.adapter.div>
      </div>
    </div>
  );
}

export function AlertDialogKit({ id = 'alert-dialog-kit' }: KitProps = {}) {
  const [open, setOpen] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [sample, setSample] = useState(1);
  const openAlert = () => {
    if (revoked) {
      setSample((number) => number + 1);
      setRevoked(false);
    }
    setOpen(true);
  };
  const cancelAlert = () => setOpen(false);
  const confirmRevoke = () => {
    if (!open) return;
    setRevoked(true);
    setOpen(false);
  };
  useJuiceAgentNode(id, 'AlertDialogKit', { open, revoked, sample }, { openAlert, cancelAlert, confirmRevoke });

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading">
        <strong>Production API token</strong>
        <span role="status" style={{ flex: 'none' }}><Badge tone={revoked ? 'danger' : 'ok'}>{revoked ? 'Revoked' : 'Active'}</Badge></span>
      </div>
      <div className="j-token-line" data-revoked={revoked}>
        <code><KeyRound size={16} aria-hidden="true" />sample_{String(sample).padStart(3, '0')}</code>
        <AlertDialog open={open} onOpenChange={(next) => next ? openAlert() : cancelAlert()}
          trigger={revoked ? 'Try a new sample' : 'Revoke token'}
          title={<><ShieldAlert size={17} aria-hidden="true" style={{ color: 'var(--juice-danger)' }} /> Revoke Production API Token?</>}
          description={<>Requests using <strong>sample_{String(sample).padStart(3, '0')}</strong> will fail immediately. This token cannot be restored.</>}
          actionLabel="Revoke Token" action={confirmRevoke} />
      </div>
    </div>
  );
}

const rangeScale = createRangeScale(0, 100, 5, 2);
const thresholdRules = [
  'Warn above the upper limit',
  'Flag readings below the lower limit',
  'Include both limits in exports',
];

export function CollapsibleRangeKit({ id = 'collapsible-range-kit' }: KitProps = {}) {
  const labelId = useId();
  const lowerId = useId();
  const upperId = useId();
  const [range, updateRange] = useState<RangeValue>([20, 75]);
  const [open, setOpen] = useState(false);
  const [rules, setRules] = useState([true, false, true]);
  const setRange = (next: RangeValue) => {
    if (!Array.isArray(next) || next.length !== 2 || !next.every(Number.isFinite)) return false;
    const [lower, upper] = normalizeRange(next, rangeScale);
    updateRange([rangeScale.toValue(lower), rangeScale.toValue(upper)]);
  };
  useJuiceAgentNode(id, 'CollapsibleRangeKit', { range, open, rules }, { setRange, toggleCollapsible: () => setOpen((current) => !current) });

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-band-scale">
        <div className="j-kit-heading">
          <Label id={labelId} htmlFor={lowerId}>Latency band</Label>
          <output htmlFor={`${lowerId} ${upperId}`}>
            <RollingNumber motion="step" value={range[0]} />–<RollingNumber motion="step" value={range[1]} /> <small>ms</small>
          </output>
        </div>
        <Label id={`${lowerId}-label`} htmlFor={lowerId} style={visuallyHidden}>Minimum latency</Label>
        <Label id={`${upperId}-label`} htmlFor={upperId} style={visuallyHidden}>Maximum latency</Label>
        <RangeSlider value={range} onValueChange={setRange} step={5} minStepsBetweenThumbs={2}
          thumbIds={[lowerId, upperId]} thumbLabelIds={[`${lowerId}-label`, `${upperId}-label`]} formatValue={(value) => `${value} milliseconds`} />
        <div aria-hidden="true" style={{ ...between, ...muted, marginInline: 9, fontSize: '0.75rem',
          fontFamily: 'var(--juice-font-mono)', fontVariantNumeric: 'tabular-nums' }}>
          <span>0</span><span>50</span><span>100 ms</span>
        </div>
      </div>
      <Collapsible open={open} onOpenChange={setOpen} trigger="3 Advanced Threshold Rules">
        <div style={{ display: 'grid', gap: 7, paddingTop: 3 }}>
          {thresholdRules.map((rule, index) => {
            const ruleId = `${labelId}-rule-${index}`;
            return (
              <div key={rule} style={row}>
                <Checkbox id={ruleId} checked={rules[index]} onChange={(checked) => setRules((previous) =>
                  previous.map((value, i) => i === index ? checked : value))} />
                <Label htmlFor={ruleId} className="j-rule-label">{rule}</Label>
              </div>
            );
          })}
        </div>
      </Collapsible>
    </div>
  );
}
