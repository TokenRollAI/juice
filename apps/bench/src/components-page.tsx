import { CategoryStrip } from './ui/category-strip.tsx';
import { patternHref, searchPatterns } from './pattern-data.ts';
import { usePageTitle, jumpToComponent } from './library.tsx';
import BlockView from './block-view.tsx';
import './library.css';
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { JuiceProvider, SegmentedControl, useJuice } from '@tokenroll/juice';
import { Boundary } from './ui/boundary.tsx';
import { AnimatePresence, useInView } from 'motion/react';
import { Drawer } from './ui/panel.tsx';
import { ComponentDetail } from './component-detail.tsx';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  LayoutGrid,
  PanelLeft,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMPONENT_COUNT,
  buildVueExampleCode,
  ORDERED_COMPONENTS,
  resolveComponentView,
  findComponentEntry,
  PILLAR_GROUPS,
  searchComponents,
  type ComponentPillarId,
  type ComponentViewTarget,
  type EnrichedComponentEntry,
} from './component-meta.ts';

const GET_STARTED_LINKS = [
  { href: '#/docs', label: 'Introduction' },
  { href: '#/docs/choosing-components', label: 'Choosing components' },
  { href: '#/docs/installation', label: 'Installation' },
  { href: '#/docs/cli-registry', label: 'shadcn & CLI' },
] as const;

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
            <div style={{ font: 'var(--juice-type-heading)', letterSpacing: '-0.025em' }}>Archive project?</div>
            <div style={{ font: 'var(--juice-type-compact)', color: 'var(--juice-soft)' }}>
              This moves the project out of your active workspace. You can restore it anytime.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <span className="j-btn" data-size="sm" data-variant="ghost">
                Cancel
              </span>
              <span className="j-btn" data-size="sm" data-variant="primary">
                Confirm Archive
              </span>
            </div>
          </div>
        </div>
      );
    case 'alert-dialog-kit':
      return (
        <div className="site-thumb-overlay-frame">
          <div className="j-slab site-thumb-dialog">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                font: 'var(--juice-type-heading)',
                letterSpacing: '-0.02em',
              }}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--juice-danger-tint)',
                  color: 'var(--juice-danger-ink)',
                }}
              >
                <AlertTriangle size={14} />
              </span>
              <span>Revoke API token?</span>
            </div>
            <div style={{ font: 'var(--juice-type-compact)', color: 'var(--juice-soft)' }}>
              Active workers using <code style={{ fontFamily: 'var(--juice-font-mono)' }}>tok_live_8f2a</code> will stop
              immediately.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <span className="j-btn" data-size="sm" data-variant="secondary">
                Cancel
              </span>
              <span className="j-btn" data-size="sm" data-variant="danger">
                Revoke token
              </span>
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
              <span style={{ font: 'var(--juice-type-heading)' }}>Rollback release</span>
              <span className="j-badge" data-tone="warn">
                v2.3.9
              </span>
            </div>
            <div style={{ font: 'var(--juice-type-compact)', color: 'var(--juice-soft)' }}>
              Restore traffic to the last verified deployment across 14 edge regions.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <span className="j-btn" data-size="sm" data-variant="ghost">
                Close
              </span>
              <span className="j-btn" data-size="sm" data-variant="signal">
                Promote v2.3.9
              </span>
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
            <span className="j-btn" data-size="sm" data-variant="secondary">
              Block actions ▾
            </span>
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
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, font: 'var(--juice-type-item)' }}>
                <SlidersHorizontal size={13} /> Inspector
              </span>
              <span className="j-badge" data-tone="signal">
                Live
              </span>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' }}
              >
                <span>Corner radius</span>
                <span style={{ fontFamily: 'var(--juice-font-mono)', color: 'var(--fill-on)' }}>14px</span>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: 'var(--juice-w12)', overflow: 'hidden' }}>
                <div style={{ width: '68%', height: '100%', background: 'var(--juice-control-active)' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', font: 'var(--juice-type-label)' }}>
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

function isPlainLeftClick(e: ReactMouseEvent) {
  return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
}

/** Keep animated blocks and agent registrations out of offscreen gallery rows. */
function LiveThumbnail({ entry }: { entry: EnrichedComponentEntry }) {
  const { theme, fill } = useJuice();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (records) => {
        setVisible(records.some((r) => r.isIntersecting));
      },
      { rootMargin: '240px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const customThumb = visible ? renderContainedOverlayThumb(entry.block.id) : null;

  return (
    <div ref={ref} className="site-thumb" aria-hidden="true" inert>
      {visible ? (
        <div className="site-thumb-scale enter">
          <JuiceProvider theme={theme} fill={fill} animate={false}>
            {customThumb ?? <BlockView block={entry.block} />}
          </JuiceProvider>
        </div>
      ) : null}
    </div>
  );
}

// Avoid running 120 offscreen demos. Keep a live example after a person
// touches it, and reserve the measured height of untouched examples on scroll.
function InteractiveExample({ entry }: { entry: EnrichedComponentEntry }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: '600px 0px' });
  const [used, keep] = useState(false);
  const mounted = visible || used;
  const height = useRef<number | undefined>(undefined);
  useEffect(() => {
    const stage = ref.current;
    if (!stage || !mounted || typeof ResizeObserver === 'undefined') return;
    const resize = new ResizeObserver(([record]) => {
      const next = record?.borderBoxSize[0]?.blockSize;
      if (next) height.current = next;
    });
    resize.observe(stage, { box: 'border-box' });
    return () => resize.disconnect();
  }, [mounted]);
  return (
    <div
      ref={ref}
      role="group"
      aria-label={entry.title + ' preview'}
      className="site-live-example"
      style={{ height: !mounted ? height.current : undefined }}
      onFocusCapture={() => keep(true)}
      onPointerDownCapture={() => keep(true)}
    >
      {mounted && (
        <div className="site-comp-stage-canvas enter">
          <JuiceProvider>
            <Boundary><BlockView block={entry.block} /></Boundary>
          </JuiceProvider>
        </div>
      )}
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
          Nothing on this site is called <code>{slug}</code>. It may have been renamed — search below or browse the full
          list.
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
  vue = false,
  onSelectView,
  prompt,
  onOpenSearch,
}: {
  activeView: ComponentViewTarget;
  vue?: boolean;
  onSelectView: (target: ComponentViewTarget) => void;
  prompt: string;
  onOpenSearch: () => void;
}) {
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [gallery, setGallery] = useState<'browse' | 'live'>('browse');
  const live = gallery === 'live';
  const [overviewPillar, setOverviewPillar] = useState<'all' | ComponentPillarId>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarRef = useRef<HTMLElement | null>(null);

  const isOverview = activeView === 'overview';
  const activeEntry = useMemo(() => (isOverview ? null : findComponentEntry(activeView)), [activeView, isOverview]);
  const isNotFound = !isOverview && !activeEntry;
  const index = activeEntry ? ORDERED_COMPONENTS.indexOf(activeEntry) : -1;
  const prevEntry = ORDERED_COMPONENTS[index - 1];
  const nextEntry = ORDERED_COMPONENTS[index + 1];

  useEffect(() => {
    const container = sidebarRef.current;
    const active = container?.querySelector<HTMLElement>('[data-sidebar-active="true"]');
    const scroll = active?.closest<HTMLElement>('.site-comp-sidebar-scroll');
    if (active && scroll) {
      const delta = active.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
      if (delta < 0 || delta + active.offsetHeight > scroll.clientHeight) scroll.scrollTop += delta - 60;
    }
  }, [activeView]);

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

  const matchingPatterns = sidebarQuery.trim() ? searchPatterns(sidebarQuery) : [];
  const showPatterns = matchingPatterns.length > 0 && overviewPillar === 'all';
  const totalFilteredCount = overviewGroups.reduce((sum, group) => sum + group.entries.length, 0);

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
              onChange={(e) => {
                setSidebarQuery(e.target.value);
                setOverviewPillar('all');
              }}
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
        </div>

        <div className="site-comp-sidebar-scroll">
          {!isFiltering && (
            <div className="site-comp-nav-group">
              <div className="site-comp-nav-heading">Get started</div>
              <ul className="site-comp-nav-list">
                {GET_STARTED_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="site-comp-nav-link" onClick={() => setMobileNavOpen(false)}>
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

          {matchingPatterns.length > 0 && (
            <div className="site-comp-nav-group">
              <div className="site-comp-nav-heading">Patterns</div>
              <ul className="site-comp-nav-list">
                {matchingPatterns.map((item) => (
                  <li key={item.id}>
                    <a
                      className="site-comp-nav-link"
                      href={patternHref(item, sidebarQuery)}
                      onClick={() => setMobileNavOpen(false)}
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {filteredPillars.length > 0
            ? filteredPillars.map((group) => (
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
            : !matchingPatterns.length && (
                <div className="site-comp-sidebar-empty">
                  <p>No components match &ldquo;{sidebarQuery}&rdquo;.</p>
                  <button type="button" className="site-comp-sidebar-reset" onClick={() => setSidebarQuery('')}>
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
            {totalFilteredCount !== COMPONENT_COUNT
              ? `${totalFilteredCount} of ${COMPONENT_COUNT}`
              : `${COMPONENT_COUNT} components`}
          </span>
          <SegmentedControl
            className="site-gallery-mode"
            role="group"
            aria-label="Gallery mode"
            value={gallery}
            onChange={setGallery}
            options={[
              { value: 'browse', label: 'Browse' },
              { value: 'live', label: 'Try live' },
            ]}
          />
        </div>
        <p key={gallery} className="site-comp-lead enter">
          {live
            ? 'Interact with each example here. Open its title for code and agent actions.'
            : 'Try a component, copy its code, or take the example into your AI editor.'}
        </p>

        <CategoryStrip active={overviewPillar}>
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
        </CategoryStrip>
      </header>

      {showPatterns && (
        <section className="site-comp-overview-group">
          <h2 className="site-comp-overview-h2">Patterns</h2>
          <div className="site-api-block-grid">
            {matchingPatterns.map((item) => (
              <a key={item.id} className="site-api-block-btn" href={patternHref(item, sidebarQuery)}>
                <div className="site-api-block-text">
                  <div className="site-api-block-name">{item.title}</div>
                  <div className="site-api-block-desc">{item.components.join(' · ')}</div>
                </div>
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      )}
      {overviewGroups.length > 0 ? (
        <div className="site-comp-overview-sections">
          {overviewGroups.map((group) => (
            <section key={group.id} className="site-comp-overview-group" aria-labelledby={`cat-${group.id}`}>
              <div className="site-comp-overview-group-head">
                <h2 id={`cat-${group.id}`} className="site-comp-overview-h2">
                  {group.label}
                  <span className="site-comp-overview-count">{group.entries.length}</span>
                </h2>
                <p className="site-comp-overview-sub">{group.description}</p>
              </div>

              <div className="site-gallery" data-mode={gallery} key={gallery}>
                {group.entries.map((entry) => (
                  <div key={entry.block.id} className="site-gallery-tile enter">
                    {live ? <InteractiveExample entry={entry} /> : <LiveThumbnail entry={entry} />}
                    <div className="site-gallery-meta">
                      <a
                        href={`#/components/${entry.block.id}`}
                        className="site-gallery-link"
                        onClick={navLinkClick(entry.block.id)}
                      >
                        {entry.title}
                        {live && <ArrowUpRight size={16} aria-hidden="true" />}
                      </a>
                      <span className="site-gallery-desc">{entry.block.caption}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        !showPatterns && (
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
        )
      )}
    </article>
  );

  return (
    <div className="site-comp-shell">
      <div className="site-comp-mobile-bar">
        <button
          type="button"
          className="site-comp-mobile-trigger"
          aria-haspopup="dialog"
          onClick={() => setMobileNavOpen(true)}
          aria-expanded={mobileNavOpen}
          aria-label={(isOverview ? 'All components' : (activeEntry?.title ?? 'Not found')) + ', open component list'}
        >
          <PanelLeft size={16} aria-hidden="true" />
          <span className="site-comp-mobile-trigger-label">
            {isOverview ? 'All components' : (activeEntry?.title ?? 'Not found')}
          </span>
          <ChevronDown className="j-reveal-arrow" size={14} aria-hidden="true" />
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

      <AnimatePresence>
        {mobileNavOpen && (
          <Drawer heading="Components" side="left" close={() => setMobileNavOpen(false)}>
            <div className="mobile-choices">{renderSidebarContents(true)}</div>
          </Drawer>
        )}
      </AnimatePresence>

      <div className="site-comp-layout">
        <aside ref={sidebarRef} className="site-comp-sidebar" aria-label="Components">
          {renderSidebarContents(false)}
        </aside>

        <div className="site-comp-main">
          {isOverview ? (
            renderOverview()
          ) : isNotFound ? (
            <NotFoundState key={activeView} slug={activeView} />
          ) : (
            activeEntry && <ComponentDetail entry={activeEntry} prompt={prompt} usingVue={vue} key={activeEntry.block.id} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function ComponentsRoute({
  path,
  prompt,
  search,
}: {
  path: string;
  prompt: string;
  search: () => void;
}) {
  const [base = '', query] = path.split('?');
  const segment = base.split('/')[1];
  let slug = segment ?? new URLSearchParams(query).get('inspect');
  if (segment) {
    try {
      slug = decodeURIComponent(segment);
    } catch {
      slug = segment;
    }
  }
  const component = resolveComponentView(slug);
  const title =
    component === 'overview' ? 'Components' : (findComponentEntry(component)?.title ?? 'Component not found');
  const entry = findComponentEntry(component);
  const vue = new URLSearchParams(query).get('framework') === 'vue' && !!entry && buildVueExampleCode(entry).supported;
  usePageTitle('#/components/' + encodeURIComponent(component) + (vue ? '?framework=vue' : ''), title + (vue ? ' · Vue 3' : ''));
  return <ComponentsPage activeView={component} vue={vue} onSelectView={jumpToComponent} onOpenSearch={search} prompt={prompt} />;
}
