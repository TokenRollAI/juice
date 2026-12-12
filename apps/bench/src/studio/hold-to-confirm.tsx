'use client';

import { useRef, useState } from 'react';
import { HoldToConfirm, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'hold-to-confirm' }: { id?: string } = {}) {
  const [confirmed, setConfirmed] = useState(false);
  const current = useRef(false);
  function update(next: boolean) {
    if (current.current === next) return false;
    current.current = next;
    setConfirmed(next);
  }
  // This preview only changes a local flag.
  useJuiceAgentNode(id, 'HoldToConfirm', { confirmed }, {
    confirm: () => update(true),
    undo: () => update(false),
  });
  return <HoldToConfirm confirmed={confirmed} onConfirmedChange={update} />;
}
