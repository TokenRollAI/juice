export const reactions = [
  { kind: 'heart', baseCount: 24 },
  { kind: 'clap', baseCount: 5 },
  { kind: 'spark' },
  { kind: 'fire' },
  { kind: 'smile' },
] as const;
const version = '2.4';
export const note = {
  title: 'Release notes',
  version: 'Version ' + version,
  headline: 'Review edits side by side',
  paragraphs: [
    'Compare each suggestion with your original text.',
    'Accept individual edits or skip them. When you return, your draft opens where you left off.',
  ],
  filename: 'release-notes-' + version + '.md',
};
const blocks = ['# ' + note.title, note.version, '## ' + note.headline, ...note.paragraphs].map(
  (text, i, all) => text + (i === all.length - 1 ? '\n' : '\n\n'),
);
// The note is local. Show its exact UTF-8 size before the download is prepared.
export const bytes = new TextEncoder().encode(blocks.join('')).byteLength;

type Reaction = (typeof reactions)[number]['kind'];
type Release = {
  selected: Reaction[];
  pickerOpen: boolean;
  archived: boolean;
  status: 'idle' | 'pending' | 'success' | 'error';
  progress: number;
  file: Blob | null;
  downloaded: boolean;
};

export function describeDelight(state: Release) {
  return {
    labels: {
      idle: 'Prepare Markdown',
      pending: 'Preparing',
      success: state.downloaded ? 'Download again' : 'Download .md',
      error: state.file ? 'Save failed' : 'Export failed',
    },
    snapshot: {
      selected: [...state.selected],
      hearts: reactions[0].baseCount + Number(state.selected.includes('heart')),
      pickerOpen: state.pickerOpen,
      archived: state.archived,
      status: state.status,
      progress: Math.floor(state.progress),
      fileReady: !!state.file,
    },
  };
}

export function createDelight() {
  const initial = (): Release => ({
    selected: ['clap'],
    pickerOpen: false,
    archived: false,
    status: 'idle',
    progress: 0,
    file: null,
    downloaded: false,
  });
  let state = initial();
  const listeners = new Set<() => void>();
  let job: ReturnType<typeof setInterval> | undefined;

  function update(patch: Partial<Release>) {
    state = { ...state, ...patch };
    listeners.forEach((notify) => notify());
    return true;
  }
  function react(payload: unknown) {
    if (
      state.archived ||
      !Array.isArray(payload) ||
      new Set(payload).size !== payload.length ||
      !Array.from(payload).every((key) => reactions.some((item) => item.kind === key))
    )
      return false;
    return update({ selected: [...payload], pickerOpen: false });
  }
  function setOpen(open: unknown) {
    if (typeof open !== 'boolean' || (open && state.archived)) return false;
    return update({ pickerOpen: open });
  }
  function setArchived(archived: boolean) {
    return state.archived !== archived && update({ archived, pickerOpen: false });
  }
  function stop() {
    clearInterval(job);
    job = undefined;
  }
  function prepare() {
    if (job !== undefined) return false;
    if (state.file) return update({ status: 'success' });
    // Write the first block immediately. Batch the rest so the export can be cancelled.
    const parts: Blob[] = [];
    function append() {
      if (job !== timer) return;
      try {
        parts.push(new Blob([blocks[parts.length]!]));
        if (parts.length < blocks.length) {
          update({
            status: 'pending',
            progress: (100 * parts.length) / blocks.length,
            pickerOpen: parts.length === 1 ? false : state.pickerOpen,
          });
          return;
        }
        const file = new Blob(parts, { type: 'text/markdown;charset=utf-8' });
        stop();
        update({ status: 'success', progress: 100, file });
      } catch {
        stop();
        update({ status: 'error', progress: 0 });
      }
    }
    const timer = setInterval(append, 240);
    job = timer;
    append();
    return true;
  }
  function cancel() {
    if (job === undefined) return false;
    stop();
    return update({ status: 'idle', progress: 0 });
  }
  // Download requires a separate user gesture and is never an agent action.
  function download() {
    if (!state.file) return;
    try {
      const href = URL.createObjectURL(state.file);
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      const link = document.createElement('a');
      link.download = note.filename;
      link.href = href;
      link.click();
      update({ status: 'success', downloaded: true });
    } catch {
      // Keep the prepared file available for an explicit retry.
      update({ status: 'error' });
    }
  }

  return {
    read: () => state,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    actions: { react, setOpen, prepare, cancel, archive: () => setArchived(true), undo: () => setArchived(false) },
    setArchived,
    download,
    reset() {
      stop();
      update(initial());
    },
    dispose: stop,
  };
}
export type DelightSession = ReturnType<typeof createDelight>;
