'use client';
import { useRef } from 'react';
import { observeContentHeight } from './auto-height.ts';
import { useIsomorphicLayoutEffect } from './behaviors.tsx';

/** Measure the content, animate its unpadded parent. Keep dragged rows unclipped. */
export function useContentHeight(enabled: boolean, clip = true) {
  const body = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (enabled && body.current) return observeContentHeight(body.current, { clip, immediate: true });
  }, [enabled, clip]);
  return body;
}
