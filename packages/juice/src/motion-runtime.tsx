'use client';
import { createContext, forwardRef, useContext, type ComponentType, type ReactNode, type RefAttributes } from 'react';
import { AnimatePresence, LayoutGroup, LazyMotion, MotionConfigContext, domMax, m } from 'motion/react';

import type { JuiceMotionAdapter } from './behaviors.tsx';

// Server renders only need Motion's static markup, including in window-shimmed runtimes.
const features = typeof document === 'undefined' ? async () => domMax : domMax;

// Share the feature boundary throughout a provider tree. Individual primitives
// also work on their own without asking the app to set up Motion.
const FeaturesLoaded = createContext(false);

export function JuiceMotionBoundary({ children }: { children: ReactNode }) {
  const loaded = useContext(FeaturesLoaded);
  if (loaded) return <>{children}</>;
  return (
    <LazyMotion features={features}>
      <FeaturesLoaded.Provider value>{children}</FeaturesLoaded.Provider>
    </LazyMotion>
  );
}

function withFeatures<T, P extends object>(Element: ComponentType<P & RefAttributes<T>>) {
  return forwardRef<T, P>(function JuiceMotionElement(props, ref) {
    const hosted = useContext(FeaturesLoaded);
    const element = <Element {...(props as P)} ref={ref} />;
    return hosted ? element : <JuiceMotionBoundary>{element}</JuiceMotionBoundary>;
  });
}

// Keep every access to the m proxy behind one pure construction. Consumers
// that only read the host's reduced-motion context can drop the whole adapter.
export const BUILT_IN_MOTION_ADAPTER: Required<JuiceMotionAdapter> = /* @__PURE__ */ (() => ({
  div: withFeatures(m.div),
  span: withFeatures(m.span),
  button: withFeatures(m.button),
  path: withFeatures(m.path),
  AnimatePresence,
  LayoutGroup,
}))();

export function useHostMotionReduced() {
  return useContext(MotionConfigContext).reducedMotion;
}
