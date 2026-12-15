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
import { inertValue } from './react-compat.ts';
import { useContentHeight } from './height-motion.ts';
import { juiceTiming } from './motion-tokens.ts';
import { pressEvents } from './press.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';
import { Button } from './button.tsx';
import { JuicePortal } from './components-composable.tsx';
import { floatingEntrance, floatingRest, useFloatingPosition } from './components-portal-floating.tsx';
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
      (drawer?.querySelector<HTMLButtonElement>('[aria-current]') ?? drawer?.querySelector('button') ?? drawer)?.focus({ preventScroll: true });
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
      searchInputRef.current?.focus({ preventScroll: true });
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
      {...pressEvents}
      data-animate={jm.active ? undefined : 'off'}
      className={clsx('j-slab j-wb-card', className)}
      data-width="wide"
      data-full-width={fullWidth ? 'true' : undefined}
    >
      <header className="j-hdr-bar">
        <button
          type="button"
          className="j-hdr-brand j-press-row" data-motion-press="true"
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

        <nav className="j-hdr-nav" style={{ overflowX: 'auto' }} aria-label="Primary navigation" onKeyDown={onNavKeyDown}>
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
                    transition={jm.spring('tactile', { bounded: true })}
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
            className="j-hdr-search-chip j-press-icon" data-motion-press="true"
            aria-label="Open quick search"
            aria-expanded={searchOpen}
            aria-controls={searchPanelId}
            data-open={searchOpen ? 'true' : undefined}
            onClick={() => toggleSearch()}
          >
            <Search size={12} aria-hidden="true" />
          </button>

          <Button
            className="j-hdr-cta"
            variant="signal"
            size="xs"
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
          </Button>

          <button
            ref={menuBtnRef}
            type="button"
            className="j-hdr-menu-btn j-press-icon" data-motion-press="true"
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
          <div key={panel} aria-hidden={!open || undefined} inert={open ? undefined : inertValue} style={{ display: 'contents' }}>
            <Presence initial={false}>
              {open && (
                <MotionDiv
                  key={panel}
                  initial={jm.active ? { height: 0, opacity: 0 } : false}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0, transition: { duration: jm.active ? juiceTiming.collapse.duration / 1000 : 0, ease: [0.32, 0, 0.28, 1] } }}
                  transition={{ duration: jm.active ? juiceTiming.expand.duration / 1000 : 0, ease: [0.32, 0, 0.2, 1] }}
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

        <div className="j-ftr-columns" role="navigation" aria-label="Footer navigation">
          {columns.map((col) => (
            <div key={col.title} className="j-ftr-col">
              <span className="j-ftr-col-title">{col.title}</span>
              {col.links.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="j-ftr-link"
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
                <Button type="submit">Subscribe</Button>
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

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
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

// Keep local time only for "today". UTC calendar arithmetic avoids DST gaps and the
// numeric Date constructor's interpretation of years 01–99 as 1901–1999.
function getTodayIso(): string {
  const now = new Date();
  return [String(now.getFullYear()).padStart(4, '0'), pad2(now.getMonth() + 1), pad2(now.getDate())].join('-');
}

function utcDay(iso: string) {
  return new Date(iso + 'T00:00:00Z');
}

function calendarIso(date: Date): string | null {
  const year = date.getUTCFullYear();
  return year >= 1 && year <= 9999 ? date.toISOString().slice(0, 10) : null;
}

function isCalendarDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && calendarIso(utcDay(value)) === value;
}

function validCalendarRange(range: DateRange | null): DateRange {
  return {
    start: isCalendarDay(range?.start) ? range.start : null,
    end: isCalendarDay(range?.end) ? range.end : null,
  };
}

function addDaysIso(iso: string, delta: number): string {
  const date = utcDay(iso);
  date.setUTCDate(date.getUTCDate() + delta);
  return calendarIso(date) ?? (delta < 0 ? '0001-01-01' : '9999-12-31');
}

function firstCalendarDay(initialMonth: string | undefined, range: DateRange | undefined, today: string) {
  const { start, end } = range ? validCalendarRange(range) : { start: addDaysIso(today, -6), end: today };
  const anchor = range ? start ?? end ?? today : today;
  const month = initialMonth && isCalendarDay(initialMonth + '-01') ? initialMonth : anchor.slice(0, 7);
  return [start, end, today].find((iso) => iso?.slice(0, 7) === month) ?? month + '-01';
}

function moveCalendarMonth(iso: string, delta: number): string | null {
  const date = utcDay(iso);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + delta + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return calendarIso(date);
}

function formatShortDate(iso: string): string {
  return MONTH_SHORT[Number(iso.slice(5, 7)) - 1] + ' ' + Number(iso.slice(8));
}

function buildMonthGrid(month: string) {
  const first = utcDay(month + '-01');
  const offset = first.getUTCDay();
  return Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: 7 }, (_, col) => {
      const date = new Date(first);
      date.setUTCDate(1 - offset + row * 7 + col);
      return calendarIso(date);
    }),
  );
}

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
  const gridId = useId();
  const summaryId = gridId + '-summary';
  // Hydrate the server's calendar even when the browser is on a different local day.
  const [todayIso, setTodayIso] = useState(() => {
    const rendered = typeof document !== 'undefined' && document.getElementById(gridId)?.dataset.todayIso;
    return isCalendarDay(rendered) ? rendered : getTodayIso();
  });

  const presets = useMemo(() => {
    const last = utcDay(todayIso);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    return [
      { id: 'last-7d', label: 'Last 7d', range: { start: addDaysIso(todayIso, -6), end: todayIso } },
      { id: 'last-14d', label: 'Last 14d', range: { start: addDaysIso(todayIso, -13), end: todayIso } },
      { id: 'this-month', label: 'This month', range: { start: todayIso.slice(0, 7) + '-01', end: calendarIso(last) } },
    ] as const;
  }, [todayIso]);

  // A null value means the untouched default preset. An explicitly cleared range
  // is an object with both endpoints null, and must stay cleared.
  const [value, setRange] = useControllableState<DateRange | null>({
    value: controlledValue,
    defaultValue: defaultValue ?? null,
    onChange: (next) => {
      if (next) onChange?.(next);
    },
  });
  const { start, end } = validCalendarRange(value ?? presets[0].range);
  const anchor = start ?? end;
  const picking = !!anchor && !(start && end);
  const activePreset = presets.find((p) => p.range.start === start && p.range.end === end)?.id ?? null;
  const dayCount = start && end
    ? Math.abs(utcDay(end).getTime() - utcDay(start).getTime()) / 86_400_000 + 1
    : anchor ? 1 : 0;

  // The tab stop owns the visible month. Moving it never commits a selection.
  const [cursor, setCursor] = useState(() => firstCalendarDay(initialMonth, controlledValue ?? defaultValue, todayIso));
  const month = cursor.slice(0, 7);
  const viewYear = Number(month.slice(0, 4));
  const viewMonth = Number(month.slice(5));
  const monthTitle = MONTH_NAMES[viewMonth - 1] + ' ' + month.slice(0, 4);
  const weeks = useMemo(() => buildMonthGrid(month), [month]);
  const [preview, setPreview] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const activeDay = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef(false);
  const latestCursor = useRef(cursor);

  useIsomorphicLayoutEffect(() => {
    const local = getTodayIso();
    if (local === todayIso) return;
    setTodayIso(local);
    latestCursor.current = firstCalendarDay(initialMonth, controlledValue ?? defaultValue, local);
    setCursor(latestCursor.current);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    activeDay.current?.focus();
  }, [cursor]);

  function moveTo(iso: string, focus = false) {
    const grid = gridRef.current;
    const focusGrid = focus || !!grid?.contains(grid.ownerDocument.activeElement);
    // Read the latest target even for consecutive bridge actions in one React batch.
    latestCursor.current = iso;
    setPreview(null);
    setCursor(iso);
    pendingFocus.current = focusGrid && cursor !== iso;
    if (focusGrid && cursor === iso) activeDay.current?.focus();
  }

  function shiftMonth(delta: number) {
    const target = moveCalendarMonth(latestCursor.current, delta);
    if (!target) return false;
    moveTo(target);
    playSound('tap');
  }

  function goToday() {
    moveTo(todayIso, true);
    playSound('pop');
  }

  function selectDate(iso: unknown, focus = false) {
    if (!isCalendarDay(iso)) return false;
    moveTo(iso, focus);
    setRange((previous) => {
      const { start, end } = validCalendarRange(previous);
      const anchor = start ?? end;
      if (!anchor || (start && end)) return { start: iso, end: null };
      return iso < anchor ? { start: iso, end: anchor } : { start: anchor, end: iso };
    });
    playSound(picking ? 'latch' : 'tick');
  }

  function applyPreset(id: unknown) {
    const presetId = id === '7d' || id === '14d' ? 'last-' + id : id;
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return false;
    moveTo(preset.range.start);
    setRange({ ...preset.range });
    playSound('pop');
  }

  function clearRange() {
    setRange({ start: null, end: null });
    setPreview(null);
    playSound('tap');
  }

  function handleDayKey(event: ReactKeyboardEvent<HTMLButtonElement>, iso: string, col: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    let target: string | null;
    switch (event.key) {
      case 'ArrowRight': target = addDaysIso(iso, rtl ? -1 : 1); break;
      case 'ArrowLeft': target = addDaysIso(iso, rtl ? 1 : -1); break;
      case 'ArrowUp': target = addDaysIso(iso, -7); break;
      case 'ArrowDown': target = addDaysIso(iso, 7); break;
      case 'Home': target = addDaysIso(iso, -col); break;
      case 'End': target = addDaysIso(iso, 6 - col); break;
      case 'PageUp': target = moveCalendarMonth(iso, event.shiftKey ? -12 : -1); break;
      case 'PageDown': target = moveCalendarMonth(iso, event.shiftKey ? 12 : 1); break;
      default:
        if (event.key === 'Enter' && event.repeat) event.preventDefault();
        return;
    }
    event.preventDefault();
    if (!target || target === iso) return;
    moveTo(target, true);
    playSound(event.key.startsWith('Page') ? 'tap' : 'tick');
  }

  useJuiceAgentNode(
    id,
    'CalendarRangePicker',
    { start, end, viewYear, viewMonth, dayCount, activePreset },
    {
      selectDate: (iso?: string) => selectDate(iso),
      setRange: (next?: DateRange) => {
        if (!next || typeof next !== 'object' || !('start' in next || 'end' in next)) return false;
        const { start = null, end = null } = next;
        if ((start !== null && !isCalendarDay(start)) || (end !== null && !isCalendarDay(end))) return false;
        setRange({ start, end });
        setPreview(null);
        playSound('latch');
      },
      applyPreset,
      prevMonth: () => shiftMonth(-1),
      nextMonth: () => shiftMonth(1),
      goToday,
      clear: clearRange,
    },
  );

  const bound = picking ? preview : end;
  const lo = anchor && bound && bound < anchor ? bound : anchor;
  const hi = anchor && bound && bound > anchor ? bound : anchor;

  function renderDay(iso: string | null, col: number) {
    if (!iso) return <div key={col} role="gridcell" aria-disabled="true" />;
    const isToday = iso === todayIso;
    const outside = iso.slice(0, 7) !== month;
    const selected = iso === start || iso === end;
    const between = !!lo && !!hi && iso >= lo && iso <= hi;
    const inRange = between && !picking && !selected;
    const inPreview = between && picking && !selected;
    const edge = !selected ? undefined : lo === hi ? 'single' : iso === lo ? 'start' : 'end';

    return (
      <div key={iso} role="gridcell" aria-selected={selected || inRange}>
        <button
          type="button"
          ref={iso === cursor ? activeDay : undefined}
          tabIndex={iso === cursor ? 0 : -1}
          className="j-cal-day"
          aria-current={isToday ? 'date' : undefined}
          aria-label={formatShortDate(iso) + ', ' + iso.slice(0, 4) + (isToday ? ', today' : '')}
          aria-pressed={selected || inRange}
          data-outside={outside ? 'true' : undefined}
          data-col={col}
          data-edge={edge}
          data-in-range={inRange ? 'true' : undefined}
          data-preview={inPreview ? 'true' : undefined}
          data-preview-edge={inPreview && iso === preview ? iso === lo ? 'start' : 'end' : undefined}
          onPointerMove={(event) => {
            if (picking && event.pointerType !== 'touch' && preview !== iso) setPreview(iso);
          }}
          onFocus={(event) => {
            if (!outside && cursor !== iso) {
              latestCursor.current = iso;
              setCursor(iso);
            }
            if (picking && event.currentTarget.matches(':focus-visible')) setPreview(iso);
          }}
          onBlur={() => setPreview(null)}
          onClick={() => selectDate(iso, true)}
          onKeyDown={(event) => handleDayKey(event, iso, col)}
        >
          <span>{Number(iso.slice(8))}</span>
          {isToday && <span className="j-cal-today-dot" aria-hidden="true" />}
        </button>
      </div>
    );
  }

  let summaryText = 'Select start & end date';
  if (start && end) {
    const firstYear = start.slice(0, 4);
    const lastYear = end.slice(0, 4);
    const last = formatShortDate(end) + ', ' + lastYear;
    const first = formatShortDate(start) + (firstYear === lastYear ? '' : ', ' + firstYear);
    summaryText = start === end ? last : first + ' – ' + last;
  } else if (anchor) {
    const picked = formatShortDate(anchor) + ', ' + anchor.slice(0, 4);
    summaryText = start ? picked + ' – Pick end date' : 'Pick start date – ' + picked;
  }

  return (
    <div id={id} {...pressEvents} data-animate={jm.active ? undefined : 'off'} className={clsx('j-slab j-wb-card j-cal', className)} data-width="compact">
      <div className="j-wb-head">
        <span className="j-wb-title">
          <Calendar size={14} aria-hidden="true" style={{ color: 'var(--juice-signal)' }} />
          <span>Date range</span>
        </span>
        {dayCount > 0 ? (
          <Badge tone="signal" size="xs">
            <span className="j-wb-num" dir="auto">
              {dayCount} {dayCount === 1 ? 'day' : 'days'}
            </span>
          </Badge>
        ) : (
          <span className="j-wb-sub">Pick dates</span>
        )}
      </div>

      <div className="j-cal-presets" role="group" aria-label="Quick date presets">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            className="j-cal-preset-btn"
            aria-pressed={activePreset === p.id}
            data-active={activePreset === p.id ? 'true' : undefined}
            onClick={() => applyPreset(p.id)}
          >
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      <div className="j-cal-body">
        <div className="j-cal-nav">
          <span className="j-cal-month-label" aria-live="polite" aria-atomic="true">
            {monthTitle}
          </span>
          <div className="j-cal-nav-controls">
            <button type="button" className="j-cal-nav-btn" aria-controls={gridId} onClick={goToday}>
              Today
            </button>
            <button
              type="button"
              className="j-cal-nav-btn"
              aria-controls={gridId}
              aria-label="Previous month"
              aria-disabled={month === '0001-01' || undefined}
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="j-cal-nav-btn"
              aria-controls={gridId}
              aria-label="Next month"
              aria-disabled={month === '9999-12' || undefined}
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={gridRef}
          id={gridId}
          data-today-iso={todayIso}
          className="j-cal-grid"
          role="grid"
          aria-label={monthTitle}
          aria-describedby={summaryId}
          aria-multiselectable="true"
          onPointerLeave={() => setPreview(null)}
        >
          <div className="j-cal-weekdays" role="row">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="j-cal-weekday" role="columnheader" aria-label={weekday}>
                {weekday.slice(0, 2)}
              </span>
            ))}
          </div>
          {weeks.map((week) => (
            <div key={week[0] ?? week[6] ?? 'empty'} className="j-cal-week" role="row">
              {week.map(renderDay)}
            </div>
          ))}
        </div>
      </div>

      <div className="j-cal-footer">
        <div id={summaryId} className="j-cal-summary" role="status" aria-atomic="true">
          <span className={!anchor ? 'j-cal-summary-empty' : undefined}>{summaryText}</span>
        </div>
        {anchor && (
          <button
            type="button"
            className="j-btn"
            data-variant="ghost"
            data-size="xs"
            onClick={() => {
              clearRange();
              activeDay.current?.focus();
            }}
          >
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
      initial={jm.active ? floatingEntrance : false}
      animate={floatingRest}
      exit={{ ...floatingEntrance, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 0.72, 0.24, 1] } }}
      transition={jm.spring('sheet', { bounded: true })}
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
    <div id={id} {...pressEvents} ref={rootRef} className={clsx('j-slab j-wb-card', className)} data-width="compact" data-animate={jm.active ? undefined : 'off'}>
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
                    className="j-msel-tag-remove j-press-icon" data-motion-press="true"
                    aria-label={`Remove ${opt.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOption(opt.value);
                      inputRef.current?.focus();
                    }}
                  >
                    <X size={14} aria-hidden="true" />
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
            className="j-msel-icon-btn j-press-row" data-motion-press="true"
            aria-label={open ? 'Collapse options' : 'Expand options'}
            aria-expanded={open}
            onClick={(e) => {
              e.stopPropagation();
              if (open) setOpen(false);
              else focusInputAndOpen();
              playSound(open ? 'tap' : 'pop');
            }}
          >
            <ChevronDown size={16} aria-hidden="true" className="j-reveal-arrow" />
          </button>
        </div>
      </div>

      <JuicePortal>
        <div inert={open ? undefined : inertValue} aria-hidden={!open || undefined} style={{ display: 'contents' }}>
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
                      className="j-msel-option j-press-row"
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

  const stageRef = useContentHeight(jm.active);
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
    <div id={id} {...pressEvents} className={clsx('j-slab j-wb-card', className)} data-animate={jm.active ? undefined : 'off'}>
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
            transition={jm.spring('tactile', { bounded: true })}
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

      <div className="j-wiz-stage"><div ref={stageRef} className="j-wiz-content">
        <jm.adapter.AnimatePresence initial={false} mode="popLayout">
          <PanelWrap
            key={panelKey} data-wizard-panel={panelKey} className="j-wiz-panel"
            initial={jm.active ? { opacity: .16, x: stepDir * 18 } : false}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: jm.active ? juiceTiming.paint.duration / 1000 : 0, ease: [0.22, 1, 0.36, 1] } }}
            transition={jm.spring('fluid')}
          >
            {completed ? (
              <div className="j-wiz-complete" role="status" aria-live="polite">
                <div className="j-wiz-complete-head">
                  <span className="j-wiz-complete-icon" aria-hidden="true">
                    <Check size={16} strokeWidth={2.5} />
                  </span>
                  <div>
                    <div style={{ font: 'var(--juice-type-item)' }}>Workspace ready</div>
                    <div style={{ font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' }}>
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
      </div></div>

      <div className="j-wiz-footer">
        {completed ? (
          <>
            <Button variant="ghost" size="sm" onClick={handleBack}>Edit</Button>
            <Button variant="secondary" leftIcon={<RotateCcw size={13} aria-hidden="true" />} onClick={handleReset}>
              Start over
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" size="sm" disabled={step === 0} onClick={handleBack}>
              Back
            </Button>
            <div className="j-wiz-footer-actions">
              <Button
                variant={step === 2 ? 'signal' : 'primary'}
                onClick={handleNext}
                rightIcon={step < 2 && <ArrowRight size={13} aria-hidden="true" />}
              >
                <span>{step === 2 ? 'Complete setup' : 'Continue'}</span>
              </Button>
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
  const total = Math.max(1, slides.length);

  const [rawIndex, setIndex] = useControllableState<number>({
    value: controlledIndex,
    defaultValue: Math.min(total - 1, Math.max(0, defaultIndex)),
    onChange: onIndexChange,
  });

  const currentIndex = Number.isInteger(rawIndex) ? ((rawIndex % total) + total) % total : 0;
  const stage = useContentHeight(jm.active, false);
  const [travel, setTravel] = useState({ target: currentIndex, direction: 1 });
  const [strip, setStrip] = useState({ slot: 0, index: currentIndex, pages: new Map([[0, currentIndex]]) });
  // One transform carries every visible page. Even a rapid reversal cannot
  // separate the outgoing page from the incoming one.
  if (strip.index !== currentIndex) {
    const direction = travel.target === currentIndex ? travel.direction : Math.sign(currentIndex - strip.index);
    const slot = jm.active ? strip.slot + direction : 0;
    const pages = jm.active ? new Map(strip.pages) : new Map<number, number>();
    // Autoplay can advance again before a spring finishes.
    for (const key of pages.keys()) if (Math.abs(slot - key) > 4) pages.delete(key);
    pages.set(slot, currentIndex);
    setStrip({ slot, index: currentIndex, pages });
  }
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
      const rtl = stage.current && getComputedStyle(stage.current).direction === 'rtl';
      setTravel({ target, direction: (nextIdx >= currentIndex) !== rtl ? 1 : -1 });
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
  const [dots] = useState(() => new Map<string, HTMLButtonElement>());
  const { rail, pill, ready } = useSegmentedIndicator(dots, slide?.id, 'tactile');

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
        if (typeof idx === 'number' && Number.isInteger(idx)) goTo(idx, 'tap');
      },
    },
  );


  useIsomorphicLayoutEffect(() => {
    const activeDot = slide && dots.get(slide.id);
    if (activeDot?.parentElement?.contains(activeDot.ownerDocument.activeElement)) {
      activeDot.focus({ preventScroll: true });
    }
  }, [dots, slide?.id]);

  const MotionDiv = jm.active ? jm.adapter.div : 'div';
  const canPrev = total > 1 && (loop || currentIndex > 0);
  const canNext = total > 1 && (loop || currentIndex < total - 1);

  const pages = jm.active ? new Map(strip.pages) : new Map([[strip.slot, currentIndex]]);
  if (dragX && jm.active) {
    const side = Math.sign(dragX);
    const rtl = stage.current && getComputedStyle(stage.current).direction === 'rtl';
    const neighbor = currentIndex + (rtl ? side : -side);
    if (loop || (neighbor >= 0 && neighbor < total)) pages.set(strip.slot - side, (neighbor + total) % total);
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (start?.pointerId !== event.pointerId) return;
    dragStartRef.current = null;
    setDragX(null);
    if (event.type !== 'pointerup') return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const distance = (event.clientX - start.x) * (rtl ? -1 : 1);
    if (distance <= -36) next();
    if (distance >= 36) prev();
  };

  return (
    <div id={id} className={clsx('j-slab j-wb-card', className)} data-animate={jm.active ? undefined : 'off'}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => setFocused(e.currentTarget.contains(e.relatedTarget))}
      onKeyDown={(e) => {
        const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
        if (e.key === 'ArrowRight') { e.preventDefault(); rtl ? prev() : next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); rtl ? next() : prev(); }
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
          const dx = event.clientX - dragStartRef.current.x;
          setDragX(Math.max(-85, Math.min(85, dx / event.currentTarget.clientWidth * 100)));
        }}
        onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      >
        <MotionDiv className="j-car-stage" ref={stage} {...(jm.active && {
          initial: false,
          animate: { x: `${-strip.slot * 100 + (dragX ?? 0)}%` },
          transition: jm.spring(dragX === null ? 'tactile' : 'instant', { bounded: true }),
          onAnimationComplete: () => {
            if (strip.pages.size > 1 && dragX === null) {
              setStrip(previous => previous === strip
                ? { ...previous, pages: new Map([[previous.slot, previous.index]]) } : previous);
            }
          },
        })}>
          {Array.from(pages, ([slot, index]) => {
            const slide = slides[index];
            if (!slide) return null;
            const active = slot === strip.slot;
            return <div key={slot} className="j-car-slide" data-slide={slide.id}
              style={{ left: jm.active ? `${slot * 100}%` : 0, position: active ? 'relative' : 'absolute' }}
              role="group" aria-roledescription="slide" aria-hidden={!active || undefined}
              inert={active ? undefined : inertValue}
              aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}>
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
            </div>;
          })}
        </MotionDiv>
        {!slide && <div className="j-msel-empty">No slides available</div>}
      </div>

      <div className="j-car-dots-row">
        <div className="j-car-dots" role="tablist" aria-label="Slide indicators" data-indicator={ready || undefined}>
          <span ref={rail} aria-hidden="true" className="j-seg-indicator" style={{ visibility: ready ? undefined : 'hidden' }}>
            <span ref={pill} className="j-car-marker" />
          </span>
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
                ref={button => {
                  if (button) dots.set(item.id, button);
                  else dots.delete(item.id);
                }}
                tabIndex={isActive ? 0 : -1}
                data-active={isActive ? 'true' : undefined}
                onClick={() => goTo(idx, 'tap')}
              >
                <span className="j-car-dot-pill" />
              </button>
            );
          })}
        </div>
        <span className="j-car-hint">Drag or use ← →</span>
      </div>
    </div>
  );
}
