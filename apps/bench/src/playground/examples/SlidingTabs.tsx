'use client';
import { SegmentedControl, type JuiceSpring } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import './SlidingTabs.css';

export function SlidingTabs({ spring }: { spring: JuiceSpring }) {
  return (
    <SegmentedControl
      id="demo-period"
      className="s-tabs"
      role="group"
      aria-label="Time period"
      spring={spring}
      defaultValue="day"
      options={[
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ]}
    />
  );
}
