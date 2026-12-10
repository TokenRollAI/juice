import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AgentTrace,
  BeamCard,
  CalendarRangePicker,
  DynamicIsland,
  JuiceProvider,
  ScrubPanel,
  SegmentedControl,
  StateButton,
  Switch,
  ThinkingOrb,
  ThinkingOrbShowcase,
  ToolApprovalGate,
  useJuice,
  type JuiceFill,
} from '@tokenroll/juice';
import { ArrowRight, ArrowUpRight, Check, Copy, X } from 'lucide-react';
import { getAccentSpec, STUDIO_ACCENTS, type StudioAccentId } from './App.tsx';
import { JuiceMark } from './brand-mark.tsx';
import { HighlightedCode } from './code-highlight.tsx';
import { COMPONENT_COUNT } from './component-meta.ts';

type InstallMode = 'npm' | 'shadcn';
type CopyState = 'idle' | 'copied' | 'failed';

const INSTALL_COMMANDS: Record<InstallMode, { label: string; display: string; cmd: string }> = {
  npm: {
    label: 'npm',
    display: 'pnpm add @tokenroll/juice motion',
    cmd: 'pnpm add @tokenroll/juice motion',
  },
  shadcn: {
    label: 'shadcn',
    display: 'npx shadcn add @juice/button',
    cmd: 'npx shadcn@latest add https://juice.tokenroll.ai/r/button.json',
  },
};

const INSTALL_MODE_OPTIONS = [
  { value: 'npm' as const, label: 'npm' },
  { value: 'shadcn' as const, label: 'shadcn' },
];

const SURFACE_OPTIONS = [
  { value: 'slab' as const, label: 'Slab' },
  { value: 'solid' as const, label: 'Solid' },
];

const QUICK_USAGE_SNIPPET = `import '@tokenroll/juice/tailwind.css';
import { CalendarRangePicker } from '@tokenroll/juice';

export function BookingFilter() {
  return <CalendarRangePicker />;
}`;

type ShowcaseCell = {
  blockId: string;
  label: string;
  /** Renders on the opposite surface so the studio grid keeps light/dark tonal rhythm. */
  contrast?: boolean;
  /** Dropped below 640px so phone scrolling stays brisk. */
  hideOnPhone?: boolean;
  render: () => ReactNode;
};

const STUDIO_SPECIMENS: readonly ShowcaseCell[] = [
  {
    blockId: 'state-button',
    label: 'State Button',
    render: () => (
      <StateButton
        id="home-state-button"
        title="Pay invoice #2041"
        recipient="billing@acme.dev"
        amount={1280}
      />
    ),
  },
  {
    blockId: 'scrub-panel',
    label: 'Scrub Panel',
    contrast: true,
    render: () => <ScrubPanel id="home-scrub-panel" />,
  },
  {
    blockId: 'dynamic-island',
    label: 'Dynamic Island',
    render: () => <DynamicIsland id="home-dynamic-island" defaultMode="active" />,
  },
  {
    blockId: 'thinking-orb',
    label: 'Thinking Orb',
    render: () => <ThinkingOrbShowcase id="home-thinking-orb" defaultState="working" />,
  },
  {
    blockId: 'beam-card',
    label: 'Beam Card',
    hideOnPhone: true,
    render: () => <BeamCard id="home-beam-card" />,
  },
  {
    blockId: 'tool-approval-gate',
    label: 'Tool Approval',
    hideOnPhone: true,
    render: () => (
      <ToolApprovalGate
        id="home-tool-approval-gate"
        tool="db.migrate"
        command="ALTER TABLE orders ADD COLUMN refunded_at timestamptz;"
        risk="Schema change"
      />
    ),
  },
];

const CLOSING_INDEX = [
  {
    index: '01',
    title: 'Install in one line',
    detail: 'Tailwind v4 layers, shadcn registry & npm setup — no provider required.',
    href: '#/docs/installation',
  },
  {
    index: '02',
    title: `Explore all ${COMPONENT_COUNT} components`,
    detail: 'Live interactive stages, keyboard contracts, and copy-ready React & Vue code.',
    href: '#/components/overview',
  },
  {
    index: '03',
    title: 'Using Vue 3?',
    detail: 'Same tokens, spring timings, and agent bridge via @tokenroll/juice-vue.',
    href: '#/docs/vue-3',
  },
] as const;

function StudioBay({
  cell,
  index,
  fill,
}: {
  cell: ShowcaseCell;
  index: number;
  fill: JuiceFill;
}) {
  const { theme } = useJuice();
  return (
    <div className="site-studio-bay" data-hide-phone={cell.hideOnPhone ? 'true' : undefined}>
      <a
        className="site-studio-bay-head"
        href={`#/components/${cell.blockId}`}
        aria-label={`Open ${cell.label} component page`}
      >
        <span className="site-studio-bay-meta">
          <span className="site-studio-bay-idx">{String(index).padStart(2, '0')}</span>
          <span className="site-studio-bay-name">{cell.label}</span>
        </span>
        <ArrowUpRight size={13} className="site-studio-bay-arrow" aria-hidden="true" />
      </a>
      <div className="site-studio-bay-stage">
        <JuiceProvider theme={theme} fill={fill}>
          {cell.render()}
        </JuiceProvider>
      </div>
    </div>
  );
}

export function HomePage({
  accent,
  onSelectAccent,
  onBrowseComponents,
}: {
  accent: StudioAccentId;
  onSelectAccent: (next: StudioAccentId) => void;
  onBrowseComponents: () => void;
  onInspectBlock: (blockId: string) => void;
}) {
  const { theme } = useJuice();
  const [heroOn, setHeroOn] = useState(true);
  const [installMode, setInstallMode] = useState<InstallMode>('npm');
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [snippetCopyState, setSnippetCopyState] = useState<CopyState>('idle');
  const [surface, setSurface] = useState<JuiceFill>('slab');
  const copyTimer = useRef<number | null>(null);
  const snippetTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      if (snippetTimer.current) window.clearTimeout(snippetTimer.current);
    },
    [],
  );

  const accentIndex = Math.max(
    0,
    STUDIO_ACCENTS.findIndex((a) => a.id === accent),
  );
  const nextAccent = STUDIO_ACCENTS[(accentIndex + 1) % STUDIO_ACCENTS.length]!;
  const activeCommand = INSTALL_COMMANDS[installMode].cmd;

  const handleHeroToggle = (checked: boolean) => {
    setHeroOn(checked);
    onSelectAccent(nextAccent.id);
  };

  const handleCopy = async () => {
    let next: CopyState = 'copied';
    try {
      await navigator.clipboard.writeText(activeCommand);
    } catch {
      next = 'failed';
    }
    setCopyState(next);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState('idle'), 1800);
  };

  const handleCopySnippet = async () => {
    let next: CopyState = 'copied';
    try {
      await navigator.clipboard.writeText(QUICK_USAGE_SNIPPET);
    } catch {
      next = 'failed';
    }
    setSnippetCopyState(next);
    if (snippetTimer.current) window.clearTimeout(snippetTimer.current);
    snippetTimer.current = window.setTimeout(() => setSnippetCopyState('idle'), 1800);
  };

  const contrastFill: JuiceFill = surface === 'slab' ? 'solid' : 'slab';

  return (
    <div className="site-home">
      {/* 1. Left-Aligned Editorial Hero + Baseline Studio Controls (Cursor + Nominal DNA) */}
      <section className="site-hero" aria-labelledby="hero-title">
        <div className="site-hero-main">
          <h1 id="hero-title" className="site-hero-h1">
            UI that{' '}
            <span className="site-hero-switch">
              <Switch
                checked={heroOn}
                onChange={handleHeroToggle}
                aria-label={`Change accent color. Current: ${getAccentSpec(accent).label}. Next: ${nextAccent.label}`}
              />
            </span>{' '}
            feels alive.
          </h1>

          <p className="site-hero-lead">
            {COMPONENT_COUNT} tactile React &amp; Vue components with built-in spring physics —
            install via npm or copy straight into Tailwind &amp; shadcn, zero providers needed.
          </p>

          <div className="site-hero-actions">
            <a
              href="#/components/overview"
              className="site-cta-primary"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                onBrowseComponents();
              }}
            >
              <span>Explore {COMPONENT_COUNT} Components</span>
              <ArrowRight size={15} className="site-arrow-nudge" aria-hidden="true" />
            </a>

            <div className="site-install-pill" role="group" aria-label="Quick install">
              <SegmentedControl
                options={INSTALL_MODE_OPTIONS}
                value={installMode}
                onChange={(mode) => {
                  setInstallMode(mode);
                  setCopyState('idle');
                }}
                aria-label="Install method"
                className="site-install-seg"
              />
              <button
                type="button"
                className="site-install-copy"
                onClick={handleCopy}
                data-state={copyState}
                aria-label={`Copy install command: ${activeCommand}`}
              >
                <code>{INSTALL_COMMANDS[installMode].display}</code>
                <span className="site-install-status" aria-hidden="true">
                  {copyState === 'copied' ? (
                    <Check size={14} />
                  ) : copyState === 'failed' ? (
                    <X size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                </span>
              </button>
              <span className="site-install-feedback" role="status" data-state={copyState}>
                {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="site-hero-dock" aria-label="Live theme controls">
          <div className="site-showcase-control">
            <span className="site-showcase-label" id="accent-label">
              Accent
            </span>
            <div className="site-accent-dots" role="radiogroup" aria-labelledby="accent-label">
              {STUDIO_ACCENTS.map((item) => {
                const selected = accent === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={item.label}
                    title={item.label}
                    className="site-accent-dot"
                    data-active={selected ? 'true' : undefined}
                    style={{ ['--dot' as string]: theme === 'dark' ? item.dark : item.light }}
                    onClick={() => onSelectAccent(item.id)}
                  />
                );
              })}
            </div>
          </div>

          <div className="site-showcase-control">
            <span className="site-showcase-label" id="surface-label">
              Surface
            </span>
            <SegmentedControl
              options={SURFACE_OPTIONS}
              value={surface}
              onChange={setSurface}
              aria-label="Card surface"
            />
          </div>
        </div>
      </section>

      {/* 2. Unified Architectural Studio Showcase Grid (3 × 2 Hairline Bays) */}
      <section className="site-studio-frame" aria-label="Live component showcase">
        <div className="site-studio-grid">
          {STUDIO_SPECIMENS.map((cell, idx) => (
            <StudioBay
              key={cell.blockId}
              cell={cell}
              index={idx + 1}
              fill={cell.contrast ? contrastFill : surface}
            />
          ))}
        </div>
      </section>

      {/* 3. Kinetic Editorial Manifesto + Borderless Engineering Proof (Arcade + Blacksmith DNA) */}
      <section className="site-manifesto" aria-label="Design philosophy">
        <p className="site-manifesto-copy">
          Juice{' '}
          <span className="site-manifesto-inline site-manifesto-mark" aria-hidden="true">
            <JuiceMark size={30} />
          </span>{' '}
          brings the tactile weight of physical hardware to every{' '}
          <span className="site-manifesto-inline site-manifesto-orb" aria-hidden="true">
            <ThinkingOrb state="working" size={24} />
          </span>{' '}
          interaction.{' '}
          <span className="site-manifesto-muted">
            Built-in spring physics, concentric surfaces, and shared tokens across React &amp; Vue
            — zero wrappers.
          </span>
        </p>

        <div className="site-proof-strip">
          <div className="site-proof-item">
            <h2 className="site-proof-heading">
              <span className="site-proof-hl">{COMPONENT_COUNT} components</span> ready to ship
            </h2>
            <p className="site-proof-body">
              Inputs, overlays, navigation, data, AI agents, and ambient voice built on one unified
              concentric slab system.
            </p>
          </div>
          <div className="site-proof-item">
            <h2 className="site-proof-heading">
              <span className="site-proof-hl">Zero providers</span> required
            </h2>
            <p className="site-proof-body">
              Built-in lazy Motion runtime respects system reduced-motion preferences out of the
              box with single-line Tailwind v4 layers.
            </p>
          </div>
          <div className="site-proof-item">
            <h2 className="site-proof-heading">
              <span className="site-proof-hl">React &amp; Vue 3</span> parity
            </h2>
            <p className="site-proof-body">
              Shared CSS tokens, keyboard roving focus, and agent-bridge hooks across both
              frameworks and 32 shadcn registry items.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Alternating Editorial Story Panels (Cursor DNA) */}
      <section className="site-stories" aria-label="Deep workflow highlights">
        <article className="site-story-panel">
          <div className="site-story-copy">
            <h2 className="site-story-title">One import. Motion included.</h2>
            <p className="site-story-desc">
              Load Tailwind v4 layers once, then drop any component straight into your page.
              Selection geometry, keyboard navigation, and fluid spring transitions stay coherent
              across every control.
            </p>
            <div className="site-story-code">
              <div className="site-story-code-bar">
                <span className="site-story-code-file">BookingFilter.tsx</span>
                <button
                  type="button"
                  className="site-copy-btn"
                  data-state={snippetCopyState}
                  onClick={handleCopySnippet}
                  aria-label="Copy example code"
                >
                  {snippetCopyState === 'copied' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{snippetCopyState === 'copied' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="site-story-code-pre">
                <HighlightedCode code={QUICK_USAGE_SNIPPET} showLineNumbers={false} />
              </pre>
            </div>
            <a href="#/components/calendar-range-picker" className="site-text-link">
              <span>Inspect Calendar &amp; Date Range</span>
              <ArrowRight size={14} className="site-arrow-nudge" aria-hidden="true" />
            </a>
          </div>

          <div className="site-story-stage">
            <div className="site-story-stage-inner">
              <JuiceProvider theme={theme} fill={surface}>
                <CalendarRangePicker id="home-calendar-range" />
              </JuiceProvider>
            </div>
          </div>
        </article>

        <article className="site-story-panel site-story-panel-rev">
          <div className="site-story-stage">
            <div className="site-story-stage-inner">
              <JuiceProvider theme={theme} fill={surface}>
                <AgentTrace id="home-agent-trace" />
              </JuiceProvider>
            </div>
          </div>

          <div className="site-story-copy">
            <h2 className="site-story-title">Built for AI agents &amp; live workflows.</h2>
            <p className="site-story-desc">
              Purpose-built blocks for execution waterfalls, tool approval gates, voice captions,
              and ambient status — styled with the same calm restraint as your core inputs.
            </p>
            <div className="site-story-metrics">
              <a href="#/components/agent-trace" className="site-story-metric-link">
                <span className="site-story-metric-num">19</span>
                <span className="site-story-metric-label">AI &amp; Agent blocks</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
              <a href="#/components/voice-glow" className="site-story-metric-link">
                <span className="site-story-metric-num">06</span>
                <span className="site-story-metric-label">Ambient &amp; Voice</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
            <a
              href="#/components/overview"
              className="site-text-link"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                onBrowseComponents();
              }}
            >
              <span>Browse all {COMPONENT_COUNT} components</span>
              <ArrowRight size={14} className="site-arrow-nudge" aria-hidden="true" />
            </a>
          </div>
        </article>
      </section>

      {/* 5. Quiet Hairline Closing Index (Nominal / Editorial DNA) */}
      <section className="site-closing-index" aria-label="Next steps">
        {CLOSING_INDEX.map((item) => (
          <a key={item.index} href={item.href} className="site-closing-row">
            <span className="site-closing-num">{item.index}</span>
            <span className="site-closing-title">{item.title}</span>
            <span className="site-closing-detail">{item.detail}</span>
            <ArrowRight size={15} className="site-arrow-nudge site-closing-arrow" aria-hidden="true" />
          </a>
        ))}
      </section>
    </div>
  );
}
