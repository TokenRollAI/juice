# @tokenroll/juice

Modern, tactile React 18/19 UI library with **108 live blocks**, **200+ accessible primitives**, perceptual `oklab` concentric tokens, built-in zero-wrapper Motion spring physics, one-line Tailwind v4 / shadcn integration, and a deterministic Agent Bridge.

- **Website & Live 108-Block Playground**: https://juice.tokenroll.ai
- **Machine-Readable Index**: https://juice.tokenroll.ai/llms.txt
- **Repository**: https://github.com/TokenRollAI/juice
- **Agent Skill**: `npx skills add TokenRollAI/juice`

## Option 1 · Direct npm Import (Zero Wrapper · Built-In Motion)

```bash
pnpm add @tokenroll/juice motion
```

Add one line to `app/globals.css` (after `@import "tailwindcss";`):
```css
@import "@tokenroll/juice/tailwind.css";
```

```tsx
'use client';

import { Button, Switch, ToolApprovalGate } from '@tokenroll/juice';

export function App() {
  return (
    <>
      <Button variant="signal">Deploy</Button>
      <Switch defaultChecked label="Canary rollout" />
      <ToolApprovalGate
        tool="db.migrate"
        command="ALTER TABLE orders ADD COLUMN refunded_at timestamptz;"
        onDecision={({ decision, mode }) => console.log(decision, mode)}
      />
    </>
  );
}
```

## Option 2 · Atomic shadcn Registry or CLI Source Copy

```bash
npx shadcn@latest add https://juice.tokenroll.ai/r/button.json https://juice.tokenroll.ai/r/dialog.json https://juice.tokenroll.ai/r/tool-approval-gate.json
```

```bash
npx @tokenroll/juice list
npx @tokenroll/juice init --dir src/components/juice
npx @tokenroll/juice add tool-approval-gate beam-card rating-card
```
