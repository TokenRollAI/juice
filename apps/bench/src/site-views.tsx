import { patternHref, patterns, searchPatterns } from './pattern-data.ts';
import { ChoiceGuide } from './choice-guide.tsx';
import { ElementsPreview } from './elements-preview.tsx';
import type { SamplerProps } from './playground/instrument.tsx';
import { VisualLanguage } from './visual-language.tsx';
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
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import {
  Badge,
  Breadcrumbs,
  Button,
  Callout,
  CopySnippet,
  EmptyState,
  IconButton,
  JuiceProvider,
  Link,
  ScrubPanel,
  Spinner,
  SegmentedControl,
  StateButton,
  type ActionButtonStage,
  Switch,
  TextField,
  ensureJuiceAgentBridge,
} from '@tokenroll/juice';
import { PanelLeft, ChevronDown, ArrowLeft, ArrowRight, ArrowUpRight, Play, Search } from 'lucide-react';
import { COMPONENT_COUNT, VUE_COUNT, PILLAR_GROUPS, componentHref, matchesVueExample, searchComponents } from './component-meta.ts';

import { DOC_NAV_ITEMS, docHref, resolveDocSection, type DocGroup, type DocSectionId } from './guides.ts';

const MotionLab = lazy(() => import('./playground/motion-lab.tsx'));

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
  'Link',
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
  { token: '--juice-signal', use: 'Brand surface and feature card' },
  { token: '--juice-on-signal', use: 'Text on a brand surface' },
  { token: '--juice-signal-ink', use: 'Accent-colored text and icons' },
  { token: '--juice-signal-tint', use: 'Badges and highlighted rows' },
  { token: '--juice-control-active', use: 'Checked controls and signal buttons' },
  { token: '--juice-on-control-active', use: 'Labels and marks on active controls' },
  { token: '--juice-measure', use: 'Slider and progress fill, defaults to the active control' },
] as const;

function DocCrumb({ group }: { group: DocGroup }) {
  return (
    <Breadcrumbs
      className="site-comp-breadcrumb"
      ariaLabel="Breadcrumb"
      items={[{ label: 'Docs', href: docHref('introduction') }, { label: group, current: false }]}
    />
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

const responses = [
  { value: 'success', label: 'Success' },
  { value: 'error', label: 'Failure' },
  { value: 'wait', label: 'Wait' },
] as const;

function FeedbackExample() {
  const [animate, setAnimate] = useState(true);
  const [response, setResponse] = useState<(typeof responses)[number]['value']>('success');
  const [stage, setStage] = useState<ActionButtonStage>('idle');
  useEffect(() => {
    if (stage !== 'pending' || response === 'wait') return;
    const timer = window.setTimeout(() => setStage(response), 1200);
    return () => window.clearTimeout(timer);
  }, [stage, response]);

  return (
    <div className="site-doc-demo-frame site-doc-demo-column site-feedback-example">
      <div className="site-doc-bar">
        <SegmentedControl role="group" aria-label="Simulated response" options={responses}
          value={response} onChange={setResponse} />
        <Switch checked={animate} onChange={setAnimate} label="Spring motion" />
      </div>
      <JuiceProvider animate={animate}>
        <StateButton id="docs-provider-btn" amount={320} stage={stage} onStageChange={setStage} />
      </JuiceProvider>
      <p className="site-feedback-hint">
        {stage === 'pending' && response === 'wait' ? 'Choose Success or Failure to finish the simulation.'
          : stage === 'error' ? 'Nothing was sent. Choose Success, then review and confirm again.'
          : stage === 'confirming' ? 'Check the amount and recipient. Press Escape or Cancel to go back.'
          : stage === 'pending' ? 'Waiting for a response. A second press has no effect.'
          : stage === 'success' ? 'Reset to try a different response with the same details.'
          : 'Choose a response, then try the transfer. No money moves.'}
      </p>
    </div>
  );
}

export function DocsPage({
  activeDoc,
  tuning,
  setTuning,
  accent,
  chooseAccent,
  onSelectDoc,
}: SamplerProps & {
  activeDoc: DocSectionId;
  chooseAccent: (id: Accent) => void;
  onSelectDoc: (doc: DocSectionId) => void;
}) {
  const [mobileNav, setMobileNav] = useState(false);
  const [pkgMgr, setPkgMgr] = useState<PkgManager>('pnpm');
  const [apiQuery, setApiQuery] = useState('');
  const apiFilter = useRef<HTMLInputElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = sidebar.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    const top = active.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    if (top < 0 || top + active.offsetHeight > nav.clientHeight) nav.scrollTop += top - 32;
  }, [activeDoc]);

  useEffect(() => {
    if (!mobileNav) return;
    const desktop = matchMedia('(min-width: 961px)');
    const close = () => setMobileNav(false);
    desktop.addEventListener('change', close);
    window.addEventListener('hashchange', close);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('hashchange', close);
    };
  }, [mobileNav]);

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
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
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
                  <Link
                    variant="quiet"
                    href={docHref(item.id)}
                    className="site-docs-nav-link"
                    data-active={active ? 'true' : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={goDoc(item.id)}
                  >
                    {item.label}
                  </Link>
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
        <Button
          className="site-comp-mobile-trigger"
          variant="secondary"
          size="sm"
          aria-haspopup="dialog"
          aria-expanded={mobileNav}
          aria-label={DOC_NAV_ITEMS[currentIdx]?.label + ', open documentation list'}
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            setMobileNav(true);
          }}
        >
          <PanelLeft size={16} aria-hidden="true" />
          <span className="site-comp-mobile-trigger-label">{DOC_NAV_ITEMS[currentIdx]?.label}</span>
          <ChevronDown className="j-reveal-arrow" size={14} aria-hidden="true" />
        </Button>
        <div className="site-comp-mobile-stepper">
          <IconButton
            size="md"
            disabled={!prevDoc}
            label="Previous guide"
            title={prevDoc?.label}
            onClick={() => prevDoc && onSelectDoc(prevDoc.id)}
          >
            <ArrowLeft size={16} />
          </IconButton>
          <IconButton
            size="md"
            disabled={!nextDoc}
            label="Next guide"
            title={nextDoc?.label}
            onClick={() => nextDoc && onSelectDoc(nextDoc.id)}
          >
            <ArrowRight size={16} />
          </IconButton>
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
        <aside ref={sidebar} className="site-docs-sidebar" aria-label="Documentation navigation">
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
                Explore the <Link href="#/docs/visual-language">visual language</Link> or
                {' '}<Link href="#/docs/choosing-components">choose controls by task</Link>.
                In the <Link href="#/components/overview">catalog</Link>, choose <strong>Try live</strong> to compare
                working controls. Open a title for its code or try a complete task in <Link href="#/patterns/briefing">Patterns</Link>.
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
                <Link href={docHref('installation')} onClick={goDoc('installation')}>
                  Installation
                </Link>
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
                open the confirmation dialog. For Vue, try the <Link href={docHref('vue-3')}>single-file example</Link>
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
              <h2 className="site-doc-h2">Upgrade copied files</h2>
              <p className="site-doc-p">
                If the CLI reports <code>source-conflict</code>, it has left your files untouched.
                Copy all the components you use into a fresh folder. Compare versions and bring your changes
                across before switching the imports and <code>juice.css</code> together.
              </p>
              <CopySnippet label="Terminal" code={`${PROJECT_CLI} add StateButton Slider --dir ./juice-next`} />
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
                    <Link href={docHref('sound-migration')} onClick={goDoc('sound-migration')}>
                      Sound
                    </Link>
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

          {activeDoc === 'visual-language' && (
            <DocSection group="Guides" wide title="Visual language"
              lead="Try a transfer, drag the memory limit and change the reading period. Open Customize to see the same choices in your own colors. All examples run locally.">
              <VisualLanguage inherited={accent} />
              <h2 className="site-doc-h2">Choose what deserves color</h2>
              <p className="site-doc-p">
                A transfer gets a full field of color so you can review the amount and recipient together.
                For a quieter layout, turn on <strong>Neutral card</strong>. Color moves to the action,
                and the amount, current step and button stay in place. The chart uses a contrasting surface
                to keep the trend separate from the editing tasks.
              </p>
              <h2 className="site-doc-h2">Keep a second cue</h2>
              <ul className="site-doc-list">
                <li>Try Grayscale with Motion off. The switch keeps its position and mark. The active period keeps its own surface.</li>
                <li>Drag Memory and press Esc to return to the starting tick. The grip and scale show where the value will land.</li>
                <li>Expand the archive. Each notification has one opaque face. The two shorter layers tell you there is more to open.</li>
                <li>Watch a changing value. The unit holds its place while the digits roll. Rapid readings move in one short step.</li>
              </ul>
              <h2 className="site-doc-h2">Use your own brand</h2>
              <p className="site-doc-p">
                Pick a swatch or enter a hex color. Set the radius and angle independently.
                Grip marks, progress blocks and trend bars start upright. The angle leaves text and hit areas alone.
                Choose <strong>Copy CSS</strong> and apply the rule to a wrapper inside your theme provider.
              </p>
              <CopySnippet label="React" code={`import { StateButton, createJuiceAccent } from '@tokenroll/juice';

export function Transfer({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <section data-juice-scope="" style={createJuiceAccent('#1857c2', mode)}>
      <StateButton amount={1280} recipient="studio@kestrel.app" />
    </section>
  );
}`} />
              <p className="site-doc-p">
                Vue exports the same helper from <code>@tokenroll/juice-vue</code>. Bind its result with <code>:style</code>.
                The main surface keeps the color you chose. Smaller controls, text and the measured fill get
                shades for the current theme. If you change the background, check the contrast on your own surfaces.
              </p>
              <h2 className="site-doc-h2">Draw a custom response</h2>
              <p className="site-doc-p">
                Style a named part such as <code>[data-part="thumb"]</code> within the component.
                A slider or measured progress track exposes <code>--juice-position</code> for a custom fill.
                To draw on a button, subscribe to its accepted presses with <code>observeJuiceContact</code>.
                A release can be canceled. Keep the task itself in the action handler.
              </p>
              <p className="site-doc-p">
                Try the <Link href={docHref('elements')}>basic elements</Link> individually or explore
                the <Link href={docHref('theming-tokens')}>tokens for each content role</Link>.
              </p>
            </DocSection>
          )}

          {activeDoc === 'elements' && (
            <DocSection group="Guides" title="Basic elements"
              lead="Try a photo export, then inspect each control. Pause halfway, interrupt the transfer or watch verification continue after the bar fills.">
              <ElementsPreview />
              <h2 className="site-doc-h2">What to try</h2>
              <ul className="site-doc-list">
                <li><strong>Button.</strong> Add an article twice quickly. The first press starts the save. The bookmark toggles independently.</li>
                <li><strong>Progress.</strong> Switch to Unknown. The estimate disappears until a measurement arrives. A failure keeps the last count available for retry.</li>
                <li><strong>Number.</strong> Cross 1,000 in both directions. Roll for a count you want to notice, or step for a value you need to read immediately.</li>
                <li><strong>Slider.</strong> Drag <Link href="#/components/range-number-kit">Memory</Link> and press Escape. Save a changed value on release with <code>onValueCommit</code> or <code>@commit</code> in Vue.</li>
                <li><strong>Form.</strong> Clear the name and apply. Correct the error, include edited copies and check the new total. A switch takes effect immediately. A checkbox here records a choice for submission.</li>
              </ul>
              <CopySnippet label="Progress.tsx" code={`import { Progress } from '@tokenroll/juice';

export function ExportStates() {
  return (
    <>
      <Progress label="Preparing" value={null} />
      <Progress label="Exporting" value={42} />
      <Progress label="Verifying" value={100} status="active" />
      <Progress label="Exported" value={100} />
    </>
  );
}`} />
              <p className="site-doc-p">
                In Vue, use <code>JButton</code>, <code>JProgress</code>, <code>JRollingNumber</code>,
                {' '}<Link href="#/components/range-number-kit?framework=vue"><code>JSlider</code> and <code>JNumberField</code></Link>,
                {' '}<code>JSwitch</code>, <code>JCheckbox</code> and <code>JTextField</code>.
                The example runs locally and writes no files.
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
              lead="A press tells you the button heard you. The next label tells you what will happen. Only a reply can tell you how it ended."
            >
              <FeedbackExample />
              <h2 className="site-doc-h2">What should move?</h2>
              <ul className="site-doc-list">
                <li>
                  <strong>Contact.</strong> Press and hold. The label compresses to 96.5% in 64ms.
                  The hit area and focus ring stay still. Release outside to leave the action untouched.
                </li>
                <li>
                  <strong>Choice.</strong> Switch between responses. One indicator follows the selection,
                  even when you reverse direction. A <Link href="#/components/reaction-button">reaction</Link> can
                  bounce freely. A switch thumb stays inside its track.
                </li>
                <li>
                  <strong>Result.</strong> Confirm the amount. The label changes in place and the control keeps focus.
                  A <Link href="#/components/progress-button">progress bar</Link> follows measured work. Wait for the
                  task to report success before showing a check.
                </li>
                <li>
                  <strong>Recovery.</strong> Try Failure. Keep the details visible and offer a review.
                  Try Wait for an unknown outcome. Check the original request before allowing another attempt.
                </li>
              </ul>
              <h2 className="site-doc-h2">Who decides the outcome?</h2>
              <p className="site-doc-p">
                The standalone <Link href="#/components/state-button">State Button</Link> simulates success.
                Pass <code>stage</code> and handle <code>onStageChange</code> in React or <code>update:stage</code> in Vue
                to take control. When the user requests <code>pending</code>, the application owns the
                response. Keep authorization and duplicate protection on the server.
              </p>
              <h2 className="site-doc-h2">Turning motion off</h2>
              <p className="site-doc-p">
                Turn off Spring motion during a transfer. The wait, focus and outcome stay the same.
                Use <code>&lt;JuiceProvider animate=&#123;false&#125;&gt;</code> for a subtree.
                Juice also respects <code>prefers-reduced-motion</code> and React’s{' '}
                <code>&lt;MotionConfig reducedMotion="always"&gt;</code>.
              </p>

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
                Pick a spring and change its speed. The wave shows how far it travels before it settles.
                Switches and segmented controls add damping to stay inside their tracks.
                The <Link href="#/">homepage</Link> and its AI prompt use your selection.
              </p>
              <Suspense fallback={<div className="site-loading"><Spinner label="Loading preview…" /></div>}>
                <MotionLab tuning={tuning} setTuning={setTuning} accent={accent} />
              </Suspense>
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
              lead="Choose a token by what the information tells you. On a slider, the current value, the step size and the limits are all numbers. Only one needs to lead."
            >
              <StylePreview />
              <p className="site-doc-p">
                <Link href="/tokens.json" download>Download the design tokens</Link> for light and dark themes,
                device sizes and motion preferences.
              </p>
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
                    <span className="site-token-swatch" style={{ background: `var(${t.token}, var(--juice-control-active))` }} aria-hidden="true" />
                    <code role="cell">{t.token}</code>
                    <span role="cell">{t.use}</span>
                  </div>
                ))}
              </div>
              <CopySnippet label="app/globals.css" code={accentStyles(accent)} />

              <h2 className="site-doc-h2">Surface ramp</h2>
              <p className="site-doc-p">
                Secondary text and subtle fills mix <code>--fill-on</code> with <code>--fill-slab</code>.
                Use <code>--juice-well</code> for a field and <code>--juice-channel</code> for an empty progress track.
                A solid card keeps its darker shades within the card.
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
                <Link href="#/components/scroll-area-kit">scroll area</Link> keeps native scrollbars for touch and forced colors.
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
                fields in <code>matches</code>. Try this on a fresh <Link href="#/patterns/settings">settings preview</Link>.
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
                Give your coding assistant <Link href="/llms.txt">llms.txt</Link> for setup and motion guidance. Use{' '}
                <Link href="/components.json">components.json</Link> and <Link href="/patterns.json">patterns.json</Link> for
                runnable examples, imports and actions.
              </p>
              <CopySnippet
                label="components/deploy-toggle.tsx"
                code={`'use client';

import { useState } from 'react';
import { Button, useJuiceAgentNode } from '@tokenroll/juice';

export function DeployToggle({ id = 'deploy-toggle' }: { id?: string }) {
  const [armed, setArmed] = useState(false);

  useJuiceAgentNode(id, 'DeployToggle', { armed }, {
    arm: () => setArmed(true),
    reset: () => setArmed(false),
  });

  return (
    <Button variant="secondary" pressed={armed} onClick={() => setArmed(!armed)}>
      {armed ? 'Armed' : 'Idle'}
    </Button>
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
                Try the native <Link href="#/components/duration-picker?framework=vue">Vue duration picker</Link> or the{' '}
                <Link href="#/patterns/briefing?framework=vue">weekly briefing</Link>, then copy the single-file component.
                The index includes <code>vueUrl</code>, <code>vueComponents</code> and the full <code>vue</code> source
                when a Vue example is available.
              </p>
              <p className="site-doc-p">
                Follow the <Link href={docHref('installation')}>installation guide</Link> or install manually below.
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
              <Callout>
                <strong>Coming from an older bookmark?</strong> The Sound Studio page has been retired. Everything it
                offered is available from the import below.
              </Callout>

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
                    ref={apiFilter}
                    aria-label="Filter components and exports"
                    value={apiQuery}
                    onChange={setApiQuery}
                    placeholder="Filter by name, alias or primitive…"
                    prefix={<Search size={14} aria-hidden="true" />}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape' && apiQuery && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        setApiQuery('');
                      }
                    }}
                    clearable
                    clearLabel="Clear filter"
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
                        <Link variant="quiet" key={item.id} href={patternHref(item, apiQuery)} className="site-api-block-btn">
                          <div className="site-api-block-text">
                            <div className="site-api-block-name">{item.title}</div>
                            <div className="site-api-block-desc">{item.components.join(' · ')}</div>
                          </div>
                          <ArrowUpRight size={13} className="site-api-block-arrow" />
                        </Link>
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
                        <h2 className="site-api-layer-title">
                          {group.label}
                          <Badge className="site-count-pill">{group.entries.length}</Badge>
                        </h2>
                        <p className="site-api-layer-sub">{group.description}</p>
                      </div>
                    </div>
                    <div className="site-api-block-grid">
                      {group.entries.map((entry) => (
                        <Link
                          variant="quiet"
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
                        </Link>
                      ))}
                    </div>
                  </section>
                ))}

                {apiGroups.length === 0 && runtimeMatches.length === 0 && !patternMatches.length && (
                  <EmptyState
                    role="status"
                    title={<>Nothing matches &ldquo;{apiQuery}&rdquo;</>}
                    actions={
                      <Button onClick={() => {
                        setApiQuery('');
                        apiFilter.current?.focus();
                      }}>
                        Clear filter
                      </Button>
                    }
                  />
                )}
              </div>
            </DocSection>
          )}

          <nav className="site-doc-pager" aria-label="Documentation pagination">
            {prevDoc ? (
              <Link variant="quiet" href={docHref(prevDoc.id)} className="site-doc-pager-btn" onClick={goDoc(prevDoc.id)}>
                <ArrowLeft size={14} aria-hidden="true" />
                <div>
                  <span className="site-doc-pager-dir">Previous</span>
                  <span className="site-doc-pager-label">{prevDoc.label}</span>
                </div>
              </Link>
            ) : (
              <span />
            )}

            {nextDoc ? (
              <Link
                variant="quiet"
                href={docHref(nextDoc.id)}
                className="site-doc-pager-btn site-doc-pager-next"
                onClick={goDoc(nextDoc.id)}
              >
                <div>
                  <span className="site-doc-pager-dir">Next</span>
                  <span className="site-doc-pager-label">{nextDoc.label}</span>
                </div>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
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
  tuning,
  setTuning,
  chooseAccent,
}: SamplerProps & {
  path: string;
  chooseAccent: (accent: Accent) => void;
}) {
  const [section, id] = path.split(/[/?]/);
  const guide = resolveDocSection(section === 'sounds' ? 'sound-migration' : id);
  const title = DOC_NAV_ITEMS.find((d) => d.id === guide)!.label;
  usePageTitle(docHref(guide), title);
  return (
    <DocsPage
      activeDoc={guide}
      tuning={tuning}
      setTuning={setTuning}
      onSelectDoc={(id) => {
        location.hash = docHref(id);
      }}
      accent={accent}
      chooseAccent={chooseAccent}
    />
  );
}
