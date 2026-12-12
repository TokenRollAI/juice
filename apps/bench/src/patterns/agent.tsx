'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Check, Pencil, RotateCcw, Undo2 } from 'lucide-react';
import {
  AgentRun,
  Button,
  RunCheckpoint,
  RunTimeline,
  useIsomorphicLayoutEffect,
  useJuiceAgentNode,
  type RunStep,
} from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { createRelease, describeRelease, limits, references, type ReleaseSession, type Draft } from './agent-model.ts';

export default function ReleaseRun({ session }: { session?: ReleaseSession } = {}) {
  const [model] = useState(() => session ?? createRelease());
  const state = useSyncExternalStore(model.subscribe, model.read, model.read);
  const { scope, expanded, editor, invalid, restored, showOriginal } = state;
  const view = describeRelease(state);
  const { draft, before, applied, verified, checking, status, completed, sources, source } = view;
  const { actions } = model;
  const retryButton = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const draftTitle = useRef<HTMLElement>(null);
  const titleInput = useRef<HTMLTextAreaElement>(null);
  const summaryInput = useRef<HTMLTextAreaElement>(null);
  const focus = useRef<'edit' | 'restore' | 'saved' | keyof Draft | null>(null);
  const composing = useRef(false);
  const formId = useId();
  const errorId = useId();

  useEffect(() => (session ? undefined : model.dispose), [model, session]);
  useJuiceAgentNode('pattern-agent', 'AgentRun', view.snapshot, actions);

  // Once a retry succeeds, a second Enter must never activate Apply.
  useIsomorphicLayoutEffect(
    () =>
      model.subscribe(() => {
        const button = retryButton.current;
        if (model.read().link === 'verified' && button && button === button.ownerDocument.activeElement) {
          button.closest('.j-agent-step')?.querySelector<HTMLElement>('.j-agent-row')?.focus({ preventScroll: true });
        }
      }),
    [model],
  );

  function interact(action: () => boolean) {
    if (action === actions.save && composing.current) return;
    const accepted = action();
    const next = model.read();
    if (!accepted && !next.invalid) return;
    focus.current =
      next.invalid ?? (next.editor ? 'title' : next.previous ? 'restore' : action === actions.save ? 'saved' : 'edit');
  }
  useIsomorphicLayoutEffect(() => {
    const target = focus.current;
    if (!target) return;
    focus.current = null;
    const title = draftTitle.current;
    if (target === 'saved' && title && title.getBoundingClientRect().top < 90) {
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else {
      const controls = {
        edit: editButton,
        saved: editButton,
        restore: restoreButton,
        title: titleInput,
        summary: summaryInput,
      };
      controls[target].current?.focus();
    }
  }, [state]);

  const steps: RunStep[] = view.steps.map((step) => {
    if (step.id === 'changes')
      return {
        ...step,
        detail: (
          <ul className="j-release-list">
            {references.map((item) => (
              <li key={item.id}>
                <span>#{item.id}</span>
                {item.label}
              </li>
            ))}
          </ul>
        ),
      };
    if (step.id === 'date') return { ...step, detail: 'Confirmed against the v2.4 milestone.' };
    if (step.id === 'sources')
      return {
        ...step,
        detail: (
          <div className="j-release-history">
            <span>#184 and #191 verified on the first check.</span>
            {scope === 'all' && (
              <span>#203 timed out.{verified ? ' Verified on retry.' : checking ? ' Retrying…' : ''}</span>
            )}
          </div>
        ),
        content: !verified ? (
          <Button
            ref={retryButton}
            className="j-agent-retry"
            size="sm"
            loading={checking}
            leftIcon={<RotateCcw size={14} />}
            onClick={actions.retry}
          >
            {checking ? 'Checking' : 'Retry link'}
          </Button>
        ) : null,
      };
    return step;
  });

  return (
    <section className="j-pattern-surface j-agent-pattern">
      <AgentRun
        title="Release notes"
        titleMeta="v2.4"
        status={status}
        statusLabel={view.statusLabel}
        progress={{ completed, total: steps.length }}
      >
        <div className="j-release-workspace">
          <RunTimeline steps={steps} expanded={expanded} onExpandedChange={actions.inspect} />
          <RunCheckpoint
            title={view.heading}
            options={view.choices}
            value={scope}
            onValueChange={actions.select}
            open={showOriginal}
            onOpenChange={actions.compare}
            labels={{ showDetails: 'See changes', hideDetails: 'Hide changes', choice: 'Choose a draft' }}
            details={
              <div className="j-agent-before">
                <span>{restored ? 'Restored draft' : 'Original draft'}</span>
                <strong>{before.title}</strong>
                <p>{before.summary}</p>
              </div>
            }
            actions={
              applied ? (
                <Button
                  ref={restoreButton}
                  variant="secondary"
                  leftIcon={<Undo2 size={15} />}
                  onClick={() => interact(actions.restore)}
                >
                  Restore original
                </Button>
              ) : editor ? (
                <>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      composing.current = false;
                      interact(actions.cancel);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" form={formId}>
                    Save edits
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    ref={editButton}
                    variant="secondary"
                    leftIcon={<Pencil size={14} />}
                    onClick={() => interact(actions.edit)}
                  >
                    Edit
                  </Button>
                  <Button
                    disabled={!verified}
                    title={verified ? undefined : 'Verify the CSV link first'}
                    onClick={() => interact(actions.apply)}
                    leftIcon={<Check size={16} />}
                  >
                    Apply locally
                  </Button>
                </>
              )
            }
          >
            {editor ? (
              <form
                id={formId}
                className="j-agent-editor"
                noValidate
                onCompositionStart={() => {
                  composing.current = true;
                }}
                onCompositionEnd={() => {
                  composing.current = false;
                }}
                onSubmit={(event) => {
                  event.preventDefault();
                  interact(actions.save);
                }}
                onKeyDown={(event) => {
                  if (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    event.preventDefault();
                    interact(actions.cancel);
                  }
                  if (
                    event.key === 'Enter' &&
                    (event.target === titleInput.current || event.metaKey || event.ctrlKey)
                  ) {
                    event.preventDefault();
                    if (!event.repeat && !event.shiftKey && !event.altKey) interact(actions.save);
                  }
                }}
              >
                <label>
                  <span className="j-release-label">
                    Title
                    <span aria-hidden="true">
                      {editor.title.length} / {limits.title}
                    </span>
                  </span>
                  <span className="j-agent-title-field">
                    <span aria-hidden="true">{editor.title + '\u200b'}</span>
                    <textarea
                      ref={titleInput}
                      value={editor.title}
                      rows={1}
                      maxLength={limits.title}
                      required
                      enterKeyHint="done"
                      aria-multiline="false"
                      aria-keyshortcuts="Enter"
                      aria-invalid={invalid === 'title'}
                      aria-describedby={invalid === 'title' ? errorId : undefined}
                      onChange={(e) => model.input('title', e.target.value.replace(/[\r\n\u2028\u2029]/g, ' '))}
                    />
                  </span>
                </label>
                {invalid === 'title' && (
                  <p id={errorId} role="alert">
                    Enter a title to save this version.
                  </p>
                )}
                <label>
                  <span className="j-release-label">
                    Summary
                    <span aria-hidden="true">
                      {editor.summary.length} / {limits.summary}
                    </span>
                  </span>
                  <textarea
                    ref={summaryInput}
                    value={editor.summary}
                    rows={3}
                    maxLength={limits.summary}
                    required
                    aria-invalid={invalid === 'summary'}
                    aria-describedby={invalid === 'summary' ? errorId : undefined}
                    onChange={(e) => model.input('summary', e.target.value)}
                  />
                </label>
                {invalid === 'summary' && (
                  <p id={errorId} role="alert">
                    Enter a summary to save this version.
                  </p>
                )}
              </form>
            ) : (
              <div className="j-agent-draft" key={scope}>
                <strong ref={draftTitle} tabIndex={-1}>
                  {draft.title}
                </strong>
                <p>{draft.summary}</p>
                <div className="j-release-sources" role="group" aria-label="Draft sources">
                  <span>Sources</span>
                  {sources.map((item) => (
                    <Button
                      key={item.id}
                      size="xs"
                      variant="secondary"
                      pressed={item.id === source?.id}
                      aria-label={'#' + item.id + ' ' + item.label}
                      title={item.label}
                      onClick={() => actions.source(item.id === source?.id ? null : item.id)}
                    >
                      #{item.id}
                    </Button>
                  ))}
                </div>
                {source && (
                  <div key={source.id} className="j-release-reference" role="status">
                    <strong>{source.label}</strong>
                    {source.detail}
                  </div>
                )}
              </div>
            )}
          </RunCheckpoint>
        </div>
      </AgentRun>
    </section>
  );
}
