"use client";
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { juiceTiming } from './motion-tokens.ts';
import { clsx } from 'clsx';
import type { MotionNodeOptions, MotionValue, SVGPathProperties, TransformProperties, Transition } from 'motion';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  useIsPresent,
  useMotionValue,
  useSpring,
} from 'motion/react';
import {
  JUICE_EASE,
  JUICE_SPRINGS,
  chainEvent,
  useJuice,
  useJuicePress,
  useJuiceMotion,
  useIsomorphicLayoutEffect,
  type JuiceSpring,
  type JuiceSpringPreset,
} from './behaviors.tsx';
import { BUILT_IN_MOTION_ADAPTER as motion, JuiceMotionBoundary, useHostMotionReduced } from './motion-runtime.tsx';
import type { JuiceSoundName } from './sound.ts';

// Use the public DOM types at the package boundary. Overlapping CSS/SVG keys
// (notably pathLength in newer csstype) must be resolved before mapping values.
type StyleProperties = Omit<CSSProperties, keyof TransformProperties | keyof SVGPathProperties> &
  TransformProperties & SVGPathProperties;
type HTMLMotionProps<Tag extends 'button' | 'div'> =
  Omit<ComponentPropsWithoutRef<Tag>, keyof MotionNodeOptions | 'style' | 'children'> &
  MotionNodeOptions & {
    style?: { [K in keyof StyleProperties]: StyleProperties[K] | MotionValue<number> | MotionValue<string> | MotionValue };
    children?: ReactNode | MotionValue<number> | MotionValue<string>;
  };

export type JuiceButtonVariant = 'primary' | 'signal' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
export type JuiceButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';

export { JUICE_SPRINGS, type JuiceSpringPreset };
export { resolveJuiceSpring, type JuiceSpring, type JuiceSpringOptions } from './behaviors.tsx';

/** Ready-made Motion variants calibrated to Juice DESIGN.md physics. */
export const JUICE_VARIANTS = {
  popIn: {
    initial: { opacity: 0, scale: 0.96, y: 4 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.97, y: 2 },
  },
  sheetUp: {
    initial: { opacity: 0, y: '100%' },
    animate: { opacity: 1, y: '0%' },
    exit: { opacity: 0, y: '100%' },
  },
  slideText: {
    initial: { opacity: 0, y: 6, filter: 'blur(2px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    exit: { opacity: 0, y: -6, filter: 'blur(2px)' },
  },
  fadeScale: {
    initial: { opacity: 0, scale: 0.985 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.985 },
  },
} as const;

export type JuiceMotionProviderProps = {
  children: ReactNode;
  /** Default Motion spring transition inherited by descendant `motion.*` nodes. */
  transition?: Transition;
  /** Inherits the host policy. A frozen Juice subtree always disables motion. */
  reducedMotion?: 'user' | 'always' | 'never';
  /** Optional LayoutGroup scope id to isolate shared `layoutId` animations inside this subtree. */
  layoutGroupId?: string;
};

/**
 * Activates real Motion spring physics, shared `layoutId` magnetic indicators,
 * and gesture inertia across all descendant Juice components while sharing your
 * host app's single `motion/react` runtime.
 */
export function JuiceMotionProvider({
  children,
  transition,
  reducedMotion,
  layoutGroupId,
}: JuiceMotionProviderProps) {
  const { animate } = useJuice();
  const hostReduced = useHostMotionReduced();
  const policy = !animate || hostReduced === 'always' ? 'always' : reducedMotion ?? 'user';
  return (
    <MotionConfig
      {...(policy && { reducedMotion: policy })}
      {...(!animate ? { transition: JUICE_SPRINGS.instant } : transition && { transition })}
    >
      <JuiceMotionBoundary>
        <LayoutGroup id={layoutGroupId}>{children}</LayoutGroup>
      </JuiceMotionBoundary>
    </MotionConfig>
  );
}

export type JuiceSpringButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  children?: ReactNode;
  variant?: JuiceButtonVariant;
  size?: JuiceButtonSize;
  /** Set `true` to skip `.j-btn` styling when composing with Tailwind / shadcn classes. */
  unstyled?: boolean;
  /** Procedural Web Audio voice played on pointer down, or `false` to silence. */
  sound?: JuiceSoundName | false;
  /** Spring preset for hover/press rebound. */
  spring?: JuiceSpringPreset | JuiceSpring;
  /** Tactile press compression scale (default `0.965`). */
  pressScale?: number;
};

/**
 * Calibrated spring button with pointer-down acoustic alignment and micro-compression.
 * Works both as a Juice styled button and `unstyled` inside Tailwind / shadcn projects.
 */
export const JuiceSpringButton = forwardRef<HTMLButtonElement, JuiceSpringButtonProps>(
  function JuiceSpringButton(
    {
      variant = 'primary',
      size = 'md',
      unstyled = false,
      sound = false,
      spring = 'bouncy',
      pressScale = juiceTiming.pressScale,
      disabled,
      className,
      children,
      onClickCapture,
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      onPointerCancel,
      onKeyDown,
      onKeyUp,
      onBlur,
      ...rest
    },
    ref,
  ) {
    const jm = useJuiceMotion();
    const { pressProps, contact } = useJuicePress({ sound, disabled });
    const down = jm.active && contact && spring !== 'instant';
    const motionProps = {
      initial: false as const,
      animate: { scale: down ? pressScale : 1, y: down ? 1 : 0 },
      transition: down ? { duration: juiceTiming.press.duration / 1000, ease: JUICE_EASE } : jm.spring(spring),
    };

    return (
      <motion.button
        ref={ref}
        type={rest.type ?? 'button'}
        disabled={disabled}
        className={clsx(!unstyled && 'j-btn', className)}
        data-variant={unstyled ? undefined : variant}
        data-size={unstyled ? undefined : size}
        data-motion-press="true"
        data-animate={jm.active ? undefined : 'off'}
        data-juice-pressable=""
        data-pressed={pressProps['data-pressed']}
        transition={jm.spring(spring)}
        onClickCapture={chainEvent(onClickCapture, pressProps.onClickCapture)}
        onPointerDown={chainEvent(onPointerDown as any, pressProps.onPointerDown as any)}
        onPointerUp={chainEvent(onPointerUp as any, pressProps.onPointerUp as any)}
        onPointerLeave={chainEvent(onPointerLeave as any, pressProps.onPointerLeave as any)}
        onPointerCancel={chainEvent(onPointerCancel as any, pressProps.onPointerCancel as any)}
        onKeyDown={chainEvent(onKeyDown as any, pressProps.onKeyDown as any)}
        onKeyUp={chainEvent(onKeyUp as any, pressProps.onKeyUp as any)}
        onBlur={chainEvent(onBlur as any, pressProps.onBlur as any)}
        {...rest}
      >
        <motion.span
          className={unstyled ? undefined : 'j-btn-content'}
          style={unstyled ? { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 'inherit' } : undefined}
          {...motionProps}
        >
          {children}
        </motion.span>
      </motion.button>
    );
  },
);

export type JuiceMorphPillProps = {
  /** Shared Motion `layoutId` — place inside the active item of ANY Tab, Nav, or SegmentedControl. */
  layoutId: string;
  className?: string;
  style?: CSSProperties;
  spring?: JuiceSpringPreset;
};

/**
 * Drop-in shared `layoutId` magnetic indicator pill.
 * Renders an absolutely positioned tactile keycap pill behind active tab/nav labels.
 */
export function JuiceMorphPill({
  layoutId,
  className,
  style,
  spring = 'tactile',
}: JuiceMorphPillProps) {
  const jm = useJuiceMotion();

  return (
    <motion.span
      aria-hidden="true"
      layoutId={jm.active ? layoutId : undefined}
      transition={jm.spring(spring, { bounded: true })}
      className={clsx('j-morph-pill', className)}
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 'inherit',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}

export type JuiceSwapProps = {
  /** Identifies a non-interactive visual state, e.g. a status or icon. */
  state: string | number;
  children: ReactNode;
  className?: string;
};

function SwapItem({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return (
    <motion.span
      aria-hidden={!present || undefined}
      initial={{ opacity: 0, y: 2 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -2, transition: { duration: 0.068, ease: JUICE_EASE } }}
      transition={{ duration: 0.135, delay: 0.02, ease: JUICE_EASE }}
      style={{ gridArea: '1/1', display: 'inline-flex', alignItems: 'center', gap: 'inherit' }}
    >
      {children}
    </motion.span>
  );
}

/** Expose the new state immediately, then let the old glyphs clear before the new ones settle. */
export function JuiceSwap({ state, children, className }: JuiceSwapProps) {
  const { active } = useJuiceMotion();
  return (
    <span
      className={clsx('j-swap', className)}
      style={{ display: 'inline-grid', placeItems: 'center', verticalAlign: 'middle', gap: 'inherit' }}
    >
      {active ? (
        <AnimatePresence initial={false}>
          <SwapItem key={state}>{children}</SwapItem>
        </AnimatePresence>
      ) : (
        <span key={state} style={{ gridArea: '1/1', display: 'inline-flex', alignItems: 'center', gap: 'inherit' }}>{children}</span>
      )}
    </span>
  );
}

export type JuicePresenceProps = {
  children?: ReactNode;
  mode?: 'sync' | 'popLayout' | 'wait';
  initial?: boolean;
};

/**
 * Ergonomic `AnimatePresence` wrapper that honors `<JuiceProvider animate={false}>`
 * for instant storyboard / screenshot frames.
 */
export function JuicePresence({
  children,
  mode = 'popLayout',
  initial = false,
}: JuicePresenceProps) {
  if (!useJuiceMotion().active) return <>{children}</>;
  return (
    <AnimatePresence mode={mode} initial={initial}>
      {children}
    </AnimatePresence>
  );
}

export type JuiceSurfaceProps = HTMLMotionProps<'div'> & {
  spring?: JuiceSpringPreset;
  /** Disable `.j-slab` chrome when applying custom Tailwind surfaces. */
  unstyled?: boolean;
};

/**
 * Layout-animated concentric hardware slab (`motion.div` with `layout="position"` or full `layout`).
 */
export const JuiceSurface = forwardRef<HTMLDivElement, JuiceSurfaceProps>(
  function JuiceSurface({ spring = 'fluid', unstyled = false, className, layout = true, ...rest }, ref) {
    const canAnimate = useJuiceMotion().active;

    return (
      <motion.div
        ref={ref}
        layout={canAnimate ? layout : false}
        transition={canAnimate ? JUICE_SPRINGS[spring] : JUICE_SPRINGS.instant}
        className={clsx(!unstyled && 'j-slab', className)}
        {...rest}
      />
    );
  },
);

/**
 * Reactive numeric spring hook backed by `motion/react` `useSpring`, calibrated
 * to Juice tactile presets and automatically snapping to target when `animate={false}`.
 */
export function useJuiceSpring(target: number, preset: JuiceSpringPreset = 'tactile'): MotionValue<number> {
  const active = useJuiceMotion().active && preset !== 'instant';
  const raw = useMotionValue(target);
  const springValue = useSpring(raw, JUICE_SPRINGS[preset]);

  useIsomorphicLayoutEffect(() => {
    if (active) {
      raw.set(target);
    } else {
      raw.jump(target);
      springValue.jump(target);
    }
  }, [target, active, raw, springValue]);

  return springValue;
}
