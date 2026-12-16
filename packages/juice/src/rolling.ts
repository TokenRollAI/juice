import { juiceTiming } from './motion-tokens.ts';

// Reserve whole places, including grouping separators. Only the formatted
// value is exposed to assistive technology. Custom formats own their grouping.
export function numberReading(value: number, decimals = 0, reserveDigits = 0, format?: (n: number) => string) {
  const places = Number.isFinite(reserveDigits) ? Math.min(21, Math.max(0, Math.trunc(reserveDigits))) : 0;
  const precision = Number.isFinite(decimals) ? Math.min(100, Math.max(0, Math.trunc(decimals))) : 0;
  const raw = format ? format(value) : Number.isFinite(value) ? value.toFixed(precision) : '—';
  const group = (text: string) => format ? text :
    text.replace(/^-?\d+/, part => part.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  const formatted = group(raw);
  const padded = places && /^\d+(?:\.\d+)?$/.test(raw)
    ? raw.replace(/^\d+/, whole => whole.padStart(places, '0')) : raw;
  return { formatted, display: group(padded) };
}

// Place keys survive carries and inserted thousands separators. For arbitrary
// custom formats there is no reliable decimal mark, so align digits from the end.
export function numberColumns(text: string, custom: boolean) {
  const decimal = custom ? -1 : text.indexOf('.');
  const whole = decimal < 0 ? text : text.slice(0, decimal);
  let place = whole.match(/\d/g)?.length ?? 0;
  let fraction = 0;
  return Array.from(text, (character, index) => {
    if (!/\d/.test(character)) return { character, key: 'sep-' + index };
    const key = decimal < 0 || index < decimal ? 'whole-' + --place : 'fraction-' + ++fraction;
    return { character, key, digit: Number(character) };
  });
}

// The ribbon continues with 0–4 beyond 9, giving every pair a route of
// at most five steps. Rebase the starting point when rolling backwards.
export function digitTravel(position: number, digit: number) {
  const start = position % 10;
  if (digit - start > 5) return { from: start + 10, to: digit };
  if (start - digit > 5) return { from: start, to: digit + 10 };
  return { from: start, to: digit };
}

type Roll = { from: number; to: number; animation?: Animation };
const rolls = /* @__PURE__ */ new WeakMap<HTMLElement, Roll>();

type ReadingRoll = {
  text: string;
  value: number;
  animation?: Animation;
};
const readingRolls = /* @__PURE__ */ new WeakMap<HTMLElement, ReadingRoll>();

// A new digit, separator or sign changes the shape of the number. Turn the
// two complete readings together so 1,000 → 999 cannot briefly show 000.
// The actual columns remain in the grid to keep the reserved width.
function turnReading(root: HTMLElement, active: boolean, text: string, value: number) {
  const last = readingRolls.get(root);
  if (active && last?.text === text) return !!last.animation;

  const running = last?.animation;
  const canRoll = active && last && typeof root.animate === 'function' && Number.isFinite(value) && Number.isFinite(last.value);
  if (canRoll && running && (text === root.dataset.upper || text === root.dataset.lower)) {
    last.text = text;
    last.value = value;
    // reverse() at time zero rewinds to the opposite end. When the
    // request changes before the first frame there is nothing to undo.
    if (running.currentTime === 0 && running.playbackRate > 0) {
      running.cancel();
      delete root.dataset.upper;
      delete root.dataset.lower;
      last.animation = undefined;
    } else running.reverse();
    return true;
  }
  const current: ReadingRoll = { text, value };
  readingRolls.set(root, current);
  const clear = () => {
    delete root.dataset.upper;
    delete root.dataset.lower;
  };
  if (running) {
    running.cancel();
    clear();
  }
  if (!canRoll || last.text.replace(/\d/g, '#') === text.replace(/\d/g, '#')) return false;

  const rising = value > last.value;
  root.dataset.upper = rising ? last.text : text;
  root.dataset.lower = rising ? text : last.text;
  const frames = [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }];
  const animation = root.animate(rising ? frames : frames.reverse(), { ...juiceTiming.swap, fill: 'both' });
  current.animation = animation;
  animation.onfinish = animation.oncancel = () => {
    if (readingRolls.get(root) !== current || current.animation !== animation) return;
    clear();
    current.animation = undefined;
    animation.cancel();
  };
  return true;
}

export function syncNumber(root: HTMLElement | null, active: boolean, text?: string, value?: number) {
  // Vue can also render to a non-DOM host. The formatted text is sufficient there.
  if (!root?.querySelectorAll) return;
  if (text !== undefined && value !== undefined && turnReading(root, active, text, value)) active = false;
  for (const column of root.querySelectorAll<HTMLElement>('.j-rolling-digit-col')) {
    const ribbon = column.firstElementChild as HTMLElement;
    const digit = Number(column.dataset.digit);
    // A reserved place is empty, not a zero. On a carry reveal the
    // incoming digit directly instead of briefly showing a leading zero.
    if (column.dataset.blank) {
      rolls.get(ribbon)?.animation?.cancel();
      rolls.delete(ribbon);
      continue;
    }
    const previous = rolls.get(ribbon);
    if (active && previous && previous.to % 10 === digit) continue;

    // Read the interpolated position, never the last requested digit. The
    // underlying inline transform always holds the correct SSR / resting value.
    const running = previous?.animation;
    const progress = running?.effect?.getComputedTiming().progress ?? (running?.pending ? 0 : 1);
    running?.cancel();
    if (!previous || !active || !ribbon.animate) {
      rolls.set(ribbon, { from: digit, to: digit });
      continue;
    }
    const current = previous.from + (previous.to - previous.from) * progress;
    const { from, to } = digitTravel(current, digit);
    if (from === to) {
      rolls.set(ribbon, { from, to });
      continue;
    }
    const animation = ribbon.animate(
      [{ transform: `translateY(-${from * 10}%)` }, { transform: `translateY(-${to * 10}%)` }],
      Math.abs(to - from) <= 1 ? juiceTiming.swap : juiceTiming.shift,
    );
    rolls.set(ribbon, { from, to, animation });
  }
}

// Move the whole number on one baseline. Repeated input and reversals
// within the same gesture should never stack animations or replay old text.
export function stepMotion(elapsed: number) {
  const t = Math.max(0, Math.min(1, (elapsed - 110) / 110));
  const weight = t * t * (3 - 2 * t);
  return { distance: 0.95 * weight, duration: Math.round(120 * weight) };
}

type Reading = { value: number; time: number; animation?: Animation };
const readings = /* @__PURE__ */ new WeakMap<HTMLElement, Reading>();

export function syncSteps(root: HTMLElement | null, value: number, active: boolean) {
  if (!root) return;
  const last = readings.get(root);
  const now = performance.now();
  const direction = last && Number.isFinite(last.value) && Number.isFinite(value) ? Math.sign(value - last.value) : 0;
  const { distance, duration } = stepMotion(last ? now - last.time : Infinity);
  const current: Reading = { value, time: direction ? now : last?.time ?? -Infinity };
  readings.set(root, current);
  last?.animation?.cancel();
  if (!active || !direction || !duration || !root.animate) return;
  current.animation = root.animate([
    { transform: `translateY(${direction * distance}px)` },
    { transform: 'translateY(0)' },
  ], { duration, easing: juiceTiming.swap.easing });
}
