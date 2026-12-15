"use client";
/**
 * Juice Composable Headless Behaviors & Agent/Joplo Bridge
 * Inspired by ui-sdk.dev (@ui-sdk/core) + Joplo Engine Contract.
 *
 * Key Invariants:
 * 1. Dual-Driven State: Every component supports both uncontrolled (audience live play)
 *    and controlled (external React state or Joplo scripted timeline step).
 * 2. Engine-Clocked Determinism: When `animate: false` (e.g. Joplo storyboard / screenshot),
 *    transitions resolve immediately to their target steady state.
 * 3. Agent Bridge (`window.__juiceAgent`): Exposes `snapshot()`, `act(id, action, payload)`,
 *    and `query()` so AI agents or host players can read and drive components programmatically.
 */

import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from 'react';
import { BUILT_IN_MOTION_ADAPTER, useHostMotionReduced } from './motion-runtime.tsx';
import { getElementRef } from './react-compat.ts';
import { juiceBounce } from './motion-tokens.ts';
import { rovingIndex, startScrubGesture } from './track.ts';
import { observeJuicePress, pressEvents } from './press.ts';
import { clsx } from 'clsx';
import {
  isJuiceSoundEnabled,
  playJuiceSound,
  setJuiceSoundEnabled,
  subscribeJuiceSound,
  type JuiceSoundName,
} from './sound.ts';
import {
  ensureJuiceAgentBridge,
  notifyJuiceAgentNode,
  registerJuiceAgentNode,
  unregisterJuiceAgentNode,
  type JuiceAgentBridge,
  type JuiceAgentStep,
  type JuiceAgentResult,
  type JuiceAgentNodeEntry,
  type JuiceFill,
  type JuiceTheme,
} from './bridge.ts';

export {
  ensureJuiceAgentBridge,
  notifyJuiceAgentNode,
  registerJuiceAgentNode,
  unregisterJuiceAgentNode,
  type JuiceAgentBridge,
  type JuiceAgentStep,
  type JuiceAgentResult,
  type JuiceAgentNodeEntry,
  type JuiceFill,
  type JuiceTheme,
};

export type JuiceConfig = {
  theme: JuiceTheme;
  fill: JuiceFill;
  sound: boolean;
  /** When false, disables spring motion so static screenshots / storyboards settle at t=1 immediately. */
  animate: boolean;
  setTheme: (theme: JuiceTheme) => void;
  setFill: (fill: JuiceFill) => void;
  setSound: (enabled: boolean) => void;
  setAnimate: (animate: boolean) => void;
  playSound: (name: JuiceSoundName) => void;
};

const JuiceContext = createContext<JuiceConfig | null>(null);

export type JuiceProviderProps = {
  /** Default sizing follows the pointer and viewport. H5 opts an embedded surface into compact spacing. */
  device?: 'web' | 'mobile' | 'h5';
  defaultTheme?: JuiceTheme;
  defaultFill?: JuiceFill;
  defaultSound?: boolean;
  defaultAnimate?: boolean;
  theme?: JuiceTheme;
  fill?: JuiceFill;
  sound?: boolean;
  animate?: boolean;
  children: ReactNode;
};

export function JuiceProvider({
  device,
  defaultTheme,
  defaultFill,
  defaultSound,
  defaultAnimate,
  theme: controlledTheme,
  fill: controlledFill,
  sound: controlledSound,
  animate: controlledAnimate,
  children,
}: JuiceProviderProps) {
  const parentCtx = useContext(JuiceContext);
  const [internalTheme, setInternalTheme] = useState<JuiceTheme | undefined>(defaultTheme);
  const [internalFill, setInternalFill] = useState<JuiceFill | undefined>(defaultFill);
  const [internalSound, setInternalSound] = useState<boolean>(() =>
    controlledSound !== undefined
      ? controlledSound
      : defaultSound !== undefined
        ? defaultSound
        : parentCtx !== null
          ? parentCtx.sound
          : false,
  );
  const [internalAnimate, setInternalAnimate] = useState(defaultAnimate);

  const theme = controlledTheme ?? internalTheme ?? parentCtx?.theme ?? 'light';
  const fill = controlledFill ?? internalFill ?? parentCtx?.fill ?? 'slab';
  const sound = controlledSound ?? internalSound;
  const animate = parentCtx?.animate !== false && (controlledAnimate ?? internalAnimate ?? true);
  const hostReduced = useHostMotionReduced();
  const systemReduced = usePrefersReducedMotion();
  const moving = animate && hostReduced !== 'always' && !systemReduced;

  useEffect(() => {
    if (parentCtx === null || controlledSound !== undefined || defaultSound !== undefined) {
      setJuiceSoundEnabled(sound);
    }
  }, [sound, parentCtx, controlledSound, defaultSound]);

  useEffect(() => {
    return subscribeJuiceSound(() => {
      setInternalSound(isJuiceSoundEnabled());
    });
  }, []);

  const playSound = useCallback(
    (name: JuiceSoundName) => {
      if (sound) playJuiceSound(name);
    },
    [sound],
  );

  const value = useMemo<JuiceConfig>(
    () => ({
      theme,
      fill,
      sound,
      animate,
      setTheme: setInternalTheme,
      setFill: setInternalFill,
      setSound: (next: boolean) => {
        setInternalSound(next);
        setJuiceSoundEnabled(next);
      },
      setAnimate: setInternalAnimate,
      playSound,
    }),
    [theme, fill, sound, animate, playSound],
  );

  return (
    <JuiceContext.Provider value={value}>
      <div
        className="juice-root"
        {...pressEvents}
        data-theme={theme}
        data-juice-device={device}
        data-fill={fill === 'solid' ? 'dark' : theme === 'dark' ? 'dark' : 'light'}
        data-tone={fill}
        data-animate={moving ? 'on' : 'off'}
      >
        {children}
      </div>
    </JuiceContext.Provider>
  );
}

type FallbackJuiceSnapshot = {
  theme: JuiceTheme;
  fill: JuiceFill;
  sound: boolean;
  animate: boolean;
};

let fallbackJuiceState: FallbackJuiceSnapshot = {
  theme: 'light',
  fill: 'slab',
  sound: isJuiceSoundEnabled(),
  animate: true,
};

const fallbackJuiceListeners = new Set<() => void>();

function notifyFallbackJuice() {
  for (const listener of fallbackJuiceListeners) listener();
}

function updateFallbackJuice(patch: Partial<FallbackJuiceSnapshot>) {
  const next: FallbackJuiceSnapshot = { ...fallbackJuiceState, ...patch };
  if (
    next.theme === fallbackJuiceState.theme &&
    next.fill === fallbackJuiceState.fill &&
    next.sound === fallbackJuiceState.sound &&
    next.animate === fallbackJuiceState.animate
  ) {
    return;
  }
  fallbackJuiceState = next;
  notifyFallbackJuice();
}

let stopFallbackSound: (() => void) | undefined;
function subscribeFallbackJuice(listener: () => void): () => void {
  fallbackJuiceListeners.add(listener);
  stopFallbackSound ??= subscribeJuiceSound(() => updateFallbackJuice({ sound: isJuiceSoundEnabled() }));
  return () => {
    fallbackJuiceListeners.delete(listener);
    if (!fallbackJuiceListeners.size) {
      stopFallbackSound?.();
      stopFallbackSound = undefined;
    }
  };
}

const noSubscription = () => () => {};

function getFallbackJuiceSnapshot(): FallbackJuiceSnapshot {
  const currentSound = isJuiceSoundEnabled();
  if (fallbackJuiceState.sound !== currentSound) {
    fallbackJuiceState = { ...fallbackJuiceState, sound: currentSound };
  }
  return fallbackJuiceState;
}

const fallbackSetTheme = (next: JuiceTheme) => updateFallbackJuice({ theme: next });
const fallbackSetFill = (next: JuiceFill) => updateFallbackJuice({ fill: next });
const fallbackSetSound = (enabled: boolean) => {
  setJuiceSoundEnabled(enabled);
  updateFallbackJuice({ sound: enabled });
};
const fallbackSetAnimate = (next: boolean) => updateFallbackJuice({ animate: next });
const fallbackPlaySound = (name: JuiceSoundName) => {
  if (fallbackJuiceState.sound && isJuiceSoundEnabled()) {
    playJuiceSound(name);
  }
};

export function useJuice(): JuiceConfig {
  const ctx = useContext(JuiceContext);
  const fallback = useSyncExternalStore(
    ctx ? noSubscription : subscribeFallbackJuice,
    getFallbackJuiceSnapshot,
    getFallbackJuiceSnapshot,
  );

  // Ensure window.__juiceAgent is available even when used without <JuiceProvider>
  ensureJuiceAgentBridge();

  return useMemo<JuiceConfig>(() => {
    if (ctx) return ctx;
    return {
      theme: fallback.theme,
      fill: fallback.fill,
      sound: fallback.sound,
      animate: fallback.animate,
      setTheme: fallbackSetTheme,
      setFill: fallbackSetFill,
      setSound: fallbackSetSound,
      setAnimate: fallbackSetAnimate,
      playSound: fallbackPlaySound,
    };
  }, [ctx, fallback]);
}

// ---------------------------------------------------------------------------
// 1. Controllable State Behavior (Dual-Driven: Timeline Script + Free Play)
// ---------------------------------------------------------------------------

export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
}): [T, (next: T | ((prev: T) => T)) => void] {
  const [internal, setInternal] = useState<T>(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : internal;
  const currentRef = useRef(current);
  currentRef.current = current;

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === 'function' ? (next as (prev: T) => T)(currentRef.current) : next;
      if (!isControlled) {
        // Preserve the order of functional updates in the same React batch.
        currentRef.current = resolved;
        setInternal(resolved);
      }
      onChange?.(resolved);
    },
    [isControlled, onChange],
  );

  return [current, set];
}

// ---------------------------------------------------------------------------
// 2. Scrub Drag Behavior (Direct Manipulation Row / Slider + Keyboard Arrows)
// ---------------------------------------------------------------------------

export function useScrubDrag({
  value,
  min = 0,
  max = 100,
  step = 1,
  continuous = false,
  disabled = false,
  panY = false,
  onChange,
  onScrubSound,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  /** Track the pointer continuously. Keep step for keys and sound detents. */
  continuous?: boolean;
  disabled?: boolean;
  /** Set with touch-action: pan-y to preserve vertical scrolling through this track. */
  panY?: boolean;
  onChange: (next: number) => void;
  onScrubSound?: () => void;
}) {
  const [held, setHeld] = useState(false);
  const trackRef = useRef<HTMLElement | null>(null);
  const lastPointerValue = useRef(value);
  const gesture = useRef<ReturnType<typeof startScrubGesture> | null>(null);

  const clampAndSnap = useCallback(
    (raw: number) => {
      const clamped = Math.min(max, Math.max(min, raw));
      const stepped = Math.round((clamped - min) / step) * step + min;
      return Number(Math.min(max, Math.max(min, stepped)).toFixed(4));
    },
    [min, max, step],
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || disabled) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const raw = min + ratio * (max - min);
      const next = continuous ? Number(raw.toFixed(4)) : clampAndSnap(raw);
      const previous = lastPointerValue.current;
      if (next === previous) return;
      lastPointerValue.current = next;
      if (!continuous || clampAndSnap(next) !== clampAndSnap(previous)) onScrubSound?.();
      onChange(next);
    },
    [clampAndSnap, continuous, disabled, max, min, onChange, onScrubSound],
  );

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled || e.button !== 0 || gesture.current !== null) return;
      gesture.current = startScrubGesture(e, panY);
      // A reset or controlled update between drags can change the starting step.
      lastPointerValue.current = value;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setHeld(true);
      const x = gesture.current.read(e);
      if (x !== undefined) updateFromClientX(x);
    },
    [disabled, panY, updateFromClientX, value],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const x = gesture.current?.read(e);
      if (x !== undefined) updateFromClientX(x);
    },
    [updateFromClientX],
  );

  const onPointerUp = useCallback((e?: ReactPointerEvent<HTMLElement>) => {
    if (e && gesture.current?.id !== e.pointerId) return;
    if (e?.type === 'pointerup' && e.pointerType === 'touch' && panY) {
      const x = gesture.current?.read(e, true);
      if (x !== undefined) updateFromClientX(x);
    }
    gesture.current = null;
    setHeld(false);
  }, [panY, updateFromClientX]);

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      const largeStep = Math.max(step, (max - min) / 10);
      let next: number | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = clampAndSnap(value + step);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = clampAndSnap(value - step);
      else if (e.key === 'PageUp') next = clampAndSnap(value + largeStep);
      else if (e.key === 'PageDown') next = clampAndSnap(value - largeStep);
      else if (e.key === 'Home') next = min;
      else if (e.key === 'End') next = max;

      if (next === null) return;
      e.preventDefault();
      if (next !== value) {
        onScrubSound?.();
        onChange(next);
      }
    },
    [clampAndSnap, disabled, max, min, onChange, onScrubSound, step, value],
  );

  const percent = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return {
    trackRef,
    held,
    percent,
    scrubProps: {
      role: 'slider' as const,
      tabIndex: disabled ? -1 : 0,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': value,
      'data-held': held ? 'true' : undefined,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onLostPointerCapture: onPointerUp,
      onKeyDown,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Roving Focus Behavior (Keyboard Navigation across List / Command / Tabs)
// ---------------------------------------------------------------------------

export function useRovingFocus<T extends string>({
  items,
  active,
  onSelect,
  orientation = 'vertical',
}: {
  items: readonly T[];
  active: T;
  onSelect: (item: T) => void;
  orientation?: 'horizontal' | 'vertical' | 'both';
}) {
  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if (!items.length || e.defaultPrevented || e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
      const idx = Math.max(0, items.indexOf(active));
      const rtl = (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
        e.currentTarget.ownerDocument.defaultView?.getComputedStyle(e.currentTarget).direction === 'rtl';
      const target = rovingIndex(e.key, idx, items.length, orientation, rtl);
      if (target === undefined) return;
      e.preventDefault();
      const next = items[target];
      if (next !== undefined) onSelect(next);
    },
    [active, items, onSelect, orientation],
  );

  return { onKeyDown };
}

// ---------------------------------------------------------------------------
// 4. UI SDK-Style Agent Bridge (`window.__juiceAgent`: snapshot / act / query)
// ---------------------------------------------------------------------------

export function useJuiceAgentNode(
  id: string | undefined,
  type: string,
  state: Record<string, unknown>,
  actions: Record<string, (payload?: any) => unknown>,
) {
  const latest = useRef({ state, actions });
  useIsomorphicLayoutEffect(() => {
    const previous = latest.current.state;
    latest.current = { state, actions };
    if (!id || state === previous) return;
    const keys = Object.keys(state);
    if (keys.length !== Object.keys(previous).length ||
        keys.some(key => !Object.hasOwn(previous, key) || !Object.is(state[key], previous[key]))) {
      notifyJuiceAgentNode(id);
    }
  }, [id, state, actions]);

  useIsomorphicLayoutEffect(() => {
    if (!id) return;
    return registerJuiceAgentNode({
      id,
      type,
      getState: () => latest.current.state,
      getActions: () => Object.keys(latest.current.actions),
      act(action, payload) {
        const actions = latest.current.actions;
        if (!Object.hasOwn(actions, action) || typeof actions[action] !== 'function') return false;
        return actions[action](payload) !== false;
      },
    });
  }, [id, type]);
}

// ---------------------------------------------------------------------------
// 5. SSR-Safe Layout Effect, Native Reduced Motion, and `asChild` / `render` Slot
// ---------------------------------------------------------------------------

export const useIsomorphicLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

let motionMedia: MediaQueryList | undefined;
const reducedListeners = new Set<() => void>();
const notifyMotionChange = () => reducedListeners.forEach(listener => listener());

function getMotionMedia() {
  return motionMedia ??= typeof window === 'undefined' ? undefined : window.matchMedia?.('(prefers-reduced-motion: reduce)');
}

function subscribeReduced(listener: () => void) {
  const media = getMotionMedia();
  if (!reducedListeners.size) media?.addEventListener('change', notifyMotionChange);
  reducedListeners.add(listener);
  return () => {
    reducedListeners.delete(listener);
    if (!reducedListeners.size) media?.removeEventListener('change', notifyMotionChange);
  };
}

const reducedSnapshot = () => getMotionMedia()?.matches ?? false;
const serverReducedSnapshot = () => false;

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReduced, reducedSnapshot, serverReducedSnapshot);
}

export type RenderProp<P = Record<string, unknown>> = ReactElement | ((props: P) => ReactElement);

export type SlottableProps<P = Record<string, unknown>> = {
  asChild?: boolean;
  render?: RenderProp<P>;
};

export function assignRef<T>(ref: Ref<T> | undefined, value: T | null): (() => void) | void {
  if (typeof ref === 'function') return ref(value) ?? undefined;
  if (ref && typeof ref === 'object') {
    (ref as { current: T | null }).current = value;
  }
}

export function composeRefs<T>(...refs: Array<Ref<T> | undefined>): (node: T | null) => (() => void) | void {
  return (node: T | null) => {
    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      const cleanup = assignRef(ref, node);
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    }
    if (cleanups.length > 0) {
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }
  };
}

export function chainEvent<E extends SyntheticEvent>(
  first?: (event: E) => void,
  second?: (event: E) => void,
): ((event: E) => void) | undefined {
  if (!first) return second;
  if (!second) return first;
  return (event: E) => {
    first(event);
    if (!event.defaultPrevented) second(event);
  };
}

type AnyRecord = Record<string, any>;

const CHAINABLE_EVENTS = [
  'onClick',
  'onClickCapture',
  'onPointerDownCapture',
  'onKeyDownCapture',
  'onKeyDown',
  'onKeyUp',
  'onPointerDown',
  'onPointerUp',
  'onPointerCancel',
  'onPointerEnter',
  'onPointerLeave',
  'onPointerMove',
  'onMouseDown',
  'onMouseEnter',
  'onMouseLeave',
  'onFocus',
  'onBlur',
  'onContextMenu',
] as const;

export function renderSlottedElement<E extends HTMLElement = HTMLElement>(
  element: ReactElement,
  slotProps: AnyRecord,
  ref?: Ref<E>,
  options?: { asChild?: boolean; children?: ReactNode; wrapChildren?: (childContent: ReactNode) => ReactNode },
): ReactElement {
  if (!isValidElement<AnyRecord>(element)) {
    throw new Error('Slotted component (asChild/render) requires a single valid React element.');
  }
  const child = element.props;
  const childRef = getElementRef<E>(element);

  const merged: AnyRecord = { ...slotProps, ...child };

  // Keep ARIA / data attributes from slotProps unless child explicitly overrides them
  for (const key of Object.keys(slotProps)) {
    if ((key.startsWith('aria-') || key.startsWith('data-')) && child[key] === undefined) {
      merged[key] = slotProps[key];
    }
  }

  // Only pass `type` when rendering a native `<button>` or when child already defines `type`
  if (element.type !== 'button' && child.type === undefined) {
    delete merged.type;
  } else {
    merged.type = child.type ?? slotProps.type ?? (element.type === 'button' ? 'button' : undefined);
  }

  if (slotProps.disabled || child.disabled) {
    merged.disabled = true;
  }

  merged.className = clsx(slotProps.className, child.className);
  if (slotProps.style || child.style) {
    merged.style = { ...(slotProps.style as CSSProperties), ...(child.style as CSSProperties) };
  }

  for (const evt of CHAINABLE_EVENTS) {
    if (child[evt] && slotProps[evt]) {
      merged[evt] = chainEvent(child[evt], slotProps[evt]);
    } else if (slotProps[evt]) {
      merged[evt] = slotProps[evt];
    }
  }

  const baseChildren = options?.asChild ? child.children : (options?.children ?? child.children);
  merged.children = options?.wrapChildren ? options.wrapChildren(baseChildren) : baseChildren;
  merged.ref = composeRefs(childRef, ref);

  return cloneElement(element, merged);
}

// ---------------------------------------------------------------------------
// 6. Calibrated Spring Physics, Optional Motion Adapter & Tactile Press Hook
// ---------------------------------------------------------------------------

/** Silky deceleration curve used for smooth opacity/fade/exit tweens. */
export const JUICE_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Calibrated Juice tactile spring presets (plain objects — zero runtime
 * dependency on `motion`, directly consumable by `motion/react` or custom engines).
 * Tuned for smooth, organic, Apple/Family-grade deceleration without stiffness or buzz.
 */
export const JUICE_SPRINGS = {
  /** Responsive button release, chip toggle, icon swap */
  snappy: { type: 'spring' as const, stiffness: 320, damping: 27, mass: 0.9 },
  /** Measured indicators, tabs and switch thumbs */
  tactile: { type: 'spring' as const, stiffness: 260, damping: 25, mass: 0.95 },
  /** Cushioned organic bounce for rating stars, orbs, playful micro-detents */
  bouncy: juiceBounce,
  /** Drawers, dialogs and floating popovers */
  sheet: { type: 'spring' as const, stiffness: 220, damping: 27, mass: 0.96 },
  /** Liquid morph cards, layout height shifts, accordion reveals, step slides */
  fluid: { type: 'spring' as const, stiffness: 190, damping: 25, mass: 1.0 },
  /** Deterministic 0ms settle for `animate={false}` and `prefers-reduced-motion` */
  instant: { duration: 0 as const },
} as const;

export type JuiceSpringPreset = keyof typeof JUICE_SPRINGS;

export type JuiceSpring = Readonly<{ type: 'spring'; stiffness: number; damping: number; mass: number }>;
export type JuiceSpringOptions = {
  /** Scale time while preserving the spring's damping ratio. */
  speed?: number;
  /** Keep indicators inside their tracks, even across opposite-edge jumps. */
  bounded?: boolean;
};

/** Unconstrained effects keep their rebound. A track needs a monotonic approach
 * to each end point. Critical damping scales with both mass and stiffness. */
export function resolveJuiceSpring(
  spring?: Exclude<JuiceSpringPreset, 'instant'> | JuiceSpring,
  options?: JuiceSpringOptions,
): JuiceSpring & { velocity?: number };
export function resolveJuiceSpring(
  spring: JuiceSpringPreset | JuiceSpring,
  options?: JuiceSpringOptions,
): (JuiceSpring & { velocity?: number }) | typeof JUICE_SPRINGS.instant;
export function resolveJuiceSpring(
  spring: JuiceSpringPreset | JuiceSpring = 'bouncy',
  { speed = 1, bounded = false }: JuiceSpringOptions = {},
) {
  if (spring === 'instant') return JUICE_SPRINGS.instant;
  const source = typeof spring === 'string' ? JUICE_SPRINGS[spring] : spring;
  const rate = Number.isFinite(speed) && speed > 0 ? speed : 1;
  if (rate === 1 && !bounded) return source;
  const stiffness = Number((source.stiffness * rate * rate).toPrecision(12));
  const damping = Number((source.damping * rate).toPrecision(12));
  return {
    type: 'spring' as const,
    stiffness,
    mass: source.mass,
    damping: bounded ? Math.max(damping, 2 * Math.sqrt(stiffness * source.mass)) : damping,
    // Discard a previous segment's launch velocity on retarget. Motion starts
    // the next segment at the current position rather than the previous goal.
    ...(bounded && { velocity: 0 }),
  };
}

export type JuiceMotionAdapter = {
  div: ComponentType<any>;
  span: ComponentType<any>;
  button: ComponentType<any>;
  path?: ComponentType<any>;
  AnimatePresence: ComponentType<any>;
  LayoutGroup: ComponentType<any>;
};

export const JuiceMotionAdapterContext = createContext<JuiceMotionAdapter | null>(null);

export type JuiceMotionRuntime = {
  enabled: boolean;
  active: boolean;
  adapter: JuiceMotionAdapter;
  /** Returns a calibrated spring preset, automatically collapsing to `{ duration: 0 }` when motion is off. */
  spring: (preset?: JuiceSpringPreset | JuiceSpring, options?: JuiceSpringOptions) => ReturnType<typeof resolveJuiceSpring>;
};

/** Read just the animation policy. CSS and measured controls never need the
 * layout engine, even when a JuiceProvider supplies their theme. */
export function useJuiceMotionEnabled(): boolean {
  const { animate } = useJuice();
  const reducedMotion = usePrefersReducedMotion();
  const hostReduced = useHostMotionReduced();
  return animate && hostReduced !== 'always' && !reducedMotion;
}

export function useJuiceMotion(): JuiceMotionRuntime {
  const adapter = useContext(JuiceMotionAdapterContext) ?? BUILT_IN_MOTION_ADAPTER;
  const shouldAnimate = useJuiceMotionEnabled();

  return useMemo(
    () => ({
      enabled: true,
      active: shouldAnimate,
      adapter,
      spring: (preset: JuiceSpringPreset | JuiceSpring = 'bouncy', options?: JuiceSpringOptions) =>
        shouldAnimate ? resolveJuiceSpring(preset, options) : JUICE_SPRINGS.instant,
    }),
    [adapter, shouldAnimate],
  );
}

export type UseJuicePressOptions = {
  /** Procedural Web Audio voice fired on pointer down / keyboard press, or `false` to silence. */
  sound?: JuiceSoundName | false;
  disabled?: boolean;
  onPressStart?: () => void;
  onPressEnd?: () => void;
};

/**
 * Framework-friendly tactile enhancer hook: injects instant pointer-down
 * depression (`data-pressed="true"`), keyboard Space/Enter feedback, and
 * frame-aligned procedural sound onto any button, Radix trigger or motion.button.
 * `pressed` follows the physical gesture. `contact` stays visible for brief taps.
 */
export function useJuicePress({
  sound = false,
  disabled = false,
  onPressStart,
  onPressEnd,
}: UseJuicePressOptions = {}) {
  const { playSound } = useJuice();
  const [pressed, setPressed] = useState(false);
  const [contact, setContact] = useState(false);

  const pressing = useRef(false);
  const end = useCallback(() => {
    if (!pressing.current) return;
    pressing.current = false;
    setPressed(false);
    onPressEnd?.();
  }, [onPressEnd]);
  const showContact = useCallback((event: SyntheticEvent<HTMLElement>) => {
    if (disabled || !observeJuicePress(event, () => {
      // Window blur and lost pointer capture can end contact without a
      // corresponding keyup, pointerup or blur on the button itself.
      end();
      setContact(false);
    })) return false;
    setContact(true);
    return true;
  }, [disabled, end]);
  const start = useCallback((event: SyntheticEvent<HTMLElement>) => {
    if (pressing.current || !showContact(event)) return;
    pressing.current = true;
    setPressed(true);
    if (sound !== false) playSound(sound);
    onPressStart?.();
  }, [showContact, sound, playSound, onPressStart]);

  useEffect(() => {
    if (disabled) end();
  }, [disabled, end]);

  const pressProps = useMemo(
    () => ({
      'data-pressed': pressed ? ('true' as const) : undefined,
      onClickCapture: (event: SyntheticEvent<HTMLElement>) => { showContact(event); },
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
        if (event.button !== 0 || !event.isPrimary) return;
        start(event);
      },
      onPointerUp: end,
      onPointerLeave: end,
      onPointerCancel: end,
      onBlur: end,
      onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
        if (event.repeat || event.nativeEvent.isComposing) return;
        if (event.key === ' ' || event.key === 'Enter') start(event);
      },
      onKeyUp: (event: ReactKeyboardEvent<HTMLElement>) => {
        if (event.key === ' ' || event.key === 'Enter') end();
      },
    }),
    [pressed, showContact, start, end],
  );

  return { pressed, contact: contact && !disabled, pressProps };
}
