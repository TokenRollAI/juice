import { expect, it, vi } from 'vitest';
import { digitTravel, numberColumns, numberReading, stepMotion, syncNumber, syncSteps } from '../src/rolling.ts';

it('tracks decimal places through a carry, grouping marks and a sign change', () => {
  const keys = (text: string, custom = false) =>
    numberColumns(text, custom).filter(col => col.digit !== undefined).map(col => col.key);
  expect(keys('-999.99')).toEqual(keys('1,000.00').slice(1));
  expect(keys('8.1')).toEqual(keys('8.15').slice(0, 2));
  expect(keys('€ 999,99', true)).toEqual(keys('€ 1.000,00', true).slice(1));
});

it('rolls across zero in one step and stays inside the ribbon when interrupted', () => {
  expect(digitTravel(9, 0)).toEqual({ from: 9, to: 10 });
  expect(digitTravel(0, 9)).toEqual({ from: 10, to: 9 });
  expect(digitTravel(9.75, 9)).toEqual({ from: 9.75, to: 9 });
  for (let start = 0; start <= 14; start += 0.25) {
    for (let digit = 0; digit <= 9; digit++) {
      const { from, to } = digitTravel(start, digit);
      expect([from % 10, to % 10]).toEqual([start % 10, digit]);
      expect(Math.abs(to - from)).toBeLessThanOrEqual(5);
      expect(Math.max(from, to)).toBeLessThanOrEqual(14);
    }
  }
});

it('reverses from the painted value and stops immediately when motion is disabled', () => {
  const cancel = vi.fn();
  const animate = vi.fn((_frames: Keyframe[]) => ({
    cancel, effect: { getComputedTiming: () => ({ progress: 0.75 }) },
  }));
  const column = { dataset: { digit: '9' }, firstElementChild: { animate } };
  const root = { querySelectorAll: () => [column] } as unknown as HTMLElement;
  syncNumber(root, true);
  expect(animate).not.toHaveBeenCalled();
  column.dataset.digit = '0';
  syncNumber(root, true);
  syncNumber(root, true);
  expect(animate).toHaveBeenCalledTimes(1);
  column.dataset.digit = '9';
  syncNumber(root, true);
  expect(animate.mock.calls[1]?.[0]).toEqual([{ transform: 'translateY(-97.5%)' }, { transform: 'translateY(-90%)' }]);
  syncNumber(root, false);
  expect(cancel).toHaveBeenCalledTimes(2);
  expect(animate).toHaveBeenCalledTimes(2);
});

it('holds the baseline during repeated input and keeps single steps within one pixel', () => {
  for (const elapsed of [0, 16, 33, 100, 110]) {
    expect(stepMotion(elapsed)).toEqual({ distance: 0, duration: 0 });
  }
  const slow = stepMotion(300);
  const medium = stepMotion(165);
  expect(medium.duration).toBeGreaterThan(0);
  expect(medium.duration).toBeLessThan(slow.duration);
  expect(medium.distance).toBeLessThan(slow.distance);
  expect(slow.distance).toBeLessThanOrEqual(1);
});

it('moves the entire reading together and cancels without replay on reversal', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const cancel = vi.fn();
  const animate = vi.fn((_frames: Keyframe[]) => ({ cancel }));
  const root = { animate } as unknown as HTMLElement;
  try {
    syncSteps(root, 2048, true);
    syncSteps(root, 2304, true);
    expect(animate.mock.calls[0]?.[0][0]?.transform).toMatch(/^translateY\(0\./);
    expect(animate.mock.calls[0]?.[0].every(frame => frame.opacity === undefined)).toBe(true);
    clock.mockReturnValue(33);
    syncSteps(root, 2048, true);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(animate).toHaveBeenCalledTimes(1);
    clock.mockReturnValue(600);
    syncSteps(root, 1792, true);
    expect(animate.mock.calls.at(-1)?.[0][0]?.transform).toMatch(/^translateY\(-0\./);
    syncSteps(root, 1792, false);
    expect(cancel).toHaveBeenCalledTimes(2);
  } finally {
    clock.mockRestore();
  }
});

it('reserves grouping and fraction space without changing the accessible reading', () => {
  expect(numberReading(999.5, 2, 4)).toEqual({ formatted: '999.50', display: '0,999.50' });
  expect(numberReading(1000, 2, 4)).toEqual({ formatted: '1,000.00', display: '1,000.00' });
  expect(numberReading(12, 0, 4, String)).toEqual({ formatted: '12', display: '0012' });
  expect(numberReading(0, 0, 3).formatted).toBe('0');
  expect(numberReading(NaN).formatted).toBe('—');
});

it('reveals the actual new place at a carry without rolling from a visible zero', () => {
  const animate = vi.fn();
  const column = { dataset: { digit: '0', blank: 'true' }, firstElementChild: { animate } };
  const root = { querySelectorAll: () => [column] } as unknown as HTMLElement;
  syncNumber(root, true);
  column.dataset = { digit: '1', blank: '' };
  syncNumber(root, true);
  expect(animate).not.toHaveBeenCalled();
});

it('turns both complete readings on a carry and reverses the same animation', () => {
  const animation = { currentTime: 54, playbackRate: 1, reverse: vi.fn(), cancel: vi.fn() };
  const animate = vi.fn(() => animation);
  const root = { animate, dataset: {}, querySelectorAll: () => [] } as unknown as HTMLElement;
  syncNumber(root, true, '1,000', 1000);
  syncNumber(root, true, '999', 999);
  expect(root.dataset).toEqual({ upper: '999', lower: '1,000' });
  syncNumber(root, true, '1,000', 1000);
  expect(animation.reverse).toHaveBeenCalledOnce();
  expect(animate).toHaveBeenCalledOnce();
  syncNumber(root, false, '1,000', 1000);
  expect(root.dataset).toEqual({});
  expect(animation.cancel).toHaveBeenCalledOnce();
});

it('cancels a reversal before the first frame and skips motion for unknown readings', () => {
  const animation = { currentTime: 0, playbackRate: 1, reverse: vi.fn(), cancel: vi.fn() };
  const animate = vi.fn(() => animation);
  const root = { animate, dataset: {}, querySelectorAll: () => [] } as unknown as HTMLElement;
  syncNumber(root, true, '-1', -1);
  syncNumber(root, true, '0', 0);
  syncNumber(root, true, '-1', -1);
  expect(root.dataset).toEqual({});
  expect(animation.reverse).not.toHaveBeenCalled();
  syncNumber(root, true, '—', NaN);
  expect(animate).toHaveBeenCalledOnce();
});
