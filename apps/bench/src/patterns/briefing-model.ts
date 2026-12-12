// The same four articles and Dec 7–13 sample as Analytics, Monday first.
// Calculate the recap from the rows so the peak, article and totals agree.
const topics = ['reads', 'saves', 'shares'] as const;
type Topic = (typeof topics)[number];
type Counts = readonly [reads: number, saves: number, shares: number];
const lastWeek: Counts = [11040, 205, 108];
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const articles: { title: string; days: Counts[] }[] = [
  {
    title: 'A quieter way to review updates',
    days: [
      [278, 6, 2],
      [381, 10, 1],
      [356, 5, 0],
      [610, 14, 4],
      [1080, 32, 7],
      [426, 7, 3],
      [501, 10, 1],
    ],
  },
  {
    title: 'Keyboard shortcuts worth learning',
    days: [
      [536, 4, 3],
      [719, 13, 4],
      [657, 8, 2],
      [501, 16, 8],
      [674, 12, 4],
      [645, 6, 5],
      [800, 7, 4],
    ],
  },
  {
    title: 'What changes when a team goes async',
    days: [
      [251, 7, 5],
      [401, 8, 3],
      [381, 6, 4],
      [467, 11, 3],
      [532, 21, 10],
      [383, 8, 9],
      [420, 10, 3],
    ],
  },
  {
    title: 'Six details in the new editor',
    days: [
      [200, 2, 3],
      [233, 5, 1],
      [197, 3, 1],
      [242, 2, 2],
      [244, 0, 1],
      [364, 4, 1],
      [327, 6, 4],
    ],
  },
];

const format = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const reports = topics.map((topic, column) => {
  const label = topic[0]!.toUpperCase() + topic.slice(1);
  const trend = weekdays.map((_, index) => articles.reduce((sum, article) => sum + article.days[index]![column]!, 0));
  const total = trend.reduce((sum, value) => sum + value, 0);
  const previous = lastWeek[column]!;
  const high = Math.max(...trend);
  const peak = trend.indexOf(high);
  const day = weekdays[peak]!;
  const leader = articles
    .map(({ title, days }) => ({ title, value: days[peak]![column]! }))
    .sort((a, b) => b.value - a.value)[0];
  const change = total - previous;
  const heading = !change
    ? label + ' held steady'
    : label +
      (change > 0 ? ' rose ' : ' fell ') +
      (previous ? format((100 * Math.abs(change)) / previous) + '%' : 'by ' + format(change));
  const baseline = format(previous) + ' ' + topic + ' last week';
  const message =
    high && leader
      ? day +
        ' accounted for ' +
        format(high) +
        ' of the week’s ' +
        format(total) +
        ' ' +
        topic +
        '. ' +
        '“' +
        leader.title +
        '” led that day with ' +
        format(leader.value) +
        ' (' +
        Math.round((100 * leader.value) / high) +
        '%).'
      : 'No ' + topic + ' were recorded this week.';
  return { topic, label, trend, total, high, day, heading, baseline, message, tokens: message.split(' ') };
});

type Reminder = { created: number; delay: number; topic: Topic };
type Briefing = {
  topic: Topic;
  phase: 'done' | 'streaming' | 'paused';
  words: number;
  open: boolean;
  pinned: Topic | null;
  minutes: number;
  editing: Topic | null;
  reminder: Reminder | null;
  downloadError: boolean;
  clipboard: 'idle' | 'copied' | 'manual';
};

function eventTime(item: Reminder) {
  return item.created + item.delay * 60_000;
}

export function reminderLabel(item: Reminder) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(eventTime(item));
}

// No account or calendar is touched. Only a person clicking Download creates the file.
function downloadEvent(item: Reminder) {
  const stamp = (time: number) =>
    new Date(time)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  const title = 'Review article ' + item.topic + ' for Dec 7–13';
  const report = reports.find((row) => row.topic === item.topic)!;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Juice UI//Weekly Briefing//EN',
    'BEGIN:VEVENT',
    'UID:review-' + item.created + '-' + item.topic + '@juice.local',
    'DTSTAMP:' + stamp(item.created),
    'DTSTART:' + stamp(eventTime(item)),
    'DURATION:PT15M',
    'SUMMARY:' + title,
    'DESCRIPTION:' + report.day + ' had ' + report.high + ' of ' + report.total + ' ' + item.topic + '.',
    'BEGIN:VALARM',
    'TRIGGER:PT0S',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + title,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  const file = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  link.download = 'review-' + item.topic + '.ics';
  link.click();
}

export function createBriefing() {
  const defaultDelay = 15;
  const initial = (): Briefing => ({
    topic: 'saves',
    phase: 'done',
    words: 0,
    open: false,
    pinned: null,
    minutes: defaultDelay,
    editing: null,
    reminder: null,
    downloadError: false,
    clipboard: 'idle',
  });
  let state = initial();
  const listeners = new Set<() => void>();
  let playback: ReturnType<typeof setTimeout> | undefined;
  let notification: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  const report = () => reports.find((row) => row.topic === state.topic)!;
  function update(patch: Partial<Briefing>) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }
  function clear() {
    generation++;
    clearTimeout(playback);
    clearTimeout(notification);
  }
  function step() {
    clearTimeout(playback);
    if (state.phase !== 'streaming') return;
    playback = setTimeout(() => {
      const words = state.words + 1;
      const end = words >= report().tokens.length;
      update({ words, phase: end ? 'done' : 'streaming' });
      if (!end) step();
    }, 106);
  }
  const actions = {
    select(value: unknown) {
      const target = reports.find((row) => row.topic === value);
      if (!target) return false;
      if (target.topic === state.topic) return;
      clear();
      update({ topic: target.topic, phase: 'done', words: 0, clipboard: 'idle', open: false });
    },
    replay() {
      clear();
      update({ phase: 'streaming', words: 1, clipboard: 'idle', open: false });
      step();
    },
    pause() {
      if (state.phase !== 'streaming') return false;
      clearTimeout(playback);
      update({ phase: 'paused' });
    },
    resume() {
      if (state.phase !== 'paused') return false;
      update({ phase: 'streaming' });
      step();
    },
    finish() {
      clearTimeout(playback);
      update({ phase: 'done', words: 0 });
    },
    setOpen(open: unknown) {
      if (typeof open !== 'boolean') return false;
      update({ open });
    },
    pin() {
      update({ pinned: state.pinned === state.topic ? null : state.topic, open: false });
    },
    editReminder() {
      // Browsing a different recap must never retarget a draft or an existing file.
      update({ editing: state.editing ?? state.reminder?.topic ?? state.topic, open: false, downloadError: false });
    },
    setMinutes(minutes: unknown) {
      if (!state.editing || typeof minutes !== 'number' || minutes < 5 || minutes > 1435 || minutes % 5 !== 0)
        return false;
      update({ minutes });
    },
    prepare() {
      if (!state.editing) return false;
      const reminder = { topic: state.editing, created: Date.now(), delay: state.minutes };
      update({ reminder, editing: null, open: false });
    },
    cancel() {
      if (!state.editing) return false;
      update({ editing: null, minutes: state.reminder?.delay ?? defaultDelay, open: false });
    },
    remove() {
      if (!state.reminder || state.editing) return false;
      update({ reminder: null, minutes: defaultDelay, downloadError: false, open: false });
    },
  };
  function download() {
    if (!state.reminder || state.editing) return;
    try {
      downloadEvent(state.reminder);
      update({ downloadError: false });
    } catch {
      update({ downloadError: true });
    }
  }
  async function choose(id: string) {
    if (id === 'pin') return actions.pin();
    if (id === 'remind') return actions.editReminder();
    if (id !== 'copy') return;
    const current = ++generation;
    clearTimeout(notification);
    clearTimeout(playback);
    update({ open: false, phase: 'done', words: 0, clipboard: 'idle' });
    try {
      await navigator.clipboard.writeText(report().message);
      if (current !== generation) return;
      update({ clipboard: 'copied' });
      notification = setTimeout(() => update({ clipboard: 'idle' }), 1800);
    } catch {
      if (current === generation) update({ clipboard: 'manual' });
    }
  }
  return {
    actions,
    choose,
    download,
    reset() {
      clear();
      update(initial());
    },
    dispose: clear,
    read: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    snapshot(s: Briefing) {
      const report = reports.find((row) => row.topic === s.topic)!;
      return {
        topic: s.topic,
        total: report.total,
        peak: report.high,
        phase: s.phase,
        open: s.open,
        pinned: s.pinned,
        minutes: s.minutes,
        editing: !!s.editing,
        prepared: s.reminder?.topic ?? null,
      };
    },
  };
}

export type BriefingSession = ReturnType<typeof createBriefing>;

export function describeBrief(s: Briefing) {
  const report = reports.find((row) => row.topic === s.topic)!;
  const pin = reports.find((row) => row.topic === s.pinned);
  const done = s.phase === 'done';
  const paused = s.phase === 'paused';
  return {
    report,
    pin,
    done,
    playback: done ? 'Replay' : paused ? 'Continue' : 'Pause',
    text: done ? report.message : report.tokens.slice(0, s.words).join(' '),
    tools: [
      {
        id: 'pin',
        label: pin === report ? 'Unpin' : 'Pin recap',
        pressed: pin === report,
        path: 'M7 3h10v3l-2 1v5l4 4H5l4-4V7L7 6V3M12 16v6',
      },
      { id: 'copy', label: 'Copy recap', path: 'M9 9h11v12H9zM15 6V3H4v12h2' },
      {
        id: 'remind',
        label: s.reminder || s.editing ? 'Edit reminder' : 'Remind me',
        path: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
      },
    ],
  };
}

export function moveTopic(group: HTMLElement, event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
  const cards = Array.from(group.querySelectorAll('button'));
  const index = cards.findIndex((card) => card === event.target);
  const direction = getComputedStyle(group).direction === 'rtl' ? -1 : 1;
  const targets: Record<string, number> = {
    ArrowLeft: index - direction,
    ArrowRight: index + direction,
    Home: 0,
    End: cards.length - 1,
  };
  if (index < 0 || !Object.hasOwn(targets, event.key)) return;
  event.preventDefault();
  const next = cards[(targets[event.key]! + cards.length) % cards.length]!;
  next.focus();
  next.click();
}
