'use client';

import { useState } from 'react';
import { RunCheckpoint, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

const options = [
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
] as const;

export default function Example({ id = 'run-checkpoint' }: { id?: string } = {}) {
  const [value, setValue] = useState<'week' | 'month'>('week');
  const [open, setOpen] = useState(false);
  function select(key: unknown) {
    if (key !== 'week' && key !== 'month') return false;
    setValue(key);
  }
  function toggle() { setOpen(current => !current); }
  useJuiceAgentNode(id, 'RunCheckpoint', { value, open }, { select, toggle });

  return (
    <RunCheckpoint id={id} title="Digest period" options={options} value={value} onValueChange={select}
      open={open} onOpenChange={setOpen} labels={{ showDetails: 'See breakdown', hideDetails: 'Hide breakdown' }}
      details={value === 'week' ? '4 bug fixes and 2 new features.' : '12 bug fixes and 7 new features.'}>
      {value === 'week' ? 'Include 6 updates in the digest.' : 'Include 19 updates in the digest.'}
    </RunCheckpoint>
  );
}
