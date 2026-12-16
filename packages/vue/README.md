# @tokenroll/juice-vue

Native Vue 3.4+ controls and agent blocks with Juice UI's shared tokens and motion policy. See the [interactive playground](https://juice.tokenroll.ai) and [source repository](https://github.com/TokenRollAI/juice).

## Install

From a Vue 3.4+ app, run this with Node.js 22 or later.

```bash
npx @tokenroll/juice@latest init
```

The shared CLI detects your framework and package manager. It adds only `@tokenroll/juice-vue` to a Vue app. In a workspace, run from the app directory or add `--cwd apps/web` with its path. If the app also uses React, add `--framework vue`.

For a manual install, use `pnpm add @tokenroll/juice-vue` or the equivalent in your package manager. Vue is the only peer dependency. Your bundler includes the styles, gestures and motion used by the components you import. No provider or plugin is required.

## Quickstart

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { JRollingNumber, JSegmentedControl, JSwitch } from '@tokenroll/juice-vue';

const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month', disabled: true },
];
const period = ref('week');
const comparisons = ref(false);
const amounts = { day: 124.5, week: 872.9, month: 3820.7 };
</script>

<template>
  <JSegmentedControl
    id="report-period"
    v-model="period"
    :options="periods"
    role="group"
    aria-label="Report period"
  />
  <JSwitch v-model="comparisons" label="Show comparison" />
  <JRollingNumber
    :value="amounts[period as keyof typeof amounts]"
    prefix="$"
    :decimals="2"
  />
</template>
```

## Styles and SSR

If your bundler keeps extra CSS from the root, import the component directly. This entry includes the button styles in browser builds.

```ts
import { JButton } from '@tokenroll/juice-vue/components/button';
```

- For Tailwind v4 or shadcn theme colors, import `@tokenroll/juice-vue/bridge.css` after Tailwind. Component CSS stays on demand.
- Existing apps can keep `@tokenroll/juice-vue/styles.css` or the full `@tokenroll/juice-vue/tailwind.css` bundle with theme mapping. Add `@tokenroll/juice-vue/fonts.css` for locally served Inter and JetBrains Mono.
- To manage CSS yourself, import from `@tokenroll/juice-vue/unstyled` and load a full sheet or individual files such as `@tokenroll/juice-vue/styles/button.css` for `JButton`. Components keep their class names and behavior.
- Direct Node imports are CSS-free. If an SSR build resolves the Node entry, include the styles in the initial HTML through the app’s CSS pipeline.

The default layout follows the viewport and pointer. Use `<JProvider device="h5">` in an embedded web view for smaller gutters and 44px primary actions. Inspect the [live type scale](https://juice.tokenroll.ai/#/docs/theming-tokens) or read `@tokenroll/juice-vue/tokens.json` for the design variables and aliases.

`JProvider` is optional. Use it to set `theme` (`light` or `dark`), `fill` (`slab` or `solid`), or `:animate="false"` for a static scope. Nested providers inherit the theme and fill unless explicitly set, and an ancestor can turn motion off for the entire subtree. The components honor the system reduced-motion preference. Use `useJuice()` for reactive theme settings and `useJuiceMotion().active` to gate motion in custom components.

## Customize the look

Open **Customize** in the [visual examples](https://juice.tokenroll.ai/#/docs/visual-language). Change the accent, switch to a neutral card, or adjust the corners and angle. **Copy CSS** exports rules for a wrapper with `class="brand"` and `data-juice-scope`.

For runtime colors, import `createJuiceAccent` from `@tokenroll/juice-vue`. Apply `:style="createJuiceAccent('#1857c2', mode)"` to a wrapper with `data-juice-scope` inside your provider. Use the current `'light'` or `'dark'` mode. The helper accepts opaque three- or six-digit hex colors. The brand surface keeps its exact color, with separate shades for smaller controls, text and progress. The default `--juice-slant` is `0deg`.

Use `observeJuiceContact(button, listener)` on a Juice button to drive custom graphics. The listener receives `phase`, `source`, `x`, `y` and `pressure`. Call the returned function on cleanup. Keep submission in the button's action handler.

## Components for websites and apps

All [interactive patterns](https://juice.tokenroll.ai/#/patterns/reading?framework=vue) run native Vue components. Open Code for the complete single-file component, or Agent to exercise its local actions.

To search from the terminal, use the optional Vue filter. The filtered `show` result pairs the single-file component in `code` with its `install` command. Keep the layout CSS import if the example includes one.

```sh
npx @tokenroll/juice@latest find "form validation" --framework vue --json
npx @tokenroll/juice@latest show settings --framework vue --json
```

| Task | Components | API |
| --- | --- | --- |
| Read an article | JProse, JPageOutline, JCallout | Pass heading IDs and labels to the outline. Listen for `active-change` or call `goTo(id)` |
| Work with records | JResourceTable | Supply `rows`, `columns`, `getRowId`, `v-model:sort` and `v-model:selected-ids`. Use the actions slot for visible selected rows |
| Edit settings | JErrorSummary, JSaveBar | Submit a real form, associate errors with inputs by ID and handle discard or undo in the owner |
| Review edits | JChangeReview | Give the group a unique `id` and a `label`. Use `v-model` for selected IDs and handle `apply` and optional `undo` |
| Read notifications | JNotificationBell, JNotificationBadge, JNotificationCenter | Bind `count`, `v-model:notifications`, `v-model:filter` or `v-model:muted` as appropriate |
| React and export | JReactionButton, JReactionBar, JHoldToConfirm, JProgressButton | Bind reactions with `v-model`. Keep export status, progress and cancellation in the caller |
| Reveal commands | JQuickActions, JSwipeRow, JSwipeCard, JToastStack | Use a stable item ID. Return a rejected promise or `false` from a pending row action to support retry |
| Pick a duration | JWheelPicker, JDurationPicker | Bind the value with `v-model`. For durations the value and bounds are minutes |
| Inspect data | JMetricCard, JTrendChart | Bind `v-model:selected` for the card and `v-model:selection` or `v-model:view` on the chart |
| Follow an agent | JComposer, JStreamingText, JAgentRun, JRunTimeline, JRunCheckpoint | Pass plain text as it arrives. Keep draft edits and authorization in the host |

## Controls

- **`JButton`** defaults to a regular button. Set `type="submit"` inside forms. Bind `:loading="saving"` so the label stays in place while the request completes. The `#leading` and `#trailing` slots accept icons. A busy button reuses the leading slot for its spinner. Use `JIconButton` with a meaningful `label` for a square control.
- **`JTextField`** uses a string `v-model`. Pass a stable `id` for server-rendered label, hint and error associations. Use its exposed `focus()` method to return to editing.
- **`JStateButton` in 0.9.** With `v-model:stage`, start the request when the button requests `pending`. Set the stage to `success` or `error` from your result. Only the uncontrolled example simulates a reply.
- **`JTextarea`** accepts a multiline string with `v-model` or an uncontrolled `default-value`. Use `label`, `hint` and `error` for accessible feedback. Native attributes and events such as `rows`, `maxlength`, `readonly` and `@focus` reach the textarea. A template ref exposes `focus()` and `select()` for manual copying. Use an explicit `id` when mounting multiple Vue apps on one page.
- **`JCheckbox`** supports boolean `v-model`, `default-checked` and `indeterminate`. Named checkboxes and switches follow native form reset for uncontrolled input. Reset controlled data in the parent.
- **[`JTabs`](https://juice.tokenroll.ai/#/components/tabs-morph?framework=vue)** binds the current value with `v-model` on `JTabs.Root`. Label the list and give each trigger and panel the same value.
- **[`JAccordion`](https://juice.tokenroll.ai/#/components/accordion-kit?framework=vue)** supports multiple open items. Set `type="multiple"` on `JAccordion.Root` and bind an array of item values with `v-model`.
- **[`JPagination` and `JBreadcrumbs`](https://juice.tokenroll.ai/#/components/nav-pagination?framework=vue)** work together in the package directory example. Bind the page with `v-model`, supply `page-count` and reset to page one when the breadcrumb path changes.
- **`JSegmentedControl`** accepts `v-model` or `default-value`, per-option `disabled`, and group-wide `disabled`. Use `role="group"` for value selectors such as date filters. The default `tablist` role supports roving focus and allows option `id` and `controls` to link real tab panels. Arrow keys and Home/End skip disabled options. Add icons through the `#option="{ option, active }"` slot.
- **`JSwitch`** accepts `v-model` or `default-checked`. Supply a visible `label` or an `aria-label`. Use `name` and optionally `value`, `required`, or `form` to participate in native forms.
- **`JProgress`** takes a `label` and a numeric `value`, or `:value="null"` while the total is unknown. Use `status="paused"` or `status="error"` to preserve the measurement. Pass `status="active"` to hold a full bar during verification. Without a status, reaching the maximum completes the bar.
- **[`JSlider` and `JNumberField`](https://juice.tokenroll.ai/#/components/range-number-kit?framework=vue)** accept `label`, `min`, `max`, `step`, `name` and `disabled`. Bind `v-model` for live updates or use `default-value` for an uncontrolled field.
- **`JSlider`** emits `@commit` once on release when the value changed, or for each keyboard step. Escape and pointer cancellation restore the starting value without a commit. Use `unit` for a visible suffix and `:get-value-text` for a spoken description.
- **`JRollingNumber`** rolls by default. Choose `motion="step"` for frequent updates. Set `:reserve-digits="4"` to keep space for a fourth whole digit and its grouping separator. It accepts `value`, `decimals`, `prefix`, and `suffix`. Set `format` to return your own display text. Use the same formatter on the server and client when hydrating.

## Check or upgrade

Use `npx @tokenroll/juice@latest info --json` to inspect the app and `npx @tokenroll/juice@latest doctor --json` to check compatibility. Preview an upgrade with `npx @tokenroll/juice@latest upgrade --dry-run` and remove `--dry-run` to apply it. If pnpm delays a new release, retry after the project’s minimum release age has passed.

## Agent actions

Use the [agent guide](https://juice.tokenroll.ai/llms.txt), [component index](https://juice.tokenroll.ai/components.json) and [pattern index](https://juice.tokenroll.ai/patterns.json). Pair `vue` with `vueInstall` and check `vueComponents` for export names. To create project instructions only when the app has no `AGENTS.md`, add `--agent` to `init`.

Import `ensureJuiceAgentBridge` and the bridge types directly from `@tokenroll/juice-vue`. React and Vue use the same browser bridge when mounted on one page. Only enable `allow-agent-decision` on `JToolApprovalGate` for simulations. The default leaves the approval decision to the user. Authorize real changes on the server.

With the report example mounted, inspect the current value and verify a change.

```js
const agent = window.__juiceAgent;
const id = 'report-period';
const next = agent.snapshot()[id].state.value === 'week' ? 'day' : 'week';
const result = await agent.run(id, { action: 'select', payload: next, matches: { value: next } });
```


Give a control an `id` to expose its live state via `window.__juiceAgent.query(id)`. Use `actions?.(id)` to list actions and `subscribe?.(id, onChange)` to follow changes on hosts that support subscriptions. After mounting, call `window.__juiceAgent.act('report-period', 'select', 'day')` to select an enabled period. Switches support `toggle` and `set` with a boolean payload. Blocked, invalid, and redundant control actions return `false`.

Use `useJuiceAgentNode(id, type, getState, actions)` to publish your own controls. The ID can be a string, ref, or getter. Return `false` from an action to report a rejected request. The composable registers on mount and removes the entry when the ID changes or the component unmounts. Keep nested state values stable between changes so subscriptions can compare the state after each component update.

The package also exports `JBadge`, `JKbd`, `JStateButton`, `JScrubPanel`, `JSlideConfirm`, `JDynamicIsland`, `JMorphCard`, `JToastStack`, `JComposer`, `JThinkingMorph`, `JToolApprovalGate`, `JGroundedAnswer`, `JContextBudgetMeter`, and `JSubagentSwarmBoard`.
