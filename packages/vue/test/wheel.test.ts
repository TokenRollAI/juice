import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { JWheelPicker, JDurationPicker, type WheelPickerProps, type DurationPickerProps } from '../src/wheel.ts';

const wheel = (props: WheelPickerProps) => renderToString(createSSRApp(() => h(JWheelPicker, props)));
const duration = (props: DurationPickerProps) => renderToString(createSSRApp(() => h(JDurationPicker, props)));

describe('JWheelPicker and JDurationPicker', () => {
  it('renders a bounded window and a labeled input with the formatted value', async () => {
    const html = await wheel({ label: '温度', unit: '°C', min: -100000, max: 100000,
      step: .25, modelValue: -1.12, formatValue: n => n.toFixed(2), name: 'temperature' });
    expect(html.match(/class="j-wheel-row"/g)).toHaveLength(5);
    expect(html).toContain('aria-label="温度"');
    expect(html).toContain('aria-valuetext="-1.00 °C"');
    expect(html).toContain('aria-valuenow="-1"');
    expect(html).toContain('name="temperature"');
  });

  it('normalizes to the last reachable step and tolerates invalid numbers', async () => {
    const bounded = await wheel({ min: 1, max: 12, step: 3, defaultValue: 25 });
    expect(bounded).toContain('aria-valuemax="10"');
    expect(bounded).toContain('aria-valuenow="10"');
    const bad = await wheel({ modelValue: NaN, min: -Infinity, max: Infinity, step: 0 });
    expect(bad).not.toMatch(/NaN|Infinity/);
    expect(bad).toContain('aria-valuenow="0"');
  });

  it('uses one total in the form and two independent number fields', async () => {
    const html = await duration({ min: 5, max: 1435, minuteStep: 5, modelValue: 90, name: 'reminder', label: 'Remind me in' });
    expect(html.match(/role="spinbutton"/g)).toHaveLength(2);
    expect(html.match(/name="reminder"/g)).toHaveLength(1);
    expect(html).toContain('value="90"');
    expect(html).toContain('aria-valuetext="1 hour"');
    expect(html).toContain('aria-valuetext="30 minutes"');
    expect(html).toContain('aria-valuemax="55"');
    expect(html).not.toContain('60 minutes');
  });

  it('respects disabled, localized and partially bounded columns', async () => {
    const html = await duration({ min: 65, max: 95, minuteStep: 5, defaultValue: 120,
      hoursLabel: '小时', minutesLabel: '分钟', disabled: true });
    expect(html).toContain('aria-label="小时"');
    expect(html).toContain('aria-label="分钟"');
    expect(html).toContain('aria-valuemin="5"');
    expect(html).toContain('aria-valuemax="35"');
    expect(html).toContain('aria-valuetext="35 分钟"');
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(2);
  });

  it('keeps a single available duration legal even when it falls between two steps', async () => {
    const html = await duration({ min: 59, max: 59, minuteStep: 5, modelValue: 0 });
    expect(html).toContain('aria-valuemin="59"');
    expect(html).toContain('aria-valuemax="59"');
    expect(html).toContain('aria-valuenow="59"');
  });
});
