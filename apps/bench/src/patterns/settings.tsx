'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ErrorSummary, SaveBar, Switch, TextField, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { createSettings, describeSettings, type SettingsSession } from './settings-model.ts';

export default function WorkspaceSettings({ session }: { session?: SettingsSession } = {}) {
  const [model] = useState(() => session ?? createSettings());
  const editor = useSyncExternalStore(model.subscribe, model.read, model.read);
  const { draft, errors, status, attempt } = editor;
  const { edit, actions } = model;
  const id = useId();
  const view = describeSettings(editor, id);
  const nameField = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [manualAttempt, setManualAttempt] = useState<number>();

  useEffect(() => (session ? undefined : model.dispose), [model, session]);
  useJuiceAgentNode('pattern-settings', 'WorkspaceSettings', view.snapshot, actions);

  function restore(action: () => boolean) {
    if (action()) nameField.current?.focus();
  }

  return (
    <section className="j-pattern-surface j-settings-workspace">
      <form
        className="j-settings-form"
        aria-label="Workspace settings"
        noValidate
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault();
          if (bar.current?.contains(document.activeElement)) bar.current.focus({ preventScroll: true });
          // Only a submission in this form should move focus to the summary.
          if (actions.save()) setManualAttempt(model.read().attempt);
        }}
      >
        <h2>General</h2>
        <TextField
          id={`${id}-name`}
          ref={nameField}
          name="name"
          label="Workspace name"
          required
          value={draft.name}
          readOnly={view.saving}
          error={errors.name}
          onChange={(name) => edit({ name })}
        />
        <TextField
          id={`${id}-address`}
          name="address"
          label="Workspace address"
          required
          hint={view.hint}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={draft.address}
          readOnly={view.saving}
          error={errors.address}
          onChange={(address) => edit({ address })}
        />
        <label className="j-settings-digest">
          Weekly digest
          <Switch
            checked={draft.digest}
            disabled={view.saving}
            spring="bouncy"
            onChange={(digest) => edit({ digest })}
          />
        </label>
        <ErrorSummary
          heading={view.heading}
          errors={view.summary}
          focusKey={attempt}
          autoFocus={attempt === manualAttempt}
        />
        <SaveBar
          ref={bar}
          tabIndex={-1}
          status={status}
          onDiscard={() => restore(actions.discard)}
          onUndo={() => restore(actions.undo)}
          labels={view.labels}
        />
      </form>
    </section>
  );
}
