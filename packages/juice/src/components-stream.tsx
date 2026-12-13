'use client';

import { useRef, type HTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { useIsomorphicLayoutEffect, useJuiceMotionEnabled } from './behaviors.tsx';
import { displayText, patchText, type StreamingTextStatus } from './streaming.ts';

export type { StreamingTextStatus } from './streaming.ts';

export type StreamingTextProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'dangerouslySetInnerHTML'> & {
  /** The complete plain text received so far, including any retained partial answer. */
  text: string;
  /** The parent owns the stream, its timing, and pause or retry actions. */
  status?: StreamingTextStatus;
  /** Only visible while actively receiving text. Never included in a selection. */
  caret?: boolean;
};

/** An inline, selectable stream. Only the host decides when to move the reading viewport. */
export function StreamingText({ text, status = 'done', caret = true, className, ...rest }: StreamingTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionEnabled = useJuiceMotionEnabled();
  const visible = displayText(text, status);
  // Render the full initial value on the server. From then on, append to the same
  // Text node, as assigning textContent for each delta would clear a reader's selection.
  const initial = useRef(visible);
  useIsomorphicLayoutEffect(() => {
    if (ref.current) patchText(ref.current, visible);
  }, [visible]);
  return (
    <span
      {...rest}
      ref={ref}
      className={clsx('j-stream-text', className)}
      data-status={status}
      data-caret={caret && status === 'streaming' ? 'true' : undefined}
      data-animate={motionEnabled ? undefined : 'off'}
      aria-busy={status === 'streaming'}
    >
      {initial.current}
    </span>
  );
}
