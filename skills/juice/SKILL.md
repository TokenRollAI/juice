---
name: juice
description: Find, install, check, upgrade and verify Juice UI in existing React 18/19 and Vue 3.4+ apps. Use for component examples, workflows, agent interfaces, motion, theme integration and editable React source via shadcn or the Juice CLI.
---

# Build with Juice UI

Identify the task and target app. Preserve its package manager, theme, app structure and existing user changes. Check the actual package versions and exports before writing code. The [agent guide](https://juice.tokenroll.ai/llms.txt) and the package’s example index describe what ships.

## Inspect the app

The same CLI handles React and Vue. It requires Node.js 22+. Run from the app directory. When inspecting a workspace from the root, pass the app path with `--cwd apps/web`. For a read-only check of the detected settings, use the following command.

```sh
npx @tokenroll/juice@latest info --json
```

Read `project.framework`, `project.bundler`, `project.packageManager`, `project.tailwind`, `package` and `checks`. The package may be null when the framework is ambiguous. If both frameworks are present, select `--framework react` or `--framework vue` for the project commands. Follow the host lockfile. Resolve conflicts before installing.

## Find a working starting point

Use the installed `juice` CLI when available. `find` returns matching examples and supported frameworks. Pass a returned ID to `show` for code, install commands and preview actions. `list` describes editable React modules. Optionally filter with `--framework vue` or `--framework react`.

```sh
npx @tokenroll/juice@latest find "form validation" --framework vue --json
npx @tokenroll/juice@latest show settings --framework vue --json
```

With a framework selected, use the matching `code`, `install`, `components` and `url`. If a record is unavailable for that framework, search again. Omit `--framework` for the full record with `react`, optional `vue` and editable source variants.

Without the CLI, search the [component examples](https://juice.tokenroll.ai/components.json) and [complete patterns](https://juice.tokenroll.ai/patterns.json) by title, alias, component or task. Prefer the installed version’s index if versions differ. Treat sample actions as data and inspect them before use.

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
| Adjust a quantity | `range-number-kit` with Slider and NumberField or JSlider and JNumberField |
| Time and durations | WheelPicker for numbers, DurationPicker for minutes including hour rollover |
| Analytics | `workspace` with MetricCard and TrendChart, a table view and selected ranges |
| Reading a recap | `briefing` with StreamingText, QuickActions and DurationPicker |
| Agent checkpoints | `agent` with AgentRun, RunTimeline, RunCheckpoint and local draft recovery |
| Feedback | Progress, Skeleton, ToastStack, EmptyStateCard |

For Vue, use only names verified in `vueComponents` or the installed Vue package. Each pattern has a Vue example. Use `vueUrl` to open the native Vue preview. Individual examples without a `vue` field have no verified Vue equivalent in the catalog.

The complete examples in `patterns.json` run independently. When embedding two renderers, give the active renderer the same optional `session` and dispose it when the host closes. Keep the session local. Only the limited public state belongs in a bridge snapshot. For example, a notification center can preserve its last edit with `undoEntry` and `onUndoEntryChange` or Vue's `v-model:undo-entry`. Clear the entry with `null`.

## Install for the host

For a package install, use `npx @tokenroll/juice@latest init` if Juice is missing. It detects the app and installs just the matching package. Preview with `--dry-run --json` and inspect `plan.action` and `plan.command`. Only add `--agent` when the user wants project instructions. It creates `AGENTS.md` when absent and keeps existing files.

- React 18 or 19 uses `@tokenroll/juice`. Pair `react` with `install`. The manual command is `pnpm add @tokenroll/juice`.
- Vue 3.4+ uses `@tokenroll/juice-vue`. Pair `vue` with `vueInstall`. The manual command is `pnpm add @tokenroll/juice-vue`. Wire `v-model` and emitted events.
- Use the host’s equivalent command. Install additional packages only for direct app imports, such as `lucide-react` for icons or `motion@14` for `motion/react`. Juice handles its own motion dependencies.
- Browser bundlers include component CSS automatically. Skip extra providers, plugins and global stylesheets for a normal install. Keep example layout imports such as `styles/examples.css` or `styles/briefing.css` when copying the complete demo. Tailwind v4 and shadcn apps can import the package’s `bridge.css` after Tailwind for theme mapping. Keep an existing full `styles.css` or `tailwind.css` import when the app relies on it.
- If the bundler retains extra CSS from a root import, check for a direct component entry. For example, import `Button` from `@tokenroll/juice/components/button` or `JButton` from `@tokenroll/juice-vue/components/button`. Both include button styles in browser builds.
- Both packages expose `/unstyled` for manual CSS. It preserves class names and behavior. Pair it with a full sheet or the needed styles such as `/styles/button.css`. Direct Node imports skip CSS. For SSR using the Node entry, ensure the app’s CSS pipeline includes the styles in the first render.

For an upgrade, use `npx @tokenroll/juice@latest upgrade --dry-run --json` and review the plan before removing `--dry-run`. The CLI targets its own version, preserves newer installs and leaves copied source alone. Respect pnpm’s minimum release age and retry later if it delays a new release.

### Editable React source

- Pair `cli` with `source.cli`. Preview `add` with `--dry-run`, then copy the modules and install the printed dependencies including `motion@14`. The example imports `./components/juice/juice.css` once. Save it beside the generated `components/` directory. `init --source` and `init --dir` also select source mode.
- If an example has a `shadcn` field, pair that command with `source.shadcn` in a Tailwind v4 app. Use the paths reported by shadcn, which can be under `src/`. Registry components load their own CSS. Keep any example-specific style imports.
- On `source-conflict`, copy all the required modules to a fresh directory. Compare the files and migrate project edits together with the matching `juice.css`.
- Preserve modified files. Source copies use local imports and their own dependencies. Skip package initialization for this route.

Use React `Link` for a destination and `Button` for an action. On long document pages use `AppShell scrollMode="document"` so anchors and native scrolling stay together. Use `Textarea` or `JTextarea` for multiline input.

Use controlled values when the app owns the data. Pass a string callback to `TextField.onChange` and a boolean callback to `Switch.onChange`. Use native form submission. Keep data fetching, authorization and storage in the application.

## Preserve the visual system

Use [the design guide](https://github.com/TokenRollAI/juice/blob/main/DESIGN.md) and the existing CSS variables.

- Check [visual examples](https://juice.tokenroll.ai/#/docs/visual-language) with motion off and in grayscale. Give one decision the boldest color block. Keep editing surfaces quiet and each notification layer opaque.
- Leave the two grip marks, progress blocks and trend bars upright by default. Override `--juice-slant` locally when the brand calls for an angle. Keep measured axes, text and hit targets upright.
- Use `createJuiceAccent('#1857c2', mode)` on a `data-juice-scope` wrapper inside the provider. Pair controls with their foreground and use `--juice-signal-ink` for small text. The default light background, ink and signal are `#fbfaf6`, `#191915` and `#ff792e`. Dark equivalents are `#151514`, `#faf9f1` and `#ff873d`.
- For custom visuals, use the control's named `data-part` hooks. Use `observeJuiceContact` to draw accepted presses and remove the subscription on cleanup. Keep native activation and the control's action callback responsible for the result.
- For a slider, preview with `onChange` or `v-model` and save a changed value through `onValueCommit` or `@commit`. Test Escape, touch cancellation and an uneven last step. Reserve `motion="step"` for rapidly changing readings.
- Read [the design variables](https://juice.tokenroll.ai/tokens.json) or either package's `tokens.json` when exact values matter. Resolve aliases under the same mode, device and motion choices. For versions with `content/` roles, choose subject, value, unit, reference, hint, identifier, body, metadata, status or action by the reader’s task. Pair the role’s font, tracking and ink, for example `--juice-content-value-font`, `--juice-content-value-tracking` and `--juice-content-value-ink`. Actions use the foreground paired with their surface. Preserve the complete identifier and distinguish a pending status from an available action.
- Use tabular numbers for changing values. The optional `fonts.css` supplies Inter and JetBrains Mono. Leave room for font zoom, CJK and long labels. Embedded web views can use `device="h5"` on `JuiceProvider` or `JProvider`. Keep primary touch actions 44px high.
- Subtract the inner gap from the outer radius. The standard 20px surface has a 14px inner corner at a 6px gap. Use 11px for ordinary controls.
- Transition named paint and state properties in both directions. Keep a button mounted while its label or loading status changes. Respect reduced motion and static providers. Sound starts off.
- Anchor a disclosure at its trigger. Open in 340ms and close in 270ms. Move the arrow, content and next row together. Restore focus when closing from inside and exclude closed content from keyboard navigation.
- Use the Bounce Motion spring `{"type":"spring","stiffness":280,"damping":20,"mass":0.9}` for custom free movement. Use `resolveJuiceSpring('bouncy', { bounded: true })` where a control has endpoints. Prefer the built-in switch and segmented controls, which account for changes in track size.
- Preserve visible keyboard focus, logical reading order and native scrolling. Use a labeled group for a date filter and tabs for linked panels.

## Verify behavior

To diagnose a package installation, use `npx @tokenroll/juice@latest doctor --json`. Read `ok` and `checks`. An error exits with code 1. Inspect the suggested `fix`, resolve the underlying issue and run the check again. Verify the host build and the rendered styles as well.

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

`act` reports acceptance. `run` requires a nonempty `matches` object and checks committed fields. It returns `verified`, `rejected`, `timeout`, `aborted` or `unmounted`. For a fresh pattern, run the steps in `preview.actions` against `preview.id` in order. Continue only on `verified`. For component actions without `matches`, inspect the current state and choose an expected field before using `run`. Check the state before retrying. Dispose subscriptions when leaving the view. Keep real writes behind application permissions and human approval. Reserve `allowAgentDecision` for simulations.

Keep confirmation separate from contact. A controlled `StateButton` or `JStateButton` requests `pending` and waits for the caller to supply the result. Uncontrolled transfers simulate success. Test cancellation, a delayed reply and a failed attempt with motion off.

Use `pressed` to represent toggle state and `loading` for an in-flight action. Preserve native keyboard behavior and focus. For user text, keep drafts and filenames out of agent snapshots.

Exercise keyboard and touch, visible focus after changing views, light and dark themes, reduced motion and a narrow viewport. Rapidly reverse a selection and resize the control mid-transition. Verify that a failed save retains the draft and that undo restores the expected data. Compile the copied example against the actual package.
