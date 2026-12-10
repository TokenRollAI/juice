import { useState, type ReactNode } from 'react';
import {
  AccordionKit,
  ActivityTimeline,
  AdaptiveToolbarKit,
  AgentMemoryStore,
  AgentPlanChecklist,
  AlertDialogKit,
  AlertProgress,
  AreaChart,
  ArtifactCanvas,
  AspectRatioKit,
  AudioWaveTrim,
  AutocompleteKit,
  AvatarProfile,
  BackgroundTaskMenu,
  Badge,
  BreadcrumbDropdownBar,
  ButtonKit,
  CalendarRangePicker,
  Carousel,
  CheckboxGroupKit,
  ChoiceCards,
  CodeDiffReveal,
  CollapsibleRangeKit,
  CommandPalette,
  CommentThread,
  Composer,
  ContextBudgetMeter,
  ContextMenuKit,
  CopySnippetFlash,
  DataGrid,
  DialogModal,
  DraggableSnapOrb,
  DrawerSheet,
  DropdownMenuKit,
  DynamicIsland,
  EmptyStateCard,
  FieldsetFormKit,
  FileDropzone,
  FilterBar,
  FloatingInspectorSheet,
  FloatingPopoverKit,
  GroundedAnswer,
  HoverPreviewList,
  IdleFullscreenPill,
  InputFields,
  MaskedSecretManager,
  McpServerRoster,
  MediaTransportDock,
  MenubarKit,
  MessageBranchThread,
  MeterProgressKit,
  MetricRibbon,
  ModelArenaCompare,
  ModelEffortPicker,
  MorphCard,
  MultiSelect,
  NavigationMenuKit,
  NavPagination,
  NotificationCenter,
  NumberScrubFieldKit,
  OtpField,
  PassStrength,
  PopoverTooltipKit,
  PreviewCardKit,
  RadialDial,
  RangeNumberKit,
  RateLimitBanner,
  ResizableSplit,
  RichTextEditor,
  RollingNumber,
  ScrollAreaKit,
  ScrubPanel,
  SelectCombobox,
  SelectionToolbar,
  SettingsRows,
  SiteFooter,
  SiteHeader,
  SkeletonMorph,
  SlashMentionComposer,
  SlideConfirm,
  SplitCompare,
  StateButton,
  StepWizard,
  SubagentSwarmBoard,
  SwatchPreviewMatrix,
  SwipeCard,
  TabsMorph,
  TagCalendarKit,
  TerminalStreamCard,
  ThinkingMorph,
  TimeSlotPicker,
  ToastStack,
  ToggleToolbarKit,
  ToolApprovalGate,
  TransferList,
  TreeExplorer,
  VisionRegionAsk,
  VoiceOrbSession,
  AgentTrace,
  AppSidebar,
  BeamCard,
  InputButtonGroupKit,
  Questionnaire,
  RatingCard,
  SortableList,
  ThinkingOrbShowcase,
  VoiceGlowCard,
  VoiceWordsCaption,
  WorkingArcShowcase,
} from '@tokenroll/juice';

export type GestureCategory = 'all' | 'foundation' | 'ai' | 'press' | 'drag' | 'hover' | 'workspace';

export type CodeTab = 'react' | 'vue';

export type BlockSpec = {
  id: string;
  demoId?: string;
  source: { symbol: keyof typeof import('@tokenroll/juice'); module: string };
  name: string;
  gesture: Exclude<GestureCategory, 'all'>;
  gestureLabel: string;
  summary: string;
  agentActions: Array<{ label: string; action: string; payload?: unknown }>;
  /** JSX fragment (literal props only) or a complete self-contained module starting with 'use client' / import. */
  reactCode: string;
  vueCode?: string;
  render: () => ReactNode;
};

/** @deprecated Use buildVueExampleCode(entry) from component-meta.ts. */
export function deriveVueSnippet(block: BlockSpec): string {
  return block.vueCode ?? '';
}

export const BLOCK_CATALOG: BlockSpec[] = [
  // ═══════════════════════════════════════════════════════════════════════
  // I. Everyday Foundation UI Components (16 Complete Families)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'button-kit',
    source: { symbol: 'ButtonKit', module: 'components-foundation-forms' },
    name: 'ButtonKit',
    gesture: 'foundation',
    gestureLabel: 'Buttons · Variants & Sizes',
    summary: 'Primary, signal, secondary, outline, ghost, danger and link buttons in four sizes, with a loading state that keeps the label readable.',
    agentActions: [
      { label: 'Variant: Primary', action: 'setVariant', payload: 'primary' },
      { label: 'Variant: Danger', action: 'setVariant', payload: 'danger' },
      { label: 'Toggle Loading', action: 'toggleLoading' },
      { label: 'Trigger Press', action: 'triggerPress' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { Button } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Button variant="primary">Deploy</Button>
      <Button variant="signal">Publish</Button>
      <Button variant="secondary">Preview</Button>
      <Button variant="outline">Share</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger" size="sm">Delete</Button>
      <Button variant="primary" loading>Deploying</Button>
    </div>
  );
}`,
    render: () => <ButtonKit id="button-kit" />,
  },
  {
    id: 'input-fields',
    source: { symbol: 'InputFields', module: 'components-foundation-forms' },
    name: 'InputFields',
    gesture: 'foundation',
    gestureLabel: 'Forms · Text Input',
    summary: 'Labelled text field with inline validation, hint text, prefix/suffix slots and a clear button.',
    agentActions: [
      { label: 'Trigger Validation Error', action: 'triggerError' },
      { label: 'Reset Valid Slug', action: 'resetValid' },
      { label: 'Set Slug "juice-ui"', action: 'setSlug', payload: 'juice-ui' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <InputFields id="input-fields" />,
  },
  {
    id: 'select-combobox',
    source: { symbol: 'SelectCombobox', module: 'components-foundation-forms' },
    name: 'SelectCombobox',
    gesture: 'foundation',
    gestureLabel: 'Forms · Searchable Select',
    summary: 'Searchable single-value select with keyboard navigation, type-to-filter and an empty state.',
    agentActions: [
      { label: 'Filter "Tokyo"', action: 'filterQuery', payload: 'Tokyo' },
      { label: 'Select Frankfurt', action: 'selectRegion', payload: 'eu-central-1' },
      { label: 'Select Virginia', action: 'selectRegion', payload: 'us-east-1' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <SelectCombobox id="select-combobox" />,
  },
  {
    id: 'choice-cards',
    source: { symbol: 'ChoiceCards', module: 'components-foundation-forms' },
    name: 'ChoiceCards',
    gesture: 'foundation',
    gestureLabel: 'Forms · Radio & Checkbox',
    summary: 'Selectable plan cards built on RadioCard, paired with add-on checkboxes.',
    agentActions: [
      { label: 'Plan: Pro ($20)', action: 'selectPlan', payload: 'pro' },
      { label: 'Plan: Enterprise', action: 'selectPlan', payload: 'enterprise' },
      { label: 'Toggle Edge Cache', action: 'toggleAddon', payload: 'edge-cache' },
      { label: 'Toggle DDoS Shield', action: 'toggleAddon', payload: 'ddos-shield' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <ChoiceCards id="choice-cards" />,
  },
  {
    id: 'range-number-kit',
    source: { symbol: 'RangeNumberKit', module: 'components-foundation-forms' },
    name: 'RangeNumberKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Stepper & Slider',
    summary: 'Number field with −/+ steppers paired with a draggable, keyboard-friendly slider.',
    agentActions: [
      { label: 'Instances → 16', action: 'setInstances', payload: 16 },
      { label: 'Memory → 4096 MB', action: 'setMemory', payload: 4096 },
      { label: 'Memory → 1024 MB', action: 'setMemory', payload: 1024 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <RangeNumberKit id="range-number-kit" />,
  },
  {
    id: 'tag-calendar-kit',
    source: { symbol: 'TagCalendarKit', module: 'components-foundation-forms' },
    name: 'TagCalendarKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Tags & Dates',
    summary: 'Removable tag chips with an inline add input, plus a compact week strip for picking a date range.',
    agentActions: [
      { label: '+ Add Tag "cloudflare"', action: 'addTag', payload: 'cloudflare' },
      { label: 'Remove "vue"', action: 'removeTag', payload: 'vue' },
      { label: 'Pick Nov 20', action: 'selectDate', payload: 20 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <TagCalendarKit id="tag-calendar-kit" />,
  },
  {
    id: 'settings-rows',
    source: { symbol: 'SettingsRows', module: 'components-foundation-forms' },
    name: 'SettingsRows',
    gesture: 'foundation',
    gestureLabel: 'Forms · Switch Rows',
    summary: 'Dense settings list built from Switch rows with a live count of enabled options.',
    agentActions: [
      { label: 'Toggle Preview Comments', action: 'toggleSetting', payload: 'preview-comments' },
      { label: 'Enable All Settings', action: 'enableAll' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <SettingsRows id="settings-rows" />,
  },
  {
    id: 'file-dropzone',
    source: { symbol: 'FileDropzone', module: 'components-foundation-forms' },
    name: 'FileDropzone',
    gesture: 'foundation',
    gestureLabel: 'Forms · File Upload',
    summary: 'Drag-and-drop uploader with per-file progress, size labels and remove actions.',
    agentActions: [
      { label: 'Simulate Upload', action: 'simulateUpload' },
      { label: 'Clear Files', action: 'clearFiles' },
    ],
    reactCode: `<FileDropzone />`,
    render: () => <FileDropzone id="file-dropzone" />,
  },
  {
    id: 'dialog-modal',
    source: { symbol: 'DialogModal', module: 'components-foundation-nav' },
    name: 'DialogModal',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Modal Dialog',
    summary: 'Modal dialog with backdrop, focus trap, Escape to close and focus returned to the trigger.',
    agentActions: [
      { label: 'Confirm Archive', action: 'confirmArchive' },
      { label: 'Close Dialog', action: 'closeDialog' },
      { label: 'Reopen Dialog', action: 'openDialog' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { Button, Dialog } from '@tokenroll/juice';

export default function Example() {
  const archiveProject = () => {
    // Call your API here.
  };

  return (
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
              <Button variant="danger" onClick={archiveProject}>Archive</Button>
            </Dialog.Close>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}`,
    render: () => <DialogModal id="dialog-modal" />,
  },
  {
    id: 'dropdown-menu-kit',
    demoId: 'dropdown-menu',
    source: { symbol: 'DropdownMenuKit', module: 'components-foundation-nav' },
    name: 'DropdownMenuKit',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Dropdown Menu',
    summary: 'Keyboard-navigable dropdown menu with checkable items, shortcut hints and a destructive action.',
    agentActions: [
      { label: 'Toggle Grid Guides', action: 'toggleGuides' },
      { label: 'Run Duplicate (⌘D)', action: 'selectItem', payload: 'duplicate' },
      { label: 'Run Delete (⌫)', action: 'selectItem', payload: 'delete' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { useState } from 'react';
import { Button, DropdownMenu } from '@tokenroll/juice';

export default function Example() {
  const [showGrid, setShowGrid] = useState(true);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary">Edit</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={() => console.log('duplicate')}>
            Duplicate
            <DropdownMenu.Shortcut>⌘D</DropdownMenu.Shortcut>
          </DropdownMenu.Item>
          <DropdownMenu.CheckboxItem checked={showGrid} onCheckedChange={setShowGrid}>
            Show grid
          </DropdownMenu.CheckboxItem>
          <DropdownMenu.Separator />
          <DropdownMenu.Item tone="danger" onSelect={() => console.log('delete')}>
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}`,
    render: () => <DropdownMenuKit id="dropdown-menu" />,
  },
  {
    id: 'popover-tooltip-kit',
    demoId: 'popover-tooltip',
    source: { symbol: 'PopoverTooltipKit', module: 'components-foundation-nav' },
    name: 'PopoverTooltipKit',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Popover & Tooltip',
    summary: 'Share popover with a public-link switch, role picker and copy button, plus a tooltip with a shortcut hint.',
    agentActions: [
      { label: 'Toggle Public Link', action: 'togglePublic' },
      { label: 'Role: Editor', action: 'setRole', payload: 'Editor' },
      { label: 'Copy Share URL', action: 'copyLink' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <PopoverTooltipKit id="popover-tooltip" />,
  },
  {
    id: 'accordion-kit',
    source: { symbol: 'AccordionKit', module: 'components-foundation-nav' },
    name: 'AccordionKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Accordion',
    summary: 'Disclosure accordion with single or multiple open items and an expand/collapse-all action.',
    agentActions: [
      { label: 'Open second item', action: 'openItem', payload: 'audio' },
      { label: 'Open third item', action: 'openItem', payload: 'bridge' },
      { label: 'Toggle All Items', action: 'toggleAll' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <AccordionKit id="accordion-kit" />,
  },
  {
    id: 'nav-pagination',
    source: { symbol: 'NavPagination', module: 'components-foundation-nav' },
    name: 'NavPagination',
    gesture: 'foundation',
    gestureLabel: 'Navigation · Breadcrumbs & Pagination',
    summary: 'Clickable breadcrumb trail paired with a pagination bar and an item range readout.',
    agentActions: [
      { label: 'Next Page →', action: 'nextPage' },
      { label: '← Prev Page', action: 'prevPage' },
      { label: 'Jump to Page 4', action: 'setPage', payload: 4 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <NavPagination id="nav-pagination" />,
  },
  {
    id: 'alert-progress',
    source: { symbol: 'AlertProgress', module: 'components-foundation-nav' },
    name: 'AlertProgress',
    gesture: 'foundation',
    gestureLabel: 'Feedback · Alert & Progress',
    summary: 'Storage quota bar that switches its alert from OK to warning to critical as usage grows.',
    agentActions: [
      { label: 'Normal Quota (66%)', action: 'setUsage', payload: 66 },
      { label: 'Warning Quota (84%)', action: 'setUsage', payload: 84 },
      { label: 'Critical Quota (95%)', action: 'setUsage', payload: 95 },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <AlertProgress id="alert-progress" />,
  },
  {
    id: 'avatar-profile',
    source: { symbol: 'AvatarProfile', module: 'components-foundation-nav' },
    name: 'AvatarProfile',
    gesture: 'foundation',
    gestureLabel: 'Data · Avatars',
    summary: 'Overlapping avatar stack with member selection, presence status and reviewer assignment.',
    agentActions: [
      { label: 'Select RF', action: 'selectMember', payload: 'RF' },
      { label: 'Select EK', action: 'selectMember', payload: 'EK' },
      { label: 'Toggle Reviewer', action: 'toggleReviewer' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <AvatarProfile id="avatar-profile" />,
  },
  {
    id: 'empty-state-card',
    demoId: 'empty-state',
    source: { symbol: 'EmptyStateCard', module: 'components-foundation-nav' },
    name: 'EmptyStateCard',
    gesture: 'foundation',
    gestureLabel: 'Feedback · Empty State',
    summary: 'Empty state with a single clear action that turns into a populated list row.',
    agentActions: [
      { label: '+ Populate Webhook', action: 'populate' },
      { label: 'Reset to Empty', action: 'resetEmpty' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <EmptyStateCard id="empty-state" />,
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
    summary: 'Prompt input with /command suggestions, @file mentions and attachment chips.',
    agentActions: [
      { label: 'Skill: /architect', action: 'selectSkill', payload: '/architect' },
      { label: 'Skill: /review', action: 'selectSkill', payload: '/review' },
      { label: 'Toggle @styles.css', action: 'toggleMention', payload: 'styles.css' },
      { label: 'Dispatch Prompt', action: 'submit' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <SlashMentionComposer id="slash-mention-composer" />,
  },
  {
    id: 'model-effort-picker',
    source: { symbol: 'ModelEffortPicker', module: 'components-ai-chat' },
    name: 'ModelEffortPicker',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Model & Effort',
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
    render: () => <ModelEffortPicker id="model-effort-picker" />,
  },
  {
    id: 'context-budget-meter',
    source: { symbol: 'ContextBudgetMeter', module: 'components-ai-chat' },
    name: 'ContextBudgetMeter',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Context Budget',
    summary: 'Segmented token budget (system, files, chat, reserve) with a one-click compact action.',
    agentActions: [
      { label: 'Run /compact (94k → 42k)', action: 'compact' },
      { label: 'Restore Full Context', action: 'restore' },
    ],
    reactCode: `<ContextBudgetMeter />`,
    render: () => <ContextBudgetMeter id="context-budget-meter" />,
  },
  {
    id: 'grounded-answer',
    source: { symbol: 'GroundedAnswer', module: 'components-ai-chat' },
    name: 'GroundedAnswer',
    gesture: 'ai',
    gestureLabel: 'AI Answers · Citations',
    summary: 'AI answer with numbered citation pills that expand the quoted source inline.',
    agentActions: [
      { label: 'Cite [1] bencho.dev', action: 'selectCitation', payload: 1 },
      { label: 'Cite [2] ui-sdk.dev', action: 'selectCitation', payload: 2 },
      { label: 'Cite [3] aisdkagents.com', action: 'selectCitation', payload: 3 },
    ],
    reactCode: `<GroundedAnswer defaultCitation={1} />`,
    render: () => <GroundedAnswer id="grounded-answer" />,
  },
  {
    id: 'message-branch-thread',
    source: { symbol: 'MessageBranchThread', module: 'components-ai-chat' },
    name: 'MessageBranchThread',
    gesture: 'ai',
    gestureLabel: 'AI Answers · Branches',
    summary: 'Assistant reply with version paging (1/3 → 3/3) and a resume banner for interrupted streams.',
    agentActions: [
      { label: 'Branch 1/3', action: 'setBranch', payload: 1 },
      { label: 'Branch 2/3', action: 'setBranch', payload: 2 },
      { label: 'Simulate Interrupt', action: 'interruptStream' },
      { label: 'Continue Stream', action: 'continueStream' },
    ],
    reactCode: `<MessageBranchThread />`,
    render: () => <MessageBranchThread id="message-branch-thread" />,
  },
  {
    id: 'model-arena-compare',
    source: { symbol: 'ModelArenaCompare', module: 'components-ai-chat' },
    name: 'ModelArenaCompare',
    gesture: 'ai',
    gestureLabel: 'AI Answers · Side-by-Side',
    summary: 'Two-column model comparison of latency, throughput and output, with a vote for the better answer.',
    agentActions: [
      { label: 'Vote for model A', action: 'pickWinner', payload: 'A' },
      { label: 'Vote Model B (Sol)', action: 'pickWinner', payload: 'B' },
      { label: 'Reset Vote', action: 'pickWinner', payload: null },
    ],
    reactCode: `<ModelArenaCompare />`,
    render: () => <ModelArenaCompare id="model-arena-compare" />,
  },
  {
    id: 'vision-region-ask',
    source: { symbol: 'VisionRegionAsk', module: 'components-ai-chat' },
    name: 'VisionRegionAsk',
    gesture: 'ai',
    gestureLabel: 'AI Vision · Region Questions',
    summary: 'Screenshot review canvas with labelled regions you can ask about and fix individually.',
    agentActions: [
      { label: 'Inspect Contrast Box', action: 'selectRegion', payload: 'contrast' },
      { label: 'Inspect CTA Box', action: 'selectRegion', payload: 'cta' },
      { label: 'Auto-Fix Region', action: 'fixRegion' },
    ],
    reactCode: `<VisionRegionAsk />`,
    render: () => <VisionRegionAsk id="vision-region-ask" />,
  },
  {
    id: 'voice-orb-session',
    source: { symbol: 'VoiceOrbSession', module: 'components-ai-chat' },
    name: 'VoiceOrbSession',
    gesture: 'ai',
    gestureLabel: 'AI Voice · Live Session',
    summary: 'Voice session card with a level meter, listening/speaking states and a running transcript.',
    agentActions: [
      { label: 'State: Listening', action: 'setVoiceState', payload: 'listening' },
      { label: 'State: Thinking', action: 'setVoiceState', payload: 'thinking' },
      { label: 'State: Speaking', action: 'setVoiceState', payload: 'speaking' },
      { label: 'Toggle Mute', action: 'toggleMute' },
    ],
    reactCode: `<VoiceOrbSession />`,
    render: () => <VoiceOrbSession id="voice-orb-session" />,
  },
  {
    id: 'tool-approval-gate',
    source: { symbol: 'ToolApprovalGate', module: 'components-ai-agents' },
    name: 'ToolApprovalGate',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Tool Approval',
    summary: 'Approve or deny a risky tool call (SQL, shell) with a dry-run / execute mode switch; your app receives the decision.',
    agentActions: [
      { label: 'Approve Migration', action: 'approve' },
      { label: 'Deny Tool Call', action: 'deny' },
      { label: 'Reset Gate', action: 'reset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { ToolApprovalGate } from '@tokenroll/juice';

export default function Example() {
  return (
    <ToolApprovalGate
      tool="db.migrate"
      command="ALTER TABLE users DROP COLUMN legacy_token;"
      risk="High risk"
      onDecision={({ decision, mode }) => {
        if (decision === 'approved' && mode === 'execute') {
          // Run the migration in your backend.
        }
      }}
    />
  );
}`,
    render: () => <ToolApprovalGate id="tool-approval-gate" />,
  },
  {
    id: 'subagent-swarm-board',
    source: { symbol: 'SubagentSwarmBoard', module: 'components-ai-agents' },
    name: 'SubagentSwarmBoard',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Parallel Workers',
    summary: 'Board tracking parallel worker agents with progress bars and a log inspector.',
    agentActions: [
      { label: 'Complete All Workers', action: 'completeAll' },
      { label: 'Reset Swarm', action: 'resetSwarm' },
      { label: 'Inspect worker 2', action: 'selectWorker', payload: 'sol-1' },
    ],
    reactCode: `<SubagentSwarmBoard />`,
    render: () => <SubagentSwarmBoard id="subagent-swarm-board" />,
  },
  {
    id: 'agent-plan-checklist',
    source: { symbol: 'AgentPlanChecklist', module: 'components-ai-agents' },
    name: 'AgentPlanChecklist',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Step Plan',
    summary: 'Agent execution plan with checkable steps, a progress bar and percent complete.',
    agentActions: [
      { label: 'Advance Next Step', action: 'advanceStep' },
      { label: 'Complete All (4/4)', action: 'setProgressStep', payload: 4 },
      { label: 'Reset Plan', action: 'resetPlan' },
    ],
    reactCode: `<AgentPlanChecklist />`,
    render: () => <AgentPlanChecklist id="agent-plan-checklist" />,
  },
  {
    id: 'artifact-canvas',
    source: { symbol: 'ArtifactCanvas', module: 'components-ai-agents' },
    name: 'ArtifactCanvas',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Artifact Viewer',
    summary: 'Generated artifact with Preview, Code and Diff views across versions.',
    agentActions: [
      { label: 'View: Preview', action: 'setView', payload: 'preview' },
      { label: 'View: TSX Code', action: 'setView', payload: 'code' },
      { label: 'View: v1→v2 Diff', action: 'setView', payload: 'diff' },
      { label: 'Version: v3', action: 'setVersion', payload: 'v3' },
    ],
    reactCode: `<ArtifactCanvas />`,
    render: () => <ArtifactCanvas id="artifact-canvas" />,
  },
  {
    id: 'agent-memory-store',
    source: { symbol: 'AgentMemoryStore', module: 'components-ai-agents' },
    name: 'AgentMemoryStore',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Memory',
    summary: 'Inspect, pin, delete or add long-term preferences and project rules the agent remembers.',
    agentActions: [
      { label: '+ Add Memory Fact', action: 'addMemory', payload: 'Support both React 19 and Vue 3' },
      { label: 'Reset Memories', action: 'resetMemories' },
    ],
    reactCode: `<AgentMemoryStore />`,
    render: () => <AgentMemoryStore id="agent-memory-store" />,
  },
  {
    id: 'terminal-stream-card',
    source: { symbol: 'TerminalStreamCard', module: 'components-ai-agents' },
    name: 'TerminalStreamCard',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Terminal Output',
    summary: 'Streaming command output with exit-code status and a one-click rerun.',
    agentActions: [
      { label: 'Simulate Fail (Exit 1)', action: 'runFail' },
      { label: 'Simulate Pass (Exit 0)', action: 'runPass' },
      { label: 'Rerun Command', action: 'rerun' },
    ],
    reactCode: `<TerminalStreamCard />`,
    render: () => <TerminalStreamCard id="terminal-stream-card" />,
  },
  {
    id: 'rate-limit-banner',
    source: { symbol: 'RateLimitBanner', module: 'components-ai-agents' },
    name: 'RateLimitBanner',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Rate Limits',
    summary: 'Inline rate-limit notice with a countdown and a switch to a fallback model.',
    agentActions: [
      { label: 'Switch to fallback model', action: 'triggerFallback' },
      { label: 'Simulate 429 Limit', action: 'resetLimit' },
    ],
    reactCode: `<RateLimitBanner />`,
    render: () => <RateLimitBanner id="rate-limit-banner" />,
  },
  {
    id: 'mcp-server-roster',
    source: { symbol: 'McpServerRoster', module: 'components-ai-agents' },
    name: 'McpServerRoster',
    gesture: 'ai',
    gestureLabel: 'AI Agents · MCP Servers',
    summary: 'List of connected MCP servers with health status, tool counts and enable toggles.',
    agentActions: [
      { label: 'Toggle cloudflare-workers', action: 'toggleServer', payload: 'cloudflare-workers' },
      { label: 'Enable All MCP Servers', action: 'enableAll' },
    ],
    reactCode: `<McpServerRoster />`,
    render: () => <McpServerRoster id="mcp-server-roster" />,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // III. Tactile Micro-Interaction, Workspace & Media Blocks (Original 28)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'state-button',
    demoId: 'confirm-send',
    source: { symbol: 'StateButton', module: 'components' },
    name: 'ConfirmSend',
    gesture: 'press',
    gestureLabel: 'Press · Multi-Step Button',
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
    render: () => <StateButton id="confirm-send" />,
  },
  {
    id: 'scrub-panel',
    source: { symbol: 'ScrubPanel', module: 'components' },
    name: 'PathPanel',
    gesture: 'drag',
    gestureLabel: 'Drag · Scrub Rows',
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
    render: () => <ScrubPanel id="scrub-panel" />,
  },
  {
    id: 'slide-confirm',
    source: { symbol: 'SlideConfirm', module: 'components' },
    name: 'WakeSlider',
    gesture: 'drag',
    gestureLabel: 'Drag · Slide to Confirm',
    summary: 'Slide-to-confirm track for high-stakes actions; snaps back on early release and supports Enter.',
    agentActions: [
      { label: 'Commit Deploy', action: 'confirm' },
      { label: 'Reset Track', action: 'reset' },
    ],
    reactCode: `<SlideConfirm
  label="Slide to deploy production"
  confirmedLabel="Production deployed · v2.4.0"
/>`,
    render: () => <SlideConfirm id="slide-confirm" />,
  },
  {
    id: 'dynamic-island',
    source: { symbol: 'DynamicIsland', module: 'components' },
    name: 'DynamicIsland',
    gesture: 'press',
    gestureLabel: 'Press · Expanding Status Pill',
    summary: 'Status capsule that morphs between compact, active and expanded layouts.',
    agentActions: [
      { label: 'Mode: Compact', action: 'setMode', payload: 'compact' },
      { label: 'Mode: Active', action: 'setMode', payload: 'active' },
      { label: 'Mode: Expanded', action: 'setMode', payload: 'expanded' },
    ],
    reactCode: `<DynamicIsland defaultMode="active" />`,
    render: () => <DynamicIsland id="dynamic-island" />,
  },
  {
    id: 'morph-card',
    source: { symbol: 'MorphCard', module: 'components' },
    name: 'MorphCard',
    gesture: 'press',
    gestureLabel: 'Press · Inline Expand',
    summary: 'Summary row that expands in place into a budget editor without opening a modal.',
    agentActions: [
      { label: 'Expand Inline', action: 'open' },
      { label: 'Set Cap $5,000', action: 'setLimit', payload: 5000 },
      { label: 'Collapse', action: 'close' },
    ],
    reactCode: `<MorphCard defaultOpened={false} />`,
    render: () => <MorphCard id="morph-card" />,
  },
  {
    id: 'metric-ribbon',
    source: { symbol: 'MetricRibbon', module: 'components' },
    name: 'IncomeFlow',
    gesture: 'hover',
    gestureLabel: 'Data · Metric Bars',
    summary: 'Monthly volume bars with a rolling number readout and change badge on hover.',
    agentActions: [
      { label: 'Inspect Aug ($53.9k)', action: 'selectMonth', payload: 'Aug' },
      { label: 'Inspect Oct ($74.2k)', action: 'selectMonth', payload: 'Oct' },
      { label: 'Inspect Nov ($89.6k)', action: 'selectMonth', payload: 'Nov' },
    ],
    reactCode: `<MetricRibbon defaultMonth="Nov" />`,
    render: () => <MetricRibbon id="metric-ribbon" />,
  },
  {
    id: 'composer',
    demoId: 'ai-composer',
    source: { symbol: 'Composer', module: 'components' },
    name: 'AiComposer',
    gesture: 'ai',
    gestureLabel: 'AI Chat · Prompt Input',
    summary: 'Prompt input with context attachments, a model switcher and quick rewrite chips.',
    agentActions: [
      { label: 'Cycle Model', action: 'cycleModel' },
      {
        label: 'Fill sample prompt',
        action: 'type',
        payload: 'Turn the checkout modal into an inline card',
      },
      { label: 'Dispatch Prompt', action: 'submit' },
    ],
    reactCode: `<Composer
  onSend={(prompt) => console.log(prompt)}
/>`,
    render: () => <Composer id="ai-composer" />,
  },
  {
    id: 'thinking-morph',
    source: { symbol: 'ThinkingMorph', module: 'components' },
    name: 'ThinkingMorph',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Reasoning Trace',
    summary: 'Shimmering reasoning trace with a step list that settles into a result pill.',
    agentActions: [
      { label: 'Step 1: Analyzing', action: 'setStep', payload: 0 },
      { label: 'Step 2: Patching', action: 'setStep', payload: 1 },
      { label: 'Step 3: Artifact Ready', action: 'setStep', payload: 2 },
    ],
    reactCode: `<ThinkingMorph defaultStep={2} />`,
    render: () => <ThinkingMorph id="thinking-morph" />,
  },
  {
    id: 'command-palette',
    source: { symbol: 'CommandPalette', module: 'components' },
    name: 'CommandPalette',
    gesture: 'hover',
    gestureLabel: 'Overlays · Command Menu',
    summary: 'Searchable command menu with grouped commands, shortcut hints, keyboard navigation and undo.',
    agentActions: [
      { label: 'Filter "Audio"', action: 'search', payload: 'Audio' },
      { label: 'Clear Filter', action: 'search', payload: '' },
      { label: 'Execute Highlighted', action: 'execute' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <CommandPalette id="command-palette" />,
  },
  {
    id: 'toast-stack',
    source: { symbol: 'ToastStack', module: 'components' },
    name: 'ToastStack',
    gesture: 'hover',
    gestureLabel: 'Feedback · Toasts',
    summary: 'Stacked toast notifications that fan out on hover, with inline Undo.',
    agentActions: [
      { label: '+ Push Event Toast', action: 'pushToast' },
      { label: 'Fan Out Stack', action: 'setExpanded', payload: true },
      { label: 'Collapse Stack', action: 'setExpanded', payload: false },
      { label: 'Undo Latest', action: 'undoTop' },
    ],
    reactCode: `<ToastStack />`,
    render: () => <ToastStack id="toast-stack" />,
  },
  {
    id: 'split-compare',
    source: { symbol: 'SplitCompare', module: 'components' },
    name: 'SplitCompare',
    gesture: 'drag',
    gestureLabel: 'Drag · Before / After',
    summary: 'Draggable before-and-after slider for comparing two versions of a design.',
    agentActions: [
      { label: 'Reveal 25%', action: 'setSplit', payload: 25 },
      { label: 'Center 50%', action: 'setSplit', payload: 50 },
      { label: 'Reveal 80%', action: 'setSplit', payload: 80 },
    ],
    reactCode: `<SplitCompare defaultSplit={54} />`,
    render: () => <SplitCompare id="split-compare" />,
  },
  {
    id: 'rolling-number',
    demoId: 'rolling-odometer',
    source: { symbol: 'RollingNumber', module: 'components' },
    name: 'RollingOdometer',
    gesture: 'press',
    gestureLabel: 'Data · Rolling Number',
    summary: 'Per-digit rolling number for live metrics such as revenue or counters.',
    agentActions: [],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <OdometerPlayground />,
  },
  {
    id: 'otp-field',
    source: { symbol: 'OtpField', module: 'components-extended' },
    name: 'OneTimeCode',
    gesture: 'hover',
    gestureLabel: 'Forms · One-Time Code',
    summary: 'Six-digit verification code input with auto-advance, backspace navigation and paste support.',
    agentActions: [
      { label: 'Paste 428-910', action: 'fill', payload: '428910' },
      { label: 'Clear Slots', action: 'clear' },
    ],
    reactCode: `<OtpField defaultCode="4289" />`,
    render: () => <OtpField id="otp-field" />,
  },
  {
    id: 'pass-strength',
    source: { symbol: 'PassStrength', module: 'components-extended' },
    name: 'PassReveal',
    gesture: 'hover',
    gestureLabel: 'Forms · Password Strength',
    summary: 'Password field with reveal toggle, a four-step strength meter and rule checklist.',
    agentActions: [
      { label: 'Toggle Peek/Blur', action: 'toggleReveal' },
      { label: 'Weak Password', action: 'setPassword', payload: 'short' },
      { label: 'Vault Password', action: 'setPassword', payload: 'Juice#Craft2026!' },
    ],
    reactCode: `<PassStrength defaultValue="correct-horse-battery" />`,
    render: () => <PassStrength id="pass-strength" />,
  },
  {
    id: 'time-slot-picker',
    source: { symbol: 'TimeSlotPicker', module: 'components-extended' },
    name: 'StandingCalendar',
    gesture: 'press',
    gestureLabel: 'Forms · Booking Slots',
    summary: 'Pick a date and time slot for a booking, then confirm or reschedule in one tap.',
    agentActions: [
      { label: 'Select Thu 21', action: 'selectDay', payload: 'thu' },
      { label: 'Select 16:30 PST', action: 'selectSlot', payload: '16:30' },
      { label: 'Confirm Booking', action: 'book' },
    ],
    reactCode: `<TimeSlotPicker defaultDay="wed" defaultSlot="14:00" />`,
    render: () => <TimeSlotPicker id="time-slot-picker" />,
  },
  {
    id: 'radial-dial',
    source: { symbol: 'RadialDial', module: 'components-extended' },
    name: 'ContextGauge',
    gesture: 'drag',
    gestureLabel: 'Drag · Rotary Dial',
    summary: '270° dial with drag and keyboard steps, colored zones and a live value readout.',
    agentActions: [
      { label: 'Optimal (32%)', action: 'setValue', payload: 32 },
      { label: 'Elevated (68%)', action: 'setValue', payload: 68 },
      { label: 'Critical (92%)', action: 'setValue', payload: 92 },
    ],
    reactCode: `<RadialDial defaultValue={68} />`,
    render: () => <RadialDial id="radial-dial" />,
  },
  {
    id: 'swipe-card',
    source: { symbol: 'SwipeCard', module: 'components-extended' },
    name: 'SwipeActions',
    gesture: 'press',
    gestureLabel: 'Swipe · Row Actions',
    summary: 'Inbox rows that swipe to reveal Approve and Archive actions, with Undo.',
    agentActions: [
      { label: 'Peek Approve', action: 'peekApprove' },
      { label: 'Merge First PR', action: 'approveFirst' },
      { label: 'Reset Rows', action: 'reset' },
    ],
    reactCode: `<SwipeCard />`,
    render: () => <SwipeCard id="swipe-card" />,
  },
  {
    id: 'selection-toolbar',
    source: { symbol: 'SelectionToolbar', module: 'components-extended' },
    name: 'FormatBar',
    gesture: 'press',
    gestureLabel: 'Press · Floating Toolbar',
    summary: 'Floating text toolbar that switches between formatting controls and AI rewrite options.',
    agentActions: [
      { label: 'Toggle Code Style', action: 'toggleFormat', payload: 'code' },
      { label: 'Morph to AI Rewrite', action: 'openAi' },
      { label: 'Apply AI Tighten', action: 'applyAiPolish' },
    ],
    reactCode: `<SelectionToolbar />`,
    render: () => <SelectionToolbar id="selection-toolbar" />,
  },
  {
    id: 'data-grid',
    source: { symbol: 'DataGrid', module: 'components-extended' },
    name: 'InlineDataGrid',
    gesture: 'workspace',
    gestureLabel: 'Data · Editable Table',
    summary: 'Dense table with row selection, click-to-edit numeric cells and bulk actions.',
    agentActions: [
      { label: 'Edit Row 2 Quota', action: 'editSecondRow' },
      { label: 'Commit 980 RPS', action: 'commitSecondRow' },
      { label: 'Batch +200 RPS', action: 'boostSelected' },
    ],
    reactCode: `<DataGrid />`,
    render: () => <DataGrid id="data-grid" />,
  },
  {
    id: 'tree-explorer',
    source: { symbol: 'TreeExplorer', module: 'components-extended' },
    name: 'TreeExplorer',
    gesture: 'workspace',
    gestureLabel: 'Data · File Tree',
    summary: 'Collapsible file tree with active file selection and changed-line badges.',
    agentActions: [
      { label: 'Select behaviors.tsx', action: 'selectFile', payload: 'behaviors.tsx' },
      { label: 'Select sound.ts', action: 'selectFile', payload: 'sound.ts' },
      { label: 'Toggle src/ Folder', action: 'toggleFolder', payload: 'src' },
    ],
    reactCode: `<TreeExplorer />`,
    render: () => <TreeExplorer id="tree-explorer" />,
  },
  {
    id: 'resizable-split',
    source: { symbol: 'ResizableSplit', module: 'components-extended' },
    name: 'ResizablePanels',
    gesture: 'drag',
    gestureLabel: 'Layout · Resizable Panes',
    summary: 'Two-pane layout with a draggable divider, arrow-key resizing and double-click reset.',
    agentActions: [
      { label: 'Sidebar 28%', action: 'setRatio', payload: 28 },
      { label: 'Reset 50/50', action: 'reset50' },
      { label: 'Wide Nav 64%', action: 'setRatio', payload: 64 },
    ],
    reactCode: `<ResizableSplit defaultRatio={42} />`,
    render: () => <ResizableSplit id="resizable-split" />,
  },
  {
    id: 'filter-bar',
    source: { symbol: 'FilterBar', module: 'components-extended' },
    name: 'FilterTokens',
    gesture: 'workspace',
    gestureLabel: 'Data · Filter Bar',
    summary: 'Query filter tokens whose operators cycle on click, with live match counts.',
    agentActions: [
      { label: 'Cycle Status', action: 'cycleStatus' },
      { label: 'Cycle p99 Latency', action: 'cycleLatency' },
      { label: 'Toggle Region Token', action: 'toggleRegion' },
    ],
    reactCode: `<FilterBar />`,
    render: () => <FilterBar id="filter-bar" />,
  },
  {
    id: 'drawer-sheet',
    source: { symbol: 'DrawerSheet', module: 'components-extended' },
    name: 'VaulSheet',
    gesture: 'workspace',
    gestureLabel: 'Overlays · Bottom Sheet',
    summary: 'Bottom sheet that slides over the page and can be dragged down to dismiss.',
    agentActions: [
      { label: 'Open Rollback Sheet', action: 'open' },
      { label: 'Dismiss Sheet', action: 'close' },
    ],
    reactCode: `<DrawerSheet defaultOpen={false} />`,
    render: () => <DrawerSheet id="drawer-sheet" />,
  },
  {
    id: 'tabs-morph',
    source: { symbol: 'TabsMorph', module: 'components-extended' },
    name: 'WorkspaceTabs',
    gesture: 'workspace',
    gestureLabel: 'Layout · Tabs',
    summary: 'Tabs with arrow-key navigation and height-stable panels.',
    agentActions: [
      { label: 'Tab: Overview', action: 'setTab', payload: 'overview' },
      { label: 'Tab: Bindings', action: 'setTab', payload: 'bindings' },
      { label: 'Tab: Live Tail', action: 'setTab', payload: 'logs' },
    ],
    reactCode: `<TabsMorph />`,
    render: () => <TabsMorph id="tabs-morph" />,
  },
  {
    id: 'audio-wave-trim',
    source: { symbol: 'AudioWaveTrim', module: 'components-extended' },
    name: 'WaveTrim',
    gesture: 'ai',
    gestureLabel: 'Media · Audio Trim',
    summary: 'Audio waveform with draggable in/out handles for trimming a clip.',
    agentActions: [
      { label: 'Tighten Trim (5.6s→12.8s)', action: 'tightenTrim' },
      { label: 'Reset Full Window', action: 'resetTrim' },
    ],
    reactCode: `<AudioWaveTrim />`,
    render: () => <AudioWaveTrim id="audio-wave-trim" />,
  },
  {
    id: 'code-diff-reveal',
    source: { symbol: 'CodeDiffReveal', module: 'components-extended' },
    name: 'CodePatchMorph',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Code Diff',
    summary: 'Suggested code change shown as a diff that collapses into the applied result, with Undo.',
    agentActions: [
      { label: 'Apply AI Patch', action: 'apply' },
      { label: 'Revert to Diff', action: 'revert' },
    ],
    reactCode: `<CodeDiffReveal defaultApplied={false} />`,
    render: () => <CodeDiffReveal id="code-diff-reveal" />,
  },
  {
    id: 'skeleton-morph',
    source: { symbol: 'SkeletonMorph', module: 'components-extended' },
    name: 'SkeletonMorph',
    gesture: 'ai',
    gestureLabel: 'Feedback · Loading Skeleton',
    summary: 'Loading skeleton shaped like the final card that fades into real content.',
    agentActions: [
      { label: 'Show Loading Shimmer', action: 'setLoading', payload: true },
      { label: 'Resolve Loaded Card', action: 'setLoading', payload: false },
    ],
    reactCode: `<SkeletonMorph defaultLoading={false} />`,
    render: () => <SkeletonMorph id="skeleton-morph" />,
  },
  {
    id: 'transfer-list',
    source: { symbol: 'TransferList', module: 'components-extended' },
    name: 'SourceTransfer',
    gesture: 'workspace',
    gestureLabel: 'Data · Transfer List',
    summary: 'Move items between Available and Active lists with a live count.',
    agentActions: [
      { label: 'Toggle Postgres', action: 'toggleSource', payload: 'Postgres' },
      { label: 'Connect All Sources', action: 'connectAll' },
    ],
    reactCode: `<TransferList />`,
    render: () => <TransferList id="transfer-list" />,
  },

  // ── 7. RADIX PRIMITIVES (8 Blocks) ────────────────────────────
  {
    id: 'context-menu-kit',
    source: { symbol: 'ContextMenuKit', module: 'components-radix-primitives' },
    name: 'ContextMenuKit',
    gesture: 'foundation',
    gestureLabel: 'Menus · Right-Click Menu',
    summary: 'Right-click context menu with checkbox items, a radio group, typeahead and a destructive action.',
    agentActions: [
      { label: 'Open Context Menu', action: 'openContextMenu' },
      { label: 'Toggle Grid Overlay', action: 'toggleGrid' },
      { label: 'Set Zoom 200%', action: 'setZoomLevel', payload: '200%' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <ContextMenuKit id="context-menu-kit" />,
  },
  {
    id: 'menubar-kit',
    source: { symbol: 'MenubarKit', module: 'components-radix-primitives' },
    name: 'MenubarKit',
    gesture: 'foundation',
    gestureLabel: 'Menus · App Menubar',
    summary: 'Desktop-style menubar (File, Edit, View) with arrow-key switching and shortcut hints.',
    agentActions: [
      { label: 'Open File Menu', action: 'openMenu', payload: 'File' },
      { label: 'Toggle Rulers', action: 'runCommand', payload: 'toggle-rulers' },
      { label: 'New Window (⌘N)', action: 'runCommand', payload: 'new-window' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <MenubarKit id="menubar-kit" />,
  },
  {
    id: 'navigation-menu-kit',
    source: { symbol: 'NavigationMenuKit', module: 'components-radix-primitives' },
    name: 'NavigationMenuKit',
    gesture: 'foundation',
    gestureLabel: 'Navigation · Site Menu',
    summary: 'Top navigation with dropdown panels of rich links.',
    agentActions: [
      { label: 'Open Primitives', action: 'selectSection', payload: 'Primitives' },
      { label: 'Open Patterns', action: 'selectSection', payload: 'Patterns' },
      { label: 'Collapse Viewport', action: 'selectSection', payload: null },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <NavigationMenuKit id="navigation-menu-kit" />,
  },
  {
    id: 'toggle-toolbar-kit',
    source: { symbol: 'ToggleToolbarKit', module: 'components-radix-primitives' },
    name: 'ToggleToolbarKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Toolbar & Toggles',
    summary: 'Accessible toolbar combining formatting toggles, an alignment group and a pin toggle.',
    agentActions: [
      { label: 'Toggle Code Style', action: 'toggleStyle', payload: 'code' },
      { label: 'Align Center', action: 'setAlign', payload: 'center' },
      { label: 'Toggle Pin Toolbar', action: 'togglePin' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <ToggleToolbarKit id="toggle-toolbar-kit" />,
  },
  {
    id: 'scroll-area-kit',
    source: { symbol: 'ScrollAreaKit', module: 'components-radix-primitives' },
    name: 'ScrollAreaKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Scroll Area',
    summary: 'Scroll container with a custom scrollbar, edge fade masks and scroll progress.',
    agentActions: [
      { label: 'Jump to Top', action: 'scrollToPos', payload: 'top' },
      { label: 'Jump to 50%', action: 'scrollToPos', payload: 'mid' },
      { label: 'Jump to Bottom', action: 'scrollToPos', payload: 'bottom' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <ScrollAreaKit id="scroll-area-kit" />,
  },
  {
    id: 'aspect-ratio-kit',
    source: { symbol: 'AspectRatioKit', module: 'components-radix-primitives' },
    name: 'AspectRatioKit',
    gesture: 'foundation',
    gestureLabel: 'Layout · Aspect Ratio',
    summary: 'Media frame that keeps 16:9, 4:3, 1:1 or 9:16 proportions at any width.',
    agentActions: [
      { label: '16:9 Widescreen', action: 'setRatio', payload: '16:9' },
      { label: '1:1 Square', action: 'setRatio', payload: '1:1' },
      { label: '9:16 Vertical', action: 'setRatio', payload: '9:16' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { AspectRatio } from '@tokenroll/juice';

export default function Example() {
  return (
    <AspectRatio ratio={16 / 9}>
      <img
        src="https://images.example.com/cover.jpg"
        alt="Product cover"
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </AspectRatio>
  );
}`,
    render: () => <AspectRatioKit id="aspect-ratio-kit" />,
  },
  {
    id: 'alert-dialog-kit',
    source: { symbol: 'AlertDialogKit', module: 'components-radix-primitives' },
    name: 'AlertDialogKit',
    gesture: 'foundation',
    gestureLabel: 'Overlays · Alert Dialog',
    summary: 'Confirmation dialog for destructive actions that requires an explicit Cancel or Confirm.',
    agentActions: [
      { label: 'Open Revoke Alert', action: 'openAlert' },
      { label: 'Confirm Revocation', action: 'confirmRevoke' },
      { label: 'Cancel Alert', action: 'cancelAlert' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <AlertDialogKit id="alert-dialog-kit" />,
  },
  {
    id: 'collapsible-range-kit',
    source: { symbol: 'CollapsibleRangeKit', module: 'components-radix-primitives' },
    name: 'CollapsibleRangeKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Range & Collapsible',
    summary: 'Two-thumb range slider for min/max values, inside a collapsible advanced section.',
    agentActions: [
      { label: 'Set Band 20–75ms', action: 'setRange', payload: [20, 75] },
      { label: 'Toggle Threshold Drawer', action: 'toggleCollapsible' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <CollapsibleRangeKit id="collapsible-range-kit" />,
  },

  // ── 8. BASE UI COMPOUND PRIMITIVES (6 Blocks) ─────────────────
  {
    id: 'fieldset-form-kit',
    source: { symbol: 'FieldsetFormKit', module: 'components-base-ui' },
    name: 'FieldsetFormKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Validated Form',
    summary: 'Form fields with labels, descriptions and server-side error messages.',
    agentActions: [
      { label: 'Validate & Submit', action: 'submitValid' },
      { label: 'Inject Server Error', action: 'injectError' },
      { label: 'Clear Errors', action: 'clearErrors' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <FieldsetFormKit id="fieldset-form-kit" />,
  },
  {
    id: 'autocomplete-kit',
    source: { symbol: 'AutocompleteKit', module: 'components-base-ui' },
    name: 'AutocompleteKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Autocomplete',
    summary: 'Free-text input with suggestions; accepts custom values not in the list.',
    agentActions: [
      { label: 'Type Cache-Control', action: 'setInput', payload: 'Cache-Control' },
      { label: 'Accept HSTS Preset', action: 'acceptSuggestion', payload: 'Strict-Transport-Security' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <AutocompleteKit id="autocomplete-kit" />,
  },
  {
    id: 'checkbox-group-kit',
    source: { symbol: 'CheckboxGroupKit', module: 'components-base-ui' },
    name: 'CheckboxGroupKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Checkbox Group',
    summary: 'Checkbox group with a "Select all" parent that shows a mixed state.',
    agentActions: [
      { label: 'Toggle Select All', action: 'toggleParent' },
      { label: 'Toggle Write Scope', action: 'togglePermission', payload: 'write' },
      { label: 'Select Partial Subset', action: 'selectSubset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <CheckboxGroupKit id="checkbox-group-kit" />,
  },
  {
    id: 'number-scrub-field-kit',
    source: { symbol: 'NumberScrubFieldKit', module: 'components-base-ui' },
    name: 'NumberScrubFieldKit',
    gesture: 'drag',
    gestureLabel: 'Forms · Scrub Number',
    summary: 'Number field you can adjust by dragging its label (Shift ×10, Alt ×0.1).',
    agentActions: [
      { label: 'Set 120 FPS', action: 'setFps', payload: 120 },
      { label: 'Set 60 FPS', action: 'setFps', payload: 60 },
      { label: 'Set Damping 0.85', action: 'setDamping', payload: 0.85 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <NumberScrubFieldKit id="number-scrub-field-kit" />,
  },
  {
    id: 'meter-progress-kit',
    source: { symbol: 'MeterProgressKit', module: 'components-base-ui' },
    name: 'MeterProgressKit',
    gesture: 'foundation',
    gestureLabel: 'Feedback · Meter & Progress',
    summary: 'Threshold-aware meter next to determinate and indeterminate progress bars.',
    agentActions: [
      { label: 'Spike Meter to 92%', action: 'setMeterLoad', payload: 92 },
      { label: 'Indeterminate Progress', action: 'setProgressVal', payload: 'indeterminate' },
      { label: 'Complete Progress 100%', action: 'setProgressVal', payload: 100 },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <MeterProgressKit id="meter-progress-kit" />,
  },
  {
    id: 'preview-card-kit',
    source: { symbol: 'PreviewCardKit', module: 'components-base-ui' },
    name: 'PreviewCardKit',
    gesture: 'hover',
    gestureLabel: 'Overlays · Link Preview',
    summary: 'Hover or focus a link to see a preview card, with delays that prevent flicker.',
    agentActions: [
      { label: 'Preview @juice-ui/react', action: 'previewTarget', payload: '@juice-ui/react' },
      { label: 'Preview @juice-ui/vue', action: 'previewTarget', payload: '@juice-ui/vue' },
      { label: 'Preview joplo-core', action: 'previewTarget', payload: 'joplo-core' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <PreviewCardKit id="preview-card-kit" />,
  },

  // ── 9. PORTAL, FLOATING & STUDIO PRIMITIVES (6 Blocks) ────────
  {
    id: 'floating-popover-kit',
    source: { symbol: 'FloatingPopoverKit', module: 'components-portal-floating' },
    name: 'FloatingPopoverKit',
    gesture: 'workspace',
    gestureLabel: 'Overlays · Floating Popover',
    summary: 'Anchored popover that flips to stay on screen and returns focus on close.',
    agentActions: [
      { label: 'Open Floating Popover', action: 'openPopover' },
      { label: 'Flip to Top', action: 'setPlacement', payload: 'top' },
      { label: 'Close Popover', action: 'closePopover' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <FloatingPopoverKit id="floating-popover-kit" />,
  },
  {
    id: 'hover-preview-list',
    source: { symbol: 'HoverPreviewList', module: 'components-portal-floating' },
    name: 'HoverPreviewList',
    gesture: 'hover',
    gestureLabel: 'Overlays · Hover Preview',
    summary: 'Option list that previews each choice on hover and reverts unless you commit.',
    agentActions: [
      { label: 'Hover Preview Queue', action: 'previewOption', payload: 'queue' },
      { label: 'Commit Stream Worker', action: 'selectOption', payload: 'worker' },
    ],
    reactCode: `<HoverPreviewList />`,
    render: () => <HoverPreviewList id="hover-preview-list" />,
  },
  {
    id: 'breadcrumb-dropdown-bar',
    source: { symbol: 'BreadcrumbDropdownBar', module: 'components-portal-floating' },
    name: 'BreadcrumbDropdownBar',
    gesture: 'workspace',
    gestureLabel: 'Navigation · Breadcrumb Switcher',
    summary: 'Breadcrumb bar where each segment opens a list of sibling pages.',
    agentActions: [
      { label: 'Toggle Project Menu', action: 'toggleMenu' },
      { label: 'Switch to juice-ui', action: 'selectProject', payload: 'juice-ui' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <BreadcrumbDropdownBar id="breadcrumb-dropdown-bar" />,
  },
  {
    id: 'adaptive-toolbar-kit',
    source: { symbol: 'AdaptiveToolbarKit', module: 'components-portal-floating' },
    name: 'AdaptiveToolbarKit',
    gesture: 'workspace',
    gestureLabel: 'Layout · Responsive Toolbar',
    summary: 'Toolbar that collapses lower-priority actions into icons or an overflow menu as space shrinks.',
    agentActions: [
      { label: 'Compact Width (190px)', action: 'setToolbarWidth', payload: 190 },
      { label: 'Full Width (288px)', action: 'setToolbarWidth', payload: 288 },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { AdaptiveToolbar } from '@tokenroll/juice';

const actions = [
  { id: 'share', label: 'Share', priority: 3, onPress: () => console.log('share') },
  { id: 'duplicate', label: 'Duplicate', priority: 2, onPress: () => console.log('duplicate') },
  { id: 'export', label: 'Export', priority: 1, onPress: () => console.log('export') },
];

export default function Example() {
  return <AdaptiveToolbar label="Document actions" actions={actions} />;
}`,
    render: () => <AdaptiveToolbarKit id="adaptive-toolbar-kit" />,
  },
  {
    id: 'swatch-preview-matrix',
    source: { symbol: 'SwatchPreviewMatrix', module: 'components-portal-floating' },
    name: 'SwatchPreviewMatrix',
    gesture: 'hover',
    gestureLabel: 'Forms · Theme Swatches',
    summary: 'Theme swatch grid with live preview on hover and commit on click.',
    agentActions: [
      { label: 'Hover Preview Midnight', action: 'previewPalette', payload: 'midnight' },
      { label: 'Commit Blueprint', action: 'commitPalette', payload: 'blueprint' },
      { label: 'Rollback Preview', action: 'rollback' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { useState } from 'react';
import { SwatchGridPicker } from '@tokenroll/juice';

const palettes = [
  { id: 'porcelain', label: 'Porcelain', colors: ['#f6f6f4', '#0f0f0e', '#ff5a1f'] as const },
  { id: 'night', label: 'Night', colors: ['#0c0c0b', '#f3f3f0', '#6484ff'] as const },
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
    render: () => <SwatchPreviewMatrix id="swatch-preview-matrix" />,
  },
  {
    id: 'floating-inspector-sheet',
    source: { symbol: 'FloatingInspectorSheet', module: 'components-portal-floating' },
    name: 'FloatingInspectorSheet',
    gesture: 'workspace',
    gestureLabel: 'Overlays · Inspector Panel',
    summary: 'Side inspector panel showing a component source path, copy action and property checks.',
    agentActions: [
      { label: 'Inspect TokenButton', action: 'selectTarget', payload: 'TokenButton' },
      { label: 'Toggle Rule Filter', action: 'toggleRuleMode' },
      { label: 'Copy Source Path', action: 'copySource' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <FloatingInspectorSheet id="floating-inspector-sheet" />,
  },

  // ── 10. MEDIA, TIMELINE & WORKBENCH PRIMITIVES (6 Blocks) ─────
  {
    id: 'media-transport-dock',
    source: { symbol: 'MediaTransportDock', module: 'components-media-workbench' },
    name: 'MediaTransportDock',
    gesture: 'workspace',
    gestureLabel: 'Media · Playback Controls',
    summary: 'Playback bar with play/pause, previous/next step, speed and zoom controls.',
    agentActions: [
      { label: 'Play / Pause', action: 'togglePlay' },
      { label: 'Next Step', action: 'nextStep' },
      { label: 'Set 1.5x Speed', action: 'setSpeed', payload: '1.5x' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <MediaTransportDock id="media-transport-dock" />,
  },
  {
    id: 'idle-fullscreen-pill',
    source: { symbol: 'IdleFullscreenPill', module: 'components-media-workbench' },
    name: 'IdleFullscreenPill',
    gesture: 'hover',
    gestureLabel: 'Media · Auto-Hide Controls',
    summary: 'Presentation controls that fade out when idle and reappear on pointer move or focus.',
    agentActions: [
      { label: 'Simulate Pointer Idle', action: 'setIdle', payload: true },
      { label: 'Wake Transport Pill', action: 'setIdle', payload: false },
      { label: 'Next Scene Caption', action: 'nextCaption' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <IdleFullscreenPill id="idle-fullscreen-pill" />,
  },
  {
    id: 'draggable-snap-orb',
    source: { symbol: 'DraggableSnapOrb', module: 'components-media-workbench' },
    name: 'DraggableSnapOrb',
    gesture: 'drag',
    gestureLabel: 'Workspace · Floating Assistant',
    summary: 'Draggable floating button that snaps to the nearest corner and opens a quick note.',
    agentActions: [
      { label: 'Snap Top-Right', action: 'snapToCorner', payload: 'tr' },
      { label: 'Snap Bottom-Left', action: 'snapToCorner', payload: 'bl' },
      { label: 'Toggle Quick Popover', action: 'togglePopover' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <DraggableSnapOrb id="draggable-snap-orb" />,
  },
  {
    id: 'background-task-menu',
    source: { symbol: 'BackgroundTaskMenu', module: 'components-media-workbench' },
    name: 'BackgroundTaskMenu',
    gesture: 'workspace',
    gestureLabel: 'Feedback · Background Jobs',
    summary: 'Header button with a progress ring that opens a background job panel with cancel.',
    agentActions: [
      { label: 'Start Export Task', action: 'startJob' },
      { label: 'Advance +25% Frame', action: 'advanceJob' },
      { label: 'Cancel Export', action: 'cancelJob' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <BackgroundTaskMenu id="background-task-menu" />,
  },
  {
    id: 'copy-snippet-flash',
    source: { symbol: 'CopySnippetFlash', module: 'components-media-workbench' },
    name: 'CopySnippetFlash',
    gesture: 'press',
    gestureLabel: 'Feedback · Copy to Clipboard',
    summary: 'Command and URL snippets with a copy button that confirms success or failure.',
    agentActions: [
      { label: 'Copy CLI Command', action: 'copyCommand' },
      { label: 'Copy Share URL', action: 'copyShareUrl' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <CopySnippetFlash id="copy-snippet-flash" />,
  },
  {
    id: 'masked-secret-manager',
    source: { symbol: 'MaskedSecretManager', module: 'components-media-workbench' },
    name: 'MaskedSecretManager',
    gesture: 'workspace',
    gestureLabel: 'Forms · API Keys',
    summary: 'API key manager with masked values, replace/remove actions and connection checks.',
    agentActions: [
      { label: 'Test OpenAI Key', action: 'testConnection', payload: 'OpenAI' },
      { label: 'Rotate Anthropic Key', action: 'saveKey', payload: { provider: 'Anthropic', rawKey: 'sk-ant-api03-7742' } },
      { label: 'Remove Cloudflare Key', action: 'removeKey', payload: 'Cloudflare' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { MaskedSecretInput } from '@tokenroll/juice';

export default function Example() {
  return (
    <MaskedSecretInput
      label="Stripe secret key"
      onSave={(secret) => console.log('save', secret.length, 'chars')}
    />
  );
}`,
    render: () => <MaskedSecretManager id="masked-secret-manager" />,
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
    summary: 'Responsive site header with active link indicator, search, CTA and mobile menu.',
    agentActions: [
      { label: 'Navigate: Pricing', action: 'navigate', payload: 'pricing' },
      { label: 'Toggle Search', action: 'toggleSearch' },
      { label: 'Toggle Mobile Menu', action: 'toggleMenu' },
      { label: 'Trigger CTA', action: 'triggerCta' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <SiteHeader id="site-header" />,
  },
  {
    id: 'site-footer',
    source: { symbol: 'SiteFooter', module: 'components-web-blocks' },
    name: 'SiteFooter',
    gesture: 'foundation',
    gestureLabel: 'Website · Footer',
    summary: 'Multi-column footer with system status, link groups, newsletter signup and version.',
    agentActions: [
      { label: 'Subscribe Valid Email', action: 'subscribe', payload: 'dev@tokenroll.ai' },
      { label: 'Trigger Invalid Email', action: 'subscribe', payload: 'not-an-email' },
      { label: 'Reset Form', action: 'resetSubscription' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <SiteFooter id="site-footer" />,
  },
  {
    id: 'calendar-range-picker',
    source: { symbol: 'CalendarRangePicker', module: 'components-web-blocks' },
    name: 'CalendarRangePicker',
    gesture: 'foundation',
    gestureLabel: 'Forms · Date Range Calendar',
    summary: 'Month calendar for picking a date range, with hover preview, Today and quick presets.',
    agentActions: [
      { label: 'Preset: Last 7d', action: 'applyPreset', payload: '7d' },
      { label: 'Preset: Last 14d', action: 'applyPreset', payload: '14d' },
      { label: 'Next Month', action: 'nextMonth' },
      { label: 'Jump to Today', action: 'goToday' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { useState } from 'react';
import { CalendarRangePicker, type DateRange } from '@tokenroll/juice';

export default function Example() {
  const [range, setRange] = useState<DateRange>({ start: '2026-12-14', end: '2026-12-18' });

  return <CalendarRangePicker value={range} onChange={setRange} />;
}`,
    render: () => <CalendarRangePicker id="calendar-range-picker" />,
  },
  {
    id: 'multi-select',
    source: { symbol: 'MultiSelect', module: 'components-web-blocks' },
    name: 'MultiSelect',
    gesture: 'foundation',
    gestureLabel: 'Forms · Multi-Select',
    summary: 'Searchable multi-select with removable chips, Backspace removal and a selection count.',
    agentActions: [
      { label: 'Open Listbox', action: 'setOpen', payload: true },
      { label: 'Filter "edge"', action: 'setQuery', payload: 'edge' },
      { label: 'Clear Selection', action: 'clearAll' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <MultiSelect id="multi-select" />,
  },
  {
    id: 'step-wizard',
    source: { symbol: 'StepWizard', module: 'components-web-blocks' },
    name: 'StepWizard',
    gesture: 'foundation',
    gestureLabel: 'Forms · Step Wizard',
    summary: 'Three-step setup wizard with progress, per-step validation and a final review.',
    agentActions: [
      { label: 'Next Step', action: 'next' },
      { label: 'Previous Step', action: 'back' },
      { label: 'Complete Wizard', action: 'complete' },
      { label: 'Reset Wizard', action: 'reset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <StepWizard id="step-wizard" />,
  },
  {
    id: 'carousel',
    source: { symbol: 'Carousel', module: 'components-web-blocks' },
    name: 'Carousel',
    gesture: 'drag',
    gestureLabel: 'Data · Carousel',
    summary: 'Swipeable carousel with arrow controls, dot indicators and a slide counter.',
    agentActions: [
      { label: 'Next Slide', action: 'next' },
      { label: 'Previous Slide', action: 'prev' },
      { label: 'Jump to Slide 3', action: 'goTo', payload: 2 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <Carousel id="carousel" />,
  },
  {
    id: 'rich-text-editor',
    source: { symbol: 'RichTextEditor', module: 'components-web-content' },
    name: 'RichTextEditor',
    gesture: 'workspace',
    gestureLabel: 'Content · Markdown Editor',
    summary: 'Markdown editor with a formatting toolbar, ⌘B / ⌘I / ⌘K shortcuts, Write/Preview tabs and word count.',
    agentActions: [
      { label: 'Toggle Preview', action: 'setMode', payload: 'preview' },
      { label: 'Back to Write', action: 'setMode', payload: 'write' },
      { label: 'Insert Quote', action: 'format', payload: 'quote' },
      { label: 'Save Draft', action: 'save' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <RichTextEditor id="rich-text-editor" />,
  },
  {
    id: 'comment-thread',
    source: { symbol: 'CommentThread', module: 'components-web-content' },
    name: 'CommentThread',
    gesture: 'press',
    gestureLabel: 'Content · Comment Thread',
    summary: 'Threaded comments with upvotes, replies, role badges and a resolve toggle.',
    agentActions: [
      { label: 'Upvote Root', action: 'upvote', payload: 'c-1' },
      { label: 'Post Live Reply', action: 'reply', payload: { parentId: 'c-1', body: 'Verified in dark & solid modes as well.' } },
      { label: 'Resolve Thread', action: 'setResolved', payload: true },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <CommentThread id="comment-thread" />,
  },
  {
    id: 'activity-timeline',
    source: { symbol: 'ActivityTimeline', module: 'components-web-content' },
    name: 'ActivityTimeline',
    gesture: 'workspace',
    gestureLabel: 'Content · Activity Timeline',
    summary: 'Filterable timeline of releases, reviews and incidents with expandable details.',
    agentActions: [
      { label: 'Filter Releases', action: 'setFilter', payload: 'release' },
      { label: 'Show All', action: 'setFilter', payload: 'all' },
      { label: 'Log Milestone', action: 'logEvent', payload: { kind: 'release', title: 'v0.5.0 Website Pack tagged', detail: 'Published 11 everyday web blocks + atomic shadcn registry.' } },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <ActivityTimeline id="activity-timeline" />,
  },
  {
    id: 'area-chart',
    source: { symbol: 'AreaChart', module: 'components-web-content' },
    name: 'AreaChart',
    gesture: 'hover',
    gestureLabel: 'Data · Area Chart',
    summary: 'Area chart with 7D / 30D / 90D ranges, pointer and keyboard scrubbing and a live value readout.',
    agentActions: [
      { label: 'Range: 7D', action: 'setPeriod', payload: '7D' },
      { label: 'Range: 30D', action: 'setPeriod', payload: '30D' },
      { label: 'Range: 90D', action: 'setPeriod', payload: '90D' },
      { label: 'Inspect Peak Point', action: 'selectPoint', payload: 5 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <AreaChart id="area-chart" />,
  },
  {
    id: 'notification-center',
    source: { symbol: 'NotificationCenter', module: 'components-web-content' },
    name: 'NotificationCenter',
    gesture: 'press',
    gestureLabel: 'Content · Notification Inbox',
    summary: 'Notification inbox with unread count, All/Unread/Mentions filters, archive and mark-all-read.',
    agentActions: [
      { label: 'Filter Unread', action: 'setFilter', payload: 'unread' },
      { label: 'Mark All Read', action: 'markAllRead' },
      { label: 'Restore Demo Inbox', action: 'restore' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { useState } from 'react';
import { NotificationCenter, type InboxNotification } from '@tokenroll/juice';

const initialInbox: InboxNotification[] = [
  { id: 'n1', kind: 'mention', title: 'Ana mentioned you', detail: 'in Checkout redesign', time: '2m', unread: true },
  { id: 'n2', kind: 'release', title: 'v2.4.0 is live', detail: 'Production · fra, iad', time: '1h', unread: true },
  { id: 'n3', kind: 'reply', title: 'Marco replied', detail: 'Yes, it is behind a flag now.', time: '3h', unread: false },
];

export default function Example() {
  const [inbox, setInbox] = useState(initialInbox);

  return (
    <NotificationCenter
      title="Inbox"
      notifications={inbox}
      onNotificationsChange={setInbox}
    />
  );
}`,
    render: () => <NotificationCenter id="notification-center" />,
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
    summary: 'A light beam that travels around a card, input or pill while work is in progress.',
    agentActions: [
      { label: 'Toggle beam', action: 'toggleActive' },
      { label: 'Paint: cobalt', action: 'setPaint', payload: 'cobalt' },
      { label: 'Shape: input', action: 'setShape', payload: 'input' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { Beam } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ position: 'relative', padding: 20, borderRadius: 16 }}>
      <Beam active paint="signal" />
      Generating your report…
    </div>
  );
}`,
    render: () => <BeamCard id="beam-card" />,
  },
  {
    id: 'thinking-orb',
    source: { symbol: 'ThinkingOrbShowcase', module: 'components-ambient-ai' },
    name: 'ThinkingOrbShowcase',
    gesture: 'ai',
    gestureLabel: 'Ambient · Status Orb',
    summary: 'Small dot-matrix orb that signals reading, writing, working, done, warning or error.',
    agentActions: [
      { label: 'State: writing', action: 'setState', payload: 'writing' },
      { label: 'State: done', action: 'setState', payload: 'done' },
      { label: 'Size: 36', action: 'setSize', payload: 36 },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <ThinkingOrbShowcase id="thinking-orb" />,
  },
  {
    id: 'voice-glow',
    source: { symbol: 'VoiceGlowCard', module: 'components-ambient-ai' },
    name: 'VoiceGlowCard',
    gesture: 'ai',
    gestureLabel: 'Voice · Ambient Glow',
    summary: 'Soft glow that reacts to voice level while listening, thinking or speaking.',
    agentActions: [
      { label: 'State: listening', action: 'setState', payload: 'listening' },
      { label: 'State: speaking', action: 'setState', payload: 'speaking' },
      { label: 'Level 90%', action: 'setLevel', payload: 0.9 },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { VoiceGlow } from '@tokenroll/juice';

export default function Example() {
  return (
    <div style={{ position: 'relative', height: 160, borderRadius: 20 }}>
      <VoiceGlow state="listening" level={0.6} paint="cobalt" />
    </div>
  );
}`,
    render: () => <VoiceGlowCard id="voice-glow" />,
  },
  {
    id: 'voice-words',
    source: { symbol: 'VoiceWordsCaption', module: 'components-ambient-ai' },
    name: 'VoiceWordsCaption',
    gesture: 'ai',
    gestureLabel: 'Voice · Live Captions',
    summary: 'Word-by-word captions for dictation (heard) or playback (said), with play and pause.',
    agentActions: [
      { label: 'Play', action: 'play' },
      { label: 'Pause', action: 'pause' },
      { label: 'Mode: heard', action: 'setMode', payload: 'heard' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <VoiceWordsCaption id="voice-words" />,
  },
  {
    id: 'working-arc',
    source: { symbol: 'WorkingArcShowcase', module: 'components-ambient-ai' },
    name: 'WorkingArcShowcase',
    gesture: 'ai',
    gestureLabel: 'Ambient · Working Arc',
    summary: 'Rotating arc around an avatar or icon that shows an agent is busy.',
    agentActions: [
      { label: 'Toggle arc', action: 'toggleActive' },
      { label: 'Tone: emerald', action: 'setTone', payload: 'emerald' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { WorkingArc } from '@tokenroll/juice';

export default function Example() {
  return (
    <span style={{ position: 'relative', display: 'inline-grid', placeItems: 'center', width: 32, height: 32 }}>
      <img src="/avatar.png" alt="Build agent" width={32} height={32} style={{ borderRadius: '50%' }} />
      <WorkingArc active size={32} />
    </span>
  );
}`,
    render: () => <WorkingArcShowcase id="working-arc" />,
  },
  {
    id: 'rating-card',
    source: { symbol: 'RatingCard', module: 'components-app-patterns' },
    name: 'RatingCard',
    gesture: 'foundation',
    gestureLabel: 'Forms · Star Rating',
    summary: 'Star rating with hover preview, arrow keys, clear, and fractional read-only scores.',
    agentActions: [
      { label: 'Rate 5 stars', action: 'setRating', payload: 5 },
      { label: 'Rate 2 stars', action: 'setRating', payload: 2 },
      { label: 'Clear', action: 'clear' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <RatingCard id="rating-card" />,
  },
  {
    id: 'sortable-list',
    source: { symbol: 'SortableList', module: 'components-app-patterns' },
    name: 'SortableList',
    gesture: 'drag',
    gestureLabel: 'Drag · Sortable List',
    summary: 'Reorder tasks by drag, touch or keyboard, as a list or a two-lane board.',
    agentActions: [
      { label: 'Board view', action: 'setMode', payload: 'board' },
      { label: 'List view', action: 'setMode', payload: 'list' },
      { label: 'Move OPS-36 up', action: 'moveUp', payload: 'OPS-36' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <SortableList id="sortable-list" />,
  },
  {
    id: 'app-sidebar',
    source: { symbol: 'AppSidebar', module: 'components-app-patterns' },
    name: 'AppSidebar',
    gesture: 'workspace',
    gestureLabel: 'Navigation · App Sidebar',
    summary: 'Collapsible app sidebar with workspace switcher, grouped routes and active indicator.',
    agentActions: [
      { label: 'Go to Projects', action: 'navigate', payload: 'projects' },
      { label: 'Collapse', action: 'toggleCollapsed' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
import { AppSidebar } from '@tokenroll/juice';

export default function Example() {
  return (
    <AppSidebar
      defaultRoute="projects"
      onRouteChange={(route) => console.log('navigate', route)}
    />
  );
}`,
    render: () => <AppSidebar id="app-sidebar" />,
  },
  {
    id: 'questionnaire',
    source: { symbol: 'Questionnaire', module: 'components-app-patterns' },
    name: 'Questionnaire',
    gesture: 'foundation',
    gestureLabel: 'Forms · Questionnaire',
    summary: 'Multi-step review form with single choice, checklist and confidence steps, then a receipt.',
    agentActions: [
      { label: 'Choose "Queue worker"', action: 'chooseArea', payload: 'Queue worker' },
      { label: 'Next step', action: 'next' },
      { label: 'Reset', action: 'reset' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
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
    render: () => <Questionnaire id="questionnaire" />,
  },
  {
    id: 'input-button-group',
    source: { symbol: 'InputButtonGroupKit', module: 'components-app-patterns' },
    name: 'InputButtonGroupKit',
    gesture: 'foundation',
    gestureLabel: 'Forms · Input & Button Groups',
    summary: 'Inputs with prefix/suffix addons and attached button groups for URLs, amounts and presets.',
    agentActions: [
      { label: 'Currency: EUR', action: 'setCurrency', payload: 'EUR' },
      { label: 'Environment: Live', action: 'setEnvironment', payload: 'Live' },
      { label: 'Format: TOML', action: 'setFormat', payload: 'TOML' },
    ],
    reactCode: `import '@tokenroll/juice/tailwind.css';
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
    render: () => <InputButtonGroupKit id="input-button-group" />,
  },
  {
    id: 'agent-trace',
    source: { symbol: 'AgentTrace', module: 'components-app-patterns' },
    name: 'AgentTrace',
    gesture: 'ai',
    gestureLabel: 'AI Agents · Run Trace',
    summary: 'Waterfall trace of an agent run with nested spans, timing, tokens, cost and inputs/outputs.',
    agentActions: [
      { label: 'Inspect schema diff', action: 'inspect', payload: 'diff' },
      { label: 'Inspect patch', action: 'inspect', payload: 'patch' },
      { label: 'Toggle run', action: 'toggle', payload: 'run' },
    ],
    reactCode: `'use client';

import '@tokenroll/juice/tailwind.css';
import { useState } from 'react';
import { AgentTrace } from '@tokenroll/juice';

export default function Example() {
  const [selected, setSelected] = useState('run');

  return <AgentTrace selected={selected} onSelectedChange={setSelected} />;
}`,
    render: () => <AgentTrace id="agent-trace" />,
  },
];

function OdometerPlayground() {
  const [val, setVal] = useState(148920);
  return (
    <div className="j-slab j-fnd-card" style={{ padding: 14, gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--juice-mute)' }}>Annual Recurring Revenue</span>
        <Badge tone="ok">+24.8% YoY</Badge>
      </div>
      <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em' }}>
        <RollingNumber value={val} prefix="$" />
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {[
          { label: '-$1,250', delta: -1250 },
          { label: '+$4,800', delta: 4800 },
          { label: '+$25,000', delta: 25000 },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            className="j-chip"
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => setVal((v) => Math.max(0, v + btn.delta))}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}

