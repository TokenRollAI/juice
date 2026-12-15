import { it, expect } from 'vitest';
import { attachSegmentIndicator, rovingIndex, startScrubGesture } from '../src/track.ts';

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
  const lane = { ownerDocument: { defaultView: host }, clientWidth: 310, clientHeight: 42 };
  const pill = { style: { width: '', height: '', transform: '' } };
  const day = { offsetLeft: 4, offsetTop: 4, offsetWidth: 92, offsetHeight: 34 };
  const month = { offsetLeft: 196, offsetTop: 4, offsetWidth: 110, offsetHeight: 34 };
  const week = { offsetLeft: 101, offsetTop: 4, offsetWidth: 91, offsetHeight: 34 };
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
  for (let step = 0; step < 6; step++) {
    now += 16;
    frame?.(now);
  }
  const distance = () => Math.abs(Number(pill.style.transform.match(/-?[\d.]+/)![0]) - week.offsetLeft);
  let remaining = distance();
  expect(remaining).toBeLessThan(4);
  track.sync('week', true);
  for (let step = 0; step < 40; step++) {
    now += 16;
    frame?.(now);
    expect(distance()).toBeLessThanOrEqual(remaining);
    remaining = distance();
  }
  expect(remaining).toBe(0);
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
  track.sync('month', true);
  track.dispose();
  expect(frame).toBeUndefined();
});
