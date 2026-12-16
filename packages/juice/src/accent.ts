type Hex = `#${string}`;
type RGB = [number, number, number];

export type JuiceAccent = {
  '--juice-signal': Hex;
  '--juice-on-signal': Hex;
  '--juice-on-action': Hex;
  '--juice-signal-ink': Hex;
  '--juice-signal-tint': Hex;
  '--juice-control-active': Hex;
  '--juice-on-control-active': Hex;
  '--juice-measure': Hex;
  // Give React's all-optional CSSProperties a shared key without emitting a color override.
  color?: never;
};

const charcoal: RGB = [25, 24, 18];
const cream: RGB = [255, 254, 249];
const minContrast = 4.5;

function hex(rgb: RGB): Hex {
  return `#${rgb.map(c => c.toString(16).padStart(2, '0')).join('')}`;
}

function luminance([r, g, b]: RGB) {
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function tint([r, g, b]: RGB, dark: boolean): RGB {
  const mix = (base: number, ink: number) => Math.round(base + (ink - base) * 0.16);
  return dark ? [mix(34, r), mix(34, g), mix(32, b)] : [mix(255, r), mix(254, g), mix(250, b)];
}

function shadeFor(signal: RGB, dark: boolean, surface: RGB, ratio: number) {
  const limit = (luminance(surface) + 0.05) * (dark ? ratio : 1 / ratio) - 0.05;
  const original = luminance(signal);
  if (dark ? original >= limit : original <= limit) return signal;
  const min = Math.min(...signal);
  const max = Math.max(...signal);
  const range = dark ? 255 - min : max;

  // Shift all channels together, reducing chroma only when a channel reaches the gamut edge.
  function shade(step: number): RGB {
    const start = dark ? min : max;
    const end = start + (dark ? step : -step);
    const scale = Math.min(1, (range - step) / (max - min || 1));
    const channel = (c: number) => Math.round(end + (c - start) * scale);
    return [channel(signal[0]), channel(signal[1]), channel(signal[2])];
  }

  // Search the actual 8-bit colors so rounding cannot push the result below the threshold.
  let low = 0, high = range;
  while (low < high) {
    const step = (low + high) >> 1;
    const value = luminance(shade(step));
    if (dark ? value >= limit : value <= limit) high = step;
    else low = step + 1;
  }
  return shade(low);
}

function foreground(color: RGB): RGB {
  const y = luminance(color) + 0.05;
  if ((luminance(cream) + 0.05) / y >= minContrast) return cream;
  // In the narrow range where both warm neutrals miss the cutoff, black still clears it.
  return y / (luminance(charcoal) + 0.05) >= minContrast ? charcoal : [0, 0, 0];
}

/** Create inline CSS variables for an opaque sRGB brand color and the current surface mode. */
export function createJuiceAccent(value: string, mode: 'light' | 'dark' = 'light'): JuiceAccent {
  if (typeof value !== 'string' || !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value)) {
    throw new TypeError('createJuiceAccent expects an opaque sRGB hex color (#RGB or #RRGGBB).');
  }
  if (mode !== 'light' && mode !== 'dark') {
    throw new TypeError("createJuiceAccent mode must be 'light' or 'dark'.");
  }

  const digits = value.slice(1);
  const n = parseInt(digits.length === 3 ? digits.replace(/./g, '$&$&') : digits, 16);
  const signal: RGB = [n >> 16, (n >> 8) & 255, n & 255];
  const dark = mode === 'dark';
  const text = foreground(signal);
  // Bound all the neutral surfaces with the darkest light tint and lightest dark tint.
  const ink = shadeFor(signal, dark, tint(dark ? [255, 255, 255] : [0, 0, 0], dark), minContrast);
  // Preserve the brand on feature cards. Small controls need a visible face
  // on the card, and a measured fill must be distinct from the empty channel.
  const control = dark
    ? shadeFor(signal, true, [34, 34, 32], 3)
    : shadeFor(signal, false, [255, 254, 250], 1.5);
  const measure = shadeFor(signal, dark, dark ? [70, 70, 64] : [222, 223, 216], 3);
  return {
    '--juice-signal': hex(signal),
    '--juice-on-signal': hex(text),
    '--juice-on-action': hex(text === cream ? charcoal : cream),
    '--juice-signal-ink': hex(ink),
    '--juice-signal-tint': hex(tint(ink, dark)),
    '--juice-control-active': hex(control),
    '--juice-on-control-active': hex(foreground(control)),
    '--juice-measure': hex(measure),
  };
}
