import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { JMetricCard, JTrendChart, type MetricCardProps, type TrendChartProps } from '../src/workspace.ts';

const weeks = Object.freeze([
  { label: 'Monday', value: 12, previous: 10, highlight: 4 },
  { label: 'Tuesday', value: null, previous: 0 },
  { label: 'Wednesday', value: -3, previous: -1, highlight: 7 },
]);

const card = (props: MetricCardProps) => renderToString(createSSRApp(() => h(JMetricCard, props)));
const chart = (props: TrendChartProps) => renderToString(createSSRApp(() => h(JTrendChart, props)));

describe('JMetricCard and JTrendChart during server rendering', () => {
  it('keeps a passive metric out of tab order and expresses improvement independently of direction', async () => {
    const passive = await card({ label: 'Latency', value: 12, previous: 15, better: 'down' });
    expect(passive).not.toContain('<button');
    expect(passive).toContain('data-tone="good"');
    expect(passive).toContain('Latency 12 20% vs 15, down from previous period');
    const interactive = await card({ label: 'Reads', value: 7, previous: 0, selectable: true, defaultSelected: true });
    expect(interactive).toContain('aria-pressed="true"');
    expect(interactive).toContain('+7 vs 0, up from previous period');
    expect(interactive).not.toMatch(/NaN|Infinity/);
  });

  it('uses a single slider and preserves the index of missing observations', async () => {
    const html = await chart({ label: 'Reads', data: weeks, compare: true, selection: [2, 1] });
    expect(html.match(/role="slider"/g)).toHaveLength(1);
    expect(html).toContain('aria-valuemax="2"');
    expect(html).toContain('aria-valuenow="2"');
    expect(html).toContain('Wednesday, -3, Previous -1');
    expect(html).toContain('Tuesday – Wednesday');
    expect(html).not.toMatch(/NaN|Infinity/);
  });

  it('exposes a valid highlighted part, preserving zero and hiding invalid contributions', async () => {
    const html = await chart({ label: 'Reads', data: weeks, compare: true, view: 'table', highlightLabel: 'Guide' });
    expect(html).toContain('<table aria-label="Reads"');
    expect(html.match(/scope="row"/g)).toHaveLength(3);
    expect(html).toContain('data-label="Guide">4');
    expect(html).not.toContain('data-label="Guide">7');
    expect(html).toContain('data-label="Previous">0');
    expect(html).toContain('data-label="Reads">—');
    expect(html).not.toContain('role="slider"');
  });

  it('distinguishes an empty series from a zero and accepts controlled null', async () => {
    const empty = await chart({ label: 'Reads', data: [], emptyLabel: 'Nothing here' });
    expect(empty).toContain('Nothing here');
    expect(empty).not.toContain('role="slider"');
    const single = await chart({ label: 'Reads', data: [{ label: 'Only', value: 0 }], defaultSelection: [0, 0], selection: null });
    expect(single).toContain('aria-valuetext="Only, 0"');
    expect(single).not.toContain('Clear focus');
    expect(single).not.toMatch(/NaN|Infinity/);
  });
});
