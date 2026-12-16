import { juiceTiming } from './motion-tokens.ts';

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

// An isolated edit can ease into place. Successive measurements arrive
// before that easing ends, so maintain velocity between samples instead.
const lastMeasurement = /* @__PURE__ */ new WeakMap<HTMLElement, { time: number; percent: number }>();
export function syncProgress(fill: HTMLElement | null, percent: number | null) {
  if (!fill?.toggleAttribute) return;
  const now = performance.now();
  const previous = lastMeasurement.get(fill);
  // Starting a new run must not spend its first readings travelling backwards.
  fill.toggleAttribute('data-restart', percent === 0 && previous?.percent === 100);
  fill.toggleAttribute('data-streaming', percent !== null && previous !== undefined &&
    percent > previous.percent && percent - previous.percent <= 10 && now - previous.time < juiceTiming.swap.duration);
  if (percent === null) lastMeasurement.delete(fill);
  else lastMeasurement.set(fill, { time: now, percent });
}

// Reaching the end of a measurement and receiving a successful result can
// be separate events. Pass "active" while the task still awaits confirmation.
export type ProgressStatus = 'active' | 'paused' | 'error';

export function progressReading({
  value, min = 0, max = 100, status, valueLabel, indeterminateLabel = 'In progress',
}: {
  value: number | null;
  min?: number;
  max?: number;
  status?: ProgressStatus;
  valueLabel?: string;
  indeterminateLabel?: string;
}) {
  const low = Number.isFinite(min) ? min : 0;
  const high = Number.isFinite(max) ? max : 100;
  const now = high > low && value !== null && Number.isFinite(value)
    ? Math.min(high, Math.max(low, value)) : undefined;
  const percent = now === undefined ? null : 100 * ((now - low) / (high - low));
  const state = status ?? (now === high ? 'complete' : 'active');
  const rounded = percent === null ? null : now === high ? 100 : Math.min(99, Math.round(percent));
  const message = status === 'paused' ? 'Paused' : status === 'error' ? 'Failed' : '';
  const text = rounded === null ? message || indeterminateLabel
    : valueLabel ?? (message ? message + ' · ' : '') + rounded + '%';
  return {
    percent, rounded, text, state,
    attributes: {
      'aria-valuemin': high > low ? low : undefined,
      'aria-valuemax': high > low ? high : undefined,
      'aria-valuenow': now,
      'aria-valuetext': text,
      'data-indeterminate': now === undefined ? 'true' : undefined,
      'data-complete': state === 'complete' ? 'true' : undefined,
      'data-status': state,
    },
  };
}

export type ProgressButtonStatus = 'idle' | 'pending' | 'success' | 'error';

export const progressLabels = {
  idle: 'Export notes', pending: 'Exporting', success: 'Exported', error: 'Export failed',
  retry: 'Retry', cancel: 'Cancel export',
};

// A press acknowledges contact. Only the owner of the work can report its result.
export function progressFeedback(status: ProgressButtonStatus, progress?: number | null) {
  const pending = status === 'pending';
  const percentage = pending && typeof progress === 'number' && Number.isFinite(progress)
    ? Math.max(0, Math.min(100, progress)) : null;
  return {
    pending, success: status === 'success', failed: status === 'error', percentage,
    fill: status === 'success' ? 1 : percentage === null ? undefined : percentage / 100,
  };
}

const transferStages = {
  idle:       { status: 'Ready',   tone: 'neutral', next: 'confirming', label: 'Send Transfer' },
  confirming: { status: 'Confirm', tone: 'signal',  next: 'pending',    label: 'Confirm' },
  pending:    { status: 'Sending', tone: 'neutral', next: null,         label: 'Sending…' },
  success:    { status: 'Settled', tone: 'ok',      next: 'idle',       label: 'Transfer settled · Reset' },
  error:      { status: 'Failed',  tone: 'danger',  next: 'confirming', label: 'Review transfer' },
} as const;

export type TransferStage = keyof typeof transferStages;

export function isTransferStage(value: unknown): value is TransferStage {
  return typeof value === 'string' && Object.hasOwn(transferStages, value);
}

export function transferFeedback(stage: TransferStage, amount: number) {
  const feedback = transferStages[stage];
  // An unavailable reading must never become a request to confirm zero.
  // A pending or settled outcome still belongs to its caller.
  const unavailable = !Number.isFinite(amount) && (feedback.next === 'confirming' || feedback.next === 'pending');
  const value = Number.isFinite(amount) ? amount.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',') : '—';
  return {
    ...feedback,
    unavailable,
    status: unavailable ? 'Missing' : feedback.status,
    amountLength: value.length + 1,
    label: unavailable ? 'Amount unavailable' : stage === 'confirming' ? 'Confirm $' + value : feedback.label,
    busy: feedback.next === null,
  };
}

// Only a locally started, uncontrolled example simulates a response.
// Neither a motion preference nor an externally supplied pending stage starts this clock.
export function createTransferActions(read: () => {
  stage: TransferStage;
  amount?: number;
  controlled: boolean;
  update: (stage: TransferStage) => void;
  playSound: (sound: 'tap' | 'latch' | 'paid') => void;
}, returnFocus?: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let reviewClick: number | undefined;
  function clear() {
    clearTimeout(timer);
    timer = undefined;
  }
  function setStage(value: unknown) {
    if (!isTransferStage(value)) return false;
    reviewClick = undefined;
    clear();
    read().update(value);
  }
  function press() {
    const { stage, controlled, playSound, amount } = read();
    const next = transferStages[stage].next;
    if (!next || timer !== undefined) return false;
    if (next !== 'idle' && amount !== undefined && !Number.isFinite(amount)) return false;
    playSound(next === 'pending' ? 'latch' : 'tap');
    if (next === 'pending' && !controlled) {
      timer = setTimeout(() => {
        timer = undefined;
        const current = read();
        if (current.controlled || current.stage !== 'pending') return;
        current.playSound('paid');
        current.update('success');
      }, 650);
    }
    read().update(next);
  }
  // A double click or a short burst of taps is one request to review.
  // Keyboard, virtual and agent actions are already distinct activations.
  function activate(event: Pick<MouseEvent, 'detail' | 'timeStamp'> & { pointerType?: string }) {
    const { stage } = read();
    // Touch click counts can continue growing well after the new label is visible.
    if (stage === 'confirming' && event.detail > 0 && reviewClick !== undefined &&
        ((event.detail > 1 && event.pointerType === 'mouse') ||
          event.timeStamp - reviewClick < juiceTiming.swap.duration)) return false;
    reviewClick = (stage === 'idle' || stage === 'error') && event.detail > 0 ? event.timeStamp : undefined;
    return press();
  }
  function reset() {
    // Give the action focus during the user's activation. Some browsers
    // reject a focus change while the focused element is being removed.
    returnFocus?.();
    read().playSound('tap');
    setStage('idle');
  }
  function keyDown(event: Pick<KeyboardEvent, 'key' | 'repeat' | 'preventDefault' | 'stopPropagation'>) {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    if (event.key === 'Escape' && read().stage === 'confirming') {
      event.preventDefault();
      event.stopPropagation();
      reset();
    }
  }
  return { actions: { press, reset, setStage }, activate, keyDown, clear };
}

export function returnActionFocus(cancel: HTMLElement | null, action: HTMLElement | null) {
  if (!cancel || !action) return;
  const root = cancel.getRootNode?.() ?? cancel.ownerDocument;
  if (!root || !('activeElement' in root) || root.activeElement !== cancel) return;
  action.focus({ preventScroll: true });
}
