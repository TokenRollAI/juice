import { it, expect } from 'vitest';
import { attachSegmentIndicator, createRangeScale, createScrubControl, createStepScale, numberFieldReading, numberPrecision, numberStep, rovingIndex, sliderRuler, startScrubGesture } from '../src/track.ts';

it('shares keyboard direction and wrapping between segmented controls, tabs and accordion headers', () => {
  expect(rovingIndex('ArrowLeft', 0, 3, 'horizontal')).toBe(2);
  expect(rovingIndex('ArrowLeft', 0, 3, 'horizontal', true)).toBe(1);
  expect(rovingIndex('ArrowDown', 2, 3, 'vertical', true)).toBe(0);
  expect(rovingIndex('ArrowUp', 0, 3, 'vertical', false, false)).toBe(0);
  expect(rovingIndex('Home', 2, 3, 'both')).toBe(0);
  expect(rovingIndex('End', 0, 3, 'both')).toBe(2);
  expect(rovingIndex('ArrowUp', 0, 3, 'horizontal')).toBeUndefined();
  expect(rovingIndex('Home', 0, 0, 'horizontal')).toBeUndefined();
});

it('waits for touch intent and leaves page scrolling and secondary pointers alone', () => {
  const start = { pointerId: 1, pointerType: 'touch', clientX: 72, clientY: 135 };
  const tap = startScrubGesture(start);
  expect(tap.read(start)).toBeUndefined();
  expect(tap.read({ ...start, clientX: 75 }, true)).toBe(75);
  const scroll = startScrubGesture(start);
  expect(scroll.read({ ...start, clientY: 155 })).toBeUndefined();
  expect(scroll.read({ ...start, clientX: 190 }, true)).toBeUndefined();
  const drag = startScrubGesture(start);
  expect(drag.read({ ...start, pointerId: 2, clientY: 184 })).toBeUndefined();
  expect(drag.read({ ...start, clientX: 92 })).toBe(92);
  expect(drag.read({ ...start, clientX: 94, clientY: 230 })).toBe(94);
  expect(startScrubGesture({ ...start, pointerType: 'mouse' }).read(start)).toBe(72);
});

it('preserves a slider grab through reversals and ignores taps on the thumb', () => {
  const start = { pointerId: 1, pointerType: 'touch', clientX: 107, clientY: 20 };
  const drag = startScrubGesture(start, true, 100);
  expect(drag.read({ ...start, clientX: 109 }, true)).toBeUndefined();
  expect(drag.read({ ...start, clientX: 147 })).toBe(140);
  expect(drag.read({ ...start, clientX: 87 })).toBe(80);
  expect(drag.read(start, true)).toBe(100);
  expect(startScrubGesture({ ...start, pointerType: 'mouse' }, true, 0).read(start)).toBe(0);
});

it('retargets the actual indicator in local coordinates and discards old geometry on resize', () => {
  let now = 0;
  let frame: FrameRequestCallback | undefined;
  const host = {
    performance: { now: () => now },
    requestAnimationFrame(next: FrameRequestCallback) {
      frame = next;
      return 1;
    },
    cancelAnimationFrame() {
      frame = undefined;
    },
  };
  const lane = { ownerDocument: { defaultView: host }, parentElement: { dataset: { variant: 'pill' } }, clientWidth: 310, clientHeight: 42 };
  const pill = { style: { width: '', height: '', transform: '' } };
  function item(offsetLeft: number, offsetWidth: number) {
    return {
      offsetLeft, offsetWidth, offsetTop: 4, offsetHeight: 34,
      dataset: {} as { covered?: string },
      removeAttribute(name: string) {
        if (name === 'data-covered') delete this.dataset.covered;
      },
    };
  }
  const day = item(4, 92);
  const week = item(101, 91);
  const month = item(196, 110);
  const coverage = () => [day, week, month].map(item => item.dataset.covered);
  const controls = new Map([
    ['day', day],
    ['week', week],
    ['month', month],
  ]);
  const ready: boolean[] = [];
  const track = attachSegmentIndicator(
    lane as unknown as HTMLElement,
    pill as unknown as HTMLElement,
    controls as unknown as Map<string, HTMLButtonElement>,
    (flag) => ready.push(flag),
  );
  function check() {
    const [x, y] = pill.style.transform.match(/-?[\d.]+/g)!.map(Number);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x! + parseFloat(pill.style.width)).toBeLessThanOrEqual(lane.clientWidth);
    expect(y! + parseFloat(pill.style.height)).toBeLessThanOrEqual(lane.clientHeight);
  }
  track.sync('month', true);
  // Switch to Week when the pill is crossing it at speed on the way to Day.
  // It should settle there without overshooting or reversing a second time.
  track.sync('day', true);
  expect(coverage()).toEqual(['false', 'false', 'true']);
  for (let step = 0; step < 6; step++) {
    now += 16;
    frame?.(now);
  }
  const distance = () => Math.abs(Number(pill.style.transform.match(/-?[\d.]+/)![0]) - week.offsetLeft);
  let remaining = distance();
  expect(remaining).toBeLessThan(4);
  expect(coverage()).toEqual(['false', 'true', 'false']);
  track.sync('week', true);
  for (let step = 0; step < 40; step++) {
    now += 16;
    frame?.(now);
    expect(distance()).toBeLessThanOrEqual(remaining);
    remaining = distance();
  }
  expect(remaining).toBe(0);
  expect(coverage()).toEqual([undefined, undefined, undefined]);
  for (let n = 0; n < 64; n++) {
    if (n % 5 === 0) track.sync(n % 10 === 0 ? 'day' : 'month', true);
    now += 16;
    frame?.(now);
    check();
  }
  lane.clientWidth = 160;
  day.offsetWidth = 74;
  month.offsetLeft = 82;
  month.offsetWidth = 74;
  track.sync('day', true);
  check();
  expect(frame).toBeUndefined();
  expect(pill.style.transform).toBe('translate(4px, 4px)');
  lane.clientWidth = 0;
  track.sync('month', true);
  lane.clientWidth = 160;
  track.sync('month', true);
  check();
  expect(ready).toEqual([true, false, true]);
  track.sync('day', false);
  expect(frame).toBeUndefined();
  expect(coverage()).toEqual([undefined, undefined, undefined]);
  lane.parentElement.dataset.variant = 'line';
  track.sync('month', true);
  expect(coverage()).toEqual([undefined, undefined, undefined]);
  track.dispose();
  expect(frame).toBeUndefined();
});

it('shares exact decimal stops between pointer, keyboard and display', () => {
  const scale = createStepScale(-.3, .3, .1);
  let value = -.3;
  for (const expected of [-.2, -.1, 0, .1, .2, .3]) {
    value = scale.move(value, 1);
    expect(value).toBe(expected);
    expect(scale.snap(expected)).toBe(expected);
  }
  expect(scale.clean(.1 + .2)).toBe(.3);
  expect(scale.format(0)).toBe('0.0');
  expect(scale.snap(-1e-16)).toBe(0);
  const offset = createStepScale(.05, 2, .1);
  expect(offset.move(.95, 1)).toBe(1.05);
  expect(offset.format(1.05)).toBe('1.05');
  const tiny = createStepScale(0, 9e-7, 1e-7);
  expect(tiny.move(1e-7, 1)).toBe(2e-7);
  expect(tiny.format(2e-7)).toBe('0.0000002');
});

it('keeps the last partial stop reachable in both directions', () => {
  const scale = createStepScale(0, 10, 3);
  expect(scale.move(10, -1)).toBe(9);
  expect(scale.move(9, 1)).toBe(10);
  expect(scale.snap(9.49)).toBe(9);
  expect(scale.snap(9.51)).toBe(10);
});

it('does not skip the closest stop, stall at floating point boundaries, or drift when paging', () => {
  const exact = createStepScale(0, 10, 1);
  expect(exact.move(4.6, 1)).toBe(5);
  expect(exact.move(4.4, -1)).toBe(4);
  const fraction = createStepScale(0, 1 / 3, .01);
  let value = 1 / 3;
  for (let i = 33; i >= 0; i--) {
    value = fraction.move(value, -1);
    expect(value).toBe(i / 100);
  }
  const arithmetic = createStepScale(0, .1 + .2, .1);
  expect(arithmetic.move(.2, 1)).toBe(.3);
  expect(arithmetic.format(.2)).toBe('0.2');
  expect(arithmetic.format(.1 + .2)).toBe('0.3');
  const pages = createStepScale(0, 15, 1);
  expect(pages.move(pages.move(5, 1, true), -1, true)).toBe(5);
});

it('round trips fractional stops through a controlled slider without sticking or padding', () => {
  for (const steps of [3, 30, 60]) {
    const scale = createStepScale(0, 1, 1 / steps);
    let value = 0;
    const stops = [0];
    for (let i = 1; i <= steps; i++) {
      value = scale.move(scale.clean(value), 1);
      expect(value).toBeCloseTo(i / steps, 14);
      expect(scale.snap(value)).toBe(value);
      stops.push(value);
    }
    expect(value).toBe(1);
    expect(scale.format(value)).toBe('1');
    for (let i = steps - 1; i >= 0; i--) {
      value = scale.move(scale.clean(value), -1);
      expect(value).toBe(stops[i]);
    }
    expect(scale.format(value)).toBe('0');
  }
  const thirds = createStepScale(0, 1, 1 / 3);
  expect(thirds.format(2 / 3)).toBe('0.666667');
  expect(thirds.move(2 / 3, -1)).toBe(1 / 3);
});

it('keeps every mark selectable on a dense or partial scale', () => {
  expect(sliderRuler(512, 8192, 256).ticks).toHaveLength(31);
  expect(sliderRuler(0, 1, .3).ticks.map(tick => tick.index)).toEqual([0, 1, 2, 3, 1 / .3]);
  expect(sliderRuler(1, 1, 1).ticks).toEqual([]);
  expect(sliderRuler(0, 1, 0).ticks).toEqual([]);
  for (let width = 182; width <= 300; width++) {
    const { ticks, intervals } = sliderRuler(180, width, 1);
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    expect(ticks.length).toBeLessThanOrEqual(41);
    expect(ticks[0]).toEqual({ index: 0, major: true });
    expect(ticks.at(-1)).toEqual({ index: intervals, major: true });
    let previous = -1;
    for (const tick of ticks) {
      const value = (width - 180) * tick.index / intervals;
      expect(value).toBeCloseTo(Math.round(value), 10);
      expect(tick.index - previous).toBeGreaterThan(.5);
      previous = tick.index;
    }
  }
});

it('keeps both thumbs on the same real values as a single slider, including the shorter last interval', () => {
  const scale = createRangeScale(0, 1, .3, 1);
  expect(scale.steps).toBe(4);
  expect(scale.gap).toBe(1);
  expect([0, 1, 2, 3, 4].map(scale.toValue)).toEqual([0, .3, .6, .9, 1]);
  expect([0, 1, 2, 3, 4].map(scale.toPercent)).toEqual([0, 30, 60, 90, 100]);
  expect([.89, .94, .96, 1].map(scale.fromFraction)).toEqual([3, 3, 4, 4]);
  for (const [min, max, step] of [[0, .1 + .2, .1], [-.3, .3, .1], [.05, 2, .1], [0, 1, 1 / 3], [0, 1, 3]] as const) {
    const range = createRangeScale(min, max, step, 3);
    for (let i = 0; i <= range.steps; i++) {
      expect(range.toIndex(range.toValue(i))).toBe(i);
      expect(range.fromFraction(range.toPercent(i) / 100)).toBe(i);
    }
  }
});

it('constrains the stepper reading and keeps room for an offset or partial endpoint', () => {
  expect(numberFieldReading(0, 2, 30, 2)).toEqual({ value: 2, decrease: 2, increase: 4, decimals: 0 });
  expect(numberFieldReading(NaN, -Infinity, Infinity, .1)).toEqual({ value: 0, decrease: -.1, increase: .1, decimals: 1 });
  expect(numberFieldReading(10, .05, 1, .1)).toEqual({ value: 1, decrease: .95, increase: 1, decimals: 2 });
  expect(numberFieldReading(.1 + .2, 0, 1, .1)).toEqual({ value: .3, decrease: .2, increase: .4, decimals: 1 });
});

it('takes one real step from a partial endpoint or a number between stops', () => {
  expect(numberStep(1, -1, 0, 1, .3)).toBe(.9);
  expect(numberStep(.9, 1, 0, 1, .3)).toBe(1);
  expect(numberStep(.21, -1, 0, 1, .1)).toBe(.2);
  expect(numberStep(-.12, 1, -Infinity, Infinity, .1)).toBe(-.1);
  expect(numberStep(-.3, -1, -Infinity, Infinity, .1)).toBe(-.4);
  expect(numberStep(.2, 1, 0, Infinity, .1)).toBe(.3);
  expect(numberPrecision(.3, .1)).toBe(1);
  expect(numberPrecision(.2 + .1, 1e-4)).toBe(4);
});

it('uses the inset rail to map a pane divider while the workspace keeps pointer capture', () => {
  let value = 50;
  let captured = false;
  const host = {
    ownerDocument: Object.assign(new EventTarget(), { defaultView: null }),
    getBoundingClientRect: () => ({ left: 0, width: 200 }),
    setPointerCapture() { captured = true; },
    hasPointerCapture: () => captured,
    releasePointerCapture() { captured = false; },
  } as unknown as HTMLElement;
  const rail = { getBoundingClientRect: () => ({ left: 48, width: 104 }) } as HTMLElement;
  const scrub = createScrubControl(() => ({
    value, min: 24, max: 76, step: 2, continuous: true, onChange(next) { value = next; },
  }), () => {});
  const down = { clientX: 84, clientY: 10, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };
  scrub.down(host, down, null, rail);
  expect(captured).toBe(true);
  expect(value).toBe(42);
  scrub.move({ ...down, clientX: 85 });
  expect(value).toBe(42.5);
  scrub.move({ ...down, clientX: 199 });
  expect(value).toBe(76);
  scrub.cancel();
  expect(captured).toBe(false);
  expect(value).toBe(50);
});

it('separates live updates from one commit and cancels a captured pointer before release', () => {
  let value = 20;
  const updates: number[] = [];
  const commits: number[] = [];
  const view = Object.assign(new EventTarget(), { AbortController });
  const captures = new Set<number>();
  const element = {
    ownerDocument: Object.assign(new EventTarget(), { defaultView: view }),
    getBoundingClientRect: () => ({ left: 0, width: 100 }),
    setPointerCapture: (id: number) => captures.add(id),
    hasPointerCapture: (id: number) => captures.has(id),
    releasePointerCapture: (id: number) => captures.delete(id),
  } as unknown as HTMLElement;
  const control = createScrubControl(() => ({
    value, min: 0, max: 100, step: 10, withThumb: true, panY: true,
    onChange(next) { value = next; updates.push(next); },
    onValueCommit(next) { commits.push(next); },
  }), () => {});
  const down = { clientX: 20, clientY: 10, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };
  const up = { ...down, clientX: 68, type: 'pointerup' };
  control.down(element, down);
  control.move({ ...down, clientX: 68 });
  const escape = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' });
  view.dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(true);
  expect(captures.size).toBe(0);
  control.end(up);
  expect(updates).toEqual([70, 20]);
  expect(commits).toEqual([]);
  control.down(element, down);
  for (const clientX of [40, 50, 68]) control.move({ ...down, clientX });
  control.end(up);
  control.end(up);
  expect(commits).toEqual([70]);
  control.down(element, { ...down, clientX: 70 });
  control.move({ ...down, clientX: 50 });
  control.dispose();
  view.dispatchEvent(new Event('blur'));
  expect(captures.size).toBe(0);
  expect(commits).toEqual([70]);
  expect(updates.at(-1)).toBe(50);
});

const pointer = { clientX: 70, clientY: 10, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };
const release = { ...pointer, type: 'pointerup' };

function scrubFixture(onFieldsetChange?: (disabled: boolean) => void) {
  const changes: number[] = [];
  const commits: number[] = [];
  const captures = new Set<number>();
  const track = {
    getBoundingClientRect: () => ({ left: 0, width: 100 }),
    setPointerCapture: (id: number) => captures.add(id),
    hasPointerCapture: (id: number) => captures.has(id),
    releasePointerCapture: (id: number) => captures.delete(id),
  } as unknown as HTMLElement;
  const options = {
    min: 0, max: 100, step: 1, value: 20, panY: true,
    onChange(next: number) { options.value = next; changes.push(next); },
    onValueCommit(next: number) { commits.push(next); },
  };
  const control = createScrubControl(() => options, () => {}, onFieldsetChange);
  return { control, track, options, changes, commits, captures };
}

it('invalidates a drag before another move, a release or a touch tap can use the old scale', () => {
  for (const [limits, restored] of [[{ max: 40 }, 20], [{ min: 30 }, 30], [{ max: 10 }, 10], [{ step: 5 }, 20]] as const) {
    const { control, track, options, changes, commits, captures } = scrubFixture();
    control.down(track, pointer);
    Object.assign(options, limits);
    control.move({ ...pointer, clientX: 90 });
    expect(captures.size).toBe(0);
    control.end(release);
    expect(changes).toEqual([70, restored]);
    expect(commits).toEqual([]);
  }
  for (const pointerType of ['mouse', 'touch']) {
    const { control, track, options, changes, commits } = scrubFixture();
    control.down(track, { ...pointer, pointerType });
    options.max = 40;
    control.end({ ...release, pointerType });
    expect(changes).toEqual(pointerType === 'mouse' ? [70, 20] : []);
    expect(commits).toEqual([]);
  }
});

it('keeps equivalent scales live and preserves an owner reset when the bounds change', () => {
  const { control, track, options, changes, commits, captures } = scrubFixture();
  control.down(track, pointer);
  options.step = 0; // normalizes to the same step
  control.sync(track);
  control.end(release);
  expect(commits).toEqual([70]);
  control.down(track, { ...pointer, clientX: 50 });
  options.max = 40;
  options.value = 15;
  control.sync(track);
  expect(captures.size).toBe(0);
  control.end(release);
  expect(changes).toEqual([70, 50]);
  expect(commits).toEqual([70]);
  expect(options.value).toBe(15);
});

it('checks every disabled ancestor even inside a first legend and before mutation delivery', () => {
  const disabled: boolean[] = [];
  const { control, track, changes, commits, captures } = scrubFixture(value => disabled.push(value));
  const outer = { querySelector: () => null };
  let inFirstLegend = true;
  let outerDisabled = false;
  const inner = {
    querySelector: () => ({ contains: () => inFirstLegend }),
    parentElement: { closest: (selector: string) => selector === 'fieldset' || outerDisabled ? outer : null },
  };
  Object.assign(track, { closest: () => inner });
  control.sync(track);
  control.down(track, pointer);
  expect(captures.size).toBe(1);
  outerDisabled = true;
  control.end(release); // same task as fieldset.disabled = true
  expect(captures.size).toBe(0);
  expect(changes).toEqual([70, 20]);
  control.sync(track);
  outerDisabled = false;
  control.sync(track);
  inFirstLegend = false;
  control.sync(track);
  expect(disabled).toEqual([true, false, true]);
  control.down(track, pointer);
  control.key({
    currentTarget: track, key: 'ArrowRight', ctrlKey: false, altKey: false, metaKey: false,
    defaultPrevented: false, preventDefault() { throw new Error('A disabled slider consumed a key'); },
  });
  expect(captures.size).toBe(0);
  expect(changes).toEqual([70, 20]);
  expect(commits).toEqual([]);
  control.dispose();
});
