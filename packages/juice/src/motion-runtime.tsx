"use client";
import { createContext, forwardRef, useContext, type ComponentType, type ContextType, type ReactNode, type RefAttributes } from 'react';
import { AnimatePresence, LayoutGroup, LazyMotion, MotionConfigContext, domMax, m } from 'motion/react';

import type { JuiceMotionAdapter } from './behaviors.tsx';

// Server renders only need Motion's static markup, including in window-shimmed runtimes.
const features = typeof document === 'undefined' ? async () => domMax : domMax;

function withFeatures<T, P extends object>(Element: ComponentType<P & RefAttributes<T>>) {
  return forwardRef<T, P>(function JuiceMotionElement(props, ref) {
    return (
      <LazyMotion features={features}>
        <Element {...props as P} ref={ref} />
      </LazyMotion>
    );
  });
}

export const BUILT_IN_MOTION_ADAPTER: Required<JuiceMotionAdapter> = {
  div: withFeatures(m.div),
  span: withFeatures(m.span),
  button: withFeatures(m.button),
  path: withFeatures(m.path),
  AnimatePresence,
  LayoutGroup,
};

// Motion 11/12 give the bare context and an explicit "never" provider
// identical public fields. Capture the default object once so OS preferences
// still apply without a provider, while an explicit host "never" wins.
const defaultConfig: ContextType<typeof MotionConfigContext> = Reflect.get(MotionConfigContext, '_currentValue');
const ImplicitPolicy = createContext<ContextType<typeof MotionConfigContext> | null>(null);

export function InheritSystemMotion({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const config = useContext(MotionConfigContext);
  return <ImplicitPolicy.Provider value={enabled ? config : null}>{children}</ImplicitPolicy.Provider>;
}

export function useHostMotionReduced() {
  const config = useContext(MotionConfigContext);
  const implicit = useContext(ImplicitPolicy);
  return config === defaultConfig || config === implicit ? undefined : config.reducedMotion;
}
