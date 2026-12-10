"use client";
/**
 * Juice Core Website Navigation, Layout, Calendar & Input Blocks
 *
 * Components:
 * 1. SiteHeader          (id='site-header')
 * 2. SiteFooter          (id='site-footer')
 * 3. CalendarRangePicker (id='calendar-range-picker')
 * 4. MultiSelect         (id='multi-select')
 * 5. StepWizard          (id='step-wizard')
 * 6. Carousel            (id='carousel')
 *
 * Zero direct `motion/react` imports — always uses `useJuiceMotion()` from `./behaviors.tsx`
 */

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type ReactNode,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { clsx } from 'clsx';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Mail,
  Menu,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  useControllableState,
  useIsomorphicLayoutEffect,
  useJuice,
  useJuiceAgentNode,
  useJuiceMotion,
  useRovingFocus,
} from './behaviors.tsx';
import { JuicePortal } from './components-composable.tsx';
import { useFloatingPosition } from './components-portal-floating.tsx';
import { Badge } from './components.tsx';

// ---------------------------------------------------------------------------
// 1. SiteHeader (Tactile Responsive Website Navbar)
// ---------------------------------------------------------------------------

export type SiteHeaderLink = {
  id: string;
  label: string;
  href?: string;
  description?: string;
  badge?: string;
};

export type SiteHeaderProps = {
  id?: string;
  brand?: string;
  brandTag?: string;
  links?: readonly SiteHeaderLink[];
  activeLink?: string;
  defaultActiveLink?: string;
  ctaLabel?: string;
  searchPlaceholder?: string;
  /** 'preview' renders the navbar with a grounded route preview strip; 'bar' renders only the production header bar + overlays. */
  mode?: 'preview' | 'bar';
  fullWidth?: boolean;
  className?: string;
  onNavigate?: (linkId: string, link: SiteHeaderLink) => void;
  onSearchOpen?: (open: boolean) => void;
  onCtaClick?: () => void;
};

const DEFAULT_HEADER_LINKS: readonly SiteHeaderLink[] = [
  { id: 'studio', label: 'Studio', href: '#studio', description: 'Live token bench and tactile presets' },
  { id: 'blocks', label: 'Blocks', href: '#blocks', description: 'Navigation, calendar, and input kits', badge: '6' },
  { id: 'pricing', label: 'Pricing', href: '#pricing', description: 'Team seats and workspace quotas' },
  { id: 'docs', label: 'Docs', href: '#docs', description: 'API contracts, accessibility, and themes' },
];

export function SiteHeader({
  id = 'site-header',
  brand = 'Kestrel',
  brandTag = 'v2.4',
  links = DEFAULT_HEADER_LINKS,
  activeLink: controlledActiveLink,
  defaultActiveLink,
  ctaLabel = 'Deploy',
  searchPlaceholder = 'Jump to route or section…',
  mode = 'preview',
  fullWidth = false,
  className,
  onNavigate,
  onSearchOpen,
  onCtaClick,
}: SiteHeaderProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const navUid = useId();
  const drawerId = `${navUid}-drawer`;
  const searchPanelId = `${navUid}-search`;

  const fallbackFirst = links[0]?.id ?? 'studio';
  const [activeLink, setActiveLink] = useControllableState<string>({
    value: controlledActiveLink,
    defaultValue: defaultActiveLink ?? fallbackFirst,
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);
  const [ctaDone, setCtaDone] = useState(false);

  const navBtnRefs = useRef(new Map<string, HTMLButtonElement>());
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (menuOpen) {
      const drawer = drawerRef.current;
      (drawer?.querySelector<HTMLButtonElement>('[aria-current]') ?? drawer?.querySelector('button') ?? drawer)?.focus();
    }
  }, [menuOpen]);
  const searchChipRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const ctaTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (ctaTimerRef.current !== null) window.clearTimeout(ctaTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const linkIds = useMemo(() => links.map((l) => l.id), [links]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return links;
    return links.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q),
    );
  }, [links, searchQuery]);

  const navigate = useCallback(
    (linkId: string) => {
      const target = links.find((l) => l.id === linkId);
      if (!target) return;
      if (linkId !== activeLink) {
        playSound('tap');
        setActiveLink(linkId);
      } else {
        playSound('tick');
      }
      if (menuOpen) menuBtnRef.current?.focus();
      if (searchOpen) searchChipRef.current?.focus();
      setMenuOpen(false);
      setSearchOpen(false);
      setSearchQuery('');
      onNavigate?.(linkId, target);
    },
    [activeLink, links, menuOpen, onNavigate, playSound, searchOpen, setActiveLink],
  );

  const { onKeyDown: onNavKeyDown } = useRovingFocus({
    items: linkIds,
    active: activeLink,
    onSelect: (nextId) => {
      navBtnRefs.current.get(nextId)?.focus();
      navigate(nextId);
    },
    orientation: 'horizontal',
  });

  const toggleMenu = useCallback(() => {
    setMenuOpen(!menuOpen);
    playSound(menuOpen ? 'tap' : 'pop');
    if (!menuOpen) setSearchOpen(false);
  }, [menuOpen, playSound]);

  const toggleSearch = useCallback((force?: boolean) => {
    const next = force ?? !searchOpen;
    setSearchOpen(next);
    playSound(next ? 'pop' : 'tap');
    if (next) {
      setMenuOpen(false);
      setSearchIndex(0);
    } else {
      setSearchQuery('');
    }
    onSearchOpen?.(next);
  }, [onSearchOpen, playSound, searchOpen]);

  const triggerCta = useCallback(() => {
    playSound('paid');
    setCtaDone(true);
    onCtaClick?.();
    if (ctaTimerRef.current !== null) window.clearTimeout(ctaTimerRef.current);
    ctaTimerRef.current = window.setTimeout(() => {
      setCtaDone(false);
      ctaTimerRef.current = null;
    }, 1400);
  }, [onCtaClick, playSound]);

  useJuiceAgentNode(
    id,
    'SiteHeader',
    { activeLink, menuOpen, searchOpen, searchQuery, ctaTriggered: ctaDone },
    {
      navigate: (linkId?: string) => {
        if (typeof linkId === 'string') navigate(linkId);
      },
      toggleMenu,
      openMenu: () => {
        setSearchOpen(false);
        setMenuOpen(true);
        playSound('pop');
      },
      closeMenu: () => {
        if (menuOpen) menuBtnRef.current?.focus();
        setMenuOpen(false);
        playSound('tap');
      },
      toggleSearch: () => toggleSearch(),
      triggerCta,
    },
  );

  const activeObj = links.find((l) => l.id === activeLink) ?? links[0];
  const Presence = jm.adapter.AnimatePresence;
  const MotionDiv = jm.adapter.div;

  const searchContent = (
    <div
      id={searchPanelId}
      className="j-hdr-panel"
      role="region"
      aria-label="Quick navigation search"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          toggleSearch(false);
          searchChipRef.current?.focus();
        }
      }}
    >
      <div className="j-hdr-search-row">
        <Search size={13} aria-hidden="true" style={{ color: 'var(--juice-mute)', flexShrink: 0 }} />
        <input
          ref={searchInputRef}
          type="text"
          className="j-hdr-search-input"
          value={searchQuery}
          placeholder={searchPlaceholder}
          aria-label="Filter navigation routes"
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && filteredLinks.length > 0) {
              e.preventDefault();
              setSearchIndex((i) => (i + 1) % filteredLinks.length);
            } else if (e.key === 'ArrowUp' && filteredLinks.length > 0) {
              e.preventDefault();
              setSearchIndex((i) => (i - 1 + filteredLinks.length) % filteredLinks.length);
            } else if (e.key === 'Enter') {
              const chosen = filteredLinks[searchIndex];
              if (chosen) {
                e.preventDefault();
                navigate(chosen.id);
              }
            }
          }}
        />
        {searchQuery && (
          <button
            type="button"
            className="j-msel-icon-btn"
            aria-label="Clear search query"
            onClick={() => {
              setSearchQuery('');
              searchInputRef.current?.focus();
            }}
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="j-hdr-drawer-list" role="listbox" aria-label="Matching routes">
        {filteredLinks.length === 0 ? (
          <div className="j-msel-empty">No matching routes for “{searchQuery}”</div>
        ) : (
          filteredLinks.map((item, idx) => {
            const isCurrent = item.id === activeLink;
            const isHighlighted = idx === searchIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isCurrent}
                className="j-hdr-drawer-item"
                style={{ minHeight: 40 }}
                data-active={isCurrent ? 'true' : undefined}
                data-highlighted={isHighlighted ? 'true' : undefined}
                onMouseEnter={() => setSearchIndex(idx)}
                onClick={() => navigate(item.id)}
              >
                <span className="j-hdr-drawer-meta">
                  <span className="j-hdr-drawer-label">{item.label}</span>
                  {item.description && <span className="j-hdr-drawer-desc">{item.description}</span>}
                </span>
                <ArrowRight size={13} aria-hidden="true" style={{ color: 'var(--juice-mute)', flexShrink: 0 }} />
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  const drawerContent = (
    <div
      ref={drawerRef}
      tabIndex={-1}
      id={drawerId}
      className="j-hdr-panel"
      role="region"
      aria-label="Mobile navigation drawer"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          setMenuOpen(false);
          playSound('tap');
          menuBtnRef.current?.focus();
        }
      }}
    >
      <div className="j-hdr-drawer-list">
        {links.map((item) => {
          const isCurrent = item.id === activeLink;
          return (
            <button
              key={item.id}
              type="button"
              className="j-hdr-drawer-item"
              style={{ minHeight: 40 }}
              data-active={isCurrent ? 'true' : undefined}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <span className="j-hdr-drawer-meta">
                <span className="j-hdr-drawer-label">{item.label}</span>
                {item.description && <span className="j-hdr-drawer-desc">{item.description}</span>}
              </span>
              {isCurrent ? (
                <Badge tone="signal" size="xs">Active</Badge>
              ) : item.badge ? (
                <span className="j-hdr-link-badge">{item.badge}</span>
              ) : (
                <ChevronRight size={13} aria-hidden="true" style={{ color: 'var(--juice-mute)', flexShrink: 0 }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      id={id}
      className={clsx('j-slab j-wb-card', className)}
      data-width="wide"
      data-full-width={fullWidth ? 'true' : undefined}
    >
      <header className="j-hdr-bar">
        <button
          type="button"
          className="j-hdr-brand"
          style={{ minWidth: 0, minHeight: 40, flexShrink: 1, overflow: 'hidden' }}
          aria-label={`${brand} home`}
          title={brand}
          onClick={() => navigate(fallbackFirst)}
        >
          <span className="j-wb-brand-mark" aria-hidden="true">
            <Compass size={13} strokeWidth={2.2} />
          </span>
          <span className="j-wb-brand-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{brand}</span>
          {brandTag && <span className="j-hdr-tag">{brandTag}</span>}
        </button>

        <nav className="j-hdr-nav" style={{ overflowX: 'auto', scrollbarWidth: 'none' }} aria-label="Primary navigation" onKeyDown={onNavKeyDown}>
          {links.map((item) => {
            const isActive = item.id === activeLink;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  if (el) navBtnRefs.current.set(item.id, el);
                  else navBtnRefs.current.delete(item.id);
                }}
                type="button"
                className="j-hdr-link"
                style={{ paddingInline: 6 }}
                aria-current={isActive ? 'page' : undefined}
                data-active={isActive ? 'true' : undefined}
                data-motion="true"
                onClick={() => navigate(item.id)}
              >
                {isActive && (
                  <jm.adapter.span
                    aria-hidden="true"
                    className="j-hdr-pill"
                    layoutId={jm.active ? `j-hdr-pill-${navUid}` : undefined}
                    transition={jm.spring('tactile')}
                  />
                )}
                <span className="j-hdr-link-text">
                  <span>{item.label}</span>
                  {item.badge && <span className="j-hdr-link-badge">{item.badge}</span>}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="j-hdr-actions">
          <button
            ref={searchChipRef}
            type="button"
            className="j-hdr-search-chip"
            style={{ minWidth: 40, minHeight: 40, justifyContent: 'center' }}
            aria-label="Open quick search"
            aria-expanded={searchOpen}
            aria-controls={searchPanelId}
            data-open={searchOpen ? 'true' : undefined}
            onClick={() => toggleSearch()}
          >
            <Search size={12} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="j-btn j-hdr-cta"
            data-variant="signal"
            data-size="xs"
            style={{ height: 'auto', minHeight: 40, maxWidth: '34cqw', padding: '4px 8px', whiteSpace: 'normal', lineHeight: 1.2 }}
            onClick={triggerCta}
          >
            {ctaDone ? (
              <>
                <Check size={12} aria-hidden="true" />
                <span>Ready</span>
              </>
            ) : (
              <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{ctaLabel}</span>
            )}
          </button>

          <button
            ref={menuBtnRef}
            type="button"
            className="j-hdr-menu-btn"
            style={{ minWidth: 40, minHeight: 40 }}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls={drawerId}
            data-open={menuOpen ? 'true' : undefined}
            onClick={toggleMenu}
          >
            {menuOpen ? <X size={14} aria-hidden="true" /> : <Menu size={14} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {(['search', 'drawer'] as const).map((panel) => {
        const open = panel === 'search' ? searchOpen : menuOpen;
        return (
          <div key={panel} inert={!open} style={{ display: 'contents' }}>
            <Presence initial={false}>
              {open && (
                <MotionDiv
                  key={panel}
                  initial={jm.active ? { height: 0, opacity: 0, y: -6 } : false}
                  animate={{ height: 'auto', opacity: 1, y: 0 }}
                  exit={{ height: 0, opacity: 0, y: -4 }}
                  transition={jm.spring('sheet')}
                  style={{ overflow: 'hidden' }}
                >
                  {panel === 'search' ? searchContent : drawerContent}
                </MotionDiv>
              )}
            </Presence>
          </div>
        );
      })}

      {mode === 'preview' && activeObj && (
        <div className="j-hdr-preview-stage" role="status" aria-live="polite">
          <div className="j-hdr-route-info">
            <span className="j-hdr-route-path">/{activeObj.id}</span>
            <span className="j-hdr-route-desc">{activeObj.description ?? activeObj.label}</span>
          </div>
          <Badge tone={ctaDone ? 'ok' : 'neutral'} size="xs">
            {ctaDone ? 'Deployed' : menuOpen ? 'Drawer open' : searchOpen ? 'Searching' : 'Live'}
          </Badge>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. SiteFooter (Tactile Multi-Column Website Footer + Newsletter)
// ---------------------------------------------------------------------------

export type SiteFooterLink = {
  id: string;
  label: string;
  href?: string;
};

export type SiteFooterColumn = {
  title: string;
  links: readonly SiteFooterLink[];
};

export type SiteFooterProps = {
  id?: string;
  brand?: string;
  tagline?: string;
  statusLabel?: string;
  statusTone?: 'ok' | 'warn' | 'danger';
  columns?: readonly SiteFooterColumn[];
  version?: string;
  copyright?: string;
  fullWidth?: boolean;
  className?: string;
  onNavigate?: (linkId: string, label: string) => void;
  onSubscribe?: (email: string) => void;
};

const DEFAULT_FOOTER_COLUMNS: readonly SiteFooterColumn[] = [
  {
    title: 'Product',
    links: [
      { id: 'blocks', label: 'Blocks' },
      { id: 'tokens', label: 'Tokens' },
      { id: 'motion', label: 'Motion' },
      { id: 'changelog', label: 'Changelog' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { id: 'quickstart', label: 'Quickstart' },
      { id: 'agent-api', label: 'Agent API' },
      { id: 'cli', label: 'Bench CLI' },
      { id: 'status', label: 'Status' },
    ],
  },
  {
    title: 'Company',
    links: [
      { id: 'about', label: 'About' },
      { id: 'security', label: 'Security' },
      { id: 'privacy', label: 'Privacy' },
      { id: 'terms', label: 'Terms' },
    ],
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function SiteFooter({
  id = 'site-footer',
  brand = 'Kestrel',
  tagline = 'Tools for teams that build and ship on the web.',
  statusLabel = 'All systems operational',
  statusTone = 'ok',
  columns = DEFAULT_FOOTER_COLUMNS,
  version = 'v0.4.0',
  copyright = '© 2026 Kestrel Systems',
  fullWidth = false,
  className,
  onNavigate,
  onSubscribe,
}: SiteFooterProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const inputId = useId();
  const emailInput = useRef<HTMLInputElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const moveFormFocus = useRef(false);
  const errorId = `${inputId}-err`;

  const [email, setEmail] = useState('');
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastLink, setLastLink] = useState<string | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!moveFormFocus.current) return;
    moveFormFocus.current = false;
    (subscribedEmail ? changeButton.current : emailInput.current)?.focus();
  }, [subscribedEmail]);

  const submitEmail = useCallback(
    (raw?: string) => {
      const candidate = (raw ?? email).trim();
      if (!candidate) {
        setError('Enter your email address.');
        emailInput.current?.focus();
        playSound('deny');
        return;
      }
      if (!EMAIL_PATTERN.test(candidate)) {
        setError('Use an address like you@example.com.');
        emailInput.current?.focus();
        playSound('deny');
        return;
      }
      setError(null);
      moveFormFocus.current = true;
      setSubscribedEmail(candidate);
      setEmail('');
      playSound('paid');
      onSubscribe?.(candidate);
    },
    [email, onSubscribe, playSound],
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitEmail();
  };

  const clickLink = useCallback(
    (linkId: string, label: string) => {
      playSound('tap');
      setLastLink(label);
      onNavigate?.(linkId, label);
    },
    [onNavigate, playSound],
  );

  const resetSubscription = useCallback(() => {
    playSound('tap');
    moveFormFocus.current = true;
    setSubscribedEmail(null);
    setError(null);
  }, [playSound]);

  useJuiceAgentNode(
    id,
    'SiteFooter',
    { email, subscribedEmail, error, lastLink, statusTone },
    {
      setEmail: (val?: string) => {
        if (typeof val === 'string') {
          setEmail(val);
          if (error) setError(null);
        }
      },
      subscribe: (val?: string) => submitEmail(typeof val === 'string' ? val : undefined),
      resetSubscription,
      clickLink: (linkId?: string) => {
        if (typeof linkId !== 'string') return;
        for (const col of columns) {
          const found = col.links.find((l) => l.id === linkId);
          if (found) {
            clickLink(found.id, found.label);
            return;
          }
        }
      },
    },
  );

  return (
    <footer
      id={id}
      className={clsx('j-slab j-wb-card', className)}
      data-width="wide"
      data-full-width={fullWidth ? 'true' : undefined}
    >
      <div className="j-ftr-top">
        <div className="j-ftr-brand-row">
          <div className="j-ftr-brand-block">
            <div className="j-ftr-brand-head">
              <span className="j-wb-brand-mark" aria-hidden="true">
                <Compass size={13} strokeWidth={2.2} />
              </span>
              <span className="j-wb-brand-name">{brand}</span>
            </div>
            <p className="j-ftr-tagline">{tagline}</p>
          </div>
          <div className="j-ftr-status" role="status">
            <span className="j-status-dot" data-tone={statusTone} aria-hidden="true" />
            <span>{statusLabel}</span>
          </div>
        </div>

        <div className="j-ftr-columns" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 118px), 1fr))' }} role="navigation" aria-label="Footer navigation">
          {columns.map((col) => (
            <div key={col.title} className="j-ftr-col">
              <span className="j-ftr-col-title">{col.title}</span>
              {col.links.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="j-ftr-link"
                  style={{ color: lastLink === item.label ? 'var(--fill-on)' : 'var(--juice-soft)', overflowWrap: 'anywhere' }}
                  data-active={lastLink === item.label ? 'true' : undefined}
                  onClick={() => clickLink(item.id, item.label)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="j-ftr-newsletter">
        <div className="j-ftr-news-head">
          <span className="j-ftr-news-title">Release dispatch</span>
          <span className="j-ftr-news-sub">Monthly notes · zero spam</span>
        </div>

        <jm.adapter.AnimatePresence initial={false}>
          <jm.adapter.div key={subscribedEmail ? 'confirmed' : 'entry'}
            initial={jm.active ? { opacity: 0, y: 3 } : false}
            animate={{ opacity: 1, y: 0 }} transition={jm.spring('snappy')}>
            {subscribedEmail ? (
              <div className="j-ftr-subscribed" role="status" aria-live="polite">
                <span className="j-ftr-subscribed-text">
                  <Check size={13} aria-hidden="true" />
                  <span>Subscribed · {subscribedEmail}</span>
                </span>
                <button
                  type="button"
                  className="j-btn"
                  data-variant="ghost"
                  data-size="xs"
                  ref={changeButton}
                  onClick={resetSubscription}
                >
                  Change
                </button>
              </div>
            ) : (
              <form className="j-ftr-form" onSubmit={handleFormSubmit} noValidate>
                <div className="j-ftr-input-wrap" data-invalid={error ? 'true' : undefined}>
                  <Mail size={13} aria-hidden="true" style={{ color: 'var(--juice-mute)', flexShrink: 0 }} />
                  <input
                    ref={emailInput}
                    id={inputId}
                    type="email"
                    className="j-ftr-input"
                    placeholder="linnea@kestrel.dev"
                    aria-label="Email address for release notes"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                  />
                </div>
                <button type="submit" className="j-btn" data-variant="primary" data-size="sm" style={{ height: 32 }}>
                  Subscribe
                </button>
              </form>
            )}

          </jm.adapter.div>
        </jm.adapter.AnimatePresence>
        <div id={errorId} className="j-wb-inline-error" aria-live="polite" style={{ minHeight: '1lh' }}>
          {error && <><AlertCircle size={12} aria-hidden="true" /><span>{error}</span></>}
        </div>
      </div>

      <div className="j-ftr-bottom">
        <span className="j-ftr-legal">{copyright}</span>
        <div className="j-ftr-meta-chips">
          {lastLink && (
            <span className="j-ftr-version" aria-live="polite">
              /{lastLink.toLowerCase().replace(/\s+/g, '-')}
            </span>
          )}
          <span className="j-ftr-version">{version}</span>
        </div>
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------------------
// 3. CalendarRangePicker (Real 7x6 Full-Month Calendar & Date-Range Picker)
// ---------------------------------------------------------------------------

export type DateRange = {
  start: string | null;
  end: string | null;
};

export type CalendarRangePickerProps = {
  id?: string;
  value?: DateRange;
  defaultValue?: DateRange;
  /** Initial visible month as 'YYYY-MM'. Defaults to start date's month or today's month. */
  initialMonth?: string;
  onChange?: (range: DateRange) => void;
  className?: string;
};

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const d = new Date(year, monthIndex, day);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseIsoDate(iso: string): { year: number; monthIndex: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const monthIndex = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(year, monthIndex, day);
  if (d.getFullYear() !== year || d.getMonth() !== monthIndex || d.getDate() !== day) return null;
  return { year, monthIndex, day };
}

function addDaysIso(iso: string, delta: number): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  return toIsoDate(parsed.year, parsed.monthIndex, parsed.day + delta);
}

function diffDaysInclusive(startIso: string, endIso: string): number {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.monthIndex, a.day);
  const utcB = Date.UTC(b.year, b.monthIndex, b.day);
  return Math.round(Math.abs(utcB - utcA) / 86_400_000) + 1;
}

function formatShortDate(iso: string): string {
  const p = parseIsoDate(iso);
  if (!p) return iso;
  const mon = MONTH_SHORT[p.monthIndex] ?? '';
  return `${mon} ${p.day}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

type CalendarCell = {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  col: number;
};

function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay(); // 0 = Sunday
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, monthIndex, 1 - firstDayOfWeek + i);
    const iso = toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
    cells.push({
      iso,
      day: d.getDate(),
      inCurrentMonth: d.getFullYear() === year && d.getMonth() === monthIndex,
      col: i % 7,
    });
  }
  return cells;
}

type PresetId = 'last-7d' | 'last-14d' | 'this-month';

export function CalendarRangePicker({
  id = 'calendar-range-picker',
  value: controlledValue,
  defaultValue,
  initialMonth,
  onChange,
  className,
}: CalendarRangePickerProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const todayIso = useMemo(() => getTodayIso(), []);

  const computedDefault = useMemo<DateRange>(() => {
    if (defaultValue) return defaultValue;
    return { start: addDaysIso(todayIso, -6), end: todayIso };
  }, [defaultValue, todayIso]);

  const [range, setRange] = useControllableState<DateRange>({
    value: controlledValue,
    defaultValue: computedDefault,
    onChange,
  });

  const initialYM = useMemo(() => {
    if (initialMonth) {
      const m = /^(\d{4})-(\d{2})$/.exec(initialMonth);
      if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return { year: Number(m[1]), monthIndex: Number(m[2]) - 1 };
    }
    const anchor = parseIsoDate((defaultValue || controlledValue ? range.start : todayIso) ?? todayIso);
    if (anchor) return { year: anchor.year, monthIndex: anchor.monthIndex };
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  }, [controlledValue, defaultValue, initialMonth, range.start, todayIso]);

  const [viewYear, setViewYear] = useState(initialYM.year);
  const [viewMonth, setViewMonth] = useState(initialYM.monthIndex);
  const [monthDir, setMonthDir] = useState<1 | -1>(1);
  const [hoverIso, setHoverIso] = useState<string | null>(null);
  const [focusedIso, setFocusedIso] = useState<string>(range.start ?? todayIso);

  const dayButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocusIso = useRef<string | null>(null);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  useEffect(() => {
    if (!pendingFocusIso.current) return;
    const target = pendingFocusIso.current;
    pendingFocusIso.current = null;
    dayButtonRefs.current.get(target)?.focus();
  }, [viewYear, viewMonth, focusedIso]);

  const presets = useMemo((): Array<{ id: PresetId; label: string; range: DateRange }> => {
    const t = parseIsoDate(todayIso);
    const monthStart = t ? toIsoDate(t.year, t.monthIndex, 1) : todayIso;
    const monthEnd = t ? toIsoDate(t.year, t.monthIndex + 1, 0) : todayIso;
    return [
      { id: 'last-7d', label: 'Last 7d', range: { start: addDaysIso(todayIso, -6), end: todayIso } },
      { id: 'last-14d', label: 'Last 14d', range: { start: addDaysIso(todayIso, -13), end: todayIso } },
      { id: 'this-month', label: 'This month', range: { start: monthStart, end: monthEnd } },
    ];
  }, [todayIso]);

  const activePreset = useMemo<PresetId | null>(() => {
    const match = presets.find((p) => p.range.start === range.start && p.range.end === range.end);
    return match ? match.id : null;
  }, [presets, range.end, range.start]);

  const jumpToMonth = useCallback(
    (nextYear: number, nextMonth: number) => {
      const currentOrdinal = viewYear * 12 + viewMonth;
      const nextOrdinal = nextYear * 12 + nextMonth;
      setMonthDir(nextOrdinal >= currentOrdinal ? 1 : -1);
      setViewYear(nextYear);
      setViewMonth(nextMonth);
    },
    [viewMonth, viewYear],
  );

  const shiftMonth = useCallback(
    (delta: number) => {
      const d = new Date(viewYear, viewMonth + delta, 1);
      setMonthDir(delta >= 0 ? 1 : -1);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
      playSound('tap');
    },
    [playSound, viewMonth, viewYear],
  );

  const goToday = useCallback(() => {
    const t = parseIsoDate(todayIso);
    if (!t) return;
    jumpToMonth(t.year, t.monthIndex);
    setFocusedIso(todayIso);
    pendingFocusIso.current = todayIso;
    dayButtonRefs.current.get(todayIso)?.focus();
    playSound('pop');
  }, [jumpToMonth, playSound, todayIso]);

  const selectDate = useCallback(
    (iso: string) => {
      const parsed = parseIsoDate(iso);
      if (!parsed) return;
      if (parsed.year !== viewYear || parsed.monthIndex !== viewMonth) {
        pendingFocusIso.current = iso;
        jumpToMonth(parsed.year, parsed.monthIndex);
      }
      setFocusedIso(iso);

      if (!range.start || (range.start && range.end)) {
        setRange({ start: iso, end: null });
        playSound('tick');
        return;
      }

      if (iso < range.start) {
        setRange({ start: iso, end: range.start });
      } else {
        setRange({ start: range.start, end: iso });
      }
      setHoverIso(null);
      playSound('latch');
    },
    [jumpToMonth, playSound, range.end, range.start, setRange, viewMonth, viewYear],
  );

  const applyPreset = useCallback(
    (presetId: PresetId) => {
      const target = presets.find((p) => p.id === presetId);
      if (!target) return;
      setRange(target.range);
      setHoverIso(null);
      const anchor = parseIsoDate(target.range.start ?? todayIso);
      if (anchor) {
        jumpToMonth(anchor.year, anchor.monthIndex);
        setFocusedIso(target.range.start ?? todayIso);
      }
      playSound('pop');
    },
    [jumpToMonth, playSound, presets, setRange, todayIso],
  );

  const clearRange = useCallback(() => {
    setRange({ start: null, end: null });
    setHoverIso(null);
    playSound('tap');
  }, [playSound, setRange]);

  const moveFocusByDays = useCallback(
    (fromIso: string, delta: number) => {
      const nextIso = addDaysIso(fromIso, delta);
      const parsed = parseIsoDate(nextIso);
      if (!parsed) return;
      if (parsed.year !== viewYear || parsed.monthIndex !== viewMonth) {
        jumpToMonth(parsed.year, parsed.monthIndex);
      }
      setFocusedIso(nextIso);
      pendingFocusIso.current = nextIso;
      playSound('tick');
    },
    [jumpToMonth, playSound, viewMonth, viewYear],
  );

  const dayCount = useMemo(() => {
    if (range.start && range.end) return diffDaysInclusive(range.start, range.end);
    if (range.start) return 1;
    return 0;
  }, [range.end, range.start]);

  useJuiceAgentNode(
    id,
    'CalendarRangePicker',
    {
      start: range.start,
      end: range.end,
      viewYear,
      viewMonth: viewMonth + 1,
      dayCount,
      activePreset,
    },
    {
      selectDate: (iso?: string) => {
        if (typeof iso === 'string') selectDate(iso);
      },
      setRange: (next?: DateRange) => {
        if (next && ('start' in next || 'end' in next)) {
          setRange({ start: next.start ?? null, end: next.end ?? null });
          playSound('latch');
        }
      },
      applyPreset: (presetId?: PresetId) => {
        if (presetId) applyPreset(presetId);
      },
      prevMonth: () => shiftMonth(-1),
      nextMonth: () => shiftMonth(1),
      goToday,
      clear: clearRange,
    },
  );

  // Determine visual range including live hover preview while picking end date
  const previewBounds = useMemo(() => {
    if (range.start && !range.end && hoverIso) {
      return range.start <= hoverIso
        ? { lo: range.start, hi: hoverIso, isPreview: true }
        : { lo: hoverIso, hi: range.start, isPreview: true };
    }
    if (range.start && range.end) {
      return range.start <= range.end
        ? { lo: range.start, hi: range.end, isPreview: false }
        : { lo: range.end, hi: range.start, isPreview: false };
    }
    return null;
  }, [hoverIso, range.end, range.start]);

  const monthKey = `${viewYear}-${pad2(viewMonth + 1)}`;
  const monthTitle = `${MONTH_NAMES[viewMonth] ?? ''} ${viewYear}`;
  const GridWrap = jm.adapter.div;

  const summaryText = useMemo(() => {
    if (range.start && range.end) {
      const startParsed = parseIsoDate(range.start);
      const endParsed = parseIsoDate(range.end);
      const yearSuffix = endParsed ? `, ${endParsed.year}` : '';
      if (range.start === range.end) return `${formatShortDate(range.start)}${yearSuffix}`;
      if (startParsed && endParsed && startParsed.year !== endParsed.year) {
        return `${formatShortDate(range.start)}, ${startParsed.year} – ${formatShortDate(range.end)}, ${endParsed.year}`;
      }
      return `${formatShortDate(range.start)} – ${formatShortDate(range.end)}${yearSuffix}`;
    }
    if (range.start) {
      return `${formatShortDate(range.start)} – Pick end date`;
    }
    return 'Select start & end date';
  }, [range.end, range.start]);

  const focusableIso = useMemo(() => {
    if (cells.some((c) => c.iso === focusedIso)) return focusedIso;
    if (range.start && cells.some((c) => c.iso === range.start)) return range.start;
    if (cells.some((c) => c.iso === todayIso)) return todayIso;
    return cells.find((c) => c.inCurrentMonth)?.iso ?? cells[0]?.iso ?? todayIso;
  }, [cells, focusedIso, range.start, todayIso]);

  return (
    <div id={id} className={clsx('j-slab j-wb-card', className)} data-width="compact">
      <div className="j-wb-head">
        <span className="j-wb-title">
          <Calendar size={14} aria-hidden="true" style={{ color: 'var(--juice-signal)' }} />
          <span>Date range</span>
        </span>
        {dayCount > 0 ? (
          <Badge tone="signal" size="xs">
            <span className="j-wb-num">
              {dayCount} {dayCount === 1 ? 'day' : 'days'}
            </span>
          </Badge>
        ) : (
          <span className="j-wb-sub">Pick dates</span>
        )}
      </div>

      <div className="j-cal-presets" role="group" aria-label="Quick date presets">
        {presets.map((p) => (
          <jm.adapter.button
            key={p.id}
            data-motion-press="true"
            whileTap={jm.active ? { scale: 0.96 } : undefined}
            transition={jm.spring('snappy')}
            style={{ transform: 'none' }}
            type="button"
            className="j-cal-preset-btn"
            aria-pressed={activePreset === p.id}
            data-active={activePreset === p.id ? 'true' : undefined}
            onClick={() => applyPreset(p.id)}
          >
            {p.label}
          </jm.adapter.button>
        ))}
      </div>

      <div className="j-cal-body" onMouseLeave={() => setHoverIso(null)}>
        <div className="j-cal-nav">
          <span className="j-cal-month-label" aria-live="polite">
            {monthTitle}
          </span>
          <div className="j-cal-nav-controls">
            <button type="button" className="j-cal-nav-btn" onClick={goToday}>
              Today
            </button>
            <button
              type="button"
              className="j-cal-nav-btn"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="j-cal-nav-btn"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="j-cal-weekdays" aria-hidden="true">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="j-cal-weekday">
              {wd}
            </span>
          ))}
        </div>

        <jm.adapter.AnimatePresence initial={false}>
          <GridWrap
            key={monthKey}
            className="j-cal-grid"
            role="grid"
            aria-label={monthTitle}
            initial={jm.active ? { opacity: 0, x: monthDir * 14 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={jm.spring('snappy')}
          >
            {cells.map((cell) => {
              const isToday = cell.iso === todayIso;
              const isStart = range.start === cell.iso;
              const isEnd = range.end === cell.iso;

              let edge: 'start' | 'end' | 'single' | undefined;
              if (isStart && isEnd) edge = 'single';
              else if (isStart && !range.end && (!previewBounds || previewBounds.lo === previewBounds.hi)) edge = 'single';
              else if (previewBounds && !previewBounds.isPreview && cell.iso === previewBounds.lo) edge = 'start';
              else if (previewBounds && !previewBounds.isPreview && cell.iso === previewBounds.hi) edge = 'end';
              else if (isStart) edge = previewBounds && cell.iso === previewBounds.hi ? 'end' : 'start';

              const inRange = Boolean(
                previewBounds &&
                  !previewBounds.isPreview &&
                  cell.iso > previewBounds.lo &&
                  cell.iso < previewBounds.hi,
              );
              const inPreview = Boolean(
                previewBounds &&
                  previewBounds.isPreview &&
                  cell.iso >= previewBounds.lo &&
                  cell.iso <= previewBounds.hi &&
                  !edge,
              );

              return (
                <button
                  key={cell.iso}
                  ref={(el) => {
                    if (el) dayButtonRefs.current.set(cell.iso, el);
                    else dayButtonRefs.current.delete(cell.iso);
                  }}
                  type="button"
                  tabIndex={cell.iso === focusableIso ? 0 : -1}
                  className="j-cal-day"
                  aria-current={isToday ? 'date' : undefined}
                  style={{
                    transform: 'none',
                    boxShadow: edge ? 'none' : undefined,
                    borderTopRightRadius: edge === 'start' && cell.col !== 6 ? 0 : undefined,
                    borderBottomRightRadius: edge === 'start' && cell.col !== 6 ? 0 : undefined,
                    borderTopLeftRadius: edge === 'end' && cell.col !== 0 ? 0 : undefined,
                    borderBottomLeftRadius: edge === 'end' && cell.col !== 0 ? 0 : undefined,
                  }}
                  aria-label={`${formatShortDate(cell.iso)}, ${cell.iso.slice(0, 4)}${isToday ? ', today' : ''}`}
                  aria-pressed={Boolean(edge || inRange)}
                  data-outside={cell.inCurrentMonth ? undefined : 'true'}
                  data-col={cell.col}
                  data-edge={edge}
                  data-in-range={inRange ? 'true' : undefined}
                  data-preview={inPreview ? 'true' : undefined}
                  onMouseEnter={() => {
                    if (range.start && !range.end) setHoverIso(cell.iso);
                  }}
                  onFocus={() => setFocusedIso(cell.iso)}
                  onClick={() => selectDate(cell.iso)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      moveFocusByDays(cell.iso, 1);
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      moveFocusByDays(cell.iso, -1);
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      moveFocusByDays(cell.iso, 7);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      moveFocusByDays(cell.iso, -7);
                    } else if (e.key === 'Home') {
                      e.preventDefault();
                      moveFocusByDays(cell.iso, -cell.col);
                    } else if (e.key === 'End') {
                      e.preventDefault();
                      moveFocusByDays(cell.iso, 6 - cell.col);
                    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
                      e.preventDefault();
                      const delta = e.key === 'PageUp' ? -1 : 1;
                      const parsed = parseIsoDate(cell.iso)!;
                      const first = new Date(parsed.year, parsed.monthIndex + delta, 1);
                      const lastDay = new Date(parsed.year, parsed.monthIndex + delta + 1, 0).getDate();
                      const target = toIsoDate(first.getFullYear(), first.getMonth(), Math.min(cell.day, lastDay));
                      pendingFocusIso.current = target;
                      setFocusedIso(target);
                      jumpToMonth(first.getFullYear(), first.getMonth());
                      playSound('tap');
                    }
                  }}
                >
                  <span>{cell.day}</span>
                  {isToday && <span className="j-cal-today-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </GridWrap>
        </jm.adapter.AnimatePresence>
      </div>

      <div className="j-cal-footer">
        <div className="j-cal-summary">
          <span className={!range.start ? 'j-cal-summary-empty' : undefined}>{summaryText}</span>
        </div>
        {range.start && (
          <button type="button" className="j-btn" data-variant="ghost" data-size="xs" onClick={clearRange}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. MultiSelect (Production Multi-Select Tag Combobox)
// ---------------------------------------------------------------------------

export type MultiSelectOption = {
  value: string;
  label: string;
  meta?: string;
  tone?: 'neutral' | 'signal' | 'ok' | 'info';
};

export type MultiSelectProps = {
  id?: string;
  label?: string;
  placeholder?: string;
  options?: readonly MultiSelectOption[];
  value?: string[];
  defaultValue?: string[];
  open?: boolean;
  defaultOpen?: boolean;
  maxSelected?: number;
  onChange?: (values: string[]) => void;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const DEFAULT_MULTISELECT_OPTIONS: readonly MultiSelectOption[] = [
  { value: 'edge-fra', label: 'Frankfurt (fra)', meta: '12 ms', tone: 'ok' },
  { value: 'edge-iad', label: 'Virginia (iad)', meta: '18 ms', tone: 'ok' },
  { value: 'edge-nrt', label: 'Tokyo (nrt)', meta: '34 ms', tone: 'info' },
  { value: 'edge-sin', label: 'Singapore (sin)', meta: '41 ms', tone: 'info' },
  { value: 'edge-sjc', label: 'San Jose (sjc)', meta: '24 ms', tone: 'neutral' },
  { value: 'edge-lhr', label: 'London (lhr)', meta: '16 ms', tone: 'neutral' },
  { value: 'edge-syd', label: 'Sydney (syd)', meta: '52 ms', tone: 'neutral' },
];

function MultiSelectList({ anchor, surface, children, label, id }: {
  anchor: RefObject<HTMLDivElement | null>;
  surface: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  label: string;
  id: string;
}) {
  const jm = useJuiceMotion();
  useFloatingPosition(true, anchor, surface, 'bottom-start', 5);
  useIsomorphicLayoutEffect(() => {
    const box = anchor.current;
    const list = surface.current;
    if (!box || !list) return;
    const matchWidth = () => { list.style.width = `${box.getBoundingClientRect().width}px`; };
    matchWidth();
    const resizer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(matchWidth);
    resizer?.observe(box);
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(([entry]) => {
      list.style.visibility = entry?.isIntersecting ? 'visible' : 'hidden';
    });
    observer?.observe(box);
    return () => { resizer?.disconnect(); observer?.disconnect(); };
  }, [anchor, surface]);
  return (
    <jm.adapter.div ref={surface} id={id} role="listbox" aria-label={label} aria-multiselectable="true"
      className="j-msel-list"
      initial={jm.active ? { opacity: 0, y: -4, scale: 0.985 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.985 }}
      transition={jm.spring('snappy')}
      style={{ position: 'fixed', zIndex: 1002, maxWidth: 'calc(100vw - 16px)', maxHeight: 'min(192px, calc(100dvh - 16px))', boxSizing: 'border-box' }}>
      {children}
    </jm.adapter.div>
  );
}

export function MultiSelect({
  id = 'multi-select',
  label = 'Edge targets',
  placeholder = 'Filter regions…',
  options = DEFAULT_MULTISELECT_OPTIONS,
  value: controlledValue,
  defaultValue = ['edge-fra', 'edge-iad'],
  open: controlledOpen,
  defaultOpen = false,
  maxSelected,
  onChange,
  onOpenChange,
  className,
}: MultiSelectProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const uid = useId();
  const inputId = `${uid}-input`;
  const listboxId = `${uid}-listbox`;

  const [selected, setSelected] = useControllableState<string[]>({
    value: controlledValue,
    defaultValue,
    onChange,
  });

  const [open, setOpen] = useControllableState<boolean>({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef(new Map<string, HTMLButtonElement>());

  const optionMap = useMemo(() => new Map(options.map((opt) => [opt.value, opt])), [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.meta ?? '').toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    setHighlightedIndex((prev) => {
      if (filtered.length === 0) return 0;
      return Math.min(prev, filtered.length - 1);
    });
  }, [filtered.length]);

  useEffect(() => {
    if (!open) return;
    const highlighted = filtered[highlightedIndex];
    if (highlighted) {
      const option = optionRefs.current.get(highlighted.value);
      const list = surfaceRef.current;
      if (!option || !list) return;
      const top = option.offsetTop;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (top + option.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = top + option.offsetHeight - list.clientHeight;
      }
    }
  }, [filtered, highlightedIndex, open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!surfaceRef.current?.contains(event.target as Node) && !rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const doc = rootRef.current?.ownerDocument;
    doc?.addEventListener('pointerdown', handlePointerDown);
    return () => doc?.removeEventListener('pointerdown', handlePointerDown);
  }, [open, setOpen]);

  const toggleOption = useCallback(
    (val: string) => {
      if (!optionMap.has(val)) return;
      const exists = selected.includes(val);
      if (exists) {
        setSelected(selected.filter((item) => item !== val));
        playSound('tap');
      } else {
        if (maxSelected !== undefined && selected.length >= maxSelected) {
          playSound('deny');
          return;
        }
        setSelected([...selected, val]);
        playSound('latch');
      }
    },
    [maxSelected, optionMap, playSound, selected, setSelected],
  );

  const removeOption = useCallback(
    (val: string) => {
      if (!selected.includes(val)) return;
      setSelected(selected.filter((item) => item !== val));
      playSound('tap');
    },
    [playSound, selected, setSelected],
  );

  const clearAll = useCallback(() => {
    if (selected.length === 0 && !query) return;
    setSelected([]);
    setQuery('');
    playSound('drop');
    inputRef.current?.focus();
  }, [playSound, query, selected.length, setSelected]);

  useJuiceAgentNode(
    id,
    'MultiSelect',
    { selected, query, open, filteredCount: filtered.length, totalCount: options.length },
    {
      toggleOption: (val?: string) => {
        if (typeof val === 'string') toggleOption(val);
      },
      addOption: (val?: string) => {
        if (typeof val === 'string' && !selected.includes(val)) toggleOption(val);
      },
      removeOption: (val?: string) => {
        if (typeof val === 'string') removeOption(val);
      },
      clearAll,
      setQuery: (q?: string) => {
        if (typeof q === 'string') {
          setQuery(q);
          setOpen(true);
        }
      },
      setOpen: (next?: boolean) => {
        if (typeof next === 'boolean') setOpen(next);
      },
    },
  );

  const focusInputAndOpen = () => {
    const input = inputRef.current;
    if (input && input.ownerDocument.activeElement !== input) input.focus();
    else if (!open) setOpen(true);
  };

  const activeOption = open ? filtered[highlightedIndex] : undefined;
  const activeOptionId = activeOption ? `${uid}-opt-${activeOption.value}` : undefined;
  const TagSpan = jm.adapter.span;

  return (
    <div id={id} ref={rootRef} className={clsx('j-slab j-wb-card', className)} data-width="compact">
      <div className="j-wb-head">
        <label htmlFor={inputId} className="j-wb-title">
          {label}
        </label>
        <Badge tone={selected.length > 0 ? 'signal' : 'neutral'} size="xs">
          <span className="j-wb-num">
            {selected.length} / {options.length}
          </span>
        </Badge>
      </div>

      <div
        ref={anchorRef}
        className="j-msel-box"
        data-open={open ? 'true' : undefined}
        onClick={() => {
          focusInputAndOpen();
          if (!open) playSound('pop');
        }}
      >
        <div className="j-msel-chips" style={{ position: 'relative' }}>
          <jm.adapter.AnimatePresence initial={false} mode="popLayout">
            {selected.map((val) => {
              const opt = optionMap.get(val);
              if (!opt) return null;
              return (
                <TagSpan
                  key={opt.value}
                  className="j-msel-tag"
                  data-tone={opt.tone ?? 'neutral'}
                  initial={jm.active ? { opacity: 0, scale: 0.88 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88 }}
                  layout={jm.active ? 'position' : false}
                  transition={{ ...jm.spring('snappy'), layout: jm.spring('fluid') }}
                >
                  <span className="j-msel-tag-label">{opt.label}</span>
                  <button
                    type="button"
                    className="j-msel-tag-remove"
                    aria-label={`Remove ${opt.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOption(opt.value);
                      inputRef.current?.focus();
                    }}
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </TagSpan>
              );
            })}
          </jm.adapter.AnimatePresence>

          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            className="j-msel-input"
            value={query}
            placeholder={selected.length === 0 ? placeholder : 'Add…'}
            onFocus={() => {
              if (!open) setOpen(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightedIndex(0);
              if (!open) setOpen(true);
            }}
            onKeyDown={(e: ReactKeyboardEvent<HTMLInputElement>) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Tab') {
                setOpen(false);
              } else if (e.key === 'Backspace' && query === '' && selected.length > 0) {
                e.preventDefault();
                const last = selected[selected.length - 1];
                if (last !== undefined) removeOption(last);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!open) {
                  setOpen(true);
                  setHighlightedIndex(0);
                } else if (filtered.length > 0) {
                  setHighlightedIndex((i) => (i + 1) % filtered.length);
                }
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (!open) {
                  setOpen(true);
                  setHighlightedIndex(Math.max(0, filtered.length - 1));
                } else if (filtered.length > 0) {
                  setHighlightedIndex((i) => (i - 1 + filtered.length) % filtered.length);
                }
              } else if (e.key === 'Enter') {
                if (open && activeOption) {
                  e.preventDefault();
                  toggleOption(activeOption.value);
                }
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setQuery('');
                if (open) {
                  setOpen(false);
                  playSound('tap');
                }
              }
            }}
          />
        </div>

        <div className="j-msel-controls">
          {(selected.length > 0 || query.length > 0) && (
            <button
              type="button"
              className="j-msel-icon-btn"
              aria-label="Clear all selected options"
              onClick={(e) => {
                e.stopPropagation();
                clearAll();
              }}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="j-msel-icon-btn"
            aria-label={open ? 'Collapse options' : 'Expand options'}
            aria-expanded={open}
            onClick={(e) => {
              e.stopPropagation();
              if (open) setOpen(false);
              else focusInputAndOpen();
              playSound(open ? 'tap' : 'pop');
            }}
          >
            <ChevronDown size={14} aria-hidden="true" className="j-msel-chevron" data-open={open ? 'true' : undefined} />
          </button>
        </div>
      </div>

      <JuicePortal>
        <div inert={!open} style={{ display: 'contents' }}>
          <jm.adapter.AnimatePresence initial={false}>
            {open && <MultiSelectList key="options" anchor={anchorRef} surface={surfaceRef} id={listboxId} label={label}>
              {filtered.length === 0 ? (
                <div className="j-msel-empty" role="status">{query ? `No options matching “${query}”` : 'No options available'}</div>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = selected.includes(opt.value);
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={opt.value}
                      ref={(el) => {
                        if (el) optionRefs.current.set(opt.value, el);
                        else optionRefs.current.delete(opt.value);
                      }}
                      id={`${uid}-opt-${opt.value}`}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={isSelected}
                      className="j-msel-option"
                      data-selected={isSelected ? 'true' : undefined}
                      data-highlighted={isHighlighted ? 'true' : undefined}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => toggleOption(opt.value)}
                    >
                      <span className="j-msel-option-left">
                        <span className="j-msel-check" data-checked={isSelected ? 'true' : undefined} aria-hidden="true">
                          <Check size={11} strokeWidth={2.6} />
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      {opt.meta && <span className="j-msel-meta">{opt.meta}</span>}
                    </button>
                  );
                })
              )}
            </MultiSelectList>}
          </jm.adapter.AnimatePresence>
        </div>
      </JuicePortal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. StepWizard (Multi-Step Onboarding & Setup Stepper)
// ---------------------------------------------------------------------------

export type StepWizardData = {
  workspaceName: string;
  ownerEmail: string;
  region: 'fra' | 'iad' | 'nrt';
  environment: 'production' | 'staging';
  auditConfirmed: boolean;
};

export type StepWizardProps = {
  id?: string;
  title?: string;
  step?: number;
  defaultStep?: number;
  defaultData?: Partial<StepWizardData>;
  onStepChange?: (step: number) => void;
  onComplete?: (data: StepWizardData) => void;
  className?: string;
};

const WIZARD_STEPS = [
  { index: 0, label: 'Workspace' },
  { index: 1, label: 'Topology' },
  { index: 2, label: 'Confirm' },
] as const;

const WIZARD_REGIONS = [
  { id: 'fra' as const, label: 'Frankfurt', code: 'eu-central' },
  { id: 'iad' as const, label: 'Virginia', code: 'us-east' },
  { id: 'nrt' as const, label: 'Tokyo', code: 'ap-east' },
] as const;

export function StepWizard({
  id = 'step-wizard',
  title = 'Workspace setup',
  step: controlledStep,
  defaultStep = 0,
  defaultData,
  onStepChange,
  onComplete,
  className,
}: StepWizardProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const uid = useId();

  const [step, setStep] = useControllableState<number>({
    value: controlledStep,
    defaultValue: Math.min(2, Math.max(0, defaultStep)),
    onChange: onStepChange,
  });

  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [completed, setCompleted] = useState(false);
  const [data, setData] = useState<StepWizardData>({
    workspaceName: defaultData?.workspaceName ?? 'kestrel-studio',
    ownerEmail: defaultData?.ownerEmail ?? 'linnea@kestrel.dev',
    region: defaultData?.region ?? 'fra',
    environment: defaultData?.environment ?? 'production',
    auditConfirmed: defaultData?.auditConfirmed ?? true,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof StepWizardData, string>>>({});

  const validateStep = useCallback(
    (targetStep: number, snapshot: StepWizardData): Partial<Record<keyof StepWizardData, string>> => {
      const nextErrors: Partial<Record<keyof StepWizardData, string>> = {};
      if (targetStep === 0) {
        if (snapshot.workspaceName.trim().length < 2) {
          nextErrors.workspaceName = 'Workspace name needs at least 2 characters.';
        }
        if (!EMAIL_PATTERN.test(snapshot.ownerEmail.trim())) {
          nextErrors.ownerEmail = 'Enter a valid owner email address.';
        }
      } else if (targetStep === 2) {
        if (!snapshot.auditConfirmed) {
          nextErrors.auditConfirmed = 'Confirm encrypted audit logging to launch.';
        }
      }
      return nextErrors;
    },
    [],
  );

  const updateField = useCallback(
    <K extends keyof StepWizardData>(key: K, value: StepWizardData[K]) => {
      setData((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => {
        if (!prev[key]) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    },
    [],
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const focusInvalid = useRef(false);
  const panelKey = completed ? 'done' : String(step);
  useIsomorphicLayoutEffect(() => {
    const panels = stageRef.current?.querySelectorAll<HTMLElement>('[data-wizard-panel]');
    panels?.forEach((panel) => { panel.inert = panel.dataset.wizardPanel !== panelKey; });
    if (focusInvalid.current) {
      const field = stageRef.current?.querySelector<HTMLElement>('[data-wizard-panel]:not([inert]) [aria-invalid="true"]');
      if (field) {
        field.focus();
        focusInvalid.current = false;
      }
    }
  }, [errors, panelKey]);

  const validateThrough = useCallback((last: number) => {
    for (let index = 0; index <= last; index++) {
      const invalid = validateStep(index, data);
      if (Object.keys(invalid).length) {
        focusInvalid.current = true;
        if (index !== step) {
          setStepDir(index < step ? -1 : 1);
          setStep(index);
        }
        setCompleted(false);
        setErrors(invalid);
        playSound('deny');
        return false;
      }
    }
    return true;
  }, [data, playSound, setStep, step, validateStep]);

  const goToStep = useCallback((nextStep: number) => {
    if (!Number.isFinite(nextStep)) return;
    const clamped = Math.min(2, Math.max(0, Math.trunc(nextStep)));
    if (clamped === step && !completed) return;
    if (clamped > step && !validateThrough(clamped - 1)) return;
    setCompleted(false);
    setErrors({});
    setStepDir(clamped >= step ? 1 : -1);
    setStep(clamped);
    playSound('tap');
  }, [completed, playSound, setStep, step, validateThrough]);

  const finish = useCallback(() => {
    if (completed || !validateThrough(2)) return;
    setErrors({});
    if (step !== 2) setStep(2);
    setStepDir(1);
    setCompleted(true);
    playSound('landed');
    onComplete?.(data);
  }, [completed, data, onComplete, playSound, setStep, step, validateThrough]);

  const handleNext = () => step < 2 ? goToStep(step + 1) : finish();

  const handleBack = useCallback(() => {
    if (completed) {
      setCompleted(false);
      setStepDir(-1);
      setStep(2);
      playSound('tap');
      return;
    }
    if (step > 0) {
      setErrors({});
      setStepDir(-1);
      setStep(step - 1);
      playSound('tap');
    }
  }, [completed, playSound, setStep, step]);

  const handleReset = useCallback(() => {
    setCompleted(false);
    setErrors({});
    setStepDir(-1);
    setStep(0);
    playSound('tap');
  }, [playSound, setStep]);

  useJuiceAgentNode(
    id,
    'StepWizard',
    { step, completed, data, errors },
    {
      next: handleNext,
      back: handleBack,
      goToStep: (idx?: number) => {
        if (typeof idx === 'number') goToStep(idx);
      },
      updateField: (payload?: { key: keyof StepWizardData; value: unknown }) => {
        if (payload && payload.key) {
          updateField(payload.key, payload.value as never);
        }
      },
      complete: finish,
      reset: handleReset,
    },
  );

  const progressPct = completed ? 100 : (step / (WIZARD_STEPS.length - 1)) * 100;
  const PanelWrap = jm.adapter.div;
  const RailFill = jm.adapter.div;
  const regionLabel = WIZARD_REGIONS.find((r) => r.id === data.region)?.label ?? data.region;
  const cleanSlug = data.workspaceName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'workspace';

  return (
    <div id={id} className={clsx('j-slab j-wb-card', className)}>
      <div className="j-wb-head">
        <span className="j-wb-title">{title}</span>
        <span className="j-wb-sub">
          {completed ? 'Provisioned' : `Step ${step + 1} / ${WIZARD_STEPS.length}`}
        </span>
      </div>

      <div className="j-wiz-track" role="list" aria-label="Setup steps">
        <div className="j-wiz-rail" aria-hidden="true">
          <RailFill
            className="j-wiz-rail-fill"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={jm.spring('tactile')}
            style={{ transition: 'none' }}
          />
        </div>

        {WIZARD_STEPS.map((item) => {
          const isDone = completed || item.index < step;
          const isActive = !completed && item.index === step;
          const canJump = isDone || item.index === step + 1;
          return (
            <button
              key={item.index}
              type="button"
              role="listitem"
              aria-current={isActive ? 'step' : undefined}
              className="j-wiz-node"
              data-state={isDone ? 'done' : isActive ? 'active' : 'pending'}
              disabled={!canJump}
              onClick={() => goToStep(item.index)}
            >
              <span className="j-wiz-dot" aria-hidden="true">
                {isDone ? <jm.adapter.span initial={jm.active ? { scale: 0.7 } : false} animate={{ scale: 1 }}
                  transition={jm.spring('snappy')} style={{ display: 'grid' }}><Check size={13} strokeWidth={2.5} /></jm.adapter.span> : item.index + 1}
              </span>
              <span className="j-wiz-node-label">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div ref={stageRef} className="j-wiz-stage" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', alignItems: 'center' }}>
        <jm.adapter.AnimatePresence initial={false} mode="sync">
          <PanelWrap
            key={panelKey} data-wizard-panel={panelKey} className="j-wiz-panel"
            style={{ gridArea: '1 / 1', minWidth: 0 }}
            initial={jm.active ? { opacity: 0, x: stepDir * 18 } : false}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={jm.spring('fluid')}
          >
            {completed ? (
              <div className="j-wiz-complete" role="status" aria-live="polite">
                <div className="j-wiz-complete-head">
                  <span className="j-wiz-complete-icon" aria-hidden="true">
                    <Check size={16} strokeWidth={2.5} />
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>Workspace ready</div>
                    <div style={{ fontSize: 11.5, color: 'var(--juice-mute)' }}>
                      Provisioned in {regionLabel} · {data.environment}
                    </div>
                  </div>
                </div>
                <div className="j-wiz-summary">
                  <div className="j-wiz-summary-row">
                    <span className="j-wiz-summary-key">Cluster ID</span>
                    <span className="j-wiz-summary-val">
                      ws_{cleanSlug}_{data.region}
                    </span>
                  </div>
                  <div className="j-wiz-summary-row">
                    <span className="j-wiz-summary-key">Owner</span>
                    <span className="j-wiz-summary-val">{data.ownerEmail}</span>
                  </div>
                </div>
              </div>
            ) : step === 0 ? (
              <>
                <div className="j-wiz-field">
                  <label htmlFor={`${uid}-ws`} className="j-wiz-label">
                    Workspace name
                  </label>
                  <input
                    id={`${uid}-ws`}
                    type="text"
                    className="j-wiz-input"
                    value={data.workspaceName}
                    placeholder="northstar-ops"
                    aria-invalid={errors.workspaceName ? true : undefined}
                    aria-describedby={errors.workspaceName ? `${uid}-workspaceName-error` : undefined}
                    onChange={(e) => updateField('workspaceName', e.target.value)}
                  />
                  {errors.workspaceName && (
                    <div id={`${uid}-workspaceName-error`} className="j-wb-inline-error" role="alert">
                      <AlertCircle size={12} aria-hidden="true" />
                      <span>{errors.workspaceName}</span>
                    </div>
                  )}
                </div>

                <div className="j-wiz-field">
                  <label htmlFor={`${uid}-owner`} className="j-wiz-label">
                    Owner email
                  </label>
                  <input
                    id={`${uid}-owner`}
                    type="email"
                    className="j-wiz-input"
                    value={data.ownerEmail}
                    placeholder="linnea@kestrel.dev"
                    aria-invalid={errors.ownerEmail ? true : undefined}
                    aria-describedby={errors.ownerEmail ? `${uid}-ownerEmail-error` : undefined}
                    onChange={(e) => updateField('ownerEmail', e.target.value)}
                  />
                  {errors.ownerEmail && (
                    <div id={`${uid}-ownerEmail-error`} className="j-wb-inline-error" role="alert">
                      <AlertCircle size={12} aria-hidden="true" />
                      <span>{errors.ownerEmail}</span>
                    </div>
                  )}
                </div>
              </>
            ) : step === 1 ? (
              <>
                <div className="j-wiz-field">
                  <span className="j-wiz-label">Primary region</span>
                  <div className="j-wiz-region-grid" role="radiogroup" aria-label="Primary region">
                    {WIZARD_REGIONS.map((reg) => {
                      const selected = data.region === reg.id;
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className="j-wiz-option-card"
                          data-selected={selected ? 'true' : undefined}
                          onClick={() => {
                            updateField('region', reg.id);
                            playSound('latch');
                          }}
                        >
                          <span className="j-wiz-option-title">{reg.label}</span>
                          <span className="j-wiz-option-sub">{reg.code}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="j-wiz-field">
                  <span className="j-wiz-label">Environment tier</span>
                  <div className="j-wiz-env-row" role="radiogroup" aria-label="Environment tier">
                    {(['production', 'staging'] as const).map((env) => {
                      const selected = data.environment === env;
                      return (
                        <button
                          key={env}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className="j-wiz-option-card"
                          data-selected={selected ? 'true' : undefined}
                          onClick={() => {
                            updateField('environment', env);
                            playSound('latch');
                          }}
                        >
                          <span className="j-wiz-option-title">
                            {env === 'production' ? 'Production' : 'Staging'}
                          </span>
                          <span className="j-wiz-option-sub">
                            {env === 'production' ? '99.99% SLA · HA' : 'Preview · Auto-sleep'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="j-wiz-summary">
                  <div className="j-wiz-summary-row">
                    <span className="j-wiz-summary-key">Workspace</span>
                    <span className="j-wiz-summary-val">{data.workspaceName}</span>
                  </div>
                  <div className="j-wiz-summary-row">
                    <span className="j-wiz-summary-key">Owner</span>
                    <span className="j-wiz-summary-val">{data.ownerEmail}</span>
                  </div>
                  <div className="j-wiz-summary-row">
                    <span className="j-wiz-summary-key">Topology</span>
                    <span className="j-wiz-summary-val">
                      {regionLabel} · {data.environment}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={data.auditConfirmed}
                  aria-invalid={errors.auditConfirmed ? true : undefined}
                    aria-describedby={errors.auditConfirmed ? `${uid}-auditConfirmed-error` : undefined}
                  className="j-wiz-check-row"
                  onClick={() => {
                    updateField('auditConfirmed', !data.auditConfirmed);
                    playSound('latch');
                  }}
                >
                  <span className="j-msel-check" data-checked={data.auditConfirmed ? 'true' : undefined} aria-hidden="true">
                    <Check size={11} strokeWidth={2.6} />
                  </span>
                  <span>Provision encrypted audit log on launch</span>
                </button>

                {errors.auditConfirmed && (
                  <div id={`${uid}-auditConfirmed-error`} className="j-wb-inline-error" role="alert">
                    <AlertCircle size={12} aria-hidden="true" />
                    <span>{errors.auditConfirmed}</span>
                  </div>
                )}
              </>
            )}
          </PanelWrap>
        </jm.adapter.AnimatePresence>
      </div>

      <div className="j-wiz-footer">
        {completed ? (
          <>
            <button type="button" className="j-btn" data-variant="ghost" data-size="sm" onClick={handleBack}>
              Edit
            </button>
            <button type="button" className="j-btn" data-variant="secondary" data-size="sm" onClick={handleReset}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Start over</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="j-btn"
              data-variant="ghost"
              data-size="sm"
              disabled={step === 0}
              onClick={handleBack}
            >
              Back
            </button>
            <div className="j-wiz-footer-actions">
              <button
                type="button"
                className="j-btn"
                data-variant={step === 2 ? 'signal' : 'primary'}
                data-size="sm"
                onClick={handleNext}
              >
                <span>{step === 2 ? 'Complete setup' : 'Continue'}</span>
                {step < 2 && <ArrowRight size={13} aria-hidden="true" />}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Carousel (Tactile Media / Feature Slide Gallery with Drag & Motion)
// ---------------------------------------------------------------------------

export type CarouselSlide = {
  id: string;
  indexLabel: string;
  category: string;
  title: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  accent?: 'signal' | 'ok' | 'info' | 'warn';
  visual?: 'wave' | 'layers' | 'grid' | 'pulse';
};

export type CarouselProps = {
  id?: string;
  label?: string;
  slides?: readonly CarouselSlide[];
  index?: number;
  defaultIndex?: number;
  loop?: boolean;
  /** Opt in to timed slides. Hover, keyboard focus and reduced motion pause rotation. */
  autoPlay?: boolean;
  intervalMs?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
};

const DEFAULT_CAROUSEL_SLIDES: readonly CarouselSlide[] = [
  {
    id: 'acoustics',
    indexLabel: '01',
    category: 'Acoustics',
    title: 'Zero-Asset Web Audio',
    description: 'Procedural oscillators and filtered noise cues synthesized under 3 KB with zero network fetches.',
    metricLabel: 'Latency',
    metricValue: '0.4 ms',
    accent: 'signal',
    visual: 'wave',
  },
  {
    id: 'geometry',
    indexLabel: '02',
    category: 'Geometry',
    title: 'Concentric Surface Math',
    description: 'Every outer slab, inset tray, and keycap derives exact inner corners from R_outer minus padding.',
    metricLabel: 'Drift',
    metricValue: '0.0 px',
    accent: 'ok',
    visual: 'layers',
  },
  {
    id: 'ramp',
    indexLabel: '03',
    category: 'Color Ramp',
    title: 'Two-Variable Tonal Scale',
    description: 'Six contrast steps computed dynamically via color-mix across warm paper and charcoal hardware slabs.',
    metricLabel: 'Scale',
    metricValue: '6 stops',
    accent: 'info',
    visual: 'grid',
  },
  {
    id: 'physics',
    indexLabel: '04',
    category: 'Physics',
    title: 'Interruptible Springs',
    description: 'Shared-layout pills and drag velocity curves that freeze cleanly under reduced motion or static capture.',
    metricLabel: 'Stiffness',
    metricValue: '430 N/m',
    accent: 'warn',
    visual: 'pulse',
  },
];

const WAVE_HEIGHTS = [16, 28, 42, 22, 48, 36, 52, 30, 44, 24, 34, 18] as const;
const SWATCH_VARS = [
  'var(--juice-w4)',
  'var(--juice-w6)',
  'var(--juice-w12)',
  'var(--juice-w20)',
  'var(--juice-mute)',
  'var(--fill-on)',
] as const;

function SlideGraphic({ visual }: { visual: CarouselSlide['visual'] }) {
  if (visual === 'layers') {
    return (
      <div className="j-car-concentric" aria-hidden="true">
        <div className="j-car-concentric-mid">
          <div className="j-car-concentric-core" />
        </div>
      </div>
    );
  }
  if (visual === 'grid') {
    return (
      <div className="j-car-swatches" aria-hidden="true">
        {SWATCH_VARS.map((bg, i) => (
          <span key={i} className="j-car-swatch" style={{ background: bg }} />
        ))}
      </div>
    );
  }
  if (visual === 'pulse') {
    return (
      <svg className="j-car-curve" viewBox="0 0 156 56" fill="none" aria-hidden="true">
        <line x1="0" y1="28" x2="156" y2="28" stroke="var(--juice-w12)" strokeWidth="1" strokeDasharray="3 3" />
        <path
          d="M 4 48 C 22 48, 30 6, 48 12 C 62 17, 68 38, 86 31 C 102 25, 114 29, 152 28"
          stroke="var(--juice-warn)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="48" cy="12" r="3.5" fill="var(--juice-warn)" />
        <circle cx="152" cy="28" r="3.5" fill="var(--fill-on)" />
      </svg>
    );
  }
  return (
    <div className="j-car-bars" aria-hidden="true">
      {WAVE_HEIGHTS.map((h, i) => (
        <span
          key={i}
          className="j-car-bar"
          data-peak={h >= 44 ? 'true' : undefined}
          style={{ height: h }}
        />
      ))}
    </div>
  );
}

export function Carousel({
  id = 'carousel',
  label = 'Studio showcase',
  slides = DEFAULT_CAROUSEL_SLIDES,
  index: controlledIndex,
  defaultIndex = 0,
  loop = true,
  autoPlay = false,
  intervalMs = 5000,
  onIndexChange,
  className,
}: CarouselProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const dotGroupId = useId();
  const total = Math.max(1, slides.length);

  const [rawIndex, setIndex] = useControllableState<number>({
    value: controlledIndex,
    defaultValue: Math.min(total - 1, Math.max(0, defaultIndex)),
    onChange: onIndexChange,
  });

  const currentIndex = ((rawIndex % total) + total) % total;
  const [dir, setDir] = useState<1 | -1>(1);
  const [dragX, setDragX] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const dragStartRef = useRef<{ x: number; pointerId: number } | null>(null);

  const goTo = useCallback(
    (nextIdx: number, sound: 'swipe' | 'tap' = 'tap') => {
      if (total <= 1) return;
      const target = loop
        ? ((nextIdx % total) + total) % total
        : Math.min(total - 1, Math.max(0, nextIdx));
      if (target === currentIndex) return;
      setDir(nextIdx >= currentIndex ? 1 : -1);
      setIndex(target);
      playSound(sound);
    },
    [currentIndex, loop, playSound, setIndex, total],
  );

  const next = useCallback(() => goTo(currentIndex + 1, 'swipe'), [currentIndex, goTo]);
  const prev = useCallback(() => goTo(currentIndex - 1, 'swipe'), [currentIndex, goTo]);
  useEffect(() => {
    if (!autoPlay || !jm.active || hovered || focused || paused || dragX !== null || total < 2 || (!loop && currentIndex === total - 1)) return;
    const timer = window.setTimeout(next, Number.isFinite(intervalMs) ? Math.max(100, intervalMs) : 5000);
    return () => window.clearTimeout(timer);
  }, [autoPlay, currentIndex, dragX, focused, hovered, intervalMs, jm.active, loop, next, paused, total]);

  const slide = slides[currentIndex] ?? slides[0];

  useJuiceAgentNode(
    id,
    'Carousel',
    {
      index: currentIndex,
      total: slides.length,
      currentSlideId: slide?.id ?? null,
    },
    {
      next,
      prev,
      goTo: (idx?: number) => {
        if (typeof idx === 'number') goTo(idx, 'tap');
      },
    },
  );

  const MotionDiv = jm.adapter.div;
  const canPrev = total > 1 && (loop || currentIndex > 0);
  const canNext = total > 1 && (loop || currentIndex < total - 1);

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (start?.pointerId !== event.pointerId) return;
    dragStartRef.current = null;
    setDragX(null);
    if (event.type !== 'pointerup') return;
    const distance = event.clientX - start.x;
    if (distance <= -36) next();
    if (distance >= 36) prev();
  };

  return (
    <div id={id} className={clsx('j-slab j-wb-card', className)}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => setFocused(e.currentTarget.contains(e.relatedTarget))}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
        else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
        else if (e.key === 'End') { e.preventDefault(); goTo(total - 1); }
      }}>
      <div className="j-wb-head">
        <span className="j-wb-title">{label}</span>
        <div className="j-car-head-right">
          <span className="j-car-counter" aria-live="polite">
            {slides.length ? currentIndex + 1 : 0} / {slides.length}
          </span>
          <div className="j-car-arrows">
            {autoPlay && jm.active && total > 1 && <button type="button" className="j-cal-nav-btn"
              onClick={() => setPaused(!paused)} aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}>
              {paused ? 'Resume' : 'Pause'}
            </button>}
            <button
              type="button"
              className="j-cal-nav-btn"
              aria-label="Previous slide"
              disabled={!canPrev}
              onClick={prev}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="j-cal-nav-btn"
              aria-label="Next slide"
              disabled={!canNext}
              onClick={next}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        className="j-car-viewport"
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        style={{ touchAction: 'pan-y' }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || total < 2) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragStartRef.current = { x: event.clientX, pointerId: event.pointerId };
          setDragX(0);
        }}
        onPointerMove={(event) => {
          if (dragStartRef.current?.pointerId !== event.pointerId) return;
          setDragX(Math.max(-80, Math.min(80, (event.clientX - dragStartRef.current.x) * 0.45)));
        }}
        onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      >
        <jm.adapter.AnimatePresence initial={false}>
          {slide && <MotionDiv
              key={slide.id}
              className="j-car-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${currentIndex + 1} of ${slides.length}: ${slide.title}`}
              initial={jm.active ? { opacity: 0, x: dir * 28 } : false}
              animate={{ opacity: 1, x: jm.active ? dragX ?? 0 : 0 }}
              transition={jm.spring(dragX === null ? 'fluid' : 'instant')}
              style={{ transition: 'none' }}
            >
              <div className="j-car-visual">
                <span className="j-car-visual-tag">{slide.indexLabel}</span>
                <SlideGraphic visual={slide.visual} />
                <span className="j-car-visual-metric">
                  <span style={{ color: 'var(--juice-mute)' }}>{slide.metricLabel}</span>
                  <span>{slide.metricValue}</span>
                </span>
              </div>

              <div className="j-car-copy">
                <span className="j-car-cat" data-accent={slide.accent ?? 'signal'}>
                  {slide.category}
                </span>
                <h3 className="j-car-slide-title">{slide.title}</h3>
                <p className="j-car-slide-desc">{slide.description}</p>
              </div>
            </MotionDiv>}
        </jm.adapter.AnimatePresence>
        {!slide && <div className="j-msel-empty">No slides available</div>}
      </div>

      <div className="j-car-dots-row">
        <div className="j-car-dots" role="tablist" aria-label="Slide indicators">
          {slides.map((item, idx) => {
            const isActive = idx === currentIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Go to slide ${idx + 1}: ${item.title}`}
                className="j-car-dot-btn"
                data-active={isActive ? 'true' : undefined}
                onClick={() => goTo(idx, 'tap')}
              >
                {isActive ? (
                  <jm.adapter.span className="j-car-dot-pill"
                    layoutId={jm.active ? `j-car-dot-${dotGroupId}` : undefined}
                    transition={jm.spring('tactile')}
                    style={{ width: 22, background: 'var(--juice-signal)', transition: 'none' }} />
                ) : <span className="j-car-dot-pill" />}
              </button>
            );
          })}
        </div>
        <span className="j-car-hint">Drag or use ← →</span>
      </div>
    </div>
  );
}
