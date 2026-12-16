import { CategoryStrip } from './ui/category-strip.tsx';
import { patternHref, searchPatterns } from './pattern-data.ts';
import { usePageTitle } from './library.tsx';
import BlockView from './block-view.tsx';
import './library.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Badge, Button, EmptyState, IconButton, JuiceProvider, Kbd, Link, SegmentedControl, Switch, Tag, TextField, useJuice,
} from '@tokenroll/juice';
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
} from 'lucide-react';
import {
  COMPONENT_COUNT,
  buildVueExampleCode,
  componentHref,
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
              <Button size="sm" variant="ghost">Cancel</Button>
              <Button size="sm" variant="primary">Confirm Archive</Button>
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
              <Button size="sm" variant="secondary">Cancel</Button>
              <Button size="sm" variant="danger">Revoke token</Button>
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
              <Badge tone="warn">v2.3.9</Badge>
            </div>
            <div style={{ font: 'var(--juice-type-compact)', color: 'var(--juice-soft)' }}>
              Restore traffic to the last verified deployment across 14 edge regions.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <Button size="sm" variant="ghost">Close</Button>
              <Button size="sm" variant="signal">Promote v2.3.9</Button>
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
              <Kbd>⌘D</Kbd>
            </div>
            <div className="j-menu-item">
              <span>Copy CSS selector</span>
              <Kbd>⌘C</Kbd>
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
              <Kbd>⌫</Kbd>
            </div>
          </div>
        </div>
      );
    case 'dropdown-menu-kit':
      return (
        <div className="site-thumb-dropdown-frame">
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: 248 }}>
            <Button size="sm" variant="secondary">Block actions ▾</Button>
          </div>
          <div className="j-floating-pop j-menu-list site-thumb-menu">
            <div className="j-menu-item">
              <span>Show Grid Guides</span>
              <Check size={13} style={{ color: 'var(--juice-signal-ink)' }} />
            </div>
            <div className="j-menu-item" data-highlighted="true">
              <span>Duplicate</span>
              <Kbd>⌘D</Kbd>
            </div>
            <div className="j-menu-item">
              <span>Copy Link</span>
              <Kbd>⌘L</Kbd>
            </div>
            <div className="j-menu-item" data-tone="danger">
              <span>Delete Block</span>
              <Kbd>⌫</Kbd>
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
              <Badge tone="signal">Live</Badge>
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
                <Switch defaultChecked aria-label="Snap to grid" />
              </div>
            </div>
          </div>
        </div>
      );
    default:
      return null;
  }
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
function InteractiveExample({ entry, returning }: { entry: EnrichedComponentEntry; returning: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: '600px 0px' });
  // Render the return destination before restoring the position of its title.
  const [used, keep] = useState(returning);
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
          <code>{slug}</code> may have been renamed. Search for another name or browse the full list.
        </p>
        <TextField
          wrapperClassName="site-notfound-search"
          prefix={<Search size={15} aria-hidden="true" />}
          type="search"
          value={query}
          autoFocus
          clearable
          clearLabel="Clear search"
          onChange={setQuery}
          aria-label="Search components"
          placeholder="Search components…"
        />
        {results.length > 0 ? (
          <ul className="site-notfound-results">
            {results.map((entry) => (
              <li key={entry.block.id}>
                <Link variant="quiet" href={componentHref(entry, query)}>
                  <span>{entry.title}</span>
                  <span className="site-notfound-cat">{entry.pillarLabel}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState variant="inline" role="status" title="No matching components" />
        )}
        <Link variant="quiet" href="#/components/overview" className="site-text-link">
          <LayoutGrid size={14} aria-hidden="true" />
          <span>All {COMPONENT_COUNT} components</span>
        </Link>
      </div>
    </article>
  );
}

type OverviewMode = 'browse' | 'live';
type OverviewCategory = 'all' | ComponentPillarId;
type GalleryPosition = { href: string; id: string; top: number; query: string };

function overviewHref(mode: OverviewMode, category: OverviewCategory) {
  const params = new URLSearchParams();
  if (mode === 'live') params.set('mode', mode);
  if (category !== 'all') params.set('category', category);
  return '#/components/overview' + (params.size ? '?' + params.toString() : '');
}

export function ComponentsPage({
  activeView,
  gallery = 'browse',
  overviewPillar = 'all',
  vue = false,
  prompt,
  onOpenSearch,
}: {
  activeView: ComponentViewTarget;
  gallery?: OverviewMode;
  overviewPillar?: OverviewCategory;
  vue?: boolean;
  prompt: string;
  onOpenSearch: () => void;
}) {
  const [sidebarQuery, setSidebarQuery] = useState('');
  const live = gallery === 'live';
  const setGallery = (mode: OverviewMode) => { location.hash = overviewHref(mode, overviewPillar); };
  function setOverviewPillar(category: OverviewCategory) {
    if (activeView === 'overview' && category !== overviewPillar) location.hash = overviewHref(gallery, category);
  }
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [returnTile, setReturnTile] = useState<GalleryPosition>();
  const previousView = useRef(activeView);

  const sidebarRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const drawerFilterRef = useRef<HTMLInputElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const allCategories = useRef<HTMLButtonElement>(null);

  const isOverview = activeView === 'overview';
  const activeEntry = useMemo(() => (isOverview ? null : findComponentEntry(activeView)), [activeView, isOverview]);
  const isNotFound = !isOverview && !activeEntry;
  const index = activeEntry ? ORDERED_COMPONENTS.indexOf(activeEntry) : -1;
  const prevEntry = ORDERED_COMPONENTS[index - 1];
  const nextEntry = ORDERED_COMPONENTS[index + 1];

  // The shell starts new pages at the top. On the way back, keep the tile
  // the reader opened at the same height, even if a preview changed size.
  useLayoutEffect(() => {
    const from = previousView.current;
    previousView.current = activeView;
    if (!isOverview || from === 'overview' || !returnTile) return;
    setReturnTile(undefined);
    if (returnTile.query !== sidebarQuery || location.hash !== returnTile.href) return;
    const link = document.getElementById('catalog-' + returnTile.id);
    if (!link) return;
    link.focus({ preventScroll: true });
    window.scrollBy({ top: link.getBoundingClientRect().top - returnTile.top, behavior: 'instant' });
  }, [activeView, isOverview, returnTile, sidebarQuery]);

  useEffect(() => {
    const container = mobileNavOpen ? drawerRef.current : sidebarRef.current;
    const active = container?.querySelector<HTMLElement>('[aria-current="page"]');
    const scroll = active?.closest<HTMLElement>('.site-comp-sidebar-scroll');
    if (active && scroll) {
      const delta = active.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
      if (delta < 0 || delta + active.offsetHeight > scroll.clientHeight) scroll.scrollTop += delta - 60;
    }
  }, [activeView, mobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const desktop = matchMedia('(min-width: 961px)');
    const close = () => setMobileNavOpen(false);
    desktop.addEventListener('change', close);
    window.addEventListener('hashchange', close);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('hashchange', close);
    };
  }, [mobileNavOpen]);

  function filter(query: string) {
    setSidebarQuery(query);
    // Typing inside the sheet must not navigate or change its focus return point.
    if (!mobileNavOpen) setOverviewPillar('all');
    const container = mobileNavOpen ? drawerRef.current : sidebarRef.current;
    container?.querySelector('.site-comp-sidebar-scroll')?.scrollTo(0, 0);
  }

  function clearFilters() {
    filter('');
    const input = mobileNavOpen ? drawerFilterRef.current : filterRef.current;
    (input?.getClientRects().length ? input : mobileTrigger.current)?.focus({ preventScroll: true });
  }

  const categories = useMemo(() => {
    const q = sidebarQuery.trim();
    if (!q) return PILLAR_GROUPS;
    const hits = new Set(searchComponents(q).map((e) => e.block.id));
    return PILLAR_GROUPS.map((group) => ({
      ...group,
      entries: group.entries.filter((entry) => hits.has(entry.block.id)),
    }));
  }, [sidebarQuery]);

  const filteredPillars = categories.filter((group) => group.entries.length > 0);
  const overviewGroups = filteredPillars.filter((g) => overviewPillar === 'all' || g.id === overviewPillar);
  const matchCount = filteredPillars.reduce((sum, group) => sum + group.entries.length, 0);

  const matchingPatterns = sidebarQuery.trim() ? searchPatterns(sidebarQuery) : [];
  const showPatterns = matchingPatterns.length > 0 && overviewPillar === 'all';
  const totalFilteredCount = overviewGroups.reduce((sum, group) => sum + group.entries.length, 0);
  const otherMatches = !totalFilteredCount && (matchCount > 0 || matchingPatterns.length > 0);

  const linkTo = (entry: EnrichedComponentEntry) => componentHref(entry, sidebarQuery, vue);

  const renderSidebarContents = (isMobileDrawer: boolean) => {
    const isFiltering = sidebarQuery.trim().length > 0;
    return (
      <>
        <div className="site-comp-sidebar-top">
          <TextField
            ref={isMobileDrawer ? drawerFilterRef : filterRef}
            wrapperClassName="site-comp-filter-box"
            prefix={<Search size={14} aria-hidden="true" />}
            value={sidebarQuery}
            onChange={filter}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || event.nativeEvent.isComposing || !sidebarQuery) return;
              event.preventDefault();
              event.stopPropagation();
              filter('');
            }}
            placeholder={`Filter ${COMPONENT_COUNT} components`}
            aria-label="Filter components"
            clearable
            clearLabel="Clear filter"
          />
        </div>

        <div className="site-comp-sidebar-scroll">
          {!isFiltering && (
            <div className="site-comp-nav-group">
              <div className="site-comp-nav-heading">Get started</div>
              <ul className="site-comp-nav-list">
                {GET_STARTED_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link variant="quiet" href={item.href} className="site-comp-nav-link" onClick={() => setMobileNavOpen(false)}>
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    variant="quiet"
                    href="#/components/overview"
                    className="site-comp-nav-link"
                    data-active={isOverview ? 'true' : undefined}
                    aria-current={isOverview ? 'page' : undefined}
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <span>All components</span>
                    <span className="site-comp-nav-count">{COMPONENT_COUNT}</span>
                  </Link>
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
                    <Link
                      variant="quiet"
                      className="site-comp-nav-link"
                      href={patternHref(item, sidebarQuery)}
                      onClick={() => setMobileNavOpen(false)}
                    >
                      {item.title}
                    </Link>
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
                          <Link
                            variant="quiet"
                            href={linkTo(entry)}
                            className="site-comp-nav-link"
                            data-active={active ? 'true' : undefined}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => setMobileNavOpen(false)}
                          >
                            {entry.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            : !matchingPatterns.length && (
                <EmptyState
                  variant="inline"
                  className="site-comp-sidebar-empty"
                  role="status"
                  title="No matching components"
                  actions={<Button size="sm" variant="secondary" onClick={clearFilters}>Clear filter</Button>}
                />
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
          <Badge className="site-count-pill" role="status">
            {totalFilteredCount !== COMPONENT_COUNT
              ? `${totalFilteredCount} of ${COMPONENT_COUNT}`
              : `${COMPONENT_COUNT} components`}
          </Badge>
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
        {sidebarQuery.trim() && (
          <Tag className="site-mobile-query" removeLabel="Clear filter" onRemove={clearFilters}>
            {sidebarQuery.trim()}
          </Tag>
        )}

        {(matchCount > 0 || overviewPillar !== 'all') && (
          <CategoryStrip active={overviewPillar}>
            <Button
              ref={allCategories}
              size="sm"
              variant="outline"
              className="site-category-pill"
              pressed={overviewPillar === 'all'}
              onClick={() => setOverviewPillar('all')}
            >
              <span>All</span>
              <span className="site-category-count">{matchCount}</span>
            </Button>
            {categories.map((group) => (group.entries.length > 0 || group.id === overviewPillar) && (
              <Button
                key={group.id}
                size="sm"
                variant="outline"
                className="site-category-pill"
                pressed={overviewPillar === group.id}
                onClick={() => setOverviewPillar(group.id)}
              >
                <span>{group.label}</span>
                <span className="site-category-count">{group.entries.length}</span>
              </Button>
            ))}
          </CategoryStrip>
        )}
      </header>

      {showPatterns && (
        <section className="site-comp-overview-group">
          <h2 className="site-comp-overview-h2">Patterns</h2>
          <div className="site-api-block-grid">
            {matchingPatterns.map((item) => (
              <Link variant="quiet" key={item.id} className="site-api-block-btn" href={patternHref(item, sidebarQuery)}>
                <div className="site-api-block-text">
                  <div className="site-api-block-name">{item.title}</div>
                  <div className="site-api-block-desc">{item.components.join(' · ')}</div>
                </div>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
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
                  <Badge className="site-comp-overview-count">{group.entries.length}</Badge>
                </h2>
                <p className="site-comp-overview-sub">{group.description}</p>
              </div>

              <div className="site-gallery" data-mode={gallery} key={gallery}>
                {group.entries.map((entry) => (
                  <div key={entry.block.id} className="site-gallery-tile enter">
                    {live ? (
                      <InteractiveExample entry={entry} returning={returnTile?.id === entry.block.id} />
                    ) : <LiveThumbnail entry={entry} />}
                    <div className="site-gallery-meta">
                      <Link
                        variant="quiet"
                        id={'catalog-' + entry.block.id}
                        href={linkTo(entry)}
                        className="site-gallery-link"
                        onClick={(event) => {
                          if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                          const link = event.currentTarget;
                          setReturnTile({
                            href: overviewHref(gallery, overviewPillar),
                            id: entry.block.id,
                            top: link.getBoundingClientRect().top,
                            query: sidebarQuery,
                          });
                        }}
                      >
                        {entry.title}
                        {live && <ArrowUpRight size={16} aria-hidden="true" />}
                      </Link>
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
          <EmptyState
            title={otherMatches ? 'No matches in this category' : <>No components match &ldquo;{sidebarQuery}&rdquo;</>}
            description={otherMatches ? undefined : 'Try a task word like “date”, “upload” or “approve”.'}
            actions={otherMatches ? (
              <Button onClick={() => {
                setOverviewPillar('all');
                allCategories.current?.focus();
              }}>
                Show all matches
              </Button>
            ) : <Button onClick={clearFilters}>Clear filters</Button>}
          />
        )
      )}
    </article>
  );

  return (
    <div className="site-comp-shell">
      <div className="site-comp-mobile-bar">
        <Button
          ref={mobileTrigger}
          variant="secondary"
          size="sm"
          className="site-comp-mobile-trigger"
          aria-haspopup="dialog"
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            setMobileNavOpen(true);
          }}
          aria-expanded={mobileNavOpen}
          aria-label={(isOverview ? 'All components' : (activeEntry?.title ?? 'Not found')) + ', open component list'}
        >
          <PanelLeft size={16} aria-hidden="true" />
          <span className="site-comp-mobile-trigger-label">
            {isOverview ? 'All components' : (activeEntry?.title ?? 'Not found')}
          </span>
          <ChevronDown className="j-reveal-arrow" size={14} aria-hidden="true" />
        </Button>

        {activeEntry ? (
          <div className="site-comp-mobile-stepper">
            <IconButton
              size="md"
              disabled={!prevEntry}
              onClick={() => { if (prevEntry) location.hash = linkTo(prevEntry); }}
              label={prevEntry ? `Previous: ${prevEntry.title}` : 'No previous component'}
            >
              <ArrowLeft size={15} />
            </IconButton>
            <IconButton
              size="md"
              disabled={!nextEntry}
              onClick={() => { if (nextEntry) location.hash = linkTo(nextEntry); }}
              label={nextEntry ? `Next: ${nextEntry.title}` : 'No next component'}
            >
              <ArrowRight size={15} />
            </IconButton>
          </div>
        ) : (
          <IconButton size="md" onClick={onOpenSearch} label="Search components">
            <Search size={15} />
          </IconButton>
        )}
      </div>

      <AnimatePresence>
        {mobileNavOpen && (
          <Drawer heading="Components" side="left" close={() => setMobileNavOpen(false)}>
            <div className="mobile-choices" ref={drawerRef}>{renderSidebarContents(true)}</div>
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
            activeEntry && (
              <ComponentDetail
                key={activeEntry.block.id}
                entry={activeEntry}
                prompt={prompt}
                usingVue={vue}
                overviewHref={returnTile?.href}
              />
            )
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
  const params = new URLSearchParams(query);
  const vue = params.get('framework') === 'vue' && !!entry && buildVueExampleCode(entry).supported;
  const mode = params.get('mode') === 'live' ? 'live' : 'browse';
  const category = PILLAR_GROUPS.find(group => group.id === params.get('category'))?.id ?? 'all';
  const href = component === 'overview' ? overviewHref(mode, category)
    : '#/components/' + encodeURIComponent(component) + (vue ? '?framework=vue' : '');
  usePageTitle(href, title + (vue ? ' · Vue 3' : ''));
  return <ComponentsPage activeView={component} vue={vue} gallery={mode} overviewPillar={category}
    onOpenSearch={search} prompt={prompt} />;
}
