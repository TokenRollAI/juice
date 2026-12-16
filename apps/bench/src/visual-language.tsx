import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Button, IconButton, JuiceProvider, Progress, StateButton,
  Switch, TextField, ToastStack, useJuice, useJuiceMotion,
} from '@tokenroll/juice';
import { syncJuicePalette } from '@tokenroll/juice/core';
import { ArrowRight, Check, Minus, Pause, Play, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { initialSettings, VisualEditor, visualStyle } from './visual-settings.tsx';
import type { Accent } from './palette.ts';
import { Memory, Readership } from './visual-examples.tsx';

function PhotoMark() {
  return (
    <svg width="42" height="38" viewBox="0 0 34 30" aria-hidden="true">
      <rect x="1" y="6" width="25" height="21" rx="4.5" transform="rotate(-10 13.5 16.5)" fill="var(--juice-signal)" />
      <rect x="6" y="2" width="27" height="22" rx="5" fill="currentColor" stroke="var(--fill-slab)" strokeWidth="2" />
      <circle cx="13.5" cy="9.2" r="2.2" fill="var(--juice-signal)" />
      <path d="M10 20 15.6 14.5 18.3 17.1 24.3 10.7 29 15.5V19a1 1 0 0 1-1 1Z" fill="var(--fill-slab)" />
    </svg>
  );
}

function ExportProgress() {
  const [progress, setProgress] = useState(63);
  const [playing, setPlaying] = useState(false);
  const complete = progress === 100;
  const running = playing && !complete;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setProgress(progress + 1), 100);
    return () => window.clearTimeout(timer);
  }, [progress, running]);
  function move(next: number) {
    setPlaying(false);
    setProgress(next);
  }
  function toggle() {
    if (complete) setProgress(0);
    setPlaying(!running);
  }
  return (
    <div className="j-slab j-task-card visual-export">
      <PhotoMark />
      <strong className="visual-export-title">Export photos</strong>
      <Progress label={complete ? 'Exported' : running ? 'Processing' : 'Batch progress'} value={progress} />
      <div className="visual-actions">
        <IconButton label="Subtract 10 photos" variant="secondary" disabled={!progress}
          onClick={() => move(Math.max(0, progress - 10))}><Minus size={16} /></IconButton>
        <IconButton label="Add 10 photos" variant="secondary" disabled={complete}
          onClick={() => move(Math.min(100, progress + 10))}><Plus size={16} /></IconButton>
        <Button variant="ghost" onClick={toggle} leftIcon={running ? <Pause size={14} /> : <Play size={14} />}>
          {complete ? 'Replay' : running ? 'Pause' : 'Play'}
        </Button>
      </div>
    </div>
  );
}

function Workspace() {
  const [saved, setSaved] = useState('Kestrel');
  const [draft, setDraft] = useState('Kestrel Studio');
  const dirty = draft !== saved;
  const valid = !!draft.trim();
  return (
    <form className="j-slab j-task-card visual-workspace" onSubmit={e => {
      e.preventDefault();
      if (valid) {
        setDraft(draft.trim());
        setSaved(draft.trim());
      }
    }}>
      <TextField label="Workspace" autoComplete="off" clearable value={draft} onChange={setDraft}
        placeholder="Workspace name" />
      <div className="visual-actions">
        <Button type="button" variant="secondary" disabled={!dirty} onClick={() => setDraft(saved)}>Cancel</Button>
        <Button type="submit" variant="signal" disabled={!valid} aria-disabled={!dirty || undefined} aria-live="polite"
          rightIcon={dirty ? <ArrowRight size={16} /> : <Check size={16} />}>
          {dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>
    </form>
  );
}

/** Keep the same controls mounted through every palette and layout change. */
export function VisualBoard({ settings = initialSettings }) {
  const { theme } = useJuice();
  const board = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => syncJuicePalette(board.current), [theme, settings]);
  return (
    <div className="visual-board" data-juice-scope="" ref={board} style={visualStyle(settings, theme)}>
      <div className="visual-column">
        <StateButton id="visual-transfer" title="Wire transfer" recipient="studio@kestrel.app" amount={1280} />
        <Memory />
        <ToastStack id="visual-archive" />
      </div>
      <div className="visual-column">
        <Readership />
        <ExportProgress />
        <Workspace />
      </div>
    </div>
  );
}

export function VisualLanguage({ inherited }: { inherited: Accent }) {
  const [version, reset] = useState(0);
  const [customizing, customize] = useState(false);
  const [settings, setSettings] = useState(initialSettings);
  const [gray, setGray] = useState(false);
  const [motion, setMotion] = useState(true);
  const { active } = useJuiceMotion();
  return (
    <section className="visual-stage" aria-label="Interactive component examples">
      <div className="visual-tools">
        <Button size="sm" variant="ghost" aria-expanded={customizing} leftIcon={<SlidersHorizontal size={15} />}
          onClick={() => customize(!customizing)}>Customize</Button>
        <Switch label="Grayscale" checked={gray} onChange={setGray} />
        <Switch label="Motion" checked={active && motion} disabled={!active} onChange={setMotion} />
        <IconButton variant="ghost" label="Reset examples" onClick={() => reset(n => n + 1)}><RotateCcw size={17} /></IconButton>
      </div>
      {customizing && <JuiceProvider animate={motion}><VisualEditor inherited={inherited} value={settings} onChange={setSettings} /></JuiceProvider>}
      <div className="visual-sample" data-grayscale={gray || undefined}>
        <JuiceProvider animate={motion}><VisualBoard key={version} settings={settings} /></JuiceProvider>
      </div>
    </section>
  );
}
