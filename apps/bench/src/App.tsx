import { useCallback, useEffect, useRef, useState } from 'react';
import { IconButton, JuiceProvider, Kbd, useJuice } from '@tokenroll/juice';
import { Check, Copy, Moon, Search, Sun, X } from 'lucide-react';
import { JuiceMark } from './brand-mark.tsx';
import { resolveComponentView, type ComponentViewTarget } from './component-meta.ts';
import { ComponentsPage } from './components-page.tsx';
import { HomePage } from './home-page.tsx';
import {
  CommandPaletteModal,
  DocsPage,
  resolveDocSection,
  type DocSectionId,
  type SitePage,
} from './site-views.tsx';

type RouteState = {
  page: SitePage;
  doc: DocSectionId;
  componentView: ComponentViewTarget;
};

const HOME_ROUTE: RouteState = { page: 'home', doc: 'introduction', componentView: 'overview' };

function parseHashRoute(): RouteState {
  if (typeof window === 'undefined') return HOME_ROUTE;
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return HOME_ROUTE;

  const [pathPart = '', queryPart = ''] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart);

  if (segments[0] === 'components') {
    const slug = segments[1] ? decodeURIComponent(segments[1]) : params.get('inspect');
    return { page: 'components', doc: 'introduction', componentView: resolveComponentView(slug) };
  }
  if (segments[0] === 'docs') {
    return { page: 'docs', doc: resolveDocSection(segments[1]), componentView: 'overview' };
  }
  // Legacy sound studio bookmarks land on the short migration note inside Docs.
  if (segments[0] === 'sounds') {
    return { page: 'docs', doc: 'sound-migration', componentView: 'overview' };
  }
  return HOME_ROUTE;
}

function formatHashRoute(route: RouteState): string {
  if (route.page === 'home') return '#/';
  if (route.page === 'components') {
    return `#/components/${encodeURIComponent(route.componentView)}`;
  }
  return route.doc === 'introduction' ? '#/docs' : `#/docs/${route.doc}`;
}

function GithubMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.66.5 12.02c0 5.09 3.29 9.4 7.86 10.93.58.1.79-.25.79-.56v-2.02c-3.2.7-3.88-1.38-3.88-1.38-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.96 10.96 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.41-5.27 5.69.42.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.53 11.53 0 0 0 23.5 12.02C23.5 5.66 18.35.5 12 .5Z" />
    </svg>
  );
}

export type StudioAccentId = 'juice' | 'cobalt' | 'lime' | 'berry';

export type StudioAccentSpec = {
  id: StudioAccentId;
  label: string;
  light: string;
  dark: string;
  onSignal: string;
  inkLight: string;
  inkDark: string;
  tintLight: string;
};

export const STUDIO_ACCENTS: readonly StudioAccentSpec[] = [
  {
    id: 'juice',
    label: 'Juice',
    light: '#ff5a1f',
    dark: '#ff6a2e',
    onSignal: '#0f0f0e',
    inkLight: '#d23d06',
    inkDark: '#ff8552',
    tintLight: '#ffe9df',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    light: '#3d63ff',
    dark: '#6484ff',
    onSignal: '#ffffff',
    inkLight: '#2445d4',
    inkDark: '#8aa3ff',
    tintLight: '#e4ebff',
  },
  {
    id: 'lime',
    label: 'Lime',
    light: '#2fbf5b',
    dark: '#45d472',
    onSignal: '#0f0f0e',
    inkLight: '#147a35',
    inkDark: '#6be392',
    tintLight: '#dcfbe6',
  },
  {
    id: 'berry',
    label: 'Berry',
    light: '#ff3d7a',
    dark: '#ff6395',
    onSignal: '#ffffff',
    inkLight: '#c91e56',
    inkDark: '#ff88ae',
    tintLight: '#ffe3ec',
  },
];

export function getAccentSpec(id: StudioAccentId): StudioAccentSpec {
  return STUDIO_ACCENTS.find((a) => a.id === id) ?? STUDIO_ACCENTS[0]!;
}

type CopyState = 'idle' | 'copied' | 'failed';

function SiteShell() {
  const { theme, setTheme } = useJuice();
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute());
  const [accent, setAccent] = useState<StudioAccentId>('juice');
  const [commandOpen, setCommandOpen] = useState(false);
  const [skillCopy, setSkillCopy] = useState<CopyState>('idle');
  const skillTimer = useRef<number | null>(null);

  const spec = getAccentSpec(accent);

  // Keep the overscroll canvas and native form controls in step with the theme.
  useEffect(() => {
    const html = document.documentElement;
    html.style.background = theme === 'dark' ? '#0c0c0b' : '#f6f6f4';
    html.style.colorScheme = theme;
  }, [theme]);

  // Normalize legacy `#/components?inspect=<id>` and alias slugs to the canonical URL.
  useEffect(() => {
    if (route.page === 'home') return;
    const canonical = formatHashRoute(route);
    if (window.location.hash !== canonical) {
      window.history.replaceState(null, '', canonical);
    }
  }, [route]);

  // Plain `<a href="#/…">` links and Back/Forward both arrive here.
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // ⌘K / Ctrl+K and "/" open search.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !commandOpen) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        const editable =
          tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable;
        if (!editable) {
          e.preventDefault();
          setCommandOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen]);

  useEffect(
    () => () => {
      if (skillTimer.current) window.clearTimeout(skillTimer.current);
    },
    [],
  );

  const commitRoute = useCallback((next: RouteState) => {
    setRoute(next);
    const nextHash = formatHashRoute(next);
    if (!(next.page === 'home' && !window.location.hash) && window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navigatePage = useCallback(
    (page: SitePage) => {
      commitRoute({ page, doc: 'introduction', componentView: 'overview' });
    },
    [commitRoute],
  );

  const navigateDoc = useCallback(
    (docId?: string) => {
      commitRoute({ page: 'docs', doc: resolveDocSection(docId), componentView: 'overview' });
    },
    [commitRoute],
  );

  const navigateToComponent = useCallback(
    (targetId: ComponentViewTarget) => {
      commitRoute({
        page: 'components',
        doc: 'introduction',
        componentView: resolveComponentView(targetId),
      });
    },
    [commitRoute],
  );

  const copyFooterSkill = async () => {
    let next: CopyState = 'copied';
    try {
      await navigator.clipboard.writeText('npx skills add TokenRollAI/juice');
    } catch {
      next = 'failed';
    }
    setSkillCopy(next);
    if (skillTimer.current) window.clearTimeout(skillTimer.current);
    skillTimer.current = window.setTimeout(() => setSkillCopy('idle'), 1800);
  };

  const navItems: ReadonlyArray<{ id: Exclude<SitePage, 'home'>; label: string; href: string }> = [
    { id: 'components', label: 'Components', href: '#/components/overview' },
    { id: 'docs', label: 'Docs', href: '#/docs' },
  ];

  const isDark = theme === 'dark';

  return (
    <div
      className="site-shell"
      data-accent={accent}
      style={{
        ['--site-acc-light' as string]: spec.light,
        ['--site-acc-dark' as string]: spec.dark,
        ['--site-acc-on' as string]: spec.onSignal,
        ['--site-acc-ink-light' as string]: spec.inkLight,
        ['--site-acc-ink-dark' as string]: spec.inkDark,
        ['--site-acc-tint-light' as string]: spec.tintLight,
      }}
    >
      <a href="#main-content" className="site-skip-link">
        Skip to content
      </a>

      <header className="site-navbar">
        <div className="site-navbar-inner">
          <div className="site-navbar-left">
            <a href="#/" className="site-brand" aria-label="Juice UI home">
              <JuiceMark size={24} className="site-brand-svg" />
              <span className="site-brand-word">Juice</span>
              <span className="site-brand-ver">0.5</span>
            </a>

            <nav className="site-nav-links" aria-label="Main navigation">
              {navItems.map((item) => {
                const active = route.page === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    className="site-nav-link"
                    data-text={item.label}
                    data-active={active ? 'true' : undefined}
                    aria-current={active ? 'page' : undefined}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="site-navbar-right">
            <button
              type="button"
              className="site-search-trigger"
              onClick={() => setCommandOpen(true)}
              aria-label="Search components and docs"
              aria-keyshortcuts="Meta+K Control+K"
            >
              <span className="site-search-trigger-left">
                <Search size={14} aria-hidden="true" />
                <span className="site-search-trigger-text">Search</span>
              </span>
              <Kbd>⌘K</Kbd>
            </button>

            <a
              href="https://github.com/TokenRollAI/juice"
              target="_blank"
              rel="noreferrer"
              className="site-github-icon"
              aria-label="Juice on GitHub"
            >
              <GithubMark />
            </a>

            <IconButton
              label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              variant="ghost"
              size="sm"
              className="site-nav-icon-btn"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </IconButton>
          </div>
        </div>
      </header>

      <main id="main-content" className="site-main" tabIndex={-1}>
        {route.page === 'home' && (
          <HomePage
            accent={accent}
            onSelectAccent={setAccent}
            onBrowseComponents={() => navigateToComponent('overview')}
            onInspectBlock={navigateToComponent}
          />
        )}

        {route.page === 'components' && (
          <ComponentsPage
            activeView={route.componentView}
            onSelectView={navigateToComponent}
            commandOpen={commandOpen}
            onOpenSearch={() => setCommandOpen(true)}
          />
        )}

        {route.page === 'docs' && (
          <DocsPage
            activeDoc={route.doc}
            onSelectDoc={(doc) => navigateDoc(doc)}
            onJumpToBlock={navigateToComponent}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-left">Juice UI by TokenRollAI · MIT License</div>

          <div className="site-footer-right">
            <a className="site-footer-link" href="#/components/overview">
              Components
            </a>
            <a className="site-footer-link" href="#/docs">
              Docs
            </a>
            <a
              href="https://github.com/TokenRollAI/juice"
              target="_blank"
              rel="noreferrer"
              className="site-footer-link"
            >
              GitHub
            </a>
            <button
              type="button"
              className="site-footer-skill"
              data-copied={skillCopy === 'copied' ? 'true' : undefined}
              data-failed={skillCopy === 'failed' ? 'true' : undefined}
              onClick={copyFooterSkill}
              aria-label="Copy agent skill install command"
            >
              <code>npx skills add TokenRollAI/juice</code>
              <span className="site-footer-skill-icon" aria-hidden="true">
                {skillCopy === 'copied' ? (
                  <Check size={12} />
                ) : skillCopy === 'failed' ? (
                  <X size={12} />
                ) : (
                  <Copy size={12} />
                )}
              </span>
              <span className="j-sr-only" role="status">
                {skillCopy === 'copied' ? 'Copied' : skillCopy === 'failed' ? 'Copy failed' : ''}
              </span>
            </button>
          </div>
        </div>
      </footer>

      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigatePage={navigatePage}
        onNavigateDoc={(doc) => navigateDoc(doc)}
        onJumpToBlock={navigateToComponent}
      />
    </div>
  );
}

export function App() {
  return (
    <JuiceProvider defaultTheme="light" defaultFill="slab" defaultSound={false} defaultAnimate>
      <SiteShell />
    </JuiceProvider>
  );
}
