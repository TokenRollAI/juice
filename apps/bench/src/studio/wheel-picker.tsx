'use client';

import { useState } from 'react';
import { WheelPicker } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'wheel-picker' }: { id?: string } = {}) {
  const [value, setValue] = useState(24);
  return (
    <div style={{ width: '100%', maxWidth: 342, marginInline: 'auto', color: 'var(--fill-on)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', font: 'var(--juice-type-label)' }}>
        <strong>Reading goal</strong>
        <span style={{ color: 'var(--juice-mute)', fontVariantNumeric: 'tabular-nums' }}>{value * 7} per week</span>
      </div>
      <WheelPicker id={id} label="Reading goal" value={value} onChange={setValue}
        min={1} max={60} unit="pages a day" />
    </div>
  );
}
