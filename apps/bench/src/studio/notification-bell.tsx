'use client';

import { useEffect, useState } from 'react';
import { IconButton, NotificationBell, useJuiceAgentNode } from '@tokenroll/juice';

type Settings = { count: number; muted: boolean };

export default function Example({ id = 'notification-bell', initial, onChange }: {
  id?: string;
  initial?: Settings;
  onChange?: (next: Settings) => void;
} = {}) {
  const [count, setCount] = useState(initial?.count ?? 8);
  const [muted, setMuted] = useState(initial?.muted ?? false);
  useEffect(() => { onChange?.({ count, muted }); }, [count, muted, onChange]);
  function add() { setCount(n => Math.min(n + 1, 999)); }
  function read() { setCount(n => Math.max(n - 1, 0)); }
  function toggleMute() { setMuted(value => !value); }

  useJuiceAgentNode(id, 'NotificationBell', { count, muted }, {
    add, read, toggleMute, clear: () => setCount(0),
  });

  return (
    <div className="j-slab j-notify-example j-bell-example">
      <div className="j-notify-tools">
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
