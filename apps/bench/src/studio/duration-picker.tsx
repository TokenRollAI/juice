'use client';

import { useState } from 'react';
import { DurationPicker, RollingNumber } from '@tokenroll/juice';

export default function Example({ id = 'duration-picker' }: { id?: string } = {}) {
  const [value, setValue] = useState(90);
  return (
    <div className="j-slab j-task-card j-wheel-example">
      <div className="j-kit-heading">
        <strong>Remind me in</strong>
        <span role="status"><RollingNumber value={value} motion="step" /> min</span>
      </div>
      <DurationPicker id={id} label="Remind me in" value={value} onChange={setValue}
        min={5} max={1435} minuteStep={5} />
    </div>
  );
}
