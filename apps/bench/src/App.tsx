import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { AnimatePresence } from 'motion/react';
import { AppHeader, AppShell, Button, DropdownMenu, IconButton, JuiceProvider, Link, Spinner, useJuice } from '@tokenroll/juice';
import { syncJuicePalette } from '@tokenroll/juice/core';
import { Moon, Sun, Search, Menu, X } from 'lucide-react';
import { JuiceMark } from './brand-mark.tsx';
import { HomePage } from './home-page.tsx';
import { accentStyles, getAccentSpec, siteAccent, type Accent } from './palette.ts';
import { instructions, initialTuning, springFor } from './playground/recipes.ts';
import { Panel, preloadSearch, type PanelId } from './ui/panel.tsx';
import { projectSetup } from './ui/install-mode.ts';
import { JuiceMotionProvider, JuiceSwap } from '@tokenroll/juice/motion';
import { PatternProvider } from './ui/pattern-cache.tsx';
import { Boundary } from './ui/boundary.tsx';

const preloadComponents = () => import('./components-page.tsx');
const preloadPatterns = () => import('./patterns-page.tsx');
const preloadDocs = () => import('./site-views.tsx');
const ComponentsRoute = lazy(preloadComponents);
const PatternsRoute = lazy(preloadPatterns);
const DocsRoute = lazy(preloadDocs);

const sections = [
  { id: 'components', label: 'Components', href: '#/components/overview', preload: preloadComponents },
  { id: 'patterns', label: 'Patterns', href: '#/patterns/reading', preload: preloadPatterns },
  { id: 'docs', label: 'Docs', href: '#/docs', preload: preloadDocs },
];
const repository = 'https://github.com/TokenRollAI/juice';

function readPath() {
  return window.location.hash.replace(/^#\/?/, '');
}
type ReturnPoint = { id: string; top: number };

// Store just the location of the control in this history entry. The demo
// values and mail drafts live only in the current tab's React tree.
function rememberHomeLink(event: MouseEvent, panel: PanelId | null) {
  if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  const source = panel ? document.getElementById('home-sample-' + panel) : link.closest('.home') && link;
  const point = source?.id ? { id: source.id, top: source.getBoundingClientRect().top } : null;
  history.replaceState({ ...history.state, juiceReturn: point }, '');
}

function Shell() {
  const { theme, setTheme } = useJuice();
  const [route, setRoute] = useState<{ path: string; back?: ReturnPoint }>(() => ({ path: readPath() }));
  const { path } = route;
  const [accent, chooseAccent] = useState<Accent>('juice');
  const shell = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => syncJuicePalette(shell.current), [accent]);
  const [tuning, setTuning] = useState(initialTuning);
  const [panel, open] = useState<PanelId | null>(null);
  const [menu, showMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const section = path.split(/[/?]/)[0];
  const home = section !== 'patterns' && section !== 'components' && section !== 'docs' && section !== 'sounds';
  const dark = theme === 'dark';
  const spec = getAccentSpec(accent);
  const prompt =
    instructions(theme, accent === 'juice' ? 'citrus orange' : spec.label, tuning) +
    (accent === 'juice' ? '' : '\n\n' + accentStyles(accent));
  const projectPrompt = prompt + '\n\n' + projectSetup();
  const followSystem = useRef(true);
  function toggleTheme() {
    followSystem.current = false;
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('juice-site:theme', next); } catch {}
  }
  useEffect(() => {
    try {
      const preference = localStorage.getItem('juice-site:theme');
      if (preference === 'light' || preference === 'dark') return;
    } catch {}
    const media = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      if (followSystem.current) setTheme(media.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [setTheme]);
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = theme;
    html.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151514' : '#fbfaf6');
  }, [theme, dark]);
  useLayoutEffect(() => {
    if (home) document.title = 'Juice UI · Tactile components for React and Vue';
  }, [home]);
  useLayoutEffect(() => {
    if (!home) return;
    const point = route.back;
    const link = point && document.getElementById(point.id);
    if (link) {
      const top = Math.max(0, Math.min(point.top, innerHeight - link.offsetHeight));
      window.scrollBy({ top: link.getBoundingClientRect().top - top, behavior: 'instant' });
      link.focus({ preventScroll: true });
    } else if (route.path === 'mail') {
      document.getElementById('mail')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [route, home]);
  useLayoutEffect(() => {
    if (!menu) return;
    const trigger = menuButton.current;
    if (!trigger) return;
    const observer = new ResizeObserver(() => {
      if (!trigger.offsetWidth) showMenu(false);
    });
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [menu]);
  useEffect(() => {
    function change(event: HashChangeEvent) {
      const back = history.state?.juiceReturn;
      setRoute({ path: readPath(), back });
      open(null);
      showMenu(false);
      if (back || readPath() === 'mail') return;
      const oldRoute = new URL(event.oldURL).hash.split('?')[0];
      if (oldRoute && /^#\/(patterns|components)\//.test(oldRoute) && oldRoute === location.hash.split('?')[0]) return;
      window.scrollTo({ top: 0, behavior: 'instant' });
      main.current?.focus({ preventScroll: true });
    }
    function keys(event: KeyboardEvent) {
      if (event.isComposing || event.keyCode === 229 || event.defaultPrevented || event.repeat) return;
      if (!panel && document.querySelector('[aria-modal="true"]:not([inert]):not([aria-hidden="true"]), dialog[open]')) return;
      const target = event.target;
      const editable =
        target instanceof HTMLElement && (target.isContentEditable || target.matches('input,textarea,select'));
      const shortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      const slash = event.key === '/' && !editable && !event.altKey && !event.metaKey && !event.ctrlKey;
      if (shortcut || slash) {
        event.preventDefault();
        if (menu) menuButton.current?.focus({ preventScroll: true });
        showMenu(false);
        open((current) => (current === 'search' ? null : 'search'));
      }
    }
    window.addEventListener('hashchange', change);
    window.addEventListener('keydown', keys);
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('keydown', keys);
    };
  }, [menu, panel]);

  return (
    <AppShell
      scrollMode="document"
      className="site-shell"
      ref={shell}
      onClickCapture={home ? event => rememberHomeLink(event, panel) : undefined}
      data-juice-press-scope=""
      data-accent={accent}
      data-section={home ? 'home' : 'library'}
      style={siteAccent(spec) as CSSProperties}
    >
      <Link
        variant="quiet"
        href="#main-content"
        className="site-skip-link"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </Link>
      <AppShell.Header className="mast">
        <div className="page row">
          <AppHeader.Brand asChild className="logo" icon={<JuiceMark accent={accent} />} title="Juice UI">
            <Link variant="quiet" aria-label="Juice UI home" href="#/" />
          </AppHeader.Brand>
          <nav aria-label="Main navigation">
            {sections.map(({ id, href, label, preload }) => (
              <Link
                key={id}
                variant="quiet"
                href={href}
                aria-current={section === id ? 'page' : undefined}
                onPointerEnter={() => void preload().catch(() => {})}
              >
                {label}
              </Link>
            ))}
            <Button variant="ghost" onClick={event => {
              event.currentTarget.focus({ preventScroll: true });
              open('ai');
            }}>For AI</Button>
          </nav>
          <AppHeader.Right className="tools">
            <AppHeader.SearchTrigger
              className="search"
              placeholder="Search"
              icon={<Search size={17} />}
              shortcut={/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
              aria-label="Search components"
              onPointerEnter={() => void preloadSearch().catch(() => {})}
              aria-keyshortcuts="Meta+k Control+k"
              aria-haspopup="dialog"
              onClick={event => {
                event.currentTarget.focus({ preventScroll: true });
                showMenu(false);
                open('search');
              }}
            />
            <Link
              variant="quiet"
              className="icon github"
              href={repository}
              target="_blank"
              rel="noreferrer"
              aria-label="Juice on GitHub"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M12 .5C5.65.5.5 5.66.5 12.02c0 5.09 3.29 9.4 7.86 10.93.58.1.79-.25.79-.56v-2.02c-3.2.7-3.88-1.38-3.88-1.38-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.96 10.96 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.12 3.05a4.45 4.45 0 0 1 1.19 3.1c0 4.43-2.7 5.4-5.26 5.69.42.36.78 1.06.78 2.14v3.16c0 .31.21.67.79.56 4.58-1.53 7.87-5.84 7.87-10.93C23.5 5.66 18.35.5 12 .5Z" />
              </svg>
            </Link>
            <IconButton variant="ghost" size="md" label={dark ? 'Light theme' : 'Dark theme'} onClick={toggleTheme}>
              <JuiceSwap state={theme}>{dark ? <Sun size={20} /> : <Moon size={19} />}</JuiceSwap>
            </IconButton>
            <DropdownMenu.Root open={menu} onOpenChange={showMenu}>
              <DropdownMenu.Trigger asChild>
                <IconButton className="compact" size="md" variant="ghost" label="Menu" ref={menuButton}>
                  <JuiceSwap state={String(menu)}>{menu ? <X size={21} /> : <Menu size={21} />}</JuiceSwap>
                </IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="site-mobile-nav" placement="bottom-end" aria-label="Main navigation">
                  {sections.map(({ id, href, label }) => (
                    <DropdownMenu.Item key={id} asChild>
                      <Link variant="quiet" href={href} aria-current={section === id ? 'page' : undefined}>
                        {label}
                      </Link>
                    </DropdownMenu.Item>
                  ))}
                  <DropdownMenu.Item onSelect={() => {
                    menuButton.current?.focus({ preventScroll: true });
                    open('ai');
                  }}>For AI</DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Item asChild>
                    <Link variant="quiet" href={repository} target="_blank" rel="noreferrer">GitHub ↗</Link>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </AppHeader.Right>
        </div>
      </AppShell.Header>
      <AppShell.Main className="site-main" tabIndex={-1} id="main-content" ref={main}>
        {home ? (
          <HomePage tuning={tuning} accent={accent} onTune={setTuning} prompt={projectPrompt} open={open} />
        ) : (
          <Boundary key={section}>
            <Suspense
              fallback={
                <div className="site-loading"><Spinner label={`Loading ${section}…`} /></div>
              }
            >
              {section === 'components' ? (
                <ComponentsRoute path={path} prompt={prompt} search={() => open('search')} />
              ) : section === 'patterns' ? (
                <PatternsRoute path={path} prompt={prompt} />
              ) : (
                <DocsRoute path={path} accent={accent} chooseAccent={chooseAccent} tuning={tuning} setTuning={setTuning} />
              )}
            </Suspense>
          </Boundary>
        )}
      </AppShell.Main>
      <footer className="row page site-end">
        <span>Juice UI by TokenRollAI</span>
        <Link
          variant="quiet"
          href="#main-content"
          onClick={(event) => {
            event.preventDefault();
            if (location.hash === '#mail') {
              history.replaceState(null, '', '#/');
              setRoute({ path: '' });
            }
            window.scrollTo({
              top: 0,
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            });
            main.current?.focus({ preventScroll: true });
          }}
        >
          Back to top ↑
        </Link>
      </footer>
      <AnimatePresence initial={false}>
        {panel && (
          <Panel
            panel={panel}
            close={() => open(null)}
            prompt={panel === 'ai' ? projectPrompt : prompt}
            spring={springFor(tuning)}
            toggleTheme={toggleTheme}
          />
        )}
      </AnimatePresence>
    </AppShell>
  );
}

export function App() {
  return (
    <JuiceProvider defaultTheme={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'}>
      {/* The site also renders Motion's lightweight m.* elements directly. */}
      <JuiceMotionProvider>
        <PatternProvider>
          <Shell />
        </PatternProvider>
      </JuiceMotionProvider>
    </JuiceProvider>
  );
}
