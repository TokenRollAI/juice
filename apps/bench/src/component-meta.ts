import AccordionKitVueSource from './studio/accordion-kit.vue?raw';
import AgentRunVueSource from './studio/agent-run.vue?raw';
import ButtonKitVueSource from './studio/button-kit.vue?raw';
import CheckboxGroupKitVueSource from './studio/checkbox-group-kit.vue?raw';
import ComposerVueSource from './studio/composer.vue?raw';
import ContextBudgetMeterVueSource from './studio/context-budget-meter.vue?raw';
import DurationPickerVueSource from './studio/duration-picker.vue?raw';
import DynamicIslandVueSource from './studio/dynamic-island.vue?raw';
import GroundedAnswerVueSource from './studio/grounded-answer.vue?raw';
import HoldToConfirmVueSource from './studio/hold-to-confirm.vue?raw';
import InputFieldsVueSource from './studio/input-fields.vue?raw';
import MetricCardVueSource from './studio/metric-card.vue?raw';
import MorphCardVueSource from './studio/morph-card.vue?raw';
import NavPaginationVueSource from './studio/nav-pagination.vue?raw';
import NotificationBadgeVueSource from './studio/notification-badge.vue?raw';
import NotificationBellVueSource from './studio/notification-bell.vue?raw';
import NotificationCenterVueSource from './studio/notification-center.vue?raw';
import ProgressButtonVueSource from './studio/progress-button.vue?raw';
import QuickActionsVueSource from './studio/quick-actions.vue?raw';
import RangeNumberKitVueSource from './studio/range-number-kit.vue?raw';
import ReactionBarVueSource from './studio/reaction-bar.vue?raw';
import ReactionButtonVueSource from './studio/reaction-button.vue?raw';
import RollingNumberVueSource from './studio/rolling-number.vue?raw';
import RunCheckpointVueSource from './studio/run-checkpoint.vue?raw';
import RunTimelineVueSource from './studio/run-timeline.vue?raw';
import ScrubPanelVueSource from './studio/scrub-panel.vue?raw';
import SegmentedControlVueSource from './studio/segmented-control.vue?raw';
import SettingsRowsVueSource from './studio/settings-rows.vue?raw';
import SlideConfirmVueSource from './studio/slide-confirm.vue?raw';
import StateButtonVueSource from './studio/state-button.vue?raw';
import StreamingTextVueSource from './studio/streaming-text.vue?raw';
import SubagentSwarmBoardVueSource from './studio/subagent-swarm-board.vue?raw';
import SwipeCardVueSource from './studio/swipe-card.vue?raw';
import TabsMorphVueSource from './studio/tabs-morph.vue?raw';
import ThinkingMorphVueSource from './studio/thinking-morph.vue?raw';
import ToastStackVueSource from './studio/toast-stack.vue?raw';
import ToolApprovalGateVueSource from './studio/tool-approval-gate.vue?raw';
import TrendChartVueSource from './studio/trend-chart.vue?raw';
import WheelPickerVueSource from './studio/wheel-picker.vue?raw';
import { NPM_PACKAGE, findPackageImports, rewriteForLocalSource, commandFor, type InstallMode } from './example-source.ts';
export { REGISTRY_BASE_URL, VUE_INSTALL, type InstallMode } from './example-source.ts';
import { BLOCK_CATALOG, type BlockSpec } from './catalog.ts';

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
  /** Registry items for example imports that live outside the primary item. */
  shadcnImports?: Readonly<Record<string, string>>;
};

const COMPONENT_META_MAP: Record<string, RawMetaEntry> = {
  'quick-actions': { title: 'Quick Actions', pillar: 'overlays', order: 0.4, aliases: ['quick-menu', 'action-dock', '快捷操作'], keywords: ['toolbar', 'pin', 'share', 'expand', 'bloom'], shadcn: 'quick-actions' },
  'streaming-text': { title: 'Streaming Text', pillar: 'ai', order: 0.4, aliases: ['streaming-response', 'stream-text', '流式文本'], keywords: ['stream', 'response', 'stop', 'retry', 'continuation', 'cursor'], shadcn: 'streaming-text' },
  'wheel-picker': { title: 'Wheel Picker', pillar: 'inputs', order: 5.3, aliases: ['wheel', 'number-wheel', '滚轮选择'], keywords: ['number', 'spinbutton', 'vertical', 'scroll'], shadcn: 'duration-picker' },
  'duration-picker': { title: 'Duration Picker', pillar: 'inputs', order: 5.4, aliases: ['duration', 'duration-input', '时长选择'], keywords: ['minutes', 'hours', 'wheel', 'time'], shadcn: 'duration-picker' },
  'notification-bell': { title: 'Notification Bell', pillar: 'feedback', order: 0.1, aliases: ['bell', 'unread-count', '通知铃铛'], shadcn: 'notification-center' },
  'notification-badge': { title: 'Notification Badge', pillar: 'feedback', order: 0.2, aliases: ['counter-badge', '消息角标'], shadcn: 'notification-center' },
  'reaction-button': { title: 'Reaction Button', pillar: 'feedback', order: 0.3, aliases: ['like', 'heart', '点赞'], shadcn: 'release-actions' },
  'reaction-bar': { title: 'Reaction Bar', pillar: 'feedback', order: 0.4, aliases: ['reactions', 'emoji-picker', '表情回应'], shadcn: 'release-actions' },
  'progress-button': { title: 'Progress Button', pillar: 'inputs', order: 1.1, aliases: ['async-button', 'download-button', '进度按钮'], shadcn: 'release-actions' },
  'hold-to-confirm': { title: 'Hold to Confirm', pillar: 'inputs', order: 1.2, aliases: ['hold-button', 'press-and-hold', '长按确认'], shadcn: 'release-actions' },
  'metric-card': { title: 'Metric Card', pillar: 'data', order: 0.5, aliases: ['kpi', 'sparkline', '指标卡'], shadcn: 'analytics' },
  'trend-chart': { title: 'Trend Chart', pillar: 'data', order: 0.6, aliases: ['interactive-chart', 'brush', '趋势图'], shadcn: 'analytics' },
  'agent-run': { title: 'Agent Run', pillar: 'ai', order: 0.1, aliases: ['run-overview', '任务运行'], shadcn: 'agent-run' },
  'run-timeline': { title: 'Run Timeline', pillar: 'ai', order: 0.2, aliases: ['activity-log', 'execution-timeline', '执行记录'], shadcn: 'agent-run' },
  'run-checkpoint': { title: 'Run Checkpoint', pillar: 'ai', order: 0.3, aliases: ['checkpoint', 'agent-question', '决策点'], shadcn: 'agent-run' },
  // Inputs & Forms
  'button-kit': { title: 'Button', pillar: 'inputs', order: 1, aliases: ['button'], shadcn: 'button' },
  'input-fields': { title: 'Text Field', pillar: 'inputs', order: 2, aliases: ['text-field', 'input', 'textfield'], shadcn: 'text-field' },
  'select-combobox': { title: 'Searchable Select', pillar: 'inputs', order: 3, aliases: ['select', 'combobox'], keywords: ['typeahead', 'dropdown'] },
  'settings-rows': { title: 'Switch', pillar: 'inputs', order: 4, aliases: ['switch', 'settings'], keywords: ['toggle'], shadcn: 'switch' },
  'segmented-control': {
    title: 'Segmented Control', pillar:'inputs', order:5,
    aliases:['segmented','segmented-buttons','j-segmented-control'],
    keywords:['day','week','month','range','period','分段','时间范围'],
    shadcn:'segmented-control',
  },
  'choice-cards': { title: 'Radio Cards', pillar: 'inputs', order: 6, aliases: ['radio', 'radio-card', 'radio-group'] },
  'checkbox-group-kit': { title: 'Checkbox Group', pillar: 'inputs', order: 7, aliases: ['checkbox', 'checkbox-group'] },
  'range-number-kit': { title: 'Slider & Number Field', pillar: 'inputs', order: 8, aliases: ['slider', 'number-field', 'stepper-input'], shadcn: 'slider', shadcnImports: { NumberField: 'number-field' } },
  'collapsible-range-kit': { title: 'Range Slider', pillar: 'inputs', order: 9, aliases: ['range-slider', 'dual-range', 'collapsible'] },
  'number-scrub-field-kit': { title: 'Scrub Number Field', pillar: 'inputs', order: 10, aliases: ['scrub-field'] },
  'calendar-range-picker': { title: 'Calendar & Date Range', pillar: 'inputs', order: 11, aliases: ['calendar', 'date-range-picker', 'date-picker'], keywords: ['date', 'schedule'], shadcn: 'calendar-range-picker' },
  'tag-calendar-kit': { title: 'Tag Input', pillar: 'inputs', order: 12, aliases: ['tags', 'tag-input'], keywords: ['date', 'calendar', 'chips'] },
  'time-slot-picker': { title: 'Time Slot Picker', pillar: 'inputs', order: 13, aliases: ['time-picker', 'booking'], keywords: ['date', 'calendar', 'schedule', 'appointment'] },
  'multi-select': { title: 'Multi-Select', pillar: 'inputs', order: 14, aliases: ['multiselect'] },
  'autocomplete-kit': { title: 'Autocomplete', pillar: 'inputs', order: 15, aliases: ['autocomplete'] },
  'otp-field': { title: 'One-Time Code', pillar: 'inputs', order: 16, aliases: ['otp', 'input-otp'], keywords: ['verification', '2fa'] },
  'pass-strength': { title: 'Password Strength', pillar: 'inputs', order: 17, aliases: ['password'] },
  'masked-secret-manager': { title: 'API Key Field', pillar: 'inputs', order: 18, aliases: ['secret-input', 'api-key'], keywords: ['token', 'secret'] },
  'input-button-group': { title: 'Input & Button Groups', pillar: 'inputs', order: 19, aliases: ['input-group', 'button-group'] },
  'rating-card': { title: 'Rating', pillar: 'inputs', order: 20, aliases: ['rating', 'stars'], shadcn: 'rating-card' },
  'fieldset-form-kit': { title: 'Form & Field', pillar: 'inputs', order: 21, aliases: ['form', 'field', 'fieldset'], keywords: ['validation'] },
  'step-wizard': { title: 'Step Wizard', pillar: 'inputs', order: 22, aliases: ['stepper', 'wizard'], keywords: ['onboarding'] },
  questionnaire: { title: 'Questionnaire', pillar: 'inputs', order: 23, aliases: ['survey'] },
  'file-dropzone': { title: 'File Upload', pillar: 'inputs', order: 24, aliases: ['dropzone', 'file-upload'] },
  'swatch-preview-matrix': { title: 'Theme Swatches', pillar: 'inputs', order: 25, aliases: ['swatch-picker', 'color-picker'] },

  // Overlays & Menus (13)
  'dialog-modal': { title: 'Dialog', pillar: 'overlays', order: 1, aliases: ['dialog', 'modal'], shadcn: 'dialog', shadcnImports: { Button: 'button' } },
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
  'rolling-number': { title: 'Rolling Number', pillar: 'data', order: 4, aliases: ['number-ticker', 'odometer'], shadcn: 'juice-primitives' },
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
  'toast-stack': { title: 'Toast Stack', pillar: 'feedback', order: 6, aliases: ['toast', 'toaster', 'sonner'], shadcn: 'toast-stack' },
  'swipe-card': { title: 'Swipe Actions', pillar: 'feedback', order: 7, aliases: ['swipe-actions','SwipeRow','侧滑'], shadcn: 'swipe-card' },
  'radial-dial': { title: 'Radial Dial', pillar: 'feedback', order: 8, aliases: ['dial', 'knob'] },
  'alert-progress': { title: 'Alert & Progress', pillar: 'feedback', order: 9, aliases: ['alert', 'progress'], shadcn: 'alert', shadcnImports: { Progress: 'progress' } },
  'meter-progress-kit': { title: 'Meter', pillar: 'feedback', order: 10, aliases: ['meter'], shadcn: 'progress' },
  'skeleton-morph': { title: 'Skeleton', pillar: 'feedback', order: 11, aliases: ['skeleton'] },
  'empty-state-card': { title: 'Empty State', pillar: 'feedback', order: 12, aliases: ['empty-state'] },
  'copy-snippet-flash': { title: 'Copy Snippet', pillar: 'feedback', order: 13, aliases: ['copy-button', 'copy-snippet', 'snippet'], keywords: ['clipboard'] },

  // AI & Agents (19)
  'thinking-morph': { title: 'Reasoning Trace', pillar: 'ai', order: 1, aliases: ['reasoning'], keywords: ['thinking'], shadcn: 'thinking-morph' },
  composer: { title: 'Prompt Composer', pillar: 'ai', order: 2, aliases: ['prompt-composer', 'prompt-input', 'chat-input','对话输入','提示词'], shadcn: 'composer' },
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

// ───────────────────────────────────────────────────────────────────────────
// Code examples
// ───────────────────────────────────────────────────────────────────────────

function isFullModule(code: string): boolean {
  return /^(['"]use client['"]|import |export )/.test(code);
}

function wrapFragment(block: BlockSpec): string {
  const body = block.reactCode.trim();
  const tags = Array.from(new Set(Array.from(body.matchAll(/<([A-Z][A-Za-z0-9]*)/g), (m) => m[1]!)));
  const topLevel = body.split('\n').filter((line) => /^<[A-Z]/.test(line)).length;
  const fragment = topLevel > 1;
  const indented = body
    .split('\n')
    .map((line) => (fragment ? '      ' : '    ') + line)
    .join('\n');
  const returned = fragment ? `    <>\n${indented}\n    </>` : indented;
  return `import { ${tags.join(', ')} } from '${NPM_PACKAGE}';

export default function Example() {
  return (
${returned}
  );
}`;
}

function sourceModule(entry:EnrichedComponentEntry){
  return { module: entry.block.source.module, shadcnItem:entry.shadcnItem,
    shadcnImports:COMPONENT_META_MAP[entry.block.id]?.shadcnImports };
}

export function buildInstallCommand(entry:EnrichedComponentEntry,mode:InstallMode) {
  return commandFor(sourceModule(entry),buildReactExampleCode(entry, 'npm'), mode);
}

export function buildReactExampleCode(entry: EnrichedComponentEntry, installMode: InstallMode = 'npm'): string {
  const raw = entry.block.reactCode.trim();
  const module = isFullModule(raw) ? raw : wrapFragment(entry.block);
  const npm = /^['"]use client['"]/.test(module) ? module : `'use client';\n\n${module}`;
  if (installMode === 'npm') return npm;
  const mode = installMode === 'shadcn' && !entry.shadcnItem ? 'cli' : installMode;
  return rewriteForLocalSource(npm, sourceModule(entry), mode);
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

const studioVue: Record<string, string> = {
  'accordion-kit': AccordionKitVueSource,
  'agent-run': AgentRunVueSource,
  'button-kit': ButtonKitVueSource,
  'checkbox-group-kit': CheckboxGroupKitVueSource,
  'composer': ComposerVueSource,
  'context-budget-meter': ContextBudgetMeterVueSource,
  'duration-picker': DurationPickerVueSource,
  'dynamic-island': DynamicIslandVueSource,
  'grounded-answer': GroundedAnswerVueSource,
  'hold-to-confirm': HoldToConfirmVueSource,
  'input-fields': InputFieldsVueSource,
  'metric-card': MetricCardVueSource,
  'morph-card': MorphCardVueSource,
  'nav-pagination': NavPaginationVueSource,
  'notification-badge': NotificationBadgeVueSource,
  'notification-bell': NotificationBellVueSource,
  'notification-center': NotificationCenterVueSource,
  'progress-button': ProgressButtonVueSource,
  'quick-actions': QuickActionsVueSource,
  'range-number-kit': RangeNumberKitVueSource,
  'reaction-bar': ReactionBarVueSource,
  'reaction-button': ReactionButtonVueSource,
  'rolling-number': RollingNumberVueSource,
  'run-checkpoint': RunCheckpointVueSource,
  'run-timeline': RunTimelineVueSource,
  'scrub-panel': ScrubPanelVueSource,
  'segmented-control': SegmentedControlVueSource,
  'settings-rows': SettingsRowsVueSource,
  'slide-confirm': SlideConfirmVueSource,
  'state-button': StateButtonVueSource,
  'streaming-text': StreamingTextVueSource,
  'subagent-swarm-board': SubagentSwarmBoardVueSource,
  'swipe-card': SwipeCardVueSource,
  'tabs-morph': TabsMorphVueSource,
  'thinking-morph': ThinkingMorphVueSource,
  'toast-stack': ToastStackVueSource,
  'tool-approval-gate': ToolApprovalGateVueSource,
  'trend-chart': TrendChartVueSource,
  'wheel-picker': WheelPickerVueSource,
};

function vueImports(id: string) {
  const source = studioVue[id];
  if (!source) return undefined;
  return Array.from(new Set(Array.from(source.matchAll(/<(J[A-Z]\w*)\b/g), match => match[1]!)));
}

export function buildVueExampleCode(entry: EnrichedComponentEntry): { code: string; supported: boolean } {
  const code = studioVue[entry.block.id];
  return code
    ? { supported: true, code }
    : { supported: false, code: `<!-- ${entry.title} is currently available in React. Select React for the example. -->` };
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
  vuePrimitives?: readonly string[];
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
    vuePrimitives: vueImports(block.id),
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
export const VUE_COUNT = ORDERED_COMPONENTS.filter(entry => studioVue[entry.block.id]).length;

const BY_KEY = new Map<string, EnrichedComponentEntry>();
for (const entry of ORDERED_COMPONENTS) {
  const keys = [entry.block.id, entry.block.demoId, ...entry.aliases].filter((k): k is string => Boolean(k));
  for (const name of keys) {
    const key = name.trim().toLowerCase();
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

function normalizeSearchText(value: string): string {
  return value
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function exampleComponents(entry: EnrichedComponentEntry) {
  return { components: entry.primitives, vueComponents: entry.vuePrimitives };
}

const vueFilter = /\bvue(?: ?3)?\b/;

/** Resolve an explicit framework or a pasted export such as JPagination
 * before rendering the link, including for open-in-new-tab gestures. */
export function matchesVueExample(entry: EnrichedComponentEntry, query: string) {
  if (!entry.vuePrimitives) return false;
  const text = normalizeSearchText(query);
  if (vueFilter.test(text)) return true;
  const name = text.replaceAll(' ', '');
  return entry.vuePrimitives.some(symbol => symbol.toLowerCase() === name);
}

export function componentHref(entry: EnrichedComponentEntry, query = '', preferVue = false) {
  const vue = preferVue ? !!entry.vuePrimitives : matchesVueExample(entry, query);
  return '#/components/' + entry.block.id + (vue ? '?framework=vue' : '');
}

const COMPONENT_SEARCH = ORDERED_COMPONENTS.map((entry) => {
  const primary = [entry.title, entry.block.id, entry.block.demoId ?? '', ...entry.aliases]
    .filter(Boolean)
    .map(normalizeSearchText);
  const vue = entry.vuePrimitives ?? [];
  // A component can appear in many examples. Prefer its own page to a demo
  // that happens to use it, including when a Vue developer pastes a J… name.
  const canonical = new Set(primary.map(name => name.replaceAll(' ', '')));
  for (const symbol of vue) {
    if (canonical.has(symbol.slice(1).toLowerCase())) {
      primary.push(normalizeSearchText(symbol), symbol.toLowerCase());
    }
  }
  const symbols = [
    entry.block.source.symbol,
    ...entry.primitives,
    ...vue,
  ].map(normalizeSearchText);
  return {
    entry,
    primary,
    symbols,
    compact: [...primary, ...symbols].map((name) => name.replaceAll(' ', '')),
    names: primary.join(' ').split(' '),
    publicWords: [...symbols, ...entry.keywords.map(normalizeSearchText)].join(' ').split(' '),
    details: normalizeSearchText(
      [entry.block.caption, entry.block.summary, entry.pillarLabel, entry.block.gestureLabel].join(' '),
    ).split(' '),
  };
});

export function searchComponents(query: string): EnrichedComponentEntry[] {
  const normalized = normalizeSearchText(query);
  const vueOnly = vueFilter.test(normalized);
  const text = normalized.replace(vueFilter, '').trim().replace(/ +/g, ' ');
  if (!text) return vueOnly ? ORDERED_COMPONENTS.filter(entry => entry.vuePrimitives) : [...ORDERED_COMPONENTS];
  const tokens = [...new Set(text.split(' '))];
  const scored: Array<{ entry: EnrichedComponentEntry; exact: number; score: number }> = [];

  for (const { entry, primary, symbols, compact, names, publicWords, details } of COMPONENT_SEARCH) {
    if (vueOnly && !entry.vuePrimitives) continue;
    const exact = primary.includes(text) ? 2 : Number(symbols.includes(text) || compact.includes(text));
    if (exact) {
      scored.push({ entry, exact, score: 0 });
      continue;
    }

    let score = 0;
    for (const token of tokens) {
      if (names.includes(token)) score += 8;
      else if (names.some((word) => word.startsWith(token))) score += 5;
      else if (publicWords.some((word) => word.startsWith(token))) score += 4;
      else if (details.some((word) => word === token || (token.length >= 3 && word.startsWith(token)))) score++;
      else {
        score = 0;
        break;
      }
    }
    if (score) scored.push({ entry, exact, score });
  }

  return scored.sort((a, b) => b.exact - a.exact || b.score - a.score).map(({ entry }) => entry);
}

// ───────────────────────────────────────────────────────────────────────────
// Install commands
// ───────────────────────────────────────────────────────────────────────────

/** @deprecated Use `entry.importLine`. */
export function buildNpmImportCode(entry: EnrichedComponentEntry): string {
  return entry.importLine;
}
