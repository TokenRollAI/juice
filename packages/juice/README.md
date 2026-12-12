# @tokenroll/juice

React 18 and 19 controls for websites, apps and AI interfaces. Explore the [playground](https://juice.tokenroll.ai), the [component library](https://juice.tokenroll.ai/#/components/overview) or the [working examples](https://juice.tokenroll.ai/#/patterns/reading).

## Install

```sh
pnpm add @tokenroll/juice motion
```

Import the stylesheet once. A provider is optional.

```tsx
'use client';

import { useState } from 'react';
import { Button, Switch, TextField } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Preferences() {
  const [name, setName] = useState('Studio');
  const [weekly, setWeekly] = useState(true);
  return (
    <section style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
      <TextField label="Workspace name" value={name} onChange={setName} />
      <Switch id="digest" label="Weekly digest" checked={weekly} onChange={setWeekly} />
      <Button variant="secondary" onClick={() => { setName('Studio'); setWeekly(true); }}>
        Restore defaults
      </Button>
    </section>
  );
}
```

With Tailwind v4, import `@tokenroll/juice/tailwind.css` after Tailwind in place of `styles.css`. Use `fonts.css` for optional local variable fonts. The other available entries are `tokens.css`, `scoped.css`, `layered.css` and `bridge.css`.

The default layout follows the viewport and pointer. Use `<JuiceProvider device="h5">` in an embedded web view for smaller gutters and 44px primary actions. Inspect the [live type scale](https://juice.tokenroll.ai/#/docs/theming-tokens) or read `@tokenroll/juice/tokens.json` for the design variables and aliases.

## Components and behavior

Use the root import or choose a subpath.

| Subpath | Contents |
| --- | --- |
| `/primitives` | Controls, composable components and behavior hooks |
| `/patterns` | Reading, tables, settings, review, notifications, action menus, analytics, agent runs, text streams and wheel inputs |
| `/blocks` | Complete examples such as ScrubPanel, ToolApprovalGate and AgentTrace |
| `/motion` | JuiceSwap, JuicePresence, spring helpers and motion components |
| `/core` | Framework-independent gestures, layout helpers, shared state and the agent bridge |
| `/sound` | Optional sound, disabled by default |

### Choose by behavior

| Intent | Components | Use |
| --- | --- | --- |
| Give feedback | `Button`, `IconButton`, `ReactionBar` | Use `pressed` for a toggle and `loading` for pending work. Keep a stable label on icon buttons. |
| Control a long action | `HoldToConfirm`, `ProgressButton`, `ToastStack` | Bind progress to completed work. Pass your own items to the stack to handle dismissal or retry. |
| Reveal commands | `QuickActions`, `SwipeRow`, `SwipeCard` | A swipe reveals the available actions. Execution requires a separate activation. |
| Manage arrivals | `NotificationBell`, `NotificationBadge`, `NotificationCenter` | Pass an unread count or a collection with stable IDs. Undo preserves later arrivals. |
| Choose a duration | `WheelPicker`, `DurationPicker` | Duration values are minutes. A five minute step turns 1 h 55 into 2 h on the next increment. |
| Work with data | `MetricCard`, `TrendChart` | Supply daily values and optional previous values. A selected range includes both endpoints. |
| Write and review | `Composer`, `StreamingText`, `AgentRun`, `RunTimeline`, `RunCheckpoint` | Supply a send handler and accumulated plain text. The app owns the transport, evidence and approval policy. |

See the [live examples with source](https://juice.tokenroll.ai/components.json) and [complete workflows](https://juice.tokenroll.ai/patterns.json). A component can be controlled by your app or demonstrated locally. Check the example for supported actions and state fields.

Use `resolveJuiceSpring('bouncy')` for a custom Motion transition. Use `{ bounded: true }` for travel with a fixed endpoint. System reduced motion, an ancestor with `animate={false}` and `MotionConfig reducedMotion="always"` all take priority.

## Find an example

```sh
npx @tokenroll/juice find "bulk actions" --json
npx @tokenroll/juice show library --json
npx @tokenroll/juice list --json
```

The bundled `/components.json` and `/patterns.json` contain working examples. Pair the `react` field with `install`. For editable files run `cli` with `source.cli`, or `shadcn` with `source.shadcn` when available.

## Verify a change

With the example above mounted, call the [agent bridge](https://juice.tokenroll.ai/#/docs/agent-bridge-joplo) in the browser console.

```js
const agent = window.__juiceAgent;
agent.actions('digest');
await agent.run('digest', { action: 'set', payload: false, matches: { checked: false } });
```

A unique ID exposes a participating control on the page. Keep private state out of snapshots. Verify permissions and approve real writes on the server. `ToolApprovalGate` defaults to read-only access through the bridge. Reserve `allowAgentDecision` for simulations.
