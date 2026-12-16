import { guardActionKey } from './press.ts';
import { juiceBounce } from './motion-tokens.ts';

/** Index into the enabled items only. Logical order follows the inline axis. */
export function rovingIndex(
  key: string, index: number, count: number,
  axis: 'horizontal' | 'vertical' | 'both', rtl = false, loop = true,
) {
  if (count < 1 || index < 0 || index >= count) return;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  let step: number;
  if (axis !== 'vertical' && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    step = (key === 'ArrowRight') !== rtl ? 1 : -1;
  } else if (axis !== 'horizontal' && (key === 'ArrowUp' || key === 'ArrowDown')) {
    step = key === 'ArrowDown' ? 1 : -1;
  } else return;
  return loop ? (index + step + count) % count : Math.min(count - 1, Math.max(0, index + step));
}

// Both renderers draw the same normalized SVG path. CSS can reverse a partial
// stroke without remounting the check or loading layout animation features.
export function checkboxMark(visible: boolean) {
  return {
    strokeDasharray: 1,
    strokeDashoffset: visible ? 0 : 1,
    opacity: visible ? 1 : 0,
    transition: 'stroke-dashoffset var(--juice-fade), opacity var(--juice-fade)',
  };
}

// Decimal steps are anchored at min. The last interval can be shorter than
// the others, so keep max out of the grid's precision and index arithmetic.
function decimalPlaces(value: number) {
  const [base, exponent = '0'] = String(value).split('e');
  return Math.max(0, (base?.split('.')[1]?.length ?? 0) - Number(exponent));
}

function cleanDecimal(value: number) {
  // Only remove noise near a short decimal. Keep repeating steps such as 1/3 intact.
  const rounded = Number(value.toPrecision(12));
  return Math.abs(rounded - value) <= Math.abs(value) * Number.EPSILON * 4 ? rounded : value;
}

export function createStepScale(min: number, max: number, step: number) {
  const start = cleanDecimal(min);
  const end = cleanDecimal(max);
  const spacing = cleanDecimal(step);
  const places = Math.max(decimalPlaces(start), decimalPlaces(spacing));
  const page = Math.max(1, Math.round((end - start) / (spacing * 10)));

  const at = (index: number) => {
    if (index <= 0) return start;
    const raw = start + index * spacing;
    // Fractional stops must survive a controlled round trip, including
    // cancellation at zero and a final stop one ULP below the endpoint.
    const tolerance = Number.EPSILON * 4 * Math.max(Math.abs(start), Math.abs(index * spacing));
    if (raw >= end || end - raw <= tolerance) return end;
    if (Math.abs(raw) <= tolerance) return 0;
    const stop = places <= 12 ? Number(raw.toFixed(places)) : cleanDecimal(raw);
    return Math.min(end, stop === 0 ? 0 : stop);
  };
  const snap = (raw: number) => {
    if (raw <= start) return start;
    if (raw >= end) return end;
    const index = Math.floor((raw - start) / spacing);
    const low = at(index);
    const high = at(index + 1);
    return raw < (low + high) / 2 ? low : high;
  };
  const move = (value: number, direction: -1 | 1, byPage = false) => {
    const raw = (value - start) / spacing;
    const nearest = Math.round(raw);
    // Only correct rounding error for an actual stop. A value passed by a
    // controlled caller between two stops moves to the next one in direction.
    const onGrid = at(nearest) === value ||
      Math.abs(raw - nearest) <= Number.EPSILON * 4 * Math.abs(raw);
    const index = onGrid ? nearest : direction > 0 ? Math.floor(raw) : Math.ceil(raw);
    return at(index + direction * (byPage ? page : 1));
  };
  const format = (n: number) => {
    const cleaned = cleanDecimal(n);
    if (places > 12) {
      // Shorten repeating fractions for display only. Retain enough digits
      // to distinguish adjacent stops on a large offset.
      const digits = Math.ceil(Math.log10(Math.abs(cleaned) / spacing)) + 2;
      return String(Number(cleaned.toPrecision(Math.min(17, Math.max(6, digits)))));
    }
    const fixed = cleaned.toFixed(places);
    return Number(fixed) === cleaned ? fixed : String(cleaned);
  };
  return { clean: cleanDecimal, at, snap, move, format };
}

type ScrubPoint = Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY'>;

// Leave vertical motion to the page. A tap commits on release, a horizontal
// drag commits as it moves, and a second finger cannot take over the track.
export function startScrubGesture(
  start: ScrubPoint & Pick<PointerEvent, 'pointerType'>,
  panY = true,
  grabCenter?: number,
) {
  const { pointerId, clientX, clientY } = start;
  // Grabbing a thumb keeps the original contact offset. A track press uses
  // the absolute pointer coordinate, including a tap without a drag.
  const position = (x: number) => grabCenter === undefined ? x : grabCenter + (x - clientX);
  let axis: 'pending' | 'horizontal' | 'vertical' = panY && start.pointerType === 'touch' ? 'pending' : 'horizontal';
  return {
    id: pointerId,
    read(point: ScrubPoint, final = false) {
      if (point.pointerId !== pointerId) return;
      if (axis === 'pending') {
        const dx = Math.abs(point.clientX - clientX);
        const dy = Math.abs(point.clientY - clientY);
        if (Math.max(dx, dy) < 6) return final && grabCenter === undefined ? point.clientX : undefined;
        axis = dx > dy ? 'horizontal' : 'vertical';
      }
      return axis === 'horizontal' ? position(point.clientX) : undefined;
    },
  };
}

// Pointer capture can outlive keyboard focus. An interrupted gesture must
// release its capture before a later pointerup can commit the old preview.
export function onDragInterrupt(element: HTMLElement, cancel: () => void) {
  const view = element.ownerDocument?.defaultView;
  if (!view) return () => {};
  const controller = new view.AbortController();
  const { signal } = controller;
  view.addEventListener('keydown', event => {
    if (event.key === 'Tab') return cancel(); // Keep native tab navigation.
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  }, { capture: true, signal });
  // WebKit can focus a containing panel on mousedown after keyboard input.
  // Only discard the pointer when focus moves to a different control.
  element.ownerDocument.addEventListener('focusin', event => {
    const next = event.target as Node;
    if (!element.contains(next) && !next.contains(element)) cancel();
  }, { signal });
  view.addEventListener('blur', cancel, { signal });
  view.addEventListener('resize', cancel, { signal });
  element.ownerDocument.addEventListener('visibilitychange', () => {
    if (element.ownerDocument.hidden) cancel();
  }, { signal });
  return () => controller.abort();
}

/** Leave modified navigation to the browser and native activation to the button. */
export function slideKeyAction(event: KeyboardEvent, confirmed: boolean, dragging: boolean) {
  guardActionKey(event);
  if (event.defaultPrevented) return;
  if (dragging || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    return;
  }
  if (confirmed && (event.key === 'Escape' || event.key === 'ArrowLeft')) return 'reset';
  if (!confirmed && event.key === 'ArrowRight') return 'confirm';
}

// A short final interval is a real stop. Stepping down from 1 by .3 lands
// on .9, and a controlled value between two stops moves in the requested direction.
export function numberStep(value: number, direction: -1 | 1, min: number, max: number, step: number) {
  const spacing = Number.isFinite(step) && step > 0 ? step : 1;
  if (!Number.isFinite(value)) return value;
  if (Number.isFinite(min)) {
    const scale = createStepScale(min, max, spacing);
    return scale.move(Math.min(max, Math.max(min, value)), direction);
  }
  // An unbounded lower end uses a grid anchored at zero, including negatives.
  const ratio = value / spacing;
  const normalized = cleanDecimal(ratio);
  const index = direction > 0 ? Math.floor(normalized) + 1 : Math.ceil(normalized) - 1;
  const next = cleanDecimal(index * spacing);
  return Number.isFinite(next) ? Math.min(max, next) : value;
}

export function numberPrecision(value: number, step: number) {
  return Math.min(100, Math.max(decimalPlaces(cleanDecimal(value)), decimalPlaces(cleanDecimal(step))));
}

/** A stepper can be unbounded in either direction. Keep named form inputs,
 * the visible value and both buttons on the same side of any supplied bound. */
export function numberFieldReading(raw: number, min: number, max: number, step: number) {
  const lower = Number.isFinite(min) ? cleanDecimal(min) : -Infinity;
  const upper = Number.isFinite(max) ? Math.max(lower, cleanDecimal(max)) : Infinity;
  const increment = Number.isFinite(step) && step > 0 ? cleanDecimal(step) : 1;
  const value = Math.min(upper, Math.max(lower, Number.isFinite(raw) ? cleanDecimal(raw) : 0));
  return {
    value,
    decimals: Math.max(numberPrecision(value, increment), numberPrecision(lower, upper)),
    decrease: value <= lower ? value : numberStep(value, -1, lower, upper, increment),
    increase: value >= upper ? value : numberStep(value, 1, lower, upper, increment),
  };
}

// Keep every visible mark on a selectable value, including an uneven end
// stop. Dense scales draw a subset and reserve space for the final tick.
export function sliderRuler(min: number, max: number, step: number) {
  const raw = (max - min) / step;
  const ticks: { index: number; major: boolean }[] = [];
  if (!Number.isFinite(raw) || raw <= 1 || raw > Number.MAX_SAFE_INTEGER) return { intervals: 0, ticks };
  const count = cleanDecimal(raw);
  const regular = [30, 24, 20, 16, 12, 10].find(n => count % n === 0);
  const intervals = count <= 40 ? count : regular ?? Math.min(30, Math.floor(count / 2));
  const major = intervals % 4 === 0 && intervals % 5 !== 0 ? 4 : 5;
  // When the last pair would be closer than 1/70 of the width, keep
  // the endpoint. Two marks there would read as one much heavier mark.
  for (let i = 0; i < intervals - intervals / 70; i++) {
    // Snap each sample to the nearest real stop. This shares rounding
    // across the scale instead of leaving a half-width gap at the end.
    const index = intervals === count || regular ? i : Math.round(i * count / intervals) * intervals / count;
    ticks.push({ index, major: i % major === 0 });
  }
  ticks.push({ index: intervals, major: true });
  return { intervals, ticks };
}

type ScrubRange = {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  /** Preserve the pointer's continuous value and keep detents for keys and sound. */
  continuous?: boolean;
  /** Let a visible grip travel freely between a pair of selectable values. */
  withThumb?: boolean;
};

export type ScrubOptions = ScrubRange & {
  disabled?: boolean;
  /** Wait for horizontal touch intent on elements with touch-action: pan-y. */
  panY?: boolean;
  onChange: (next: number) => void;
  onValueCommit?: (next: number) => void;
  onScrubSound?: () => void;
};

export type ScrubPreview = { origin: number; position: number | null };

function scrubBounds({ min = 0, max = 100, step = 1 }: ScrubRange) {
  const lower = Number.isFinite(min) ? cleanDecimal(min) : 0;
  const upper = Number.isFinite(max) && max > lower ? cleanDecimal(max) : lower;
  const increment = Number.isFinite(step) && step > 0 ? cleanDecimal(step) : 1;
  return { lower, upper, increment };
}

export function scrubReading(options: ScrubRange) {
  const { value, continuous, withThumb } = options;
  const { lower, upper, increment } = scrubBounds(options);
  const scale = createStepScale(lower, upper, increment);
  const current = Number.isFinite(value) ? Math.min(upper, Math.max(lower, cleanDecimal(value))) : lower;
  const percent = upper > lower ? (current - lower) * 100 / (upper - lower) : 0;
  return {
    value: current, lower, upper, percent, increment, scale,
    format: withThumb && !continuous ? scale.format : String,
  };
}

// A two-thumb slider keeps a gap in steps, but travels in real units.
// Its last step can be shorter. Both handles can still reach the endpoint.
export function createRangeScale(min: number, max: number, step: number, minStepsBetweenThumbs: number) {
  const { lower, upper, increment, scale } = scrubReading({ value: min, min, max, step });
  const span = upper - lower;
  const steps = Math.ceil(cleanDecimal(span / increment));
  const gap = Number.isFinite(minStepsBetweenThumbs) ? Math.min(steps, Math.max(0, Math.ceil(minStepsBetweenThumbs))) : 0;
  const toIndex = (value: number) => {
    if (!Number.isFinite(value) || value <= lower) return 0;
    const snapped = scale.snap(value);
    return snapped === upper ? steps : Math.round((snapped - lower) / increment);
  };
  const toValue = (index: number) => index >= steps ? upper : scale.at(index);
  const toPercent = (index: number) => span > 0 ? (toValue(index) - lower) / span * 100 : 0;
  const fromFraction = (fraction: number) => toIndex(lower + fraction * span);
  return { steps, gap, toIndex, toValue, toPercent, fromFraction };
}

type ScrubDown = ScrubPoint & Pick<PointerEvent, 'pointerType' | 'isPrimary' | 'button'>;
type ScrubEnd = ScrubPoint & Pick<PointerEvent, 'pointerType' | 'type'>;
type ScrubKey = Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'ctrlKey' | 'altKey' | 'metaKey' |
  'preventDefault' | 'currentTarget'> & { isComposing?: boolean };

// A div slider has no native :disabled state, and an unnamed slider may
// have no form input at all. Each disabled ancestor has its own exception.
function disabledByFieldset(element: Element | null) {
  for (let group = element?.closest?.('fieldset[disabled]'); group; group = group.parentElement?.closest('fieldset[disabled]')) {
    if (!group.querySelector(':scope > legend')?.contains(element)) return true;
  }
  return false;
}

/** One gesture per track. Renderers own the selected value and paint the
 * continuous preview without ever committing a value between stops. */
export function createScrubControl(
  read: () => ScrubOptions,
  preview: (next: ScrubPreview | null) => void,
  onFieldsetChange?: (disabled: boolean) => void,
) {
  type Drag = {
    element: HTMLElement;
    rail: HTMLElement;
    pointer: ReturnType<typeof startScrubGesture>;
    start: ReturnType<typeof scrubReading>;
    last: number;
    following: boolean;
    stop: () => void;
  };
  let drag: Drag | undefined;
  let track: HTMLElement | null = null;
  let fieldsets: Element[] = [];
  let observer: MutationObserver | undefined;
  let inherited = false;

  function changedBounds({ start }: Drag, options: ScrubOptions) {
    // Avoid normalizing the same three numbers on every pointermove.
    if (options.min === start.lower && options.max === start.upper && options.step === start.increment) return;
    const bounds = scrubBounds(options);
    if (bounds.lower !== start.lower || bounds.upper !== start.upper || bounds.increment !== start.increment) return bounds;
  }

  function interrupted(active: Drag, options: ScrubOptions) {
    return options.disabled || disabledByFieldset(active.element) || !!changedBounds(active, options);
  }

  // Reconcile after renderer commits, including a moved track. Observe only
  // ancestor fieldsets: disabling one or inserting a new first legend can
  // change focusability without causing a render. Events also check live DOM.
  function sync(element: HTMLElement | null) {
    if (onFieldsetChange) {
      track = element;
      const groups: Element[] = [];
      for (let group = element?.closest?.('fieldset'); group; group = group.parentElement?.closest('fieldset')) {
        groups.push(group);
      }
      if (groups.length !== fieldsets.length || groups.some((group, i) => group !== fieldsets[i])) {
        observer?.disconnect();
        observer = undefined;
        fieldsets = groups;
        const Observer = element?.ownerDocument?.defaultView?.MutationObserver;
        if (groups.length && Observer) {
          observer = new Observer(() => sync(track));
          for (const group of groups) observer.observe(group, { attributeFilter: ['disabled'], childList: true });
        }
      }
      const disabled = disabledByFieldset(element);
      if (disabled !== inherited) {
        inherited = disabled;
        onFieldsetChange(disabled);
      }
    }
    if (drag && interrupted(drag, read())) cancel();
  }

  function finish(canceled: boolean, unmount = false) {
    const active = drag;
    if (!active) return;
    drag = undefined;
    active.stop();
    const { element, pointer, last, start } = active;
    if (element.hasPointerCapture?.(pointer.id)) element.releasePointerCapture(pointer.id);
    if (unmount) return;
    preview(null);
    if (last === start.value) return;
    const options = read();
    const bounds = changedBounds(active, options);
    if (bounds) {
      // Preserve a replacement supplied with the new range. Otherwise
      // restore the original reading, clamped to the new bounds.
      if (options.value !== last && options.value !== start.value) return;
      options.onChange(Math.min(bounds.upper, Math.max(bounds.lower, start.value)));
    } else if (canceled || options.disabled || disabledByFieldset(element)) {
      options.onChange(start.value);
    } else options.onValueCommit?.(last);
  }

  function cancel() { finish(true); }
  function dispose() {
    observer?.disconnect();
    observer = undefined;
    track = null;
    fieldsets = [];
    finish(true, true);
  }

  function update(active: Drag, clientX: number, following: boolean) {
    const options = read();
    if (interrupted(active, options)) return cancel();
    const rect = active.rail.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const { lower, upper, increment, scale, percent } = active.start;
    if (options.withThumb && following) {
      active.following = true;
      preview({ origin: percent, position: ratio * 100 });
    }
    const raw = lower + ratio * (upper - lower);
    const next = options.continuous ? Number(raw.toFixed(4)) : scale.snap(raw);
    const previous = active.last;
    if (previous === next) return;
    // Hysteresis applies to the reading alone. A small reversal at a midpoint
    // cannot flip the digits or click twice, and the grip stays under the hand.
    if (options.withThumb && following && !options.continuous && raw > lower && raw < upper) {
      const gap = Math.min(increment, Math.abs(next - previous));
      const margin = Math.min(gap * .1, (upper - lower) * 1.25 / rect.width);
      if (Math.abs(raw - previous) < gap / 2 + margin) return;
    }
    active.last = next;
    if (!options.continuous || scale.snap(next) !== scale.snap(previous)) options.onScrubSound?.();
    options.onChange(next);
  }

  // Capture on the focusable host. Split panes can limit the usable travel
  // to an inset rail while accepting gestures across the entire workspace.
  function down(element: HTMLElement, event: ScrubDown, thumb?: HTMLElement | null, rail = element) {
    const options = read();
    if (options.disabled || !event.isPrimary || event.button !== 0 || drag || disabledByFieldset(element)) return;
    const start = scrubReading(options);
    if (start.lower === start.upper) return;
    let grabCenter: number | undefined, position: number | null = null;
    if (thumb) {
      const box = thumb.getBoundingClientRect();
      const center = box.left + box.width / 2;
      const radius = Math.max(box.width / 2, event.pointerType === 'touch' ? 22 : 0);
      // The ruler is a separate tap target. Re-grabbing the actual thumb
      // during a return picks up its current painted position and contact offset.
      if (event.clientY <= box.bottom && Math.abs(event.clientX - center) <= radius) {
        const rect = rail.getBoundingClientRect();
        if (rect.width <= 0) return;
        grabCenter = center;
        position = Math.min(100, Math.max(0, (center - rect.left) * 100 / rect.width));
      }
    }
    const pointer = startScrubGesture(event, options.panY ?? false, grabCenter);
    element.setPointerCapture?.(pointer.id);
    drag = { element, rail, pointer, start, last: start.value, following: position !== null, stop: onDragInterrupt(element, cancel) };
    preview({ origin: start.percent, position });
    const x = pointer.read(event);
    if (grabCenter === undefined && x !== undefined) update(drag, x, false);
  }

  function move(event: ScrubPoint) {
    if (!drag) return;
    const x = drag.pointer.read(event);
    if (x !== undefined) update(drag, x, true);
  }

  function end(event?: ScrubEnd) {
    // Older useScrubDrag callers can release capture without a DOM event.
    // Only an actual pointerup can authorize a commit.
    if (!event) return cancel();
    if (!drag || drag.pointer.id !== event.pointerId) return;
    if (event.type !== 'pointerup' || read().disabled) return cancel();
    if (event.pointerType === 'touch' && read().panY) {
      const x = drag.pointer.read(event, true);
      if (x !== undefined) update(drag, x, drag.following);
    }
    finish(false);
  }

  function key(event: ScrubKey) {
    const options = read();
    if (options.disabled || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
        event.isComposing || disabledByFieldset((event.currentTarget ?? track) as Element | null)) return;
    const { value, lower, upper, scale } = scrubReading(options);
    let next: number;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowUp': case 'PageUp': next = scale.move(value, 1, event.key === 'PageUp'); break;
      case 'ArrowLeft': case 'ArrowDown': case 'PageDown': next = scale.move(value, -1, event.key === 'PageDown'); break;
      case 'Home': next = lower; break;
      case 'End': next = upper; break;
      default: return;
    }
    event.preventDefault();
    if (drag || next === value) return;
    options.onScrubSound?.();
    options.onChange(next);
    options.onValueCommit?.(next);
  }

  return { down, move, end, key, sync, cancel, dispose };
}

// Re-grabbing during a return starts at the visible thumb. Moves need no
// layout reads. Check that the original track is still in place at release.
export function startSlideGesture(
  thumb: HTMLElement, event: Pick<PointerEvent, 'pointerId' | 'clientX'>, cancel?: () => void,
) {
  const track = thumb.closest<HTMLElement>('.j-slide-track')!;
  const rail = track.getBoundingClientRect();
  const knob = thumb.getBoundingClientRect();
  const css = getComputedStyle(track);
  const scale = rail.width / (track.offsetWidth || 1);
  const inset = parseFloat(css.paddingLeft) * scale;
  const distance = rail.width - inset - parseFloat(css.paddingRight) * scale - knob.width;
  const origin = knob.left - rail.left - inset;
  const read = (clientX: number) => distance > 0
    ? Math.min(1, Math.max(0, (origin + clientX - event.clientX) / distance))
    : 0;
  const tolerance = knob.height / 2;
  const ready = (clientX: number, clientY?: number) =>
    clientX > event.clientX + 3 && read(clientX) >= 0.85 &&
    (clientY === undefined || (clientY >= rail.top - tolerance && clientY <= rail.bottom + tolerance));
  const stop = cancel && onDragInterrupt(thumb, cancel);
  const doc = thumb.ownerDocument;
  const onScroll = (e: Event) => {
    if (e.target === doc || (e.target as Node | null)?.contains(track)) cancel?.();
  };
  if (cancel) doc.addEventListener('scroll', onScroll, true);
  let disposed = false;
  return {
    id: event.pointerId, read,
    preview: (x: number, y?: number) => ({ progress: read(x), ready: ready(x, y) }),
    committed(clientX: number, clientY?: number) {
      if (disposed || !ready(clientX, clientY)) return false;
      const current = track.getBoundingClientRect();
      return Math.abs(current.left - rail.left) < 1 && Math.abs(current.width - rail.width) < 1
        && Math.abs(current.top - rail.top) < tolerance
        && Math.abs(thumb.getBoundingClientRect().width - knob.width) < 1;
    },
    dispose() {
      disposed = true;
      stop?.();
      doc.removeEventListener('scroll', onScroll, true);
      if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
    },
  };
}

// Both renderers measure in the rail's local coordinate system. A CSS press
// affects the label only, so bounds remain stable while the pointer is down.
type Box = [left: number, top: number, width: number, height: number];
type Bounds = { width: number; height: number };
const axes = [0, 1, 2, 3] as const;

function contain([left, top, width, height]: Box, bounds: Bounds): Box {
  width = Math.max(1, Math.min(width, bounds.width));
  height = Math.max(1, Math.min(height, bounds.height));
  return [
    Math.max(0, Math.min(left, bounds.width - width)),
    Math.max(0, Math.min(top, bounds.height - height)),
    width,
    height,
  ];
}

export function attachSegmentIndicator(
  lane: HTMLElement,
  pill: HTMLElement,
  buttons: ReadonlyMap<string, HTMLElement>,
  onReady: (ready: boolean) => void,
) {
  const view = lane.ownerDocument.defaultView!;
  let button: HTMLElement | undefined;
  let animate = false;
  let rate = 0;
  let ready = false;
  function signal(next: boolean) {
    if (next === ready) return;
    ready = next;
    onReady(ready);
  }
  let resize: ResizeObserver | undefined;
  let direction: MutationObserver | undefined;
  const observed = new Set<HTMLElement>();
  let frame: number | undefined;
  let lastTime = 0;
  let bounds: Bounds = { width: 0, height: 0 };
  let target: Box = [0, 0, 0, 0];
  let position: Box | undefined;
  const velocity: Box = [0, 0, 0, 0];

  // Selection and focus change immediately. During travel, put the
  // contrasting ink on the labels the pill actually passes under, even
  // when jumping over a tab or reversing. Never read layout in tick().
  const centers = new Map<HTMLElement, { x: number; y: number }>();
  function clearCoverage() {
    for (const control of centers.keys()) control.removeAttribute('data-covered');
    centers.clear();
  }
  let lastPaint: Box | undefined;
  function paint(box: Box) {
    const [left, top, width, height] = box;
    if (!lastPaint || left !== lastPaint[0] || top !== lastPaint[1]) {
      pill.style.transform = `translate(${left}px, ${top}px)`;
    }
    if (width !== lastPaint?.[2]) pill.style.width = `${width}px`;
    if (height !== lastPaint?.[3]) pill.style.height = `${height}px`;
    if (frame === undefined) {
      clearCoverage();
    } else {
      for (const [control, { x, y }] of centers) {
        const covered = String(x >= left && x < left + width && y >= top && y < top + height);
        if (control.dataset.covered !== covered) control.dataset.covered = covered;
      }
    }
    lastPaint = box;
  }

  function cancel() {
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    frame = undefined;
    velocity.fill(0);
    clearCoverage();
  }

  function tick(time: number) {
    frame = undefined;
    if (!position) return;
    const elapsed = Math.max(0, (time - lastTime) / 1000);
    const falloff = Math.exp(-rate * elapsed);
    lastTime = time;

    const next: Box = [0, 0, 0, 0];
    for (const axis of axes) {
      const displacement = position[axis] - target[axis];
      const slope = velocity[axis] + rate * displacement;
      const step = displacement + slope * elapsed;
      next[axis] = target[axis] + step * falloff;
      velocity[axis] = (slope - rate * step) * falloff;
    }
    position = contain(next, bounds);
    for (const axis of axes) {
      if (position[axis] !== next[axis]) velocity[axis] = 0;
    }

    if (position.every((value, index) => Math.abs(value - target[index]!) < 0.2 && Math.abs(velocity[index]!) < 3)) {
      position = target;
      velocity.fill(0);
    } else {
      frame = view.requestAnimationFrame(tick);
    }
    paint(position);
  }

  function syncLayout() {
    if (resize) {
      const current = new Set([lane, ...buttons.values()]);
      for (const element of observed) {
        if (current.has(element)) continue;
        resize.unobserve(element);
        observed.delete(element);
      }
      for (const element of current) {
        if (observed.has(element)) continue;
        resize.observe(element);
        observed.add(element);
      }
    }

    const resized = bounds.width !== lane.clientWidth || bounds.height !== lane.clientHeight;
    bounds = { width: lane.clientWidth, height: lane.clientHeight };
    if (!button?.offsetWidth || !button.offsetHeight || !bounds.width || !bounds.height) {
      cancel();
      position = undefined;
      signal(false);
      return;
    }

    // Offsets stay in the track's own coordinates even inside a scaled preview.
    // Keep subpixel flex widths when viewport geometry agrees with those offsets.
    const local: Box = [button.offsetLeft, button.offsetTop, button.offsetWidth, button.offsetHeight];
    const origin = lane.getBoundingClientRect?.();
    if (origin) {
      const rect = button.getBoundingClientRect();
      const precise: Box = [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height];
      if (axes.every(axis => Math.abs(precise[axis] - local[axis]) <= 0.5)) {
        for (const axis of axes) local[axis] = precise[axis];
      }
    }
    target = contain(local, bounds);
    if (!position || !animate || resized) {
      cancel();
      position = target;
    } else {
      position = contain(position, bounds);
      // A rapid retarget must not sail past a nearer tab or continue in the
      // old direction. A critically damped spring approaches monotonically
      // for initial velocities between zero and rate * remaining distance.
      for (const axis of axes) {
        const limit = rate * (target[axis] - position[axis]);
        if (velocity[axis] * limit <= 0) velocity[axis] = 0;
        else if (Math.abs(velocity[axis]) > Math.abs(limit)) velocity[axis] = limit;
      }
      if (frame === undefined && position.some((value, index) => value !== target[index])) {
        lastTime = view.performance.now();
        frame = view.requestAnimationFrame(tick);
      }
    }
    clearCoverage();
    if (frame !== undefined && lane.parentElement?.dataset.variant !== 'line') {
      for (const control of buttons.values()) {
        centers.set(control, {
          x: control.offsetLeft + control.offsetWidth / 2,
          y: control.offsetTop + control.offsetHeight / 2,
        });
      }
    }
    paint(position);
    signal(true);
  }

  if (view.ResizeObserver) resize = new view.ResizeObserver(syncLayout);
  if (view.MutationObserver) {
    direction = new view.MutationObserver(syncLayout);
    for (let ancestor = lane.parentElement; ancestor; ancestor = ancestor.parentElement) {
      direction.observe(ancestor, { attributes: true, attributeFilter: ['dir'] });
    }
  }

  return {
    sync(selected: string | null | undefined, active: boolean, stiffness: number = juiceBounce.stiffness, mass: number = juiceBounce.mass) {
      button = selected == null ? undefined : buttons.get(selected);
      animate = active && stiffness > 0 && mass > 0 && Number.isFinite(stiffness / mass);
      rate = animate ? Math.sqrt(stiffness / mass) : 0;
      syncLayout();
    },
    dispose() {
      cancel();
      resize?.disconnect();
      direction?.disconnect();
      observed.clear();
    },
  };
}
