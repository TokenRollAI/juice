'use client';
import { useRef, useState } from 'react';
import { attachSegmentIndicator } from './track.ts';
import { resolveJuiceSpring, useIsomorphicLayoutEffect, useJuiceMotionEnabled, type JuiceSpring, type JuiceSpringPreset } from './behaviors.tsx';

/** Tabs and segmented controls measure the same bounded track as Vue. The
 * selected option keeps its CSS fill during SSR and the first measurement. */
export function useSegmentedIndicator(
  buttons: ReadonlyMap<string, HTMLElement>,
  selected: string | null | undefined,
  spring: JuiceSpringPreset | JuiceSpring = 'bouncy',
) {
  const animate = useJuiceMotionEnabled();
  const rail = useRef<HTMLSpanElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const track = useRef<ReturnType<typeof attachSegmentIndicator> | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    if (!rail.current || !pill.current || !rail.current.ownerDocument.defaultView) return;
    const indicator = attachSegmentIndicator(rail.current, pill.current, buttons, setReady);
    track.current = indicator;
    return () => { indicator.dispose(); track.current = undefined; };
  }, [buttons]);

  // A reordering or a new label can move a tab without changing its value.
  useIsomorphicLayoutEffect(() => {
    const config = resolveJuiceSpring(animate ? spring : 'instant', { bounded: true });
    if ('stiffness' in config) track.current?.sync(selected, true, config.stiffness, config.mass);
    else track.current?.sync(selected, false);
  });
  return { animate, rail, pill, ready };
}
