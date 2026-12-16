# @tokenroll/juice

React 18 and 19 controls for websites, apps and AI interfaces. Explore the [playground](https://juice.tokenroll.ai), the [component library](https://juice.tokenroll.ai/#/components/overview) or the [working examples](https://juice.tokenroll.ai/#/patterns/reading).

## Install

From your React 18 or 19 app, run this with Node.js 22 or later.

```sh
npx @tokenroll/juice@latest init
```

The CLI detects your package manager and installs Juice. In a workspace, run from the app directory or add `--cwd apps/web` with the app’s path. To install manually, use `pnpm add @tokenroll/juice` or the equivalent in your package manager.

Import the controls you use. Your bundler includes their styles and motion without a provider, plugin or separate Motion install.

```tsx
'use client';

import { useState } from 'react';
import { Button, Switch, TextField } from '@tokenroll/juice';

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

## Styles and SSR

If your bundler keeps extra CSS from the root, import the component directly. This entry includes the button styles in browser builds.

```tsx
import { Button } from '@tokenroll/juice/components/button';
```

- For Tailwind v4 or shadcn theme colors, import `@tokenroll/juice/bridge.css` after Tailwind. Component CSS stays on demand.
- Existing apps can keep `@tokenroll/juice/styles.css` or the full `@tokenroll/juice/tailwind.css` bundle with theme mapping. Optional entries include `fonts.css`, `tokens.css`, `scoped.css` and `layered.css`.
- To manage CSS yourself, import from `@tokenroll/juice/unstyled` and load a full sheet or individual files such as `@tokenroll/juice/styles/button.css`. Components keep their class names and behavior.
- Direct Node imports are CSS-free. If an SSR build resolves the Node entry, include the styles in the initial HTML through the app’s CSS pipeline.

The default layout follows the viewport and pointer. Use `<JuiceProvider device="h5">` in an embedded web view for smaller gutters and 44px primary actions. Inspect the [live type scale](https://juice.tokenroll.ai/#/docs/theming-tokens) or read `@tokenroll/juice/tokens.json` for the design variables and aliases.

## Customize the look

Open **Customize** in the [visual examples](https://juice.tokenroll.ai/#/docs/visual-language). Change the accent, switch to a neutral card, or adjust the corners and angle. **Copy CSS** exports rules for a wrapper with `class="brand"` and `data-juice-scope`.

For runtime colors, import `createJuiceAccent` from `@tokenroll/juice`. Apply `style={createJuiceAccent('#1857c2', mode)}` to a wrapper with `data-juice-scope` inside your provider. Use the current `'light'` or `'dark'` mode. The helper accepts opaque three- or six-digit hex colors. The brand surface keeps its exact color, with separate shades for smaller controls, text and progress. The default `--juice-slant` is `0deg`.

Use `observeJuiceContact(button, listener)` on a Juice button to drive custom graphics. The listener receives `phase`, `source`, `x`, `y` and `pressure`. Call the returned function on cleanup. Keep submission in the button's action handler.

## Components and behavior

Try the [basic elements](https://juice.tokenroll.ai/#/docs/elements) independently or in a simulated export.

- `Link` renders a native anchor, accepts `href`, `download` and a ref, and keeps inline text selectable. Use `variant="quiet"` in navigation. Put `scrollMode="document"` on `AppShell` to keep long pages in the browser’s scroll history. Its default viewport mode scrolls the main panel.
- **Upgrading to 0.9.** With a controlled `StateButton`, handle `pending` in `onStageChange` and supply `success` or `error` through `stage` after the request. Only uncontrolled examples simulate success.
- `Button` keeps keyboard focus while `loading` blocks duplicate requests. Supply a boolean from the first render to reserve spinner space.
- `Progress` accepts `value={null}` while the total is unknown. Use `status="paused"` or `status="error"` to preserve the measurement. Use `status="active"` to hold a full bar during verification. Without a status, reaching the maximum completes the bar.
- [`Slider` and `NumberField`](https://juice.tokenroll.ai/#/components/range-number-kit) accept `label`, `min`, `max`, `step`, `name` and `disabled`. Supply `value` and `onChange` to control the current value. A `NumberField` can also use `defaultValue`.
- In `Slider`, use `onChange` for the live preview and `onValueCommit` to save a changed value on release or a keyboard step. Escape and pointer cancellation restore the starting value without a commit. Use `unit` for a visible suffix and `getValueText` for a spoken description.
- `RollingNumber` rolls by default. Choose `motion="step"` for frequently changing readings. Set `reserveDigits={4}` to keep space for a fourth whole digit and its grouping separator.

Use the root import or choose a subpath.

| Subpath | Contents |
| --- | --- |
| `/primitives` | Controls, composable components and behavior hooks |
| `/patterns` | Reading, tables, settings, review, notifications, action menus, analytics, agent runs, text streams and wheel inputs |
| `/blocks` | Complete examples such as ScrubPanel, ToolApprovalGate and AgentTrace |
| `/components/button` | Button with its styles in browser builds |
| `/unstyled` | Root exports with manual stylesheet loading |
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

## Check or upgrade

Use `npx @tokenroll/juice@latest info --json` to inspect the app and `npx @tokenroll/juice@latest doctor --json` to check compatibility. Preview changes with `npx @tokenroll/juice@latest upgrade --dry-run`. Remove `--dry-run` to upgrade to the running CLI’s version. If pnpm delays a new release, retry after the project’s minimum release age has passed.

## Find an example

```sh
npx @tokenroll/juice find "bulk actions" --json
npx @tokenroll/juice show library --json
npx @tokenroll/juice list --json
```

The bundled `/components.json` and `/patterns.json` contain working examples. Pair the `react` field with `install`. You can filter `find` and `show` with `--framework react` or `--framework vue`. With that filter, `show --json` returns the selected framework’s `code` and `install`. Keep any example layout CSS and direct imports like `lucide-react` for icons.

For editable React files, pair `cli` with `source.cli`, install the listed dependencies including `motion@14` and load the local `juice.css` once. The example includes this import. Both `init --source` and `init --dir` copy the shared React files. In Tailwind v4 projects, pair `shadcn` with `source.shadcn` where available. Registry components load their own CSS.

If `add` or `init --source` reports `source-conflict`, compare the listed files with a fresh copy. For example, run `npx @tokenroll/juice add StateButton Slider --dir ./juice-next` for a project using those components. Merge your local edits before switching the imports and stylesheet. Preview any intended replacement with `--force --dry-run --json`.

For coding assistants, see the [agent guide](https://juice.tokenroll.ai/llms.txt). Add `--agent` to `init` to create project instructions only when the app has no `AGENTS.md`.

## Verify a change

With the example above mounted, call the [agent bridge](https://juice.tokenroll.ai/#/docs/agent-bridge-joplo) in the browser console.

```js
const agent = window.__juiceAgent;
agent.actions('digest');
await agent.run('digest', { action: 'set', payload: false, matches: { checked: false } });
```

A unique ID exposes a participating control on the page. Keep private state out of snapshots. Verify permissions and approve real writes on the server. `ToolApprovalGate` defaults to read-only access through the bridge. Reserve `allowAgentDecision` for simulations.
