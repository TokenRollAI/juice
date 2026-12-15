import { juiceTiming } from './motion-tokens.ts';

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

export function syncNumber(root: HTMLElement | null, active: boolean) {
  // Vue can also render to a non-DOM host. The formatted text is sufficient there.
  if (!root?.querySelectorAll) return;
  for (const column of root.querySelectorAll<HTMLElement>('.j-rolling-digit-col')) {
    const ribbon = column.firstElementChild as HTMLElement;
    const digit = Number(column.dataset.digit);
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
