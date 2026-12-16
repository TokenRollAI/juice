export type Accent = 'juice' | 'cobalt' | 'lime' | 'berry';

// The site mark and the large orange share printing inks, separate from control colors.
export const printInks = {
  black: '#171919',
  paper: '#fff9e8',
  blue: '#25bac5',
  fruit: {
    juice: ['#ff6321', '#ce3412', '#ff9b48'],
    cobalt: ['#416bff', '#20249c', '#86b5ff'],
    lime: ['#75ce43', '#14572a', '#bde457'],
    berry: ['#ff4275', '#ae1545', '#ff9c91'],
  },
} as const;

export type AccentSpec = {
  id: Accent;
  label: string;
  light: string;
  dark: string;
  onSignal: string;
  onSignalDark?: string;
  inkLight: string;
  inkDark: string;
  tintLight: string;
};

export const ACCENTS: readonly AccentSpec[] = [
  {
    id: 'juice',
    label: 'Juice',
    light: '#ff792e',
    dark: '#ff873d',
    onSignal: '#191812',
    inkLight: '#a73600',
    inkDark: '#ffa465',
    tintLight: '#fff0e4',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    light: '#3d63ff',
    dark: '#6484ff',
    onSignal: '#ffffff',
    onSignalDark: '#1a1a18',
    inkLight: '#2445d4',
    inkDark: '#8aa3ff',
    tintLight: '#e4ebff',
  },
  {
    id: 'lime',
    label: 'Lime',
    light: '#2fbf5b',
    dark: '#45d472',
    onSignal: '#1a1a18',
    inkLight: '#147a35',
    inkDark: '#6be392',
    tintLight: '#dcfbe6',
  },
  {
    id: 'berry',
    label: 'Berry',
    light: '#ff3d7a',
    dark: '#ff6395',
    onSignal: '#1a1a18',
    inkLight: '#c91e56',
    inkDark: '#ff88ae',
    tintLight: '#ffe3ec',
  },
];

export function getAccentSpec(id: Accent): AccentSpec {
  return ACCENTS.find((a) => a.id === id) ?? ACCENTS[0]!;
}

export function siteAccent(spec: AccentSpec) {
  return {
    '--site-acc-light': spec.light,
    '--site-acc-dark': spec.dark,
    '--site-acc-on': spec.onSignal,
    '--site-acc-on-dark': spec.onSignalDark ?? spec.onSignal,
    '--site-acc-ink-light': spec.inkLight,
    '--site-acc-ink-dark': spec.inkDark,
    '--site-acc-tint-light': spec.tintLight,
  };
}

export function accentTokens(id: Accent, mode: 'light' | 'dark') {
  const spec = getAccentSpec(id);
  const dark = mode === 'dark';
  const onSignal = dark ? spec.onSignalDark ?? spec.onSignal : spec.onSignal;
  return {
    '--juice-signal': spec[mode],
    '--juice-on-signal': onSignal,
    '--juice-on-action': onSignal === '#ffffff' ? '#191812' : '#fffef9',
    '--juice-signal-ink': dark ? spec.inkDark : spec.inkLight,
    '--juice-signal-tint': dark ? 'color-mix(in oklab, var(--juice-signal) 18%, var(--juice-card))' : spec.tintLight,
  };
}

export function accentStyles(id: Accent) {
  const tokens = (mode: 'light' | 'dark') => Object.entries(accentTokens(id, mode))
    .map(([name, value]) => `  ${name}: ${value};`).join('\n');
  return `:root, .juice-root {
${tokens('light')}
}
.dark, [data-theme="dark"], .juice-root[data-theme="dark"] {
${tokens('dark')}
}`;
}
