"use client";
/**
 * @tokenroll/juice/blocks
 *
 * Interactive components and examples for websites, applications, and agent interfaces.
 */

// Core tactile micro-interaction blocks
export {
  RollingNumber,
  StateButton,
  ScrubPanel,
  SlideConfirm,
  DynamicIsland,
  MorphCard,
  MetricRibbon,
  ThinkingMorph,
  CommandPalette,
  SplitCompare,
  type ActionButtonStage,
  type IslandMode,
} from './components.tsx';

// Extended workspace & direct-manipulation blocks
export {
  OtpField,
  PassStrength,
  TimeSlotPicker,
  RadialDial,
  SelectionToolbar,
  DataGrid,
  TreeExplorer,
  ResizableSplit,
  FilterBar,
  DrawerSheet,
  TabsMorph,
  AudioWaveTrim,
  CodeDiffReveal,
  SkeletonMorph,
  TransferList,
} from './components-extended.tsx';

// Deep AI Chat & Agentic workflow blocks
export {
  SlashMentionComposer,
  ModelEffortPicker,
  ContextBudgetMeter,
  GroundedAnswer,
  MessageBranchThread,
  ModelArenaCompare,
  VisionRegionAsk,
  VoiceOrbSession,
  type ReasoningEffort,
  type VisionRegionId,
  type VoiceOrbState,
} from './components-ai-chat.tsx';

export {
  ToolApprovalGate,
  type ToolApprovalGateProps, type ToolApprovalDecision, type ApprovalMode, type ApprovalStatus,
  SubagentSwarmBoard,
  AgentPlanChecklist,
  ArtifactCanvas,
  AgentMemoryStore,
  TerminalStreamCard,
  RateLimitBanner,
  McpServerRoster,
} from './components-ai-agents.tsx';

// Everyday Foundation showcase kits
export {
  ButtonKit,
  InputFields,
  SelectCombobox,
  ChoiceCards,
  RangeNumberKit,
  TagCalendarKit,
  SettingsRows,
  FileDropzone,
} from './components-foundation-forms.tsx';

export {
  DialogModal,
  DropdownMenuKit,
  PopoverTooltipKit,
  AccordionKit,
  NavPagination,
  AlertProgress,
  AvatarProfile,
  EmptyStateCard,
} from './components-foundation-nav.tsx';

// Radix Primitives showcase kits
export {
  ContextMenuKit,
  MenubarKit,
  NavigationMenuKit,
  ToggleToolbarKit,
  ScrollAreaKit,
  AspectRatioKit,
  AlertDialogKit,
  CollapsibleRangeKit,
} from './components-radix-primitives.tsx';

// Base UI showcase kits
export {
  FieldsetFormKit,
  AutocompleteKit,
  CheckboxGroupKit,
  NumberScrubFieldKit,
  MeterProgressKit,
  PreviewCardKit,
} from './components-base-ui.tsx';

// Portal, Floating & Studio showcase blocks
export {
  FloatingPopoverKit,
  HoverPreviewList,
  BreadcrumbDropdownBar,
  AdaptiveToolbarKit,
  SwatchPreviewMatrix,
  FloatingInspectorSheet,
} from './components-portal-floating.tsx';

// Media, Timeline & Workbench showcase blocks
export {
  MediaTransportDock,
  IdleFullscreenPill,
  DraggableSnapOrb,
  BackgroundTaskMenu,
  CopySnippetFlash,
  MaskedSecretManager,
} from './components-media-workbench.tsx';

// Website navigation, layout, calendar, rich text, social & data blocks
export {
  SiteHeader,
  SiteFooter,
  CalendarRangePicker,
  MultiSelect,
  StepWizard,
  Carousel,
  type SiteHeaderLink,
  type SiteHeaderProps,
  type SiteFooterLink,
  type SiteFooterColumn,
  type SiteFooterProps,
  type DateRange,
  type CalendarRangePickerProps,
  type MultiSelectOption,
  type MultiSelectProps,
  type StepWizardData,
  type StepWizardProps,
  type CarouselSlide,
  type CarouselProps,
} from './components-web-blocks.tsx';

export {
  RichTextEditor,
  CommentThread,
  ActivityTimeline,
  AreaChart,
  NotificationCenter,
  type MarkdownFormat,
  type RichTextEditorProps,
  type ThreadComment,
  type CommentThreadProps,
  type ActivityKind,
  type TimelineEvent,
  type ActivityTimelineProps,
  type ChartPeriod,
  type AreaChartPoint,
  type AreaChartSeries,
  type AreaChartProps,
  type InboxNotification,
  type NotificationUndo,
  type NotificationCenterProps,
} from './components-web-content.tsx';

export {
  BeamCard, ThinkingOrbShowcase, VoiceGlowCard, VoiceWordsCaption, WorkingArcShowcase,
  type BeamCardProps, type ThinkingOrbShowcaseProps, type VoiceGlowCardProps,
  type VoiceWordsCaptionProps, type WorkingArcShowcaseProps,
} from './components-ambient-ai.tsx';

export {
  RatingCard, SortableList, AppSidebar, Questionnaire, InputButtonGroupKit, AgentTrace,
  type SortableListProps, type AppSidebarProps, type QuestionnaireProps, type InputButtonGroupKitProps,
  type AgentTraceProps, type SortLane, type PriorityTask, type QuestionnaireState, type EndpointPreset, type AgentTraceSpan,
} from './components-app-patterns.tsx';

export type RatingCardProps = NonNullable<Parameters<typeof import('./components-app-patterns.tsx').RatingCard>[0]>;

export * from './components-composer.tsx';
export * from './components-toasts.tsx';
export * from './components-swipe.tsx';
