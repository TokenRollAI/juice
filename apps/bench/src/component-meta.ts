import { BLOCK_CATALOG, type BlockSpec } from './catalog.tsx';

// ───────────────────────────────────────────────────────────────────────────
// Task-oriented taxonomy
// ───────────────────────────────────────────────────────────────────────────

export type ComponentPillarId =
  | 'inputs'
  | 'overlays'
  | 'navigation'
  | 'data'
  | 'feedback'
  | 'ai'
  | 'ambient'
  | 'workspace';

export type ComponentViewTarget = 'overview' | string;

export type InstallMode = 'npm' | 'shadcn' | 'cli';

export const DEFAULT_COMPONENT_ID = 'overview';

export const PILLAR_DEFINITIONS: ReadonlyArray<{
  id: ComponentPillarId;
  label: string;
  description: string;
}> = [
  { id: 'inputs', label: 'Inputs & Forms', description: 'Buttons, fields, pickers and multi-step forms for collecting input.' },
  { id: 'overlays', label: 'Overlays & Menus', description: 'Dialogs, sheets, popovers, menus and the command palette.' },
  { id: 'navigation', label: 'Navigation & Layout', description: 'Headers, sidebars, tabs, breadcrumbs, toolbars and layout frames.' },
  { id: 'data', label: 'Data & Content', description: 'Tables, charts, timelines, comments, editors and live numbers.' },
  { id: 'feedback', label: 'Feedback & Motion', description: 'Confirmations, toasts, progress and tactile press, drag and swipe interactions.' },
  { id: 'ai', label: 'AI & Agents', description: 'Prompt inputs, reasoning traces, citations, approvals and agent run views.' },
  { id: 'ambient', label: 'Ambient & Voice', description: 'Quiet working indicators, glows and live captions for voice and background work.' },
  { id: 'workspace', label: 'Workspace & Media', description: 'Playback controls, audio trimming, floating helpers and background jobs.' },
];

type RawMetaEntry = {
  title: string;
  pillar: ComponentPillarId;
  order: number;
  /** Canonical short slugs that resolve to this page, e.g. `button` → `button-kit`. */
  aliases?: readonly string[];
  /** Extra search terms that are not in the title or summary. */
  keywords?: readonly string[];
  /** shadcn registry item name (apps/bench/public/r/<item>.json). */
  shadcn?: string;
};

const COMPONENT_META_MAP: Record<string, RawMetaEntry> = {
  // Inputs & Forms (24)
  'button-kit': { title: 'Button', pillar: 'inputs', order: 1, aliases: ['button'], shadcn: 'button' },
  'input-fields': { title: 'Text Field', pillar: 'inputs', order: 2, aliases: ['text-field', 'input', 'textfield'], shadcn: 'text-field' },
  'select-combobox': { title: 'Select', pillar: 'inputs', order: 3, aliases: ['select', 'combobox'] },
  'settings-rows': { title: 'Switch', pillar: 'inputs', order: 4, aliases: ['switch', 'settings'], keywords: ['toggle'], shadcn: 'switch' },
  'choice-cards': { title: 'Radio Cards', pillar: 'inputs', order: 5, aliases: ['radio', 'radio-card', 'radio-group'] },
  'checkbox-group-kit': { title: 'Checkbox Group', pillar: 'inputs', order: 6, aliases: ['checkbox', 'checkbox-group'] },
  'range-number-kit': { title: 'Slider & Number Field', pillar: 'inputs', order: 7, aliases: ['slider', 'number-field', 'stepper-input'] },
  'collapsible-range-kit': { title: 'Range Slider', pillar: 'inputs', order: 8, aliases: ['range-slider', 'dual-range', 'collapsible'] },
  'number-scrub-field-kit': { title: 'Scrub Number Field', pillar: 'inputs', order: 9, aliases: ['scrub-field'] },
  'calendar-range-picker': { title: 'Calendar & Date Range', pillar: 'inputs', order: 10, aliases: ['calendar', 'date-range-picker', 'date-picker'], keywords: ['date', 'schedule'], shadcn: 'calendar-range-picker' },
  'tag-calendar-kit': { title: 'Tag Input', pillar: 'inputs', order: 11, aliases: ['tags', 'tag-input'], keywords: ['date', 'calendar', 'chips'] },
  'time-slot-picker': { title: 'Time Slot Picker', pillar: 'inputs', order: 12, aliases: ['time-picker', 'booking'], keywords: ['date', 'calendar', 'schedule', 'appointment'] },
  'multi-select': { title: 'Multi-Select', pillar: 'inputs', order: 13, aliases: ['multiselect'] },
  'autocomplete-kit': { title: 'Autocomplete', pillar: 'inputs', order: 14, aliases: ['autocomplete'] },
  'otp-field': { title: 'One-Time Code', pillar: 'inputs', order: 15, aliases: ['otp', 'input-otp'], keywords: ['verification', '2fa'] },
  'pass-strength': { title: 'Password Strength', pillar: 'inputs', order: 16, aliases: ['password'] },
  'masked-secret-manager': { title: 'API Key Field', pillar: 'inputs', order: 17, aliases: ['secret-input', 'api-key'], keywords: ['token', 'secret'] },
  'input-button-group': { title: 'Input & Button Groups', pillar: 'inputs', order: 18, aliases: ['input-group', 'button-group'] },
  'rating-card': { title: 'Rating', pillar: 'inputs', order: 19, aliases: ['rating', 'stars'], shadcn: 'rating-card' },
  'fieldset-form-kit': { title: 'Form & Field', pillar: 'inputs', order: 20, aliases: ['form', 'field', 'fieldset'], keywords: ['validation'] },
  'step-wizard': { title: 'Step Wizard', pillar: 'inputs', order: 21, aliases: ['stepper', 'wizard'], keywords: ['onboarding'] },
  questionnaire: { title: 'Questionnaire', pillar: 'inputs', order: 22, aliases: ['survey'] },
  'file-dropzone': { title: 'File Upload', pillar: 'inputs', order: 23, aliases: ['dropzone', 'file-upload'] },
  'swatch-preview-matrix': { title: 'Theme Swatches', pillar: 'inputs', order: 24, aliases: ['swatch-picker', 'color-picker'] },

  // Overlays & Menus (13)
  'dialog-modal': { title: 'Dialog', pillar: 'overlays', order: 1, aliases: ['dialog', 'modal'], shadcn: 'dialog' },
  'alert-dialog-kit': { title: 'Alert Dialog', pillar: 'overlays', order: 2, aliases: ['alert-dialog', 'confirm-dialog'] },
  'drawer-sheet': { title: 'Drawer', pillar: 'overlays', order: 3, aliases: ['drawer', 'sheet', 'bottom-sheet'], shadcn: 'drawer-sheet' },
  'dropdown-menu-kit': { title: 'Dropdown Menu', pillar: 'overlays', order: 4, aliases: ['dropdown-menu', 'dropdown', 'menu'] },
  'context-menu-kit': { title: 'Context Menu', pillar: 'overlays', order: 5, aliases: ['context-menu', 'right-click-menu'] },
  'menubar-kit': { title: 'Menubar', pillar: 'overlays', order: 6, aliases: ['menubar'] },
  'popover-tooltip-kit': { title: 'Popover & Tooltip', pillar: 'overlays', order: 7, aliases: ['popover', 'tooltip'] },
  'floating-popover-kit': { title: 'Floating Popover', pillar: 'overlays', order: 8, aliases: ['floating-popover'] },
  'preview-card-kit': { title: 'Link Preview', pillar: 'overlays', order: 9, aliases: ['hover-card', 'preview-card', 'link-preview'] },
  'hover-preview-list': { title: 'Hover Preview List', pillar: 'overlays', order: 10, aliases: ['hover-preview'] },
  'command-palette': { title: 'Command Palette', pillar: 'overlays', order: 11, aliases: ['command', 'cmdk', 'command-menu'], keywords: ['search', 'launcher'] },
  'floating-inspector-sheet': { title: 'Inspector Panel', pillar: 'overlays', order: 12, aliases: ['inspector'] },
  'selection-toolbar': { title: 'Selection Toolbar', pillar: 'overlays', order: 13, aliases: ['floating-toolbar'] },

  // Navigation & Layout (13)
  'site-header': { title: 'Site Header', pillar: 'navigation', order: 1, aliases: ['header', 'navbar'], shadcn: 'site-header' },
  'site-footer': { title: 'Site Footer', pillar: 'navigation', order: 2, aliases: ['footer'], shadcn: 'site-footer' },
  'app-sidebar': { title: 'App Sidebar', pillar: 'navigation', order: 3, aliases: ['sidebar'] },
  'navigation-menu-kit': { title: 'Navigation Menu', pillar: 'navigation', order: 4, aliases: ['navigation-menu', 'nav-menu', 'mega-menu'] },
  'nav-pagination': { title: 'Breadcrumbs & Pagination', pillar: 'navigation', order: 5, aliases: ['pagination', 'breadcrumbs', 'breadcrumb'] },
  'breadcrumb-dropdown-bar': { title: 'Breadcrumb Switcher', pillar: 'navigation', order: 6, aliases: ['breadcrumb-select'] },
  'tabs-morph': { title: 'Tabs', pillar: 'navigation', order: 7, aliases: ['tabs'], shadcn: 'tabs-morph' },
  'accordion-kit': { title: 'Accordion', pillar: 'navigation', order: 8, aliases: ['accordion', 'disclosure'] },
  'toggle-toolbar-kit': { title: 'Toolbar & Toggle Group', pillar: 'navigation', order: 9, aliases: ['toolbar', 'toggle', 'toggle-group'] },
  'adaptive-toolbar-kit': { title: 'Responsive Toolbar', pillar: 'navigation', order: 10, aliases: ['adaptive-toolbar', 'overflow-toolbar'] },
  'resizable-split': { title: 'Resizable Panes', pillar: 'navigation', order: 11, aliases: ['resizable', 'splitter'] },
  'scroll-area-kit': { title: 'Scroll Area', pillar: 'navigation', order: 12, aliases: ['scroll-area'] },
  'aspect-ratio-kit': { title: 'Aspect Ratio', pillar: 'navigation', order: 13, aliases: ['aspect-ratio'] },

  // Data & Content (15)
  'data-grid': { title: 'Data Table', pillar: 'data', order: 1, aliases: ['table', 'data-table'] },
  'area-chart': { title: 'Area Chart', pillar: 'data', order: 2, aliases: ['chart'], shadcn: 'area-chart' },
  'metric-ribbon': { title: 'Metric Bars', pillar: 'data', order: 3, aliases: ['bar-chart'], shadcn: 'metric-ribbon' },
  'rolling-number': { title: 'Rolling Number', pillar: 'data', order: 4, aliases: ['number-ticker', 'odometer'] },
  'filter-bar': { title: 'Filter Bar', pillar: 'data', order: 5, aliases: ['filters'] },
  'tree-explorer': { title: 'File Tree', pillar: 'data', order: 6, aliases: ['tree', 'file-tree'] },
  'transfer-list': { title: 'Transfer List', pillar: 'data', order: 7 },
  'sortable-list': { title: 'Sortable List', pillar: 'data', order: 8, aliases: ['sortable', 'kanban'], keywords: ['drag', 'reorder'], shadcn: 'sortable-list' },
  carousel: { title: 'Carousel', pillar: 'data', order: 9, aliases: ['slider-gallery'] },
  'avatar-profile': { title: 'Avatar Group', pillar: 'data', order: 10, aliases: ['avatar', 'avatar-group'] },
  'rich-text-editor': { title: 'Markdown Editor', pillar: 'data', order: 11, aliases: ['markdown-editor', 'editor', 'rich-text'], shadcn: 'rich-text-editor' },
  'comment-thread': { title: 'Comment Thread', pillar: 'data', order: 12, aliases: ['comments'], shadcn: 'comment-thread' },
  'activity-timeline': { title: 'Activity Timeline', pillar: 'data', order: 13, aliases: ['timeline'], shadcn: 'activity-timeline' },
  'notification-center': { title: 'Notification Inbox', pillar: 'data', order: 14, aliases: ['notifications', 'inbox'], shadcn: 'notification-center' },
  'split-compare': { title: 'Before / After', pillar: 'data', order: 15, aliases: ['compare', 'before-after'] },

  // Feedback & Motion (13)
  'state-button': { title: 'State Button', pillar: 'feedback', order: 1, aliases: ['payment-button'], shadcn: 'state-button' },
  'slide-confirm': { title: 'Slide to Confirm', pillar: 'feedback', order: 2, aliases: ['slide-to-confirm'], shadcn: 'slide-confirm' },
  'scrub-panel': { title: 'Scrub Panel', pillar: 'feedback', order: 3, shadcn: 'scrub-panel' },
  'dynamic-island': { title: 'Dynamic Island', pillar: 'feedback', order: 4, aliases: ['status-pill'], shadcn: 'dynamic-island' },
  'morph-card': { title: 'Morph Card', pillar: 'feedback', order: 5 },
  'toast-stack': { title: 'Toast', pillar: 'feedback', order: 6, aliases: ['toast', 'toaster', 'sonner'], shadcn: 'toast-stack' },
  'swipe-card': { title: 'Swipe Actions', pillar: 'feedback', order: 7, aliases: ['swipe-actions'] },
  'radial-dial': { title: 'Radial Dial', pillar: 'feedback', order: 8, aliases: ['dial', 'knob'] },
  'alert-progress': { title: 'Alert & Progress', pillar: 'feedback', order: 9, aliases: ['alert', 'progress'] },
  'meter-progress-kit': { title: 'Meter', pillar: 'feedback', order: 10, aliases: ['meter'] },
  'skeleton-morph': { title: 'Skeleton', pillar: 'feedback', order: 11, aliases: ['skeleton'] },
  'empty-state-card': { title: 'Empty State', pillar: 'feedback', order: 12, aliases: ['empty-state'] },
  'copy-snippet-flash': { title: 'Copy Snippet', pillar: 'feedback', order: 13, aliases: ['copy-button', 'copy-snippet', 'snippet'], keywords: ['clipboard'] },

  // AI & Agents (19)
  'thinking-morph': { title: 'Reasoning Trace', pillar: 'ai', order: 1, aliases: ['reasoning'], keywords: ['thinking'], shadcn: 'thinking-morph' },
  composer: { title: 'Prompt Composer', pillar: 'ai', order: 2, aliases: ['prompt-composer', 'prompt-input', 'chat-input'] },
  'slash-mention-composer': { title: 'Slash & Mention Input', pillar: 'ai', order: 3, aliases: ['mentions', 'slash-commands'] },
  'model-effort-picker': { title: 'Model & Effort Picker', pillar: 'ai', order: 4, aliases: ['model-picker'] },
  'context-budget-meter': { title: 'Context Budget', pillar: 'ai', order: 5, aliases: ['token-budget'] },
  'grounded-answer': { title: 'Cited Answer', pillar: 'ai', order: 6, aliases: ['citations'] },
  'message-branch-thread': { title: 'Message Branches', pillar: 'ai', order: 7, aliases: ['branches'] },
  'model-arena-compare': { title: 'Model Comparison', pillar: 'ai', order: 8, aliases: ['arena'] },
  'vision-region-ask': { title: 'Screenshot Q&A', pillar: 'ai', order: 9, aliases: ['vision'] },
  'tool-approval-gate': { title: 'Tool Approval', pillar: 'ai', order: 10, aliases: ['approval', 'human-in-the-loop'], keywords: ['hitl', 'confirm'], shadcn: 'tool-approval-gate' },
  'agent-trace': { title: 'Agent Run Trace', pillar: 'ai', order: 11, aliases: ['trace', 'waterfall'], keywords: ['observability', 'spans'], shadcn: 'agent-trace' },
  'agent-plan-checklist': { title: 'Agent Plan', pillar: 'ai', order: 12, aliases: ['plan', 'checklist'] },
  'subagent-swarm-board': { title: 'Parallel Agents', pillar: 'ai', order: 13, aliases: ['workers'] },
  'artifact-canvas': { title: 'Artifact Viewer', pillar: 'ai', order: 14, aliases: ['artifact'] },
  'code-diff-reveal': { title: 'Code Diff', pillar: 'ai', order: 15, aliases: ['diff'] },
  'terminal-stream-card': { title: 'Terminal Output', pillar: 'ai', order: 16, aliases: ['terminal'] },
  'agent-memory-store': { title: 'Agent Memory', pillar: 'ai', order: 17, aliases: ['memory'] },
  'mcp-server-roster': { title: 'MCP Servers', pillar: 'ai', order: 18, aliases: ['mcp'] },
  'rate-limit-banner': { title: 'Rate Limit Notice', pillar: 'ai', order: 19, aliases: ['rate-limit'] },

  // Ambient & Voice (6)
  'beam-card': { title: 'Beam', pillar: 'ambient', order: 1, aliases: ['beam', 'border-beam'], shadcn: 'beam-card' },
  'thinking-orb': { title: 'Thinking Orb', pillar: 'ambient', order: 2, aliases: ['orb', 'status-orb'], shadcn: 'thinking-orb' },
  'working-arc': { title: 'Working Arc', pillar: 'ambient', order: 3, aliases: ['arc', 'busy-indicator'] },
  'voice-glow': { title: 'Voice Glow', pillar: 'ambient', order: 4, aliases: ['glow'] },
  'voice-words': { title: 'Voice Captions', pillar: 'ambient', order: 5, aliases: ['captions', 'subtitles'] },
  'voice-orb-session': { title: 'Voice Session', pillar: 'ambient', order: 6, aliases: ['voice'] },

  // Workspace & Media (5)
  'media-transport-dock': { title: 'Playback Controls', pillar: 'workspace', order: 1, aliases: ['media-controls', 'player'] },
  'audio-wave-trim': { title: 'Audio Trim', pillar: 'workspace', order: 2, aliases: ['waveform', 'audio-trim'] },
  'idle-fullscreen-pill': { title: 'Auto-Hide Controls', pillar: 'workspace', order: 3, aliases: ['auto-hide'] },
  'draggable-snap-orb': { title: 'Floating Assistant', pillar: 'workspace', order: 4, aliases: ['floating-button', 'snap-orb'] },
  'background-task-menu': { title: 'Background Jobs', pillar: 'workspace', order: 5, aliases: ['progress-ring', 'task-progress'] },
};

/** Source module (without the `components-` prefix) of every symbol used in Code examples; used for CLI imports. */
const SYMBOL_MODULE: Record<string, string> = {
  Accordion: 'composable', ActivityTimeline: 'web-content', AdaptiveToolbar: 'portal-floating', AgentMemoryStore: 'ai-agents',
  AgentPlanChecklist: 'ai-agents', AgentTrace: 'app-patterns', Alert: 'foundation-nav', AlertDialog: 'radix-primitives',
  AppSidebar: 'app-patterns', AreaChart: 'web-content', ArtifactCanvas: 'ai-agents', AspectRatio: 'radix-primitives',
  AudioWaveTrim: 'extended', Autocomplete: 'base-ui', Avatar: 'composable', Badge: 'components', Beam: 'ambient-ai',
  BeamCard: 'ambient-ai', BreadcrumbSelect: 'portal-floating', Breadcrumbs: 'foundation-nav', Button: 'foundation-forms',
  ButtonGroup: 'app-patterns', CalendarRangePicker: 'web-blocks', Carousel: 'web-blocks', CarouselSlide: 'web-blocks',
  ChartPeriod: 'web-content', Checkbox: 'components', CheckboxGroup: 'base-ui', CodeDiffReveal: 'extended',
  Collapsible: 'radix-primitives', CommandPalette: 'components', CommentThread: 'web-content', Composer: 'components',
  ContextBudgetMeter: 'ai-chat', ContextMenu: 'radix-primitives', CopySnippet: 'media-workbench', CornerSnapOrb: 'media-workbench',
  DataGrid: 'extended', DateRange: 'web-blocks', Dialog: 'composable', DialogModal: 'foundation-nav', DrawerSheet: 'extended',
  DropdownMenu: 'composable', DualRangeSlider: 'radix-primitives', DynamicIsland: 'components', EmptyState: 'foundation-nav',
  Field: 'base-ui', Fieldset: 'base-ui', FileDropzone: 'foundation-forms', FilterBar: 'extended', FloatingPopover: 'portal-floating',
  Form: 'base-ui', GroundedAnswer: 'ai-chat', HoverPreviewList: 'portal-floating', IdleAutoHideBar: 'media-workbench',
  InboxNotification: 'web-content', InputButtonGroupKit: 'app-patterns', InputGroup: 'app-patterns', InputGroupAddon: 'app-patterns',
  InputGroupInput: 'app-patterns', InspectorSheet: 'portal-floating', MaskedSecretInput: 'media-workbench', McpServerRoster: 'ai-agents',
  MediaTransport: 'media-workbench', Menubar: 'radix-primitives', MessageBranchThread: 'ai-chat', Meter: 'base-ui',
  MetricRibbon: 'components', ModelArenaCompare: 'ai-chat', ModelEffortPicker: 'ai-chat', MorphCard: 'components',
  MultiSelect: 'web-blocks', NavigationMenu: 'radix-primitives', NotificationCenter: 'web-content', NumberField: 'foundation-forms',
  OtpField: 'extended', Pagination: 'foundation-nav', PassStrength: 'extended', Popover: 'composable', PreviewCard: 'base-ui',
  PriorityTask: 'app-patterns', Progress: 'base-ui', ProgressRing: 'media-workbench', Questionnaire: 'app-patterns',
  QuestionnaireState: 'app-patterns', RadialDial: 'extended', RadioCard: 'foundation-forms', RateLimitBanner: 'ai-agents',
  Rating: 'app-patterns', RatingCard: 'app-patterns', ResizableSplit: 'extended', RichTextEditor: 'web-content',
  RollingNumber: 'components', ScrollArea: 'radix-primitives', ScrubNumberField: 'base-ui', ScrubPanel: 'components',
  Select: 'foundation-forms', SelectionToolbar: 'extended', SiteFooter: 'web-blocks', SiteHeader: 'web-blocks',
  SkeletonMorph: 'extended', SlashMentionComposer: 'ai-chat', SlideConfirm: 'components', Slider: 'foundation-forms',
  SortableList: 'app-patterns', SplitCompare: 'components', StateButton: 'components', StepWizard: 'web-blocks',
  StepWizardData: 'web-blocks', SubagentSwarmBoard: 'ai-agents', SwatchGridPicker: 'portal-floating', SwipeCard: 'extended',
  Switch: 'components', TabsMorph: 'extended', Tag: 'components', TaskProgressCard: 'media-workbench', TerminalStreamCard: 'ai-agents',
  TextField: 'foundation-forms', ThinkingMorph: 'components', ThinkingOrb: 'ambient-ai', ThinkingOrbShowcase: 'ambient-ai',
  ThinkingOrbState: 'ambient-ai', ThreadComment: 'web-content', TimeSlotPicker: 'extended', TimelineEvent: 'web-content',
  ToastStack: 'components', Toggle: 'radix-primitives', ToggleGroup: 'radix-primitives', ToggleGroupItem: 'radix-primitives',
  ToolApprovalGate: 'ai-agents', Toolbar: 'radix-primitives', Tooltip: 'portal-floating', TransferList: 'extended',
  TreeExplorer: 'extended', VisionRegionAsk: 'ai-chat', VoiceGlow: 'ambient-ai', VoiceGlowCard: 'ambient-ai',
  VoiceOrbSession: 'ai-chat', VoiceWords: 'ambient-ai', VoiceWordsCaption: 'ambient-ai', WorkingArc: 'ambient-ai',
  WorkingArcShowcase: 'ambient-ai',
};

// ───────────────────────────────────────────────────────────────────────────
// Code examples
// ───────────────────────────────────────────────────────────────────────────

const NPM_PACKAGE = '@tokenroll/juice';
const NPM_CSS = "import '@tokenroll/juice/tailwind.css';";
const CLI_DIR = '@/components/juice';

function isFullModule(code: string): boolean {
  return /^(['"]use client['"]|import |export )/.test(code);
}

function wrapFragment(block: BlockSpec): string {
  const body = block.reactCode.trim();
  const tags = Array.from(new Set(Array.from(body.matchAll(/<([A-Z][A-Za-z0-9]*)/g), (m) => m[1]!)));
  const needsClient = /\bon[A-Z]\w*=\{/.test(body) || /\buse[A-Z]\w*\(/.test(body);
  const topLevel = body.split('\n').filter((line) => /^<[A-Z]/.test(line)).length;
  const fragment = topLevel > 1;
  const indented = body
    .split('\n')
    .map((line) => (fragment ? '      ' : '    ') + line)
    .join('\n');
  const returned = fragment ? `    <>\n${indented}\n    </>` : indented;
  return `${needsClient ? "'use client';\n\n" : ''}${NPM_CSS}
import { ${tags.join(', ')} } from '${NPM_PACKAGE}';

export default function Example() {
  return (
${returned}
  );
}`;
}

type ParsedImport = { specifiers: string[]; start: number; end: number };

function findPackageImports(code: string): ParsedImport[] {
  const out: ParsedImport[] = [];
  const re = /import \{([^}]*)\} from '@tokenroll\/juice';\n?/g;
  for (const m of code.matchAll(re)) {
    out.push({
      specifiers: m[1]!.split(',').map((s) => s.trim()).filter(Boolean),
      start: m.index!,
      end: m.index! + m[0].length,
    });
  }
  return out;
}

function formatImport(specifiers: readonly string[], from: string): string {
  const one = `import { ${specifiers.join(', ')} } from '${from}';`;
  if (one.length <= 100) return one;
  return `import {\n${specifiers.map((s) => `  ${s},`).join('\n')}\n} from '${from}';`;
}

const SHADCN_SHARED_SYMBOL_ITEM: Record<string, string> = {
  Button: 'button',
  IconButton: 'button',
  TextField: 'text-field',
  Switch: 'switch',
  Dialog: 'dialog',
  Badge: 'primitives',
  Kbd: 'primitives',
  Tag: 'primitives',
  Chip: 'primitives',
  SegmentedControl: 'primitives',
  Checkbox: 'primitives',
  RollingNumber: 'primitives',
};

function rewriteForLocalSource(code: string, entry: EnrichedComponentEntry, mode: 'shadcn' | 'cli'): string {
  const imports = findPackageImports(code);
  if (imports.length === 0) return code;
  const specifiers = imports.flatMap((i) => i.specifiers);
  let replacement: string;
  if (mode === 'shadcn' && entry.shadcnItem) {
    const byItem = new Map<string, string[]>();
    for (const spec of specifiers) {
      const symbol = spec.replace(/^type\s+/, '');
      const item = SHADCN_SHARED_SYMBOL_ITEM[symbol] ?? entry.shadcnItem;
      byItem.set(item, [...(byItem.get(item) ?? []), spec]);
    }
    replacement = Array.from(byItem, ([item, specs]) => formatImport(specs, `${CLI_DIR}/${item}`)).join('\n') + '\n';
  } else {
    const byModule = new Map<string, string[]>();
    for (const spec of specifiers) {
      const symbol = spec.replace(/^type\s+/, '');
      const mod = SYMBOL_MODULE[symbol] ?? entry.block.source.module.replace(/^components-/, '');
      const file = mod === 'components' ? 'components' : `components-${mod}`;
      byModule.set(file, [...(byModule.get(file) ?? []), spec]);
    }
    replacement = Array.from(byModule, ([file, specs]) => formatImport(specs, `${CLI_DIR}/${file}`)).join('\n') + '\n';
  }
  let result = code;
  for (const imp of [...imports].reverse()) {
    const isFirst = imp === imports[0];
    result = result.slice(0, imp.start) + (isFirst ? replacement : '') + result.slice(imp.end);
  }
  const css = mode === 'cli' ? `import '${CLI_DIR}/juice.css';` : '';
  result = result.replace(`${NPM_CSS}\n`, css ? `${css}\n` : '');
  return result;
}

export function buildReactExampleCode(entry: EnrichedComponentEntry, installMode: InstallMode = 'npm'): string {
  const raw = entry.block.reactCode.trim();
  const npm = isFullModule(raw) ? raw : wrapFragment(entry.block);
  if (installMode === 'npm') return npm;
  return rewriteForLocalSource(npm, entry, installMode);
}

function deriveImportLine(code: string): string {
  const specifiers = findPackageImports(code).flatMap((i) => i.specifiers);
  return specifiers.length > 0
    ? `import { ${specifiers.join(', ')} } from '${NPM_PACKAGE}';`
    : `import '${NPM_PACKAGE}';`;
}

// ───────────────────────────────────────────────────────────────────────────
// Vue 3 examples (only components that ship in @tokenroll/juice-vue)
// ───────────────────────────────────────────────────────────────────────────

const VUE_EXAMPLES: Record<string, { imports: string[]; setup?: string; template: string }> = {
  // `setup` lines run inside <script setup>; `ref` is auto-imported from 'vue' when used.
  'settings-rows': {
    imports: ['JSwitch'],
    setup: "const previews = ref(true);",
    template: '<JSwitch v-model="previews" />',
  },
  'state-button': {
    imports: ['JStateButton'],
    template: '<JStateButton title="Wire transfer" recipient="billing@acme.dev" :amount="1280" />',
  },
  'scrub-panel': { imports: ['JScrubPanel'], template: '<JScrubPanel :tension="72" :radius="14" swatch="cobalt" />' },
  'slide-confirm': {
    imports: ['JSlideConfirm'],
    template: '<JSlideConfirm label="Slide to deploy production" confirmed-label="Production deployed · v2.4.0" />',
  },
  'dynamic-island': {
    imports: ['JDynamicIsland'],
    setup: "const mode = ref<'compact' | 'active' | 'expanded'>('active');",
    template: '<JDynamicIsland v-model:mode="mode" />',
  },
  'morph-card': { imports: ['JMorphCard'], template: '<JMorphCard :opened="false" />' },
  'toast-stack': { imports: ['JToastStack'], template: '<JToastStack />' },
  composer: {
    imports: ['JComposer'],
    setup: "const prompt = ref('');\nconst send = (text: string) => console.log(text);",
    template: '<JComposer v-model="prompt" @send="send" />',
  },
  'thinking-morph': {
    imports: ['JThinkingMorph'],
    setup: "const step = ref(2);",
    template: '<JThinkingMorph v-model:step="step" />',
  },
  'tool-approval-gate': {
    imports: ['JToolApprovalGate'],
    template: '<JToolApprovalGate tool="db.migrate" command="ALTER TABLE users DROP COLUMN legacy_token;" />',
  },
  'grounded-answer': {
    imports: ['JGroundedAnswer'],
    setup: "const citation = ref(1);",
    template: '<JGroundedAnswer v-model:active-citation="citation" />',
  },
  'context-budget-meter': {
    imports: ['JContextBudgetMeter'],
    setup: "const compacted = ref(false);",
    template: '<JContextBudgetMeter v-model:compacted="compacted" />',
  },
  'subagent-swarm-board': { imports: ['JSubagentSwarmBoard'], template: '<JSubagentSwarmBoard />' },
  'rolling-number': {
    imports: ['JRollingNumber'],
    setup: "const revenue = ref(148920);",
    template: '<JRollingNumber :value="revenue" prefix="$" />',
  },
};

export function buildVueExampleCode(entry: EnrichedComponentEntry): { code: string; supported: boolean } {
  const vue = VUE_EXAMPLES[entry.block.id];
  if (!vue) {
    return {
      supported: false,
      code: `<!--
  ${entry.title} is React-only for now.
  @tokenroll/juice-vue ships: JSwitch, JStateButton, JScrubPanel, JSlideConfirm,
  JDynamicIsland, JMorphCard, JToastStack, JComposer, JThinkingMorph,
  JToolApprovalGate, JGroundedAnswer, JContextBudgetMeter, JSubagentSwarmBoard
  and JRollingNumber. Switch to the React tab for ${entry.title} usage.
-->`,
    };
  }
  const usesRef = /\bref[<(]/.test(vue.setup ?? '');
  return {
    supported: true,
    code: `<script setup lang="ts">
${usesRef ? "import { ref } from 'vue';\n" : ''}import { JProvider, ${vue.imports.join(', ')} } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
${vue.setup ? `\n${vue.setup}\n` : ''}</script>

<template>
  <JProvider :default-sound="false">
    ${vue.template}
  </JProvider>
</template>`,
  };
}

// ───────────────────────────────────────────────────────────────────────────
// Enriched entries, lookup & search
// ───────────────────────────────────────────────────────────────────────────

export type EnrichedComponentEntry = {
  block: BlockSpec;
  title: string;
  pillarId: ComponentPillarId;
  pillarLabel: string;
  /** Public exports used by the React example (what you import). */
  primitives: readonly string[];
  order: number;
  aliases: readonly string[];
  shadcnItem: string | null;
  /** One-line npm import, e.g. `import { Button } from '@tokenroll/juice';`. */
  importLine: string;
  keywords: readonly string[];
};

export type PillarGroup = {
  id: ComponentPillarId;
  label: string;
  description: string;
  entries: EnrichedComponentEntry[];
};

function enrich(block: BlockSpec): EnrichedComponentEntry {
  const meta = COMPONENT_META_MAP[block.id];
  if (!meta) throw new Error(`[component-meta] Missing taxonomy entry for "${block.id}"`);
  const pillar = PILLAR_DEFINITIONS.find((p) => p.id === meta.pillar)!;
  const partial: EnrichedComponentEntry = {
    block,
    title: meta.title,
    pillarId: meta.pillar,
    pillarLabel: pillar.label,
    primitives: [],
    order: meta.order,
    aliases: meta.aliases ?? [],
    shadcnItem: meta.shadcn ?? null,
    importLine: '',
    keywords: meta.keywords ?? [],
  };
  const npm = buildReactExampleCode(partial, 'npm');
  const primitives = findPackageImports(npm)
    .flatMap((i) => i.specifiers)
    .filter((s) => !s.startsWith('type '));
  return { ...partial, primitives, importLine: deriveImportLine(npm) };
}

const ALL_ENTRIES = BLOCK_CATALOG.map(enrich);

export const PILLAR_GROUPS: readonly PillarGroup[] = PILLAR_DEFINITIONS.map((pillar) => ({
  id: pillar.id,
  label: pillar.label,
  description: pillar.description,
  entries: ALL_ENTRIES.filter((entry) => entry.pillarId === pillar.id).sort((a, b) => a.order - b.order),
}));

export const ORDERED_COMPONENTS: readonly EnrichedComponentEntry[] = PILLAR_GROUPS.flatMap((group) => group.entries);

export const COMPONENT_COUNT: number = ORDERED_COMPONENTS.length;

const BY_KEY = new Map<string, EnrichedComponentEntry>();
for (const entry of ORDERED_COMPONENTS) {
  const keys = [entry.block.id, entry.block.demoId, ...entry.aliases].filter((k): k is string => Boolean(k));
  for (const key of keys) {
    const existing = BY_KEY.get(key);
    if (existing && existing !== entry) {
      throw new Error(`[component-meta] Slug "${key}" maps to both "${existing.block.id}" and "${entry.block.id}"`);
    }
    BY_KEY.set(key, entry);
  }
}
for (const id of Object.keys(COMPONENT_META_MAP)) {
  if (!ALL_ENTRIES.some((e) => e.block.id === id)) {
    throw new Error(`[component-meta] Taxonomy entry "${id}" has no catalog block`);
  }
}

export function findComponentEntry(idOrAlias: string | null | undefined): EnrichedComponentEntry | null {
  if (!idOrAlias) return null;
  return BY_KEY.get(idOrAlias.trim().toLowerCase()) ?? null;
}

export function resolveComponentView(raw: string | null | undefined): ComponentViewTarget {
  if (!raw || raw === 'overview') return 'overview';
  const match = findComponentEntry(raw);
  return match ? match.block.id : raw;
}

export function searchComponents(query: string): EnrichedComponentEntry[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [...ORDERED_COMPONENTS];
  const scored: Array<{ entry: EnrichedComponentEntry; score: number; index: number }> = [];
  ORDERED_COMPONENTS.forEach((entry, index) => {
    const title = entry.title.toLowerCase();
    const slugs = [entry.block.id, ...entry.aliases];
    const symbols = [entry.block.source.symbol, ...entry.primitives].map((s) => s.toLowerCase());
    const keywords = entry.keywords.map((k) => k.toLowerCase());
    const summary = entry.block.summary.toLowerCase();
    const extra = `${entry.pillarLabel} ${entry.block.gestureLabel}`.toLowerCase();
    let total = 0;
    for (const token of tokens) {
      let best = 0;
      if (title === token || slugs.includes(token)) best = 100;
      else if (title.startsWith(token)) best = 70;
      else if (title.split(/[\s&/]+/).some((w) => w.startsWith(token))) best = 60;
      else if (slugs.some((s) => s.includes(token))) best = 45;
      else if (symbols.some((s) => s.includes(token))) best = 40;
      else if (keywords.some((k) => k.includes(token))) best = 35;
      else if (title.includes(token)) best = 30;
      else if (summary.includes(token)) best = 15;
      else if (extra.includes(token)) best = 8;
      if (best === 0) return;
      total += best;
    }
    scored.push({ entry, score: total, index });
  });
  return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((s) => s.entry);
}

// ───────────────────────────────────────────────────────────────────────────
// Install commands
// ───────────────────────────────────────────────────────────────────────────

export const REGISTRY_BASE_URL = 'https://juice.tokenroll.ai/r';

export function buildInstallCommand(entry: EnrichedComponentEntry, mode: InstallMode): string {
  if (mode === 'shadcn') {
    const item = entry.shadcnItem ?? entry.block.id;
    return `npx shadcn@latest add ${REGISTRY_BASE_URL}/${item}.json`;
  }
  if (mode === 'cli') return `npx @tokenroll/juice add ${entry.block.id}`;
  return 'pnpm add @tokenroll/juice motion';
}

/** @deprecated Use `entry.importLine`. */
export function buildNpmImportCode(entry: EnrichedComponentEntry): string {
  return `${NPM_CSS}\n${entry.importLine}`;
}
