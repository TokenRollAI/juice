'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { NotificationCenter, type InboxNotification } from '@tokenroll/juice';

const initialInbox: InboxNotification[] = [
  { id: 'n1', kind: 'mention', title: 'You were mentioned', detail: 'Can you check the focus order in the reader?', time: '2m', unread: true },
  { id: 'n2', kind: 'release', title: 'Reader 2.4 is live', detail: 'The new version is available on the web.', time: '1h', unread: true },
  { id: 'n3', kind: 'reply', title: 'New reply on your review', detail: 'The keyboard shortcuts are ready to test.', time: '3h', unread: false },
];

export default function Example({ id = 'notification-center' }: { id?: string } = {}) {
  const [inbox, setInbox] = useState(initialInbox);

  return (
    <NotificationCenter
      id={id}
      title="Inbox"
      notifications={inbox}
      onNotificationsChange={setInbox}
    />
  );
}
