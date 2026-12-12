<img src="./docs/logo.svg" width="44" height="44" alt="" />

# Juice UI

A React and Vue 3 component library for websites, apps and AI interfaces. Try the [playground](https://juice.tokenroll.ai/), [browse the component examples](https://juice.tokenroll.ai/#/components/overview) or [choose controls by task](https://juice.tokenroll.ai/#/docs/choosing-components).

## Start with a task

On the [Juice Mail demo](https://juice.tokenroll.ai/#mail), star a message on desktop, archive it on the phone, then undo from either view. Both windows share one in-memory mailbox. The [React example](apps/bench/src/mail/mail-showcase.tsx) uses local sample data and never sends email. **Copy app prompt** includes the selected appearance and motion settings, leaving out your drafts and searches.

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

## React 18 or 19

```sh
pnpm add @tokenroll/juice motion
```

```tsx
'use client';

import { useState } from 'react';
import { SegmentedControl } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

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

```sh
pnpm add @tokenroll/juice-vue
```

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { JSegmentedControl } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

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

Vue has a [native set of exports](packages/vue/README.md). Check the Vue tab or the `vue` field on the example you want to use.

## Styles and motion

Import one stylesheet per app. With Tailwind v4, use the package's `tailwind.css` after Tailwind in place of `styles.css`.

```css
@import "tailwindcss";
@import "@tokenroll/juice/tailwind.css";
```

The optional `fonts.css` entry in either package serves Inter and JetBrains Mono locally. See the [design guide](DESIGN.md) for typography, corners, scrollbars and animation. Both renderers respect reduced motion. Sound starts off. A provider is optional.

Open the [Pen library and token map](design/README.md) or [try the layouts](https://juice.tokenroll.ai/#/docs/theming-tokens). Both packages export the same `tokens.json`. For an embedded web view, use `device="h5"` on `JuiceProvider` or `JProvider` to keep 44px primary actions with smaller gutters.

## Source and agent workflows

Search by purpose or exported name. The first two commands read the bundled example index and leave your project unchanged.

```sh
npx @tokenroll/juice find "form validation" --json
npx @tokenroll/juice show settings --json
npx @tokenroll/juice list --json
```

For editable React source, copy a module and its dependencies with the Juice CLI. Install the packages printed at the end of the command. Import the generated `juice.css` once.

```sh
npx @tokenroll/juice add settings --dir components/juice
```

For an existing Tailwind v4 project, the [shadcn registry](apps/bench/public/r/registry.json) installs smaller React components with their own style imports. Use the file locations reported by shadcn.

```sh
npx shadcn@latest add https://juice.tokenroll.ai/r/button.json
```

The [agent guide](apps/bench/public/llms.txt), [component index](apps/bench/public/components.json) and [pattern index](apps/bench/public/patterns.json) are generated from the site examples. Install the [coding skill](skills/juice/SKILL.md) with `npx skills add TokenRollAI/juice`.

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
pnpm check:examples  # compile the copied React, CLI, shadcn and Vue files
```

Both packages compile the [same core](packages/juice/src/core.ts) and ship the same CSS. [Vue](packages/vue) installs independently. On pages using both frameworks, they share a browser bridge, press handling and sound preferences. The [site](apps/bench) loads the Vue renderer on demand. See the [architecture diagram](docs/architecture.svg) for the build and distribution paths.
