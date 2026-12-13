export type SitePage = 'home' | 'components' | 'patterns' | 'docs';

export type DocSectionId =
  | 'introduction'
  | 'installation'
  | 'cli-registry'
  | 'primitives-vs-blocks'
  | 'choosing-components'
  | 'provider-optional'
  | 'theming-tokens'
  | 'agent-bridge-joplo'
  | 'vue-3'
  | 'sound-migration'
  | 'api-index';

export type DocGroup = 'Get Started' | 'Guides' | 'Reference';

export type DocNavItem = {
  id: DocSectionId;
  label: string;
  group: DocGroup;
  summary: string;
};

export const DOC_NAV_ITEMS: readonly DocNavItem[] = [
  {
    id: 'introduction',
    label: 'Introduction',
    group: 'Get Started',
    summary: 'What Juice is and how it fits into a React or Vue app.',
  },
  {
    id: 'installation',
    label: 'Installation',
    group: 'Get Started',
    summary: 'Add Juice to an existing React or Vue app with automatic styles and motion.',
  },
  {
    id: 'cli-registry',
    label: 'shadcn & CLI',
    group: 'Get Started',
    summary: 'Check or upgrade an installation, find examples and copy editable React source.',
  },
  {
    id: 'primitives-vs-blocks',
    label: 'Imports',
    group: 'Get Started',
    summary: 'Root import, /primitives, /patterns, /blocks, /core and /sound.',
  },
  {
    id: 'choosing-components',
    label: 'Choosing components',
    group: 'Guides',
    summary: 'Build a website, an app or an AI assistant around a task.',
  },
  {
    id: 'provider-optional',
    label: 'Motion & Provider',
    group: 'Guides',
    summary: 'Control motion, speed and reduced motion with an optional provider.',
  },
  {
    id: 'theming-tokens',
    label: 'Theming & Tokens',
    group: 'Guides',
    summary: 'Preview type, color, motion and sizing for web, mobile and embedded H5.',
  },
  {
    id: 'agent-bridge-joplo',
    label: 'Agent Bridge',
    group: 'Guides',
    summary: 'Let tests and coding agents read state and trigger actions.',
  },
  {
    id: 'vue-3',
    label: 'Vue 3',
    group: 'Guides',
    summary: 'Use @tokenroll/juice-vue in a Vue 3.4+ single-file component.',
  },
  {
    id: 'sound-migration',
    label: 'Sound (optional)',
    group: 'Guides',
    summary: 'UI sound is off by default and now lives at @tokenroll/juice/sound.',
  },
  {
    id: 'api-index',
    label: 'API Index',
    group: 'Reference',
    summary: 'All components grouped by task, with their primitives.',
  },
] as const;

const LEGACY_DOC_IDS: Readonly<Record<string, DocSectionId>> = {
  'web-audio-synth': 'sound-migration',
  sounds: 'sound-migration',
  sound: 'sound-migration',
  'getting-started': 'installation',
  theming: 'theming-tokens',
  style: 'theming-tokens',
  'agent-bridge': 'agent-bridge-joplo',
};

export function resolveDocSection(raw: string | null | undefined): DocSectionId {
  if (!raw) return 'introduction';
  const direct = DOC_NAV_ITEMS.find((d) => d.id === raw);
  if (direct) return direct.id;
  return LEGACY_DOC_IDS[raw] ?? 'introduction';
}

export function docHref(id: DocSectionId): string {
  return id === 'introduction' ? '#/docs' : `#/docs/${id}`;
}
