# @tokenroll/juice-vue

Native Vue 3.4+ controls and agent blocks with Juice UI's shared tokens and motion policy. See the [interactive playground](https://juice.tokenroll.ai) and [source repository](https://github.com/TokenRollAI/juice).

## Install

```bash
pnpm add @tokenroll/juice-vue
```

The package includes the shared gesture and state logic. Vue projects only need Vue 3.4+ as a peer dependency.

Import `@tokenroll/juice-vue/styles.css` once, or use `@tokenroll/juice-vue/tailwind.css` after Tailwind v4. Add `@tokenroll/juice-vue/fonts.css` if you want the locally served Inter and JetBrains Mono fonts.

The default layout follows the viewport and pointer. Use `<JProvider device="h5">` in an embedded web view for smaller gutters and 44px primary actions. Inspect the [live type scale](https://juice.tokenroll.ai/#/docs/theming-tokens) or read `@tokenroll/juice-vue/tokens.json` for the design variables and aliases.

## Quickstart

```vue
<script setup lang="ts">
import { ref } from 'vue';
import '@tokenroll/juice-vue/styles.css';
import { JProvider, JRollingNumber, JSegmentedControl, JSwitch } from '@tokenroll/juice-vue';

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
  <JProvider default-theme="light">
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
  </JProvider>
</template>
```

`JProvider` is optional. Use it to set `theme` (`light` or `dark`), `fill` (`slab` or `solid`), or `:animate="false"` for a static scope. Nested providers inherit the theme and fill unless explicitly set, and an ancestor can turn motion off for the entire subtree. The components honor the system reduced-motion preference. Use `useJuice()` for reactive theme settings and `useJuiceMotion().active` to gate motion in custom components.

## Components for websites and apps

All [interactive patterns](https://juice.tokenroll.ai/#/patterns/reading?framework=vue) run native Vue components. Open Code for the complete single-file component, or Agent to exercise its local actions.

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
- **`JCheckbox`** supports boolean `v-model`, `default-checked` and `indeterminate`. Named checkboxes and switches follow native form reset for uncontrolled input. Reset controlled data in the parent.

- **`JSegmentedControl`** accepts `v-model` or `default-value`, per-option `disabled`, and group-wide `disabled`. Use `role="group"` for value selectors such as date filters. The default `tablist` role supports roving focus and allows option `id` and `controls` to link real tab panels. Arrow keys and Home/End skip disabled options. Add icons through the `#option="{ option, active }"` slot.
- **`JSwitch`** accepts `v-model` or `default-checked`. Supply a visible `label` or an `aria-label`. Use `name` and optionally `value`, `required`, or `form` to participate in native forms.
- **`JRollingNumber`** accepts `value`, `decimals`, `prefix`, and `suffix`. Set `format` to return your own display text. Use the same formatter on the server and client when hydrating.

## Agent actions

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
