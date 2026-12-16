import { usePreviewHeight } from './ui/preview-height.ts';
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  FileDiff,
  FolderOpen,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RotateCcw,
  Settings2,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { Button, CopySnippet, DropdownMenu, IconButton, Link, SegmentedControl, Spinner } from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { usePageTitle } from './library.tsx';
import { useInstallMode, modes, hints, exampleSetup } from './ui/install-mode.ts';
import { patternCode, inlinePatternModel, VUE_INSTALL } from './example-source.ts';
import { usePatternSessions, type PatternSession } from './pattern-sessions.ts';
import { AgentWalkthrough } from './ui/pattern-guide.tsx';
import { AgentState } from './ui/agent-state.tsx';
import { Boundary } from './ui/boundary.tsx';
import { useCopyField } from './ui/feedback.tsx';
import { ExampleCode } from './code-highlight.tsx';
import { patterns, type Pattern } from './pattern-data.ts';
import './library.css';
import './patterns.css';

// Preview and copy always point at the same source, including imports and local state.
const demos = import.meta.glob<ComponentType<{ session?: PatternSession }>>('./patterns/*.tsx', {
  import: 'default',
  eager: true,
});
const sources = import.meta.glob<string>('./patterns/*.tsx', { query: '?raw', import: 'default', eager: true });
const models = import.meta.glob<string>('./patterns/*-model.ts', { query: '?raw', import: 'default', eager: true });
const VuePattern = lazy(() => import('./vue-pattern.tsx'));
const vueSources = import.meta.glob<string>('./patterns/*.vue', { query: '?raw', import: 'default', eager: true });
const frameworks = [
  { label: 'React', value: 'react' },
  { label: 'Vue 3', value: 'vue' },
] as const;
const views = [
  { label: 'Preview', value: 'preview' },
  { label: 'Code', value: 'code' },
  { label: 'Agent', value: 'agent' },
] as const;
type View = (typeof views)[number]['value'];

const scenes: Record<string, { icon: LucideIcon; intro: string }> = {
  reading: { icon: BookOpen, intro: 'Try the examples and resize the text without losing your place.' },
  library: { icon: FolderOpen, intro: 'Filter articles, archive a selection and bring it back with one undo.' },
  settings: { icon: Settings2, intro: 'Fix a workspace address, save it locally and undo the change.' },
  review: { icon: FileDiff, intro: 'Compare suggestions and apply just the edits you want to keep.' },
  inbox: { icon: Bell, intro: 'Catch up on unread messages and undo a batch without losing new arrivals.' },
  delight: { icon: MousePointerClick, intro: 'React to a release, export the notes and hold to archive the draft.' },
  agent: { icon: Workflow, intro: 'Choose “All changes” to retry a link, then edit and apply the draft locally.' },
  workspace: { icon: ChartNoAxesCombined, intro: 'Compare weeks, select a date range and save an article for review.' },
  briefing: { icon: CalendarDays, intro: 'Turn this week’s numbers into a recap and prepare a calendar reminder.' },
};

// Only link to a standalone demo that actually shows the named component.
const componentPages: Record<string, string> = {
  Button: 'button-kit',
  SegmentedControl: 'segmented-control',
  Switch: 'settings-rows',
  TextField: 'input-fields',
  Checkbox: 'choice-cards',
  NotificationCenter: 'notification-center',
  NotificationBell: 'notification-bell',
  NotificationBadge: 'notification-badge',
  ReactionBar: 'reaction-bar',
  HoldToConfirm: 'hold-to-confirm',
  ProgressButton: 'progress-button',
  AgentRun: 'agent-run',
  RunTimeline: 'run-timeline',
  RunCheckpoint: 'run-checkpoint',
  MetricCard: 'metric-card',
  TrendChart: 'trend-chart',
  StreamingText: 'streaming-text',
  QuickActions: 'quick-actions',
  DurationPicker: 'duration-picker',
};

function ExampleParts({ item, vue }: { item: Pattern; vue: boolean }) {
  return (
    <div className="pattern-parts" aria-label="Components used" role="group">
      <span>Built with</span>
      {item.components.map((name) => {
        const slug = vue && name === 'Checkbox' ? undefined : componentPages[name];
        const label = vue ? 'J' + name : name;
        return slug ? (
          <Link variant="quiet" key={name} href={'#/components/' + slug + (vue ? '?framework=vue' : '')}>
            {label}
            <ArrowUpRight aria-hidden="true" size={13} />
          </Link>
        ) : (
          <span key={name}>{label}</span>
        );
      })}
    </div>
  );
}

// On a phone the title is also the scene switcher. Every destination
// remains a real link, including when copying or opening it in a new tab.
function PatternHeading({ current, href }: { current: Pattern; href: (id: string) => string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia('(min-width: 961px)');
    const close = () => setOpen(false);
    desktop.addEventListener('change', close);
    window.addEventListener('hashchange', close);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('hashchange', close);
    };
  }, [open]);
  return (
    <h1 aria-label={current.title}>
      <span key={current.id} className="pattern-desktop-title enter">
        {current.title}
      </span>
      <DropdownMenu.Root open={open} onOpenChange={setOpen}>
        <DropdownMenu.Trigger className="pattern-switch" aria-label={current.title + ', choose a pattern'}>
          <span key={current.id} className="enter">
            {current.title}
          </span>
          <ChevronDown size={18} aria-hidden="true" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content aria-label="Patterns" className="pattern-menu">
            {patterns.map((item) => {
              const Icon = scenes[item.id]!.icon;
              const active = current.id === item.id;
              return (
                <DropdownMenu.Item key={item.id} asChild>
                  <Link variant="quiet" href={href(item.id)} aria-current={active ? 'page' : undefined}>
                    <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                    {item.title}
                    {active && <Check size={17} aria-hidden="true" />}
                  </Link>
                </DropdownMenu.Item>
              );
            })}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </h1>
  );
}

function PreviewTools({ reset, preview }: { reset: () => void; preview: boolean }) {
  const [wide, setWide] = useState(false);
  const [cleared, setCleared] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!wide) return;
    function escape(event: KeyboardEvent) {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.isComposing ||
        document.querySelector('dialog[open], [aria-modal=true], [role=menu]') ||
        (event.target instanceof Element && event.target.closest('textarea, input, select, [contenteditable]'))
      )
        return;
      setWide(false);
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [wide]);
  return (
    <>
      {preview && (
        <Button
          variant="ghost"
          className="pattern-reset"
          size="sm"
          aria-label="Reset example"
          title="Reset example"
          onClick={() => {
            reset();
            setCleared(true);
            clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCleared(false), 1400);
          }}
          leftIcon={
            <JuiceSwap state={String(cleared)}>{cleared ? <Check size={16} /> : <RotateCcw size={16} />}</JuiceSwap>
          }
        >
          <span>Reset</span>
          <span className="j-sr-only" role="status">
            {cleared ? 'Example reset' : ''}
          </span>
        </Button>
      )}
      <IconButton
        variant="ghost"
        size="md"
        className="pattern-size"
        pressed={wide}
        label="Expand workspace"
        title={wide ? 'Restore sidebar (Esc)' : 'Expand workspace'}
        onClick={() => setWide(!wide)}
      >
        <JuiceSwap state={String(wide)}>{wide ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</JuiceSwap>
      </IconButton>
    </>
  );
}

// Animate content-driven height changes, but never replay the previous size
// after a breakpoint change or when showing a hidden example.
function PatternStage({ visible, children }: { visible: boolean; children: ReactNode }) {
  const body = usePreviewHeight(visible);
  return (
    <div hidden={!visible} className="pattern-stage enter">
      <div ref={body}>{children}</div>
    </div>
  );
}

function PatternExample({
  item,
  prompt,
  vue,
  session,
  guideSteps,
}: {
  item: Pattern;
  prompt: string;
  vue: boolean;
  session: PatternSession;
  guideSteps: Map<string, number>;
}) {
  const [view, show] = useState<View>('preview');
  const [version, setVersion] = useState(0);
  function reset() {
    session.reset();
    setVersion((n) => n + 1);
  }
  const path = './patterns/' + item.id + '.tsx';
  const Demo = demos[path]!;
  const [mode, chooseMode] = useInstallMode();
  const model = models['./patterns/' + item.id + '-model.ts'];
  const { install, code: source } = vue
    ? {
        install: VUE_INSTALL,
        code: inlinePatternModel(vueSources['./patterns/' + item.id + '.vue']!, model),
      }
    : patternCode(item, inlinePatternModel(sources[path]!, model), mode);
  const file = vue ? 'Example.vue' : 'Example.tsx';
  const target = vue ? 'vue' : mode;
  const hint = hints[target];
  const node = 'pattern-' + item.id;
  const actions = JSON.stringify(item.actions, null, 2);
  const context = [
    prompt,
    'Build this ' + (vue ? 'Vue 3' : 'React') + ' workflow. ' + item.summary,
    exampleSetup(target, install),
    file,
    source,
    'Keep actions local to the example. For a real app, authorize writes on the server. Never put private drafts or credentials into agent state.',
    'From the initial state, call await window.__juiceAgent.run(' +
      JSON.stringify(node) +
      ', step) for each step below. Continue only on "verified".',
    actions,
  ].join('\n\n');

  const { copyButton, manualCopy } = useCopyField(context);
  const actionCopy = useCopyField(actions, 'Copy actions as JSON');
  return (
    <div className="pattern-example enter">
      <div className="pattern-toolbar">
        <SegmentedControl role="group" aria-label="Pattern view" options={views} value={view} onChange={show} />
        <div className="pattern-tools">
          <PreviewTools reset={reset} preview={view === 'preview'} />
          {copyButton}
        </div>
      </div>
      {manualCopy}
      <div className="pattern-live" hidden={view === 'code'}>
        <AgentWalkthrough
          guideSteps={guideSteps}
          item={item}
          node={node}
          reset={reset}
          visible={view === 'agent'}
          version={version}
        />
        <PatternStage visible={view !== 'code'}>
          <Boundary key={file + version}>
            {vue ? (
              <Suspense
                fallback={
                  <div className="site-loading"><Spinner label="Opening Vue preview…" /></div>
                }
              >
                <VuePattern id={item.id} session={session} />
              </Suspense>
            ) : (
              <Demo session={session} />
            )}
          </Boundary>
        </PatternStage>
      </div>
      {view === 'agent' && (
        <section className="pattern-state enter" aria-label="Agent details">
          <div>
            <h2>Live state</h2>
            <AgentState id={node} />
          </div>
          <div>
            <div className="pattern-state-head">
              <h2>Actions</h2>
              {actionCopy.copyButton}
            </div>
            {actionCopy.manualCopy}
            <ol>
              {item.actions.map((step) => (
                <li key={step.label}>
                  <code>
                    {step.action}({JSON.stringify(step.payload)})
                  </code>
                  <p>{step.expect}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {view === 'code' && (
        <div className="enter">
          {!vue && (
            <div className="pattern-method">
              <span>Install with</span>
              <SegmentedControl
                role="group"
                aria-label="Installation method"
                options={modes}
                value={mode}
                onChange={chooseMode}
              />
            </div>
          )}
          <div className="pattern-install enter" key={install}>
            <CopySnippet label="Terminal" copyLabel="Copy install command" code={install} />
            <p>{hint}</p>
          </div>
          <div className="site-comp-code-frame">
            <ExampleCode key={file + mode} code={source} filename={file} components={item.components} />
          </div>
        </div>
      )}
      <ExampleParts item={item} vue={vue} />
    </div>
  );
}

export default function PatternsPage({ path, prompt }: { path: string; prompt: string }) {
  const sessions = usePatternSessions();
  const [route, query] = path.split('?');
  const current = patterns.find((p) => p.id === route?.split('/')[1]) ?? patterns[0]!;
  const supportsVue = !!vueSources['./patterns/' + current.id + '.vue'];
  const vue = supportsVue && new URLSearchParams(query).get('framework') === 'vue';
  const href = (id: string, asVue = vue) => '#/patterns/' + id + (asVue ? '?framework=vue' : '');
  usePageTitle(href(current.id), current.title + ' · ' + (vue ? 'Vue' : 'React') + ' patterns');
  return (
    <section className="patterns-page">
      <div className="patterns-layout">
        <nav aria-label="Patterns">
          <span className="pattern-rail-title">Patterns</span>
          {patterns.map((item) => {
            const Icon = scenes[item.id]!.icon;
            return (
              <Link variant="quiet" key={item.id} href={href(item.id)} aria-current={current.id === item.id ? 'page' : undefined}>
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                {item.title}
              </Link>
            );
          })}
        </nav>
        <header className="pattern-title">
          <PatternHeading current={current} href={href} />
          {supportsVue && (
            <SegmentedControl
              role="group"
              aria-label="Framework"
              options={frameworks}
              value={vue ? 'vue' : 'react'}
              onChange={(framework) => {
                location.hash = href(current.id, framework === 'vue');
              }}
            />
          )}
          <p className="enter" key={current.id + '-intro'}>
            {scenes[current.id]!.intro}
          </p>
        </header>
        <PatternExample
          key={current.id}
          item={current}
          prompt={prompt}
          vue={vue}
          session={sessions.forPattern(current.id)}
          guideSteps={sessions.guideSteps}
        />
      </div>
    </section>
  );
}
