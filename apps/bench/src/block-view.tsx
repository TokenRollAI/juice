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
  return (
    <div className="j-slab" style={{ padding: 24, display: 'grid', placeItems: 'center' }}>
      <SegmentedControl
        id={id}
        role="group"
        aria-label="Time period"
        defaultValue="day"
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
  function adjust(delta: unknown) {
    if (typeof delta !== 'number' || !Number.isSafeInteger(delta)) return false;
    setVal((value) => Math.max(0, Math.min(value + delta, Number.MAX_SAFE_INTEGER)));
  }
  useJuiceAgentNode(id, 'RollingNumber', { value: val }, { adjust, reset: () => setVal(148920) });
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
            onClick={() => adjust(btn.delta)}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
