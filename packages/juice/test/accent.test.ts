import type { CSSProperties } from 'react';
import { expect, expectTypeOf, it } from 'vitest';
import { createJuiceAccent } from '../src/accent.ts';

const surfaces = {
  light: ['#f0efe9', '#fffefa', '#f0f0ea', '#fffef9'],
  dark: ['#10100f', '#222220', '#343431', '#32322e', '#444440'],
};

// Measure the exported hex bytes independently of the palette generator.
function luminance(hex: string) {
  const channel = (start: number) => {
    const byte = parseInt(hex.slice(start, start + 2), 16);
    return byte <= 10 ? byte / (255 * 12.92) : Math.pow((byte / 255 + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

it('returns inline hex variables and expands shorthand without changing the brand', () => {
  const accent = createJuiceAccent('#0Af');
  expectTypeOf(accent).toMatchTypeOf<CSSProperties>();
  expect(accent).toEqual(createJuiceAccent('#00aAfF', 'light'));
  expect(accent['--juice-signal']).toBe('#00aaff');
  expect(createJuiceAccent('#0a1B0C', 'dark')['--juice-signal']).toBe('#0a1b0c');
  expect(Object.keys(accent).sort()).toEqual([
    '--juice-control-active', '--juice-measure', '--juice-on-action', '--juice-on-control-active',
    '--juice-on-signal', '--juice-signal', '--juice-signal-ink', '--juice-signal-tint',
  ]);
  for (const color of Object.values(accent)) expect(color).toMatch(/^#[0-9a-f]{6}$/);
});

it('rejects invalid or non-opaque inputs without coercion or a silent fallback', () => {
  for (const value of [
    '', 'abc', '#12', '#abcd', '#12345', '#aabbccff', '#zzzzzz', ' #fff', '#fff\n',
    'red', 'rgb(0 0 0)', 'var(--brand)', null, undefined, 0xff0000, ['#abc'],
  ]) {
    const run = () => createJuiceAccent(value as string);
    expect(run).toThrow(TypeError);
    expect(run).toThrow(/#RGB.*#RRGGBB/);
  }
  for (const mode of ['auto', 'DARK', '', null, false]) {
    const run = () => createJuiceAccent('#fff', mode as 'light');
    expect(run).toThrow(TypeError);
    expect(run).toThrow(/light.*dark/);
  }
});

it('keeps the ink and tint recognizably blue on both surfaces', () => {
  for (const mode of ['light', 'dark'] as const) {
    const accent = createJuiceAccent('#3d63ff', mode);
    for (const color of [accent['--juice-signal-ink'], accent['--juice-signal-tint']]) {
      const rgb = parseInt(color.slice(1), 16);
      expect(rgb & 255).toBeGreaterThan((rgb >> 8) & 255);
      expect((rgb >> 8) & 255).toBeGreaterThan(rgb >> 16);
    }
  }
});

it.each(['light', 'dark'] as const)('keeps every text pair at 4.5:1 in %s mode', mode => {
  const samples = [
    '#ff792e', '#ff873d', '#ff4974', '#ffc4d4', '#3d63ff', '#863eff', '#b7fa2b', '#ffff00',
    // A single blue-channel step takes charcoal across the 4.5 cutoff.
    '#4b8a8b', '#4b8a8c',
    ...Array.from({ length: 256 }, (_, n) => '#' + n.toString(16).padStart(2, '0').repeat(3)),
    ...Array.from({ length: 4096 }, (_, n) => '#' + n.toString(16).padStart(3, '0')),
  ];
  for (const value of samples) {
    const {
      '--juice-signal': signal, '--juice-on-signal': text, '--juice-on-action': action,
      '--juice-signal-ink': ink, '--juice-signal-tint': tint,
      '--juice-control-active': control, '--juice-on-control-active': mark, '--juice-measure': measure,
    } = createJuiceAccent(value, mode);
    const expanded = value.length === 4 ? '#' + [...value.slice(1)].map(c => c + c).join('') : value;
    expect(signal).toBe(expanded);
    const minimum = Math.min(
      contrast(signal, text), contrast(text, action), contrast(ink, tint), contrast(control, mark),
      ...surfaces[mode].map(background => contrast(ink, background)),
    );
    expect(minimum, value).toBeGreaterThanOrEqual(4.5);
    expect(contrast(control, surfaces[mode][1]!), value).toBeGreaterThanOrEqual(mode === 'dark' ? 3 : 1.5);
    expect(contrast(measure, mode === 'dark' ? '#464640' : '#dedfd8'), value).toBeGreaterThanOrEqual(3);
  }
});
