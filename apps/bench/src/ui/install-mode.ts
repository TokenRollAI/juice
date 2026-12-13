import { useState } from 'react';
import { NPM_PACKAGE, VUE_PACKAGE, type InstallMode } from '../example-source.ts';

export const PROJECT_CLI = `npx ${NPM_PACKAGE}@latest`;
export const INIT_COMMAND = `${PROJECT_CLI} init`;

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

export const hints: Record<InstallMode | 'vue', string> = {
  npm: 'React 18 or 19. Your bundler includes component styles and motion. No provider or global stylesheet needed.',
  vue: 'Save as Example.vue in a Vue 3.4+ app. Your bundler includes the component styles and motion.',
  cli: 'Install the dependencies listed by the CLI, including motion@14. Save Example.tsx beside components/ at the project root. It imports the local juice.css.',
  shadcn:
    'Requires Tailwind v4. The generated components load their own styles. Save Example.tsx beside the generated components/ directory.',
};

// Keep package setup out of editable-source prompts. A CLI or registry copy has its own imports.
export function projectSetup(manual?: string) {
  return [
    `Work in the app directory and keep its package manager. If Juice is missing, run ${INIT_COMMAND} with Node.js 22+.`,
    manual
      ? `For a manual install, adapt this command to the app’s package manager. Add only missing dependencies.\n${manual}`
      : `Use ${NPM_PACKAGE} for React 18/19 or ${VUE_PACKAGE} for Vue 3.4+. Bundlers include component styles and motion without a provider or plugin. You can filter Juice CLI searches with --framework vue or --framework react.`,
    `Optional checks include ${PROJECT_CLI} info --json for the framework and versions, and ${PROJECT_CLI} doctor --json for issues and suggested fixes.`,
  ].join('\n');
}

export function exampleSetup(mode: InstallMode | 'vue', install: string) {
  const setup =
    mode === 'cli' || mode === 'shadcn'
      ? `Use editable React source. Preserve existing files and review changes before overwriting them.\n${install}`
      : projectSetup(install);
  return `${setup}\n${hints[mode]}`;
}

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
