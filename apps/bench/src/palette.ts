export type Accent = 'juice' | 'cobalt' | 'lime' | 'berry';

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
    light: '#ff5817',
    dark: '#ff6a2b',
    onSignal: '#1a1a18',
    inkLight: '#ad3908',
    inkDark: '#ff9564',
    tintLight: '#ffebe1',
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

export function accentStyles(id: Accent) {
  const spec = getAccentSpec(id);
  return `:root, .juice-root {
  --juice-signal: ${spec.light};
  --juice-on-signal: ${spec.onSignal};
  --juice-signal-ink: ${spec.inkLight};
  --juice-signal-tint: ${spec.tintLight};
}
.dark, [data-theme="dark"], .juice-root[data-theme="dark"] {
  --juice-signal: ${spec.dark};
  --juice-on-signal: ${spec.onSignalDark ?? spec.onSignal};
  --juice-signal-ink: ${spec.inkDark};
  --juice-signal-tint: color-mix(in oklab, var(--juice-signal) 18%, var(--juice-card));
}`;
}
