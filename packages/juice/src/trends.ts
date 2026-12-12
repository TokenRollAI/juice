/** Range validation, chart layout, and formatting shared by both renderers. */
export function isReading(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatReading(value: number) {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function difference(value: number, previous: number) {
  if (value === previous) return '0%';
  if (!previous) return null;
  const percent = Math.abs((value - previous) / previous) * 100;
  return !Number.isFinite(percent) ? null : percent < 0.1 ? '<0.1%' : formatReading(Math.round(percent * 10) / 10) + '%';
}

export type TrendPoint = {
  label: string;
  /** A compact axis label, e.g. "Fri". The full label is always available in the readout. */
  tick?: string;
  value: number | null;
  previous?: number | null;
  /** An optional part of value. Invalid contributions are omitted, never clipped into a misleading result. */
  highlight?: number | null;
};

/** Both endpoints are inclusive, zero-based indices in data. */
export type TrendRange = readonly [number, number];

export type TrendView = 'chart' | 'table';

export function inBounds(value: unknown, length: number): value is number {
  return isReading(value) && Number.isInteger(value) && value >= 0 && value < length;
}

export function validRange(input: unknown, length: number): input is TrendRange {
  return Array.isArray(input) && input.length === 2 && inBounds(input[0], length) && inBounds(input[1], length);
}

export function orderedRange(a: number, b: number): TrendRange {
  return a <= b ? [a, b] : [b, a];
}

export function sameRange(a: TrendRange | null, b: TrendRange | null) {
  return a?.[0] === b?.[0] && a?.[1] === b?.[1];
}

export function rangeText(data: readonly TrendPoint[], selection: TrendRange) {
  const [a, b] = selection;
  return a === b ? data[a]!.label : data[a]!.label + ' – ' + data[b]!.label;
}

export function chartScale(data: readonly TrendPoint[], compare: boolean) {
  let low = 0, high = 0, peak = -1;
  for (const [index, point] of data.entries()) {
    if (isReading(point.value)) {
      if (peak === -1 || point.value > data[peak]!.value!) peak = index;
      low = Math.min(low, point.value);
      high = Math.max(high, point.value);
    }
    if (compare && isReading(point.previous)) {
      low = Math.min(low, point.previous);
      high = Math.max(high, point.previous);
    }
  }
  // Keep zero on the scale. An all-zero period is different from an empty one.
  const extent = Math.max(high, -low) || 1;
  const unit = Math.pow(10, Math.floor(Math.log10(extent))) || extent;
  const step = ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10].find(n => n >= extent / unit) ?? 10) * unit;
  const bound = Number.isFinite(step) ? step : extent;
  const max = high > 0 || low === 0 ? bound : 0;
  const min = low < 0 ? -bound : 0;
  const ticks = high > 0 && low < 0 ? [max, 0, min] : [max, (max + min) / 2, min];
  const position = (value: number) => (value / bound - min / bound) / (max / bound - min / bound) * 100;
  return { peak, ticks, position, zero: position(0) };
}

export function hasPart(point: TrendPoint): point is TrendPoint & { value: number; highlight: number } {
  const { value, highlight } = point;
  return isReading(value) && isReading(highlight) && value >= 0 && highlight >= 0 && highlight <= value;
}

export function tickLayout(count: number, limit: number) {
  const size = Math.min(limit, count);
  const width = 100 / size;
  return Array.from({ length: size }, (_, slot) => {
    const index = size === 1 ? 0 : Math.round(slot * (count - 1) / (size - 1));
    const center = (index + .5) / count * 100;
    const left = Math.min(100 - width, Math.max(0, center - width / 2));
    const alignEdge = count > size && (slot === 0 || slot === size - 1);
    return { index, style: {
      width: width + '%', left: left + '%',
      textAlign: alignEdge ? slot === 0 ? 'left' as const : 'right' as const : 'center' as const,
    } };
  });
}

export type ChartGesture = {
  id: number; index: number; anchor: number; x: number; y: number; moved: boolean;
};
