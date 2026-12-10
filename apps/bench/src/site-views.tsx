import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  Button,
  CopySnippet,
  JuiceProvider,
  Kbd,
  ScrubPanel,
  SegmentedControl,
  StateButton,
  Switch,
  TextField,
  useJuice,
  type JuiceAgentBridge,
} from '@tokenroll/juice';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  ChevronRight,
  CornerDownLeft,
  Home,
  Layers,
  Moon,
  Play,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  COMPONENT_COUNT,
  ORDERED_COMPONENTS,
  PILLAR_GROUPS,
  searchComponents,
  type EnrichedComponentEntry,
} from './component-meta.ts';

export type SitePage = 'home' | 'components' | 'docs';

export type DocSectionId =
  | 'introduction'
  | 'installation'
  | 'cli-registry'
  | 'primitives-vs-blocks'
  | 'provider-optional'
  | 'theming-tokens'
  | 'agent-bridge-joplo'
  | 'vue-3'
  | 'sound-migration'
  | 'api-index';

type DocGroup = 'Get Started' | 'Guides' | 'Reference';

export type DocNavItem = {
  id: DocSectionId;
  label: string;
  group: DocGroup;
  summary: string;
};

export const DOC_NAV_ITEMS: readonly DocNavItem[] = [
  {
    id: 'introduction',
    label: 'Introduction',
    group: 'Get Started',
    summary: 'What Juice is and how it fits into a React or Vue app.',
  },
  {
    id: 'installation',
    label: 'Installation',
    group: 'Get Started',
    summary: 'One package, one CSS line, five components to start.',
  },
  {
    id: 'cli-registry',
    label: 'shadcn & CLI',
    group: 'Get Started',
    summary: 'Copy editable component source into your repository.',
  },
  {
    id: 'primitives-vs-blocks',
    label: 'Imports',
    group: 'Get Started',
    summary: 'Root import, /primitives, /blocks, /core and /sound.',
  },
  {
    id: 'provider-optional',
    label: 'Motion & Provider',
    group: 'Guides',
    summary: 'Spring motion works out of the box; JuiceProvider is optional.',
  },
  {
    id: 'theming-tokens',
    label: 'Theming & Tokens',
    group: 'Guides',
    summary: 'Accent color, surfaces, and the tonal ramp behind every control.',
  },
  {
    id: 'agent-bridge-joplo',
    label: 'Agent Bridge',
    group: 'Guides',
    summary: 'Let tests and coding agents read state and trigger actions.',
  },
  {
    id: 'vue-3',
    label: 'Vue 3',
    group: 'Guides',
    summary: 'SFC usage via @tokenroll/juice-vue.',
  },
  {
    id: 'sound-migration',
    label: 'Sound (optional)',
    group: 'Guides',
    summary: 'UI sound is off by default and now lives at @tokenroll/juice/sound.',
  },
  {
    id: 'api-index',
    label: 'API Index',
    group: 'Reference',
    summary: `All ${COMPONENT_COUNT} components grouped by task, with their primitives.`,
  },
] as const;

const LEGACY_DOC_IDS: Readonly<Record<string, DocSectionId>> = {
  'web-audio-synth': 'sound-migration',
  sounds: 'sound-migration',
  sound: 'sound-migration',
  'getting-started': 'installation',
  theming: 'theming-tokens',
  'agent-bridge': 'agent-bridge-joplo',
};

export function resolveDocSection(raw: string | null | undefined): DocSectionId {
  if (!raw) return 'introduction';
  const direct = DOC_NAV_ITEMS.find((d) => d.id === raw);
  if (direct) return direct.id;
  return LEGACY_DOC_IDS[raw] ?? 'introduction';
}

function docHref(id: DocSectionId): string {
  return id === 'introduction' ? '#/docs' : `#/docs/${id}`;
}

type PkgManager = 'pnpm' | 'npm' | 'bun';

const QUICKSTART_TSX = `'use client';

import { useState } from 'react';
import { Button, Dialog, Switch, TextField, ToolApprovalGate } from '@tokenroll/juice';

export default function JuiceDemo() {
  const [taskName, setTaskName] = useState('');
  const [notify, setNotify] = useState(true);

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 440 }}>
      <TextField
        label="Task name"
        placeholder="Ship onboarding v2"
        value={taskName}
        onChange={setTaskName}
      />

      <Switch checked={notify} onChange={setNotify} label="Notify the team" />

      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>Publish task</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Title>Publish “{taskName || 'Untitled'}”?</Dialog.Title>
            <Dialog.Description>
              {notify ? 'The team will be notified.' : 'Nobody will be notified.'}
            </Dialog.Description>
            <Dialog.Footer>
              <Dialog.Close asChild>
                <Button variant="secondary">Cancel</Button>
              </Dialog.Close>
              <Dialog.Close asChild>
                <Button>Publish</Button>
              </Dialog.Close>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ToolApprovalGate
        tool="db.migrate"
        command="ALTER TABLE tasks ADD COLUMN due_at timestamptz;"
        risk="Schema change"
        onDecision={({ decision, mode }) => console.log(decision, mode)}
      />
    </div>
  );
}`;

const RUNTIME_EXPORTS = [
  'JuiceProvider',
  'useJuice',
  'JUICE_SPRINGS',
  'useJuiceAgentNode',
  'useControllableState',
  'useScrubDrag',
  'useRovingFocus',
  'Kbd',
  'Badge',
  'SegmentedControl',
  'RollingNumber',
  'Dialog',
  'Sheet',
  'Popover',
  'DropdownMenu',
  'Tabs',
  'Accordion',
  'Tooltip',
] as const;

const TOKEN_RAMP = [
  { key: 'w4', token: '--juice-w4', use: 'Hover wash' },
  { key: 'w6', token: '--juice-w6', use: 'Wells & tracks' },
  { key: 'w12', token: '--juice-w12', use: 'Pressed / off switch' },
  { key: 'w20', token: '--juice-w20', use: 'Strong divider' },
  { key: 'faint', token: '--juice-faint', use: 'Placeholder text' },
  { key: 'mute', token: '--juice-mute', use: 'Secondary text' },
] as const;

const SIGNAL_TOKENS = [
  { token: '--juice-signal', use: 'Fills: checked switch, slider, primary accents' },
  { token: '--juice-signal-ink', use: 'Accent-colored text and icons' },
  { token: '--juice-signal-tint', use: 'Badges and highlighted rows' },
  { token: '--juice-control-active', use: 'Checked controls (defaults to signal)' },
] as const;

function DocCrumb({ group }: { group: DocGroup }) {
  return (
    <nav className="site-comp-breadcrumb" aria-label="Breadcrumb">
      <a href="#/docs">Docs</a>
      <ChevronRight size={12} aria-hidden="true" />
      <span className="site-comp-breadcrumb-current">{group}</span>
    </nav>
  );
}

function DocSection({
  group,
  title,
  lead,
  wide,
  children,
}: {
  group: DocGroup;
  title: string;
  lead: ReactNode;
  wide?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={wide ? 'site-prose site-prose-wide' : 'site-prose'}>
      <DocCrumb group={group} />
      <h1 className="site-doc-h1">{title}</h1>
      <p className="site-doc-lead">{lead}</p>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Docs page
// ─────────────────────────────────────────────────────────────────────────────

export function DocsPage({
  activeDoc,
  onSelectDoc,
  onJumpToBlock,
}: {
  activeDoc: DocSectionId;
  onSelectDoc: (doc: DocSectionId) => void;
  onJumpToBlock: (blockId: string) => void;
}) {
  const [pkgMgr, setPkgMgr] = useState<PkgManager>('pnpm');
  const [demoAnimate, setDemoAnimate] = useState(true);
  const [apiQuery, setApiQuery] = useState('');
  const [bridgeLog, setBridgeLog] = useState('// Run an action above to see the live state');

  const groups: readonly DocGroup[] = ['Get Started', 'Guides', 'Reference'];
  const currentIdx = DOC_NAV_ITEMS.findIndex((item) => item.id === activeDoc);
  const prevDoc = currentIdx > 0 ? DOC_NAV_ITEMS[currentIdx - 1] : undefined;
  const nextDoc =
    currentIdx >= 0 && currentIdx < DOC_NAV_ITEMS.length - 1
      ? DOC_NAV_ITEMS[currentIdx + 1]
      : undefined;

  const installPrefix = pkgMgr === 'npm' ? 'npm install' : `${pkgMgr} add`;

  const apiGroups = useMemo(() => {
    const q = apiQuery.trim();
    if (!q) return PILLAR_GROUPS.map((g) => ({ id: g.id, label: g.label, description: g.description, entries: g.entries }));
    const hits = new Set(searchComponents(q).map((e) => e.block.id));
    return PILLAR_GROUPS.map((g) => ({
      id: g.id,
      label: g.label,
      description: g.description,
      entries: g.entries.filter((e) => hits.has(e.block.id)),
    })).filter((g) => g.entries.length > 0);
  }, [apiQuery]);

  const runtimeMatches = useMemo(() => {
    const q = apiQuery.trim().toLowerCase();
    return q ? RUNTIME_EXPORTS.filter((name) => name.toLowerCase().includes(q)) : RUNTIME_EXPORTS;
  }, [apiQuery]);

  const runDocsBridgeAction = (id: string, action: string, payload?: unknown) => {
    const bridge = (window as unknown as { __juiceAgent?: JuiceAgentBridge }).__juiceAgent;
    bridge?.act(id, action, payload);
    const snap = bridge?.snapshot()?.[id]?.state;
    setBridgeLog(
      `window.__juiceAgent.act('${id}', '${action}'${
        payload !== undefined ? `, ${JSON.stringify(payload)}` : ''
      })\n→ ${JSON.stringify(snap ?? {}, null, 2)}`,
    );
  };

  const goDoc = (doc: DocSectionId) => (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onSelectDoc(doc);
  };

  return (
    <div className="site-docs-layout">
      <aside className="site-docs-sidebar" aria-label="Documentation navigation">
        {groups.map((group) => (
          <div key={group} className="site-docs-nav-group">
            <div className="site-docs-nav-heading">{group}</div>
            <ul className="site-docs-nav-list">
              {DOC_NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const active = item.id === activeDoc;
                return (
                  <li key={item.id}>
                    <a
                      href={docHref(item.id)}
                      className="site-docs-nav-link"
                      data-active={active ? 'true' : undefined}
                      aria-current={active ? 'page' : undefined}
                      onClick={goDoc(item.id)}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </aside>

      <article className="site-docs-article">
        {activeDoc === 'introduction' && (
          <DocSection
            group="Get Started"
            title="Introduction"
            lead={
              <>
                Juice (<code>@tokenroll/juice</code>) is a set of {COMPONENT_COUNT} React components
                — with a Vue 3 companion — that respond to touch the way physical controls do:
                switches glide on springs, buttons compress, sheets follow your finger.
              </>
            }
          >
            <h2 className="site-doc-h2">What you get</h2>
            <ul className="site-doc-list">
              <li>
                <strong>Real spring motion by default</strong> — no wrapper to add. Respects{' '}
                <code>prefers-reduced-motion</code> and your own <code>MotionConfig</code>.
              </li>
              <li>
                <strong>Accessible primitives</strong> — Button, TextField, Switch, Select,
                Dialog, Tabs, Menu and more, with keyboard support and ARIA wiring done.
              </li>
              <li>
                <strong>Ready-made blocks</strong> — AI agent surfaces, data views, and app
                patterns you can drop in or copy and edit.
              </li>
              <li>
                <strong>Fits your stack</strong> — one CSS line for Tailwind v4, or install
                individual components through the shadcn CLI.
              </li>
            </ul>

            <h2 className="site-doc-h2">Try it</h2>
            <p className="site-doc-p">Press and hold the payment button, or drag the rows:</p>
            <div className="site-doc-demo-frame">
              <StateButton
                id="docs-intro-btn"
                title="Pay invoice #2041"
                recipient="billing@acme.dev"
                amount={640}
              />
              <ScrubPanel id="docs-intro-scrub" />
            </div>

            <p className="site-doc-p">
              Ready to install? Continue to{' '}
              <a href={docHref('installation')} onClick={goDoc('installation')}>
                Installation
              </a>
              .
            </p>
          </DocSection>
        )}

        {activeDoc === 'installation' && (
          <DocSection
            group="Get Started"
            title="Installation"
            lead="One package, one CSS line. Motion is built in — there is no provider to wrap your app in."
          >
            <h2 className="site-doc-h2">1. Install the package</h2>
            <div className="site-doc-bar">
              <span className="site-doc-bar-label">Package manager</span>
              <SegmentedControl<PkgManager>
                aria-label="Package manager"
                options={[
                  { value: 'pnpm', label: 'pnpm' },
                  { value: 'npm', label: 'npm' },
                  { value: 'bun', label: 'bun' },
                ]}
                value={pkgMgr}
                onChange={setPkgMgr}
              />
            </div>
            <CopySnippet label="Terminal" code={`${installPrefix} @tokenroll/juice motion`} />

            <h2 className="site-doc-h2">2. Add the stylesheet</h2>
            <p className="site-doc-p">
              With Tailwind v4 (including shadcn projects), add one line after the Tailwind import.
              Juice styles sit in Tailwind’s <code>components</code> layer, so your utility
              classes still win.
            </p>
            <CopySnippet
              label="app/globals.css"
              code={`@import "tailwindcss";\n@import "@tokenroll/juice/tailwind.css";`}
            />
            <p className="site-doc-p">Not using Tailwind? Import the standalone stylesheet once:</p>
            <CopySnippet label="app/layout.tsx" code={`import '@tokenroll/juice/styles.css';`} />

            <h2 className="site-doc-h2">3. Use five components</h2>
            <p className="site-doc-p">
              This file compiles as-is in a Next.js App Router or Vite project. It covers the five
              components most apps start with: <code>Button</code>, <code>TextField</code>,{' '}
              <code>Switch</code>, <code>Dialog</code> and <code>ToolApprovalGate</code>.
            </p>
            <CopySnippet label="app/juice-demo.tsx" code={QUICKSTART_TSX} />

            <h2 className="site-doc-h2">Teach your coding agent</h2>
            <p className="site-doc-p">
              Install the Juice skill so Claude Code, Codex and similar tools know the component
              catalog and import paths:
            </p>
            <CopySnippet label="Terminal" code="npx skills add TokenRollAI/juice" />
          </DocSection>
        )}

        {activeDoc === 'cli-registry' && (
          <DocSection
            group="Get Started"
            title="shadcn & CLI"
            lead="Prefer to own the source? Install components as editable files with the shadcn CLI or the Juice CLI."
          >
            <h2 className="site-doc-h2">shadcn registry</h2>
            <p className="site-doc-p">
              Add the Juice namespace to <code>components.json</code> once:
            </p>
            <CopySnippet
              label="components.json"
              code={`{\n  "registries": {\n    "@juice": "https://juice.tokenroll.ai/r/{name}.json"\n  }\n}`}
            />
            <p className="site-doc-p">Then install the components you need:</p>
            <CopySnippet
              label="Terminal"
              code="npx shadcn@latest add @juice/button @juice/text-field @juice/switch @juice/dialog @juice/tool-approval-gate"
            />
            <p className="site-doc-p">
              Files land in <code>components/juice/</code> (shared helpers in{' '}
              <code>components/juice/internal/</code>). Your existing{' '}
              <code>components/ui/button.tsx</code> is left untouched. Without the namespace, use
              the full URL:
            </p>
            <CopySnippet
              label="Terminal"
              code="npx shadcn@latest add https://juice.tokenroll.ai/r/button.json"
            />

            <h2 className="site-doc-h2">Juice CLI</h2>
            <p className="site-doc-p">
              The Juice CLI copies any component on this site by its page slug:
            </p>
            <CopySnippet
              label="Terminal"
              code={`npx @tokenroll/juice add tool-approval-gate state-button\nnpx @tokenroll/juice list`}
            />
          </DocSection>
        )}

        {activeDoc === 'primitives-vs-blocks' && (
          <DocSection
            group="Get Started"
            title="Imports"
            lead="Import everything from the package root. Subpaths exist when you want a narrower entry point."
          >
            <div className="site-subpath-cards">
              <div className="site-subpath-card">
                <code>@tokenroll/juice</code>
                <p>Every primitive and block. The default choice; unused code is tree-shaken.</p>
              </div>
              <div className="site-subpath-card">
                <code>@tokenroll/juice/primitives</code>
                <p>
                  Building blocks only: <code>Button</code>, <code>TextField</code>,{' '}
                  <code>Dialog</code>, <code>Select</code>, <code>Tooltip</code>, hooks.
                </p>
              </div>
              <div className="site-subpath-card">
                <code>@tokenroll/juice/blocks</code>
                <p>Composed, ready-made components such as ToolApprovalGate and DataGrid.</p>
              </div>
              <div className="site-subpath-card">
                <code>@tokenroll/juice/core</code>
                <p>Framework-free runtime (agent bridge, types) used by the Vue package.</p>
              </div>
              <div className="site-subpath-card">
                <code>@tokenroll/juice/sound</code>
                <p>
                  Optional UI sound. Off by default; see{' '}
                  <a href={docHref('sound-migration')} onClick={goDoc('sound-migration')}>
                    Sound
                  </a>
                  .
                </p>
              </div>
            </div>

            <CopySnippet
              label="app/page.tsx"
              code={`import { Button, Dialog, ToolApprovalGate } from '@tokenroll/juice';`}
            />
          </DocSection>
        )}

        {activeDoc === 'provider-optional' && (
          <DocSection
            group="Guides"
            title="Motion & Provider"
            lead={
              <>
                Spring motion ships inside every component — install <code>motion</code> and it
                just works. <code>&lt;JuiceProvider&gt;</code> is only for scoping theme, surface,
                or turning motion off.
              </>
            }
          >
            <h2 className="site-doc-h2">What decides whether things animate</h2>
            <ol className="site-doc-list">
              <li>
                <code>&lt;JuiceProvider animate=&#123;false&#125;&gt;</code> anywhere above a
                component freezes it (useful for screenshots and visual tests).
              </li>
              <li>
                Your own <code>&lt;MotionConfig reducedMotion="always"&gt;</code> or the OS{' '}
                <code>prefers-reduced-motion</code> setting turns springs off.
              </li>
              <li>Otherwise components animate with calibrated springs.</li>
            </ol>

            <div className="site-doc-demo-frame site-doc-demo-column">
              <div className="site-doc-bar site-doc-bar-flush">
                <span className="site-doc-bar-label">
                  <code>animate=&#123;{String(demoAnimate)}&#125;</code>
                </span>
                <Switch
                  checked={demoAnimate}
                  onChange={setDemoAnimate}
                  label="Spring motion"
                />
              </div>
              <JuiceProvider animate={demoAnimate}>
                <StateButton id="docs-provider-btn" amount={320} />
              </JuiceProvider>
            </div>

            <CopySnippet
              label="app/preview.tsx"
              code={`import { JuiceProvider, StateButton } from '@tokenroll/juice';

export function StaticPreview() {
  return (
    <JuiceProvider theme="dark" fill="solid" animate={false}>
      <StateButton id="checkout" amount={320} />
    </JuiceProvider>
  );
}`}
            />
          </DocSection>
        )}

        {activeDoc === 'theming-tokens' && (
          <DocSection
            group="Guides"
            title="Theming & Tokens"
            lead="Change one accent variable and every checked switch, slider fill and highlight follows. Surfaces derive their tonal steps from two colors."
          >
            <h2 className="site-doc-h2">Accent</h2>
            <div className="site-token-table" role="table" aria-label="Accent tokens">
              {SIGNAL_TOKENS.map((t) => (
                <div key={t.token} className="site-token-row" role="row">
                  <span
                    className="site-token-swatch"
                    style={{ background: `var(${t.token})` }}
                    aria-hidden="true"
                  />
                  <code role="cell">{t.token}</code>
                  <span role="cell">{t.use}</span>
                </div>
              ))}
            </div>
            <CopySnippet
              label="app/globals.css"
              code={`.juice-root {\n  --juice-signal: #3d63ff;\n  --juice-on-signal: #ffffff;\n  --juice-signal-ink: #2445d4;\n  --juice-signal-tint: #e4ebff;\n  /* Keep checked controls neutral instead: */\n  /* --juice-control-active: var(--juice-ink); */\n}`}
            />

            <h2 className="site-doc-h2">Surface ramp</h2>
            <p className="site-doc-p">
              Wells, tracks, dividers and secondary text are mixed from{' '}
              <code>--fill-on</code> (ink) and <code>--fill-slab</code> (card). Override those two
              and the whole ramp recalculates — in light, dark and solid cards.
            </p>
            <div className="site-ramp-strip" aria-label="Live tonal ramp">
              {TOKEN_RAMP.map((step) => (
                <div key={step.key} className="site-ramp-step">
                  <span className="site-ramp-chip" style={{ background: `var(${step.token})` }} />
                  <code>{step.key}</code>
                  <span>{step.use}</span>
                </div>
              ))}
            </div>
            <CopySnippet
              label="app/globals.css"
              code={`.brand-surface {\n  --fill-on: #f3f3f0;\n  --fill-slab: #161615;\n}`}
            />

            <h2 className="site-doc-h2">Nested corners</h2>
            <p className="site-doc-p">
              Inner corners follow <code>inner = outer − padding</code>: cards use{' '}
              <code>20px</code>, rows inside them <code>14px</code>, compact controls{' '}
              <code>10px</code>.
            </p>
          </DocSection>
        )}

        {activeDoc === 'agent-bridge-joplo' && (
          <DocSection
            group="Guides"
            title="Agent Bridge"
            lead={
              <>
                Interactive blocks register their state and actions on{' '}
                <code>window.__juiceAgent</code>, so end-to-end tests and coding agents can drive
                the UI without brittle selectors.
              </>
            }
          >
            <div className="site-doc-demo-frame site-doc-demo-column">
              <ScrubPanel id="docs-bridge-scrub" />
              <div className="site-doc-actions">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Play size={12} />}
                  onClick={() => runDocsBridgeAction('docs-bridge-scrub', 'setTension', 90)}
                >
                  setTension(90)
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Play size={12} />}
                  onClick={() => runDocsBridgeAction('docs-bridge-scrub', 'setSwatch', 'emerald')}
                >
                  setSwatch(&apos;emerald&apos;)
                </Button>
              </div>
              <pre className="site-json-box">{bridgeLog}</pre>
            </div>

            <CopySnippet
              label="components/deploy-toggle.tsx"
              code={`'use client';

import { useState } from 'react';
import { useJuiceAgentNode } from '@tokenroll/juice';

export function DeployToggle({ id = 'deploy-toggle' }: { id?: string }) {
  const [armed, setArmed] = useState(false);

  useJuiceAgentNode(id, 'DeployToggle', { armed }, {
    arm: () => setArmed(true),
    reset: () => setArmed(false),
  });

  return (
    <button type="button" onClick={() => setArmed(!armed)}>
      {armed ? 'Armed' : 'Idle'}
    </button>
  );
}`}
            />
          </DocSection>
        )}

        {activeDoc === 'vue-3' && (
          <DocSection
            group="Guides"
            title="Vue 3"
            lead={
              <>
                <code>@tokenroll/juice-vue</code> brings the same styles, motion and agent bridge to
                Vue 3 single-file components.
              </>
            }
          >
            <CopySnippet label="Terminal" code="pnpm add @tokenroll/juice-vue" />
            <CopySnippet
              label="App.vue"
              code={`<script setup lang="ts">
import '@tokenroll/juice-vue/styles.css';
import { JProvider, JStateButton, JScrubPanel, JToolApprovalGate } from '@tokenroll/juice-vue';
</script>

<template>
  <JProvider theme="dark" fill="slab">
    <JStateButton id="vue-payout" :amount="420" />
    <JScrubPanel id="vue-scrub" />
    <JToolApprovalGate id="vue-gate" />
  </JProvider>
</template>`}
            />
          </DocSection>
        )}

        {activeDoc === 'sound-migration' && (
          <DocSection
            group="Guides"
            title="Sound (optional)"
            lead={
              <>
                Juice components are silent by default. If you used UI sound before, it now lives
                in its own entry point: <code>@tokenroll/juice/sound</code>.
              </>
            }
          >
            <div className="site-doc-callout">
              <strong>Coming from an older bookmark?</strong> The Sound Studio page has been
              retired. Everything it offered is available from the import below.
            </div>

            <h2 className="site-doc-h2">Turn sound on</h2>
            <CopySnippet
              label="app/sound.ts"
              code={`import { playJuiceSound, setJuiceSoundEnabled } from '@tokenroll/juice/sound';

setJuiceSoundEnabled(true);
playJuiceSound('tap');`}
            />

            <h2 className="site-doc-h2">What changed</h2>
            <ul className="site-doc-list">
              <li>
                <code>JuiceProvider</code>, <code>Button</code> and press hooks now default to{' '}
                <code>sound=&#123;false&#125;</code>.
              </li>
              <li>
                Imports of <code>playJuiceSound</code> from <code>@tokenroll/juice</code>,{' '}
                <code>/primitives</code> or <code>/core</code> still work but are deprecated —
                switch them to <code>/sound</code>.
              </li>
              <li>
                Opt in per tree with <code>&lt;JuiceProvider sound&gt;</code> or per control with{' '}
                <code>&lt;Button sound=&quot;tap&quot;&gt;</code> once sound is enabled.
              </li>
            </ul>
          </DocSection>
        )}

        {activeDoc === 'api-index' && (
          <DocSection
            group="Reference"
            title="API Index"
            wide
            lead={`All ${COMPONENT_COUNT} components grouped by task. Each links to its live page with code and install options.`}
          >
            <div className="site-api-filter-row">
              <div className="site-api-search">
                <TextField
                  aria-label="Filter components and exports"
                  value={apiQuery}
                  onChange={setApiQuery}
                  placeholder="Filter by name, alias or primitive…"
                  prefix={<Search size={14} />}
                  clearable
                />
              </div>
            </div>

            <div className="site-api-layers">
              {runtimeMatches.length > 0 && (
                <section className="site-api-layer-box">
                  <div className="site-api-layer-head">
                    <div>
                      <h2 className="site-api-layer-title">Runtime &amp; composable primitives</h2>
                      <p className="site-api-layer-sub">
                        Provider, hooks and compound components used across the catalog.
                      </p>
                    </div>
                  </div>
                  <div className="site-prim-chips">
                    {runtimeMatches.map((name) => (
                      <code key={name} className="site-prim-chip">
                        {name}
                      </code>
                    ))}
                  </div>
                </section>
              )}

              {apiGroups.map((group) => (
                <section key={group.id} className="site-api-layer-box">
                  <div className="site-api-layer-head">
                    <div>
                      <h2 className="site-api-layer-title">{group.label}</h2>
                      <p className="site-api-layer-sub">{group.description}</p>
                    </div>
                    <span className="site-count-pill">{group.entries.length}</span>
                  </div>
                  <div className="site-api-block-grid">
                    {group.entries.map((entry) => (
                      <a
                        key={entry.block.id}
                        href={`#/components/${entry.block.id}`}
                        className="site-api-block-btn"
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                          e.preventDefault();
                          onJumpToBlock(entry.block.id);
                        }}
                      >
                        <div className="site-api-block-text">
                          <div className="site-api-block-name">{entry.title}</div>
                          <div className="site-api-block-desc">
                            {(entry.primitives.length > 0
                              ? entry.primitives
                              : [entry.block.source.symbol]
                            ).join(' · ')}
                          </div>
                        </div>
                        <ArrowUpRight size={13} className="site-api-block-arrow" />
                      </a>
                    ))}
                  </div>
                </section>
              ))}

              {apiGroups.length === 0 && runtimeMatches.length === 0 && (
                <div className="site-empty-box">
                  <div className="site-empty-title">Nothing matches &ldquo;{apiQuery}&rdquo;</div>
                  <Button size="sm" variant="secondary" onClick={() => setApiQuery('')}>
                    Clear filter
                  </Button>
                </div>
              )}
            </div>
          </DocSection>
        )}

        <nav className="site-doc-pager" aria-label="Documentation pagination">
          {prevDoc ? (
            <a href={docHref(prevDoc.id)} className="site-doc-pager-btn" onClick={goDoc(prevDoc.id)}>
              <ArrowLeft size={14} aria-hidden="true" />
              <div>
                <span className="site-doc-pager-dir">Previous</span>
                <span className="site-doc-pager-label">{prevDoc.label}</span>
              </div>
            </a>
          ) : (
            <span />
          )}

          {nextDoc ? (
            <a
              href={docHref(nextDoc.id)}
              className="site-doc-pager-btn site-doc-pager-next"
              onClick={goDoc(nextDoc.id)}
            >
              <div>
                <span className="site-doc-pager-dir">Next</span>
                <span className="site-doc-pager-label">{nextDoc.label}</span>
              </div>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Global ⌘K palette
// ─────────────────────────────────────────────────────────────────────────────

type PaletteItem =
  | { kind: 'page'; id: SitePage; label: string; hint: string }
  | { kind: 'doc'; id: DocSectionId; label: string; hint: string }
  | { kind: 'block'; id: string; label: string; hint: string }
  | { kind: 'action'; id: 'toggle-theme'; label: string; hint: string };

function blockItem(entry: EnrichedComponentEntry): PaletteItem {
  return { kind: 'block', id: entry.block.id, label: entry.title, hint: entry.pillarLabel };
}

export function CommandPaletteModal({
  open,
  onClose,
  onNavigatePage,
  onNavigateDoc,
  onJumpToBlock,
}: {
  open: boolean;
  onClose: () => void;
  onNavigatePage: (page: SitePage) => void;
  onNavigateDoc: (doc: DocSectionId) => void;
  onJumpToBlock: (blockId: string) => void;
}) {
  const { theme, setTheme } = useJuice();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const groupedItems = useMemo(() => {
    const pages: PaletteItem[] = [
      { kind: 'page', id: 'home', label: 'Home', hint: 'Showcase' },
      { kind: 'block', id: 'overview', label: 'All components', hint: `${COMPONENT_COUNT} components` },
      { kind: 'page', id: 'docs', label: 'Documentation', hint: 'Guides & reference' },
    ];

    const actions: PaletteItem[] = [
      {
        kind: 'action',
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        hint: 'Appearance',
      },
    ];

    const q = query.trim().toLowerCase();
    const textMatch = (...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q));

    const docs: PaletteItem[] = DOC_NAV_ITEMS.filter((d) => !q || textMatch(d.label, d.summary, d.id)).map(
      (d) => ({ kind: 'doc', id: d.id, label: d.label, hint: d.group }),
    );

    const groups: Array<{ title: string; items: PaletteItem[] }> = q
      ? [
          { title: 'Components', items: searchComponents(q).slice(0, 20).map(blockItem) },
          { title: 'Documentation', items: docs },
          { title: 'Pages', items: pages.filter((p) => textMatch(p.label, p.hint)) },
          { title: 'Actions', items: actions.filter((a) => textMatch(a.label, a.hint)) },
        ].filter((g) => g.items.length > 0)
      : [
          { title: 'Pages', items: pages },
          { title: 'Components', items: ORDERED_COMPONENTS.slice(0, 8).map(blockItem) },
          { title: 'Documentation', items: docs.slice(0, 4) },
          { title: 'Actions', items: actions },
        ];

    const flat: PaletteItem[] = [];
    const indexedGroups = groups.map((g) => ({
      title: g.title,
      entries: g.items.map((item) => {
        const index = flat.length;
        flat.push(item);
        return { item, index };
      }),
    }));

    return { flat, groups: indexedGroups };
  }, [query, theme]);

  const items = groupedItems.flat;

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQuery('');
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (activeIndex >= items.length) setActiveIndex(0);
  }, [activeIndex, items.length]);

  useEffect(() => {
    if (!open) return;
    const activeEl = resultsRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open, query]);

  if (!open) return null;

  const execute = (item: PaletteItem | undefined) => {
    if (!item) return;
    if (item.kind === 'page') onNavigatePage(item.id);
    else if (item.kind === 'doc') onNavigateDoc(item.id);
    else if (item.kind === 'block') onJumpToBlock(item.id);
    else setTheme(theme === 'dark' ? 'light' : 'dark');
    onClose();
  };

  const iconFor = (item: PaletteItem) => {
    if (item.kind === 'page') {
      return item.id === 'home' ? <Home size={14} /> : <BookOpen size={14} />;
    }
    if (item.kind === 'doc') return <BookOpen size={14} />;
    if (item.kind === 'action') return theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />;
    return item.id === 'overview' ? <Boxes size={14} /> : <Layers size={14} />;
  };

  const activeOptionId = items[activeIndex] ? `cmd-opt-${activeIndex}` : undefined;

  return (
    <div className="site-cmd-backdrop" onClick={onClose}>
      <div
        className="site-cmd-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="site-cmd-input-bar">
          <Search size={15} className="site-cmd-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            className="site-cmd-input"
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-controls="site-cmd-results"
            aria-activedescendant={activeOptionId}
            aria-label="Search components and docs"
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(items[activeIndex]);
              }
            }}
            placeholder={`Search ${COMPONENT_COUNT} components, docs, aliases…`}
          />
          <button type="button" className="site-cmd-close" onClick={onClose} aria-label="Close search">
            <X size={14} />
          </button>
        </div>

        <div
          ref={resultsRef}
          id="site-cmd-results"
          className="site-cmd-results"
          role="listbox"
          aria-label="Search results"
        >
          {groupedItems.groups.map((group) => (
            <div key={group.title} className="site-cmd-group" role="group" aria-label={group.title}>
              <div className="site-cmd-group-heading" aria-hidden="true">
                {group.title}
              </div>
              {group.entries.map(({ item, index }) => {
                const active = index === activeIndex;
                return (
                  <button
                    key={`${item.kind}-${item.id}`}
                    id={`cmd-opt-${index}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={active}
                    className="site-cmd-row"
                    data-active={active ? 'true' : undefined}
                    onMouseMove={() => setActiveIndex(index)}
                    onClick={() => execute(item)}
                  >
                    <span className="site-cmd-row-left">
                      {iconFor(item)}
                      <span className="site-cmd-row-label">{item.label}</span>
                    </span>
                    <span className="site-cmd-row-right">
                      <span>{item.hint}</span>
                      {active && <CornerDownLeft size={12} aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}

          {items.length === 0 && (
            <div className="site-cmd-empty">
              No components or docs match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        <div className="site-cmd-foot">
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> Navigate
          </span>
          <span>
            <Kbd>↵</Kbd> Open · <Kbd>Esc</Kbd> Close
          </span>
        </div>
      </div>
    </div>
  );
}
