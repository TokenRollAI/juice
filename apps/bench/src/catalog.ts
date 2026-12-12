import NotificationCenterExample from './studio/notification-center.tsx?raw';
import QuickActionsExample from './studio/quick-actions.tsx?raw';
import StreamingTextExample from './studio/streaming-text.tsx?raw';
import WheelPickerExample from './studio/wheel-picker.tsx?raw';
import DurationPickerExample from './studio/duration-picker.tsx?raw';
import ToastStackExample from './studio/toast-stack.tsx?raw';
import SwipeCardExample from './studio/swipe-card.tsx?raw';
import ComposerExample from './studio/composer.tsx?raw';
import NotificationBellExample from './studio/notification-bell.tsx?raw';
import NotificationBadgeExample from './studio/notification-badge.tsx?raw';
import ReactionButtonExample from './studio/reaction-button.tsx?raw';
import ReactionBarExample from './studio/reaction-bar.tsx?raw';
import ProgressButtonExample from './studio/progress-button.tsx?raw';
import HoldToConfirmExample from './studio/hold-to-confirm.tsx?raw';
import MetricCardExample from './studio/metric-card.tsx?raw';
import TrendChartExample from './studio/trend-chart.tsx?raw';
import AgentRunExample from './studio/agent-run.tsx?raw';
import RunTimelineExample from './studio/run-timeline.tsx?raw';
import RunCheckpointExample from './studio/run-checkpoint.tsx?raw';

export type GestureCategory = 'all' | 'foundation' | 'ai' | 'press' | 'drag' | 'hover' | 'workspace';

export type CodeTab = 'react' | 'vue';

export type BlockSpec = {
  id: string;
  demoId?: string;
  source: { symbol: keyof typeof import('./block-view.tsx').views; module: string };
  name: string;
  gesture: Exclude<GestureCategory, 'all'>;
  gestureLabel: string;
  /** A short task for the gallery. Keep full instructions in the detail view. */
  caption: string;
  summary: string;
  agentActions: Array<{ label: string; action: string; payload?: unknown }>;
  /** JSX fragment (literal props only) or a complete self-contained module starting with 'use client' / import. */
  reactCode: string;
  vueCode?: string;
};

export const BLOCK_CATALOG: BlockSpec[] = [
  {
    id: 'quick-actions',
    source: { symbol: 'QuickActions', module: 'components-actions' },
    name: 'QuickActions',
    gesture: 'press',
    gestureLabel: 'Quick actions · Quick actions',
    caption: 'Pin, save or mute a release from one menu.',
    summary: 'Open the actions beside the release notes. Pin, save or mute the update without leaving the page.',
    agentActions: [
      { label: 'Open actions', action: 'setOpen', payload: true },
      { label: 'Pin this release', action: 'activate', payload: 'pin' },
      { label: 'Save this release', action: 'activate', payload: 'save' },
      { label: 'Mute updates', action: 'activate', payload: 'mute' },
    ],
    reactCode: QuickActionsExample,
  },
  {
    id: 'streaming-text',
    source: { symbol: 'StreamingText', module: 'components-stream' },
    name: 'StreamingText',
    gesture: 'ai',
    gestureLabel: 'Streaming responses · Streaming text',
    caption: 'Pause a reply and resume where you left off.',
    summary: 'Read an answer as it arrives. Pause, scroll back and reconnect from the same place.',
    agentActions: [
      { label: 'Play from start', action: 'restart' },
      { label: 'Pause text', action: 'pause' },
      { label: 'Resume text', action: 'resume' },
      { label: 'Simulate disconnect', action: 'disconnect' },
      { label: 'Retry connection', action: 'retry' },
      { label: 'Stop text', action: 'stop' },
    ],
    reactCode: StreamingTextExample,
  },
  {
    id: 'wheel-picker',
    source: { symbol: 'WheelPicker', module: 'components-wheel' },
    name: 'WheelPicker',
    gesture: 'drag',
    gestureLabel: 'Duration and wheel input · Wheel picker',
    caption: 'Scroll, drag or type an exact number.',
    summary: 'Drag or scroll through the values. Use the arrow keys for a single step, or type a precise number.',
    agentActions: [
      { label: 'Choose 36', action: 'setValue', payload: 36 },
      { label: 'Step up', action: 'increment' },
      { label: 'Step down', action: 'decrement' },
    ],
    reactCode: WheelPickerExample,
  },
  {
    id: 'duration-picker',
    source: { symbol: 'DurationPicker', module: 'components-wheel' },
    name: 'DurationPicker',
    gesture: 'drag',
    gestureLabel: 'Duration and wheel input · Duration picker',
    caption: 'Set hours and minutes on two linked wheels.',
    summary: 'Pick a duration in hours and minutes. Move past 55 minutes to roll into the next hour.',
    agentActions: [
      { label: 'Set 2 h 5 min', action: 'setValue', payload: 125 },
      { label: 'Add a step', action: 'increment' },
      { label: 'Subtract a step', action: 'decrement' },
    ],
    reactCode: DurationPickerExample,
  },
  {
    id: 'notification-bell',
    source: { symbol: 'NotificationBell', module: 'components-inbox' },
    name: 'NotificationBell',
    gesture: 'press',
    gestureLabel: 'Notifications · Notification bell',
    caption: 'Mute alerts and keep the unread count.',
    summary: 'Add a notification or read one. Tap the bell to mute it without losing the unread count.',
    agentActions: [
      { label: 'Add one', action: 'add' },
      { label: 'Read one', action: 'read' },
      { label: 'Clear all', action: 'clear' },
      { label: 'Toggle mute', action: 'toggleMute' },
    ],
    reactCode: NotificationBellExample,
  },
  {
    id: 'notification-badge',
    source: { symbol: 'NotificationBadge', module: 'components-inbox' },
    name: 'NotificationBadge',
    gesture: 'press',
    gestureLabel: 'Notifications · Notification badge',
    caption: 'Watch the count roll past 99 and clear it.',
    summary: 'Add a message to see the count roll past 99. Open the inbox to clear it.',
    agentActions: [
      { label: 'Increase count', action: 'add' },
      { label: 'Clear count', action: 'clear' },
    ],
    reactCode: NotificationBadgeExample,
  },
  {
    id: 'reaction-button',
    source: { symbol: 'ReactionButton', module: 'components-delight' },
    name: 'ReactionButton',
    gesture: 'press',
    gestureLabel: 'Actions · Reaction button',
    caption: 'React to a post or take it back.',
    summary: 'React to a post and take it back. The icon and total respond together.',
    agentActions: [
      { label: 'Toggle reaction', action: 'toggle' },
    ],
    reactCode: ReactionButtonExample,
  },
  {
    id: 'reaction-bar',
    source: { symbol: 'ReactionBar', module: 'components-delight' },
    name: 'ReactionBar',
    gesture: 'press',
    gestureLabel: 'Actions · Reaction bar',
    caption: 'Pick an emoji and see the count change.',
    summary: 'Add or remove a reaction. Open the picker to choose another with the arrow keys.',
    agentActions: [
      { label: 'Toggle love', action: 'toggle', payload: 'heart' },
      { label: 'Open picker', action: 'setOpen', payload: true },
      { label: 'Toggle spark', action: 'toggle', payload: 'spark' },
    ],
    reactCode: ReactionBarExample,
  },
  {
    id: 'progress-button',
    source: { symbol: 'ProgressButton', module: 'components-delight' },
    name: 'ProgressButton',
    gesture: 'press',
    gestureLabel: 'Actions · Progress button',
    caption: 'Track an export, cancel it or download the file.',
    summary: 'Prepare a Markdown export in batches. Cancel while it runs, then try again and download the finished file.',
    agentActions: [
      { label: 'Start export', action: 'start' },
      { label: 'Cancel export', action: 'cancel' },
    ],
    reactCode: ProgressButtonExample,
  },
  {
    id: 'hold-to-confirm',
    source: { symbol: 'HoldToConfirm', module: 'components-delight' },
    name: 'HoldToConfirm',
    gesture: 'press',
    gestureLabel: 'Actions · Hold to confirm',
    caption: 'Hold to archive a draft. Release early to cancel.',
    summary: 'Hold to archive, release early to cancel, or use the keyboard. You can restore the draft afterwards.',
    agentActions: [
      { label: 'Archive locally', action: 'confirm' },
      { label: 'Restore', action: 'undo' },
    ],
    reactCode: HoldToConfirmExample,
  },
  {
    id: 'metric-card',
    source: { symbol: 'MetricCard', module: 'components-workspace' },
    name: 'MetricCard',
    gesture: 'workspace',
    gestureLabel: 'Analytics · Metric card',
    caption: 'Compare this week’s reads with last week’s.',
    summary: 'Explore daily reads and reveal the exact change from last week.',
    agentActions: [
      { label: 'Show comparison', action: 'setSelected', payload: true },
      { label: 'Hide comparison', action: 'setSelected', payload: false },
    ],
    reactCode: MetricCardExample,
  },
  {
    id: 'trend-chart',
    source: { symbol: 'TrendChart', module: 'components-workspace' },
    name: 'TrendChart',
    gesture: 'workspace',
    gestureLabel: 'Analytics · Trend chart',
    caption: 'Select a date range and inspect it in a table.',
    summary: 'Select one day or drag across several. Switch to a table to inspect the same values by keyboard.',
    agentActions: [
      { label: 'Focus Tue–Thu', action: 'selectRange', payload: [1, 3] },
      { label: 'Show table', action: 'setView', payload: 'table' },
      { label: 'Show chart', action: 'setView', payload: 'chart' },
      { label: 'Clear selection', action: 'clearSelection' },
    ],
    reactCode: TrendChartExample,
  },
  {
    id: 'agent-run',
    source: { symbol: 'AgentRun', module: 'components-agent' },
    name: 'AgentRun',
    gesture: 'ai',
    gestureLabel: 'Agent activity · Agent run',
    caption: 'Pause a run without losing completed steps.',
    summary: 'Resume a paused run, check how far it got and pause without losing completed steps.',
    agentActions: [
      { label: 'Resume', action: 'resume' },
      { label: 'Pause', action: 'pause' },
      { label: 'Restart', action: 'restart' },
    ],
    reactCode: AgentRunExample,
  },
  {
    id: 'run-timeline',
    source: { symbol: 'RunTimeline', module: 'components-agent' },
    name: 'RunTimeline',
    gesture: 'ai',
    gestureLabel: 'Agent activity · Run timeline',
    caption: 'Open a step to check its inputs and sources.',
    summary: 'Open a step to inspect its inputs and evidence without losing your place in the run.',
    agentActions: [
      { label: 'Inspect sources', action: 'toggle', payload: 'read' },
      { label: 'Inspect group', action: 'toggle', payload: 'group' },
      { label: 'Inspect review', action: 'toggle', payload: 'review' },
    ],
    reactCode: RunTimelineExample,
  },
  {
    id: 'run-checkpoint',
    source: { symbol: 'RunCheckpoint', module: 'components-agent' },
    name: 'RunCheckpoint',
    gesture: 'ai',
    gestureLabel: 'Agent activity · Run checkpoint',
    caption: 'Review options before an agent continues.',
    summary: 'Review the options and choose a time period before the next step.',
    agentActions: [
      { label: 'Choose this month', action: 'select', payload: 'month' },
      { label: 'Choose this week', action: 'select', payload: 'week' },
      { label: 'Toggle details', action: 'toggle' },
    ],
    reactCode: RunCheckpointExample,
  },
  // ═══════════════════════════════════════════════════════════════════════
  // I. Everyday controls
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'button-kit',
    source: { symbol: 'ButtonKit', module: 'components-foundation-forms' },
    name: 'ButtonKit',
    gesture: 'foundation',
    gestureLabel: 'Buttons · Variants & Sizes',
    caption: 'Save an article and try the loading state.',
    summary: 'Tap to save an article. Tap again to remove it. Try all seven styles and four sizes, or turn on loading to see how the button handles a pending action.',
    agentActions: [
      { label: 'Toggle bookmark', action: 'triggerPress' },
      { label: 'Use signal', action: 'setVariant', payload: 'signal' },
      { label: 'Use large size', action: 'setSize', payload: 'lg' },
      { label: 'Toggle loading', action: 'toggleLoading' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button } from '@tokenroll/juice';

export default function Example() {
  const [saved, setSaved] = useState(false);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Button
        variant="secondary"
        pressed={saved}
        onClick={() => setSaved(current => !current)}
      >
        Save article
      </Button>
      <span role="status">{saved ? 'In your reading list' : 'Not saved'}</span>
    </div>
  );
}`,
  },
  {
    id: 'input-fields',
    source: { symbol: 'InputFields', module: 'components-foundation-forms' },
    name: 'InputFields',
    gesture: 'foundation',
    gestureLabel: 'Forms · Text Input',
    caption: 'Enter a value, check it and clear it in place.',
    summary: 'Labelled text field with inline validation, hint text, prefix/suffix slots and a clear button.',
    agentActions: [
      { label: 'Trigger Validation Error', action: 'triggerError' },
      { label: 'Reset Valid Slug', action: 'resetValid' },
      { label: 'Set Slug "juice-ui"', action: 'setSlug', payload: 'juice-ui' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { TextField } from '@tokenroll/juice';

export default function Example() {
  const [slug, setSlug] = useState('my-project');
  const error = /^[a-z0-9-]+$/.test(slug)
    ? undefined
    : 'Use lowercase letters, numbers and dashes only.';

  return (
    <TextField
      label="Project slug"
      hint="Used in your deployment URL."
      value={slug}
      onChange={setSlug}
      error={error}
      clearable
    />
  );
}`,
  },
  {
    id: 'select-combobox',
    source: { symbol: 'SelectCombobox', module: 'components-foundation-forms' },
    name: 'SelectCombobox',
    gesture: 'foundation',
    gestureLabel: 'Forms · Searchable Select',
    caption: 'Filter a list and choose one result.',
    summary: 'Searchable single-value select with keyboard navigation, type-to-filter and an empty state.',
    agentActions: [
      { label: 'Filter "Tokyo"', action: 'filterQuery', payload: 'Tokyo' },
      { label: 'Select Frankfurt', action: 'selectRegion', payload: 'eu-central-1' },
      { label: 'Select Virginia', action: 'selectRegion', payload: 'us-east-1' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Select } from '@tokenroll/juice';

const regions = [
  { value: 'us-east-1', label: 'US East (Virginia)' },
  { value: 'eu-central-1', label: 'EU Central (Frankfurt)' },
  { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
];

export default function Example() {
  const [region, setRegion] = useState('eu-central-1');

  return (
    <Select
      label="Deployment region"
      options={regions}
      value={region}
      onChange={setRegion}
    />
  );
}`,
  },
  {
    id: 'choice-cards',
    source: { symbol: 'ChoiceCards', module: 'components-foundation-forms' },
    name: 'ChoiceCards',
    gesture: 'foundation',
    gestureLabel: 'Forms · Radio & Checkbox',
    caption: 'Choose a plan and add optional features.',
    summary: 'Selectable plan cards built on RadioCard, paired with add-on checkboxes.',
    agentActions: [
      { label: 'Plan: Pro ($20)', action: 'selectPlan', payload: 'pro' },
      { label: 'Plan: Enterprise', action: 'selectPlan', payload: 'enterprise' },
      { label: 'Toggle Edge Cache', action: 'toggleAddon', payload: 'edge-cache' },
      { label: 'Toggle DDoS Shield', action: 'toggleAddon', payload: 'ddos-shield' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Checkbox, RadioCard } from '@tokenroll/juice';

const plans = [
  { id: 'hobby', label: 'Hobby · Free' },
  { id: 'pro', label: 'Pro · $20/mo' },
  { id: 'team', label: 'Team · $50/mo' },
];

export default function Example() {
  const [plan, setPlan] = useState('pro');
  const [backups, setBackups] = useState(true);

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {plans.map((item) => (
        <RadioCard
          key={item.id}
          name="plan"
          label={item.label}
          checked={plan === item.id}
          onChange={() => setPlan(item.id)}
        />
      ))}
      <Checkbox label="Daily backups" checked={backups} onChange={setBackups} />
    </div>
  );
}`,
  },
  {
    id: 'range-number-kit',
    source: { symbol: 'RangeNumberKit', module: 'components-foundation-forms' },
    name: 'RangeNumberKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Stepper & Slider',
    caption: 'Drag a slider or type the exact value.',
    summary: 'Number field with −/+ steppers paired with a draggable, keyboard-friendly slider.',
    agentActions: [
      { label: 'Instances → 16', action: 'setInstances', payload: 16 },
      { label: 'Memory → 4096 MB', action: 'setMemory', payload: 4096 },
      { label: 'Memory → 1024 MB', action: 'setMemory', payload: 1024 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { NumberField, Slider } from '@tokenroll/juice';

export default function Example() {
  const [instances, setInstances] = useState(8);
  const [memory, setMemory] = useState(2048);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <NumberField label="Max instances" min={1} max={32} value={instances} onChange={setInstances} />
      <Slider label="Memory" min={512} max={8192} step={256} unit="MB" value={memory} onChange={setMemory} />
    </div>
  );
}`,
  },
  {
    id: 'tag-calendar-kit',
    source: { symbol: 'TagCalendarKit', module: 'components-foundation-forms' },
    name: 'TagCalendarKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Tags & Dates',
    caption: 'Add tags and select a range of dates.',
    summary: 'Removable tag chips with an inline add input, plus a compact week strip for picking a date range.',
    agentActions: [
      { label: '+ Add Tag "cloudflare"', action: 'addTag', payload: 'cloudflare' },
      { label: 'Remove "vue"', action: 'removeTag', payload: 'vue' },
      { label: 'Pick Nov 20', action: 'selectDate', payload: 20 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Tag, TextField } from '@tokenroll/juice';

export default function Example() {
  const [tags, setTags] = useState(['react', 'vue', 'edge']);
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const next = draft.trim().toLowerCase();
    if (next && !tags.includes(next)) setTags([...tags, next]);
    setDraft('');
  };

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {tags.map((tag) => (
          <Tag key={tag} onRemove={() => setTags(tags.filter((t) => t !== tag))}>
            {tag}
          </Tag>
        ))}
      </div>
      <TextField
        label="Add tag"
        value={draft}
        onChange={setDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter') addTag();
        }}
      />
    </div>
  );
}`,
  },
  {
    id:'segmented-control',
    source:{symbol:'SegmentedControl',module:'components'},
    name:'SegmentedControl',
    gesture:'foundation',
    gestureLabel:'Selection · Time period',
    caption: 'Switch between day, week and month.',
    summary:'Choose one time range. Reverse direction mid-slide or use the arrow keys to move between options.',
    agentActions:[
      {label:'View month',action:'select',payload:'month'},
      {label:'View week',action:'select',payload:'week'},
      {label:'View day',action:'select',payload:'day'},
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { SegmentedControl } from '@tokenroll/juice';

const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const;

export default function Example() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  return (
    <SegmentedControl
      id="segmented-control"
      role="group"
      aria-label="Time period"
      options={periods}
      value={period}
      onChange={setPeriod}
      spring="bouncy"
    />
  );
}`,
  },
  {
    id: 'settings-rows',
    source: { symbol: 'SettingsRows', module: 'components-foundation-forms' },
    name: 'SettingsRows',
    gesture: 'foundation',
    gestureLabel: 'Forms · Switch Rows',
    caption: 'Toggle settings and count active options.',
    summary: 'Dense settings list built from Switch rows with a live count of enabled options.',
    agentActions: [
      { label: 'Toggle Preview Comments', action: 'toggleSetting', payload: 'preview-comments' },
      { label: 'Enable All Settings', action: 'enableAll' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Switch } from '@tokenroll/juice';

const settings = [
  { id: 'previews', label: 'Preview deployments' },
  { id: 'comments', label: 'Comments on previews' },
  { id: 'protection', label: 'Branch protection' },
];

export default function Example() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({ previews: true });

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {settings.map((item) => (
        <Switch
          key={item.id}
          label={item.label}
          checked={enabled[item.id] ?? false}
          onChange={(checked) => setEnabled({ ...enabled, [item.id]: checked })}
        />
      ))}
    </div>
  );
}`,
  },
  {
    id: 'file-dropzone',
    source: { symbol: 'FileDropzone', module: 'components-foundation-forms' },
    name: 'FileDropzone',
    gesture: 'foundation',
    gestureLabel: 'Forms · File Upload',
    caption: 'Drop files and track each upload.',
    summary: 'Drag-and-drop uploader with per-file progress, size labels and remove actions.',
    agentActions: [
      { label: 'Simulate Upload', action: 'simulateUpload' },
      { label: 'Clear Files', action: 'clearFiles' },
    ],
    reactCode: `<FileDropzone />`,
  },
  {
    id: 'dialog-modal',
    source: { symbol: 'DialogModal', module: 'components-foundation-nav' },
    name: 'DialogModal',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Modal Dialog',
    caption: 'Archive a project or return to the page.',
    summary: 'Modal dialog with backdrop, focus trap, Escape to close and focus returned to the trigger.',
    agentActions: [
      { label: 'Confirm Archive', action: 'confirmArchive' },
      { label: 'Close Dialog', action: 'closeDialog' },
      { label: 'Reopen Dialog', action: 'openDialog' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, Dialog } from '@tokenroll/juice';

export default function Example() {
  const [archived, setArchived] = useState(false);

  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button variant="secondary">Archive project</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Archive this project?</Dialog.Title>
              <Dialog.Description>
                Deployments stop and the project becomes read-only. You can restore it later.
              </Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer>
              <Dialog.Close asChild>
                <Button variant="ghost">Cancel</Button>
              </Dialog.Close>
              <Dialog.Close asChild>
                <Button variant="danger" onClick={() => setArchived(true)}>Archive</Button>
              </Dialog.Close>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {archived && <p role="status">Project archived.</p>}
    </>
  );
}`,
  },
  {
    id: 'dropdown-menu-kit',
    demoId: 'dropdown-menu',
    source: { symbol: 'DropdownMenuKit', module: 'components-foundation-nav' },
    name: 'DropdownMenuKit',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Dropdown Menu',
    caption: 'Toggle menu options with the keyboard.',
    summary: 'Keyboard-navigable dropdown menu with checkable items, shortcut hints and a destructive action.',
    agentActions: [
      { label: 'Toggle Grid Guides', action: 'toggleGuides' },
      { label: 'Run Duplicate (⌘D)', action: 'selectItem', payload: 'duplicate' },
      { label: 'Run Delete (⌫)', action: 'selectItem', payload: 'delete' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, DropdownMenu } from '@tokenroll/juice';

export default function Example() {
  const [showGrid, setShowGrid] = useState(true);
  const [status, setStatus] = useState('');

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button variant="secondary">Edit</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setStatus('Draft duplicated.')}>
              Duplicate
              <DropdownMenu.Shortcut>⌘D</DropdownMenu.Shortcut>
            </DropdownMenu.Item>
            <DropdownMenu.CheckboxItem checked={showGrid} onCheckedChange={setShowGrid}>
              Show grid
            </DropdownMenu.CheckboxItem>
            <DropdownMenu.Separator />
            <DropdownMenu.Item tone="danger" onSelect={() => setStatus('Draft deleted.')}>
              Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {status && <p role="status">{status}</p>}
    </>
  );
}`,
  },
  {
    id: 'popover-tooltip-kit',
    demoId: 'popover-tooltip',
    source: { symbol: 'PopoverTooltipKit', module: 'components-foundation-nav' },
    name: 'PopoverTooltipKit',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Popover & Tooltip',
    caption: 'Set link permissions and copy a share link.',
    summary: 'Share popover with a public-link switch, role picker and copy button, plus a tooltip with a shortcut hint.',
    agentActions: [
      { label: 'Toggle Public Link', action: 'togglePublic' },
      { label: 'Role: Editor', action: 'setRole', payload: 'Editor' },
      { label: 'Copy Share URL', action: 'copyLink' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, Popover, Switch, Tooltip } from '@tokenroll/juice';

export default function Example() {
  const [isPublic, setIsPublic] = useState(false);

  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button variant="secondary">Share</Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content>
            <Popover.Title>Share document</Popover.Title>
            <Switch label="Anyone with the link can view" checked={isPublic} onChange={setIsPublic} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Content kbd="⌘S">Save changes</Tooltip.Content>
      </Tooltip.Root>
    </div>
  );
}`,
  },
  {
    id: 'accordion-kit',
    source: { symbol: 'AccordionKit', module: 'components-foundation-nav' },
    name: 'AccordionKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Accordion',
    caption: 'Open one section or expand them all.',
    summary: 'Disclosure accordion with single or multiple open items and an expand/collapse-all action.',
    agentActions: [
      { label: 'Open second item', action: 'openItem', payload: 'audio' },
      { label: 'Open third item', action: 'openItem', payload: 'bridge' },
      { label: 'Toggle All Items', action: 'toggleAll' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Accordion } from '@tokenroll/juice';

const faqs = [
  { id: 'billing', question: 'How does billing work?', answer: 'You are billed monthly for active seats.' },
  { id: 'limits', question: 'Are there usage limits?', answer: 'Each plan includes a monthly build quota.' },
  { id: 'export', question: 'Can I export my data?', answer: 'Yes, export to CSV or JSON at any time.' },
];

export default function Example() {
  return (
    <Accordion.Root type="single" defaultValue="billing" collapsible>
      {faqs.map((faq) => (
        <Accordion.Item key={faq.id} value={faq.id}>
          <Accordion.Header>
            <Accordion.Trigger>{faq.question}</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>{faq.answer}</Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}`,
  },
  {
    id: 'nav-pagination',
    source: { symbol: 'NavPagination', module: 'components-foundation-nav' },
    name: 'NavPagination',
    gesture: 'foundation',
    gestureLabel: 'Navigation · Breadcrumbs & Pagination',
    caption: 'Follow a path and step through results.',
    summary: 'Clickable breadcrumb trail paired with a pagination bar and an item range readout.',
    agentActions: [
      { label: 'Next Page →', action: 'nextPage' },
      { label: '← Prev Page', action: 'prevPage' },
      { label: 'Jump to Page 4', action: 'setPage', payload: 4 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Breadcrumbs, Pagination } from '@tokenroll/juice';

export default function Example() {
  const [page, setPage] = useState(1);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Breadcrumbs segments={['Workspace', 'Projects', 'Billing API']} />
      <Pagination page={page} pageCount={5} onChange={setPage} />
    </div>
  );
}`,
  },
  {
    id: 'alert-progress',
    source: { symbol: 'AlertProgress', module: 'components-foundation-nav' },
    name: 'AlertProgress',
    gesture: 'foundation',
    gestureLabel: 'Feedback · Alert & Progress',
    caption: 'See when storage use triggers a warning.',
    summary: 'Storage quota bar that switches its alert from OK to warning to critical as usage grows.',
    agentActions: [
      { label: 'Normal Quota (66%)', action: 'setUsage', payload: 66 },
      { label: 'Warning Quota (84%)', action: 'setUsage', payload: 84 },
      { label: 'Critical Quota (95%)', action: 'setUsage', payload: 95 },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Alert, Progress } from '@tokenroll/juice';

const usage = 84;

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <Progress label="Storage" value={usage} valueLabel={usage + '% of 50 GB'} />
      <Alert tone={usage >= 95 ? 'danger' : usage >= 80 ? 'warn' : 'ok'}>
        {usage >= 80 ? 'You are close to your storage limit.' : 'Storage usage is healthy.'}
      </Alert>
    </div>
  );
}`,
  },
  {
    id: 'avatar-profile',
    source: { symbol: 'AvatarProfile', module: 'components-foundation-nav' },
    name: 'AvatarProfile',
    gesture: 'foundation',
    gestureLabel: 'Data · Avatars',
    caption: 'Check who is online and assign a reviewer.',
    summary: 'Overlapping avatar stack with member selection, presence status and reviewer assignment.',
    agentActions: [
      { label: 'Select RF', action: 'selectMember', payload: 'RF' },
      { label: 'Select EK', action: 'selectMember', payload: 'EK' },
      { label: 'Toggle Reviewer', action: 'toggleReviewer' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Avatar } from '@tokenroll/juice';

const team = [
  { initials: 'AL', name: 'Ana Lima' },
  { initials: 'MK', name: 'Marco Kim' },
  { initials: 'JP', name: 'Jo Park' },
];

export default function Example() {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {team.map((member) => (
        <Avatar.Root key={member.initials} size="md" title={member.name}>
          <Avatar.Fallback>{member.initials}</Avatar.Fallback>
        </Avatar.Root>
      ))}
    </div>
  );
}`,
  },
  {
    id: 'empty-state-card',
    demoId: 'empty-state',
    source: { symbol: 'EmptyStateCard', module: 'components-foundation-nav' },
    name: 'EmptyStateCard',
    gesture: 'foundation',
    gestureLabel: 'Feedback · Empty State',
    caption: 'Create the first item in an empty list.',
    summary: 'Empty state with a single clear action that turns into a populated list row.',
    agentActions: [
      { label: '+ Populate Webhook', action: 'populate' },
      { label: 'Reset to Empty', action: 'resetEmpty' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Button, EmptyState } from '@tokenroll/juice';

export default function Example() {
  return (
    <EmptyState
      title="No webhooks yet"
      description="Send deployment events to Slack, your CI or any HTTPS endpoint."
      actions={<Button size="sm">Add webhook</Button>}
    />
  );
}`,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // II. Deep AI Chat, Grounding, Multimodal & Agentic Workflow Suite (16 New)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'slash-mention-composer',
    source: { symbol: 'SlashMentionComposer', module: 'components-ai-chat' },
    name: 'SlashMentionComposer',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Slash Commands & Mentions',
    caption: 'Attach a file with @ or choose a /command.',
    summary: 'Prompt input with /command suggestions, @file mentions and attachment chips.',
    agentActions: [
      { label: 'Skill: /architect', action: 'selectSkill', payload: '/architect' },
      { label: 'Skill: /review', action: 'selectSkill', payload: '/review' },
      { label: 'Toggle @styles.css', action: 'toggleMention', payload: 'styles.css' },
      { label: 'Dispatch Prompt', action: 'submit' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { SlashMentionComposer } from '@tokenroll/juice';

export default function Example() {
  const [draft, setDraft] = useState('');

  return (
    <SlashMentionComposer
      value={draft}
      onValueChange={setDraft}
      skills={['/review', '/summarize', '/test']}
      files={['checkout.tsx', 'payments.ts', 'README.md']}
      placeholder="Ask about this repo — / for commands, @ for files"
      onSubmit={({ skill, mentions, prompt }) => console.log(skill, mentions, prompt)}
    />
  );
}`,
  },
  {
    id: 'model-effort-picker',
    source: { symbol: 'ModelEffortPicker', module: 'components-ai-chat' },
    name: 'ModelEffortPicker',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Model & Effort',
    caption: 'Balance reasoning effort against response time.',
    summary: 'Pick a model tier and reasoning effort (low → max) with live latency and throughput estimates.',
    agentActions: [
      { label: 'Model: Fast Vision', action: 'setModel', payload: 'Fast Vision' },
      { label: 'Model: Compact Edge', action: 'setModel', payload: 'Compact Edge' },
      { label: 'Effort: High', action: 'setEffort', payload: 'high' },
      { label: 'Effort: Max', action: 'setEffort', payload: 'max' },
    ],
    reactCode: `<ModelEffortPicker
  defaultModel="Frontier Reasoning"
  defaultEffort="high"
  onEffortChange={(effort) => console.log(effort)}
/>`,
  },
  {
    id: 'context-budget-meter',
    source: { symbol: 'ContextBudgetMeter', module: 'components-ai-chat' },
    name: 'ContextBudgetMeter',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Context Budget',
    caption: 'See what uses tokens and compact the chat.',
    summary: 'Segmented token budget (system, files, chat, reserve) with a one-click compact action.',
    agentActions: [
      { label: 'Run /compact (94k → 42k)', action: 'compact' },
      { label: 'Restore Full Context', action: 'restore' },
    ],
    reactCode: `<ContextBudgetMeter />`,
  },
  {
    id: 'grounded-answer',
    source: { symbol: 'GroundedAnswer', module: 'components-ai-chat' },
    name: 'GroundedAnswer',
    gesture: 'ai',
    gestureLabel: 'AI Answers · Citations',
    caption: 'Open a citation to read the source in context.',
    summary: 'AI answer with numbered citation pills that expand the quoted source inline.',
    agentActions: [
      { label: 'Cite [1] bencho.dev', action: 'selectCitation', payload: 1 },
      { label: 'Cite [2] ui-sdk.dev', action: 'selectCitation', payload: 2 },
      { label: 'Cite [3] aisdkagents.com', action: 'selectCitation', payload: 3 },
    ],
    reactCode: `<GroundedAnswer defaultCitation={1} />`,
  },
  {
    id: 'message-branch-thread',
    source: { symbol: 'MessageBranchThread', module: 'components-ai-chat' },
    name: 'MessageBranchThread',
    gesture: 'ai',
    gestureLabel: 'AI Answers · Branches',
    caption: 'Compare replies and resume an interrupted one.',
    summary: 'Assistant reply with version paging (1/3 → 3/3) and a resume banner for interrupted streams.',
    agentActions: [
      { label: 'Branch 1/3', action: 'setBranch', payload: 1 },
      { label: 'Branch 2/3', action: 'setBranch', payload: 2 },
      { label: 'Simulate Interrupt', action: 'interruptStream' },
      { label: 'Continue Stream', action: 'continueStream' },
    ],
    reactCode: `<MessageBranchThread />`,
  },
  {
    id: 'model-arena-compare',
    source: { symbol: 'ModelArenaCompare', module: 'components-ai-chat' },
    name: 'ModelArenaCompare',
    gesture: 'ai',
    gestureLabel: 'AI Answers · Side-by-Side',
    caption: 'Compare two models and vote for a reply.',
    summary: 'Two-column model comparison of latency, throughput and output, with a vote for the better answer.',
    agentActions: [
      { label: 'Vote for model A', action: 'pickWinner', payload: 'A' },
      { label: 'Vote Model B (Sol)', action: 'pickWinner', payload: 'B' },
      { label: 'Reset Vote', action: 'pickWinner', payload: null },
    ],
    reactCode: `<ModelArenaCompare />`,
  },
  {
    id: 'vision-region-ask',
    source: { symbol: 'VisionRegionAsk', module: 'components-ai-chat' },
    name: 'VisionRegionAsk',
    gesture: 'ai',
    gestureLabel: 'AI Vision · Region Questions',
    caption: 'Ask about a marked part of a screenshot.',
    summary: 'Screenshot review canvas with labelled regions you can ask about and fix individually.',
    agentActions: [
      { label: 'Inspect Contrast Box', action: 'selectRegion', payload: 'contrast' },
      { label: 'Inspect CTA Box', action: 'selectRegion', payload: 'cta' },
      { label: 'Auto-Fix Region', action: 'fixRegion' },
    ],
    reactCode: `<VisionRegionAsk />`,
  },
  {
    id: 'voice-orb-session',
    source: { symbol: 'VoiceOrbSession', module: 'components-ai-chat' },
    name: 'VoiceOrbSession',
    gesture: 'ai',
    gestureLabel: 'AI Voice · Live Session',
    caption: 'Follow voice levels and the live transcript.',
    summary: 'Voice session card with a level meter, listening/speaking states and a running transcript.',
    agentActions: [
      { label: 'State: Listening', action: 'setVoiceState', payload: 'listening' },
      { label: 'State: Thinking', action: 'setVoiceState', payload: 'thinking' },
      { label: 'State: Speaking', action: 'setVoiceState', payload: 'speaking' },
      { label: 'Toggle Mute', action: 'toggleMute' },
    ],
    reactCode: `<VoiceOrbSession />`,
  },
  {
    id: 'tool-approval-gate',
    source: { symbol: 'ToolApprovalGate', module: 'components-ai-agents' },
    name: 'ToolApprovalGate',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Tool Approval',
    caption: 'Inspect a tool request before approving it.',
    summary: 'Review a proposed tool call before execution. Only this local demo accepts approval through agent actions.',
    agentActions: [
      { label: 'Approve Export', action: 'approve' },
      { label: 'Deny Tool Call', action: 'deny' },
      { label: 'Reset Gate', action: 'reset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { ToolApprovalGate, type ToolApprovalDecision } from '@tokenroll/juice';

export default function Example() {
  const [result, setResult] = useState<ToolApprovalDecision>();

  return (
    <>
      <ToolApprovalGate
        tool="release.publish"
        command="Publish the v2.4.0 release to production"
        risk="Production release"
        onDecision={setResult}
        onStatusChange={(status) => {
          if (status === 'pending') setResult(undefined);
        }}
      />
      {result && <p role="status">Decision: {result.decision} ({result.mode})</p>}
    </>
  );
}`,
  },
  {
    id: 'subagent-swarm-board',
    source: { symbol: 'SubagentSwarmBoard', module: 'components-ai-agents' },
    name: 'SubagentSwarmBoard',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Parallel Workers',
    caption: 'Track parallel tasks and open individual logs.',
    summary: 'Board tracking parallel worker agents with progress bars and a log inspector.',
    agentActions: [
      { label: 'Complete All Workers', action: 'completeAll' },
      { label: 'Reset Swarm', action: 'resetSwarm' },
      { label: 'Inspect worker 2', action: 'selectWorker', payload: 'sol-1' },
    ],
    reactCode: `<SubagentSwarmBoard />`,
  },
  {
    id: 'agent-plan-checklist',
    source: { symbol: 'AgentPlanChecklist', module: 'components-ai-agents' },
    name: 'AgentPlanChecklist',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Step Plan',
    caption: 'Check off steps and follow overall progress.',
    summary: 'Agent execution plan with checkable steps, a progress bar and percent complete.',
    agentActions: [
      { label: 'Advance Next Step', action: 'advanceStep' },
      { label: 'Complete All (4/4)', action: 'setProgressStep', payload: 4 },
      { label: 'Reset Plan', action: 'resetPlan' },
    ],
    reactCode: `<AgentPlanChecklist />`,
  },
  {
    id: 'artifact-canvas',
    source: { symbol: 'ArtifactCanvas', module: 'components-ai-agents' },
    name: 'ArtifactCanvas',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Artifact Viewer',
    caption: 'Compare versions in preview, code or diff.',
    summary: 'Generated artifact with Preview, Code and Diff views across versions.',
    agentActions: [
      { label: 'View: Preview', action: 'setView', payload: 'preview' },
      { label: 'View: TSX Code', action: 'setView', payload: 'code' },
      { label: 'View: v1→v2 Diff', action: 'setView', payload: 'diff' },
      { label: 'Version: v3', action: 'setVersion', payload: 'v3' },
    ],
    reactCode: `<ArtifactCanvas />`,
  },
  {
    id: 'agent-memory-store',
    source: { symbol: 'AgentMemoryStore', module: 'components-ai-agents' },
    name: 'AgentMemoryStore',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Memory',
    caption: 'Pin or remove remembered preferences.',
    summary: 'Inspect, pin, delete or add long-term preferences and project rules the agent remembers.',
    agentActions: [
      { label: '+ Add Memory Fact', action: 'addMemory', payload: 'Support both React 19 and Vue 3' },
      { label: 'Reset Memories', action: 'resetMemories' },
    ],
    reactCode: `<AgentMemoryStore />`,
  },
  {
    id: 'terminal-stream-card',
    source: { symbol: 'TerminalStreamCard', module: 'components-ai-agents' },
    name: 'TerminalStreamCard',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Terminal Output',
    caption: 'Follow command output and run it again.',
    summary: 'Streaming command output with exit-code status and a one-click rerun.',
    agentActions: [
      { label: 'Simulate Fail (Exit 1)', action: 'runFail' },
      { label: 'Simulate Pass (Exit 0)', action: 'runPass' },
      { label: 'Rerun Command', action: 'rerun' },
    ],
    reactCode: `<TerminalStreamCard />`,
  },
  {
    id: 'rate-limit-banner',
    source: { symbol: 'RateLimitBanner', module: 'components-ai-agents' },
    name: 'RateLimitBanner',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Rate Limits',
    caption: 'Wait for the timer or switch models.',
    summary: 'Inline rate-limit notice with a countdown and a switch to a fallback model.',
    agentActions: [
      { label: 'Switch to fallback model', action: 'triggerFallback' },
      { label: 'Simulate 429 Limit', action: 'resetLimit' },
    ],
    reactCode: `<RateLimitBanner />`,
  },
  {
    id: 'mcp-server-roster',
    source: { symbol: 'McpServerRoster', module: 'components-ai-agents' },
    name: 'McpServerRoster',
    gesture: 'ai',
    gestureLabel: 'AI Agents · MCP Servers',
    caption: 'Check server health and enable connections.',
    summary: 'List of connected MCP servers with health status, tool counts and enable toggles.',
    agentActions: [
      { label: 'Toggle cloudflare-workers', action: 'toggleServer', payload: 'cloudflare-workers' },
      { label: 'Enable All MCP Servers', action: 'enableAll' },
    ],
    reactCode: `<McpServerRoster />`,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // III. Tactile Micro-Interaction, Workspace & Media Blocks (Original 28)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'state-button',
    demoId: 'confirm-send',
    source: { symbol: 'StateButton', module: 'components' },
    name: 'StateButton',
    gesture: 'press',
    gestureLabel: 'Press · Multi-Step Button',
    caption: 'Review a payment and follow it to completion.',
    summary: 'Payment button that moves through idle → confirm → pending → settled without layout shift.',
    agentActions: [
      { label: 'Step: Press()', action: 'press' },
      { label: 'Force Settled', action: 'setStage', payload: 'success' },
      { label: 'Reset Idle', action: 'reset' },
    ],
    reactCode: `<StateButton
  title="Wire transfer"
  recipient="billing@acme.dev"
  amount={1280}
/>`,
  },
  {
    id: 'scrub-panel',
    source: { symbol: 'ScrubPanel', module: 'components' },
    name: 'ScrubPanel',
    gesture: 'drag',
    gestureLabel: 'Drag · Scrub Rows',
    caption: 'Drag a setting to adjust its value.',
    summary: 'Settings panel where each row doubles as a drag-to-adjust slider with tick marks.',
    agentActions: [
      { label: 'Tension → 92%', action: 'setTension', payload: 92 },
      { label: 'Corner → 20px', action: 'setRadius', payload: 20 },
      { label: 'Signal → Emerald', action: 'setSwatch', payload: 'emerald' },
      { label: 'Toggle Snap', action: 'toggleSnap' },
    ],
    reactCode: `<ScrubPanel
  defaultTension={72}
  defaultRadius={14}
  defaultSwatch="cobalt"
/>`,
  },
  {
    id: 'slide-confirm',
    source: { symbol: 'SlideConfirm', module: 'components' },
    name: 'SlideConfirm',
    gesture: 'drag',
    gestureLabel: 'Drag · Slide to Confirm',
    caption: 'Slide to confirm or drag back to cancel.',
    summary: 'Drag the handle to the end and release to confirm. Slide back to cancel, or use Enter or Space from the keyboard.',
    agentActions: [
      { label: 'Commit Deploy', action: 'confirm' },
      { label: 'Reset Track', action: 'reset' },
    ],
    reactCode: `<SlideConfirm
  label="Slide to deploy production"
  confirmedLabel="Production deployed · v2.4.0"
/>`,
  },
  {
    id: 'dynamic-island',
    source: { symbol: 'DynamicIsland', module: 'components' },
    name: 'DynamicIsland',
    gesture: 'press',
    gestureLabel: 'Press · Expanding Status Pill',
    caption: 'Expand a compact status to see more detail.',
    summary: 'Status capsule that morphs between compact, active and expanded layouts.',
    agentActions: [
      { label: 'Mode: Compact', action: 'setMode', payload: 'compact' },
      { label: 'Mode: Active', action: 'setMode', payload: 'active' },
      { label: 'Mode: Expanded', action: 'setMode', payload: 'expanded' },
    ],
    reactCode: `<DynamicIsland defaultMode="active" />`,
  },
  {
    id: 'morph-card',
    source: { symbol: 'MorphCard', module: 'components' },
    name: 'MorphCard',
    gesture: 'press',
    gestureLabel: 'Press · Inline Expand',
    caption: 'Open a budget editor right in the summary.',
    summary: 'Summary row that expands in place into a budget editor without opening a modal.',
    agentActions: [
      { label: 'Expand Inline', action: 'open' },
      { label: 'Set Cap $5,000', action: 'setLimit', payload: 5000 },
      { label: 'Collapse', action: 'close' },
    ],
    reactCode: `<MorphCard defaultOpened={false} />`,
  },
  {
    id: 'metric-ribbon',
    source: { symbol: 'MetricRibbon', module: 'components' },
    name: 'MetricRibbon',
    gesture: 'hover',
    gestureLabel: 'Data · Metric Bars',
    caption: 'Inspect a month to see volume and change.',
    summary: 'Monthly volume bars with a rolling number readout and change badge on hover.',
    agentActions: [
      { label: 'Inspect Aug ($53.9k)', action: 'selectMonth', payload: 'Aug' },
      { label: 'Inspect Oct ($74.2k)', action: 'selectMonth', payload: 'Oct' },
      { label: 'Inspect Nov ($89.6k)', action: 'selectMonth', payload: 'Nov' },
    ],
    reactCode: `<MetricRibbon defaultMonth="Nov" />`,
  },
  {
    id: 'composer',
    demoId: 'ai-composer',
    source: { symbol: 'Composer', module: 'components-composer' },
    name: 'Composer',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Prompt Input',
    caption: 'Attach files, pick a model and edit a message.',
    summary: 'Attach context, choose a model, and edit or recall a sent message. Drafts and files stay on this page.',
    agentActions: [
      { label: 'Cycle Model', action: 'cycleModel' },
      {
        label: 'Fill sample prompt',
        action: 'type',
        payload: 'Turn the checkout modal into an inline card',
      },
      { label: 'Dispatch Prompt', action: 'submit' },
    ],
    reactCode: ComposerExample,
  },
  {
    id: 'thinking-morph',
    source: { symbol: 'ThinkingMorph', module: 'components' },
    name: 'ThinkingMorph',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Reasoning Trace',
    caption: 'Follow reasoning steps through to the result.',
    summary: 'Open the steps, check the status of each task and replay the run without losing keyboard focus.',
    agentActions: [
      { label: 'Show steps', action: 'setExpanded', payload: true },
      { label: 'Check contrast', action: 'setStep', payload: 0 },
      { label: 'Apply spacing', action: 'setStep', payload: 1 },
      { label: 'Complete checks', action: 'setStep', payload: 2 },
      { label: 'Hide steps', action: 'setExpanded', payload: false },
    ],
    reactCode: `<ThinkingMorph defaultStep={2} />`,
  },
  {
    id: 'command-palette',
    source: { symbol: 'CommandPalette', module: 'components' },
    name: 'CommandPalette',
    gesture: 'hover',
    gestureLabel: 'Overlays · Command Menu',
    caption: 'Find a command by name and undo it.',
    summary: 'Searchable command menu with grouped commands, shortcut hints, keyboard navigation and undo.',
    agentActions: [
      { label: 'Filter "Audio"', action: 'search', payload: 'Audio' },
      { label: 'Clear Filter', action: 'search', payload: '' },
      { label: 'Execute Highlighted', action: 'execute' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { CommandPalette } from '@tokenroll/juice';

const commands = [
  { id: 'open-project', group: 'Navigation', label: 'Open project…', shortcut: 'G P' },
  { id: 'deployments', group: 'Navigation', label: 'View deployments', shortcut: 'G D' },
  { id: 'new-env', group: 'Actions', label: 'Create environment', keywords: ['staging', 'preview'] },
  { id: 'invite', group: 'Workspace', label: 'Invite teammate' },
];

export default function Example() {
  return (
    <CommandPalette
      items={commands}
      onExecute={(commandId) => console.log('run', commandId)}
    />
  );
}`,
  },
  {
    id: 'toast-stack',
    source: { symbol: 'ToastStack', module: 'components-toasts' },
    name: 'ToastStack',
    gesture: 'press',
    gestureLabel: 'Feedback · Toasts',
    caption: 'Review notices, undo actions or swipe to close.',
    summary: 'Expand notifications, restore a draft, or swipe away a notice.',
    agentActions: [
      { label: 'Add notification', action: 'pushToast' },
      { label: 'Expand stack', action: 'setExpanded', payload: true },
      { label: 'Collapse Stack', action: 'setExpanded', payload: false },
      { label: 'Undo Latest', action: 'undoTop' },
    ],
    reactCode: ToastStackExample,
  },
  {
    id: 'split-compare',
    source: { symbol: 'SplitCompare', module: 'components' },
    name: 'SplitCompare',
    gesture: 'drag',
    gestureLabel: 'Drag · Before / After',
    caption: 'Drag the divider to compare two designs.',
    summary: 'Draggable before-and-after slider for comparing two versions of a design.',
    agentActions: [
      { label: 'Reveal 25%', action: 'setSplit', payload: 25 },
      { label: 'Center 50%', action: 'setSplit', payload: 50 },
      { label: 'Reveal 80%', action: 'setSplit', payload: 80 },
    ],
    reactCode: `<SplitCompare defaultSplit={54} />`,
  },
  {
    id: 'rolling-number',
    demoId: 'rolling-odometer',
    source: { symbol: 'RollingNumber', module: 'components' },
    name: 'RollingNumber',
    gesture: 'press',
    gestureLabel: 'Data · Rolling Number',
    caption: 'Watch individual digits change as totals update.',
    summary: 'Per-digit rolling number for live metrics such as revenue or counters.',
    agentActions: [
      {label:'Add order',action:'adjust',payload:4800},
      {label:'Issue refund',action:'adjust',payload:-1250},
      {label:'Reset revenue',action:'reset'},
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, RollingNumber } from '@tokenroll/juice';

export default function Example() {
  const [revenue, setRevenue] = useState(148920);

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <strong style={{ fontSize: 28 }}>
        <RollingNumber value={revenue} prefix="$" />
      </strong>
      <Button size="sm" variant="secondary" onClick={() => setRevenue((v) => v + 4800)}>
        Add order
      </Button>
    </div>
  );
}`,
  },
  {
    id: 'otp-field',
    source: { symbol: 'OtpField', module: 'components-extended' },
    name: 'OtpField',
    gesture: 'hover',
    gestureLabel: 'Forms · One-Time Code',
    caption: 'Type or paste a six-digit code.',
    summary: 'Six-digit verification code input with auto-advance, backspace navigation and paste support.',
    agentActions: [
      { label: 'Paste 428-910', action: 'fill', payload: '428910' },
      { label: 'Clear Slots', action: 'clear' },
    ],
    reactCode: `<OtpField defaultCode="4289" />`,
  },
  {
    id: 'pass-strength',
    source: { symbol: 'PassStrength', module: 'components-extended' },
    name: 'PassStrength',
    gesture: 'press',
    gestureLabel: 'Forms · Password Strength',
    caption: 'Check a password against each requirement.',
    summary: 'Password field with reveal toggle, a four-step strength meter and rule checklist.',
    agentActions: [
      { label: 'Show / hide password', action: 'toggleReveal' },
      { label: 'Weak Password', action: 'setPassword', payload: 'short' },
      { label: 'Vault Password', action: 'setPassword', payload: 'Juice#Craft2026!' },
    ],
    reactCode: `<PassStrength defaultValue="correct-horse-battery" />`,
  },
  {
    id: 'time-slot-picker',
    source: { symbol: 'TimeSlotPicker', module: 'components-extended' },
    name: 'TimeSlotPicker',
    gesture: 'press',
    gestureLabel: 'Forms · Booking Slots',
    caption: 'Book a time or reschedule it.',
    summary: 'Pick a date and time slot for a booking, then confirm or reschedule in one tap.',
    agentActions: [
      { label: 'Select Thu 21', action: 'selectDay', payload: 'thu' },
      { label: 'Select 16:30 PST', action: 'selectSlot', payload: '16:30' },
      { label: 'Confirm Booking', action: 'book' },
    ],
    reactCode: `<TimeSlotPicker defaultDay="wed" defaultSlot="14:00" />`,
  },
  {
    id: 'radial-dial',
    source: { symbol: 'RadialDial', module: 'components-extended' },
    name: 'RadialDial',
    gesture: 'drag',
    gestureLabel: 'Drag · Rotary Dial',
    caption: 'Drag the dial or step with the arrow keys.',
    summary: '270° dial with drag and keyboard steps, colored zones and a live value readout.',
    agentActions: [
      { label: 'Optimal (32%)', action: 'setValue', payload: 32 },
      { label: 'Elevated (68%)', action: 'setValue', payload: 68 },
      { label: 'Critical (92%)', action: 'setValue', payload: 92 },
    ],
    reactCode: `<RadialDial defaultValue={68} />`,
  },
  {
    id: 'swipe-card',
    source: { symbol: 'SwipeCard', module: 'components-swipe' },
    name: 'SwipeCard',
    gesture: 'drag',
    gestureLabel: 'Swipe · Row Actions',
    caption: 'Swipe to reveal actions, then approve or archive.',
    summary: 'Swipe in either direction or use the keyboard to reveal row actions. Approve or archive locally, then undo.',
    agentActions: [
      { label: 'Reveal actions', action: 'peekApprove' },
      { label: 'Approve first', action: 'approveFirst' },
      { label: 'Reset Rows', action: 'reset' },
    ],
    reactCode: SwipeCardExample,
  },
  {
    id: 'selection-toolbar',
    source: { symbol: 'SelectionToolbar', module: 'components-extended' },
    name: 'SelectionToolbar',
    gesture: 'press',
    gestureLabel: 'Press · Floating Toolbar',
    caption: 'Format a selection or ask AI to rewrite it.',
    summary: 'Floating text toolbar that switches between formatting controls and AI rewrite options.',
    agentActions: [
      { label: 'Toggle Code Style', action: 'toggleFormat', payload: 'code' },
      { label: 'Morph to AI Rewrite', action: 'openAi' },
      { label: 'Apply AI Tighten', action: 'applyAiPolish' },
    ],
    reactCode: `<SelectionToolbar />`,
  },
  {
    id: 'data-grid',
    source: { symbol: 'DataGrid', module: 'components-extended' },
    name: 'DataGrid',
    gesture: 'workspace',
    gestureLabel: 'Data · Editable Table',
    caption: 'Edit values and act on several rows at once.',
    summary: 'Dense table with row selection, click-to-edit numeric cells and bulk actions.',
    agentActions: [
      { label: 'Edit Row 2 Quota', action: 'editSecondRow' },
      { label: 'Commit 980 RPS', action: 'commitSecondRow' },
      { label: 'Batch +200 RPS', action: 'boostSelected' },
    ],
    reactCode: `<DataGrid />`,
  },
  {
    id: 'tree-explorer',
    source: { symbol: 'TreeExplorer', module: 'components-extended' },
    name: 'TreeExplorer',
    gesture: 'workspace',
    gestureLabel: 'Data · File Tree',
    caption: 'Browse files and spot changed lines.',
    summary: 'Collapsible file tree with active file selection and changed-line badges.',
    agentActions: [
      { label: 'Select behaviors.tsx', action: 'selectFile', payload: 'behaviors.tsx' },
      { label: 'Select sound.ts', action: 'selectFile', payload: 'sound.ts' },
      { label: 'Toggle src/ Folder', action: 'toggleFolder', payload: 'src' },
    ],
    reactCode: `<TreeExplorer />`,
  },
  {
    id: 'resizable-split',
    source: { symbol: 'ResizableSplit', module: 'components-extended' },
    name: 'ResizableSplit',
    gesture: 'drag',
    gestureLabel: 'Layout · Resizable Panes',
    caption: 'Drag the divider or reset it with a double click.',
    summary: 'Two-pane layout with a draggable divider, arrow-key resizing and double-click reset.',
    agentActions: [
      { label: 'Sidebar 28%', action: 'setRatio', payload: 28 },
      { label: 'Reset 50/50', action: 'reset50' },
      { label: 'Wide Nav 64%', action: 'setRatio', payload: 64 },
    ],
    reactCode: `<ResizableSplit defaultRatio={42} />`,
  },
  {
    id: 'filter-bar',
    source: { symbol: 'FilterBar', module: 'components-extended' },
    name: 'FilterBar',
    gesture: 'workspace',
    gestureLabel: 'Data · Filter Bar',
    caption: 'Change a filter and see how many items match.',
    summary: 'Query filter tokens whose operators cycle on click, with live match counts.',
    agentActions: [
      { label: 'Cycle Status', action: 'cycleStatus' },
      { label: 'Cycle p99 Latency', action: 'cycleLatency' },
      { label: 'Toggle Region Token', action: 'toggleRegion' },
    ],
    reactCode: `<FilterBar />`,
  },
  {
    id: 'drawer-sheet',
    source: { symbol: 'DrawerSheet', module: 'components-extended' },
    name: 'DrawerSheet',
    gesture: 'workspace',
    gestureLabel: 'Overlays · Bottom Sheet',
    caption: 'Open a bottom sheet and drag it down to close.',
    summary: 'Bottom sheet that slides over the page and can be dragged down to dismiss.',
    agentActions: [
      { label: 'Open Rollback Sheet', action: 'open' },
      { label: 'Dismiss Sheet', action: 'close' },
    ],
    reactCode: `<DrawerSheet defaultOpen={false} />`,
  },
  {
    id: 'tabs-morph',
    source: { symbol: 'TabsMorph', module: 'components-extended' },
    name: 'TabsMorph',
    gesture: 'workspace',
    gestureLabel: 'Layout · Tabs',
    caption: 'Switch panels without a jump in height.',
    summary: 'Tabs with arrow-key navigation and height-stable panels.',
    agentActions: [
      { label: 'Tab: Overview', action: 'setTab', payload: 'overview' },
      { label: 'Tab: Bindings', action: 'setTab', payload: 'bindings' },
      { label: 'Tab: Logs', action: 'setTab', payload: 'logs' },
    ],
    reactCode: `<TabsMorph />`,
  },
  {
    id: 'audio-wave-trim',
    source: { symbol: 'AudioWaveTrim', module: 'components-extended' },
    name: 'AudioWaveTrim',
    gesture: 'ai',
    gestureLabel: 'Media · Audio Trim',
    caption: 'Trim a loop and play the selected audio.',
    summary: 'Drag either handle or use the arrow keys to trim a sample loop. Play the selection, then unmute to hear it.',
    agentActions: [
      { label: 'Tighten Trim (5.6s→12.8s)', action: 'tightenTrim' },
      { label: 'Play or stop preview', action: 'togglePreview' },
      { label: 'Reset selection', action: 'resetTrim' },
    ],
    reactCode: `<AudioWaveTrim />`,
  },
  {
    id: 'code-diff-reveal',
    source: { symbol: 'CodeDiffReveal', module: 'components-extended' },
    name: 'CodeDiffReveal',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Code Diff',
    caption: 'Review a patch, apply it or undo the change.',
    summary: 'Suggested code change shown as a diff that collapses into the applied result, with Undo.',
    agentActions: [
      { label: 'Apply AI Patch', action: 'apply' },
      { label: 'Revert to Diff', action: 'revert' },
    ],
    reactCode: `<CodeDiffReveal defaultApplied={false} />`,
  },
  {
    id: 'skeleton-morph',
    source: { symbol: 'SkeletonMorph', module: 'components-extended' },
    name: 'SkeletonMorph',
    gesture: 'ai',
    gestureLabel: 'Feedback · Loading Skeleton',
    caption: 'Keep the card layout steady as content loads.',
    summary: 'Loading skeleton shaped like the final card that fades into real content.',
    agentActions: [
      { label: 'Show Loading Shimmer', action: 'setLoading', payload: true },
      { label: 'Resolve Loaded Card', action: 'setLoading', payload: false },
    ],
    reactCode: `<SkeletonMorph defaultLoading={false} />`,
  },
  {
    id: 'transfer-list',
    source: { symbol: 'TransferList', module: 'components-extended' },
    name: 'TransferList',
    gesture: 'workspace',
    gestureLabel: 'Data · Transfer List',
    caption: 'Move items between two lists.',
    summary: 'Move items between Available and Active lists with a live count.',
    agentActions: [
      { label: 'Toggle Postgres', action: 'toggleSource', payload: 'Postgres' },
      { label: 'Connect All Sources', action: 'connectAll' },
    ],
    reactCode: `<TransferList />`,
  },

  // ── 7. RADIX PRIMITIVES (8 Blocks) ────────────────────────────
  {
    id: 'context-menu-kit',
    source: { symbol: 'ContextMenuKit', module: 'components-radix-primitives' },
    name: 'ContextMenuKit',
    gesture: 'foundation',
    gestureLabel: 'Menus · Right-Click Menu',
    caption: 'Right-click to open actions for an item.',
    summary: 'Right-click context menu with checkbox items, a radio group, typeahead and a destructive action.',
    agentActions: [
      { label: 'Open Context Menu', action: 'openContextMenu' },
      { label: 'Toggle Grid Overlay', action: 'toggleGrid' },
      { label: 'Set Zoom 200%', action: 'setZoomLevel', payload: '200%' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { ContextMenu } from '@tokenroll/juice';

export default function Example() {
  const [showRulers, setShowRulers] = useState(true);

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger>
        <div style={{ padding: 32, border: '1px dashed currentColor', borderRadius: 12 }}>
          Right-click this canvas
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => console.log('copy')}>
            Copy
            <ContextMenu.Shortcut>⌘C</ContextMenu.Shortcut>
          </ContextMenu.Item>
          <ContextMenu.CheckboxItem checked={showRulers} onCheckedChange={setShowRulers}>
            Show rulers
          </ContextMenu.CheckboxItem>
          <ContextMenu.Separator />
          <ContextMenu.Item tone="danger" onSelect={() => console.log('delete')}>
            Delete
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}`,
  },
  {
    id: 'menubar-kit',
    source: { symbol: 'MenubarKit', module: 'components-radix-primitives' },
    name: 'MenubarKit',
    gesture: 'foundation',
    gestureLabel: 'Menus · App Menubar',
    caption: 'Use the arrow keys to move between menus.',
    summary: 'Desktop-style menubar (File, Edit, View) with arrow-key switching and shortcut hints.',
    agentActions: [
      { label: 'Open File Menu', action: 'openMenu', payload: 'File' },
      { label: 'Toggle Rulers', action: 'runCommand', payload: 'toggle-rulers' },
      { label: 'New Window (⌘N)', action: 'runCommand', payload: 'new-window' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Menubar } from '@tokenroll/juice';

const menus = [
  {
    value: 'file',
    label: 'File',
    items: [
      { id: 'new', label: 'New file', shortcut: '⌘N', onSelect: () => console.log('new') },
      { id: 'open', label: 'Open…', shortcut: '⌘O', onSelect: () => console.log('open') },
      { separator: true as const },
      { id: 'close', label: 'Close window', shortcut: '⌘W', onSelect: () => console.log('close') },
    ],
  },
  {
    value: 'edit',
    label: 'Edit',
    items: [
      { id: 'undo', label: 'Undo', shortcut: '⌘Z', onSelect: () => console.log('undo') },
      { id: 'redo', label: 'Redo', shortcut: '⇧⌘Z', onSelect: () => console.log('redo') },
    ],
  },
];

export default function Example() {
  return <Menubar label="Editor" menus={menus} />;
}`,
  },
  {
    id: 'navigation-menu-kit',
    source: { symbol: 'NavigationMenuKit', module: 'components-radix-primitives' },
    name: 'NavigationMenuKit',
    gesture: 'foundation',
    gestureLabel: 'Navigation · Site Menu',
    caption: 'Explore grouped links in a dropdown.',
    summary: 'Top navigation with dropdown panels of rich links.',
    agentActions: [
      { label: 'Open Primitives', action: 'selectSection', payload: 'Primitives' },
      { label: 'Open Patterns', action: 'selectSection', payload: 'Patterns' },
      { label: 'Collapse Viewport', action: 'selectSection', payload: null },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { NavigationMenu } from '@tokenroll/juice';

const sections = [
  {
    value: 'product',
    label: 'Product',
    children: (
      <ul>
        <li><a href="/deployments">Deployments</a></li>
        <li><a href="/analytics">Analytics</a></li>
      </ul>
    ),
  },
  {
    value: 'docs',
    label: 'Docs',
    children: (
      <ul>
        <li><a href="/docs/start">Getting started</a></li>
        <li><a href="/docs/api">API reference</a></li>
      </ul>
    ),
  },
];

export default function Example() {
  return <NavigationMenu label="Main" sections={sections} />;
}`,
  },
  {
    id: 'toggle-toolbar-kit',
    source: { symbol: 'ToggleToolbarKit', module: 'components-radix-primitives' },
    name: 'ToggleToolbarKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Toolbar & Toggles',
    caption: 'Toggle formatting, alignment and pinning.',
    summary: 'Accessible toolbar combining formatting toggles, an alignment group and a pin toggle.',
    agentActions: [
      { label: 'Toggle Code Style', action: 'toggleStyle', payload: 'code' },
      { label: 'Align Center', action: 'setAlign', payload: 'center' },
      { label: 'Toggle Pin Toolbar', action: 'togglePin' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Toggle, ToggleGroup, ToggleGroupItem, Toolbar } from '@tokenroll/juice';

export default function Example() {
  const [align, setAlign] = useState('left');

  return (
    <Toolbar label="Text formatting">
      <ToggleGroup type="multiple" label="Style" defaultValue={['bold']}>
        <ToggleGroupItem value="bold" aria-label="Bold">B</ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">I</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="single" label="Alignment" value={align} onValueChange={setAlign}>
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
        <ToggleGroupItem value="center">Center</ToggleGroupItem>
      </ToggleGroup>
      <Toggle aria-label="Pin toolbar">Pin</Toggle>
    </Toolbar>
  );
}`,
  },
  {
    id: 'scroll-area-kit',
    source: { symbol: 'ScrollAreaKit', module: 'components-radix-primitives' },
    name: 'ScrollAreaKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Scroll Area',
    caption: 'Scroll a list and track your position.',
    summary: 'Scroll container with a custom scrollbar, edge fade masks and scroll progress.',
    agentActions: [
      { label: 'Jump to Top', action: 'scrollToPos', payload: 'top' },
      { label: 'Jump to 50%', action: 'scrollToPos', payload: 'mid' },
      { label: 'Jump to Bottom', action: 'scrollToPos', payload: 'bottom' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { ScrollArea } from '@tokenroll/juice';

const releases = Array.from({ length: 20 }, (_, i) => 'Release v2.' + (20 - i) + '.0');

export default function Example() {
  return (
    <ScrollArea label="Release history" style={{ height: 200 }}>
      <ul>
        {releases.map((release) => (
          <li key={release}>{release}</li>
        ))}
      </ul>
    </ScrollArea>
  );
}`,
  },
  {
    id: 'aspect-ratio-kit',
    source: { symbol: 'AspectRatioKit', module: 'components-radix-primitives' },
    name: 'AspectRatioKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Aspect Ratio',
    caption: 'Preview the same media at different ratios.',
    summary: 'Media frame that keeps 16:9, 4:3, 1:1 or 9:16 proportions at any width.',
    agentActions: [
      { label: '16:9 Widescreen', action: 'setRatio', payload: '16:9' },
      { label: '1:1 Square', action: 'setRatio', payload: '1:1' },
      { label: '9:16 Vertical', action: 'setRatio', payload: '9:16' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { AspectRatio } from '@tokenroll/juice';

export default function Example() {
  return (
    <AspectRatio ratio={16 / 9} style={{ maxWidth: 480, borderRadius: 12 }}>
      <div style={{
        display: 'grid',
        placeItems: 'center',
        height: '100%',
        background: 'var(--juice-w6)',
      }}>
        16:9 preview
      </div>
    </AspectRatio>
  );
}`,
  },
  {
    id: 'alert-dialog-kit',
    source: { symbol: 'AlertDialogKit', module: 'components-radix-primitives' },
    name: 'AlertDialogKit',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Alert Dialog',
    caption: 'Confirm or cancel a destructive action.',
    summary: 'Confirmation dialog for destructive actions that requires an explicit Cancel or Confirm.',
    agentActions: [
      { label: 'Open Revoke Alert', action: 'openAlert' },
      { label: 'Confirm Revocation', action: 'confirmRevoke' },
      { label: 'Cancel Alert', action: 'cancelAlert' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { AlertDialog } from '@tokenroll/juice';

export default function Example() {
  return (
    <AlertDialog
      trigger={<button type="button">Revoke token</button>}
      title="Revoke this API token?"
      description="Apps using this token will stop working immediately."
      actionLabel="Revoke"
      action={() => console.log('revoked')}
    />
  );
}`,
  },
  {
    id: 'collapsible-range-kit',
    source: { symbol: 'CollapsibleRangeKit', module: 'components-radix-primitives' },
    name: 'CollapsibleRangeKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Range & Collapsible',
    caption: 'Set upper and lower limits with two handles.',
    summary: 'Two-thumb range slider for min/max values, inside a collapsible advanced section.',
    agentActions: [
      { label: 'Set Band 20–75ms', action: 'setRange', payload: [20, 75] },
      { label: 'Toggle Threshold Drawer', action: 'toggleCollapsible' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Collapsible, DualRangeSlider } from '@tokenroll/juice';

export default function Example() {
  const [latency, setLatency] = useState<[number, number]>([120, 480]);

  return (
    <Collapsible trigger="Advanced filters">
      <DualRangeSlider
        min={0}
        max={1000}
        step={10}
        value={latency}
        onValueChange={setLatency}
        thumbLabels={['Minimum latency', 'Maximum latency']}
        formatValue={(ms) => ms + ' ms'}
      />
    </Collapsible>
  );
}`,
  },

  // ── 8. BASE UI COMPOUND PRIMITIVES (6 Blocks) ─────────────────
  {
    id: 'fieldset-form-kit',
    source: { symbol: 'FieldsetFormKit', module: 'components-base-ui' },
    name: 'FieldsetFormKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Validated Form',
    caption: 'Fix a field using the error beside it.',
    summary: 'Form fields with labels, descriptions and server-side error messages.',
    agentActions: [
      { label: 'Validate & Submit', action: 'submitValid' },
      { label: 'Inject Server Error', action: 'injectError' },
      { label: 'Clear Errors', action: 'clearErrors' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, Field, Fieldset, Form } from '@tokenroll/juice';

export default function Example() {
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  return (
    <Form
      errors={errors}
      onClearErrors={setErrors}
      onSubmit={(event) => {
        event.preventDefault();
        setErrors({ email: 'This email is already invited.' });
      }}
    >
      <Fieldset.Root>
        <Fieldset.Legend>Invite teammate</Fieldset.Legend>
        <Field.Root name="email">
          <Field.Label>Email</Field.Label>
          <Field.Control type="email" required />
          <Field.Description>We will send an invite link.</Field.Description>
          <Field.Error />
        </Field.Root>
      </Fieldset.Root>
      <Button type="submit">Send invite</Button>
    </Form>
  );
}`,
  },
  {
    id: 'autocomplete-kit',
    source: { symbol: 'AutocompleteKit', module: 'components-base-ui' },
    name: 'AutocompleteKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Autocomplete',
    caption: 'Choose a suggestion or type a custom value.',
    summary: 'Free-text input with suggestions; accepts custom values not in the list.',
    agentActions: [
      { label: 'Type Cache-Control', action: 'setInput', payload: 'Cache-Control' },
      { label: 'Accept HSTS Preset', action: 'acceptSuggestion', payload: 'Strict-Transport-Security' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Autocomplete } from '@tokenroll/juice';

const suggestions = [
  { value: 'checkout-service', category: 'Services' },
  { value: 'billing-worker', category: 'Services' },
  { value: 'payments-db', category: 'Databases' },
];

export default function Example() {
  const [query, setQuery] = useState('');

  return (
    <Autocomplete
      label="Service"
      placeholder="Search or type a new name"
      suggestions={suggestions}
      value={query}
      onValueChange={setQuery}
      onAccept={(value) => console.log('selected', value)}
    />
  );
}`,
  },
  {
    id: 'checkbox-group-kit',
    source: { symbol: 'CheckboxGroupKit', module: 'components-base-ui' },
    name: 'CheckboxGroupKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Checkbox Group',
    caption: 'Select all, none or a few options.',
    summary: 'Checkbox group with a "Select all" parent that shows a mixed state.',
    agentActions: [
      { label: 'Toggle Select All', action: 'toggleParent' },
      { label: 'Toggle Write Scope', action: 'togglePermission', payload: 'write' },
      { label: 'Select Partial Subset', action: 'selectSubset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { CheckboxGroup } from '@tokenroll/juice';

const permissions = ['read', 'write', 'deploy'];

export default function Example() {
  const [granted, setGranted] = useState<string[]>(['read']);

  return (
    <CheckboxGroup.Root
      label="Permissions"
      allValues={permissions}
      value={granted}
      onValueChange={setGranted}
    >
      <CheckboxGroup.Parent label="All permissions" />
      <CheckboxGroup.Item value="read" description="View projects and logs" />
      <CheckboxGroup.Item value="write" description="Edit settings" />
      <CheckboxGroup.Item value="deploy" description="Ship to production" />
    </CheckboxGroup.Root>
  );
}`,
  },
  {
    id: 'number-scrub-field-kit',
    source: { symbol: 'NumberScrubFieldKit', module: 'components-base-ui' },
    name: 'NumberScrubFieldKit',
    gesture: 'drag',
    gestureLabel: 'Forms · Scrub Number',
    caption: 'Drag a field label to tune its number.',
    summary: 'Number field you can adjust by dragging its label (Shift ×10, Alt ×0.1).',
    agentActions: [
      { label: 'Set 120 FPS', action: 'setFps', payload: 120 },
      { label: 'Set 60 FPS', action: 'setFps', payload: 60 },
      { label: 'Set Damping 0.85', action: 'setDamping', payload: 0.85 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { ScrubNumberField } from '@tokenroll/juice';

export default function Example() {
  const [opacity, setOpacity] = useState(80);

  return (
    <ScrubNumberField.Root value={opacity} onValueChange={setOpacity} min={0} max={100} suffix="%">
      <ScrubNumberField.ScrubArea label="Opacity">
        <ScrubNumberField.Group label="Opacity" />
      </ScrubNumberField.ScrubArea>
    </ScrubNumberField.Root>
  );
}`,
  },
  {
    id: 'meter-progress-kit',
    source: { symbol: 'MeterProgressKit', module: 'components-base-ui' },
    name: 'MeterProgressKit',
    gesture: 'foundation',
    gestureLabel: 'Feedback · Meter & Progress',
    caption: 'Compare a usage limit with task progress.',
    summary: 'Threshold-aware meter next to determinate and indeterminate progress bars.',
    agentActions: [
      { label: 'Spike Meter to 92%', action: 'setMeterLoad', payload: 92 },
      { label: 'Indeterminate Progress', action: 'setProgressVal', payload: 'indeterminate' },
      { label: 'Complete Progress 100%', action: 'setProgressVal', payload: 100 },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Meter, Progress } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Meter label="Disk usage" value={72} valueLabel="72 GB of 100 GB" />
      <Progress label="Uploading assets" value={45} />
      <Progress label="Building" value={null} />
    </div>
  );
}`,
  },
  {
    id: 'preview-card-kit',
    source: { symbol: 'PreviewCardKit', module: 'components-base-ui' },
    name: 'PreviewCardKit',
    gesture: 'hover',
    gestureLabel: 'Overlays · Link Preview',
    caption: 'Hover or focus a link to preview it.',
    summary: 'Hover or focus a link to see a preview card, with delays that prevent flicker.',
    agentActions: [
      { label: 'Preview @juice-ui/react', action: 'previewTarget', payload: '@juice-ui/react' },
      { label: 'Preview @juice-ui/vue', action: 'previewTarget', payload: '@juice-ui/vue' },
      { label: 'Preview joplo-core', action: 'previewTarget', payload: 'joplo-core' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { PreviewCard } from '@tokenroll/juice';

export default function Example() {
  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger href="https://github.com/TokenRollAI/juice">TokenRollAI/juice</PreviewCard.Trigger>
      <PreviewCard.Popup>
        <strong>TokenRollAI/juice</strong>
        <p>Tactile React and Vue components.</p>
      </PreviewCard.Popup>
    </PreviewCard.Root>
  );
}`,
  },

  // ── 9. PORTAL, FLOATING & STUDIO PRIMITIVES (6 Blocks) ────────
  {
    id: 'floating-popover-kit',
    source: { symbol: 'FloatingPopoverKit', module: 'components-portal-floating' },
    name: 'FloatingPopoverKit',
    gesture: 'workspace',
    gestureLabel: 'Overlays · Floating Popover',
    caption: 'Keep a popover in view near the screen edge.',
    summary: 'Anchored popover that flips to stay on screen and returns focus on close.',
    agentActions: [
      { label: 'Open Floating Popover', action: 'openPopover' },
      { label: 'Flip to Top', action: 'setPlacement', payload: 'top' },
      { label: 'Close Popover', action: 'closePopover' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, FloatingPopover } from '@tokenroll/juice';

export default function Example() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button ref={setAnchor} variant="secondary" onClick={() => setOpen(!open)}>
        Filters
      </Button>
      <FloatingPopover open={open} anchor={anchor} onClose={() => setOpen(false)} placement="bottom-start">
        <p>Only show failed deployments</p>
      </FloatingPopover>
    </>
  );
}`,
  },
  {
    id: 'hover-preview-list',
    source: { symbol: 'HoverPreviewList', module: 'components-portal-floating' },
    name: 'HoverPreviewList',
    gesture: 'hover',
    gestureLabel: 'Overlays · Hover Preview',
    caption: 'Preview a choice before committing to it.',
    summary: 'Option list that previews each choice on hover and reverts unless you commit.',
    agentActions: [
      { label: 'Hover Preview Queue', action: 'previewOption', payload: 'queue' },
      { label: 'Commit Stream Worker', action: 'selectOption', payload: 'worker' },
    ],
    reactCode: `<HoverPreviewList />`,
  },
  {
    id: 'breadcrumb-dropdown-bar',
    source: { symbol: 'BreadcrumbDropdownBar', module: 'components-portal-floating' },
    name: 'BreadcrumbDropdownBar',
    gesture: 'workspace',
    gestureLabel: 'Navigation · Breadcrumb Switcher',
    caption: 'Switch to a sibling page from the path.',
    summary: 'Breadcrumb bar where each segment opens a list of sibling pages.',
    agentActions: [
      { label: 'Toggle Project Menu', action: 'toggleMenu' },
      { label: 'Switch to juice-ui', action: 'selectProject', payload: 'juice-ui' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { BreadcrumbSelect } from '@tokenroll/juice';

const projects = ['billing-api', 'checkout-web', 'search-worker'];

export default function Example() {
  const [project, setProject] = useState('billing-api');
  const [open, setOpen] = useState(false);

  return (
    <BreadcrumbSelect
      label="Switch project"
      value={project}
      options={projects}
      onChange={setProject}
      open={open}
      onOpenChange={setOpen}
    />
  );
}`,
  },
  {
    id: 'adaptive-toolbar-kit',
    source: { symbol: 'AdaptiveToolbarKit', module: 'components-portal-floating' },
    name: 'AdaptiveToolbarKit',
    gesture: 'workspace',
    gestureLabel: 'Layout · Responsive Toolbar',
    caption: 'Keep frequent actions visible as space shrinks.',
    summary: 'Toolbar that collapses lower-priority actions into icons or an overflow menu as space shrinks.',
    agentActions: [
      { label: 'Compact Width (190px)', action: 'setToolbarWidth', payload: 190 },
      { label: 'Full Width (288px)', action: 'setToolbarWidth', payload: 288 },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { AdaptiveToolbar } from '@tokenroll/juice';

const actions = [
  { id: 'share', label: 'Share', priority: 3, onPress: () => console.log('share') },
  { id: 'duplicate', label: 'Duplicate', priority: 2, onPress: () => console.log('duplicate') },
  { id: 'export', label: 'Export', priority: 1, onPress: () => console.log('export') },
];

export default function Example() {
  return <AdaptiveToolbar label="Document actions" actions={actions} />;
}`,
  },
  {
    id: 'swatch-preview-matrix',
    source: { symbol: 'SwatchPreviewMatrix', module: 'components-portal-floating' },
    name: 'SwatchPreviewMatrix',
    gesture: 'hover',
    gestureLabel: 'Forms · Theme Swatches',
    caption: 'Preview theme colors before picking one.',
    summary: 'Theme swatch grid with live preview on hover and commit on click.',
    agentActions: [
      { label: 'Hover Preview Midnight', action: 'previewPalette', payload: 'midnight' },
      { label: 'Commit Blueprint', action: 'commitPalette', payload: 'blueprint' },
      { label: 'Rollback Preview', action: 'rollback' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { SwatchGridPicker } from '@tokenroll/juice';

const palettes = [
  { id: 'porcelain', label: 'Porcelain', colors: ['#fcfcfa', '#1a1a18', '#ff5817'] as const },
  { id: 'night', label: 'Night', colors: ['#141413', '#f5f4ef', '#ff6a2b'] as const },
  { id: 'mint', label: 'Mint', colors: ['#effaf3', '#0f2a1a', '#2fbf5b'] as const },
];

export default function Example() {
  const [theme, setTheme] = useState('porcelain');
  const [preview, setPreview] = useState<string | null>(null);

  return (
    <SwatchGridPicker
      label="Theme"
      palettes={palettes}
      value={theme}
      preview={preview}
      onPreview={setPreview}
      onCommit={setTheme}
    />
  );
}`,
  },
  {
    id: 'floating-inspector-sheet',
    source: { symbol: 'FloatingInspectorSheet', module: 'components-portal-floating' },
    name: 'FloatingInspectorSheet',
    gesture: 'workspace',
    gestureLabel: 'Overlays · Inspector Panel',
    caption: 'Inspect a component and copy its source path.',
    summary: 'Side inspector panel showing a component source path, copy action and property checks.',
    agentActions: [
      { label: 'Inspect TokenButton', action: 'selectTarget', payload: 'TokenButton' },
      { label: 'Toggle Rule Filter', action: 'toggleRuleMode' },
      { label: 'Copy Source Path', action: 'copySource' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { InspectorSheet } from '@tokenroll/juice';

const rules = [
  { id: 'contrast', label: 'Text contrast', detail: '7.2:1 on card', status: 'verified' },
  { id: 'target', label: 'Touch target', detail: '40 × 40 px', status: 'verified' },
  { id: 'motion', label: 'Reduced motion', detail: 'Falls back to fade', status: 'provisional' },
];

export default function Example() {
  return (
    <InspectorSheet
      title="Checkout button"
      source="src/components/checkout/pay-button.tsx:42"
      rules={rules}
      onCopySource={() => console.log('copied')}
    />
  );
}`,
  },

  // ── 10. MEDIA, TIMELINE & WORKBENCH PRIMITIVES (6 Blocks) ─────
  {
    id: 'media-transport-dock',
    source: { symbol: 'MediaTransportDock', module: 'components-media-workbench' },
    name: 'MediaTransportDock',
    gesture: 'workspace',
    gestureLabel: 'Media · Playback Controls',
    caption: 'Play, step through or zoom into media.',
    summary: 'Playback bar with play/pause, previous/next step, speed and zoom controls.',
    agentActions: [
      { label: 'Play / Pause', action: 'togglePlay' },
      { label: 'Next Step', action: 'nextStep' },
      { label: 'Set 1.5x Speed', action: 'setSpeed', payload: '1.5x' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { MediaTransport } from '@tokenroll/juice';

export default function Example() {
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);

  return (
    <MediaTransport
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      onRestart={() => setStep(0)}
      onPrevious={() => setStep(Math.max(0, step - 1))}
      onNext={() => setStep(step + 1)}
      canGoBack={step > 0}
    />
  );
}`,
  },
  {
    id: 'idle-fullscreen-pill',
    source: { symbol: 'IdleFullscreenPill', module: 'components-media-workbench' },
    name: 'IdleFullscreenPill',
    gesture: 'hover',
    gestureLabel: 'Media · Auto-Hide Controls',
    caption: 'Reveal hidden controls with movement or focus.',
    summary: 'Presentation controls that fade out when idle and reappear on pointer move or focus.',
    agentActions: [
      { label: 'Simulate Pointer Idle', action: 'setIdle', payload: true },
      { label: 'Wake Transport Pill', action: 'setIdle', payload: false },
      { label: 'Next Scene Caption', action: 'nextCaption' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Button, IdleAutoHideBar } from '@tokenroll/juice';

export default function Example() {
  const [presenting, setPresenting] = useState(true);

  return (
    <IdleAutoHideBar idle={presenting} delay={2000}>
      <Button size="sm" variant="secondary" onClick={() => setPresenting(false)}>
        Exit presentation
      </Button>
    </IdleAutoHideBar>
  );
}`,
  },
  {
    id: 'draggable-snap-orb',
    source: { symbol: 'DraggableSnapOrb', module: 'components-media-workbench' },
    name: 'DraggableSnapOrb',
    gesture: 'drag',
    gestureLabel: 'Workspace · Floating Assistant',
    caption: 'Park a quick note button in any corner.',
    summary: 'Draggable floating button that snaps to the nearest corner and opens a quick note.',
    agentActions: [
      { label: 'Snap Top-Right', action: 'snapToCorner', payload: 'tr' },
      { label: 'Snap Bottom-Left', action: 'snapToCorner', payload: 'bl' },
      { label: 'Toggle Quick Popover', action: 'togglePopover' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { CornerSnapOrb } from '@tokenroll/juice';

export default function Example() {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: 'relative', height: 240 }}>
      <CornerSnapOrb
        aria-label="Open assistant"
        expanded={open}
        onActivate={() => setOpen(!open)}
        onSnap={(corner) => console.log('snapped to', corner)}
      >
        AI
      </CornerSnapOrb>
    </div>
  );
}`,
  },
  {
    id: 'background-task-menu',
    source: { symbol: 'BackgroundTaskMenu', module: 'components-media-workbench' },
    name: 'BackgroundTaskMenu',
    gesture: 'workspace',
    gestureLabel: 'Feedback · Background Jobs',
    caption: 'Follow a background task or cancel it.',
    summary: 'Header button with a progress ring that opens a background job panel with cancel.',
    agentActions: [
      { label: 'Start Export Task', action: 'startJob' },
      { label: 'Advance +25% Frame', action: 'advanceJob' },
      { label: 'Cancel Export', action: 'cancelJob' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { ProgressRing, TaskProgressCard } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <ProgressRing value={64} />
      <TaskProgressCard
        step="Exporting video · frame 384 of 600"
        value={64}
        onCancel={() => console.log('cancel export')}
      />
    </div>
  );
}`,
  },
  {
    id: 'copy-snippet-flash',
    source: { symbol: 'CopySnippetFlash', module: 'components-media-workbench' },
    name: 'CopySnippetFlash',
    gesture: 'press',
    gestureLabel: 'Feedback · Copy to Clipboard',
    caption: 'Copy a command and check whether it worked.',
    summary: 'Command and URL snippets with a copy button that confirms success or failure.',
    agentActions: [
      { label: 'Copy CLI Command', action: 'copyCommand' },
      { label: 'Copy Share URL', action: 'copyShareUrl' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { CopySnippet } from '@tokenroll/juice';

export default function Example() {
  return (
    <CopySnippet
      label="Install"
      code="pnpm add @tokenroll/juice"
      onCopyError={(error) => console.error(error)}
    />
  );
}`,
  },
  {
    id: 'masked-secret-manager',
    source: { symbol: 'MaskedSecretManager', module: 'components-media-workbench' },
    name: 'MaskedSecretManager',
    gesture: 'workspace',
    gestureLabel: 'Forms · API Keys',
    caption: 'Check a connection and replace a hidden key.',
    summary: 'API key manager with masked values, replace/remove actions and connection checks.',
    agentActions: [
      { label: 'Test OpenAI Key', action: 'testConnection', payload: 'OpenAI' },
      { label: 'Rotate Anthropic Key', action: 'saveKey', payload: { provider: 'Anthropic', rawKey: 'sk-ant-api03-7742' } },
      { label: 'Remove Cloudflare Key', action: 'removeKey', payload: 'Cloudflare' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { MaskedSecretInput } from '@tokenroll/juice';

export default function Example() {
  return (
    <MaskedSecretInput
      label="Stripe secret key"
      onSave={(secret) => console.log('save', secret.length, 'chars')}
    />
  );
}`,
  },
  // ═══════════════════════════════════════════════════════════════════════
  // Website Navigation, Layout, Calendar, Rich Content & Social (11 Blocks)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'site-header',
    source: { symbol: 'SiteHeader', module: 'components-web-blocks' },
    name: 'SiteHeader',
    gesture: 'foundation',
    gestureLabel: 'Website · Header',
    caption: 'Move between pages or open site search.',
    summary: 'Responsive site header with active link indicator, search, CTA and mobile menu.',
    agentActions: [
      { label: 'Navigate: Pricing', action: 'navigate', payload: 'pricing' },
      { label: 'Toggle Search', action: 'toggleSearch' },
      { label: 'Toggle Mobile Menu', action: 'toggleMenu' },
      { label: 'Trigger CTA', action: 'triggerCta' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { SiteHeader } from '@tokenroll/juice';

const links = [
  { id: 'product', label: 'Product', href: '/product' },
  { id: 'pricing', label: 'Pricing', href: '/pricing' },
  { id: 'docs', label: 'Docs', href: '/docs' },
];

export default function Example() {
  return (
    <SiteHeader
      brand="Acme"
      links={links}
      defaultActiveLink="product"
      ctaLabel="Start free trial"
      mode="bar"
      onNavigate={(linkId) => console.log('navigate', linkId)}
      onCtaClick={() => console.log('signup')}
    />
  );
}`,
  },
  {
    id: 'site-footer',
    source: { symbol: 'SiteFooter', module: 'components-web-blocks' },
    name: 'SiteFooter',
    gesture: 'foundation',
    gestureLabel: 'Website · Footer',
    caption: 'Check service status or join the mailing list.',
    summary: 'Multi-column footer with system status, link groups, newsletter signup and version.',
    agentActions: [
      { label: 'Subscribe Valid Email', action: 'subscribe', payload: 'dev@tokenroll.ai' },
      { label: 'Trigger Invalid Email', action: 'subscribe', payload: 'not-an-email' },
      { label: 'Reset Form', action: 'resetSubscription' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { SiteFooter } from '@tokenroll/juice';

const columns = [
  {
    title: 'Product',
    links: [
      { id: 'features', label: 'Features', href: '/features' },
      { id: 'pricing', label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Company',
    links: [
      { id: 'about', label: 'About', href: '/about' },
      { id: 'careers', label: 'Careers', href: '/careers' },
    ],
  },
];

export default function Example() {
  return (
    <SiteFooter
      brand="Acme"
      columns={columns}
      statusLabel="All systems operational"
      onSubscribe={(email) => console.log('subscribe', email)}
    />
  );
}`,
  },
  {
    id: 'calendar-range-picker',
    source: { symbol: 'CalendarRangePicker', module: 'components-web-blocks' },
    name: 'CalendarRangePicker',
    gesture: 'foundation',
    gestureLabel: 'Forms · Date Range Calendar',
    caption: 'Preview a date range or pick a preset.',
    summary: 'Month calendar for picking a date range, with hover preview, Today and quick presets.',
    agentActions: [
      { label: 'Preset: Last 7d', action: 'applyPreset', payload: '7d' },
      { label: 'Preset: Last 14d', action: 'applyPreset', payload: '14d' },
      { label: 'Next Month', action: 'nextMonth' },
      { label: 'Jump to Today', action: 'goToday' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { CalendarRangePicker, type DateRange } from '@tokenroll/juice';

export default function Example() {
  const [range, setRange] = useState<DateRange>({ start: '2026-12-14', end: '2026-12-18' });

  return <CalendarRangePicker value={range} onChange={setRange} />;
}`,
  },
  {
    id: 'multi-select',
    source: { symbol: 'MultiSelect', module: 'components-web-blocks' },
    name: 'MultiSelect',
    gesture: 'foundation',
    gestureLabel: 'Forms · Multi-Select',
    caption: 'Filter options and remove individual choices.',
    summary: 'Searchable multi-select with removable chips, Backspace removal and a selection count.',
    agentActions: [
      { label: 'Open Listbox', action: 'setOpen', payload: true },
      { label: 'Filter "edge"', action: 'setQuery', payload: 'edge' },
      { label: 'Clear Selection', action: 'clearAll' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { MultiSelect } from '@tokenroll/juice';

const regionOptions = [
  { value: 'iad', label: 'Washington, D.C.', meta: 'iad' },
  { value: 'fra', label: 'Frankfurt', meta: 'fra' },
  { value: 'nrt', label: 'Tokyo', meta: 'nrt' },
  { value: 'syd', label: 'Sydney', meta: 'syd' },
];

export default function Example() {
  const [regions, setRegions] = useState<string[]>(['iad', 'fra']);

  return (
    <MultiSelect
      label="Deploy regions"
      options={regionOptions}
      value={regions}
      onChange={setRegions}
    />
  );
}`,
  },
  {
    id: 'step-wizard',
    source: { symbol: 'StepWizard', module: 'components-web-blocks' },
    name: 'StepWizard',
    gesture: 'foundation',
    gestureLabel: 'Forms · Step Wizard',
    caption: 'Complete setup and review it before submitting.',
    summary: 'Three-step setup wizard with progress, per-step validation and a final review.',
    agentActions: [
      { label: 'Next Step', action: 'next' },
      { label: 'Previous Step', action: 'back' },
      { label: 'Complete Wizard', action: 'complete' },
      { label: 'Reset Wizard', action: 'reset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { StepWizard, type StepWizardData } from '@tokenroll/juice';

async function createWorkspace(data: StepWizardData) {
  await fetch('/api/workspaces', { method: 'POST', body: JSON.stringify(data) });
}

export default function Example() {
  return (
    <StepWizard
      title="Create workspace"
      defaultData={{ region: 'fra', environment: 'staging' }}
      onComplete={(data) => void createWorkspace(data)}
    />
  );
}`,
  },
  {
    id: 'carousel',
    source: { symbol: 'Carousel', module: 'components-web-blocks' },
    name: 'Carousel',
    gesture: 'drag',
    gestureLabel: 'Data · Carousel',
    caption: 'Swipe through slides or jump to one.',
    summary: 'Swipeable carousel with arrow controls, dot indicators and a slide counter.',
    agentActions: [
      { label: 'Next Slide', action: 'next' },
      { label: 'Previous Slide', action: 'prev' },
      { label: 'Jump to Slide 3', action: 'goTo', payload: 2 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Carousel, type CarouselSlide } from '@tokenroll/juice';

const slides: CarouselSlide[] = [
  {
    id: 'speed',
    indexLabel: '01',
    category: 'Performance',
    title: 'Faster builds',
    description: 'Incremental caching cut median build time in half.',
    metricLabel: 'Median build',
    metricValue: '38s',
    accent: 'signal',
    visual: 'wave',
  },
  {
    id: 'uptime',
    indexLabel: '02',
    category: 'Reliability',
    title: 'Multi-region failover',
    description: 'Traffic shifts to a healthy region in seconds.',
    metricLabel: 'Uptime',
    metricValue: '99.99%',
    accent: 'ok',
    visual: 'grid',
  },
];

export default function Example() {
  const [index, setIndex] = useState(0);

  return <Carousel label="Release highlights" slides={slides} index={index} onIndexChange={setIndex} />;
}`,
  },
  {
    id: 'rich-text-editor',
    source: { symbol: 'RichTextEditor', module: 'components-web-content' },
    name: 'RichTextEditor',
    gesture: 'workspace',
    gestureLabel: 'Content · Markdown Editor',
    caption: 'Format Markdown and preview the result.',
    summary: 'Markdown editor with a formatting toolbar, ⌘B / ⌘I / ⌘K shortcuts, Write/Preview tabs and word count.',
    agentActions: [
      { label: 'Toggle Preview', action: 'setMode', payload: 'preview' },
      { label: 'Back to Write', action: 'setMode', payload: 'write' },
      { label: 'Insert Quote', action: 'format', payload: 'quote' },
      { label: 'Save Draft', action: 'save' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { RichTextEditor } from '@tokenroll/juice';

export default function Example() {
  const [markdown, setMarkdown] = useState('## Release notes\\n\\n- **Faster** cold starts');

  return (
    <RichTextEditor
      title="Release notes"
      value={markdown}
      onChange={setMarkdown}
      onSave={async (md) => {
        await fetch('/api/notes', { method: 'PUT', body: md });
      }}
    />
  );
}`,
  },
  {
    id: 'comment-thread',
    source: { symbol: 'CommentThread', module: 'components-web-content' },
    name: 'CommentThread',
    gesture: 'press',
    gestureLabel: 'Content · Comment Thread',
    caption: 'Reply, upvote or resolve a conversation.',
    summary: 'Threaded comments with upvotes, replies, role badges and a resolve toggle.',
    agentActions: [
      { label: 'Upvote Root', action: 'upvote', payload: 'c-1' },
      { label: 'Post Live Reply', action: 'reply', payload: { parentId: 'c-1', body: 'Verified in dark & solid modes as well.' } },
      { label: 'Resolve Thread', action: 'setResolved', payload: true },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { CommentThread, type ThreadComment } from '@tokenroll/juice';

const initialComments: ThreadComment[] = [
  {
    id: 'c1',
    author: 'Ana Lima',
    role: 'Design',
    body: 'Can we keep the old button label until the copy review?',
    postedAt: Date.now() - 1000 * 60 * 42,
    votes: 3,
  },
  {
    id: 'c2',
    parentId: 'c1',
    author: 'Marco Kim',
    role: 'Eng',
    body: 'Yes, it is behind a flag now.',
    postedAt: Date.now() - 1000 * 60 * 12,
    votes: 1,
  },
];

export default function Example() {
  const [thread, setThread] = useState(initialComments);

  return (
    <CommentThread
      title="Checkout redesign"
      comments={thread}
      onCommentsChange={setThread}
      currentAuthor="You"
    />
  );
}`,
  },
  {
    id: 'activity-timeline',
    source: { symbol: 'ActivityTimeline', module: 'components-web-content' },
    name: 'ActivityTimeline',
    gesture: 'workspace',
    gestureLabel: 'Content · Activity Timeline',
    caption: 'Filter events and expand the details.',
    summary: 'Filterable timeline of releases, reviews and incidents with expandable details.',
    agentActions: [
      { label: 'Filter Releases', action: 'setFilter', payload: 'release' },
      { label: 'Show All', action: 'setFilter', payload: 'all' },
      { label: 'Log Milestone', action: 'logEvent', payload: { kind: 'release', title: 'v0.5.0 Website Pack tagged', detail: 'Published 11 everyday web blocks + atomic shadcn registry.' } },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { ActivityTimeline, type TimelineEvent } from '@tokenroll/juice';

const initialEvents: TimelineEvent[] = [
  { id: 'e1', kind: 'release', title: 'v2.4.0 shipped', time: '09:12', detail: 'Rolled out to 100% of traffic.' },
  { id: 'e2', kind: 'review', title: 'Checkout PR approved', time: '10:40', detail: 'Two approvals, all checks green.' },
  { id: 'e3', kind: 'incident', title: 'Elevated 5xx in fra', time: '11:05', detail: 'Mitigated by failing over to iad.' },
];

export default function Example() {
  const [events, setEvents] = useState(initialEvents);

  return (
    <ActivityTimeline
      title="Activity"
      events={events}
      onEventsChange={setEvents}
      defaultFilter="all"
    />
  );
}`,
  },
  {
    id: 'area-chart',
    source: { symbol: 'AreaChart', module: 'components-web-content' },
    name: 'AreaChart',
    gesture: 'hover',
    gestureLabel: 'Data · Area Chart',
    caption: 'Change the date range and inspect daily values.',
    summary: 'Area chart with 7D / 30D / 90D ranges, pointer and keyboard scrubbing and a live value readout.',
    agentActions: [
      { label: 'Range: 7D', action: 'setPeriod', payload: '7D' },
      { label: 'Range: 30D', action: 'setPeriod', payload: '30D' },
      { label: 'Range: 90D', action: 'setPeriod', payload: '90D' },
      { label: 'Inspect Peak Point', action: 'selectPoint', payload: 5 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { AreaChart, type ChartPeriod } from '@tokenroll/juice';

export default function Example() {
  const [period, setPeriod] = useState<ChartPeriod>('7D');

  return (
    <AreaChart
      title="Article reads"
      period={period}
      onPeriodChange={setPeriod}
      formatValue={(value) => value.toLocaleString('en-US')}
    />
  );
}`,
  },
  {
    id: 'notification-center',
    source: { symbol: 'NotificationCenter', module: 'components-inbox' },
    name: 'NotificationCenter',
    gesture: 'press',
    gestureLabel: 'Content · Notification Inbox',
    caption: 'Find mentions, mark alerts read or archive them.',
    summary: 'Notification inbox with unread count, All/Unread/Mentions filters, archive and mark-all-read.',
    agentActions: [
      { label: 'Filter Unread', action: 'setFilter', payload: 'unread' },
      { label: 'Mark All Read', action: 'markAllRead' },
      { label: 'Undo last change', action: 'undo' },
    ],
    reactCode: NotificationCenterExample,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // Ambient, voice & application patterns
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'beam-card',
    source: { symbol: 'BeamCard', module: 'components-ambient-ai' },
    name: 'BeamCard',
    gesture: 'ai',
    gestureLabel: 'Ambient · Edge Beam',
    caption: 'Trace a moving light around a busy control.',
    summary: 'A light beam that travels around a card, input or pill while work is in progress.',
    agentActions: [
      { label: 'Toggle beam', action: 'toggleActive' },
      { label: 'Paint: cobalt', action: 'setPaint', payload: 'cobalt' },
      { label: 'Shape: input', action: 'setShape', payload: 'input' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Beam } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ position: 'relative', padding: 20, borderRadius: 16 }}>
      <Beam active paint="signal" />
      Generating your report…
    </div>
  );
}`,
  },
  {
    id: 'thinking-orb',
    source: { symbol: 'ThinkingOrbShowcase', module: 'components-ambient-ai' },
    name: 'ThinkingOrbShowcase',
    gesture: 'ai',
    gestureLabel: 'Ambient · Status Orb',
    caption: 'See when the agent is reading or writing.',
    summary: 'Small dot-matrix orb that signals reading, writing, working, done, warning or error.',
    agentActions: [
      { label: 'State: writing', action: 'setState', payload: 'writing' },
      { label: 'State: done', action: 'setState', payload: 'done' },
      { label: 'Size: 36', action: 'setSize', payload: 36 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { ThinkingOrb, type ThinkingOrbState } from '@tokenroll/juice';

export default function Example() {
  const [state, setState] = useState<ThinkingOrbState>('working');

  return (
    <button type="button" onClick={() => setState(state === 'done' ? 'working' : 'done')}>
      <ThinkingOrb state={state} size={24} /> {state === 'done' ? 'Complete' : 'Processing'}
    </button>
  );
}`,
  },
  {
    id: 'voice-glow',
    source: { symbol: 'VoiceGlowCard', module: 'components-ambient-ai' },
    name: 'VoiceGlowCard',
    gesture: 'ai',
    gestureLabel: 'Voice · Ambient Glow',
    caption: 'Follow speech volume with a changing glow.',
    summary: 'Soft glow that reacts to voice level while listening, thinking or speaking.',
    agentActions: [
      { label: 'State: listening', action: 'setState', payload: 'listening' },
      { label: 'State: speaking', action: 'setState', payload: 'speaking' },
      { label: 'Level 90%', action: 'setLevel', payload: 0.9 },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { VoiceGlow } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ position: 'relative', height: 160, borderRadius: 20 }}>
      <VoiceGlow state="listening" level={0.6} paint="cobalt" />
    </div>
  );
}`,
  },
  {
    id: 'voice-words',
    source: { symbol: 'VoiceWordsCaption', module: 'components-ambient-ai' },
    name: 'VoiceWordsCaption',
    gesture: 'ai',
    gestureLabel: 'Voice · Live Captions',
    caption: 'Follow spoken words with live captions.',
    summary: 'Word-by-word captions for dictation (heard) or playback (said), with play and pause.',
    agentActions: [
      { label: 'Play', action: 'play' },
      { label: 'Pause', action: 'pause' },
      { label: 'Mode: heard', action: 'setMode', payload: 'heard' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { VoiceWords } from '@tokenroll/juice';

export default function Example() {
  return (
    <VoiceWords
      text="Book a table for four at seven tonight."
      mode="heard"
      progress={0.6}
    />
  );
}`,
  },
  {
    id: 'working-arc',
    source: { symbol: 'WorkingArcShowcase', module: 'components-ambient-ai' },
    name: 'WorkingArcShowcase',
    gesture: 'ai',
    gestureLabel: 'Ambient · Working Arc',
    caption: 'Show when an agent is busy.',
    summary: 'Rotating arc around an avatar or icon that shows an agent is busy.',
    agentActions: [
      { label: 'Toggle arc', action: 'toggleActive' },
      { label: 'Tone: emerald', action: 'setTone', payload: 'emerald' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { WorkingArc } from '@tokenroll/juice';

export default function Example() {
  return (
    <span
      role="status"
      aria-label="Build agent is working"
      style={{
        position: 'relative', display: 'inline-grid', placeItems: 'center',
        width: 32, height: 32, borderRadius: '50%', background: 'var(--juice-w6)',
      }}
    >
      <span aria-hidden="true">BA</span>
      <WorkingArc active size={32} />
    </span>
  );
}`,
  },
  {
    id: 'rating-card',
    source: { symbol: 'RatingCard', module: 'components-app-patterns' },
    name: 'RatingCard',
    gesture: 'foundation',
    gestureLabel: 'Forms · Star Rating',
    caption: 'Preview a star rating, select it or clear it.',
    summary: 'Star rating with hover preview, arrow keys, clear, and fractional read-only scores.',
    agentActions: [
      { label: 'Rate 5 stars', action: 'setRating', payload: 5 },
      { label: 'Rate 2 stars', action: 'setRating', payload: 2 },
      { label: 'Clear', action: 'clear' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Rating } from '@tokenroll/juice';

export default function Example() {
  const [score, setScore] = useState<number | null>(4);

  return (
    <Rating
      value={score}
      onValueChange={setScore}
      clearable
      ariaLabel="Rate this release"
    />
  );
}`,
  },
  {
    id: 'sortable-list',
    source: { symbol: 'SortableList', module: 'components-app-patterns' },
    name: 'SortableList',
    gesture: 'drag',
    gestureLabel: 'Drag · Sortable List',
    caption: 'Reorder tasks by touch, mouse or keyboard.',
    summary: 'Reorder tasks by drag, touch or keyboard, as a list or a two-lane board.',
    agentActions: [
      { label: 'Board view', action: 'setMode', payload: 'board' },
      { label: 'List view', action: 'setMode', payload: 'list' },
      { label: 'Move OPS-36 up', action: 'moveUp', payload: 'OPS-36' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { SortableList, type PriorityTask } from '@tokenroll/juice';

const initialTasks: PriorityTask[] = [
  { id: 'OPS-42', title: 'Pin the runner image', lane: 'Backlog' },
  { id: 'OPS-38', title: 'Trace queue retries', lane: 'In Progress' },
  { id: 'OPS-36', title: 'Rotate staging keys', lane: 'Backlog' },
];

export default function Example() {
  const [tasks, setTasks] = useState<readonly PriorityTask[]>(initialTasks);

  return <SortableList tasks={tasks} onTasksChange={setTasks} defaultMode="board" />;
}`,
  },
  {
    id: 'app-sidebar',
    source: { symbol: 'AppSidebar', module: 'components-app-patterns' },
    name: 'AppSidebar',
    gesture: 'workspace',
    gestureLabel: 'Navigation · App Sidebar',
    caption: 'Switch workspaces and collapse the sidebar.',
    summary: 'Collapsible app sidebar with workspace switcher, grouped routes and active indicator.',
    agentActions: [
      { label: 'Go to Projects', action: 'navigate', payload: 'projects' },
      { label: 'Collapse', action: 'toggleCollapsed' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { AppSidebar } from '@tokenroll/juice';

export default function Example() {
  return (
    <AppSidebar
      defaultRoute="projects"
      onRouteChange={(route) => console.log('navigate', route)}
    />
  );
}`,
  },
  {
    id: 'questionnaire',
    source: { symbol: 'Questionnaire', module: 'components-app-patterns' },
    name: 'Questionnaire',
    gesture: 'foundation',
    gestureLabel: 'Forms · Questionnaire',
    caption: 'Choose answers and review your responses.',
    summary: 'Multi-step review form with single choice, checklist and confidence steps, then a receipt.',
    agentActions: [
      { label: 'Choose "Queue worker"', action: 'chooseArea', payload: 'Queue worker' },
      { label: 'Next step', action: 'next' },
      { label: 'Reset', action: 'reset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { Questionnaire, type QuestionnaireState } from '@tokenroll/juice';

export default function Example() {
  const [answers, setAnswers] = useState<QuestionnaireState>({
    step: 0,
    area: null,
    checks: [],
    confidence: null,
  });

  return <Questionnaire value={answers} onValueChange={setAnswers} />;
}`,
  },
  {
    id: 'input-button-group',
    source: { symbol: 'InputButtonGroupKit', module: 'components-app-patterns' },
    name: 'InputButtonGroupKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Input & Button Groups',
    caption: 'Enter a URL or amount with attached controls.',
    summary: 'Inputs with prefix/suffix addons and attached button groups for URLs, amounts and presets.',
    agentActions: [
      { label: 'Currency: EUR', action: 'setCurrency', payload: 'EUR' },
      { label: 'Environment: Live', action: 'setEnvironment', payload: 'Live' },
      { label: 'Format: TOML', action: 'setFormat', payload: 'TOML' },
    ],
    reactCode: `import '@tokenroll/juice/styles.css';
import { Button, ButtonGroup, InputGroup, InputGroupAddon, InputGroupInput } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <InputGroup>
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput aria-label="Webhook host" defaultValue="api.acme.dev/events" />
      </InputGroup>
      <ButtonGroup>
        <Button variant="secondary" size="sm">JSON</Button>
        <Button variant="secondary" size="sm">TOML</Button>
      </ButtonGroup>
    </div>
  );
}`,
  },
  {
    id: 'agent-trace',
    source: { symbol: 'AgentTrace', module: 'components-app-patterns' },
    name: 'AgentTrace',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Run Trace',
    caption: 'Inspect timing, tokens and cost for each step.',
    summary: 'Waterfall trace of an agent run with nested spans, timing, tokens, cost and inputs/outputs.',
    agentActions: [
      { label: 'Inspect schema diff', action: 'inspect', payload: 'diff' },
      { label: 'Inspect patch', action: 'inspect', payload: 'patch' },
      { label: 'Toggle run', action: 'toggle', payload: 'run' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/styles.css';
import { useState } from 'react';
import { AgentTrace } from '@tokenroll/juice';

export default function Example() {
  const [selected, setSelected] = useState('run');

  return <AgentTrace selected={selected} onSelectedChange={setSelected} />;
}`,
  },
];
