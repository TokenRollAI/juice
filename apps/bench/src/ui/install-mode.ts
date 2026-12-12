import { useState } from 'react';
import type { InstallMode } from '../example-source.ts';

const modeKey = 'juice-site:install-mode';
export const modes = [
  { value: 'npm', label: 'npm' },
  { value: 'shadcn', label: 'shadcn' },
  { value: 'cli', label: 'CLI' },
] as const;

export function initialMode(): InstallMode {
  try {
    const value = localStorage.getItem(modeKey);
    if (value === 'cli' || value === 'shadcn') return value;
  } catch {}
  return 'npm';
}

export const hints: Record<InstallMode, string> = {
  npm: 'The example imports styles.css. Keep a single import in your app, or use tailwind.css for Tailwind v4.',
  cli: 'Install the dependencies listed by the CLI. Save Example.tsx at the project root, beside components/.',
  shadcn:
    'Requires Tailwind v4. The components load their local styles. Put Example.tsx beside components/, for example in src/.',
};

export function useInstallMode() {
  const [preference, setPreference] = useState<InstallMode>(initialMode);
  function chooseMode(value: InstallMode) {
    setPreference(value);
    try {
      localStorage.setItem(modeKey, value);
    } catch {}
  }
  return [preference, chooseMode] as const;
}
