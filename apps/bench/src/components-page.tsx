import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { CopySnippet, JuiceProvider, useJuice, useJuiceMotion, type JuiceAgentBridge } from '@tokenroll/juice';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  LayoutGrid,
  PanelLeft,
  Play,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { HighlightedCode } from './code-highlight.tsx';
import {
  buildInstallCommand,
  buildReactExampleCode,
  buildVueExampleCode,
  COMPONENT_COUNT,
  findComponentEntry,
  ORDERED_COMPONENTS,
  PILLAR_GROUPS,
  searchComponents,
  type ComponentPillarId,
  type ComponentViewTarget,
  type EnrichedComponentEntry,
  type InstallMode,
} from './component-meta.ts';

type ExampleTab = 'preview' | 'code';
type ExampleLang = 'react' | 'vue';
type CopyState = 'idle' | 'copied' | 'failed';

const INSTALL_MODES: ReadonlyArray<{ id: InstallMode; label: string }> = [
  { id: 'npm', label: 'npm' },
  { id: 'shadcn', label: 'shadcn' },
  { id: 'cli', label: 'CLI' },
];

const INSTALL_STORAGE_KEY = 'juice-site:install-mode';

const GET_STARTED_LINKS = [
  { href: '#/docs', label: 'Introduction' },
  { href: '#/docs/installation', label: 'Installation' },
  { href: '#/docs/cli-registry', label: 'shadcn & CLI' },
] as const;

/**
 * Smooth fluid stage height wrapper: measures `.site-comp-stage-inner` via
 * ResizeObserver and animates the outer preview frame height with Juice's
 * fluid spring while keeping `overflow: visible` so floating overlays never clip.
 */
function SmoothStageFrame({
  blockId,
  hidden,
  onClickCapture,
  onPointerUpCapture,
  onKeyUpCapture,
  children,
}: {
  blockId: string;
  hidden: boolean;
  onClickCapture: () => void;
  onPointerUpCapture: () => void;
  onKeyUpCapture: () => void;
  children: ReactNode;
}) {
  const jm = useJuiceMotion();
  const innerRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{ forBlock: string; height: number } | null>(null);

  useEffect(() => {
    const el = innerRef.current;
    if (!el || hidden) return;
    let frame = 0;
    const sync = () => {
      const next = Math.round(el.getBoundingClientRect().height);
      if (next <= 0) return;
      setMeasured((prev) =>
        prev && prev.forBlock === blockId && Math.abs(prev.height - next) < 1
          ? prev
          : { forBlock: blockId, height: next },
      );
    };
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    });
    ro.observe(el);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [blockId, hidden]);

  const activeHeight =
    jm.active && measured && measured.forBlock === blockId ? measured.height : 'auto';

  return (
    <jm.adapter.div
      className="site-comp-preview-frame"
      id="example-panel-preview"
      role="tabpanel"
      aria-labelledby="example-tab-preview"
      hidden={hidden}
      initial={false}
      animate={{ height: activeHeight }}
      transition={jm.active ? jm.spring('fluid') : { duration: 0 }}
      onClickCapture={onClickCapture}
      onPointerUpCapture={onPointerUpCapture}
      onKeyUpCapture={onKeyUpCapture}
    >
      <div ref={innerRef} className="site-comp-stage-inner">
        <div key={blockId} className="site-comp-stage-canvas">
          {children}
        </div>
      </div>
    </jm.adapter.div>
  );
}

/**
 * Contained miniature visual previews for overlay/portal blocks so the Overview
 * gallery shows what each overlay actually looks like (never a bare text placeholder
 * and never portaling onto document.body).
 */
function renderContainedOverlayThumb(blockId: string): ReactNode | null {
  switch (blockId) {
    case 'dialog-modal':
      return (
        <div className="site-thumb-overlay-frame">
          <div className="j-slab site-thumb-dialog">
            <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.02em' }}>Archive project?</div>
            <div style={{ fontSize: 12.5, color: 'var(--juice-mute)', lineHeight: 1.45 }}>
              This moves the project out of your active workspace. You can restore it anytime.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <span className="j-btn" data-size="sm" data-variant="ghost">Cancel</span>
              <span className="j-btn" data-size="sm" data-variant="primary">Confirm Archive</span>
            </div>
          </div>
        </div>
      );
    case 'alert-dialog-kit':
      return (
        <div className="site-thumb-overlay-frame">
          <div className="j-slab site-thumb-dialog">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, letterSpacing: '-0.02em' }}>
              <span style={{
                width: 26, height: 26, borderRadius: 8, display: 'grid', placeItems: 'center',
                background: 'var(--juice-danger-tint)', color: 'var(--juice-danger-ink)',
              }}>
                <AlertTriangle size={14} />
              </span>
              <span>Revoke API token?</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--juice-mute)', lineHeight: 1.45 }}>
              Active workers using <code style={{ fontFamily: 'var(--juice-font-mono)' }}>tok_live_8f2a</code> will stop immediately.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <span className="j-btn" data-size="sm" data-variant="secondary">Cancel</span>
              <span className="j-btn" data-size="sm" data-variant="danger">Revoke token</span>
            </div>
          </div>
        </div>
      );
    case 'drawer-sheet':
      return (
        <div className="site-thumb-overlay-frame site-thumb-sheet-frame">
          <div className="j-slab site-thumb-sheet">
            <div className="site-thumb-sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14.5, fontWeight: 600 }}>Rollback release</span>
              <span className="j-badge" data-tone="warn">v2.3.9</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--juice-mute)' }}>
              Restore traffic to the last verified deployment across 14 edge regions.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <span className="j-btn" data-size="sm" data-variant="ghost">Close</span>
              <span className="j-btn" data-size="sm" data-variant="signal">Promote v2.3.9</span>
            </div>
          </div>
        </div>
      );
    case 'context-menu-kit':
      return (
        <div className="site-thumb-canvas-frame">
          <div className="j-floating-pop j-menu-list site-thumb-menu">
            <div className="j-menu-item" data-highlighted="true">
              <span>Duplicate layer</span>
              <kbd className="j-kbd">⌘D</kbd>
            </div>
            <div className="j-menu-item">
              <span>Copy CSS selector</span>
              <kbd className="j-kbd">⌘C</kbd>
            </div>
            <div className="j-menu-item">
              <span>Show grid guides</span>
              <Check size={13} style={{ color: 'var(--juice-signal-ink)' }} />
            </div>
            <div style={{ height: 1, background: 'var(--juice-edge)', margin: '3px 6px' }} />
            <div className="j-menu-item" data-tone="danger">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Trash2 size={13} /> Delete layer
              </span>
              <kbd className="j-kbd">⌫</kbd>
            </div>
          </div>
        </div>
      );
    case 'dropdown-menu-kit':
      return (
        <div className="site-thumb-dropdown-frame">
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: 248 }}>
            <span className="j-btn" data-size="sm" data-variant="secondary">Block actions ▾</span>
          </div>
          <div className="j-floating-pop j-menu-list site-thumb-menu">
            <div className="j-menu-item">
              <span>Show Grid Guides</span>
              <Check size={13} style={{ color: 'var(--juice-signal-ink)' }} />
            </div>
            <div className="j-menu-item" data-highlighted="true">
              <span>Duplicate</span>
              <kbd className="j-kbd">⌘D</kbd>
            </div>
            <div className="j-menu-item">
              <span>Copy Link</span>
              <kbd className="j-kbd">⌘L</kbd>
            </div>
            <div className="j-menu-item" data-tone="danger">
              <span>Delete Block</span>
              <kbd className="j-kbd">⌫</kbd>
            </div>
          </div>
        </div>
      );
    case 'floating-inspector-sheet':
      return (
        <div className="site-thumb-overlay-frame site-thumb-inspector-frame">
          <div className="j-slab site-thumb-inspector">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
                <SlidersHorizontal size={13} /> Inspector
              </span>
              <span className="j-badge" data-tone="signal">Live</span>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--juice-mute)' }}>
                <span>Corner radius</span>
                <span style={{ fontFamily: 'var(--juice-font-mono)', color: 'var(--fill-on)' }}>14px</span>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: 'var(--juice-w12)', overflow: 'hidden' }}>
                <div style={{ width: '68%', height: '100%', background: 'var(--juice-control-active)' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span>Snap to grid</span>
                <span className="j-switch" data-checked="true" style={{ pointerEvents: 'none' }}>
                  <span className="j-switch-thumb" />
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    default:
      return null;
  }
}

function readStoredInstallMode(): InstallMode {
  if (typeof window === 'undefined') return 'npm';
  try {
    const raw = window.localStorage.getItem(INSTALL_STORAGE_KEY);
    return raw === 'shadcn' || raw === 'cli' || raw === 'npm' ? raw : 'npm';
  } catch {
    return 'npm';
  }
}

function isPlainLeftClick(e: ReactMouseEvent) {
  return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
}

function useCopyFeedback() {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  const copy = async (text: string) => {
    let next: CopyState = 'copied';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
    } catch {
      next = 'failed';
    }
    setState(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1800);
  };
  const reset = () => setState('idle');
  return { state, copy, reset };
}

function CopyButton({
  state,
  onClick,
  label,
}: {
  state: CopyState;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className="site-copy-btn"
      data-state={state}
      onClick={onClick}
      aria-label={label}
    >
      {state === 'copied' ? (
        <Check size={13} aria-hidden="true" />
      ) : state === 'failed' ? (
        <X size={13} aria-hidden="true" />
      ) : (
        <Copy size={13} aria-hidden="true" />
      )}
      <span aria-live="polite">
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy'}
      </span>
    </button>
  );
}

/** Mounts a frozen miniature of the block only once the card scrolls near the viewport. */
function LiveThumbnail({ entry }: { entry: EnrichedComponentEntry }) {
  const { theme, fill } = useJuice();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (records) => {
        if (records.some((r) => r.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '240px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [visible]);

  const customThumb = visible ? renderContainedOverlayThumb(entry.block.id) : null;

  return (
    <div ref={ref} className="site-thumb" aria-hidden="true" inert>
      {visible ? (
        <div className="site-thumb-scale">
          <JuiceProvider theme={theme} fill={fill} animate={false}>
            {customThumb ?? entry.block.render()}
          </JuiceProvider>
        </div>
      ) : null}
    </div>
  );
}

function NotFoundState({ slug }: { slug: string }) {
  const [query, setQuery] = useState(() => slug.replace(/[-_]+/g, ' '));
  const results = useMemo(() => searchComponents(query).slice(0, 8), [query]);
  return (
    <article className="site-comp-article">
      <div className="site-notfound">
        <h1 className="site-comp-h1">Component not found</h1>
        <p className="site-comp-lead">
          Nothing on this site is called <code>{slug}</code>. It may have been renamed — search
          below or browse the full list.
        </p>
        <label className="site-notfound-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            autoFocus
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search components"
            placeholder="Search components…"
          />
        </label>
        {results.length > 0 ? (
          <ul className="site-notfound-results">
            {results.map((entry) => (
              <li key={entry.block.id}>
                <a href={`#/components/${entry.block.id}`}>
                  <span>{entry.title}</span>
                  <span className="site-notfound-cat">{entry.pillarLabel}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="site-comp-subnote">No matches for &ldquo;{query}&rdquo;.</p>
        )}
        <a href="#/components/overview" className="site-text-link">
          <LayoutGrid size={14} aria-hidden="true" />
          <span>All {COMPONENT_COUNT} components</span>
        </a>
      </div>
    </article>
  );
}

export function ComponentsPage({
  activeView,
  onSelectView,
  commandOpen,
  onOpenSearch,
}: {
  activeView: ComponentViewTarget;
  onSelectView: (target: ComponentViewTarget) => void;
  commandOpen: boolean;
  onOpenSearch: () => void;
}) {
  const { fill, animate, setFill, setAnimate } = useJuice();

  const [sidebarQuery, setSidebarQuery] = useState('');
  const [overviewPillar, setOverviewPillar] = useState<'all' | ComponentPillarId>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [exampleTab, setExampleTab] = useState<ExampleTab>('preview');
  const [exampleLang, setExampleLang] = useState<ExampleLang>('react');
  const [installMode, setInstallModeState] = useState<InstallMode>(readStoredInstallMode);
  const [agentTick, setAgentTick] = useState(0);

  const codeCopy = useCopyFeedback();
  const importCopy = useCopyFeedback();

  const sidebarRef = useRef<HTMLElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isOverview = activeView === 'overview';
  const activeEntry = useMemo(
    () => (isOverview ? null : findComponentEntry(activeView)),
    [activeView, isOverview],
  );
  const isNotFound = !isOverview && !activeEntry;

  const setInstallMode = (mode: InstallMode) => {
    setInstallModeState(mode);
    try {
      window.localStorage.setItem(INSTALL_STORAGE_KEY, mode);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies for this visit.
    }
  };

  // Each component page opens on Preview + React.
  useEffect(() => {
    setExampleTab('preview');
    setExampleLang('react');
    codeCopy.reset();
    importCopy.reset();
    const raf = window.requestAnimationFrame(() => setAgentTick((t) => t + 1));
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  useEffect(() => {
    const container = sidebarRef.current;
    const active = container?.querySelector<HTMLElement>('[data-sidebar-active="true"]');
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeView]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (commandOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileNavOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileNavOpen, commandOpen]);

  const filteredPillars = useMemo(() => {
    const q = sidebarQuery.trim();
    if (!q) return PILLAR_GROUPS;
    const hits = new Set(searchComponents(q).map((e) => e.block.id));
    return PILLAR_GROUPS.map((group) => ({
      ...group,
      entries: group.entries.filter((entry) => hits.has(entry.block.id)),
    })).filter((group) => group.entries.length > 0);
  }, [sidebarQuery]);

  const overviewGroups = useMemo(() => {
    const base = sidebarQuery.trim() ? filteredPillars : PILLAR_GROUPS;
    return overviewPillar === 'all' ? base : base.filter((g) => g.id === overviewPillar);
  }, [filteredPillars, overviewPillar, sidebarQuery]);

  const totalFilteredCount = useMemo(
    () => filteredPillars.reduce((acc, g) => acc + g.entries.length, 0),
    [filteredPillars],
  );

  const { prevEntry, nextEntry } = useMemo(() => {
    if (!activeEntry) return { prevEntry: undefined, nextEntry: undefined };
    const idx = ORDERED_COMPONENTS.findIndex((e) => e.block.id === activeEntry.block.id);
    return {
      prevEntry: idx > 0 ? ORDERED_COMPONENTS[idx - 1] : undefined,
      nextEntry: idx >= 0 ? ORDERED_COMPONENTS[idx + 1] : undefined,
    };
  }, [activeEntry]);

  const agentNodeId = activeEntry ? (activeEntry.block.demoId ?? activeEntry.block.id) : null;

  const liveSnapshot = useMemo(() => {
    void agentTick;
    if (!agentNodeId || typeof window === 'undefined') return null;
    const bridge = (window as unknown as { __juiceAgent?: JuiceAgentBridge }).__juiceAgent;
    return bridge?.snapshot()?.[agentNodeId]?.state ?? null;
  }, [agentNodeId, agentTick]);

  const syncSnapshotSoon = () => {
    window.requestAnimationFrame(() => setAgentTick((t) => t + 1));
  };

  const runAgentAction = (action: string, payload?: unknown) => {
    if (!agentNodeId) return;
    if (exampleTab !== 'preview') setExampleTab('preview');
    const bridge = (window as unknown as { __juiceAgent?: JuiceAgentBridge }).__juiceAgent;
    bridge?.act(agentNodeId, action, payload);
    setAgentTick((t) => t + 1);
  };

  const hasShadcn = Boolean(activeEntry?.shadcnItem);
  const codeMode: InstallMode = installMode === 'shadcn' && !hasShadcn ? 'cli' : installMode;

  const reactCode = useMemo(
    () => (activeEntry ? buildReactExampleCode(activeEntry, codeMode) : ''),
    [activeEntry, codeMode],
  );
  const vueExample = useMemo(
    () => (activeEntry ? buildVueExampleCode(activeEntry) : { code: '', supported: false }),
    [activeEntry],
  );
  const exampleCode = exampleLang === 'vue' ? vueExample.code : reactCode;

  const navLinkClick = (target: ComponentViewTarget) => (e: ReactMouseEvent<HTMLAnchorElement>) => {
    setMobileNavOpen(false);
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    onSelectView(target);
  };

  const renderSidebarContents = (isMobileDrawer: boolean) => {
    const isFiltering = sidebarQuery.trim().length > 0;
    return (
      <>
        <div className="site-comp-sidebar-top">
          <div className="site-comp-filter-box">
            <Search size={14} className="site-comp-filter-icon" aria-hidden="true" />
            <input
              type="text"
              className="site-comp-filter-input"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder={`Filter ${COMPONENT_COUNT} components`}
              aria-label="Filter components"
            />
            {sidebarQuery && (
              <button
                type="button"
                className="site-comp-filter-clear"
                onClick={() => setSidebarQuery('')}
                aria-label="Clear filter"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {isMobileDrawer && (
            <button
              type="button"
              className="site-comp-mobile-close"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close component list"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="site-comp-sidebar-scroll">
          {!isFiltering && (
            <div className="site-comp-nav-group">
              <div className="site-comp-nav-heading">Get started</div>
              <ul className="site-comp-nav-list">
                {GET_STARTED_LINKS.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="site-comp-nav-link"
                      onClick={() => setMobileNavOpen(false)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="#/components/overview"
                    className="site-comp-nav-link"
                    data-active={isOverview ? 'true' : undefined}
                    data-sidebar-active={!isMobileDrawer && isOverview ? 'true' : undefined}
                    aria-current={isOverview ? 'page' : undefined}
                    onClick={navLinkClick('overview')}
                  >
                    <span>All components</span>
                    <span className="site-comp-nav-count">{COMPONENT_COUNT}</span>
                  </a>
                </li>
              </ul>
            </div>
          )}

          {filteredPillars.length > 0 ? (
            filteredPillars.map((group) => (
              <div key={group.id} className="site-comp-nav-group">
                <div className="site-comp-nav-heading">
                  <span>{group.label}</span>
                  <span className="site-comp-nav-count">{group.entries.length}</span>
                </div>
                <ul className="site-comp-nav-list">
                  {group.entries.map((entry) => {
                    const active = activeEntry?.block.id === entry.block.id;
                    return (
                      <li key={entry.block.id}>
                        <a
                          href={`#/components/${entry.block.id}`}
                          className="site-comp-nav-link"
                          data-active={active ? 'true' : undefined}
                          data-sidebar-active={!isMobileDrawer && active ? 'true' : undefined}
                          aria-current={active ? 'page' : undefined}
                          onClick={navLinkClick(entry.block.id)}
                        >
                          {entry.title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          ) : (
            <div className="site-comp-sidebar-empty">
              <p>No components match &ldquo;{sidebarQuery}&rdquo;.</p>
              <button
                type="button"
                className="site-comp-sidebar-reset"
                onClick={() => setSidebarQuery('')}
              >
                Clear filter
              </button>
            </div>
          )}
        </div>
      </>
    );
  };

  const renderOverview = () => (
    <article className="site-comp-overview">
      <header className="site-comp-header">
        <div className="site-comp-overview-title-row">
          <h1 className="site-comp-h1">Components</h1>
          <span className="site-count-pill">
            {sidebarQuery.trim()
              ? `${totalFilteredCount} of ${COMPONENT_COUNT}`
              : `${COMPONENT_COUNT} components`}
          </span>
        </div>
        <p className="site-comp-lead">
          Grouped by what you are building. Every card is the real component — open one for live
          controls, copy-ready code and install options.
        </p>

        <div className="site-comp-pillar-pills" role="group" aria-label="Filter by category">
          <button
            type="button"
            className="site-category-pill"
            aria-pressed={overviewPillar === 'all'}
            data-active={overviewPillar === 'all' ? 'true' : undefined}
            onClick={() => setOverviewPillar('all')}
          >
            <span>All</span>
            <span className="site-category-count">{COMPONENT_COUNT}</span>
          </button>
          {PILLAR_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              className="site-category-pill"
              aria-pressed={overviewPillar === group.id}
              data-active={overviewPillar === group.id ? 'true' : undefined}
              onClick={() => setOverviewPillar(group.id)}
            >
              <span>{group.label}</span>
              <span className="site-category-count">{group.entries.length}</span>
            </button>
          ))}
        </div>
      </header>

      {overviewGroups.length > 0 ? (
        <div className="site-comp-overview-sections">
          {overviewGroups.map((group) => (
            <section
              key={group.id}
              className="site-comp-overview-group"
              aria-labelledby={`cat-${group.id}`}
            >
              <div className="site-comp-overview-group-head">
                <h2 id={`cat-${group.id}`} className="site-comp-overview-h2">
                  {group.label}
                  <span className="site-comp-overview-count">{group.entries.length}</span>
                </h2>
                <p className="site-comp-overview-sub">{group.description}</p>
              </div>

              <div className="site-gallery">
                {group.entries.map((entry) => (
                  <div key={entry.block.id} className="site-gallery-tile">
                    <LiveThumbnail entry={entry} />
                    <div className="site-gallery-meta">
                      <a
                        href={`#/components/${entry.block.id}`}
                        className="site-gallery-link"
                        onClick={navLinkClick(entry.block.id)}
                      >
                        {entry.title}
                      </a>
                      <span className="site-gallery-desc">{entry.block.summary}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="site-empty-box">
          <div className="site-empty-title">No components match &ldquo;{sidebarQuery}&rdquo;</div>
          <div className="site-empty-sub">Try a task word like “date”, “upload” or “approve”.</div>
          <button
            type="button"
            className="site-comp-sidebar-reset"
            onClick={() => {
              setSidebarQuery('');
              setOverviewPillar('all');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </article>
  );

  const renderInstallPane = (entry: EnrichedComponentEntry) => {
    if (installMode === 'shadcn') {
      if (!entry.shadcnItem) {
        return (
          <div className="site-comp-install-pane">
            <p className="site-comp-install-note">
              {entry.title} is not in the shadcn registry yet. Copy its source with the Juice CLI
              instead, or install from npm.
            </p>
            <CopySnippet
              label="Terminal"
              copyLabel="Copy Juice CLI command"
              code={buildInstallCommand(entry, 'cli')}
            />
          </div>
        );
      }
      return (
        <div className="site-comp-install-pane">
          <CopySnippet
            label="Terminal"
            copyLabel="Copy shadcn install command"
            code={buildInstallCommand(entry, 'shadcn')}
          />
          <p className="site-comp-install-note">
            Adds editable files to <code>components/juice/</code> plus the shared tokens they need.
            Your own <code>components/ui</code> files are not touched.
          </p>
        </div>
      );
    }
    if (installMode === 'cli') {
      return (
        <div className="site-comp-install-pane">
          <CopySnippet
            label="Terminal"
            copyLabel="Copy Juice CLI command"
            code={buildInstallCommand(entry, 'cli')}
          />
          <p className="site-comp-install-note">
            Copies the component source and its local helpers into your project so you can edit
            them freely.
          </p>
        </div>
      );
    }
    return (
      <div className="site-comp-install-pane">
        <CopySnippet
          label="Terminal"
          copyLabel="Copy npm install command"
          code={buildInstallCommand(entry, 'npm')}
        />
        <CopySnippet
          label="app/globals.css"
          copyLabel="Copy stylesheet import"
          code={'@import "@tokenroll/juice/tailwind.css";'}
        />
        <p className="site-comp-install-note">
          No Tailwind? Import <code>@tokenroll/juice/styles.css</code> once in your entry file
          instead. Motion is built in — no provider needed.
        </p>
      </div>
    );
  };

  const renderArticle = (entry: EnrichedComponentEntry) => (
    <article className="site-comp-article">
      <header className="site-comp-header">
        <nav className="site-comp-breadcrumb" aria-label="Breadcrumb">
          <a href="#/components/overview" onClick={navLinkClick('overview')}>
            Components
          </a>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="site-comp-breadcrumb-current">{entry.pillarLabel}</span>
        </nav>

        <h1 className="site-comp-h1">{entry.title}</h1>
        <p className="site-comp-lead">{entry.block.summary}</p>

        <div className="site-import-chip">
          <code>{entry.importLine}</code>
          <CopyButton
            state={importCopy.state}
            onClick={() => void importCopy.copy(entry.importLine)}
            label="Copy import statement"
          />
        </div>
      </header>

      <section className="site-comp-section" aria-label="Example">
        <div className="site-stage-toolbar">
          <div className="site-underline-tabs" role="tablist" aria-label="Example view">
            {(
              [
                { id: 'preview', label: 'Preview' },
                { id: 'code', label: 'Code' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`example-tab-${tab.id}`}
                aria-selected={exampleTab === tab.id}
                aria-controls={`example-panel-${tab.id}`}
                tabIndex={exampleTab === tab.id ? 0 : -1}
                className="site-underline-tab"
                data-text={tab.label}
                data-active={exampleTab === tab.id ? 'true' : undefined}
                onClick={() => setExampleTab(tab.id)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                  e.preventDefault();
                  const next = exampleTab === 'preview' ? 'code' : 'preview';
                  setExampleTab(next);
                  document.getElementById(`example-tab-${next}`)?.focus();
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {exampleTab === 'preview' ? (
            <div className="site-stage-controls">
              <div className="site-seg site-seg-sm" role="radiogroup" aria-label="Surface">
                {(['slab', 'solid'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={fill === f}
                    className="site-seg-btn"
                    data-text={f === 'slab' ? 'Slab' : 'Solid'}
                    data-active={fill === f ? 'true' : undefined}
                    onClick={() => setFill(f)}
                  >
                    {f === 'slab' ? 'Slab' : 'Solid'}
                  </button>
                ))}
              </div>
              <div className="site-seg site-seg-sm" role="radiogroup" aria-label="Motion">
                {([true, false] as const).map((on) => (
                  <button
                    key={String(on)}
                    type="button"
                    role="radio"
                    aria-checked={animate === on}
                    className="site-seg-btn"
                    data-text={on ? 'Spring' : 'Static'}
                    data-active={animate === on ? 'true' : undefined}
                    onClick={() => setAnimate(on)}
                  >
                    {on ? 'Spring' : 'Static'}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="site-stage-controls">
              <div className="site-seg site-seg-sm" role="radiogroup" aria-label="Code language">
                {(
                  [
                    { id: 'react', label: 'React' },
                    { id: 'vue', label: 'Vue 3' },
                  ] as const
                ).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    role="radio"
                    aria-checked={exampleLang === lang.id}
                    className="site-seg-btn"
                    data-text={lang.label}
                    data-active={exampleLang === lang.id ? 'true' : undefined}
                    onClick={() => {
                      setExampleLang(lang.id);
                      codeCopy.reset();
                    }}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
              {exampleLang === 'react' && (
                <div className="site-seg site-seg-sm" role="radiogroup" aria-label="Imports for">
                  {INSTALL_MODES.map((mode) => {
                    const unavailable = mode.id === 'shadcn' && !hasShadcn;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="radio"
                        aria-checked={codeMode === mode.id}
                        disabled={unavailable}
                        title={unavailable ? 'Not in the shadcn registry yet' : `Imports for ${mode.label}`}
                        className="site-seg-btn"
                        data-text={mode.label}
                        data-active={codeMode === mode.id ? 'true' : undefined}
                        onClick={() => {
                          setInstallMode(mode.id);
                          codeCopy.reset();
                        }}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <SmoothStageFrame
          blockId={entry.block.id}
          hidden={exampleTab !== 'preview'}
          onClickCapture={syncSnapshotSoon}
          onPointerUpCapture={syncSnapshotSoon}
          onKeyUpCapture={syncSnapshotSoon}
        >
          {entry.block.render()}
        </SmoothStageFrame>

        {exampleTab === 'code' && (
          <div
            className="site-comp-code-frame"
            id="example-panel-code"
            role="tabpanel"
            aria-labelledby="example-tab-code"
          >
            <div className="site-comp-code-toolbar">
              <span className="site-comp-code-file">
                {exampleLang === 'vue' ? 'Example.vue' : 'example.tsx'}
              </span>
              <CopyButton
                state={codeCopy.state}
                onClick={() => void codeCopy.copy(exampleCode)}
                label={`Copy ${exampleLang === 'vue' ? 'Vue' : 'React'} example`}
              />
            </div>
            {exampleLang === 'vue' && !vueExample.supported && (
              <p className="site-comp-code-note">
                {entry.title} is React-only for now. The Vue package covers the core primitives and
                a subset of blocks.
              </p>
            )}
            <pre className="site-comp-code-pre">
              <HighlightedCode code={exampleCode} />
            </pre>
          </div>
        )}
      </section>

      <section className="site-comp-section" aria-labelledby="comp-install-heading">
        <h2 id="comp-install-heading" className="site-comp-h2">
          Installation
        </h2>
        <div className="site-underline-tabs" role="tablist" aria-label="Installation method">
          {INSTALL_MODES.map((mode, idx) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              id={`install-tab-${mode.id}`}
              aria-selected={installMode === mode.id}
              tabIndex={installMode === mode.id ? 0 : -1}
              className="site-underline-tab"
              data-text={mode.label}
              data-active={installMode === mode.id ? 'true' : undefined}
              onClick={() => setInstallMode(mode.id)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                e.preventDefault();
                const delta = e.key === 'ArrowRight' ? 1 : -1;
                const next = INSTALL_MODES[(idx + delta + INSTALL_MODES.length) % INSTALL_MODES.length]!;
                setInstallMode(next.id);
                document.getElementById(`install-tab-${next.id}`)?.focus();
              }}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" aria-labelledby={`install-tab-${installMode}`}>
          {renderInstallPane(entry)}
        </div>
      </section>

      {entry.block.agentActions.length > 0 && (
        <section className="site-comp-section" aria-labelledby="comp-agent-heading">
          <div className="site-comp-section-head">
            <h2 id="comp-agent-heading" className="site-comp-h2">
              Agent actions
            </h2>
            <code className="site-comp-agent-tag">id=&ldquo;{agentNodeId}&rdquo;</code>
          </div>
          <p className="site-comp-subnote">
            Tests and coding agents can drive this component through{' '}
            <code>window.__juiceAgent</code>. Run an action against the preview:
          </p>
          <div className="site-driver-chips">
            {entry.block.agentActions.map((act) => (
              <button
                key={act.label}
                type="button"
                className="site-driver-btn"
                onClick={() => runAgentAction(act.action, act.payload)}
              >
                <Play size={11} aria-hidden="true" />
                <span>{act.label}</span>
              </button>
            ))}
          </div>
          <pre className="site-json-box">
            {`// window.__juiceAgent.snapshot()["${agentNodeId}"].state\n${
              liveSnapshot ? JSON.stringify(liveSnapshot, null, 2) : '// No state reported yet'
            }`}
          </pre>
        </section>
      )}

      <nav className="site-comp-pager" aria-label="Component pagination">
        {prevEntry ? (
          <a
            href={`#/components/${prevEntry.block.id}`}
            className="site-comp-pager-card"
            onClick={navLinkClick(prevEntry.block.id)}
          >
            <span className="site-comp-pager-dir">
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Previous</span>
            </span>
            <span className="site-comp-pager-title">{prevEntry.title}</span>
          </a>
        ) : (
          <div />
        )}
        {nextEntry ? (
          <a
            href={`#/components/${nextEntry.block.id}`}
            className="site-comp-pager-card site-comp-pager-card-next"
            onClick={navLinkClick(nextEntry.block.id)}
          >
            <span className="site-comp-pager-dir">
              <span>Next</span>
              <ArrowRight size={13} aria-hidden="true" />
            </span>
            <span className="site-comp-pager-title">{nextEntry.title}</span>
          </a>
        ) : (
          <div />
        )}
      </nav>
    </article>
  );

  return (
    <div className="site-comp-shell">
      <div className="site-comp-mobile-bar">
        <button
          ref={mobileTriggerRef}
          type="button"
          className="site-comp-mobile-trigger"
          onClick={() => setMobileNavOpen(true)}
          aria-expanded={mobileNavOpen}
          aria-label="Open component list"
        >
          <PanelLeft size={16} aria-hidden="true" />
          <span className="site-comp-mobile-trigger-label">
            {isOverview ? 'All components' : (activeEntry?.title ?? 'Not found')}
          </span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>

        {activeEntry ? (
          <div className="site-comp-mobile-stepper">
            <button
              type="button"
              className="site-comp-mobile-step-btn"
              disabled={!prevEntry}
              onClick={() => prevEntry && onSelectView(prevEntry.block.id)}
              aria-label={prevEntry ? `Previous: ${prevEntry.title}` : 'No previous component'}
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              className="site-comp-mobile-step-btn"
              disabled={!nextEntry}
              onClick={() => nextEntry && onSelectView(nextEntry.block.id)}
              aria-label={nextEntry ? `Next: ${nextEntry.title}` : 'No next component'}
            >
              <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="site-comp-mobile-step-btn"
            onClick={onOpenSearch}
            aria-label="Search components"
          >
            <Search size={15} />
          </button>
        )}
      </div>

      {mobileNavOpen && (
        <div className="site-comp-mobile-backdrop" onClick={() => setMobileNavOpen(false)}>
          <aside
            className="site-comp-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Component list"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContents(true)}
          </aside>
        </div>
      )}

      <div className="site-comp-layout">
        <aside ref={sidebarRef} className="site-comp-sidebar" aria-label="Components">
          {renderSidebarContents(false)}
        </aside>

        <div className="site-comp-main">
          {isOverview
            ? renderOverview()
            : isNotFound
              ? <NotFoundState key={activeView} slug={activeView} />
              : activeEntry && renderArticle(activeEntry)}
        </div>
      </div>
    </div>
  );
}
