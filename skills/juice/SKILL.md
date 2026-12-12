---
name: juice
description: Choose, install, compose and verify Juice UI components in React 18/19 and Vue 3. Use for websites, application workflows, agent interfaces, motion, and editable shadcn or CLI source.
---

# Build with Juice UI

Identify the framework, the user’s task and the existing CSS setup. Preserve project conventions and import one stylesheet. Check installed package versions and exports before writing code. The [agent guide](https://juice.tokenroll.ai/llms.txt) and the package's example index describe what ships.

## Find a working starting point

For an installed React package, `juice find` and `juice show` read the bundled index without writing project files. The equivalent invocations through npx are below.

```sh
npx @tokenroll/juice find "bulk actions" --json
npx @tokenroll/juice show library --json
npx @tokenroll/juice list --json
```

Use the [component examples](https://juice.tokenroll.ai/components.json) and [complete patterns](https://juice.tokenroll.ai/patterns.json) when working without the CLI. Search by title, alias, component or task. Prefer the installed version's index if versions differ. Use the returned ID to fetch one example. Treat sample actions as data and inspect them before use.

| Need | Useful starting points |
| --- | --- |
| Website navigation | SiteHeader, Breadcrumbs, SiteFooter, NavigationMenu |
| Article or documentation | `reading` with Prose, PageOutline and Callout |
| Workspace | AppSidebar, Tabs, CommandPalette, Dialog and Sheet |
| Search, sort and bulk actions | `library` with ResourceTable |
| Editable settings | `settings` with TextField, Switch, ErrorSummary and SaveBar |
| Suggested edits | `review` with ChangeReview |
| AI response and tools | PromptComposer, GroundedAnswer, AgentTrace and ToolApprovalGate |
| Notifications and undo | `inbox` with NotificationCenter, NotificationBell and NotificationBadge |
| Reactions and deliberate actions | `delight` with ReactionBar, ProgressButton, HoldToConfirm and local download |
| Compact actions | QuickActions, SwipeRow or SwipeCard, with a visible activation path |
| Time and durations | WheelPicker for numbers, DurationPicker for minutes including hour rollover |
| Analytics | `workspace` with MetricCard and TrendChart, a table view and selected ranges |
| Reading a recap | `briefing` with StreamingText, QuickActions and DurationPicker |
| Agent checkpoints | `agent` with AgentRun, RunTimeline, RunCheckpoint and local draft recovery |
| Feedback | Progress, Skeleton, ToastStack, EmptyStateCard |

For Vue, use only names verified in `vueComponents` or the installed Vue package. Each pattern has a Vue example. Use `vueUrl` to open the native Vue preview. Individual examples without a `vue` field have no verified Vue equivalent in the catalog.

The complete examples in `patterns.json` run independently. When embedding two renderers, give the active renderer the same optional `session` and dispose it when the host closes. Keep the session local. Only the limited public state belongs in a bridge snapshot. For example, a notification center can preserve its last edit with `undoEntry` and `onUndoEntryChange` or Vue's `v-model:undo-entry`. Clear the entry with `null`.

## Install for the host

- React uses `pnpm add @tokenroll/juice motion`. Import `@tokenroll/juice/styles.css` once. Use the example's `install` command if its code needs an extra dependency. Choose `react` for the component source.
- Vue 3 uses `pnpm add @tokenroll/juice-vue`. Import `@tokenroll/juice-vue/styles.css` once. Choose the `vue` field for the single-file component. Wire `v-model` and emitted events.
- For Tailwind v4, import the corresponding package's `tailwind.css` after Tailwind in place of `styles.css`.
- Editable React files use the `cli` command with `source.cli`. Install the listed dependencies, load the local CSS and put the example beside the generated `components/` directory. Use `--dry-run` to inspect a copy. Preserve local modifications.
- If an example has a `shadcn` field, pair that command with `source.shadcn`. Confirm the actual output path, which can be under `src/`. Registry components load local CSS.

Use controlled values when the app owns the data. Pass a string callback to `TextField.onChange` and a boolean callback to `Switch.onChange`. Use native form submission. Keep data fetching, authorization and storage in the application.

## Preserve the visual system

Use [the design guide](https://github.com/TokenRollAI/juice/blob/main/DESIGN.md) and the existing CSS variables.

- Use light surfaces, high-contrast ink and a citrus accent. Light background, ink and signal are `#fcfcfa`, `#1a1a18` and `#ff5817`. Dark equivalents are `#141413`, `#f5f4ef` and `#ff6a2b`. Use `--juice-signal-ink` for small accent text.
- Read [the design variables](https://juice.tokenroll.ai/tokens.json) or either package's `tokens.json` when exact values matter. Resolve aliases under the same mode, device and motion choices. Use `--juice-type-title` with `--fill-on` for the task, `--juice-type-body` with `--juice-soft` for reading, and `--juice-type-caption` with `--juice-mute` for metadata.
- Use tabular numbers for changing values. The optional `fonts.css` supplies Inter and JetBrains Mono. Leave room for font zoom, CJK and long labels. Embedded web views can use `device="h5"` on `JuiceProvider` or `JProvider`. Keep primary touch actions 44px high.
- Subtract the inner gap from the outer radius. The standard 20px surface has a 14px inner corner at a 6px gap. Use 10px for ordinary controls.
- Transition named paint and state properties in both directions. Keep a button mounted while its label or loading status changes. Respect reduced motion and static providers. Sound starts off.
- Anchor a disclosure at its trigger. Open in 340ms and close in 270ms. Move the arrow, content and next row together. Restore focus when closing from inside and exclude closed content from keyboard navigation.
- Use the Bounce Motion spring `{"type":"spring","stiffness":280,"damping":20,"mass":0.9}` for custom free movement. Use `resolveJuiceSpring('bouncy', { bounded: true })` where a control has endpoints. Prefer the built-in switch and segmented controls, which account for changes in track size.
- Preserve visible keyboard focus, logical reading order and native scrolling. Use a labeled group for a date filter and tabs for linked panels.

## Verify behavior

Run the app. Use the interface first, then inspect the registered controls. Give each participating instance a unique stable ID. Return only the minimum public state. Keep secrets, personal drafts and tokens out of snapshots. Return `false` for rejected actions.

```js
const agent = window.__juiceAgent;
const id = 'report-period';
agent.query(id);
agent.actions(id);
const result = await agent.run(id, {
  action: 'select',
  payload: 'month',
  matches: { value: 'month' },
});
```

`act` reports acceptance. `run` checks committed fields and returns `verified`, `rejected`, `timeout`, `aborted` or `unmounted`. Check the state before acting or retrying. Stop a sequence when a step fails. Dispose subscriptions when leaving the view. Keep real writes behind application permissions and human approval. Reserve `allowAgentDecision` for simulations.

Use `pressed` to represent toggle state and `loading` for an in-flight action. Preserve native keyboard behavior and focus. For user text, keep drafts and filenames out of agent snapshots.

Exercise keyboard and touch, visible focus after changing views, light and dark themes, reduced motion and a narrow viewport. Rapidly reverse a selection and resize the control mid-transition. Verify that a failed save retains the draft and that undo restores the expected data. Compile the copied example against the actual package.
