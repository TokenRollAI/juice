type Workspace = { name: string; address: string; digest: boolean };
type Errors = { name?: string; address?: string };
type SettingsState = {
  saved: Workspace;
  draft: Workspace;
  previous?: Workspace;
  status: 'idle' | 'dirty' | 'saving' | 'error' | 'saved';
  errors: Errors;
  attempt: number;
  notice?: string;
};

function validate({ name, address }: Workspace) {
  const errors: Errors = {};
  if (!name.trim()) errors.name = 'Enter a workspace name.';
  if (!address.trim()) errors.address = 'Enter a workspace address.';
  else if (/\s/.test(address)) errors.address = 'Replace spaces in the address with hyphens.';
  else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(address)) {
    errors.address = 'Use lowercase letters or numbers with single hyphens between words.';
  }
  return errors;
}

export function describeSettings({ status, errors, notice }: SettingsState, id: string) {
  const summary = [];
  if (errors.name) summary.push({ fieldId: `${id}-name`, message: errors.name });
  if (errors.address) summary.push({ fieldId: `${id}-address`, message: errors.address });
  return {
    summary,
    heading: summary.length === 1 ? 'Check this field to save' : 'Check both fields to save',
    hint: errors.address ? undefined : 'Use lowercase letters, numbers and hyphens. “admin” is reserved.',
    saving: status === 'saving',
    labels: {
      idle: notice ?? 'Changes stay in this demo',
      saved: notice ?? 'Saved locally',
      undo: notice ? 'Undo save' : 'Undo',
    },
    // Keep draft values, saved values and error text out of the public snapshot.
    snapshot: { status, nameInvalid: !!errors.name, addressInvalid: !!errors.address, canUndo: status === 'saved' },
  };
}

export function createSettings() {
  function initial(): SettingsState {
    const workspace = { name: 'Juice Studio', address: 'juice-studio', digest: true };
    return { saved: workspace, draft: workspace, status: 'idle', errors: {}, attempt: 0 };
  }
  let state = initial();
  let submissions = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function update(next: SettingsState) {
    state = next;
    listeners.forEach((notify) => notify());
    return true;
  }

  function edit(patch: Partial<Workspace>) {
    if (state.status === 'saving') return false;
    const { saved, previous } = state;
    const draft = { ...state.draft, ...patch };
    const dirty = draft.name !== saved.name || draft.address !== saved.address || draft.digest !== saved.digest;
    const errors = { ...state.errors };
    // Only recheck a flagged field when it changes. Keep the other correction in place.
    if (errors.name && draft.name !== state.draft.name) errors.name = validate(draft).name;
    if (errors.address && draft.address !== state.draft.address) errors.address = validate(draft).address;
    const reserved = state.status === 'error' && draft.address === state.draft.address;
    const status = dirty ? (reserved ? 'error' : 'dirty') : previous ? 'saved' : 'idle';
    return update({ ...state, draft, errors, status, notice: undefined });
  }

  function save() {
    if (state.status !== 'dirty' && state.status !== 'error') return false;
    const { draft, saved } = state;
    const errors = validate(draft);
    if (state.status === 'error') errors.address = state.errors.address;
    const attempt = ++submissions;
    if (errors.name || errors.address) return update({ ...state, errors, attempt });

    // The session owns this local simulation, so switching renderers never restarts a save.
    timer = setTimeout(() => {
      timer = undefined;
      if (draft.address === 'admin') {
        const address = '“admin” is reserved. Choose another address.';
        update({ ...state, status: 'error', attempt, errors: { address } });
      } else {
        update({ draft, saved: draft, previous: saved, status: 'saved', attempt, errors: {} });
      }
    }, 700);
    return update({ ...state, status: 'saving', attempt, errors: {} });
  }

  function discard() {
    if (state.status !== 'dirty' && state.status !== 'error') return false;
    return update({
      ...state,
      draft: state.saved,
      errors: {},
      status: state.previous ? 'saved' : 'idle',
      notice: 'Changes discarded',
    });
  }

  function undo() {
    const { previous, status, attempt } = state;
    if (status !== 'saved' || !previous) return false;
    return update({ draft: previous, saved: previous, status: 'idle', errors: {}, attempt, notice: 'Save undone' });
  }

  function dispose() {
    clearTimeout(timer);
    timer = undefined;
  }

  return {
    read: () => state,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    edit,
    actions: {
      setAddress: (value: unknown) => typeof value === 'string' && edit({ address: value }),
      save,
      discard,
      undo,
    },
    reset() {
      dispose();
      update(initial());
    },
    dispose,
  };
}
export type SettingsSession = ReturnType<typeof createSettings>;
