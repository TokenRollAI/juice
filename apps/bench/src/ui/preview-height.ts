import { useLayoutEffect, useRef } from 'react';
import { observeContentHeight } from '@tokenroll/juice/core';
import { useJuiceMotion } from '@tokenroll/juice';

// Keep the content in natural flow. Never reuse a desktop height after the
// column changes width, and let children that animate their own size lead.
export function usePreviewHeight(visible: boolean) {
  const body = useRef<HTMLDivElement>(null);
  const { active } = useJuiceMotion();
  useLayoutEffect(() => {
    const content = body.current;
    if (active && visible && content) return observeContentHeight(content);
  }, [active, visible]);
  return body;
}
