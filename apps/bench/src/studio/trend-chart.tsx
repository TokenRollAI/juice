'use client';

import { TrendChart } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

const saves = [
  { label: 'Monday', tick: 'Mon', value: 19, previous: 27 },
  { label: 'Tuesday', tick: 'Tue', value: 36, previous: 30 },
  { label: 'Wednesday', tick: 'Wed', value: 22, previous: 18 },
  { label: 'Thursday', tick: 'Thu', value: 43, previous: 32 },
  { label: 'Friday', tick: 'Fri', value: 65, previous: 38 },
  { label: 'Saturday', tick: 'Sat', value: 25, previous: 33 },
  { label: 'Sunday', tick: 'Sun', value: 33, previous: 27 },
];

export default function Example({ id = 'trend-chart' }: { id?: string } = {}) {
  return (
    <div style={{ width: '100%', maxWidth: 580, marginInline: 'auto' }}>
      <TrendChart id={id} label="Saves" data={saves} compare comparisonLabel="Last week" />
    </div>
  );
}
