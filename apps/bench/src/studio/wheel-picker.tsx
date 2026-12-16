'use client';

import { useState } from 'react';
import { WheelPicker, RollingNumber } from '@tokenroll/juice';

export default function Example({ id = 'wheel-picker' }: { id?: string } = {}) {
  const [value, setValue] = useState(24);
  return (
    <div className="j-slab j-task-card j-wheel-example">
      <div className="j-kit-heading">
        <strong>Reading goal</strong>
        <span role="status"><RollingNumber value={value * 7} motion="step" /> per week</span>
      </div>
      <WheelPicker id={id} label="Reading goal" value={value} onChange={setValue}
        min={1} max={60} unit="pages a day" />
    </div>
  );
}
