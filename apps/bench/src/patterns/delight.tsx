'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { HoldToConfirm, ProgressButton, ReactionBar, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { bytes, createDelight, describeDelight, note, reactions, type DelightSession } from './delight-model.ts';

export default function ReleaseActions({ session }: { session?: DelightSession } = {}) {
  const [model] = useState(() => session ?? createDelight());
  const state = useSyncExternalStore(model.subscribe, model.read, model.read);
  const { actions } = model;
  const { labels, snapshot } = describeDelight(state);
  useEffect(() => (session ? undefined : model.dispose), [model, session]);
  useJuiceAgentNode('pattern-delight', 'ReleaseActions', snapshot, actions);

  return (
    <section className="j-pattern-surface j-delight-release" aria-label={note.title}>
      <header>
        <h2>{note.title}</h2>
        <div className="j-delight-meta">
          <span>{note.version}</span>
          <span aria-hidden="true">·</span>
          <span role="status">{state.archived ? 'Read-only' : 'Draft'}</span>
        </div>
      </header>
      <h3>{note.headline}</h3>
      <p>{note.paragraphs.join(' ')}</p>
      <ReactionBar
        items={reactions}
        value={state.selected}
        onChange={actions.react}
        disabled={state.archived}
        open={state.pickerOpen}
        onOpenChange={actions.setOpen}
      />
      <div
        className="j-delight-tools"
        onKeyDown={(e) => {
          if (e.repeat && e.key === 'Enter') e.preventDefault();
        }}
      >
        <HoldToConfirm variant="secondary" confirmed={state.archived} onConfirmedChange={model.setArchived} />
        <span className="j-delight-file">
          {note.filename}
          <span> · {bytes} B</span>
        </span>
        <ProgressButton
          status={state.status}
          progress={state.progress}
          labels={labels}
          onStart={actions.prepare}
          onCancel={actions.cancel}
          onSuccessAction={model.download}
          onRetry={state.file ? model.download : actions.prepare}
        />
      </div>
    </section>
  );
}
