'use client';

import { useState } from 'react';
import { DurationPicker } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'duration-picker' }: { id?: string } = {}) {
  const [value, setValue] = useState(90);
  return (
    <div style={{ width: '100%', maxWidth: 342, marginInline: 'auto', color: 'var(--fill-on)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', font: 'var(--juice-type-label)' }}>
        <strong>Remind me in</strong>
        <span style={{ color: 'var(--juice-mute)', fontVariantNumeric: 'tabular-nums' }}>{value} min</span>
      </div>
      <DurationPicker id={id} label="Remind me in" value={value} onChange={setValue}
        min={5} max={1435} minuteStep={5} />
    </div>
  );
}
