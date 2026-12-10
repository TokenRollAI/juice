<p align="left">
  <img src="./docs/logo.svg" width="44" height="44" alt="Juice UI Logo" />
</p>

# Juice UI (`@tokenroll/juice` & `@tokenroll/juice-vue`)

**Juice UI** is a modern, tactile, behavior-complete UI & micro-interaction library by **TokenRollAI** with **108 live blocks**, **200+ exported primitives**, perceptual `oklab` concentric tokens, built-in zero-wrapper Motion spring physics, one-line Tailwind v4 / shadcn integration, and a deterministic Agent Bridge across React 18/19 and Vue 3.

- **Official Website & Live 108-Block Playground**: https://juice.tokenroll.ai
- **Design Constitution**: [`DESIGN.md`](./DESIGN.md) — Porcelain + Electric Juice tokens, concentric geometry, silent Motion physics & anti-slop guardrails
- **Machine-Readable Agent Index**: https://juice.tokenroll.ai/llms.txt
- **React Package**: `@tokenroll/juice` (`packages/juice`)
- **Vue 3 Package**: `@tokenroll/juice-vue` (`packages/vue`)
- **CLI & Atomic shadcn Registry**: 32 atomic `shadcn` items (`public/r/*.json`) + 17 CLI source modules (`npx @tokenroll/juice`)
- **AI Agent Skill**: `npx skills add TokenRollAI/juice` (`skills/juice/SKILL.md`)

## Three Ways to Use Juice UI

### 1. Direct npm Import (Zero Wrapper · Built-In Motion · One-Line Tailwind v4 CSS)
```bash
pnpm add @tokenroll/juice motion
```

In `app/globals.css` (after `@import "tailwindcss";`):
```css
@import "@tokenroll/juice/tailwind.css";
```

Then import directly — **no `<JuiceProvider>` or `<JuiceMotionProvider>` required**:
```tsx
'use client';

import { useState } from 'react';
import { Button, Dialog, Switch, TextField, ToolApprovalGate } from '@tokenroll/juice';

export function DeployPanel() {
  const [slug, setSlug] = useState('payments-api');
  const [canary, setCanary] = useState(true);

  return (
    <div className="space-y-4">
      <TextField label="Service" value={slug} onChange={(e) => setSlug(e.target.value)} />
      <Switch checked={canary} onChange={setCanary} label="Canary rollout" />
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button variant="signal">Confirm Release</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Content>
            <Dialog.Title>Ship {slug}?</Dialog.Title>
            <Dialog.Description>Traffic will shift gradually across edge nodes.</Dialog.Description>
            <Dialog.Footer>
              <Dialog.Close asChild><Button variant="ghost">Cancel</Button></Dialog.Close>
              <Dialog.Close asChild><Button variant="primary">Ship now</Button></Dialog.Close>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ToolApprovalGate
        tool="db.migrate"
        command="ALTER TABLE orders ADD COLUMN refunded_at timestamptz;"
        onDecision={({ decision, mode }) => console.log(decision, mode)}
      />
    </div>
  );
}
```

> Wrap with `<JuiceProvider defaultTheme="dark" defaultFill="solid" animate={false}>` only when you need scoped theme switching or deterministic 0ms static frames. Host `<MotionConfig reducedMotion="always">` and OS `prefers-reduced-motion` are honored automatically.

Subpath exports:
- `@tokenroll/juice` / `@tokenroll/juice/primitives` — Production primitives with built-in lightweight `LazyMotion` springs (`Button`, `TextField`, `Select`, `Switch`, `Checkbox`, `Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Tabs`, `Accordion`, `ToastViewport`, `Beam`, `ThinkingOrb`, `VoiceGlow`, `VoiceWords`, `WorkingArc`, `Rating`, `ButtonGroup`, `InputGroup`, etc.).
- `@tokenroll/juice/blocks` — All 108 interactive blocks across Inputs & Forms, Overlays & Menus, Navigation & Layout, Data & Content, Feedback & Motion, AI & Agents, Ambient & Voice, and Workspace & Media.
- `@tokenroll/juice/motion` — Advanced Motion utilities (`JuiceMotionProvider`, `JuiceSpringButton`, `JuiceMorphPill`, `JuicePresence`, `JuiceSurface`, `useJuiceSpring`, `JUICE_SPRINGS`, `JUICE_VARIANTS`).
- `@tokenroll/juice/tailwind.css` — Recommended one-line Tailwind v4 / shadcn entrypoint (`@layer theme` tokens + shadcn variable bridge + `@layer components` scoped rules).
- `@tokenroll/juice/styles.css` / `tokens.css` / `scoped.css` / `layered.css` / `bridge.css` — Modular CSS bundles for non-Tailwind or custom layering setups.
- `@tokenroll/juice/core` — Framework-agnostic `window.__juiceAgent` bridge (zero React, zero Motion).
- `@tokenroll/juice/sound` — Optional zero-asset procedural Web Audio synthesizer (strictly opt-in, silent by default).

### 2. Atomic shadcn Registry or CLI Source Copy
Install self-contained atomic components directly into any shadcn / Tailwind v4 app (explicit `components/juice/` targets):
```bash
npx shadcn@latest add https://juice.tokenroll.ai/r/button.json \
  https://juice.tokenroll.ai/r/text-field.json \
  https://juice.tokenroll.ai/r/switch.json \
  https://juice.tokenroll.ai/r/dialog.json \
  https://juice.tokenroll.ai/r/tool-approval-gate.json
```

Or copy source modules with the built-in zero-dependency CLI (17 modules):
```bash
npx @tokenroll/juice list
npx @tokenroll/juice init --dir src/components/juice
npx @tokenroll/juice add tool-approval-gate slash-mention-composer beam-card rating-card
```

### 3. Vue 3 & AI Agent Skill
```bash
pnpm add @tokenroll/juice-vue
npx skills add TokenRollAI/juice
```

## Workspace Structure

- `packages/juice` (`@tokenroll/juice`): Porcelain + Electric Juice `oklab` tokens, built-in zero-wrapper Motion runtime, 108 interactive blocks & 200+ primitives, Tailwind v4 CSS bundle, optional `/sound`, and 17-module CLI.
- `packages/vue` (`@tokenroll/juice-vue`): Native Vue 3 composition hooks and components sharing the same token ramp and `window.__juiceAgent` protocol.
- `apps/bench` (`@tokenroll/juice-site`): Official Juice UI Website, Visual Gallery, Docs, 32-item shadcn Registry (`/r/*.json`), `/llms.txt` & 108-Block Playground.
- `skills/juice/SKILL.md`: Agent skill definition.

## Local Development

```bash
pnpm install
pnpm dev            # Official website & Playground at http://localhost:4320
pnpm build          # Build @tokenroll/juice, @tokenroll/juice-vue, registry, llms.txt & website
pnpm typecheck
pnpm test
```
