'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { ChangeReview, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { createReview, type ReviewSession } from './review-model.ts';

export default function ReviewExample({ session }: { session?: ReviewSession } = {}) {
  const model = useMemo(() => session ?? createReview(), [session]);
  useEffect(() => (session ? undefined : model.dispose), [model, session]);
  const review = useSyncExternalStore(model.subscribe, model.read, model.read);
  const { actions } = model;
  useJuiceAgentNode('pattern-review', 'ChangeReview', review.snapshot, actions);

  return (
    <section className="j-pattern-surface j-review-example">
      <h2>Article details</h2>
      <p>{review.message}</p>
      <ChangeReview
        label="Field"
        changes={review.changes}
        selected={review.selected}
        labels={review.labels}
        onSelectionChange={actions.choose}
        onApply={actions.apply}
        onUndo={actions.undo}
        status={review.status}
      />
    </section>
  );
}
