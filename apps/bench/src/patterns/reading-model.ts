const sections = [
  { key: 'spring', label: 'Choose a spring' },
  { key: 'bounds', label: 'Keep it in bounds' },
  { key: 'settings', label: 'Respect user settings' },
] as const;
export const ranges = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const;

export function readingSections(prefix: string, route?: string) {
  return sections.map((section) => {
    const url = route ? new URL(route) : undefined;
    url?.searchParams.set('reading', section.key);
    return { ...section, id: `${prefix}-${section.key}`, href: url?.href };
  });
}

type ReadingState = {
  section: (typeof sections)[number]['key'];
  textSize: 'regular' | 'large';
  starred: boolean;
  range: (typeof ranges)[number]['value'];
};

// Both versions use the same blocks. Their code samples can have different heights.
type Bookmark = 'end' | { index: number; offset: number };
function locate(reader: HTMLElement): Bookmark | undefined {
  const prose = reader.firstElementChild;
  if (!prose || !reader.clientHeight || !reader.clientWidth) return;
  const blocks = Array.from(prose.children);
  const top = reader.getBoundingClientRect().top;
  const atEnd = reader.scrollHeight - reader.scrollTop - reader.clientHeight <= 1;
  // Keep the last heading when a short final section already fits on screen.
  const index = atEnd
    ? blocks.findLastIndex((node) => node.tagName === 'H3')
    : blocks.findIndex((node) => node.getBoundingClientRect().bottom > top);
  const block = blocks[index];
  if (!block) return;
  const rect = block.getBoundingClientRect();
  if (atEnd && rect.top < top - 1) return 'end';
  const inset = atEnd ? parseFloat(getComputedStyle(block).scrollMarginTop) || 0 : rect.top - top;
  return { index, offset: inset / Math.max(1, rect.height) };
}

export function createReading() {
  const initial = (): ReadingState => ({ section: 'spring', textSize: 'regular', starred: false, range: 'day' });
  let state = initial();
  let bookmark: Bookmark | undefined;
  let destination: ReadingState['section'] | undefined;
  const listeners = new Set<() => void>();
  function update(patch: Partial<ReadingState>) {
    state = { ...state, ...patch };
    listeners.forEach((notify) => notify());
    return true;
  }

  function remember(reader: HTMLElement) {
    bookmark = locate(reader) ?? bookmark;
  }
  function restore(reader: HTMLElement | null) {
    if (destination || !reader || !bookmark || !reader.clientHeight || !reader.clientWidth) return false;
    if (bookmark === 'end') {
      reader.scrollTop = reader.scrollHeight;
    } else {
      const block = reader.firstElementChild?.children[bookmark.index];
      if (!block) return false;
      const rect = block.getBoundingClientRect();
      reader.scrollTop += rect.top - reader.getBoundingClientRect().top - bookmark.offset * rect.height;
    }
    return true;
  }

  // The mounted reader supplies its own nodes. The session keeps only data.
  function controls(getReader: () => HTMLElement | null, jump: (key: string) => boolean | undefined) {
    const actions = {
      goToSection(key: unknown) {
        const section = sections.find((item) => item.key === key);
        if (!section || !jump(section.key)) return false;
        // A framework switch can interrupt a guided scroll before the destination is visible.
        destination = state.section === section.key ? undefined : section.key;
        return true;
      },
      setTextSize(size: unknown) {
        if (size !== 'regular' && size !== 'large') return false;
        if (size === state.textSize) return true;
        const reader = getReader();
        if (!reader) return false;
        remember(reader);
        return update({ textSize: size });
      },
      setStarred: (value: unknown) => typeof value === 'boolean' && update({ starred: value }),
      setRange(value: unknown) {
        const range = ranges.find((item) => item.value === value);
        return !!range && update({ range: range.value });
      },
    };
    return {
      actions,
      active(id: string) {
        const section = sections.find((item) => id.endsWith('-' + item.key));
        if (!section || !getReader()?.clientHeight) return;
        if (section.key === destination) destination = undefined;
        if (state.section !== section.key) update({ section: section.key });
      },
      mount() {
        const reader = getReader();
        if (!reader) return;
        const section =
          window.location.hash.startsWith('#/') && new URLSearchParams(window.location.search).get('reading');
        if (destination) actions.goToSection(destination);
        else if (!restore(reader) && !bookmark && section) actions.goToSection(section);
        // A browser may clamp scrollTop before notifying us of a resize. Keep the
        // previous bookmark through reflow and when a hidden preview reappears.
        let width = reader.clientWidth;
        let height = reader.clientHeight;
        const resized = () => width !== reader.clientWidth || height !== reader.clientHeight;
        const observer =
          typeof ResizeObserver === 'undefined'
            ? undefined
            : new ResizeObserver(() => {
                if (!resized()) return;
                width = reader.clientWidth;
                height = reader.clientHeight;
                restore(reader);
              });
        const track = () => {
          if (!observer || !resized()) remember(reader);
        };
        const settled = () => {
          destination = undefined;
        };
        reader.addEventListener('scroll', track, { passive: true });
        reader.addEventListener('scrollend', settled);
        observer?.observe(reader);
        return () => {
          reader.removeEventListener('scroll', track);
          reader.removeEventListener('scrollend', settled);
          observer?.disconnect();
        };
      },
    };
  }

  return {
    read: () => state,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    controls,
    restore,
    reset() {
      bookmark = undefined;
      destination = undefined;
      update(initial());
    },
    dispose: () => listeners.clear(),
  };
}
export type ReadingSession = ReturnType<typeof createReading>;
