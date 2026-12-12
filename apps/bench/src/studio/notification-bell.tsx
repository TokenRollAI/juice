'use client';

import { useState } from 'react';
import { IconButton, NotificationBell, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'notification-bell' }: { id?: string } = {}) {
  const [count, setCount] = useState(8);
  const [muted, setMuted] = useState(false);
  function add() { setCount(n => Math.min(n + 1, 999)); }
  function read() { setCount(n => Math.max(n - 1, 0)); }
  function toggleMute() { setMuted(value => !value); }

  useJuiceAgentNode(id, 'NotificationBell', { count, muted }, {
    add, read, toggleMute, clear: () => setCount(0),
  });

  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 18, padding: '12px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <IconButton size="lg" label="Read one notification" disabled={!count} onClick={read}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 8h12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </IconButton>
        <NotificationBell count={count} muted={muted} size={68} onClick={toggleMute}
          title={muted ? 'Unmute notifications' : 'Mute notifications'}
          label={muted ? 'Unmute notifications' : 'Mute notifications'} />
        <IconButton size="lg" label="New notification" disabled={count === 999} onClick={add}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </IconButton>
      </div>
      <span role="status" style={{ font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' }}>
        {muted ? 'Notifications muted' : count ? count + ' unread' : 'All caught up'}
      </span>
    </div>
  );
}
