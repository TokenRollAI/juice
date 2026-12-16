import { StrictMode, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@tokenroll/juice/fonts.css';
import '@tokenroll/juice/styles.css';
import { IconButton, JuiceProvider, SegmentedControl } from '@tokenroll/juice';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { VisualBoard } from '../../src/visual-language.tsx';
import { initialSettings, visualStyle } from '../../src/visual-settings.tsx';
import { mountSilicone } from './silicone.ts';
import './style.css';

const plain = matchMedia('(forced-colors: active), (prefers-reduced-motion: reduce)');
function subscribe(notify: () => void) {
  plain.addEventListener('change', notify);
  return () => plain.removeEventListener('change', notify);
}

function Experiment() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    new URLSearchParams(location.search).has('dark') ? 'dark' : 'light');
  const [material, setMaterial] = useState<'blocks' | 'soft'>('soft');
  const [accent, setAccent] = useState<string>();
  const [version, reset] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const preferPlain = useSyncExternalStore(subscribe, () => plain.matches);
  const disabled = preferPlain || unavailable;
  const soft = material === 'soft' && !disabled;
  const dark = theme === 'dark';
  const settings = useMemo(() => ({ ...initialSettings, slant: 0, accent }), [accent]);
  const area = useRef<HTMLDivElement>(null);
  const coating = useRef<ReturnType<typeof mountSilicone>>(null);

  useLayoutEffect(() => {
    if (!soft || !area.current) return;
    const mounted = mountSilicone(area.current);
    if (!mounted) {
      setUnavailable(true);
      return;
    }
    coating.current = mounted;
    return () => {
      mounted.dispose();
      coating.current = null;
    };
  }, [soft, version]);

  useLayoutEffect(() => coating.current?.refresh(), [settings, theme]);

  return (
    <JuiceProvider theme={theme} sound={false}>
      <main className="material-lab" data-material={soft ? 'soft' : 'blocks'}>
        <h1 className="j-sr-only">Juice material experiment</h1>
        <div className="material-tools" data-juice-scope="" style={visualStyle(settings, theme)}>
          <SegmentedControl role="group" aria-label="Material" value={soft ? 'soft' : 'blocks'}
            options={[
              { value: 'blocks', label: 'Color blocks' },
              { value: 'soft', label: 'Soft silicone', disabled },
            ]} onChange={setMaterial} />
          <div className="material-palette">
            <label className="material-color" title="Accent color">
              <input type="color" aria-label="Accent color" value={accent ?? (dark ? '#ff873d' : '#ff792e')}
                onChange={event => setAccent(event.currentTarget.value)} />
            </label>
            <IconButton label={dark ? 'Use light theme' : 'Use dark theme'} variant="ghost"
              onClick={() => setTheme(dark ? 'light' : 'dark')}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
            <IconButton label="Reset examples" title="Reset examples and accent" variant="ghost" onClick={() => {
              setAccent(undefined);
              reset(n => n + 1);
            }}><RotateCcw size={17} /></IconButton>
          </div>
        </div>
        {disabled && <p className="material-note" role="status">
          {preferPlain ? 'Color blocks are active for your display preferences.' : 'Soft silicone requires a 2D canvas.'}
        </p>}
        <div className="material-board" ref={area}>
          <VisualBoard key={version} settings={settings} />
        </div>
      </main>
    </JuiceProvider>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Experiment /></StrictMode>);
