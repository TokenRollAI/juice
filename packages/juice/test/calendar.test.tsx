import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CalendarRangePicker } from '../src/components-web-blocks.tsx';

describe('CalendarRangePicker', () => {
  it('defaults to seven local days and keeps the tab stop in the displayed month', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2024, 2, 2, 12));
      const html = renderToStaticMarkup(<CalendarRangePicker />);
      expect(html).toContain('data-today-iso="2024-03-02"');
      expect(html).toContain('Feb 25 – Mar 2, 2024');
      expect(html).toContain('7 days');
      expect(html).toContain('aria-label="March 2024"');
      expect(html).toMatch(/tabindex="0"[^>]+aria-current="date"[^>]+aria-label="Mar 2, 2024, today"/i);
      for (const [, id] of html.matchAll(/aria-(?:controls|describedby)="([^"]+)"/g)) {
        expect(html).toContain('id="' + id + '"');
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('owns a weekday header and six rows of seven selectable grid cells, with one tab stop', () => {
    const html = renderToStaticMarkup(
      <CalendarRangePicker defaultValue={{ start: '2024-02-28', end: '2024-03-01' }} />,
    );
    const grid = html.slice(html.indexOf('role="grid"'), html.indexOf('class="j-cal-footer"'));
    const [attrs, header, ...weeks] = grid.split('role="row"');
    expect(attrs).toContain('aria-label="February 2024"');
    expect(attrs).toContain('aria-multiselectable="true"');
    expect(attrs).not.toContain('<button');
    expect(header?.match(/role="columnheader"/g)).toHaveLength(7);
    expect(header).toContain('aria-label="Sunday"');
    expect(header).toContain('aria-label="Saturday"');
    expect(weeks).toHaveLength(6);
    for (const week of weeks) expect(week.match(/role="gridcell"[^>]*><button/g)).toHaveLength(7);
    expect(grid.match(/tabindex="0"/gi)).toHaveLength(1);
    expect(grid).toMatch(/tabindex="0"[^>]+aria-label="Feb 28, 2024/i);
    expect(grid.match(/aria-selected="true"/g)).toHaveLength(3);
    expect(grid.match(/aria-pressed="true"/g)).toHaveLength(3);
    expect(html).toContain('Feb 28 – Mar 1, 2024');
    expect(html).toContain('3 days');
  });

  it('honors controlled dates, the given viewport and callback ownership during SSR', () => {
    const onChange = vi.fn();
    const html = renderToStaticMarkup(
      <CalendarRangePicker
        id="billing-window"
        className="report"
        value={{ start: '2023-12-31', end: '2024-01-02' }}
        defaultValue={{ start: '2020-01-01', end: null }}
        initialMonth="2024-01"
        onChange={onChange}
      />,
    );
    expect(html).toContain('id="billing-window"');
    expect(html).toContain('report');
    expect(html).toContain('aria-label="January 2024"');
    expect(html).toMatch(/tabindex="0"[^>]+aria-label="Jan 2, 2024/i);
    expect(html).toContain('Dec 31, 2023 – Jan 2, 2024');
    expect(html).toContain('role="status"');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('preserves four-digit early years and distinguishes leap years from century exceptions', () => {
    const html = renderToStaticMarkup(
      <CalendarRangePicker defaultValue={{ start: '0099-12-31', end: '0100-01-01' }} />,
    );
    expect(html).toContain('Dec 31, 0099 – Jan 1, 0100');
    expect(html).toContain('2 days');
    expect(html).not.toContain('1999');
    expect(renderToStaticMarkup(<CalendarRangePicker initialMonth="1900-02" />)).not.toContain('Feb 29, 1900');
    expect(renderToStaticMarkup(<CalendarRangePicker initialMonth="2000-02" />)).toContain('Feb 29, 2000');
  });

  it.each([
    ['0001-01', 'Previous month', 'Jan 1, 0001'],
    ['9999-12', 'Next month', 'Dec 1, 9999'],
  ])('keeps dates beyond %s out of reach without losing the grid structure', (initialMonth, button, first) => {
    const html = renderToStaticMarkup(
      <CalendarRangePicker initialMonth={initialMonth} value={{ start: null, end: null }} />,
    );
    expect(html).toContain('aria-label="' + button + '" aria-disabled="true"');
    expect(html.match(/role="gridcell"/g)).toHaveLength(42);
    expect(html).toContain('role="gridcell" aria-disabled="true"');
    expect(html.slice(html.indexOf('role="grid"')).match(/tabindex="0"/gi)).toHaveLength(1);
    expect(html).toContain(first);
    expect(html).not.toMatch(/, (0000|10000)|NaN|Invalid Date/);
  });

  it('ignores invalid civil dates and never rolls a February selection into March', () => {
    const html = renderToStaticMarkup(
      <CalendarRangePicker initialMonth="2023-02" value={{ start: '2023-02-29', end: null }} />,
    );
    expect(html).toContain('Select start &amp; end date');
    expect(html).not.toContain('aria-selected="true"');
    expect(html).not.toContain('2023-02-29');
  });
});
