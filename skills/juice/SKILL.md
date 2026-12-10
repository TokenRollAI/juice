---
name: juice
description: Build and compose modern, tactile React 18/19 and Vue 3 interfaces using @tokenroll/juice and @tokenroll/juice-vue — featuring 108 live blocks, 200+ accessible primitives, built-in zero-wrapper Motion springs, one-line Tailwind v4 / shadcn CSS (@tokenroll/juice/tailwind.css), 32 atomic shadcn registry items, 17 CLI modules, and window.__juiceAgent verification.
---

# Juice UI Skill (`@tokenroll/juice` & `@tokenroll/juice-vue`)

Use `@tokenroll/juice` (React 18/19) or `@tokenroll/juice-vue` (Vue 3) when building crisp, modern, lively product UIs, Radix/Base UI foundation controls, everyday website blocks, ambient AI/voice indicators, or agentic workflows — with zero muddy beige, zero border bloat, and zero generic AI-template slop.

## 1. Fast Adoption Paths

### Track 1 · Direct npm Import (Zero Wrapper · Built-In Motion · One-Line Tailwind v4 CSS)
```bash
pnpm add @tokenroll/juice motion
```
- **Tailwind v4 / shadcn CSS (recommended — 1 line after `@import "tailwindcss";`)**:
  ```css
  @import "@tokenroll/juice/tailwind.css";
  ```
  Wraps tokens + shadcn variable bridge (`--background`, `--foreground`, `--card`, `--primary`, `--destructive`, `--ring`, `--radius`, `--font-sans`) in `@layer theme` and scoped component styles in `@layer components` with zero host pollution.
- **Zero-wrapper React components** (`.`, `/primitives`, `/blocks`):
  ```tsx
  'use client';
  import { Button, Dialog, Switch, TextField, ToolApprovalGate } from '@tokenroll/juice';
  ```
  Every React UI entrypoint ships built-in lightweight `LazyMotion` (`m`) spring physics out of the box — **no `<JuiceProvider>` or `<JuiceMotionProvider>` required**. Ancestor `<JuiceProvider animate={false}>`, host `<MotionConfig reducedMotion="always">`, and OS `prefers-reduced-motion` are respected automatically.
- **Advanced Motion Utilities** (`@tokenroll/juice/motion`): `JuiceMotionProvider`, `JuiceSpringButton`, `JuiceMorphPill`, `JuicePresence`, `JuiceSurface`, `useJuiceSpring`, `JUICE_SPRINGS`, `JUICE_VARIANTS`.
- **Other CSS Entrypoints**: `/styles.css` (full non-Tailwind bundle), `/tokens.css`, `/scoped.css`, `/layered.css`, `/bridge.css`.
- **Framework-Agnostic Core** (`@tokenroll/juice/core`, zero React & zero Motion): `registerJuiceAgentNode`, `ensureJuiceAgentBridge`.
- **Optional Sound** (`@tokenroll/juice/sound`, strictly opt-in & silent by default): `playJuiceSound`, `setJuiceSoundEnabled`, `JUICE_SOUND_CATALOG`.
- **Vue 3** (`@tokenroll/juice-vue`): `pnpm add @tokenroll/juice-vue` → `import '@tokenroll/juice-vue/tailwind.css'` or `styles.css`.

### Track 2 · Atomic shadcn Registry (32 Items) or CLI (17 Modules)
```bash
npx shadcn@latest add https://juice.tokenroll.ai/r/button.json \
  https://juice.tokenroll.ai/r/text-field.json \
  https://juice.tokenroll.ai/r/switch.json \
  https://juice.tokenroll.ai/r/dialog.json \
  https://juice.tokenroll.ai/r/tool-approval-gate.json
```
Or copy full modules with the built-in CLI:
```bash
npx @tokenroll/juice list
npx @tokenroll/juice init --dir src/components/juice
npx @tokenroll/juice add tool-approval-gate beam-card rating-card sortable-list
```
Machine-readable agent reference: `https://juice.tokenroll.ai/llms.txt`.

## 2. Design Constitution (`DESIGN.md`) & Invariants

1. **Porcelain + Electric Juice (`oklab` Ramp)**: Light `#f6f6f4` bg / `#eeeeeb` canvas / `#ffffff` card / `#0f0f0e` ink / `#ff5a1f` signal (`#0f0f0e` ink on bright orange). Dark `#0c0c0b` bg / `#141413` canvas / `#1b1b1a` card / `#242423` raised popover / `#f3f3f0` ink / `#ff6a2e` signal + crisp 1px top rim light. Derive all tonal steps via `color-mix(in oklab, ...)` — never `in srgb`.
2. **Active States Carry Color**: Switches, checked checkboxes, radio dots, and slider fills default to `--juice-control-active: var(--juice-signal)` (host overridable).
3. **Exact Concentric Geometry**: `R_inner = R_outer - padding` (`20px -> 14px / 12px / 10px -> 8px`).
4. **2 Fonts Max & Tabular Numerals**: `Inter` (with `cv11/ss01/ss03/calt`) + `JetBrains Mono` (code/shortcuts only). Always use `tabular-nums` on dynamic values.
5. **Silent Tactile Motion**: Instant CSS `:active` shading (<4ms) + single Motion spring release (`data-motion-press="true"` prevents double-scaling). Calibrated `JUICE_SPRINGS`: `snappy` (320/27), `tactile` (260/25), `fluid` (190/25), `sheet` (220/27 — 0% overshoot), `bouncy` (280/20), `instant` (0ms). Never use `AnimatePresence mode="wait"`.
6. **Anti-Slop Ban List**: Zero purple gradients, zero dot-grid backgrounds, zero fake demo-only snippets, zero cliché names (`Sarah Chen`, `Marcus Chen`, fictional AI model numbers), zero sound chrome on default UIs.

## 3. Module Catalog (108 Blocks · 17 CLI Modules · 200+ Exports)

| Module / Subpath | Key Primitives & Blocks |
| :--- | :--- |
| **`foundation-forms`** | `Button`, `IconButton`, `TextField`, `Textarea`, `Select`, `SimpleSelect`, `RadioCard`, `NumberField`, `Slider` + showcase kits |
| **`foundation-nav`** | `Breadcrumbs`, `Pagination`, `Alert`, `EmptyState`, `Skeleton`, `Spinner`, `DialogModal` (real portal), `DropdownMenuKit` |
| **`composable`** | `Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `RadioGroup`, `Surface`, `Card`, `Tabs`, `Accordion`, `ToastViewport`, `Table`, `Avatar`, `OtpInput` |
| **`ambient-ai`** | `Beam` / `BeamCard`, `ThinkingOrb` / `ThinkingOrbShowcase`, `VoiceGlow` / `VoiceGlowCard`, `VoiceWords` / `VoiceWordsCaption`, `WorkingArc` / `WorkingArcShowcase` |
| **`app-patterns`** | `Rating` / `RatingCard`, `SortableList`, `AppSidebar`, `Questionnaire`, `ButtonGroup` / `InputGroup*` / `InputButtonGroupKit`, `AgentTrace` |
| **`web-blocks` & `web-content`** | `SiteHeader`, `SiteFooter`, `CalendarRangePicker`, `MultiSelect`, `StepWizard`, `Carousel`, `RichTextEditor`, `CommentThread`, `ActivityTimeline`, `AreaChart`, `NotificationCenter` |
| **`ai-chat`, `ai-agents`, `workbench`, `ai-kit`** | `ToolApprovalGate` (with `tool`, `command`, `risk`, `mode`, `onDecision`), `SlashMentionComposer` (with `onValueChange`, `skills`, `files`), `PromptComposer`, `ChatContainer*`, `ChatMessage`, `ChainOfThought*`, `ToolCallCard`, `AgentActionCard`, `DiffBlock`, `GroundedAnswer`, `SubagentSwarmBoard`, `ArtifactCanvas`, `TerminalStreamCard`, `McpServerRoster` |
| **`radix-primitives`, `base-ui`, `portal-floating`, `media-workbench`, `tactile`, `extended`** | `ContextMenu`, `Menubar`, `NavigationMenu`, `AlertDialog`, `DualRangeSlider`, `Autocomplete`, `CheckboxGroup`, `ScrubNumberField`, `PreviewCard`, `FloatingPopover`, `Tooltip`, `CopySnippet`, `MediaTransport`, `MaskedSecretField`, `StateButton`, `ScrubPanel`, `SlideConfirm`, `DynamicIsland`, `MorphCard`, `MetricRibbon`, `CommandPalette`, `DrawerSheet`, `DataGrid`, `TreeExplorer`, `ResizableSplit`, `TransferList` |
