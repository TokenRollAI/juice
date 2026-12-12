'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { NotificationCenter } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { createInbox, describeInbox, type InboxSession } from './inbox-model.ts';

export default function Example({ session }: { session?: InboxSession } = {}) {
  const [model] = useState(() => session ?? createInbox());
  const state = useSyncExternalStore(model.subscribe, model.read, model.read);
  const { actions } = model;
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => (session ? undefined : model.dispose), [model, session]);

  function receive() {
    panel.current?.querySelector('.j-inbox-list')?.scrollTo(0, 0);
    actions.receive();
  }

  return (
    <div
      ref={panel}
      className={'j-pattern-surface j-inbox-example' + (state.filter === 'mentions' ? ' j-inbox-mentions' : '')}
    >
      <NotificationCenter
        id="pattern-inbox"
        title="Activity"
        embedded
        labels={describeInbox(state)}
        notifications={state.items}
        onNotificationsChange={actions.setItems}
        undoEntry={state.undoEntry}
        onUndoEntryChange={actions.setUndo}
        filter={state.filter}
        onFilterChange={actions.setFilter}
        muted={state.muted}
        onMutedChange={actions.setMuted}
        onReceive={receive}
      />
    </div>
  );
}
