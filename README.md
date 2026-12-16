<img src="./docs/logo.svg" width="44" height="44" alt="" />

# Juice UI

A React and Vue 3 component library for websites, apps and AI interfaces. Try the [playground](https://juice.tokenroll.ai/), [browse the component examples](https://juice.tokenroll.ai/#/components/overview) or [choose controls by task](https://juice.tokenroll.ai/#/docs/choosing-components).

The [homepage](https://juice.tokenroll.ai/) uses the same components you can install. Choose Snap, Glide or Bounce, then try the transfer, memory slider and reading chart. Open [Motion & Provider](https://juice.tokenroll.ai/#/docs/provider-optional) to change the speed and copy the spring settings.

## Install Juice UI

Open the folder containing your React 18/19 or Vue 3.4+ app’s `package.json`. Run this with Node.js 22 or later.

```sh
npx @tokenroll/juice@latest init
```

Juice detects the framework and package manager and installs the matching package. Import a component and your bundler includes the styles and motion it uses. No provider, plugin or entry file edits are required.

In a workspace, run from the app directory or append `--cwd apps/web` with the app’s path. If both frameworks are present, select `--framework react` or `--framework vue`. Add `--dry-run` to preview changes. For a manual install, jump to [React](#react-18-or-19) or [Vue](#vue-34).

## React 18 or 19

For a manual install, add just the React package.

```sh
pnpm add @tokenroll/juice
```

```tsx
'use client';

import { useState } from 'react';
import { SegmentedControl } from '@tokenroll/juice';

const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const;

export default function Period() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  return (
    <SegmentedControl
      id="report-period"
      role="group"
      aria-label="Time period"
      options={periods}
      value={period}
      onChange={setPeriod}
      spring="bouncy"
    />
  );
}
```

## Vue 3.4+

For a manual install, add just the Vue package.

```sh
pnpm add @tokenroll/juice-vue
```

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { JSegmentedControl } from '@tokenroll/juice-vue';

const period = ref('day');
const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
</script>

<template>
  <JSegmentedControl
    id="report-period" v-model="period" role="group"
    aria-label="Time period" :options="periods"
  />
</template>
```

Search the catalog for `Vue 3` to see native examples, or type an export such as `JPagination` to open it directly. The [Vue package](packages/vue/README.md) lists the available exports.

## Styles and motion

Component styles load automatically in browser builds. If a bundler keeps extra CSS from the package root, use a direct import like `@tokenroll/juice/components/button` or `@tokenroll/juice-vue/components/button`. Both include the button styles.

To reuse your Tailwind v4 or shadcn theme, add the optional `bridge.css` after Tailwind. The Vue package provides the same CSS paths under `@tokenroll/juice-vue`.

```css
@import "tailwindcss";
@import "@tokenroll/juice/bridge.css";
```

Use the `/unstyled` entry when managing CSS yourself. It preserves component behavior and class names while skipping automatic CSS. For example, in a bundled client entry you can load only the button styles.

```tsx
import { Button } from '@tokenroll/juice/unstyled';
import '@tokenroll/juice/styles/button.css';
```

Direct Node imports load no CSS. If your SSR tool resolves the Node entry, include the needed styles in the initial HTML through your framework’s stylesheet pipeline.

The optional `fonts.css` entry in either package serves Inter and JetBrains Mono locally. See the [design guide](DESIGN.md) for typography, corners, scrollbars and animation. Both renderers respect reduced motion. Sound starts off. A provider is optional.

Open **Customize** in the [visual examples](https://juice.tokenroll.ai/#/docs/visual-language) to tune the accent, color coverage, corners and angle. Copy the CSS or use [createJuiceAccent and the component parts](DESIGN.md#adapt-the-visual-language). Try [basic elements together](https://juice.tokenroll.ai/#/docs/elements) in a simulated export, then test the button, progress, number and form separately.

Open the [Pen library and token map](design/README.md) or [try the layouts](https://juice.tokenroll.ai/#/docs/theming-tokens). Both packages export the same `tokens.json`. For an embedded web view, use `device="h5"` on `JuiceProvider` or `JProvider` to keep 44px primary actions with smaller gutters.

## Check the setup

These optional, read-only commands show which framework and package manager Juice found and how to fix any issues.

```sh
npx @tokenroll/juice@latest info --json
npx @tokenroll/juice@latest doctor --json
```

If pnpm delays a new release under its minimum release age policy, retry after the waiting period.

## Upgrading to 0.9

- **Controlled transfers.** When `StateButton` or `JStateButton` requests `pending`, set the stage to `pending` and start the operation. Set `success` or `error` when it resolves. A controlled button can wait indefinitely. An uncontrolled button still simulates the result for demos.
- **Sliders.** Use `onChange` or `v-model` for immediate feedback. Save with `onValueCommit` or `@commit`. A new range, step or disabled fieldset cancels the current drag without committing its old value.
- **Copied React source.** A `source-conflict` report lists required files that differ before anything is written. Copy the components you use together into an empty folder, compare the files and port your edits. Keep the matching `juice.css` with the new sources. The package upgrade command leaves copied files alone.

```sh
npx @tokenroll/juice@0.9.0 add StateButton Slider --dir ./juice-next
```

## Start with a task

Use the [Juice interaction contract](DESIGN.md#the-juice-interaction-contract) to design or review a component. In [Motion & Provider](https://juice.tokenroll.ai/#/docs/provider-optional), choose **Wait**, confirm the simulated transfer and turn off motion. Try a failure and review the same details again.

In the [Juice Mail demo](https://juice.tokenroll.ai/#mail), star a message in **Web**, switch to **Mobile** to archive it, then undo from either tab. The views share a mailbox and keep their own searches and reading positions. The [React example](apps/bench/src/mail/mail-showcase.tsx) uses local sample data and never sends email. **Copy app prompt** includes the selected appearance and motion settings, leaving out your drafts and searches.

Choose **Try live** in the [catalog](https://juice.tokenroll.ai/#/components/overview) to interact with examples side by side. Open a title for its code, installation command, and agent controls. When a Vue tab is available, switching to it mounts the actual Vue component.

In **Patterns**, switch between React and Vue to compare the same draft, selection or pending save. Each example keeps its own data in the open tab. **Reset** clears that example. Reloading clears them all.

Try **Agent run** and choose **All changes**. Retry the timed-out link, edit the title and switch frameworks before saving. You can apply the draft locally and restore the original. The **Agent** tab walks through the same task. In **Code**, open the filename menu to jump to the state, template or a specific control. Copying gives you the complete file, including its local data and actions.

| Task | What to try | Components |
| --- | --- | --- |
| [Read a guide](apps/bench/src/patterns/reading.tsx) · [Vue](apps/bench/src/patterns/reading.vue) | Jump to a heading and enlarge the text without losing your place | Prose, PageOutline, Callout |
| [Manage articles](apps/bench/src/patterns/library.tsx) · [Vue](apps/bench/src/patterns/library.vue) | Sort by reads, narrow a selection, archive and undo | ResourceTable, TextField, SegmentedControl |
| [Edit settings](apps/bench/src/patterns/settings.tsx) · [Vue](apps/bench/src/patterns/settings.vue) | Submit an invalid address, follow the error link, fix it and save | ErrorSummary, SaveBar, Switch |
| [Review suggestions](apps/bench/src/patterns/review.tsx) · [Vue](apps/bench/src/patterns/review.vue) | Compare individual fields and apply only selected edits to a draft | ChangeReview, Checkbox, Button |
| [Triage notifications](apps/bench/src/patterns/inbox.tsx) · [Vue](apps/bench/src/patterns/inbox.vue) | Archive, mute and undo without losing newer arrivals | NotificationCenter, NotificationBell, NotificationBadge |
| [Prepare a release](apps/bench/src/patterns/delight.tsx) · [Vue](apps/bench/src/patterns/delight.vue) | React, cancel an export, download the finished file and undo an archive | ReactionBar, HoldToConfirm, ProgressButton |
| [Review an agent run](apps/bench/src/patterns/agent.tsx) · [Vue](apps/bench/src/patterns/agent.vue) | Inspect evidence, retry a missing source and edit a draft at a checkpoint | AgentRun, RunTimeline, RunCheckpoint |
| [Explore analytics](apps/bench/src/patterns/workspace.tsx) · [Vue](apps/bench/src/patterns/workspace.vue) | Compare periods, drag across dates and inspect each article’s contribution | MetricCard, TrendChart |
| [Prepare a weekly brief](apps/bench/src/patterns/briefing.tsx) · [Vue](apps/bench/src/patterns/briefing.vue) | Replay a recap, pin a topic and prepare a reminder for import | StreamingText, QuickActions, DurationPicker |

The briefing uses the [same model](apps/bench/src/patterns/briefing-model.ts) for both frameworks. It computes a recap from sample data without calling a model service. Downloading the calendar file requires a click and importing it is a separate step.

## Source and agent workflows

Search the bundled examples by task or exported name. The optional `--framework vue` filter limits results to working Vue examples. Use `--framework react` for React.

```sh
npx @tokenroll/juice@latest find "form validation" --framework vue --json
npx @tokenroll/juice@latest show settings --framework vue --json
```

With a framework selected, `show` returns matching `code` and `install` fields. Omit the filter for the full record. Pair `react` with `install` or `vue` with `vueInstall`. Keep any small layout stylesheet imported by the example. Some React examples also import icons from `lucide-react`.

For editable React source, pair `cli` with `source.cli`. Use `add` to copy modules. The older `init --dir` form and `init --source` copy the shared React files. Use `--cwd` to select an app for package installation.

Install the packages printed by the CLI, including `motion@14`, and import the generated `juice.css` once. The copied example already includes that import.

```sh
npx @tokenroll/juice list --json
npx @tokenroll/juice add settings --dir components/juice
```

For an existing Tailwind v4 project, the [shadcn registry](apps/bench/public/r/registry.json) installs React components with their own style imports. Pair `shadcn` with `source.shadcn` where available and use the file locations reported by shadcn.

```sh
npx shadcn@latest add https://juice.tokenroll.ai/r/button.json
```

The [agent guide](apps/bench/public/llms.txt), [component index](apps/bench/public/components.json) and [pattern index](apps/bench/public/patterns.json) are generated from the site examples. Use `npx @tokenroll/juice@latest init --agent` to create an `AGENTS.md` in the app only if one is missing. Install the reusable [coding skill](skills/juice/SKILL.md) with `npx skills add TokenRollAI/juice`.

On either mounted period example above, verify a change in the browser console.

```js
const result = await window.__juiceAgent.run('report-period', {
  action: 'select',
  payload: 'month',
  matches: { value: 'month' },
});
console.log(result);
```

Use unique IDs. Keep credentials and private drafts out of snapshots. A bridge action only verifies local state. Require server-side authorization for writes. `ToolApprovalGate` and `JToolApprovalGate` expose status by default. Only playgrounds should enable `allowAgentDecision`.

## Development

Use Node 22+ and the pnpm version in `package.json`.

```sh
pnpm install
pnpm dev             # http://localhost:4320
pnpm build           # packages, indexes, shadcn registry and site
pnpm build:offline   # optional standalone playground at .tmp/juice-ui/Juice-UI.html
pnpm typecheck
pnpm test
pnpm check:mail      # exercise the built inbox in a local Chrome installation
pnpm check:interactions  # exercise pointer, keyboard and touch transitions in Chrome
pnpm check:examples  # compile the copied React, CLI, shadcn and Vue files
pnpm check:adoption  # pack both libraries and verify browser styles, SSR imports and strict types
```

Both packages compile the [same core](packages/juice/src/core.ts) and ship the same CSS. [Vue](packages/vue) installs independently. On pages using both frameworks, they share a browser bridge, press handling and sound preferences. The [site](apps/bench) loads the Vue renderer on demand. See the [architecture diagram](docs/architecture.svg) for the build and distribution paths.
