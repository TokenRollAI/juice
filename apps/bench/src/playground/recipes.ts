import { resolveJuiceSpring, type JuiceSpring } from '@tokenroll/juice';
import type { StudioId } from './studio-samples.tsx';
import { SpringSwitch } from './examples/SpringSwitch.tsx';
import { VoiceCapsule } from './examples/VoiceCapsule.tsx';
import { Counter } from './examples/Counter.tsx';
import { SlidingTabs } from './examples/SlidingTabs.tsx';
import { CopyAction } from './examples/CopyAction.tsx';
import { AgentOrb } from './examples/AgentOrb.tsx';

export const studioTitles = {
  'notification-bell': 'Notification bell',
  'hold-to-confirm': 'Hold to confirm',
  'reaction-bar': 'Reactions',
  'progress-button': 'Progress button',
  'metric-card': 'Metric card',
  'run-checkpoint': 'Run checkpoint',
} satisfies Record<StudioId, string>;

export const exhibits = {
  SpringSwitch: { title: 'Spring switch', Demo: SpringSwitch },
  VoiceCapsule: { title: 'Voice capsule', Demo: VoiceCapsule },
  Counter: { title: 'Rolling number', Demo: Counter },
  SlidingTabs: { title: 'Segmented control', Demo: SlidingTabs },
  CopyAction: { title: 'Copy button', Demo: CopyAction },
  AgentOrb: { title: 'Thinking orb', Demo: AgentOrb },
};
export type Exhibit = keyof typeof exhibits;
export const names = Object.keys(exhibits) as Exhibit[];

// The poster starts with a short impulse, then returns on the selected Juice spring.
export const presets = [
  { name: 'Snap', kind: 'snappy', impulse: { rise: .42, drift: 0, duration: .078 }, path: 'M1 16H7C8 16 9 16 9 14V5Q9 3 11 3H25' },
  { name: 'Glide', kind: 'fluid', impulse: { rise: .32, drift: -1, duration: .238 }, path: 'M1 16C16 16 9 3 25 3' },
  { name: 'Bounce', kind: 'bouncy', impulse: { rise: 1, drift: 0, duration: .15 }, path: 'M1 16Q4 0 8 3Q10 4 12 15Q16 3 20 15Q23 10 25 15' },
] as const;
export type Tuning = { mode: number; speed: number };
export const initialTuning: Tuning = { mode: 2, speed: 1 };

export function springFor({ mode, speed }: Tuning): JuiceSpring {
  return resolveJuiceSpring(presets[mode]!.kind, { speed });
}

export function instructions(theme: string, accent: string, tuning: Tuning) {
  return [
    'Build with Juice UI (https://juice.tokenroll.ai/llms.txt).',
    'Find examples by task in https://juice.tokenroll.ai/components.json or https://juice.tokenroll.ai/patterns.json. Check the exports for the installed version and framework.',
    'Use ' + theme + ' surfaces, high contrast text and a ' + accent + ' accent.',
    'Use --juice-type-title for tasks, --juice-type-body for reading and --juice-type-caption with --juice-mute for metadata.',
    'Use this ' +
      presets[tuning.mode]!.name +
      ' spring for custom Motion transitions with ' +
      JSON.stringify(springFor(tuning)) +
      '.',
    'Keep tap targets steady. Transition color and state in both directions. Synchronize disclosure arrows with content and keep sliding indicators inside their tracks.',
    'Respect reduced motion, support keyboard interaction and preserve visible focus. Test the result in the running app.',
  ].join('\n');
}
