"use client";
import {
  forwardRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { clsx } from 'clsx';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  useMotionValue,
  useSpring,
  type HTMLMotionProps,
  type Transition,
} from 'motion/react';
import {
  JUICE_SPRINGS,
  chainEvent,
  useJuice,
  useJuicePress,
  useJuiceMotion,
  useIsomorphicLayoutEffect,
  type JuiceSpringPreset,
} from './behaviors.tsx';
import { BUILT_IN_MOTION_ADAPTER as motion, InheritSystemMotion, useHostMotionReduced } from './motion-runtime.tsx';
import type { JuiceSoundName } from './sound.ts';

export type JuiceButtonVariant = 'primary' | 'signal' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
export type JuiceButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';

export { JUICE_SPRINGS, type JuiceSpringPreset };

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
  const policy = !animate || (reducedMotion && hostReduced === 'always') ? 'always' : reducedMotion;
  return (
    <MotionConfig
      {...(policy && { reducedMotion: policy })}
      {...(!animate ? { transition: JUICE_SPRINGS.instant } : transition && { transition })}
    >
      <InheritSystemMotion enabled={!policy && !hostReduced}>
        <LayoutGroup id={layoutGroupId}>{children}</LayoutGroup>
      </InheritSystemMotion>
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
  spring?: JuiceSpringPreset;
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
      spring = 'snappy',
      pressScale = 0.965,
      disabled,
      className,
      children,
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
    const canAnimate = useJuiceMotion().active && !disabled;
    const { pressProps } = useJuicePress({ sound, disabled });

    return (
      <motion.button
        ref={ref}
        type={rest.type ?? 'button'}
        disabled={disabled}
        className={clsx(!unstyled && 'j-btn', className)}
        data-variant={unstyled ? undefined : variant}
        data-size={unstyled ? undefined : size}
        data-motion-press={canAnimate || undefined}
        data-pressed={pressProps['data-pressed']}
        whileTap={canAnimate ? { scale: pressScale, y: 0.5 } : undefined}
        transition={canAnimate ? JUICE_SPRINGS[spring] : JUICE_SPRINGS.instant}
        onPointerDown={chainEvent(onPointerDown as any, pressProps.onPointerDown as any)}
        onPointerUp={chainEvent(onPointerUp as any, pressProps.onPointerUp as any)}
        onPointerLeave={chainEvent(onPointerLeave as any, pressProps.onPointerLeave as any)}
        onPointerCancel={chainEvent(onPointerCancel as any, pressProps.onPointerCancel as any)}
        onKeyDown={chainEvent(onKeyDown as any, pressProps.onKeyDown as any)}
        onKeyUp={chainEvent(onKeyUp as any, pressProps.onKeyUp as any)}
        onBlur={chainEvent(onBlur as any, pressProps.onBlur as any)}
        {...rest}
      >
        {children}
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
  const canAnimate = useJuiceMotion().active;

  return (
    <motion.span
      aria-hidden="true"
      layoutId={canAnimate ? layoutId : undefined}
      transition={canAnimate ? JUICE_SPRINGS[spring] : JUICE_SPRINGS.instant}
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
export function useJuiceSpring(target: number, preset: JuiceSpringPreset = 'tactile') {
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
