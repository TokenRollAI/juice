'use client';

import { useState } from 'react';
import { Button, NotificationBadge, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'notification-badge' }: { id?: string } = {}) {
  const [count, setCount] = useState(98);
  const add = () => setCount(n => Math.min(n + 1, 999));
  const clear = () => setCount(0);
  useJuiceAgentNode(id, 'NotificationBadge', { count }, { add, clear });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
      <Button variant="secondary" onClick={clear}
        disabled={!count} style={{ minWidth: 102 }}>
        Inbox <NotificationBadge count={count} /><span className="j-sr-only">Mark all as read</span>
      </Button>
      <Button variant="outline" onClick={add} disabled={count === 999}>Add message</Button>
    </div>
  );
}
