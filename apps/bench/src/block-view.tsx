import NotificationCenter from './studio/notification-center.tsx';
import QuickActions from './studio/quick-actions.tsx';
import StreamingText from './studio/streaming-text.tsx';
import WheelPicker from './studio/wheel-picker.tsx';
import DurationPicker from './studio/duration-picker.tsx';
import ToastStack from './studio/toast-stack.tsx';
import SwipeCard from './studio/swipe-card.tsx';
import Composer from './studio/composer.tsx';
import NotificationBell from './studio/notification-bell.tsx';
import NotificationBadge from './studio/notification-badge.tsx';
import ReactionButton from './studio/reaction-button.tsx';
import ReactionBar from './studio/reaction-bar.tsx';
import ProgressButton from './studio/progress-button.tsx';
import HoldToConfirm from './studio/hold-to-confirm.tsx';
import MetricCard from './studio/metric-card.tsx';
import TrendChart from './studio/trend-chart.tsx';
import AgentRun from './studio/agent-run.tsx';
import RunTimeline from './studio/run-timeline.tsx';
import RunCheckpoint from './studio/run-checkpoint.tsx';
import { useState, type ComponentType } from 'react';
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
  Button,
  ButtonKit,
  CalendarRangePicker,
  Carousel,
  CheckboxGroupKit,
  ChoiceCards,
  CodeDiffReveal,
  CollapsibleRangeKit,
  CommandPalette,
  CommentThread,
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
  SegmentedControl,
  useJuiceAgentNode,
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
  TabsMorph,
  TagCalendarKit,
  TerminalStreamCard,
  ThinkingMorph,
  TimeSlotPicker,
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

import type { BlockSpec } from './catalog.ts';

// The search index needs the names but should never load the live demos.
export const views = {
  QuickActions,
  StreamingText,
  WheelPicker,
  DurationPicker,
  NotificationBell,
  NotificationBadge,
  ReactionButton,
  ReactionBar,
  ProgressButton,
  HoldToConfirm,
  MetricCard,
  TrendChart,
  AgentRun,
  RunTimeline,
  RunCheckpoint,
  AccordionKit,
  ActivityTimeline,
  AdaptiveToolbarKit,
  AgentMemoryStore,
  AgentPlanChecklist,
  AgentTrace,
  AlertDialogKit,
  AlertProgress,
  AppSidebar,
  AreaChart,
  ArtifactCanvas,
  AspectRatioKit,
  AudioWaveTrim,
  AutocompleteKit,
  AvatarProfile,
  BackgroundTaskMenu,
  BeamCard,
  BreadcrumbDropdownBar,
  Button,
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
  InputButtonGroupKit,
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
  NavPagination,
  NavigationMenuKit,
  NotificationCenter,
  NumberScrubFieldKit,
  OtpField,
  PassStrength,
  PopoverTooltipKit,
  PreviewCardKit,
  Questionnaire,
  RadialDial,
  RangeNumberKit,
  RateLimitBanner,
  RatingCard,
  ResizableSplit,
  RichTextEditor,
  RollingNumber: OdometerPlayground,
  SegmentedControl: PeriodExample,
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
  SortableList,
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
  ThinkingOrbShowcase,
  TimeSlotPicker,
  ToastStack,
  ToggleToolbarKit,
  ToolApprovalGate,
  TransferList,
  TreeExplorer,
  VisionRegionAsk,
  VoiceGlowCard,
  VoiceOrbSession,
  VoiceWordsCaption,
  WorkingArcShowcase,
} satisfies Record<string, ComponentType<{ id: string }>>;

export default function BlockView({ block }: { block: BlockSpec }) {
  if (block.source.symbol === 'ToolApprovalGate') {
    return <ToolApprovalGate id={block.demoId ?? block.id} allowAgentDecision />;
  }
  const View: ComponentType<{ id: string }> = views[block.source.symbol];
  return <View id={block.demoId ?? block.id} />;
}

function PeriodExample({ id }: { id: string }) {
  const reads = { day: 1820, week: 12806, month: 51482 };
  const [period, setPeriod] = useState<keyof typeof reads>('day');
  return (
    <div className="j-slab j-task-card j-period-example">
      <div className="j-kit-heading">
        <strong>Article reads</strong>
        <span role="status"><RollingNumber value={reads[period]} /></span>
      </div>
      <SegmentedControl<keyof typeof reads>
        id={id}
        role="group"
        aria-label="Time period"
        value={period}
        onChange={setPeriod}
        spring="bouncy"
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
        ]}
      />
    </div>
  );
}

function OdometerPlayground({ id }: { id: string }) {
  const [val, setVal] = useState(148920);
  const growth = (val / 119328 - 1) * 100;
  function adjust(delta: unknown) {
    if (typeof delta !== 'number' || !Number.isSafeInteger(delta)) return false;
    setVal((value) => Math.max(0, Math.min(value + delta, Number.MAX_SAFE_INTEGER)));
  }
  useJuiceAgentNode(id, 'RollingNumber', { value: val }, { adjust, reset: () => setVal(148920) });
  return (
    <div className="j-slab j-task-card">
      <div className="j-kit-heading">
        <strong>Recurring revenue</strong>
        <Badge tone={growth < 0 ? 'warn' : 'ok'}>{growth > 0 ? '+' : ''}{growth.toFixed(1)}% YoY</Badge>
      </div>
      <div className="j-revenue" role="status">
        <RollingNumber value={val} prefix="$" />
      </div>
      <div className="j-revenue-actions">
        {[
          { label: '-$1,250', delta: -1250 },
          { label: '+$4,800', delta: 4800 },
          { label: '+$25,000', delta: 25000 },
        ].map((btn) => (
          <Button key={btn.label} size="sm" variant="secondary" onClick={() => adjust(btn.delta)}>
            {btn.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
