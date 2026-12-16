"use client";
import {
  Fragment,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  Layers,
  Maximize2,
  MoreHorizontal,
  Palette,
  PanelRight,
  Share2,
  X,
} from 'lucide-react';
import {
  composeRefs,
  renderSlottedElement,
  useControllableState,
  useIsomorphicLayoutEffect,
  useJuice,
  useJuiceAgentNode,
  useJuiceMotion,
  useRovingFocus,
  type SlottableProps,
} from './behaviors.tsx';
import { inertValue } from './react-compat.ts';
import { juiceTiming } from './motion-tokens.ts';
import { Button } from './button.tsx';
import { pressEvents } from './press.ts';
import { Badge, Kbd, SegmentedControl, Switch } from './components.tsx';
import { Slider } from './slider.tsx';

export type FloatingPlacement =
  | 'bottom-start' | 'bottom-end' | 'bottom' | 'bottom-center'
  | 'top-start' | 'top-end' | 'top' | 'top-center'
  | 'right-start' | 'right-end' | 'right' | 'right-center'
  | 'left-start' | 'left-end' | 'left' | 'left-center';

export type AnchorRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width?: number;
  height?: number;
};

const placements: readonly FloatingPlacement[] = [
  'bottom-start', 'bottom-end', 'bottom', 'bottom-center',
  'top-start', 'top-end', 'top', 'top-center',
  'right-start', 'left-start',
];
const viewportInset = 8;
const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

export function placeFloating(
  anchor: AnchorRect,
  floating: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: FloatingPlacement = 'bottom-start',
  gap = 8,
  margin = viewportInset,
): { x: number; y: number; side: 'top' | 'bottom' | 'left' | 'right' } {
  const [preferred, alignment] = placement.split('-') as [keyof typeof opposite, ('start' | 'end' | 'center')?];
  const inset = Number.isFinite(margin) ? Math.max(0, margin) : viewportInset;
  const anchorWidth = anchor.width ?? (anchor.right - anchor.left);
  const anchorHeight = anchor.height ?? (anchor.bottom - anchor.top);
  const available = {
    top: anchor.top - inset - gap,
    bottom: viewport.height - anchor.bottom - inset - gap,
    left: anchor.left - inset - gap,
    right: viewport.width - anchor.right - inset - gap,
  };
  const vertical = preferred === 'top' || preferred === 'bottom';
  const needed = vertical ? floating.height : floating.width;
  const fallback = opposite[preferred];
  const side = available[preferred] < needed && available[fallback] > available[preferred] ? fallback : preferred;
  const clamp = (position: number, size: number, extent: number) =>
    Math.min(Math.max(inset, position), Math.max(inset, extent - size - inset));

  let x = anchor.left;
  let y = anchor.top;
  if (vertical) {
    if (alignment === 'end') x = anchor.right - floating.width;
    if (alignment === undefined || alignment === 'center') x += (anchorWidth - floating.width) / 2;
    y = side === 'top' ? anchor.top - gap - floating.height : anchor.bottom + gap;
  } else {
    if (alignment === 'end') y = anchor.bottom - floating.height;
    if (alignment === undefined || alignment === 'center') y += (anchorHeight - floating.height) / 2;
    x = side === 'left' ? anchor.left - gap - floating.width : anchor.right + gap;
  }

  return {
    x: Math.round(clamp(x, floating.width, viewport.width)),
    y: Math.round(clamp(y, floating.height, viewport.height)),
    side,
  };
}

// The layout effect sets these variables before paint, including when collision
// detection flips the preferred side. Motion owns the transform throughout.
export const floatingEntrance = {
  opacity: 0, scale: 0.985,
  x: 'var(--j-enter-x, 0px)', y: 'var(--j-enter-y, 0px)',
};
export const floatingRest = { opacity: 1, scale: 1, x: '0px', y: '0px' };

function setFloatingSide(surface: HTMLElement, side: keyof typeof opposite) {
  surface.dataset.side = side;
  const lift = 'var(--juice-lift, 4px)';
  const inset = 'calc(-1 * var(--juice-lift, 4px))';
  surface.style.setProperty('--j-enter-x', side === 'left' ? lift : side === 'right' ? inset : '0px');
  surface.style.setProperty('--j-enter-y', side === 'top' ? lift : side === 'bottom' ? inset : '0px');
}

export function useFloatingPosition(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  surfaceRef: RefObject<HTMLDivElement | null>,
  placement: FloatingPlacement,
  gap: number,
  matchWidth = false,
  fallbackAnchor?: RefObject<HTMLElement | null>,
) {
  useIsomorphicLayoutEffect(() => {
    const anchor = anchorRef.current ?? fallbackAnchor?.current;
    const surface = surfaceRef.current;
    const win = surface?.ownerDocument.defaultView;
    if (!open || !anchor || !surface || !win) return;
    const viewport = surface.ownerDocument.documentElement;
    const position = () => {
      const rect = anchor.getBoundingClientRect();
      surface.style.position = 'fixed';
      if (matchWidth) surface.style.minWidth = `${Math.max(rect.width, 140)}px`;
      const { x, y, side } = placeFloating(rect,
        { width: surface.offsetWidth, height: surface.offsetHeight },
        { width: viewport.clientWidth, height: viewport.clientHeight }, placement, gap);
      surface.style.left = `${x}px`;
      surface.style.top = `${y}px`;
      setFloatingSide(surface, side);
    };
    position();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(position) : undefined;
    observer?.observe(anchor);
    observer?.observe(surface);
    win.addEventListener('scroll', position, true);
    win.addEventListener('resize', position);
    return () => {
      observer?.disconnect();
      win.removeEventListener('scroll', position, true);
      win.removeEventListener('resize', position);
    };
  }, [open, anchorRef, surfaceRef, placement, gap, matchWidth, fallbackAnchor]);
}

const portalTokens = [
  '--fill-slab', '--fill-on', '--juice-font-ui', '--juice-font-mono', '--juice-signal', '--juice-ok',
  '--juice-control-active', '--juice-on-control-active', '--juice-signal-ink', '--juice-signal-tint', '--juice-ring',
  '--juice-warn', '--juice-danger', '--juice-soft', '--juice-mute', '--juice-faint', '--juice-w4',
  '--juice-w6', '--juice-w12', '--juice-w20', '--juice-edge', '--juice-r-inner', '--juice-r-inner-card',
  '--juice-corner-shape', '--juice-corner-scale', '--juice-r-outer',
  '--juice-r-control', '--juice-r-sm', '--juice-out', '--juice-in-out', '--juice-pop',
  '--juice-well-inset', '--juice-keycap-shadow', '--juice-target-min', '--juice-compact-height',
  '--juice-control-height', '--juice-field-size', '--juice-row-height', '--juice-lift', '--juice-raised',
];

function focusPopover(surface: HTMLElement) {
  const initial = surface.querySelector<HTMLElement>(':is([data-initial-focus="true"], [data-autofocus="true"], [autofocus]):not(:disabled, [aria-disabled="true"])');
  const fallback = surface.querySelector<HTMLElement>('button:not(:disabled), [href], input:not(:disabled, [type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])');
  (initial ?? fallback ?? surface).focus({ preventScroll: true });
}

function eventHitsNode(event: globalThis.PointerEvent, path: EventTarget[], element: HTMLElement | null | undefined): boolean {
  if (!element) return false;
  if (path.includes(element)) return true;
  return event.target instanceof Node && element.contains(event.target);
}

function isFocusVisible(element: HTMLElement): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

function syncPortalTokens(sourceEl: HTMLElement, targetEl: HTMLElement, win: Window) {
  const sync = () => {
    const computed = win.getComputedStyle(sourceEl);
    const tokens = new Set([...portalTokens, ...computed, ...targetEl.style]);
    for (const token of tokens) {
      if (!token.startsWith('--juice-') && !token.startsWith('--fill-')) continue;
      targetEl.style.setProperty(token, computed.getPropertyValue(token));
    }
    targetEl.style.direction = computed.direction;
    const device = sourceEl.closest('[data-juice-device]')?.getAttribute('data-juice-device');
    if (device) targetEl.dataset.juiceDevice = device;
    else delete targetEl.dataset.juiceDevice;
  };
  sync();
  const observer = new MutationObserver(sync);
  for (let el: HTMLElement | null = sourceEl; el; el = el.parentElement) {
    observer.observe(el, { attributes: true, attributeFilter: ['data-juice-device'] });
  }
  win.addEventListener('resize', sync);
  return () => {
    observer.disconnect();
    win.removeEventListener('resize', sync);
  };
}

// Don't let a departing popover intercept another click or claim Escape.
const PopoverVisibility = createContext(true);

function FloatingPresence({ open, children }: { open: boolean; children: ReactNode }) {
  const jm = useJuiceMotion();
  return (
    <PopoverVisibility.Provider value={open}>
      <jm.adapter.AnimatePresence>
        {(open || !jm.active) && <Fragment key="surface">{open && children}</Fragment>}
      </jm.adapter.AnimatePresence>
    </PopoverVisibility.Provider>
  );
}

function AnchoredLayer({
  anchor,
  placement,
  gap = 8,
  width,
  surfaceRef,
  tooltip = false,
  interactive = false,
  id,
  surfaceProps,
  children,
}: {
  anchor: HTMLElement;
  placement: FloatingPlacement;
  gap?: number;
  width?: number | 'auto';
  surfaceRef?: RefObject<HTMLDivElement | null>;
  tooltip?: boolean;
  interactive?: boolean;
  id?: string;
  surfaceProps?: HTMLAttributes<HTMLDivElement>;
  children: ReactNode;
}) {
  const { theme, fill } = useJuice();
  const jm = useJuiceMotion();
  const present = useContext(PopoverVisibility);
  const localRef = useRef<HTMLDivElement>(null);
  const previousPlacement = useRef(placement);
  const travel = useRef<Animation | undefined>(undefined);
  const ref = surfaceRef ?? localRef;
  const doc = anchor.ownerDocument;
  const [fullscreenHost, setFullscreenHost] = useState(() => doc.fullscreenElement);
  const host = fullscreenHost?.ownerDocument === doc ? fullscreenHost : doc.body;

  useIsomorphicLayoutEffect(() => {
    const syncHost = () => setFullscreenHost(doc.fullscreenElement);
    syncHost();
    doc.addEventListener('fullscreenchange', syncHost);
    return () => doc.removeEventListener('fullscreenchange', syncHost);
  }, [doc]);

  useIsomorphicLayoutEffect(() => {
    const surface = ref.current;
    const win = doc.defaultView;
    if (!surface || !win || !present) return;
    const stopSync = syncPortalTokens(anchor, surface, win);
    const update = () => {
      const viewport = { width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight };
      const bounds = anchor.getBoundingClientRect();
      const { x, y, side } = placeFloating(
        bounds,
        { width: surface.offsetWidth, height: surface.offsetHeight },
        viewport,
        placement,
        gap,
      );
      surface.style.left = `${x}px`;
      surface.style.top = `${y}px`;
      setFloatingSide(surface, side);
      const anchorWidth = bounds.width || (bounds.right - bounds.left);
      const anchorHeight = bounds.height || (bounds.bottom - bounds.top);
      const originX = Math.max(0, Math.min(surface.offsetWidth, bounds.left + anchorWidth / 2 - x));
      const originY = Math.max(0, Math.min(surface.offsetHeight, bounds.top + anchorHeight / 2 - y));
      surface.style.transformOrigin = side === 'top' || side === 'bottom'
        ? `${originX}px ${side === 'top' ? '100%' : '0%'}`
        : `${side === 'left' ? '100%' : '0%'} ${originY}px`;
    };

    // Animate only a change of requested placement. Scroll, resize and
    // collision corrections still follow the anchor synchronously.
    const before = interactive && jm.active && previousPlacement.current !== placement && surface.style.left
      ? surface.getBoundingClientRect() : null;
    previousPlacement.current = placement;
    travel.current?.cancel();
    update();
    if (before && surface.animate) {
      const after = surface.getBoundingClientRect();
      travel.current = surface.animate([
        { translate: `${before.left - after.left}px ${before.top - after.top}px` },
        { translate: '0px 0px' },
      ], juiceTiming.shift);
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(anchor);
    observer?.observe(surface);
    win.addEventListener('resize', update);
    win.addEventListener('scroll', update, { capture: true, passive: true });
    return () => {
      stopSync();
      observer?.disconnect();
      win.removeEventListener('resize', update);
      win.removeEventListener('scroll', update, true);
    };
  }, [anchor, doc, fill, gap, host, interactive, jm.active, placement, present, ref, theme]);

  const inset = viewportInset * 2;
  const {
    className: extraClassName,
    style: extraStyle,
    role: extraRole,
    id: extraId,
    ...restSurfaceProps
  } = surfaceProps ?? {};

  const LayerEl = jm.adapter ? jm.adapter.div : 'div';
  return createPortal(
    <LayerEl
      {...pressEvents}
      {...restSurfaceProps}
      ref={ref}
      id={id ?? extraId}
      role={extraRole ?? (tooltip ? 'tooltip' : undefined)}
      className={clsx(tooltip ? 'j-tooltip-pill' : 'j-floating-pop', extraClassName)}
      data-juice-floating="true"
      data-floating-popover={interactive && present ? '' : undefined}
      data-animate={jm.active ? undefined : 'off'}
      inert={present ? restSurfaceProps.inert : inertValue}
      aria-hidden={present ? restSurfaceProps['aria-hidden'] : true}
      {...(jm.adapter
        ? {
            initial: jm.active ? floatingEntrance : false,
            animate: floatingRest,
            exit: { ...floatingEntrance, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] } },
            transition: jm.spring('sheet', { bounded: true }),
          }
        : {})}
      style={{
        position: 'fixed',
        boxSizing: 'border-box',
        whiteSpace: tooltip ? 'normal' : undefined,
        overflowWrap: 'anywhere',
        zIndex: tooltip ? 1001 : 1000,
        width: width === 'auto' ? undefined : width,
        maxWidth: `calc(100vw - ${inset}px)`,
        maxHeight: `calc(100dvh - ${inset}px)`,
        overflow: tooltip ? undefined : 'auto',
        ...(jm.adapter ? { animation: 'none' } : {}),
        ...extraStyle,
        pointerEvents: interactive && present ? extraStyle?.pointerEvents : 'none',
      }}
    >
      {children}
    </LayerEl>,
    host,
  );
}

type DataAttributes = {
  [key: `data-${string}`]: string | number | boolean | undefined;
};

export type FloatingPopoverProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & DataAttributes & {
  open: boolean;
  anchor: HTMLElement | null;
  onClose: () => void;
  placement?: FloatingPlacement;
  width?: number | 'auto';
  restoreFocus?: boolean | 'focused-within';
  autoFocus?: boolean;
  ignoreRefs?: ReadonlyArray<RefObject<HTMLElement | null>>;
  children: ReactNode;
};

export function FloatingPopover({
  open,
  anchor,
  onClose,
  placement = 'bottom-start',
  width = 240,
  restoreFocus = 'focused-within',
  autoFocus = false,
  ignoreRefs,
  children,
  onFocusCapture,
  onBlurCapture,
  tabIndex,
  ...surfaceProps
}: FloatingPopoverProps) {
  const surface = useRef<HTMLDivElement>(null);
  const hadFocusWithin = useRef(false);
  const anchorRef = useRef(anchor);
  anchorRef.current = anchor;
  const restoreFocusRef = useRef(restoreFocus);
  restoreFocusRef.current = restoreFocus;
  const autoFocusRef = useRef(autoFocus);
  autoFocusRef.current = autoFocus;
  const ignoreRefsRef = useRef(ignoreRefs);
  ignoreRefsRef.current = ignoreRefs;
  const activeOpen = Boolean(open && anchor);

  useIsomorphicLayoutEffect(() => {
    const currentAnchor = anchorRef.current;
    const el = surface.current;
    if (!activeOpen || !currentAnchor || !el) return;
    const doc = el.ownerDocument;
    if (autoFocusRef.current && !el.contains(doc.activeElement)) {
      focusPopover(el);
    }
    hadFocusWithin.current = el.contains(doc.activeElement);

    return () => {
      if (el.contains(doc.activeElement)) {
        hadFocusWithin.current = true;
      }
      const mode = restoreFocusRef.current;
      const shouldRestore = mode === true || (mode === 'focused-within' && hadFocusWithin.current);
      hadFocusWithin.current = false;
      if (shouldRestore && currentAnchor.isConnected) {
        currentAnchor.focus({ preventScroll: true });
      }
    };
  }, [activeOpen]);

  useEffect(() => {
    if (!open || !anchor) return;
    const doc = anchor.ownerDocument;
    const isTopmost = () => [...doc.querySelectorAll('[data-floating-popover]')].at(-1) === surface.current;
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const path = event.composedPath();
      const isIgnored = ignoreRefsRef.current?.some((ref) => eventHitsNode(event, path, ref.current)) ?? false;
      if (
        isTopmost() &&
        !eventHitsNode(event, path, anchor) &&
        !isIgnored &&
        surface.current &&
        !eventHitsNode(event, path, surface.current)
      ) {
        onClose();
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !isTopmost()) return;
      event.preventDefault();
      onClose();
    };
    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.addEventListener('keydown', onKeyDown);
    return () => {
      doc.removeEventListener('pointerdown', onPointerDown, true);
      doc.removeEventListener('keydown', onKeyDown);
    };
  }, [anchor, onClose, open]);

  const panel = anchor && (
    <AnchoredLayer
      anchor={anchor}
      placement={placement}
      width={width}
      surfaceRef={surface}
      interactive
      surfaceProps={{
        ...surfaceProps,
        tabIndex: tabIndex ?? (autoFocus ? -1 : undefined),
        onFocusCapture: (event) => {
          hadFocusWithin.current = true;
          onFocusCapture?.(event);
        },
        onBlurCapture: (event) => {
          if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
            hadFocusWithin.current = false;
          }
          onBlurCapture?.(event);
        },
      }}
    >
      {children}
    </AnchoredLayer>
  );
  return <FloatingPresence open={activeOpen}>{panel}</FloatingPresence>;
}

export type CenterPopoverProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & DataAttributes & {
  open: boolean;
  onClose: () => void;
  anchor?: HTMLElement | null;
  width?: number | string;
  restoreFocus?: boolean | 'focused-within';
  autoFocus?: boolean;
  backdrop?: boolean;
  ignoreRefs?: ReadonlyArray<RefObject<HTMLElement | null>>;
  children: ReactNode;
};

export function CenterPopover({ open, ...props }: CenterPopoverProps) {
  return <FloatingPresence open={open}><CenterPanel {...props} /></FloatingPresence>;
}

function CenterPanel({
  onClose,
  anchor = null,
  width = 360,
  restoreFocus = 'focused-within',
  autoFocus = true,
  backdrop = false,
  ignoreRefs,
  role = 'dialog',
  className,
  style,
  tabIndex,
  onFocusCapture,
  onBlurCapture,
  children,
  ...surfaceProps
}: Omit<CenterPopoverProps, 'open'>) {
  const { theme, fill } = useJuice();
  const jm = useJuiceMotion();
  const open = useContext(PopoverVisibility);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const hadFocusWithin = useRef(false);
  const anchorRef = useRef(anchor);
  anchorRef.current = anchor;
  const restoreFocusRef = useRef(restoreFocus);
  restoreFocusRef.current = restoreFocus;
  const autoFocusRef = useRef(autoFocus);
  autoFocusRef.current = autoFocus;
  const ignoreRefsRef = useRef(ignoreRefs);
  ignoreRefsRef.current = ignoreRefs;

  const doc = anchor?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
  const [fullscreenHost, setFullscreenHost] = useState<Element | null>(() => doc?.fullscreenElement ?? null);
  const host = doc ? (fullscreenHost?.ownerDocument === doc ? fullscreenHost : doc.body) : null;

  useIsomorphicLayoutEffect(() => {
    if (!doc) return;
    const syncHost = () => setFullscreenHost(doc.fullscreenElement);
    syncHost();
    doc.addEventListener('fullscreenchange', syncHost);
    return () => doc.removeEventListener('fullscreenchange', syncHost);
  }, [doc]);

  useIsomorphicLayoutEffect(() => {
    if (!open || !doc) return;
    const wrapper = wrapperRef.current;
    const win = doc.defaultView;
    if (!wrapper || !win) return;
    const tokenSource =
      anchorRef.current ??
      doc.querySelector<HTMLElement>('.juice-root') ??
      doc.documentElement;
    return syncPortalTokens(tokenSource, wrapper, win);
  }, [anchor, doc, fill, host, open, theme]);

  useIsomorphicLayoutEffect(() => {
    const el = surface.current;
    if (!open || !doc || !el) return;
    const previousFocus =
      anchorRef.current ??
      (doc.activeElement instanceof HTMLElement ? doc.activeElement : null);
    if (autoFocusRef.current && !el.contains(doc.activeElement)) {
      focusPopover(el);
    }
    hadFocusWithin.current = el.contains(doc.activeElement);

    return () => {
      if (el.contains(doc.activeElement)) {
        hadFocusWithin.current = true;
      }
      const mode = restoreFocusRef.current;
      const shouldRestore = mode === true || (mode === 'focused-within' && hadFocusWithin.current);
      hadFocusWithin.current = false;
      if (shouldRestore && previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [doc, open]);

  useEffect(() => {
    if (!open || !doc) return;
    const isTopmost = () => [...doc.querySelectorAll('[data-floating-popover]')].at(-1) === surface.current;
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const path = event.composedPath();
      const isIgnored = ignoreRefsRef.current?.some((ref) => eventHitsNode(event, path, ref.current)) ?? false;
      if (
        isTopmost() &&
        !eventHitsNode(event, path, anchorRef.current) &&
        !isIgnored &&
        surface.current &&
        !eventHitsNode(event, path, surface.current)
      ) {
        onClose();
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !isTopmost()) return;
      event.preventDefault();
      onClose();
    };
    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.addEventListener('keydown', onKeyDown);
    return () => {
      doc.removeEventListener('pointerdown', onPointerDown, true);
      doc.removeEventListener('keydown', onKeyDown);
    };
  }, [doc, onClose, open]);

  if (!host) return null;

  return createPortal(
    <jm.adapter.div ref={wrapperRef} className="j-center-pop-backdrop" data-backdrop={backdrop ? 'true' : undefined}
      data-animate={jm.active ? undefined : 'off'} aria-hidden={!open || undefined} inert={open ? undefined : inertValue}
      initial={jm.active ? { opacity: 0 } : false} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] }}>
      <jm.adapter.div
        {...surfaceProps}
        ref={surface}
        role={role}
        tabIndex={tabIndex ?? (autoFocus ? -1 : undefined)}
        className={clsx('j-floating-pop', 'j-center-pop', className)}
        data-floating-popover={open ? '' : undefined}
        initial={jm.active ? { scale: 0.985, y: 'var(--juice-lift, 4px)' } : false}
        animate={{ scale: 1, y: '0px' }}
        transition={jm.spring('sheet', { bounded: true })}
        style={{
          width: width === 'auto' ? undefined : width,
          ...style,
          animation: 'none',
        }}
        onFocusCapture={(event: FocusEvent<HTMLDivElement>) => {
          hadFocusWithin.current = true;
          onFocusCapture?.(event);
        }}
        onBlurCapture={(event: FocusEvent<HTMLDivElement>) => {
          if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
            hadFocusWithin.current = false;
          }
          onBlurCapture?.(event);
        }}
      >
        {children}
      </jm.adapter.div>
    </jm.adapter.div>,
    host,
  );
}

export type TooltipOptions = {
  placement?: FloatingPlacement;
  delay?: number;
};

// A hovered hint can belong to a different control from the focused one.
// Consume Escape before its containing dialog can dismiss the whole task.
function useTooltipEscape(anchor: HTMLElement | null, open: boolean, dismiss: () => void) {
  useEffect(() => {
    if (!open || !anchor) return;
    const doc = anchor.ownerDocument;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      if (event.composedPath().includes(anchor)) return; // handled by the trigger
      event.preventDefault();
      dismiss();
    };
    doc.addEventListener('keydown', onKeyDown, true);
    return () => doc.removeEventListener('keydown', onKeyDown, true);
  }, [anchor, open, dismiss]);
}

export function useTooltip(
  label: ReactNode,
  kbdOrOptions?: string | (TooltipOptions & { kbd?: string }),
  maybeOptions?: TooltipOptions,
) {
  const id = useId();
  const kbd = typeof kbdOrOptions === 'string' ? kbdOrOptions : kbdOrOptions?.kbd;
  const resolvedOptions = typeof kbdOrOptions === 'object' && kbdOrOptions !== null ? kbdOrOptions : maybeOptions;
  const placement = resolvedOptions?.placement ?? 'top';
  const delayMs = resolvedOptions?.delay !== undefined && Number.isFinite(resolvedOptions.delay)
    ? Math.max(0, resolvedOptions.delay)
    : 0;

  const timerRef = useRef<number | undefined>(undefined);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = label != null && anchor !== null && (hovered || focused) && !dismissed;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== undefined) {
      window.clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useTooltipEscape(anchor, visible, () => setDismissed(true));

  const triggerProps = {
    'aria-describedby': visible ? id : undefined,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'touch') return;
      const target = event.currentTarget;
      setAnchor(target);
      setDismissed(false);
      clearTimer();
      if (delayMs > 0) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = undefined;
          setHovered(true);
        }, delayMs);
      } else {
        setHovered(true);
      }
    },
    onPointerLeave: () => {
      clearTimer();
      setHovered(false);
    },
    onPointerDown: () => {
      clearTimer();
      setHovered(false);
      setFocused(false);
      setDismissed(true);
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (!isFocusVisible(event.currentTarget)) return;
      setAnchor(event.currentTarget);
      setFocused(true);
      setDismissed(false);
    },
    onBlur: () => {
      clearTimer();
      setFocused(false);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== 'Escape' || !visible || event.defaultPrevented || event.nativeEvent.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      setDismissed(true);
    },
  };

  return [
    triggerProps,
    anchor ? (
      <FloatingPresence open={visible}>
        <AnchoredLayer anchor={anchor} placement={placement} id={id} tooltip>
          {label}
          {kbd && <Kbd className="j-tooltip-kbd">{kbd}</Kbd>}
        </AnchoredLayer>
      </FloatingPresence>
    ) : null,
  ] as const;
}

type TooltipProviderContextValue = {
  delayDuration: number;
  skipDelayDuration: number;
  isInstant: () => boolean;
  markClosed: () => void;
  notifyOpen: (id: string) => void;
  subscribe: (id: string, close: () => void) => () => void;
};

const TooltipProviderContext = createContext<TooltipProviderContextValue | null>(null);

export function TooltipProvider({
  delayDuration = 400,
  skipDelayDuration = 300,
  children,
}: {
  delayDuration?: number;
  skipDelayDuration?: number;
  children: ReactNode;
}) {
  const lastClosedAtRef = useRef<number>(0);
  const closersRef = useRef<Map<string, () => void>>(new Map());

  const value = useMemo<TooltipProviderContextValue>(
    () => ({
      delayDuration,
      skipDelayDuration,
      isInstant: () =>
        skipDelayDuration > 0 && lastClosedAtRef.current > 0 && Date.now() - lastClosedAtRef.current <= skipDelayDuration,
      markClosed: () => {
        lastClosedAtRef.current = Date.now();
      },
      notifyOpen: (activeId: string) => {
        for (const [id, close] of closersRef.current) {
          if (id !== activeId) close();
        }
      },
      subscribe: (id: string, close: () => void) => {
        closersRef.current.set(id, close);
        return () => {
          closersRef.current.delete(id);
        };
      },
    }),
    [delayDuration, skipDelayDuration],
  );

  return <TooltipProviderContext.Provider value={value}>{children}</TooltipProviderContext.Provider>;
}

type TooltipInstanceContextValue = {
  id: string;
  disabled: boolean;
  open: boolean;
  anchor: HTMLElement | null;
  setAnchor: (node: HTMLElement | null) => void;
  openWithDelay: (instant?: boolean) => void;
  closeNow: () => void;
};

const TooltipInstanceContext = createContext<TooltipInstanceContextValue | null>(null);

export type TooltipRootProps = {
  /** Suppress the hint while keeping the trigger mounted and interactive. */
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  children: ReactNode;
};

export function TooltipRoot({
  disabled = false,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  delayDuration,
  children,
}: TooltipRootProps) {
  const id = useId();
  const provider = useContext(TooltipProviderContext);
  const [requestedOpen, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: !disabled && defaultOpen,
    onChange: onOpenChange,
  });
  const open = !disabled && requestedOpen;
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const resolvedDelay = delayDuration ?? provider?.delayDuration ?? 400;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== undefined) {
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  const closeNow = useCallback(() => {
    clearTimer();
    if (!open) return;
    setOpen(false);
    provider?.markClosed();
  }, [clearTimer, open, provider, setOpen]);

  const openWithDelay = useCallback(
    (instant = false) => {
      clearTimer();
      if (disabled || open) return;
      const shouldBeInstant = instant || resolvedDelay <= 0 || Boolean(provider?.isInstant());
      if (shouldBeInstant) {
        provider?.notifyOpen(id);
        setOpen(true);
      } else {
        timerRef.current = setTimeout(() => {
          timerRef.current = undefined;
          provider?.notifyOpen(id);
          setOpen(true);
        }, resolvedDelay);
      }
    },
    [clearTimer, disabled, id, open, provider, resolvedDelay, setOpen],
  );

  useIsomorphicLayoutEffect(() => {
    if (!disabled) return;
    clearTimer();
    if (controlledOpen === undefined && requestedOpen) setOpen(false);
  }, [disabled, clearTimer, controlledOpen, requestedOpen, setOpen]);

  useEffect(() => {
    if (disabled || !provider) return;
    return provider.subscribe(id, closeNow);
  }, [closeNow, disabled, id, provider]);

  useEffect(() => clearTimer, [clearTimer]);

  useTooltipEscape(anchor, open, closeNow);

  const ctx = useMemo<TooltipInstanceContextValue>(
    () => ({ id, disabled, open, anchor, setAnchor, openWithDelay, closeNow }),
    [id, disabled, open, anchor, openWithDelay, closeNow],
  );

  return <TooltipInstanceContext.Provider value={ctx}>{children}</TooltipInstanceContext.Provider>;
}

export type TooltipTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }>;

export const TooltipTrigger = /* @__PURE__ */ forwardRef<HTMLButtonElement, TooltipTriggerProps>(function TooltipTrigger(
  { asChild, render, children, ...props },
  forwardedRef,
) {
  const ctx = useContext(TooltipInstanceContext);
  const keyboardFocus = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (ctx?.disabled) keyboardFocus.current = false;
  }, [ctx?.disabled]);
  if (!ctx) throw new Error('Tooltip.Trigger requires Tooltip.Root');

  // Even a disabled tooltip must keep the slot’s native button type inside a form.
  const { onPointerEnter, onPointerLeave, onPointerDown, onFocus, onBlur, onKeyDown, ...rest } = props;
  const triggerProps: ButtonHTMLAttributes<HTMLButtonElement> = ctx.disabled ? props : {
    ...rest,
    'aria-describedby': ctx.open ? clsx(rest['aria-describedby'], ctx.id) : rest['aria-describedby'],
    onPointerEnter: (event) => {
      onPointerEnter?.(event);
      if (event.pointerType === 'touch') return;
      ctx.setAnchor(event.currentTarget);
      ctx.openWithDelay(false);
    },
    onPointerLeave: (event) => {
      onPointerLeave?.(event);
      if (!keyboardFocus.current) ctx.closeNow();
    },
    onPointerDown: (event) => {
      onPointerDown?.(event);
      keyboardFocus.current = false;
      ctx.closeNow();
    },
    onFocus: (event) => {
      onFocus?.(event);
      if (!isFocusVisible(event.currentTarget)) return;
      keyboardFocus.current = true;
      ctx.setAnchor(event.currentTarget);
      ctx.openWithDelay(true);
    },
    onBlur: (event) => {
      onBlur?.(event);
      keyboardFocus.current = false;
      ctx.closeNow();
    },
    onKeyDown: (event) => {
      onKeyDown?.(event);
      if (event.key === 'Escape' && ctx.open && !event.defaultPrevented && !event.nativeEvent.isComposing) {
        event.preventDefault();
        ctx.closeNow();
      }
    },
  };

  const mergedRef = ctx.disabled ? forwardedRef : composeRefs<HTMLButtonElement>(
    (node) => {
      ctx.setAnchor(node);
    },
    forwardedRef,
  );

  if (typeof render === 'function') {
    return render({ type: 'button', ...triggerProps, children, ref: mergedRef });
  }
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as React.ReactElement, triggerProps, mergedRef, { asChild, children });
  }
  return (
    <button type="button" {...triggerProps} ref={mergedRef}>
      {children}
    </button>
  );
});

export type TooltipContentProps = HTMLAttributes<HTMLDivElement> & {
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  kbd?: string;
};

export const TooltipContent = /* @__PURE__ */ forwardRef<HTMLDivElement, TooltipContentProps>(function TooltipContent(
  { side = 'top', align = 'center', sideOffset = 6, kbd, className, style, children, ...rest },
  forwardedRef,
) {
  const ctx = useContext(TooltipInstanceContext);
  if (!ctx) throw new Error('Tooltip.Content requires Tooltip.Root');
  const surfaceRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (!forwardedRef || !ctx.open || !ctx.anchor) return;
    if (typeof forwardedRef === 'function') {
      forwardedRef(surfaceRef.current);
      return () => forwardedRef(null);
    }
    forwardedRef.current = surfaceRef.current;
    return () => {
      forwardedRef.current = null;
    };
  }, [ctx.anchor, ctx.open, forwardedRef]);

  if (!ctx.anchor) return null;
  const placement = (align === 'center' ? side : `${side}-${align}`) as FloatingPlacement;
  return (
    <FloatingPresence open={ctx.open}>
      <AnchoredLayer
        anchor={ctx.anchor}
        placement={placement}
        gap={sideOffset}
        id={ctx.id}
        surfaceRef={surfaceRef}
        tooltip
        surfaceProps={{ ...rest, className, style }}
      >
        {children}
        {kbd && <Kbd className="j-tooltip-kbd">{kbd}</Kbd>}
      </AnchoredLayer>
    </FloatingPresence>
  );
});

type LegacyTooltipProps = {
  label: ReactNode;
  kbd?: string;
  placement?: FloatingPlacement;
  delay?: number;
  children: (triggerProps: ReturnType<typeof useTooltip>[0]) => ReactNode;
};

function TooltipLegacyInner({ label, kbd, placement = 'top', delay = 0, children }: LegacyTooltipProps) {
  const [triggerProps, content] = useTooltip(label, kbd, { placement, delay });
  return <>{children(triggerProps)}{content}</>;
}

function TooltipComponent(props: LegacyTooltipProps | TooltipRootProps) {
  if ('children' in props && typeof props.children === 'function') {
    return <TooltipLegacyInner {...(props as LegacyTooltipProps)} />;
  }
  return <TooltipRoot {...(props as TooltipRootProps)} />;
}

export const Tooltip = /* @__PURE__ */ Object.assign(TooltipComponent, {
  Provider: TooltipProvider,
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
});

function usePreviewDelay(onPreview: (id: string | null) => void) {
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(onPreview);
  useIsomorphicLayoutEffect(() => { latest.current = onPreview; }, [onPreview]);

  const show = useCallback((id: string | null) => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    latest.current(id);
  }, []);

  useEffect(() => {
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) show(null);
    };
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
      window.clearTimeout(timer.current);
    };
  }, [show]);

  return {
    show,
    cancel() { window.clearTimeout(timer.current); },
    // Keep the last preview across gutters. A new entry cancels rollback.
    schedule(id: string | null) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => show(id), id === null ? 100 : 150);
    },
  };
}

const row = { display: 'flex', alignItems: 'center', gap: 6 } as const;
const between = { ...row, justifyContent: 'space-between' } as const;
const title = { font: 'var(--juice-type-item)', letterSpacing: 'var(--juice-tracking-item)' } as const;
const muted = { font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' } as const;
const mono = { fontFamily: 'var(--juice-font-mono)', fontSize: '0.75rem', fontVariantNumeric: 'tabular-nums' } as const;
const header = { ...between, padding: '2px 4px' } as const;
const well = { borderRadius: 'calc((var(--juice-r-control) + 4px) * var(--juice-corner-scale))', cornerShape: 'var(--juice-corner-shape)', background: 'var(--juice-w6)', boxShadow: 'var(--juice-well-inset)' } as const;
const stack = { display: 'grid', gap: 6 } as const;

const demoPlacements = [
  { value: 'bottom-start', label: 'Below' },
  { value: 'top', label: 'Above' },
  { value: 'right-start', label: 'Right' },
] as const;

export function FloatingPopoverKit({ id = 'floating-popover-kit' }: { id?: string } = {}) {
  const popoverId = useId();
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<FloatingPlacement>('bottom-start');
  const [showShortcuts, setShowShortcuts] = useState(false);
  const openPopover = () => setOpen(true);
  const closePopover = () => setOpen(false);

  useJuiceAgentNode(id, 'FloatingPopoverKit', { open, placement }, {
    openPopover,
    closePopover,
    setPlacement: (next: FloatingPlacement) => { if (placements.includes(next)) setPlacement(next); },
  });

  return (
    <div
      id={id}
      className="j-slab j-task-card"
      onKeyDown={(event) => {
        if (event.defaultPrevented || (!event.metaKey && !event.ctrlKey)) return;
        if (event.key.toLowerCase() === 'p') {
          event.preventDefault();
          setOpen((current) => !current);
        }
        if (event.key === '/') {
          event.preventDefault();
          setShowShortcuts((current) => !current);
        }
      }}
    >
      <div className="j-kit-heading">
        <strong>Popover placement</strong>
        <Tooltip label="Keyboard shortcuts" kbd="⌘/">
          {(props) => (
            <button {...props} className="j-chip" type="button" aria-label="Keyboard shortcuts" aria-expanded={showShortcuts} onClick={() => setShowShortcuts(!showShortcuts)}>
              <span style={mono}>⌘/</span>
            </button>
          )}
        </Tooltip>
      </div>
      <div className="j-placement-canvas">
        <div className="j-placement-anchor" data-side={placement.split('-')[0]}>
          <Tooltip label={open ? null : 'Open popover'} kbd="⌘P">
            {(props) => (
              <Button
                {...props}
                ref={setAnchor}
                leftIcon={<Layers size={16} aria-hidden="true" />}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? popoverId : undefined}
                onClick={() => setOpen((current) => !current)}
              >
                <span className="j-button-swap">
                  <span aria-hidden={open}>Open popover</span>
                  <span aria-hidden={!open}>Close popover</span>
                </span>
              </Button>
            )}
          </Tooltip>
        </div>
      </div>
      <div className="j-reveal" data-open={showShortcuts} aria-hidden={!showShortcuts} style={{ marginTop: -16, alignSelf: 'stretch' }}>
        <div><div style={{ ...stack, ...muted, paddingTop: 16 }}>
          <div style={between}>Toggle popover <Kbd>⌘P</Kbd></div>
          <div style={between}>Toggle shortcuts <Kbd>⌘/</Kbd></div>
        </div></div>
      </div>
      <FloatingPopover open={open} anchor={anchor} onClose={closePopover} placement={placement} autoFocus>
        <div id={popoverId} role="dialog" aria-label="Popover placement" style={{ ...stack, padding: 4 }}>
          <div style={between}>
            <span style={title}>Placement</span>
            <button
              data-initial-focus="true"
              className="j-chip"
              type="button"
              aria-label="Close popover"
              onClick={closePopover}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
          <SegmentedControl options={demoPlacements} value={placement} onChange={setPlacement} />
        </div>
      </FloatingPopover>
    </div>
  );
}

const previewOptions = [
  { id: 'edge-router', label: 'A · Edge Router', summary: 'Routes requests near their origin.', tradeoffs: 'Low latency with a limited runtime.' },
  { id: 'stream-worker', label: 'B · Stream Worker', summary: 'Processes events as they arrive.', tradeoffs: 'Immediate results require backpressure handling.' },
  { id: 'queue-consumer', label: 'C · Queue Consumer', summary: 'Processes small batches from a queue.', tradeoffs: 'Absorbs bursts with a delay before processing.' },
] as const;

export function HoverPreviewList({ id = 'hover-preview-list' }: { id?: string } = {}) {
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [selected, setSelected] = useState<string>(previewOptions[0].id);
  const [previewed, setPreviewed] = useState<string | null>(null);
  const delay = usePreviewDelay(setPreviewed);
  const preview = previewOptions.find((option) => option.id === previewed);
  const anchor = preview ? buttons.current.get(preview.id) : undefined;
  const previewId = useId();

  function previewOption(next: string | null) {
    if (next === null || previewOptions.some((option) => option.id === next)) delay.show(next);
  }

  function selectOption(next: string) {
    if (!previewOptions.some((option) => option.id === next)) return;
    setSelected(next);
  }

  useJuiceAgentNode(id, 'HoverPreviewList', { selected, previewed }, { selectOption, previewOption });

  return (
    <div id={id} className="j-slab j-task-card">
      <div className="j-kit-heading">
        <strong>Routing options</strong>
        <div role="group" aria-label="Quick switch" style={row}>
          {previewOptions.slice(1).map((option, index) => (
            <Tooltip key={option.id} label={index === 0 ? 'Stream Worker · Ready' : 'Queue Consumer · Needs attention'}>
              {(props) => (
                <button {...props} type="button" className="j-chip" style={{ padding: 0, background: 'transparent' }}
                  aria-label={`Select ${option.label}`} onClick={() => selectOption(option.id)}>
                  <Badge tone={index === 0 ? 'ok' : 'warn'}>{index === 0 ? <>B <Check size={11} /></> : 'C !'}</Badge>
                </button>
              )}
            </Tooltip>
          ))}
        </div>
      </div>
      <div className="j-menu-list j-route-options" role="group" aria-label="Routing options"
        onPointerLeave={() => delay.schedule(null)}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) previewOption(null);
        }}>
        {previewOptions.map((option) => (
          <button
            key={option.id}
            ref={(button) => {
              if (button) buttons.current.set(option.id, button);
              else buttons.current.delete(option.id);
            }}
            type="button"
            className="j-menu-item"
            aria-pressed={selected === option.id}
            aria-describedby={preview?.id === option.id ? previewId : undefined}
            data-highlighted={selected === option.id}
            onClick={() => selectOption(option.id)}
            onFocus={() => previewOption(option.id)}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') delay.schedule(option.id);
            }}
            onPointerLeave={() => delay.cancel()}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && previewed !== null) {
                event.stopPropagation();
                previewOption(null);
              }
            }}
          >
            <span style={{ ...row, gap: 10 }}>
              <span className="j-route-letter">{option.label[0]}</span>
              <span style={{ display: 'grid', gap: 3 }}>
                {option.label.slice(4)}
                <span aria-hidden="true" style={muted}>{option.summary}</span>
              </span>
            </span>
            {selected === option.id && <Check size={14} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <FloatingPresence open={Boolean(preview && anchor)}>
        {preview && anchor && (
          <AnchoredLayer anchor={anchor} placement="right-start" width={226}>
            <div id={previewId} role="tooltip" style={{ ...stack, padding: 8, gap: 8 }}>
              <span style={title}>{preview.label}</span>
              <span style={muted}>{preview.summary}</span>
              <span style={{ ...muted, borderTop: '1px solid var(--juice-edge)', paddingTop: 7 }}>{preview.tradeoffs}</span>
            </div>
          </AnchoredLayer>
        )}
      </FloatingPresence>
    </div>
  );
}

export type BreadcrumbSelectOption<T extends string = string> = {
  readonly value: T;
  readonly label: ReactNode;
  readonly description?: ReactNode;
  readonly hint?: ReactNode;
  readonly disabled?: boolean;
  readonly 'data-testid'?: string;
};

export type BreadcrumbSelectItem<T extends string = string> = T | BreadcrumbSelectOption<T>;

export type BreadcrumbSelectGroup<T extends string = string> = {
  readonly heading?: ReactNode;
  readonly items: readonly BreadcrumbSelectItem<T>[];
};

export type BreadcrumbSelectProps<T extends string = string> = {
  label: string;
  value: T;
  options?: readonly BreadcrumbSelectItem<T>[];
  groups?: readonly BreadcrumbSelectGroup<T>[];
  onChange: (value: T) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  footer?: ReactNode;
  placement?: FloatingPlacement;
  width?: number | 'auto';
  triggerLabel?: ReactNode;
  'data-testid'?: string;
  triggerProps?: ButtonHTMLAttributes<HTMLButtonElement> & DataAttributes;
};

function normalizeBreadcrumbItem<T extends string>(item: BreadcrumbSelectItem<T>): BreadcrumbSelectOption<T> {
  return typeof item === 'string' ? { value: item, label: item } : item;
}

export function BreadcrumbSelect<T extends string = string>({
  label,
  value,
  options,
  groups,
  onChange,
  open,
  onOpenChange,
  footer,
  placement = 'bottom-start',
  width,
  triggerLabel,
  'data-testid': dataTestId,
  triggerProps,
}: BreadcrumbSelectProps<T>) {
  const menuId = useId();
  const generatedTriggerId = useId();
  const triggerId = triggerProps?.id ?? generatedTriggerId;
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [active, setActive] = useState<T>(value);
  const initialFocus = useRef<T | undefined>(undefined);
  const buttons = useRef(new Map<T, HTMLButtonElement>());

  const normalizedGroups = useMemo(() => {
    const list: Array<{ heading?: ReactNode; items: BreadcrumbSelectOption<T>[] }> = [];
    if (options && options.length > 0) {
      list.push({ items: options.map(normalizeBreadcrumbItem) });
    }
    if (groups && groups.length > 0) {
      for (const group of groups) {
        list.push({ heading: group.heading, items: group.items.map(normalizeBreadcrumbItem) });
      }
    }
    return list;
  }, [groups, options]);

  const allItems = useMemo(
    () => normalizedGroups.flatMap((group) => group.items),
    [normalizedGroups],
  );
  const enabledValues = useMemo(
    () => allItems.filter((item) => !item.disabled).map((item) => item.value),
    [allItems],
  );
  const hasRichStructure = useMemo(
    () =>
      Boolean(groups && groups.length > 0) ||
      footer !== undefined ||
      allItems.some((item) => item.description != null || item.hint != null),
    [allItems, footer, groups],
  );
  const resolvedWidth = width ?? (hasRichStructure ? 240 : 176);

  const selectedOption = allItems.find((item) => item.value === value);
  const displayContent = triggerLabel ?? selectedOption?.label ?? value;
  const accessibleTriggerLabel =
    triggerProps?.['aria-label'] ??
    `${label}: ${typeof displayContent === 'string' || typeof displayContent === 'number' ? displayContent : value}`;

  function focusItem(item: T) {
    setActive(item);
    buttons.current.get(item)?.focus({ preventScroll: true });
  }

  const { onKeyDown } = useRovingFocus({
    items: enabledValues,
    active: enabledValues.includes(active) ? active : (enabledValues[0] ?? value),
    onSelect: focusItem,
  });
  const close = () => {
    initialFocus.current = undefined;
    onOpenChange(false);
  };

  const {
    className: triggerClassName,
    style: triggerStyle,
    onClick: triggerOnClick,
    onKeyDown: triggerOnKeyDown,
    'data-testid': triggerTestId,
    ...restTriggerProps
  } = triggerProps ?? {};

  const targetFocusValue = initialFocus.current ?? (enabledValues.includes(value) ? value : enabledValues[0]);

  return (
    <>
      <button
        {...pressEvents}
        {...restTriggerProps}
        ref={setAnchor}
        id={triggerId}
        type="button"
        data-testid={triggerTestId ?? dataTestId}
        className={clsx('j-chip', triggerClassName)}
        style={{
          minWidth: 0,
          height: 30,
          paddingInline: 6,
          background: open ? 'var(--juice-w12)' : undefined,
          ...triggerStyle,
        }}
        aria-label={accessibleTriggerLabel}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        onClick={(event) => {
          triggerOnClick?.(event);
          if (event.defaultPrevented) return;
          initialFocus.current = undefined;
          onOpenChange(!open);
        }}
        onKeyDown={(event) => {
          triggerOnKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          const next = event.key === 'ArrowDown' ? enabledValues[0] : enabledValues.at(-1);
          if (next === undefined) return;
          if (open) focusItem(next);
          else {
            initialFocus.current = next;
            onOpenChange(true);
          }
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayContent}</span>
        <ChevronDown size={14} className="j-reveal-arrow" aria-hidden="true" />
      </button>
      <FloatingPopover
        open={open}
        anchor={anchor}
        onClose={close}
        autoFocus
        placement={placement}
        width={resolvedWidth}
        data-testid={dataTestId ? `${dataTestId}-menu` : undefined}
        style={resolvedWidth === 'auto' ? { minWidth: 176 } : undefined}
      >
        <div
          id={menuId}
          className="j-menu-list"
          style={{ background: 'transparent', padding: 0 }}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={(event) => {
            if (event.key === 'Tab' && footer === undefined) {
              anchor?.focus({ preventScroll: true });
              close();
            } else if (event.key !== 'Tab') {
              onKeyDown(event);
            }
          }}
        >
          {normalizedGroups.map((group, groupIndex) => (
            <div key={groupIndex} role={group.heading != null ? 'group' : 'presentation'}>
              {groupIndex > 0 && <div role="separator" className="j-menu-sep" />}
              {group.heading != null && (
                <div className="j-menu-group-heading">{group.heading}</div>
              )}
              {group.items.map((item) => {
                const isSelected = item.value === value;
                const isMultiline = item.description != null;
                return (
                  <button
                    key={item.value}
                    ref={(button) => {
                      if (button && !item.disabled) buttons.current.set(item.value, button);
                      else buttons.current.delete(item.value);
                    }}
                    type="button"
                    className="j-menu-item"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    aria-disabled={item.disabled || undefined}
                    disabled={item.disabled}
                    data-testid={item['data-testid']}
                    data-multiline={isMultiline ? 'true' : undefined}
                    data-highlighted={!item.disabled && active === item.value}
                    data-initial-focus={!item.disabled && item.value === targetFocusValue}
                    tabIndex={-1}
                    style={{ width: '100%', boxSizing: 'border-box' }}
                    onFocus={() => {
                      if (!item.disabled) setActive(item.value);
                    }}
                    onClick={() => {
                      if (item.disabled) return;
                      onChange(item.value);
                      initialFocus.current = undefined;
                      onOpenChange(false);
                    }}
                  >
                    <span style={{ minWidth: 0, flex: 1, display: 'grid', gap: 1 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', color: isSelected ? 'var(--fill-on)' : undefined, fontWeight: isMultiline ? 500 : undefined }}>
                        {item.label}
                      </span>
                      {item.description != null && (
                        <span style={{ fontSize: '0.8125rem', lineHeight: 1.45, color: isSelected ? 'var(--juice-soft)' : 'var(--juice-mute)', whiteSpace: 'normal' }}>
                          {item.description}
                        </span>
                      )}
                    </span>
                    {(item.hint != null || isSelected) && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, paddingTop: isMultiline ? 2 : 0 }}>
                        {item.hint != null && <span style={{ ...mono, color: isSelected ? 'var(--juice-soft)' : 'var(--juice-mute)' }}>{item.hint}</span>}
                        {isSelected && <Check size={14} aria-hidden="true" />}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
          {footer !== undefined && (
            <div className="j-menu-footer">{footer}</div>
          )}
        </div>
      </FloatingPopover>
    </>
  );
}

const organizations = ['Northstar Lab', 'Field Labs'] as const;
const projects = ['Core UI', 'Pattern Library', 'Design System'] as const;

export function BreadcrumbDropdownBar({ id = 'breadcrumb-dropdown-bar' }: { id?: string } = {}) {
  const [organization, setOrganization] = useState<string>(organizations[0]);
  const [project, setProject] = useState<string>(projects[0]);
  const [menu, setMenu] = useState<'organization' | 'project' | null>(null);

  const selectProject = (name: string) => {
    if (!projects.some((option) => option === name)) return;
    setProject(name);
    setMenu(null);
  };
  useJuiceAgentNode(id, 'BreadcrumbDropdownBar', { organization, project, menu }, {
    selectProject,
    toggleMenu: () => setMenu((current) => current ? null : 'project'),
  });

  return (
    <div id={id} className="j-slab j-task-card">
      <nav aria-label="Breadcrumb" className="j-project-path">
        <BreadcrumbSelect
          label="Organization"
          value={organization}
          options={organizations}
          open={menu === 'organization'}
          onOpenChange={(next) => setMenu((current) => next ? 'organization' : current === 'organization' ? null : current)}
          onChange={setOrganization}
        />
        <span style={{ ...row, gap: 4, minWidth: 0, maxWidth: '100%' }}>
          <span aria-hidden="true" style={muted}>/</span>
          <BreadcrumbSelect
            label="Project"
            value={project}
            options={projects}
            open={menu === 'project'}
            onOpenChange={(next) => setMenu((current) => next ? 'project' : current === 'project' ? null : current)}
            onChange={selectProject}
          />
          <span aria-hidden="true" style={muted}>/</span>
          <span aria-current="page" style={{ ...mono, flexShrink: 0 }}><Badge>v0.3</Badge></span>
        </span>
      </nav>
    </div>
  );
}

export type AdaptiveToolbarAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  onPress?: () => void;
  priority?: number;
  disabled?: boolean;
  'data-testid'?: string;
  renderTrigger?: (compact: boolean) => ReactNode;
};

const toolbarRow = { display: 'flex', flexWrap: 'nowrap', gap: 2, whiteSpace: 'nowrap' } as const;
const toolbarButton = {
  flex: '0 0 auto', justifyContent: 'center', gap: 4, padding: '0 5px',
  fontSize: '0.8125rem', minHeight: 'max(36px, var(--juice-compact-height))',
} as const;
const compactButtonWidth = 36;
const toolbarPadding = 4;

type ToolbarFitState = {
  expandedIds: ReadonlySet<string>;
  overflowIds: ReadonlySet<string>;
};

function setsEqual(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

export function AdaptiveToolbar({
  actions,
  label,
  overflowLabel = 'More actions',
  className,
  style,
}: {
  actions: readonly AdaptiveToolbarAction[];
  label: string;
  overflowLabel?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const container = useRef<HTMLDivElement>(null);
  const measureWrap = useRef<HTMLDivElement>(null);
  const fullMeasure = useRef<HTMLDivElement>(null);
  const compactMeasure = useRef<HTMLDivElement>(null);
  const [overflowAnchor, setOverflowAnchor] = useState<HTMLButtonElement | null>(null);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const overflowMenuId = useId();

  const [fit, setFit] = useState<ToolbarFitState>(() => ({
    expandedIds: new Set(actions.map((action) => action.id)),
    overflowIds: new Set(),
  }));

  const priorityOrder = useMemo(() => {
    return actions
      .map((action, index) => ({ index, priority: action.priority ?? 0 }))
      .sort((a, b) => (b.priority - a.priority) || (a.index - b.index))
      .map((entry) => entry.index);
  }, [actions]);

  useIsomorphicLayoutEffect(() => {
    const wrap = measureWrap.current;
    if (!wrap) return;
    for (const node of wrap.querySelectorAll('[id], [data-testid]')) {
      node.removeAttribute('id');
      node.removeAttribute('data-testid');
    }
  });

  useIsomorphicLayoutEffect(() => {
    const viewport = container.current;
    const fullStrip = fullMeasure.current;
    const compactStrip = compactMeasure.current;
    if (!viewport || !fullStrip || !compactStrip) return;

    const update = () => {
      const fullNodes = Array.from(fullStrip.children);
      const compactNodes = Array.from(compactStrip.children);
      const count = actions.length;
      if (count === 0) {
        setFit((prev) =>
          prev.expandedIds.size === 0 && prev.overflowIds.size === 0
            ? prev
            : { expandedIds: new Set(), overflowIds: new Set() },
        );
        return;
      }

      const fullWidths = actions.map((_, index) => {
        const w = fullNodes[index]?.getBoundingClientRect().width ?? 0;
        return Math.max(compactButtonWidth, w);
      });
      const compactWidths = actions.map((action, index) => {
        if (!action.renderTrigger) return compactButtonWidth;
        const w = compactNodes[index]?.getBoundingClientRect().width ?? 0;
        return w > 0 ? w : compactButtonWidth;
      });

      const available = viewport.clientWidth;
      const totalCompact =
        toolbarPadding * 2 +
        Math.max(0, count - 1) * toolbarRow.gap +
        compactWidths.reduce((sum, w) => sum + w, 0);

      const nextExpanded = new Set<string>();
      const nextOverflow = new Set<string>();

      if (available <= 0) {
        // Non-layout environment (e.g. SSR / zero-width test container): keep all inline in compact mode
      } else if (totalCompact <= available) {
        let used = totalCompact;
        for (const idx of priorityOrder) {
          const action = actions[idx];
          if (!action) continue;
          const extra = Math.max(0, (fullWidths[idx] ?? compactButtonWidth) - (compactWidths[idx] ?? compactButtonWidth));
          if (used + extra > available) break;
          used += extra;
          nextExpanded.add(action.id);
        }
      } else {
        const inlineSet = new Set<string>();
        let used = toolbarPadding * 2 + compactButtonWidth;
        for (const idx of priorityOrder) {
          const action = actions[idx];
          if (!action) continue;
          const itemWidth = (compactWidths[idx] ?? compactButtonWidth) + toolbarRow.gap;
          if (used + itemWidth <= available) {
            used += itemWidth;
            inlineSet.add(action.id);
          }
        }
        for (const action of actions) {
          if (!inlineSet.has(action.id)) {
            nextOverflow.add(action.id);
          }
        }
      }

      setFit((prev) =>
        setsEqual(prev.expandedIds, nextExpanded) && setsEqual(prev.overflowIds, nextOverflow)
          ? prev
          : { expandedIds: nextExpanded, overflowIds: nextOverflow },
      );
    };

    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(viewport);
    observer?.observe(fullStrip);
    observer?.observe(compactStrip);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [actions, priorityOrder]);

  const inlineActions = useMemo(
    () => actions.filter((action) => !fit.overflowIds.has(action.id)),
    [actions, fit.overflowIds],
  );
  const overflowActions = useMemo(
    () => actions.filter((action) => fit.overflowIds.has(action.id)),
    [actions, fit.overflowIds],
  );

  useEffect(() => {
    if (overflowActions.length === 0 && overflowOpen) {
      setOverflowOpen(false);
    }
  }, [overflowActions.length, overflowOpen]);

  const anyCompact = fit.expandedIds.size < actions.length || overflowActions.length > 0;

  return (
    <div ref={container} className={className} style={{ ...well, position: 'relative', maxWidth: '100%', minWidth: 0, ...style }}>
      <div
        ref={measureWrap}
        aria-hidden="true"
        inert={inertValue}
        style={{ position: 'absolute', inset: 0, overflow: 'hidden', visibility: 'hidden', pointerEvents: 'none' }}
      >
        <div ref={fullMeasure} style={{ ...toolbarRow, width: 'max-content' }}>
          {actions.map((action) =>
            action.renderTrigger ? (
              <span key={action.id} style={{ display: 'inline-flex', flex: '0 0 auto' }}>
                {action.renderTrigger(false)}
              </span>
            ) : (
              <span key={action.id} className="j-chip" style={{ ...toolbarButton, minWidth: compactButtonWidth, boxSizing: 'border-box' }}>
                {action.icon}{action.label}
              </span>
            ),
          )}
        </div>
        <div ref={compactMeasure} style={{ ...toolbarRow, width: 'max-content' }}>
          {actions.map((action) =>
            action.renderTrigger ? (
              <span key={action.id} style={{ display: 'inline-flex', flex: '0 0 auto' }}>
                {action.renderTrigger(true)}
              </span>
            ) : (
              <span key={action.id} className="j-chip" style={{ ...toolbarButton, width: compactButtonWidth, minWidth: compactButtonWidth, boxSizing: 'border-box' }}>
                {action.icon}
              </span>
            ),
          )}
        </div>
      </div>
      <div
        role="group"
        aria-label={label}
        data-compact={anyCompact}
        style={{ ...toolbarRow, overflowX: 'auto', padding: toolbarPadding, borderRadius: 'inherit' }}
      >
        {inlineActions.map((action) => {
          const isCompact = !fit.expandedIds.has(action.id);
          if (action.renderTrigger) {
            return (
              <span key={action.id} data-compact={isCompact} style={{ display: 'inline-flex', flex: '0 0 auto' }}>
                {action.renderTrigger(isCompact)}
              </span>
            );
          }
          return (
            <Tooltip key={action.id} label={isCompact ? action.label : null}>
              {(props) => (
                <button
                  {...props}
                  type="button"
                  className="j-chip"
                  data-testid={action['data-testid']}
                  disabled={action.disabled}
                  aria-label={action.label}
                  style={{ ...toolbarButton, flexGrow: 1, minWidth: compactButtonWidth }}
                  onClick={action.onPress}
                >
                  {action.icon}{!isCompact && action.label}
                </button>
              )}
            </Tooltip>
          );
        })}
        {overflowActions.length > 0 && (
          <>
            <Tooltip label={overflowOpen ? null : overflowLabel}>
              {(props) => (
                <button
                  {...props}
                  ref={setOverflowAnchor}
                  type="button"
                  className="j-chip"
                  aria-label={overflowLabel}
                  aria-haspopup="menu"
                  aria-expanded={overflowOpen}
                  aria-controls={overflowOpen ? overflowMenuId : undefined}
                  style={{ ...toolbarButton, minWidth: compactButtonWidth }}
                  onClick={() => setOverflowOpen((current) => !current)}
                >
                  <MoreHorizontal size={14} aria-hidden="true" />
                </button>
              )}
            </Tooltip>
            <FloatingPopover
              open={overflowOpen}
              anchor={overflowAnchor}
              onClose={() => setOverflowOpen(false)}
              placement="bottom-end"
              width="auto"
              autoFocus
              style={{ minWidth: 164 }}
            >
              <div id={overflowMenuId} role="menu" aria-label={overflowLabel} className="j-menu-list" style={{ background: 'transparent', padding: 0 }}>
                {overflowActions.map((action) =>
                  action.renderTrigger && !action.onPress ? (
                    <div key={action.id} role="none" style={{ display: 'flex' }}>
                      {action.renderTrigger(false)}
                    </div>
                  ) : (
                    <button
                      key={action.id}
                      type="button"
                      role="menuitem"
                      className="j-menu-item"
                      data-testid={action['data-testid']}
                      disabled={action.disabled}
                      onClick={() => {
                        action.onPress?.();
                        setOverflowOpen(false);
                      }}
                    >
                      <span style={{ ...row, gap: 8 }}>
                        {action.icon}
                        <span>{action.label}</span>
                      </span>
                    </button>
                  ),
                )}
              </div>
            </FloatingPopover>
          </>
        )}
      </div>
    </div>
  );
}

const toolbarActions = [
  { id: 'inspect', label: 'Inspect', Icon: PanelRight },
  { id: 'appearance', label: 'Appearance', Icon: Palette },
  { id: 'export', label: 'Export', Icon: Maximize2 },
  { id: 'share', label: 'Share', Icon: Share2 },
] as const;

export function AdaptiveToolbarKit({ id = 'adaptive-toolbar-kit' }: { id?: string } = {}) {
  const [requested, setWidth] = useState(300);
  const [preview, setPreview] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(300);
  const resting = Math.min(requested, available);
  const width = Math.min(preview ?? resting, available);
  const [lastAction, setLastAction] = useState<string | null>(null);
  // A narrow container limits the live control without discarding a wider
  // choice when moving between layouts. Every step still changes the toolbar.
  useIsomorphicLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => {
      if (node.clientWidth) setAvailable(Math.min(300, node.clientWidth));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const actions = useMemo(() => toolbarActions.map(({ id, label, Icon }) => ({
    id,
    label,
    icon: <Icon size={13} aria-hidden="true" />,
    onPress: () => setLastAction(label),
  })), []);

  function setToolbarWidth(px: number) {
    if (!Number.isFinite(px)) return false;
    setPreview(null);
    setWidth(Math.max(180, Math.min(300, Math.round(px))));
  }

  useJuiceAgentNode(id, 'AdaptiveToolbarKit', { width, requested, available, lastAction }, { setToolbarWidth });

  return (
    <div id={id} className="j-slab j-task-card">
      <Slider label="Toolbar width" min={Math.min(180, available)} max={available} unit="px" value={width}
        disabled={available <= 180}
        getValueText={value => value + ' pixels'}
        onChange={value => setPreview(value === resting ? null : value)}
        onValueCommit={setToolbarWidth}
        description={<span role="status" className="j-toolbar-feedback">
          {lastAction ? <><Check size={13} aria-hidden="true" />{lastAction}</> :
            '4 actions'}
        </span>} />
      <div className="j-adaptive-stage" ref={stage}>
        <AdaptiveToolbar actions={actions} label="Actions" style={{ width }} />
      </div>
    </div>
  );
}

export type SwatchPalette = {
  id: string;
  label: string;
  colors: readonly [surface: string, ink: string, accent: string];
};

const noopPreview = () => {};

export function SwatchGridPicker<P extends SwatchPalette = SwatchPalette>({
  label,
  'aria-label': ariaLabel,
  role = 'grid',
  palettes,
  value,
  preview = null,
  onPreview = noopPreview,
  onCommit,
  columns = 3,
  renderPreview,
  trailingCell,
  getCellProps,
}: {
  label?: string;
  'aria-label'?: string;
  role?: 'grid' | 'radiogroup' | 'listbox';
  palettes: readonly P[];
  value: string;
  preview?: string | null;
  onPreview?: (id: string | null) => void;
  onCommit: (id: string) => void;
  columns?: number;
  renderPreview?: (palette: P) => ReactNode;
  trailingCell?: ReactNode;
  getCellProps?: (palette: P) => HTMLAttributes<HTMLButtonElement> & DataAttributes;
}) {
  const accessibleLabel = ariaLabel ?? label;
  const columnCount = Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 3;
  const rows = useMemo(() => {
    const grouped: P[][] = [];
    for (let start = 0; start < palettes.length; start += columnCount) {
      grouped.push(palettes.slice(start, start + columnCount));
    }
    return grouped;
  }, [columnCount, palettes]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const delay = usePreviewDelay(onPreview);
  const focusId = [focusedId, value].find((candidate) => palettes.some(({ id }) => id === candidate)) ?? palettes[0]?.id;
  const activeRow = rows.findIndex((items) => items.some(({ id }) => id === focusId));
  const rowIds = rows[activeRow]?.map(({ id }) => id) ?? [];
  const allIds = useMemo(() => palettes.map(({ id }) => id), [palettes]);
  const focus = (id: string) => buttons.current.get(id)?.focus();
  const { onKeyDown } = useRovingFocus({
    items: role === 'grid' ? rowIds : allIds,
    active: focusId ?? '',
    onSelect: focus,
    orientation: 'horizontal',
  });

  const renderPaletteButton = (palette: P) => {
    const selected = palette.id === value;
    const {
      className: cellClassName,
      style: cellStyle,
      onClick: cellOnClick,
      onFocus: cellOnFocus,
      onPointerEnter: cellOnPointerEnter,
      onPointerLeave: cellOnPointerLeave,
      ...cellRest
    } = getCellProps?.(palette) ?? {};

    const itemRole =
      role === 'radiogroup'
        ? 'radio'
        : role === 'listbox'
          ? 'option'
          : undefined;

    return (
      <button
        {...cellRest}
        key={role === 'grid' ? undefined : palette.id}
        ref={(button) => {
          if (button) buttons.current.set(palette.id, button);
          else buttons.current.delete(palette.id);
        }}
        type="button"
        role={itemRole}
        aria-checked={role === 'radiogroup' ? selected : undefined}
        aria-selected={role === 'listbox' ? selected : undefined}
        tabIndex={palette.id === focusId ? 0 : -1}
        className={clsx('j-swatch-cell', cellClassName)}
        data-selected={selected}
        data-previewing={palette.id === preview}
        style={{
          width: '100%',
          display: 'grid',
          gap: 5,
          justifyContent: 'stretch',
          textAlign: 'start',
          ...cellStyle,
        }}
        onPointerEnter={(event) => {
          cellOnPointerEnter?.(event);
          if (!event.defaultPrevented && event.pointerType !== 'touch') delay.schedule(palette.id);
        }}
        onPointerLeave={(event) => {
          cellOnPointerLeave?.(event);
          if (!event.defaultPrevented && event.pointerType !== 'touch') delay.cancel();
        }}
        onFocus={(event) => {
          cellOnFocus?.(event);
          setFocusedId(palette.id);
          delay.show(palette.id);
        }}
        onClick={(event) => {
          cellOnClick?.(event);
          if (event.defaultPrevented) return;
          delay.show(null);
          onCommit(palette.id);
        }}
      >
        {renderPreview ? (
          renderPreview(palette)
        ) : (
          <span className="j-tri-swatch" aria-hidden="true" style={{ width: '100%', height: 15 }}>
            {palette.colors.map((color, index) => <span key={index} style={{ background: color, flex: index === 0 ? 3 : 1 }} />)}
          </span>
        )}
        <span style={between}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{palette.label}</span>
          {selected && <Check size={11} style={{ flexShrink: 0 }} aria-hidden="true" />}
        </span>
      </button>
    );
  };

  const handleContainerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      delay.show(null);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const nextRow = activeRow + (event.key === 'ArrowDown' ? 1 : -1);
      const items = rows[nextRow];
      const next = items?.[Math.min(rowIds.indexOf(focusId ?? ''), items.length - 1)];
      if (next) focus(next.id);
    } else {
      onKeyDown(event);
    }
  };

  const handleContainerBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocusedId(null);
      delay.show(null);
    }
  };

  // Gutters between cells belong to the same preview session.
  const leaveGrid = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.defaultPrevented && event.pointerType !== 'touch') delay.schedule(null);
  };

  if (role === 'radiogroup' || role === 'listbox') {
    return (
      <div
        role={role}
        aria-label={accessibleLabel}
        className="j-swatch-grid"
        style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
        onBlur={handleContainerBlur}
        onPointerLeave={leaveGrid}
        onKeyDown={handleContainerKeyDown}
      >
        {palettes.map((palette) => renderPaletteButton(palette))}
        {trailingCell !== undefined && <div style={{ minWidth: 0, display: 'grid' }}>{trailingCell}</div>}
      </div>
    );
  }

  const trailingNeedsOwnRow =
    trailingCell !== undefined &&
    (rows.length === 0 || (rows[rows.length - 1]?.length ?? 0) >= columnCount);

  return (
    <div
      role="grid"
      aria-label={accessibleLabel}
      style={{ ...stack, gap: 5 }}
      onBlur={handleContainerBlur}
      onPointerLeave={leaveGrid}
      onKeyDown={handleContainerKeyDown}
    >
      {rows.map((items, rowIndex) => {
        const isLastRow = rowIndex === rows.length - 1;
        return (
          <div
            key={items[0]?.id ?? rowIndex}
            role="row"
            className="j-swatch-grid"
            style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
          >
            {items.map((palette) => (
              <div key={palette.id} role="gridcell" aria-selected={palette.id === value} style={{ minWidth: 0 }}>
                {renderPaletteButton(palette)}
              </div>
            ))}
            {isLastRow && trailingCell !== undefined && !trailingNeedsOwnRow && (
              <div role="gridcell" style={{ minWidth: 0, display: 'grid' }}>
                {trailingCell}
              </div>
            )}
          </div>
        );
      })}
      {trailingNeedsOwnRow && (
        <div
          role="row"
          className="j-swatch-grid"
          style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
        >
          <div role="gridcell" style={{ minWidth: 0, display: 'grid' }}>
            {trailingCell}
          </div>
        </div>
      )}
    </div>
  );
}

const demoPalettes = [
  { id: 'paper', label: 'Paper', colors: ['#faf7ef', '#262420', '#275ba8'] },
  { id: 'slate', label: 'Slate', colors: ['#eaf0f5', '#263848', '#365b78'] },
  { id: 'midnight', label: 'Midnight', colors: ['#171a2c', '#f1f0fa', '#b7a3ff'] },
  { id: 'blueprint', label: 'Blueprint', colors: ['#102d52', '#eef5ff', '#8bc4ff'] },
  { id: 'forest', label: 'Forest', colors: ['#152c24', '#edf6ec', '#9cdbaf'] },
  { id: 'terminal', label: 'Terminal', colors: ['#151916', '#ecf0ed', '#96e6a4'] },
] as const satisfies readonly SwatchPalette[];

export function SwatchPreviewMatrix({ id = 'swatch-preview-matrix' }: { id?: string } = {}) {
  const storageKey = `juice:palette:${id}`;
  const [saved, setSaved] = useState<string>(demoPalettes[0].id);
  const [preview, setPreview] = useState<string | null>(null);
  const palette = demoPalettes.find((item) => item.id === (preview ?? saved)) ?? demoPalettes[0];

  // Keep ink and paper together. Interpolating them separately makes text
  // disappear midway between light and dark palettes.
  const [layers, setLayers] = useState([palette]);
  const last = layers[layers.length - 1]!;
  if (palette !== last) setLayers([last, palette]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      setSaved(demoPalettes.find((item) => item.id === stored)?.id ?? demoPalettes[0].id);
    } catch {
      setSaved(demoPalettes[0].id);
    }
    setPreview(null);
  }, [storageKey]);

  function previewPalette(next: string | null) {
    if (next === null || demoPalettes.some((item) => item.id === next)) setPreview(next === saved ? null : next);
  }

  function rollback() {
    setPreview(null);
  }

  function commitPalette(next: string) {
    if (!demoPalettes.some((item) => item.id === next)) return;
    setSaved(next);
    rollback();
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // The active selection remains available when storage is disabled.
    }
  }

  useJuiceAgentNode(id, 'SwatchPreviewMatrix', { saved, preview }, { previewPalette, commitPalette, rollback });

  return (
    <div id={id} className="j-slab j-task-card j-fnd-card j-palette-studio">
      <div className="j-palette-preview" data-previewing={preview !== null}>
        {layers.map((sample, index) => {
          const isPreview = sample.id !== saved;
          return (
            <div key={sample.id} aria-hidden={index === 0 && layers.length > 1 || undefined}
              style={{ background: sample.colors[0], color: sample.colors[1] }}>
              <div style={between}>
                <span style={{ font: 'var(--juice-type-caption)' }}>Palette</span>
                <span style={{ ...row, fontSize: '0.75rem' }}>
                  {isPreview ? <Eye size={12} aria-hidden="true" /> : <Check size={12} aria-hidden="true" />}
                  {isPreview ? 'Preview' : 'Selected'}
                </span>
              </div>
              <div style={{ ...between, alignItems: 'baseline' }}>
                <strong style={{ font: 'var(--juice-type-title)', letterSpacing: '-.034em' }}>{sample.label}</strong>
                <span aria-label={`Accent ${sample.colors[2]}`} style={{ ...row, ...mono }}>
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: sample.colors[2] }} />
                  {sample.colors[2].toUpperCase()}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <SwatchGridPicker
        label="Palette swatches"
        palettes={demoPalettes}
        value={saved}
        preview={preview}
        onPreview={previewPalette}
        onCommit={commitPalette}
      />
    </div>
  );
}

export type InspectorRule = {
  id: string;
  label: string;
  detail: ReactNode;
  status: 'verified' | 'provisional' | (string & {});
  control?: ReactNode;
};

export type InspectorSheetLabels = {
  pending: string;
  synced: string;
  copied: string;
  copySource: string;
  openInEditor: string;
  verified: string;
  provisional: string;
  propertiesSuffix: string;
  copyFailed: string;
};

const defaultInspectorLabels: InspectorSheetLabels = {
  pending: 'Review pending',
  synced: 'Synced',
  copied: 'Source copied',
  copySource: 'Copy source',
  openInEditor: 'Open in Editor',
  verified: 'Verified',
  provisional: 'Provisional',
  propertiesSuffix: ' properties',
  copyFailed: 'Select the path to copy it manually.',
};

export function InspectorSheet({
  title: targetTitle,
  targetControl,
  source,
  editorHref,
  rules,
  copyStatus,
  onCopySource,
  labels,
  renderRuleBadge,
  'aria-label': ariaLabel,
  className,
  style,
  children,
}: {
  title: string;
  targetControl?: ReactNode;
  source?: string;
  editorHref?: string;
  rules: readonly InspectorRule[];
  copyStatus?: 'copied' | 'failed';
  onCopySource?: () => void;
  labels?: Partial<InspectorSheetLabels>;
  renderRuleBadge?: (rule: InspectorRule) => ReactNode;
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const copy = { ...defaultInspectorLabels, ...labels };
  const provisional = rules.some((rule) => rule.status === 'provisional');
  const fileStart = source ? Math.max(source.lastIndexOf('/'), source.lastIndexOf('\\')) + 1 : 0;
  const copyActionLabel = copyStatus === 'copied' ? copy.copied : copy.copySource;

  return (
    <aside
      className={className}
      aria-label={ariaLabel ?? `${targetTitle}${copy.propertiesSuffix}`}
      style={{ ...stack, gap: 8, ...style }}
    >
      <div style={{ ...header, flexWrap: 'wrap' }}>
        {targetControl ?? <span style={title}>{targetTitle}</span>}
        <Badge tone={provisional ? 'warn' : 'ok'}>{provisional ? copy.pending : copy.synced}</Badge>
      </div>
      {source !== undefined && (
        <div className="j-copy-snippet j-inspect-source">
          <code dir="ltr" style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
            <span style={{ color: 'var(--juice-soft)' }}>{source.slice(0, fileStart)}</span><wbr />{source.slice(fileStart)}
          </code>
          {onCopySource && (
            <Tooltip label={copyActionLabel}>
              {(props) => (
                <button {...props} type="button" className="j-chip" aria-label={copyActionLabel} onClick={onCopySource}>
                  {copyStatus === 'copied' ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                </button>
              )}
            </Tooltip>
          )}
          {editorHref && (
            <Tooltip label={copy.openInEditor}>
              {(props) => <a {...props} className="j-chip" aria-label={copy.openInEditor} href={editorHref}><ExternalLink size={13} aria-hidden="true" /></a>}
            </Tooltip>
          )}
        </div>
      )}
      {copyStatus === 'failed' && <span role="status" style={muted}>{copy.copyFailed}</span>}
      {children}
      {rules.map((rule) => (
        <div key={rule.id} className="j-inspect-prop-card" data-variant={rule.status === 'provisional' ? 'dashed' : undefined}>
          <div style={{ ...between, flexWrap: 'wrap' }}>
            <strong style={title}>{rule.label}</strong>
            <span className="j-rule-state" style={{ ...row, ...muted, font: 'var(--juice-type-micro)' }}>
              {renderRuleBadge ? renderRuleBadge(rule) : (rule.status === 'verified' ? copy.verified : copy.provisional)}
              {rule.control}
            </span>
          </div>
          <span style={muted}>{rule.detail}</span>
        </div>
      ))}
    </aside>
  );
}

const inspectorTargets = [
  {
    name: 'Button',
    rule: 'Accessible name',
    review: 'Focus indicator',
    source: 'src/components/Button.tsx:42:8',
    requiredRule: 'The control has an accessible name.',
    reviewRule: 'The focus indicator is visible on every surface.',
  },
  {
    name: 'Text field',
    rule: 'Label association',
    review: 'Error message',
    source: 'src/components/TextField.tsx:24:5',
    requiredRule: 'The control is associated with its label.',
    reviewRule: 'The error message is announced after validation.',
  },
] as const;
const targetOptions = inspectorTargets.map(({ name }) => name);

export function FloatingInspectorSheet({ id = 'floating-inspector-sheet' }: { id?: string } = {}) {
  const [target, setTarget] = useState<(typeof inspectorTargets)[number]>(inspectorTargets[0]);
  const [targetMenu, setTargetMenu] = useState(false);
  const [verifiedTargets, setVerifiedTargets] = useState<ReadonlySet<string>>(() => new Set());
  const ruleMode = verifiedTargets.has(target.name) ? 'verified' : 'provisional';
  const [copyStatus, setCopyStatus] = useState<'copied' | 'failed'>();
  const copyRequest = useRef(0);

  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timeout = window.setTimeout(() => setCopyStatus(undefined), 1800);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  function selectTarget(name: string) {
    const next = inspectorTargets.find((item) => item.name === name);
    if (!next || next === target) return;
    copyRequest.current++;
    setCopyStatus(undefined);
    setTarget(next);
  }

  function toggleRuleMode() {
    setVerifiedTargets((current) => {
      const next = new Set(current);
      if (next.has(target.name)) next.delete(target.name);
      else next.add(target.name);
      return next;
    });
  }

  async function copySource() {
    const request = ++copyRequest.current;
    let result: 'copied' | 'failed';
    try {
      await navigator.clipboard.writeText(target.source);
      result = 'copied';
    } catch {
      result = 'failed';
    }
    if (request === copyRequest.current) setCopyStatus(result);
  }

  useJuiceAgentNode(id, 'FloatingInspectorSheet', { target: target.name, source: target.source, ruleMode, copyStatus }, {
    selectTarget,
    toggleRuleMode,
    copySource,
  });

  return (
    <div id={id} className="j-slab j-task-card">
      <InspectorSheet
        className="j-inspector-studio"
        title={target.name}
        targetControl={<BreadcrumbSelect label="Inspect element" value={target.name} options={targetOptions}
          open={targetMenu} onOpenChange={setTargetMenu} onChange={selectTarget} />}
        source={target.source}
        editorHref={`vscode://file/${target.source}`}
        rules={[
          { id: 'required', label: target.rule, detail: target.requiredRule, status: 'verified' },
          { id: 'review', label: target.review, detail: target.reviewRule, status: ruleMode,
            control: <Switch aria-label={`Verify ${target.review.toLowerCase()}`} checked={ruleMode === 'verified'} onChange={toggleRuleMode} /> },
        ]}
        copyStatus={copyStatus}
        onCopySource={copySource}
      />
    </div>
  );
}
