import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence } from 'motion/react';
import { JuiceProvider, useJuice } from '@tokenroll/juice';
import { Moon, Sun, Search, Menu, X } from 'lucide-react';
import { JuiceMark } from './brand-mark.tsx';
import { HomePage } from './home-page.tsx';
import { accentStyles, getAccentSpec, type Accent } from './palette.ts';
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

function readPath() {
  return window.location.hash.replace(/^#\/?/, '');
}
function Shell() {
  const { theme, setTheme } = useJuice();
  const [path, setPath] = useState(readPath);
  const [accent, chooseAccent] = useState<Accent>('juice');
  const [tuning, setTuning] = useState(initialTuning);
  const [panel, open] = useState<PanelId | null>(null);
  const [menu, showMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  const section = path.split(/[/?]/)[0];
  const home = section !== 'patterns' && section !== 'components' && section !== 'docs' && section !== 'sounds';
  const dark = theme === 'dark';
  const spec = getAccentSpec(accent);
  const prompt =
    instructions(theme, accent === 'juice' ? 'citrus orange' : spec.label, tuning) +
    (accent === 'juice' ? '' : '\n\n' + accentStyles(accent));
  const projectPrompt = prompt + '\n\n' + projectSetup();
  function toggleTheme() {
    setTheme(dark ? 'light' : 'dark');
  }
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = theme;
    html.style.colorScheme = theme;
    try {
      localStorage.setItem('juice-site:theme', theme);
    } catch {}
  }, [theme]);
  useLayoutEffect(() => {
    if (home) document.title = 'Juice UI · Tactile components for React and Vue';
  }, [home]);
  useLayoutEffect(() => {
    if (path === 'mail') document.getElementById('mail')?.scrollIntoView({ block: 'start' });
  }, [path]);
  useLayoutEffect(() => {
    if (!menu) return;
    const nav = navigation.current!;
    const mobile = window.matchMedia('(max-width: 760px)');
    const leave = () => showMenu(false);
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Node && !nav.contains(event.target) && event.target !== menuButton.current) leave();
    };
    // The mobile trigger follows the links in the desktop tab order.
    nav.querySelector('a')?.focus({ preventScroll: true });
    document.addEventListener('focusin', focus);
    mobile.addEventListener('change', leave);
    return () => {
      document.removeEventListener('focusin', focus);
      mobile.removeEventListener('change', leave);
    };
  }, [menu]);
  useEffect(() => {
    function change(event: HashChangeEvent) {
      setPath(readPath());
      open(null);
      showMenu(false);
      if (readPath() === 'mail') return;
      const oldRoute = new URL(event.oldURL).hash.split('?')[0];
      if (oldRoute && /^#\/(patterns|components)\//.test(oldRoute) && oldRoute === location.hash.split('?')[0]) return;
      window.scrollTo({ top: 0, behavior: 'instant' });
      main.current?.focus({ preventScroll: true });
    }
    function keys(event: KeyboardEvent) {
      if (event.isComposing || event.defaultPrevented) return;
      const nav = navigation.current;
      if (menu && nav && event.target instanceof HTMLElement && nav.contains(event.target) &&
          !event.metaKey && !event.altKey && !event.ctrlKey && !event.shiftKey &&
          ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const links = Array.from(nav.querySelectorAll<HTMLElement>('a, button'));
        const next = links.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
        const index = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : (next + links.length) % links.length;
        links[index]?.focus();
        return;
      }
      if (event.repeat) return;
      // Native dialog cancellation can arrive a frame after Escape. Retire
      // search now so an immediate Enter cannot activate the old selection.
      if (panel === 'search' && event.key === 'Escape') {
        event.preventDefault();
        open(null);
        return;
      }
      const backFromMenu = event.key === 'Tab' && event.shiftKey && event.target === navigation.current?.firstElementChild;
      if (menu && (event.key === 'Escape' || backFromMenu)) {
        event.preventDefault();
        showMenu(false);
        menuButton.current?.focus();
        return;
      }
      if (!panel && document.querySelector('[aria-modal=true], dialog[open]:not(.drawer[data-present="false"])')) return;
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
    function dismiss(e: PointerEvent) {
      if (e.target instanceof Element && !e.target.closest('.mast')) showMenu(false);
    }
    window.addEventListener('hashchange', change);
    window.addEventListener('keydown', keys);
    window.addEventListener('pointerdown', dismiss);
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('keydown', keys);
      window.removeEventListener('pointerdown', dismiss);
    };
  }, [menu, panel]);

  return (
    <div
      className="site-shell"
      data-juice-press-scope=""
      data-accent={accent}
      data-section={home ? 'home' : 'library'}
      style={
        {
          '--site-acc-light': spec.light,
          '--site-acc-dark': spec.dark,
          '--site-acc-on': spec.onSignal,
          '--site-acc-on-dark': spec.onSignalDark ?? spec.onSignal,
          '--site-acc-ink-light': spec.inkLight,
          '--site-acc-ink-dark': spec.inkDark,
          '--site-acc-tint-light': spec.tintLight,
        } as CSSProperties
      }
    >
      <a
        href="#main-content"
        className="site-skip-link"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <header className={home ? 'mast juice-root' : 'mast'} data-theme={home ? 'dark' : undefined}>
        <div className="page row">
          <a className="logo" aria-label="Juice UI home" href="#/" onClick={() => showMenu(false)}>
            <JuiceMark />
            Juice UI
          </a>
          <nav ref={navigation} id="nav" aria-label="Main navigation" data-open={menu} onClick={() => {
            if (menu) menuButton.current?.focus({ preventScroll: true });
            showMenu(false);
          }}>
            <a
              href="#/components/overview"
              aria-current={section === 'components' ? 'page' : undefined}
              onPointerEnter={() => void preloadComponents().catch(() => {})}
            >
              Components
            </a>
            <a
              href="#/patterns/reading"
              aria-current={section === 'patterns' ? 'page' : undefined}
              onPointerEnter={() => void preloadPatterns().catch(() => {})}
            >
              Patterns
            </a>
            <a
              href="#/docs"
              aria-current={section === 'docs' ? 'page' : undefined}
              onPointerEnter={() => void preloadDocs().catch(() => {})}
            >
              Docs
            </a>
            <button onClick={() => open('ai')}>For AI</button>
          </nav>
          <div className="tools row">
            <button
              className="search"
              onPointerEnter={() => void preloadSearch().catch(() => {})}
              aria-keyshortcuts="Meta+k Control+k"
              onClick={() => {
                open('search');
                showMenu(false);
              }}
            >
              <Search size={16} />
              <span>Search components</span>
              <kbd aria-hidden="true">⌘ K</kbd>
            </button>
            <a
              className="icon"
              href="https://github.com/TokenRollAI/juice"
              target="_blank"
              rel="noreferrer"
              aria-label="Juice on GitHub"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M12 .5C5.65.5.5 5.66.5 12.02c0 5.09 3.29 9.4 7.86 10.93.58.1.79-.25.79-.56v-2.02c-3.2.7-3.88-1.38-3.88-1.38-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.96 10.96 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.12 3.05a4.45 4.45 0 0 1 1.19 3.1c0 4.43-2.7 5.4-5.26 5.69.42.36.78 1.06.78 2.14v3.16c0 .31.21.67.79.56 4.58-1.53 7.87-5.84 7.87-10.93C23.5 5.66 18.35.5 12 .5Z" />
              </svg>
            </a>
            <button className="icon" aria-label={dark ? 'Light theme' : 'Dark theme'} onClick={toggleTheme}>
              <JuiceSwap state={theme}>{dark ? <Sun size={20} /> : <Moon size={19} />}</JuiceSwap>
            </button>
            <button
              className="icon compact"
              aria-label="Menu"
              aria-expanded={menu}
              aria-controls="nav"
              ref={menuButton}
              onClick={() => showMenu(!menu)}
            >
              <JuiceSwap state={String(menu)}>{menu ? <X /> : <Menu />}</JuiceSwap>
            </button>
          </div>
        </div>
      </header>
      <main className="site-main" tabIndex={-1} id="main-content" ref={main}>
        {home ? (
          <HomePage tuning={tuning} accent={accent} onTune={setTuning} prompt={projectPrompt} open={open} />
        ) : (
          <Boundary key={section}>
            <Suspense
              fallback={
                <div className="site-loading" role="status">
                  Loading {section}…
                </div>
              }
            >
              {section === 'components' ? (
                <ComponentsRoute path={path} prompt={prompt} search={() => open('search')} />
              ) : section === 'patterns' ? (
                <PatternsRoute path={path} prompt={prompt} />
              ) : (
                <DocsRoute path={path} accent={accent} chooseAccent={chooseAccent} />
              )}
            </Suspense>
          </Boundary>
        )}
      </main>
      <footer className="row page site-end">
        <span>Juice UI by TokenRollAI</span>
        <a
          href="#main-content"
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({
              top: 0,
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            });
            main.current?.focus({ preventScroll: true });
          }}
        >
          Back to top ↑
        </a>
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
    </div>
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
