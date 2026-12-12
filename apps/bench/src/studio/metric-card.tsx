'use client';

import { useState } from 'react';
import { MetricCard } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

const reads = [1265, 1734, 1591, 1820, 2530, 1818, 2048];
const total = reads.reduce((sum, n) => sum + n, 0);
const previous = 11040;

export default function Example({ id = 'metric-card' }: { id?: string } = {}) {
  const [selected, setSelected] = useState(false);
  return (
    <div style={{ width: '100%', maxWidth: 340, marginInline: 'auto' }}>
      <MetricCard id={id} label="Article reads" value={total} previous={previous} comparisonLabel="last week"
        trend={reads} selected={selected} onSelectedChange={setSelected} />
      <p role="status" style={{ margin: '12px 0 0', color: 'var(--juice-mute)', font: 'var(--juice-type-caption)',
        fontVariantNumeric: 'tabular-nums', textAlign: 'center' }}>
        {selected ? (total - previous).toLocaleString('en-US') + ' more reads than last week' : 'This week · 7 days'}
      </p>
    </div>
  );
}
