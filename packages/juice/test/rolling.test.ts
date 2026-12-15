import { expect, it, vi } from 'vitest';
import { digitTravel, numberColumns, syncNumber } from '../src/rolling.ts';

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
