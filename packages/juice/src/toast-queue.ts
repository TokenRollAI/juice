import { juiceTiming } from './motion-tokens.ts';

/** Notification queue, action lifecycle and measured stack layout. */
export type ToastStackItem = {
  /** Stable across updates to the same notification. */
  id: string | number;
  title: string;
  detail?: string;
  tone?: 'neutral' | 'ok' | 'warn' | 'danger' | 'archive' | 'loading';
  /** Only displayed if a handler is available. */
  action?: string;
  successMessage?: string;
  errorMessage?: string;
};

export type ToastDismissReason = 'dismiss' | 'swipe' | 'action';

export type ToastActionResult = boolean | string | void;

export type ToastStackLabels = {
  region: string;
  expand: string;
  collapse: string;
  dismiss: string;
  retry: string;
  failure: string;
  success: string;
  empty: string;
};

export type ToastStackProps = {
  id?: string;
  /** Oldest first. Supply an empty array to start without the archive demo. */
  items?: readonly ToastStackItem[];
  defaultItems?: readonly ToastStackItem[];
  onItemsChange?: (items: ToastStackItem[]) => void;
  onDismiss?: (item: ToastStackItem, reason: ToastDismissReason) => void;
  /** Resolve with a receipt, or return false / reject to leave this row available for retry. */
  onAction?: (item: ToastStackItem, signal: AbortSignal) => ToastActionResult | Promise<ToastActionResult>;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  swipe?: boolean;
  labels?: Partial<ToastStackLabels>;
  className?: string;
};

const toastLabels: ToastStackLabels = {
  region: 'Notifications', expand: 'Show all', collapse: 'Collapse', dismiss: 'Dismiss',
  retry: 'Retry', failure: 'Could not complete the action.', success: 'Done', empty: 'All caught up',
};

const draftNames = ['Project brief', 'Review checklist', 'Release notes', 'Launch plan', 'Design review', 'Weekly update'];

function archivedDraft(index: number, title?: string, detail?: string): ToastStackItem {
  return {
    id: 'draft-' + index, title: title ?? draftNames[index - 1] ?? 'Draft ' + index,
    detail: detail ?? 'Moved to archive', tone: 'archive', action: 'Undo',
  };
}

function focusAfterRemoval(root: HTMLElement | null, id: string | number, count: number) {
  if (!root) return;
  const doc = root.ownerDocument;
  const active = doc.activeElement;
  if (!active || !root.contains(active)) return;
  const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-message]'));
  const index = rows.findIndex(row => row.dataset.message === String(id) && row.contains(active));
  if (index < 0 && !(count < 2 && active.matches('[data-expand]'))) return;
  const selector = active.matches('[data-action]') ? '[data-action]' : '[data-close]';
  // A controlled host may commit later. Only replace focus lost with the control.
  return () => {
    if (active.isConnected) return doc.activeElement === active;
    if (!root.isConnected || doc.activeElement !== doc.body) return false;
    const row = index < 0 ? null : rows.find((entry, i) => i > index && entry.isConnected) ??
      rows.findLast(entry => entry.isConnected) ?? root.querySelector<HTMLElement>('[data-message]');
    const next = row?.querySelector<HTMLElement>(selector) ?? row?.querySelector<HTMLElement>('button') ??
      root.querySelector<HTMLElement>('[data-add]') ?? root;
    next.focus({ preventScroll: true });
    return false;
  };
}

// Entries, operations and focus targets use stable IDs, never their position in the pile.
export function createToastState(
  read: () => ToastStackProps, changed: () => void, root: () => HTMLElement | null,
  sound: (name: 'tap' | 'pop') => void,
) {
  const initial = read();
  const sample = initial.items === undefined && initial.defaultItems === undefined;
  const isDemo = (props = read()) => sample && props.items === undefined && props.defaultItems === undefined;
  let local = sample ? [archivedDraft(1), archivedDraft(2), archivedDraft(3)] : [...(initial.defaultItems ?? [])];
  let expanded = initial.defaultExpanded ?? false;
  let sequence = 3;
  let archived = sample ? 3 : 0;
  const restored: string[] = [];
  let receipt = '';
  let receiptFor: ToastStackItem['id'] | undefined;
  let operation: 'action' | 'dismiss' | undefined;
  const running = new Map<ToastStackItem['id'], AbortController>();
  const failed = new Set<ToastStackItem['id']>();
  let restoreFocus: ReturnType<typeof focusAfterRemoval>;
  // Two jobs can settle together before the host supplies the next controlled list.
  let proposed: ToastStackItem[] | undefined;
  const items = () => proposed ?? read().items ?? local;

  function setExpanded(next: unknown) {
    if (typeof next !== 'boolean' || (next && items().length < 2)) return false;
    const props = read();
    if ((props.expanded ?? expanded) === next) return true;
    if (props.expanded === undefined) expanded = next;
    props.onExpandedChange?.(next);
    changed();
    return true;
  }

  function publish(next: ToastStackItem[]) {
    if (read().items === undefined) local = next;
    else proposed = next;
    read().onItemsChange?.(next);
    if (next.length < 2 && (read().expanded ?? expanded)) setExpanded(false);
    changed();
  }

  function pushToast(payload?: unknown) {
    if (!isDemo()) return false;
    let title: string | undefined;
    let detail: string | undefined;
    if (typeof payload === 'string') title = payload.trim();
    else if (payload !== undefined) {
      if (!payload || typeof payload !== 'object' || !('title' in payload) || typeof payload.title !== 'string') return false;
      title = payload.title.trim();
      if ('detail' in payload) {
        if (typeof payload.detail !== 'string') return false;
        detail = payload.detail.trim();
      }
    }
    if (title === '') return false;
    const next = archivedDraft(++sequence, title ?? restored.pop(), detail);
    archived += 1;
    receipt = '';
    operation = undefined;
    // Preserve the preview's three-notice window. Business lists are never truncated.
    publish([...items().slice(-2), next]);
    sound('pop');
    return true;
  }

  function remove(item: ToastStackItem, reason: ToastDismissReason, message?: string) {
    if (running.has(item.id) || !items().some(entry => entry.id === item.id)) return false;
    failed.delete(item.id);
    operation = reason === 'action' ? 'action' : 'dismiss';
    if (isDemo() && reason === 'action') {
      archived -= 1;
      restored.push(item.title);
      receipt = item.title + ' restored';
    } else {
      receipt = message ?? (isDemo() ? 'Notice dismissed' : '');
    }
    const next = items().filter(entry => entry.id !== item.id);
    restoreFocus = focusAfterRemoval(root(), item.id, next.length) ?? restoreFocus;
    receiptFor = next.at(-1)?.id;
    publish(next);
    read().onDismiss?.(item, reason);
    sound('tap');
    return true;
  }

  function act(item: ToastStackItem) {
    if (running.has(item.id) || !items().some(entry => entry.id === item.id)) return false;
    if (isDemo()) return remove(item, 'action');
    const handler = read().onAction;
    if (!handler || !item.action) return false;
    const job = new AbortController();
    running.set(item.id, job);
    // Keep the retry label and previous explanation in place until settlement.
    receipt = '';
    changed();
    const settle = (result: ToastActionResult) => {
      if (running.get(item.id) !== job || job.signal.aborted) return;
      running.delete(item.id);
      const current = items().find(entry => entry.id === item.id);
      if (!current) return;
      if (result === false) {
        failed.add(item.id);
        changed();
        return;
      }
      const success = typeof result === 'string' ? result : current.successMessage;
      remove(current, 'action', success ?? read().labels?.success ?? toastLabels.success);
    };
    try {
      Promise.resolve(handler(item, job.signal)).then(settle, () => settle(false));
    } catch {
      settle(false);
    }
    return true;
  }

  function undoTop() {
    const item = items().at(-1);
    return isDemo() && item ? act(item) : false;
  }

  function sync() {
    proposed = undefined;
    if (restoreFocus && !restoreFocus()) restoreFocus = undefined;
    const current = new Set(items().map(item => item.id));
    for (const [id, job] of running) {
      if (current.has(id)) continue;
      running.delete(id);
      job.abort();
    }
    for (const id of failed) if (!current.has(id)) failed.delete(id);
    if (current.size < 2) expanded = false;
  }

  function dispose() {
    for (const job of running.values()) job.abort();
    running.clear();
  }

  function view(props: ToastStackProps) {
    const demo = isDemo(props);
    const all = props.items ?? local;
    const open = all.length > 1 && (props.expanded ?? expanded);
    const visible = open ? [...all].reverse() : all.slice(-1);
    const labels = { ...toastLabels, ...props.labels };
    const hiddenError = !open && all.findLast(item => item !== visible[0] && failed.has(item.id) && !running.has(item.id));
    const feedback = hiddenError
      ? hiddenError.title + ' · ' + (hiddenError.errorMessage ?? labels.failure)
      : receiptFor === all.at(-1)?.id ? receipt : '';
    return {
      demo, visible, labels, open, receipt: feedback, operation: hiddenError ? 'failure' : operation,
      archived, count: all.length, running, failed,
      snapshot: { count: all.length, expanded: open, ...(demo ? { archivedCount: archived } : {}) },
    };
  }
  return { pushToast, undoTop, setExpanded, act, remove, sync, dispose, view };
}

// Animate the measured height, never a hard-coded step between rows.
// Changes to wrapping, font metrics or pending text can retarget a running transition.
export function followToastHeight(frame: HTMLElement, list: HTMLElement) {
  if (typeof ResizeObserver === 'undefined' || !frame.animate) return;
  let height = list.getBoundingClientRect().height;
  let animation: Animation | undefined;
  const reduced = () => frame.closest('[data-animate="off"],[data-animate="false"]');
  const offsets = new Map<HTMLElement, { y: number; motion?: Animation }>();
  const scroller = list.querySelector<HTMLElement>('[role="list"]');
  let scrollTop = 0;
  const rememberScroll = () => { scrollTop = scroller?.scrollTop ?? 0; };
  scroller?.addEventListener('scroll', rememberScroll);
  const updateRows = () => {
    const rows = list.querySelectorAll<HTMLElement>('[data-message]');
    // Removing a row at the bottom also clamps scrollTop. Animate only the
    // displacement still visible in the scrollport, on either side of the gap.
    const previous = scrollTop;
    rememberScroll();
    const scrollDelta = rows.length > 1 && rows.length < offsets.size ? Math.min(0, scrollTop - previous) : 0;
    const leaving = new Set(offsets.keys());
    rows.forEach(row => {
      leaving.delete(row);
      const y = row.offsetTop;
      const last = offsets.get(row);
      if (last && last.y + scrollDelta === y) {
        last.y = y;
        return;
      }
      const next: { y: number; motion?: Animation } = { y };
      offsets.set(row, next);
      if (!last) return;
      const delta = last.y + scrollDelta - y;
      const traveling = last.motion?.playState === 'running';
      const transform = traveling && getComputedStyle(row).transform;
      const shift = transform && transform !== 'none' ? new DOMMatrixReadOnly(transform).m42 : 0;
      last.motion?.cancel();
      // Only close a gap. Pushing a new item must never paint it over the previous one.
      if (last.y >= y && !reduced()) {
        next.motion = row.animate([
          { transform: `translateY(${delta + shift}px)` }, { transform: 'translateY(0)' },
        ], juiceTiming.shift);
      }
    });
    for (const row of leaving) {
      offsets.get(row)?.motion?.cancel();
      offsets.delete(row);
    }
  };
  function measure() {
    const next = list.getBoundingClientRect().height;
    if (next === height) return;
    const from = animation?.playState === 'running' ? frame.getBoundingClientRect().height : height;
    animation?.cancel();
    height = next;
    if (reduced()) return;
    if (Math.abs(next - from) < 1) return;
    const timing = next > from ? juiceTiming.expand : juiceTiming.collapse;
    // A CSS transition shortens its return when interrupted. Keep the measured
    // frame on the same clock as the chevron, including a quick second press.
    const turn = frame.parentElement?.querySelector('[data-expand] .j-reveal-arrow')?.getAnimations?.()
      .find(effect => 'transitionProperty' in effect &&
        (effect.transitionProperty === '--j-reveal-angle' || effect.transitionProperty === 'transform'));
    const duration = turn?.effect?.getTiming().duration;
    animation = frame.animate([{ height: from + 'px' }, { height: next + 'px' }],
      typeof duration === 'number' ? { ...timing, duration } : timing);
  }
  // Commit direct queue updates before the next frame. ResizeObserver still
  // handles wrapping and changes to an item's own content or font metrics.
  const mutations = new MutationObserver(() => {
    updateRows();
    measure();
  });
  mutations.observe(list, { childList: true, subtree: true });
  updateRows();
  const resize = new ResizeObserver(measure);
  resize.observe(list);
  return () => {
    scroller?.removeEventListener('scroll', rememberScroll);
    mutations.disconnect();
    resize.disconnect();
    animation?.cancel();
    for (const entry of offsets.values()) entry.motion?.cancel();
  };
}

export function swipeToast(row: HTMLElement, down: PointerEvent, dismiss: () => void) {
  if (!down.isPrimary || down.button !== 0 || down.ctrlKey || (down.target as Element).closest('button, a, input')) return;
  const win = row.ownerDocument.defaultView!;
  const controller = new win.AbortController();
  const options = { signal: controller.signal, capture: true };
  const width = row.getBoundingClientRect().width;
  const threshold = Math.min(100, width * .32);
  const pointer = down.pointerId;
  // A mouse press on the non-interactive part of a row would focus the region.
  if (down.pointerType === 'mouse') down.preventDefault();
  const style = win.getComputedStyle(row);
  const origin = parseFloat(style.translate) || 0;
  const progress = (x: number) => Math.min(1, Math.abs(x) / threshold);
  const start = progress(origin);
  const opacity = Number(win.getComputedStyle(row.querySelector('.j-toasts-content') ?? row).opacity);
  let tracking = false;
  let heldEscape: AbortController | undefined;
  function paint(x: number) {
    const distance = progress(x);
    let alpha = 1 - .4 * distance;
    // Translation and opacity return at different rates. Interpolate from
    // both live values until the pointer crosses the center or the threshold.
    if (origin * x > 0) {
      alpha = distance <= start
        ? 1 - (1 - opacity) * distance / start
        : opacity + (.6 - opacity) * (distance - start) / (1 - start);
    }
    row.dataset.swiping = distance === 1 ? 'ready' : 'drag';
    row.style.setProperty('--j-toasts-x', Math.max(-width, Math.min(width, x)) + 'px');
    row.style.setProperty('--j-toasts-distance', String(distance));
    row.style.setProperty('--j-toasts-alpha', String(alpha));
  }
  // Freeze an interrupted return on contact, before deciding which axis owns the drag.
  if (origin) paint(origin);
  // A host update or a keyboard action can disable this row before release.
  const eligibility = new win.MutationObserver(() => {
    if (!row.hasAttribute('data-swipe')) cancel();
  });
  eligibility.observe(row, { attributeFilter: ['data-swipe'] });
  // A keyboard click may fail synchronously, without rendering a pending state.
  row.addEventListener('click', cancel, options);
  function cancel() {
    heldEscape?.abort();
    if (controller.signal.aborted) return;
    eligibility.disconnect();
    controller.abort();
    row.removeAttribute('data-swiping');
    row.style.removeProperty('--j-toasts-x');
    row.style.removeProperty('--j-toasts-distance');
    row.style.removeProperty('--j-toasts-alpha');
    if (row.hasPointerCapture?.(pointer)) row.releasePointerCapture(pointer);
  }
  win.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    if (!row.isConnected) { cancel(); return; }
    const dx = event.clientX - down.clientX;
    const dy = event.clientY - down.clientY;
    if (!tracking) {
      if (!origin && Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dy) >= Math.abs(dx)) { cancel(); return; }
      tracking = true;
      if (!row.hasPointerCapture(pointer)) row.setPointerCapture(pointer);
    }
    paint(origin + dx);
  }, options);
  win.addEventListener('pointerup', event => {
    if (event.pointerId !== pointer) return;
    cancel();
    if (tracking && row.isConnected && Math.abs(origin + event.clientX - down.clientX) >= threshold) dismiss();
  }, options);
  win.addEventListener('pointercancel', event => { if (event.pointerId === pointer) cancel(); }, options);
  // Touch initially captures the text or icon under the finger. Its loss of
  // capture bubbles through the row when the horizontal gesture takes over.
  row.addEventListener('lostpointercapture', event => {
    if (event.target === row && event.pointerId === pointer) cancel();
  }, options);
  win.addEventListener('blur', cancel, { signal: controller.signal });
  win.addEventListener('pagehide', cancel, options);
  row.ownerDocument.addEventListener('visibilitychange', cancel, options);
  function consume(event: KeyboardEvent) {
    event.preventDefault();
    event.stopPropagation();
  }
  win.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    cancel();
    if (!row.isConnected) return;
    consume(event);
    // Focus can be outside the stack. Keep repeats of this physical press
    // from reaching the surrounding dialog after the pointer is released.
    heldEscape = new win.AbortController();
    const held = { signal: heldEscape.signal, capture: true };
    win.addEventListener('keydown', e => {
      if (e.key === 'Escape' && e.repeat) consume(e);
      else cancel();
    }, held);
    win.addEventListener('keyup', cancel, held);
    win.addEventListener('blur', cancel, { signal: held.signal });
  }, options);
  return cancel;
}
