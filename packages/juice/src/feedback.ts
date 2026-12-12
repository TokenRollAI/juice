/** Reaction artwork, picker positioning and hold gesture timing. */
export type ReactionKind = 'heart' | 'clap' | 'spark' | 'fire' | 'smile';

export type ReactionItem = {
  kind: ReactionKind;
  label?: string;
  /** Total from other people. Your own vote is added exactly once. */
  baseCount?: number;
  disabled?: boolean;
};

export const marks: Record<ReactionKind, { label: string; shape: string; detail?: string; accent?: string }> = {
  heart: {
    label: 'Love',
    shape: 'M12 20.4C10.2 19.2 2.3 14.1 2.3 8.8 2.3 3.5 8.8 1.7 12 6.5 15.2 1.7 21.7 3.5 21.7 8.8 21.7 14.1 13.8 19.2 12 20.4Z',
    detail: 'M5.6 9.3c0-1.1.7-2 1.6-2.2',
  },
  clap: {
    label: 'Clap',
    shape: 'M8.6 20.9 2.2 14a1.4 1.4 0 0 1 2-2l2.6 2.2L3.4 9.5a1.36 1.36 0 0 1 2.1-1.7l3.8 4.4-3.6-5.5A1.38 1.38 0 0 1 8 5.1l4 5.5-2.5-4.2a1.3 1.3 0 0 1 2.2-1.4l4.5 6.7-.2-2.1c-.2-2.1 2.5-2.6 2.9-.6l1.2 5c1.6 7.1-6.7 11.2-11.5 6.9Z',
    detail: 'M16.2 11.7c-1.7 1-2.8 2.4-2.8 4.4',
    accent: 'm15 3 .1-1.3M18 4l1.1-1.6M20.5 6l1.7-.6',
  },
  spark: {
    label: 'Brilliant',
    shape: 'M10.4 3.1Q11.7 11 19 12.4q1.9.5 0 1.1-7.3 1.3-8.6 8.1-.5 1.7-1.1 0Q8.1 14.8 1.7 13.5q-1.7-.6 0-1.1Q8 11 9.3 3.1q.6-1.7 1.1 0Z',
    accent: 'M18.5 1.7v6.1M15.5 4.8h6.1M20.5 17v4m-2-2h4',
  },
  fire: {
    label: 'On fire',
    shape: 'M11.3 1.9c.9 5.5-3.9 6.5-4.2 10.6a6 6 0 0 1-2.3-3.2c-4.2 7.3 1.6 12.8 7.1 12.8 5 0 8.6-3.2 8.6-8.2 0-3.1-1.5-5.1-3.6-7a6.6 6.6 0 0 1-1 3.4c-.2-3.8-2.1-6.7-4.6-8.4Z',
    detail: 'M10.4 18.5c-1.3-2 .4-3.5 1.7-5.1.2 1.4 2.7 2.5 1.7 5.1',
  },
  smile: {
    label: 'Smile',
    shape: 'M21.9 12a9.9 9.9 0 1 1-19.8 0 9.9 9.9 0 1 1 19.8 0Z',
    detail: 'M8.4 9.2v1.2m7.2-1.2v1.2M7.7 14.1c1.9 3.9 6.7 3.9 8.6 0',
  },
};

export const defaultReactions: readonly ReactionItem[] = [
  { kind: 'heart' }, { kind: 'clap' }, { kind: 'spark' }, { kind: 'fire' }, { kind: 'smile' },
];

// Keep the picker in the same DOM tree for inherited theme variables and logical tab order.
// The top layer avoids clipping in a feed with its own scroll port.
export function placePicker(anchor: HTMLElement, panel: HTMLElement) {
  const win = anchor.ownerDocument.defaultView!;
  const place = () => {
    const a = anchor.getBoundingClientRect();
    // Measure the unscaled box, including the frame where the picker opens.
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const x = Math.max(8, Math.min(a.left + (a.width - width) / 2, win.innerWidth - width - 8));
    const above = a.top >= height + 16;
    panel.style.left = x + 'px';
    panel.style.top = Math.max(8, above ? a.top - height - 8 : a.bottom + 8) + 'px';
    panel.style.transformOrigin = (a.left + a.width / 2 - x) + 'px ' + (above ? 'bottom' : 'top');
  };
  if (panel.showPopover) {
    panel.setAttribute('popover', 'manual');
    panel.showPopover();
  }
  place();
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
  observer?.observe(anchor);
  observer?.observe(panel);
  win.addEventListener('scroll', place, true);
  win.addEventListener('resize', place);
  return () => {
    win.removeEventListener('scroll', place, true);
    win.removeEventListener('resize', place);
    observer?.disconnect();
    if (panel.hidePopover && panel.matches(':popover-open')) panel.hidePopover();
  };
}

export type HoldPhase = 'idle' | 'holding' | 'ready' | 'armed' | 'early';

export const holdLabels = {
  idle: 'Hold to archive', holding: 'Keep holding', ready: 'Release to archive', armed: 'Confirm archive',
  early: 'Hold a little longer', confirmed: 'Archived', undo: 'Undo',
  instructions: 'Hold and release when ready, or press Enter twice. Escape cancels.',
};

// A gesture owns one clock and one input. A press effect can survive pointerup;
// it must never extend the time available to authorize an action.
export function trackHold(
  button: HTMLButtonElement, pointer: number | null, duration: number,
  showReady: () => void, finish: (result: 'confirm' | 'early' | 'cancel') => void,
) {
  const doc = button.ownerDocument;
  const win = doc.defaultView!;
  const start = win.performance.now();
  const controller = new win.AbortController();
  const options = { capture: true, signal: controller.signal };
  let frame = 0;
  let ready = false;
  function stop() {
    controller.abort();
    win.cancelAnimationFrame(frame);
    button.style.removeProperty('--j-delight-charge');
    if (pointer !== null && button.hasPointerCapture?.(pointer)) button.releasePointerCapture(pointer);
  }
  function end(inside: boolean) {
    if (controller.signal.aborted) return;
    stop();
    finish(!inside || button.matches(':disabled') || !button.isConnected ? 'cancel' : ready ? 'confirm' : 'early');
  }
  function tick() {
    const progress = Math.min(1, (win.performance.now() - start) / duration);
    button.style.setProperty('--j-delight-charge', String(progress));
    if (progress < 1) frame = win.requestAnimationFrame(tick);
    else {
      ready = true;
      showReady();
    }
  }
  function inside(e: PointerEvent) {
    const r = button.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }
  const cancel = () => end(false);
  button.addEventListener('blur', cancel, options);
  win.addEventListener('blur', cancel, { signal: controller.signal });
  win.addEventListener('pagehide', cancel, options);
  doc.addEventListener('visibilitychange', cancel, options);
  doc.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  }, options);
  if (pointer !== null) {
    if (button.hasPointerCapture?.(pointer) === false && button.setPointerCapture) {
      try { button.setPointerCapture(pointer); } catch { /* Input may already have ended. Window handles release. */ }
    }
    win.addEventListener('pointermove', e => { if (e.pointerId === pointer && !inside(e)) cancel(); }, options);
    win.addEventListener('pointerup', e => { if (e.pointerId === pointer) end(inside(e)); }, options);
    win.addEventListener('pointercancel', e => { if (e.pointerId === pointer) cancel(); }, options);
    button.addEventListener('lostpointercapture', e => { if (e.pointerId === pointer) cancel(); }, options);
    button.addEventListener('contextmenu', e => e.preventDefault(), options);
  } else {
    win.addEventListener('keyup', e => {
      if (e.key === ' ') { e.preventDefault(); end(true); }
    }, options);
  }
  tick();
  return stop;
}

export type ProgressButtonStatus = 'idle' | 'pending' | 'success' | 'error';

export const progressLabels = {
  idle: 'Export notes', pending: 'Exporting', success: 'Exported', error: 'Export failed',
  retry: 'Retry', cancel: 'Cancel export',
};
