/** Pointer and keyboard control for an action row. */
export type SwipeSide = 'start' | 'end';

export type SwipeStatus = 'pending' | 'approved' | 'archived';

export type SwipeCommand = 'approve' | 'archive' | 'undo';

export type SwipeTone = 'positive' | 'signal' | 'neutral';

export type Outcome = void | boolean | Promise<void | boolean>;

export type SwipeItem = {
  id: string;
  title: string;
  meta?: string;
  status?: SwipeStatus;
  disabled?: boolean;
};

export type SwipeOpen = { id: string; side: SwipeSide };

export type SwipeLabels = {
  heading?: string;
  remaining?: (count: number) => string;
  approve?: string;
  archive?: string;
  approved?: string;
  archived?: string;
  undo?: string;
  close?: string;
  error?: string;
  empty?: string;
  reveal?: (action: string) => string;
};

export const demoRows: readonly SwipeItem[] = [
  { id: 'pr-1', title: 'Keyboard focus', meta: 'PR #412 · +84 −12', status: 'pending' },
  { id: 'pr-2', title: 'Offline drafts', meta: 'PR #415 · +29 −4', status: 'pending' },
];

export type SwipeConfig = {
  open: SwipeSide | null;
  start: boolean;
  end: boolean;
  animate: boolean;
  rate: number;
  reveal: (side: SwipeSide | null) => void;
};

function progressOf(side: SwipeSide | null) {
  return side === 'start' ? 1 : side === 'end' ? -1 : 0;
}

// All travel uses fractions of the measured rail. A flick can expose a button,
// but neither a long pull nor a fast release can execute the action.
export function attachSwipe(row: HTMLElement, get: () => SwipeConfig) {
  const win = row.ownerDocument.defaultView!;
  const doc = row.ownerDocument;
  const listeners = new win.AbortController();
  let current = progressOf(get().open);
  let target = current;
  let frame: number | undefined;
  let suppressClick = false;
  type Point = { x: number; at: number };
  let drag: {
    id: number; x: number; y: number; origin: number; width: number; direction: number;
    horizontal: boolean; samples: Point[]; abort: AbortController;
  } | null = null;

  function paint(value: number) {
    current = Math.max(-1, Math.min(1, value));
    row.style.setProperty('--j-swipe-start', String(Math.max(0, current)));
    row.style.setProperty('--j-swipe-end', String(Math.max(0, -current)));
  }
  function stop() {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    frame = undefined;
  }
  function settle() {
    const config = get();
    const next = progressOf(config.open);
    if (frame !== undefined && next === target && config.animate) return;
    stop();
    target = next;
    if (!config.animate || Math.abs(current - target) < .001) { paint(target); return; }
    const from = current;
    const started = win.performance.now();
    // Critical damping. Retarget from the painted position without overshooting.
    function tick(now: number) {
      frame = undefined;
      const t = Math.max(0, now - started) / 1000 * config.rate;
      const value = target + (from - target) * (1 + t) * Math.exp(-t);
      if (Math.abs(value - target) < .001 || !get().animate) { paint(target); return; }
      paint(value);
      frame = win.requestAnimationFrame(tick);
    }
    frame = win.requestAnimationFrame(tick);
  }
  function release() {
    const held = drag;
    drag = null;
    if (!held) return;
    held.abort.abort();
    if (row.hasPointerCapture?.(held.id)) row.releasePointerCapture(held.id);
    row.removeAttribute('data-dragging');
  }
  function cancel() {
    if (!drag) return;
    suppressClick = true;
    release();
    settle();
  }
  function move(event: PointerEvent) {
    const held = drag;
    if (!held || held.id !== event.pointerId) return;
    const dx = (event.clientX - held.x) * held.direction;
    const dy = event.clientY - held.y;
    if (!held.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.18) { cancel(); return; }
      held.horizontal = true;
      held.origin = current;
      stop();
      suppressClick = true;
      row.setAttribute('data-dragging', 'true');
      if (row.isConnected && row.setPointerCapture) {
        try { row.setPointerCapture(held.id); } catch { /* The window listeners still own this gesture. */ }
      }
    }
    if (event.cancelable) event.preventDefault();
    const config = get();
    const x = held.origin + dx / held.width;
    paint(Math.min(config.start ? 1 : 0, Math.max(config.end ? -1 : 0, x)));
    const now = event.timeStamp;
    held.samples.push({ x: dx, at: now });
    while (held.samples.length > 2 && held.samples[1]!.at < now - 80) held.samples.shift();
  }
  function finish(event: PointerEvent) {
    const held = drag;
    if (!held || event.pointerId !== held.id) return;
    const config = get();
    if (!held.horizontal) {
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) > 8) suppressClick = true;
      release();
      return;
    }
    const dx = (event.clientX - held.x) * held.direction;
    const first = held.samples[0]!, last = held.samples[held.samples.length - 1]!;
    const speed = event.timeStamp - last.at > 80 ? 0 : (dx - first.x) / Math.max(16, event.timeStamp - first.at);
    const throwDistance = Math.abs(dx) < 14 ? 0 : Math.min(.42, Math.max(-.42, speed * 75 / held.width));
    const prediction = current + throwDistance;
    const side = config.start && prediction >= .5 ? 'start' : config.end && prediction <= -.5 ? 'end' : null;
    release();
    if (side !== config.open) config.reveal(side);
    settle();
  }
  function down(event: PointerEvent) {
    if (drag) {
      if (event.pointerId !== drag.id) cancel();
      return;
    }
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const config = get();
    if (!config.start && !config.end) return;
    const origin = event.target as Element;
    // A full-row button may opt into dragging. A completed drag suppresses
    // its click, while ordinary nested controls keep their native gestures.
    if (origin.closest('a, input, textarea, select, [contenteditable], [data-swipe-ignore], button:not([data-swipe-side], [data-swipe-handle])')) return;
    const rail = row.querySelector<HTMLElement>('.j-swipe-measure');
    const width = rail?.getBoundingClientRect().width;
    if (!width) return;
    const abort = new win.AbortController();
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY, width, origin: current,
      direction: win.getComputedStyle(row).direction === 'rtl' ? -1 : 1,
      horizontal: false, samples: [{ x: 0, at: event.timeStamp }], abort,
    };
    const options = { capture: true, signal: abort.signal };
    win.addEventListener('pointerdown', e => { if (e.pointerId !== drag?.id) cancel(); }, options);
    win.addEventListener('pointermove', move, { ...options, passive: false });
    win.addEventListener('pointerup', finish, options);
    win.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) cancel(); }, options);
    win.addEventListener('blur', e => { if (e.target === win) cancel(); }, options);
    win.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); } }, options);
    doc.addEventListener('visibilitychange', cancel, options);
    row.addEventListener('lostpointercapture', e => {
      if (e.target === row && drag?.id === e.pointerId) cancel();
    }, options);
  }
  const options = { capture: true, signal: listeners.signal };
  // Space activates native buttons on keyup. Cancelling while held must also
  // cancel that delayed click, including after an arrow-key focus change.
  let spaceTarget: Element | null = null;
  let cancelSpace = false;
  row.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.repeat) {
      spaceTarget = (event.target as Element).closest('button[data-swipe-side]');
      cancelSpace = false;
    } else if (spaceTarget && ['Escape', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.key)) {
      cancelSpace = true;
    }
  }, options);
  row.addEventListener('keyup', event => {
    if (event.key !== ' ') return;
    if (spaceTarget && (cancelSpace || event.target !== spaceTarget)) event.preventDefault();
    spaceTarget = null;
  }, options);
  row.addEventListener('pointerdown', down, options);
  row.addEventListener('click', e => {
    if (suppressClick && e.detail > 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressClick = false;
    }
  }, options);
  paint(current);
  return {
    sync() {
      const config = get();
      if (drag && (!config.start && !config.end || target !== progressOf(config.open))) cancel();
      if (!drag) settle();
    },
    dispose() { release(); stop(); listeners.abort(); },
  };
}

export function nextSide(event: KeyboardEvent, row: HTMLElement, open: SwipeSide | null) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return undefined;
  if (event.key === 'Escape' && open) return null;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return undefined;
  const rtl = row.ownerDocument.defaultView!.getComputedStyle(row).direction === 'rtl';
  const side: SwipeSide = (event.key === 'ArrowRight') !== rtl ? 'start' : 'end';
  return open && open !== side ? null : side;
}

export function updateRows(rows: readonly SwipeItem[], id: string, command: SwipeCommand) {
  const status: SwipeStatus = command === 'approve' ? 'approved' : command === 'archive' ? 'archived' : 'pending';
  return rows.map(row => row.id === id ? { ...row, status } : row);
}

export function publicRows(rows: readonly SwipeItem[], open: SwipeOpen | null) {
  return rows.map(row => ({
    id: row.id, status: row.status ?? 'pending',
    offset: open?.id === row.id ? progressOf(open.side) * 78 : 0,
  }));
}

export type SwipeResult = {
  label: string;
  tone?: SwipeTone;
  onUndo?: (signal: AbortSignal) => Outcome;
};
