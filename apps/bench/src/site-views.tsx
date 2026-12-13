import { patternHref, patterns, searchPatterns } from './pattern-data.ts';
import { ChoiceGuide } from './choice-guide.tsx';
import { StylePreview } from './style-preview.tsx';
import { AnimatePresence } from 'motion/react';
import { Drawer } from './ui/panel.tsx';
import { INIT_COMMAND, PROJECT_CLI } from './ui/install-mode.ts';
import { NPM_PACKAGE, VUE_PACKAGE, VUE_INSTALL } from './example-source.ts';
import { AgentState } from './ui/agent-state.tsx';
import { usePageTitle } from './library.tsx';
import './library.css';
import type { Accent } from './palette.ts';
import { ACCENTS, accentStyles } from './palette.ts';
import { useMemo, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import {
  Button,
  CopySnippet,
  JuiceProvider,
  ScrubPanel,
  SegmentedControl,
  StateButton,
  Switch,
  TextField,
  ensureJuiceAgentBridge,
} from '@tokenroll/juice';
import { PanelLeft, ChevronDown, ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, Play, Search } from 'lucide-react';
import { COMPONENT_COUNT, VUE_COUNT, PILLAR_GROUPS, componentHref, matchesVueExample, searchComponents } from './component-meta.ts';

import { DOC_NAV_ITEMS, docHref, resolveDocSection, type DocGroup, type DocSectionId } from './guides.ts';

type PkgManager = 'pnpm' | 'npm' | 'yarn' | 'bun';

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
  'resolveJuiceSpring',
  'useJuiceMotion',
  'JuiceSwap',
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
  { key: 'w12', token: '--juice-w12', use: 'Pressed state' },
  { key: 'w20', token: '--juice-w20', use: 'Strong divider' },
  { key: 'faint', token: '--juice-faint', use: 'Placeholder text' },
  { key: 'mute', token: '--juice-mute', use: 'Secondary text' },
  { key: 'soft', token: '--juice-soft', use: 'Body text' },
  { key: 'ink', token: '--fill-on', use: 'Headings' },
] as const;

const SIGNAL_TOKENS = [
  { token: '--juice-signal', use: 'Checked switch, slider and primary accents' },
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
  accent,
  chooseAccent,
  onSelectDoc,
}: {
  activeDoc: DocSectionId;
  accent: Accent;
  chooseAccent: (id: Accent) => void;
  onSelectDoc: (doc: DocSectionId) => void;
}) {
  const [mobileNav, setMobileNav] = useState(false);
  const [pkgMgr, setPkgMgr] = useState<PkgManager>('pnpm');
  const [demoAnimate, setDemoAnimate] = useState(true);
  const [apiQuery, setApiQuery] = useState('');

  const groups: readonly DocGroup[] = ['Get Started', 'Guides', 'Reference'];
  const currentIdx = DOC_NAV_ITEMS.findIndex((item) => item.id === activeDoc);
  const prevDoc = currentIdx > 0 ? DOC_NAV_ITEMS[currentIdx - 1] : undefined;
  const nextDoc = currentIdx >= 0 && currentIdx < DOC_NAV_ITEMS.length - 1 ? DOC_NAV_ITEMS[currentIdx + 1] : undefined;

  const installPrefix = pkgMgr === 'npm' ? 'npm install' : `${pkgMgr} add`;

  const apiGroups = useMemo(() => {
    const q = apiQuery.trim();
    if (!q)
      return PILLAR_GROUPS.map((g) => ({ id: g.id, label: g.label, description: g.description, entries: g.entries }));
    const hits = new Set(searchComponents(q).map((e) => e.block.id));
    return PILLAR_GROUPS.map((g) => ({
      id: g.id,
      label: g.label,
      description: g.description,
      entries: g.entries.filter((e) => hits.has(e.block.id)),
    })).filter((g) => g.entries.length > 0);
  }, [apiQuery]);

  const patternMatches = searchPatterns(apiQuery);
  const runtimeMatches = useMemo(() => {
    const q = apiQuery.trim().toLowerCase();
    return q ? RUNTIME_EXPORTS.filter((name) => name.toLowerCase().includes(q)) : RUNTIME_EXPORTS;
  }, [apiQuery]);

  const runDocsBridgeAction = (id: string, action: string, payload?: unknown) => {
    ensureJuiceAgentBridge()?.act(id, action, payload);
  };

  const goDoc = (doc: DocSectionId) => (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setMobileNav(false);
    onSelectDoc(doc);
  };

  const menu = (
    <>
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
    </>
  );

  return (
    <div className="site-docs-shell">
      <div className="site-comp-mobile-bar">
        <button className="site-comp-mobile-trigger" aria-haspopup="dialog" aria-expanded={mobileNav} onClick={() => setMobileNav(true)}>
          <PanelLeft size={16} aria-hidden="true" />
          <span className="site-comp-mobile-trigger-label">{DOC_NAV_ITEMS[currentIdx]?.label}</span>
          <ChevronDown className="j-reveal-arrow" size={14} aria-hidden="true" />
        </button>
        <div className="site-comp-mobile-stepper">
          <button
            className="site-comp-mobile-step-btn"
            disabled={!prevDoc}
            aria-label="Previous guide"
            onClick={() => prevDoc && onSelectDoc(prevDoc.id)}
          >
            <ArrowLeft size={16} />
          </button>
          <button
            className="site-comp-mobile-step-btn"
            disabled={!nextDoc}
            aria-label="Next guide"
            onClick={() => nextDoc && onSelectDoc(nextDoc.id)}
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {mobileNav && (
          <Drawer heading="Docs" side="left" close={() => setMobileNav(false)}>
            <nav className="guide-menu" aria-label="Documentation navigation">
              {menu}
            </nav>
          </Drawer>
        )}
      </AnimatePresence>
      <div className="site-docs-layout">
        <aside className="site-docs-sidebar" aria-label="Documentation navigation">
          {menu}
        </aside>
        <article className="site-docs-article" key={activeDoc}>
          {activeDoc === 'introduction' && (
            <DocSection
              group="Get Started"
              title="Introduction"
              lead={
                <>
                  Explore {COMPONENT_COUNT} React examples, {VUE_COUNT} Vue 3 examples and {patterns.length} complete
                  workflows for websites, applications and AI assistants.
                </>
              }
            >
              <p className="site-doc-p">
                Start with <a href="#/docs/choosing-components">Choosing components</a> to find the right controls for a
                task. In the <a href="#/components/overview">catalog</a>, choose <strong>Try live</strong> to compare
                working controls. Open a title for its code or try a complete task in <a href="#/patterns/briefing">Patterns</a>.
              </p>
              <h2 className="site-doc-h2">What you get</h2>
              <ul className="site-doc-list">
                <li>
                  <strong>Real spring motion by default</strong> — no wrapper to add. Respects{' '}
                  <code>prefers-reduced-motion</code> and your own <code>MotionConfig</code>.
                </li>
                <li>
                  <strong>Accessible primitives</strong> — Button, TextField, Switch, Select, Dialog, Tabs, Menu and
                  more, with keyboard support and ARIA wiring done.
                </li>
                <li>
                  <strong>Ready-made blocks</strong> — AI agent surfaces, data views, and app patterns you can drop in
                  or copy and edit.
                </li>
                <li>
                  <strong>Styles on demand</strong> — import a component and your bundler includes its styles.
                  Tailwind v4 theme mapping and editable shadcn components are optional.
                </li>
              </ul>

              <h2 className="site-doc-h2">Try it</h2>
              <p className="site-doc-p">Try the transfer flow or drag a value to adjust it.</p>
              <div className="site-doc-demo-frame">
                <StateButton id="docs-intro-btn" title="Pay invoice #2041" recipient="billing@acme.dev" amount={640} />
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
              lead="Open the folder with your React 18/19 or Vue 3.4+ app’s package.json. Run this with Node.js 22 or later."
            >
              <CopySnippet label="Terminal" code={INIT_COMMAND} />
              <p className="site-doc-p">
                Juice detects your framework and package manager and installs the matching package. Your bundler
                includes styles and motion as you import components. No provider, plugin or entry file edits required.
              </p>
              <p className="site-doc-p">
                In a workspace, run the command inside the app or append <code>--cwd apps/web</code> with its path.
                If the app uses both frameworks, add <code>--framework react</code> or <code>--framework vue</code>.
                Add <code>--dry-run</code> to preview the changes.
              </p>

              <h2 className="site-doc-h2">Install manually</h2>
              <p className="site-doc-p">If you prefer to skip the CLI, choose the command for your framework.</p>
              <div className="site-doc-bar">
                <span className="site-doc-bar-label">Package manager</span>
                <SegmentedControl<PkgManager>
                  aria-label="Package manager"
                  options={[
                    { value: 'pnpm', label: 'pnpm' },
                    { value: 'npm', label: 'npm' },
                    { value: 'yarn', label: 'yarn' },
                    { value: 'bun', label: 'bun' },
                  ]}
                  value={pkgMgr}
                  onChange={setPkgMgr}
                />
              </div>
              <CopySnippet label="React" copyLabel="Copy React install command" code={`${installPrefix} ${NPM_PACKAGE}`} />
              <CopySnippet label="Vue" copyLabel="Copy Vue install command" code={`${installPrefix} ${VUE_PACKAGE}`} />
              <p className="site-doc-p">
                If pnpm holds a new release under your minimum release age policy, retry after the waiting period.
                To check your setup, run <code>{PROJECT_CLI} doctor</code>.
              </p>

              <h2 className="site-doc-h2">Try a component</h2>
              <p className="site-doc-p">
                In React, render this file in a Vite or Next.js app. Type a task name, toggle notifications and
                open the confirmation dialog. For Vue, try the <a href={docHref('vue-3')}>single-file example</a>
                {' '}or search for <code>Vue 3</code> to see native examples.
              </p>
              <CopySnippet label="app/juice-demo.tsx" code={QUICKSTART_TSX} />

              <h2 className="site-doc-h2">Optional styles and server rendering</h2>
              <p className="site-doc-p">
                For Tailwind v4 or shadcn theme colors, load <code>bridge.css</code> after Tailwind. This keeps
                component styles on demand. For Vue, use the same paths under <code>@tokenroll/juice-vue</code>.
              </p>
              <CopySnippet
                label="app/globals.css"
                code={`@import "tailwindcss";\n@import "@tokenroll/juice/bridge.css";`}
              />
              <p className="site-doc-p">
                If your bundler includes extra styles, import a component directly from a path like{' '}
                <code>@tokenroll/juice/components/button</code>. For manual control, <code>/unstyled</code> keeps
                class names and behavior and skips automatic CSS.
              </p>
              <p className="site-doc-p">
                The Node entry loads no CSS. If your server render uses that entry, include styles in the HTML
                through your app’s CSS pipeline. Load the full sheet once or pick the styles you need.
              </p>
              <CopySnippet
                label="Button example"
                code={`import { Button } from '@tokenroll/juice/unstyled';\nimport '@tokenroll/juice/styles/button.css';`}
              />

              <h2 className="site-doc-h2">Teach your coding agent</h2>
              <p className="site-doc-p">
                Add <code>--agent</code> to <code>init</code> to create a project <code>AGENTS.md</code> only if
                it’s missing. For reusable guidance in Codex or Claude Code, install the Juice skill.
              </p>
              <CopySnippet label="Terminal" code="npx skills add TokenRollAI/juice" />
            </DocSection>
          )}

          {activeDoc === 'cli-registry' && (
            <DocSection
              group="Get Started"
              title="shadcn & CLI"
              lead="Check an existing app, find a working example or copy editable React files into your project."
            >
              <h2 className="site-doc-h2">Check and upgrade a package</h2>
              <p className="site-doc-p">
                Run <code>info</code> in your app to identify its framework, bundler and installed version.
                Run <code>doctor</code> to check compatibility and see fixes. Both checks are read-only.
              </p>
              <CopySnippet
                label="Terminal"
                code={`${PROJECT_CLI} info --json\n${PROJECT_CLI} doctor --json`}
              />
              <p className="site-doc-p">
                <code>init</code> preserves existing installations. Preview an upgrade to the running CLI version,
                then remove <code>--dry-run</code> to apply it. This updates the selected package and leaves copied
                source files alone.
              </p>
              <CopySnippet label="Terminal" code={`${PROJECT_CLI} upgrade --dry-run`} />

              <h2 className="site-doc-h2">shadcn registry</h2>
              <p className="site-doc-p">
                In a Tailwind v4 React app, add the Juice namespace to your existing <code>components.json</code>.
                Registry components load their own local CSS.
              </p>
              <CopySnippet
                label="components.json"
                code={`{\n  "registries": {\n    "@juice": "https://juice.tokenroll.ai/r/{name}.json"\n  }\n}`}
              />
              <p className="site-doc-p">Then install the components you need.</p>
              <CopySnippet
                label="Terminal"
                code="npx shadcn@latest add @juice/button @juice/text-field @juice/switch @juice/dialog @juice/tool-approval-gate"
              />
              <p className="site-doc-p">
                Import from the generated <code>components/juice/</code> directory reported by shadcn. Your existing{' '}
                <code>components/ui/button.tsx</code> stays in place. You can also use the full URL directly.
              </p>
              <CopySnippet label="Terminal" code="npx shadcn@latest add https://juice.tokenroll.ai/r/button.json" />

              <h2 className="site-doc-h2">Find an example</h2>
              <p className="site-doc-p">
                Search by task or component name. The optional <code>--framework vue</code> filter limits results
                to native Vue examples. Use the returned ID with <code>show</code> for the matching <code>code</code>{' '}
                and <code>install</code>. Omit the filter for all available variants.
              </p>
              <CopySnippet
                label="Terminal"
                code={`${PROJECT_CLI} find "form validation" --framework vue --json
${PROJECT_CLI} show settings --framework vue --json`}
              />
              <h2 className="site-doc-h2">Copy React source</h2>
              <p className="site-doc-p">
                Run <code>add</code> to copy editable files. Then install the listed dependencies, including{' '}
                <code>motion@14</code>. Import the generated <code>juice.css</code> once. The CLI examples on this
                site include that import and use <code>components/juice</code> relative to the project root.
              </p>
              <CopySnippet
                label="Terminal"
                code={`npx @tokenroll/juice list
npx @tokenroll/juice add settings --dir components/juice`}
              />
              <p className="site-doc-p">
                <code>init --source</code> and <code>init --dir</code> copy the shared React files. For package
                installation in a workspace, use <code>init --cwd</code> with the path to your app.
              </p>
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
                  <p>Every primitive and block. Start here for automatic styles and motion.</p>
                </div>
                <div className="site-subpath-card">
                  <code>@tokenroll/juice/primitives</code>
                  <p>
                    Building blocks only: <code>Button</code>, <code>TextField</code>, <code>Dialog</code>,{' '}
                    <code>Select</code>, <code>Tooltip</code>, hooks.
                  </p>
                </div>
                <div className="site-subpath-card">
                  <code>@tokenroll/juice/blocks</code>
                  <p>Composed, ready-made components such as ToolApprovalGate and DataGrid.</p>
                </div>
                <div className="site-subpath-card">
                  <code>@tokenroll/juice/patterns</code>
                  <p>Reading, data, feedback, notifications, wheel inputs and agent workflows.</p>
                </div>
                <div className="site-subpath-card">
                  <code>@tokenroll/juice/core</code>
                  <p>State, gestures, focus and the agent bridge shared by React and Vue.</p>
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
              <p className="site-doc-p">
                If your bundler keeps extra CSS from the root, import directly from{' '}
                <code>@tokenroll/juice/components/button</code> for <code>Button</code> or{' '}
                <code>@tokenroll/juice-vue/components/button</code> for <code>JButton</code>. These entries include
                the button styles in browser builds.
              </p>
            </DocSection>
          )}

          {activeDoc === 'choosing-components' && (
            <DocSection
              group="Guides"
              title="Choosing components"
              lead="Choose the task first. Then decide what people need to see, which action they can take and how they can recover."
            >
              <ChoiceGuide />
            </DocSection>
          )}

          {activeDoc === 'provider-optional' && (
            <DocSection
              group="Guides"
              title="Motion & Provider"
              lead={
                <>
                  Juice includes motion for the components that use it.{' '}
                  <code>&lt;JuiceProvider&gt;</code> is only for scoping theme, surface, or turning motion off.
                </>
              }
            >
              <h2 className="site-doc-h2">What decides whether things animate</h2>
              <ol className="site-doc-list">
                <li>
                  <code>&lt;JuiceProvider animate=&#123;false&#125;&gt;</code> anywhere above a component freezes it
                  (useful for screenshots and visual tests).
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
                  <Switch checked={demoAnimate} onChange={setDemoAnimate} label="Spring motion" />
                </div>
                <JuiceProvider animate={demoAnimate}>
                  <StateButton id="docs-provider-btn" amount={320} />
                </JuiceProvider>
              </div>

              <h2 className="site-doc-h2">Changing labels</h2>
              <p className="site-doc-p">
                Keep your button in place and animate just its contents. <code>JuiceSwap</code> only exposes the new
                label to screen readers and skips its transition when motion is disabled.
              </p>
              <CopySnippet
                label="SaveStatus.tsx"
                code={`import { JuiceSwap } from '@tokenroll/juice/motion';

export function SaveStatus({ saved }: { saved: boolean }) {
  return <span role="status">
    <JuiceSwap state={String(saved)}>{saved ? 'Saved' : 'Save'}</JuiceSwap>
  </span>;
}`}
              />
              <h2 className="site-doc-h2">Tune a spring</h2>
              <p className="site-doc-p">
                Try a preset in the <a href="#/">playground</a>, then copy the example to use the same speed. Use Bounce
                for free movement. Switches and segmented controls adapt damping to stay inside their tracks.
              </p>
              <CopySnippet
                label="spring.ts"
                code={`import { resolveJuiceSpring } from '@tokenroll/juice';

const bounce = resolveJuiceSpring('bouncy');
const track = resolveJuiceSpring(bounce, { speed: 1.2, bounded: true });`}
              />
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
              lead="Weight tells you what matters. Orange shows where to act. Try the same task at three sizes without losing your place."
            >
              <StylePreview />
              <p className="site-doc-p">
                Load Inter and JetBrains Mono once, or keep the system fallback. The Vue package includes the same
                optional <code>fonts.css</code> entry. Text falls back to local fonts for scripts such as Chinese.
              </p>
              <CopySnippet
                label="main.tsx"
                code={`import '@tokenroll/juice/fonts.css';`}
              />
              <h2 className="site-doc-h2">Accent</h2>
              <div className="site-accent-picker">
                <SegmentedControl
                  role="group"
                  value={accent}
                  onChange={chooseAccent}
                  aria-label="Accent"
                  options={ACCENTS.map((item) => ({
                    value: item.id,
                    label: item.label,
                    icon: <span className="site-accent-dot" style={{ backgroundColor: item.light }} />,
                  }))}
                />
                <Switch aria-label="Accent preview" defaultChecked />
              </div>
              <div className="site-token-table" role="table" aria-label="Accent tokens">
                {SIGNAL_TOKENS.map((t) => (
                  <div key={t.token} className="site-token-row" role="row">
                    <span className="site-token-swatch" style={{ background: `var(${t.token})` }} aria-hidden="true" />
                    <code role="cell">{t.token}</code>
                    <span role="cell">{t.use}</span>
                  </div>
                ))}
              </div>
              <CopySnippet label="app/globals.css" code={accentStyles(accent)} />

              <h2 className="site-doc-h2">Surface ramp</h2>
              <p className="site-doc-p">
                Wells, tracks, dividers and secondary text are mixed from <code>--fill-on</code> (ink) and{' '}
                <code>--fill-slab</code> (card). Override those two and the whole ramp recalculates — in light, dark and
                solid cards.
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

              <h2 className="site-doc-h2">Scrolling</h2>
              <p className="site-doc-p">
                Tab into the type samples, then use the arrow keys or Page Down. The{' '}
                <a href="#/components/scroll-area-kit">scroll area</a> keeps native scrollbars for touch and forced colors.
              </p>

              <h2 className="site-doc-h2">Nested corners</h2>
              <p className="site-doc-p">
                Subtract the gap from the outer radius. A <code>20px</code> card with <code>6px</code> padding takes{' '}
                <code>14px</code> rows. Compact controls use <code>10px</code> corners.
              </p>
            </DocSection>
          )}

          {activeDoc === 'agent-bridge-joplo' && (
            <DocSection
              group="Guides"
              title="Agent Bridge"
              lead={
                <>
                  Interactive blocks register their state and actions on <code>window.__juiceAgent</code>, so end-to-end
                  tests and coding agents can drive the UI without brittle selectors.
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
                <AgentState id="docs-bridge-scrub" />
              </div>
              <h2 className="site-doc-h2">Inspect available actions</h2>
              <p className="site-doc-p">
                Use a unique ID for each instance. Subscribe to read the state after an update commits. Unsubscribe when
                you close the inspector.
              </p>
              <CopySnippet
                label="Browser console"
                code={`const agent = window.__juiceAgent;
const id = "docs-bridge-scrub";
agent.actions(id);
const stop = agent.subscribe(id, () => console.log(agent.snapshot()[id]));
agent.act(id, "setTension", 72);
// Later, call stop() to unsubscribe.`}
              />

              <h2 className="site-doc-h2">Verify the result</h2>
              <p className="site-doc-p">
                An accepted action may still be saving. Use <code>run</code> to compare the committed state with the
                fields in <code>matches</code>. Try this on a fresh <a href="#/patterns/settings">settings preview</a>.
              </p>
              <CopySnippet
                label="Browser console"
                code={`const patterns = await fetch('/patterns.json').then(r => r.json())
const { id, actions } = patterns.find(p => p.id === 'settings').preview
for (const step of actions) {
  const result = await window.__juiceAgent.run(id, step)
  if (result !== 'verified') {
    console.warn(step.label, result)
    break
  }
}`}
              />
              <p className="site-doc-p">
                If the result is <code>timeout</code>, read the latest state before retrying. An abort ends the wait. It
                does not roll back an operation. Use <code>subscribe</code> for live updates. Keep snapshots small and
                omit passwords, access codes and private drafts.
              </p>
              <p className="site-doc-p">
                The bridge is available to scripts on the page. Check permissions on your server. ToolApprovalGate
                exposes progress by default. Enable <code>allowAgentDecision</code> only in a local simulation.
              </p>
              <p className="site-doc-p">
                Give your coding assistant <a href="/llms.txt">llms.txt</a> for setup and motion guidance. Use{' '}
                <a href="/components.json">components.json</a> and <a href="/patterns.json">patterns.json</a> for
                runnable examples, imports and actions.
              </p>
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
                  <code>@tokenroll/juice-vue</code> includes styles, motion and the agent bridge for Vue 3.4+.
                  Your app only needs Vue and the Vue package.
                </>
              }
            >
              <p className="site-doc-p">
                Try the native <a href="#/components/duration-picker?framework=vue">Vue duration picker</a> or the{' '}
                <a href="#/patterns/briefing?framework=vue">weekly briefing</a>, then copy the single-file component.
                The index includes <code>vueUrl</code>, <code>vueComponents</code> and the full <code>vue</code> source
                when a Vue example is available.
              </p>
              <p className="site-doc-p">
                Follow the <a href={docHref('installation')}>installation guide</a> or install manually below.
                This example uses the optional <code>JProvider</code> to select a dark theme. Some catalog
                examples include a small CSS file for the demo layout. Keep it when copying the full example.
              </p>
              <CopySnippet label="Terminal" code={VUE_INSTALL} />
              <CopySnippet
                label="App.vue"
                code={`<script setup lang="ts">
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
                  Juice components are silent by default. If you used UI sound before, it now lives in its own entry
                  point: <code>@tokenroll/juice/sound</code>.
                </>
              }
            >
              <div className="site-doc-callout">
                <strong>Coming from an older bookmark?</strong> The Sound Studio page has been retired. Everything it
                offered is available from the import below.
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
                  Imports of <code>playJuiceSound</code> from <code>@tokenroll/juice</code>, <code>/primitives</code> or{' '}
                  <code>/core</code> still work but are deprecated — switch them to <code>/sound</code>.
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
              lead={`${COMPONENT_COUNT} examples and ${patterns.length} patterns grouped by task. Each links to its live page with code and install options.`}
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
                {patternMatches.length > 0 && (
                  <section className="site-api-layer-box">
                    <div className="site-api-layer-head">
                      <h2 className="site-api-layer-title">Patterns</h2>
                    </div>
                    <div className="site-api-block-grid">
                      {patternMatches.map((item) => (
                        <a key={item.id} href={patternHref(item, apiQuery)} className="site-api-block-btn">
                          <div className="site-api-block-text">
                            <div className="site-api-block-name">{item.title}</div>
                            <div className="site-api-block-desc">{item.components.join(' · ')}</div>
                          </div>
                          <ArrowUpRight size={13} className="site-api-block-arrow" />
                        </a>
                      ))}
                    </div>
                  </section>
                )}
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
                          href={componentHref(entry, apiQuery)}
                          className="site-api-block-btn"
                        >
                          <div className="site-api-block-text">
                            <div className="site-api-block-name">{entry.title}</div>
                            <div className="site-api-block-desc">
                              {matchesVueExample(entry, apiQuery)
                                ? entry.vuePrimitives?.join(' · ')
                                : (entry.primitives.length ? entry.primitives : [entry.block.source.symbol]).join(' · ')}
                            </div>
                          </div>
                          <ArrowUpRight size={13} className="site-api-block-arrow" />
                        </a>
                      ))}
                    </div>
                  </section>
                ))}

                {apiGroups.length === 0 && runtimeMatches.length === 0 && !patternMatches.length && (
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
    </div>
  );
}

export default function DocsRoute({
  path,
  accent,
  chooseAccent,
}: {
  path: string;
  accent: Accent;
  chooseAccent: (accent: Accent) => void;
}) {
  const [section, id] = path.split(/[/?]/);
  const guide = resolveDocSection(section === 'sounds' ? 'sound-migration' : id);
  const title = DOC_NAV_ITEMS.find((d) => d.id === guide)!.label;
  usePageTitle(docHref(guide), title);
  return (
    <DocsPage
      activeDoc={guide}
      onSelectDoc={(id) => {
        location.hash = docHref(id);
      }}
      accent={accent}
      chooseAccent={chooseAccent}
    />
  );
}
