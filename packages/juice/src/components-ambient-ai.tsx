"use client";

import { useEffect, useId, type CSSProperties, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { AudioLines, FileText, Headphones, Mic, Pause, Play, Search } from 'lucide-react';
import { useControllableState, useJuice, useJuiceAgentNode, useJuiceMotion } from './behaviors.tsx';
import { SegmentedControl, Switch } from './components.tsx';
import type { JuiceSoundName } from './sound.ts';

const paints = ['signal', 'cobalt', 'emerald', 'amber'] as const;
const orbStates = ['reading', 'writing', 'working', 'done', 'error', 'warn'] as const;
const glowStates = ['idle', 'listening', 'thinking', 'speaking'] as const;
const modes = ['said', 'heard'] as const;
const shapes = ['card', 'input', 'pill'] as const;
const sizes = [16, 24, 36] as const;
const tones = ['ink', ...paints] as const;
const activeChoices = [true, false] as const;

export type AmbientPaint = typeof paints[number];
export type ThinkingOrbState = typeof orbStates[number];
export type VoiceGlowState = typeof glowStates[number];
export type VoiceWordsMode = typeof modes[number];

type Styled = { className?: string };
type CSSVars = CSSProperties & { [key: `--${string}`]: string | number };

function unit(value: number) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function dimension(value: number, fallback: number) {
  return Number.isFinite(value) ? Math.max(0, value) : fallback;
}

export type BeamProps = Styled & {
  active?: boolean;
  paint?: AmbientPaint;
  thickness?: number;
  durationMs?: number;
};

/** Mount inside a positioned host. The mask uses its exact corner radii. */
export function Beam({ active = true, paint = 'signal', thickness = 1.5, durationMs = 2500, className }: BeamProps = {}) {
  const jm = useJuiceMotion();
  return (
    <span aria-hidden="true" className={clsx('j-amb-beam', className)} data-active={active} data-amb-paint={paint}
      style={{ animationName: jm.active && active ? undefined : 'none', transition: jm.active ? undefined : 'none',
        padding: dimension(thickness, 1.5), animationDuration: `${Math.max(1, dimension(durationMs, 2500))}ms` }} />
  );
}

const matrix = Array.from({ length: 81 }, (_, i) => ({ x: i % 9 - 4, y: Math.floor(i / 9) - 4 }))
  .filter(({ x, y }) => Math.hypot(x, y) <= 4.25);
const marks = {
  done: ['-3,0', '-2,1', '-1,2', '0,1', '1,0', '2,-1', '3,-2'],
  error: ['-2,-2', '-1,-1', '0,0', '1,1', '2,2', '2,-2', '1,-1', '-1,1', '-2,2'],
  warn: ['0,-3', '0,-2', '0,-1', '0,0', '0,2'],
};

function phaseFor(state: 'reading' | 'writing' | 'working', x: number, y: number) {
  if (state === 'reading') return (y + 4) / 10;
  if (state === 'writing') return (x + y + 8) / 11;
  return Math.atan2(y, x) / (2 * Math.PI) + Math.hypot(x, y) / 8;
}

export type ThinkingOrbProps = Styled & { state?: ThinkingOrbState; size?: number };

export function ThinkingOrb({ state = 'working', size = 24, className }: ThinkingOrbProps = {}) {
  const jm = useJuiceMotion();
  const live = state === 'reading' || state === 'writing' || state === 'working';
  const cycle = state === 'working' ? 1450 : state === 'reading' ? 1750 : 1200;
  const extent = dimension(size, 24);
  return (
    <svg aria-hidden="true" focusable="false" width={extent} height={extent} viewBox="-4.6 -4.6 9.2 9.2"
      className={clsx('j-amb-orb', className)} fill="currentColor" data-state={state}
      style={{ width: extent, height: extent, transition: jm.active ? 'width 240ms var(--juice-out), height 240ms var(--juice-out)' : 'none' }}>
      {matrix.map(({ x, y }) => {
        const key = `${x},${y}`;
        if (!live) return marks[state].includes(key) ? <circle key={key} cx={x} cy={y} r=".46" /> : null;
        const phase = (phaseFor(state, x, y) % 1 + 1) % 1;
        const rest = 0.18 + 0.82 * Math.max(0, Math.cos(2 * Math.PI * phase)) ** 2;
        return <circle key={key} cx={x} cy={y} r=".36" className="j-amb-orb-dot"
          opacity={rest} style={{ animationName: jm.active ? undefined : 'none', animationDelay: `${(phase - 1) * cycle}ms`, animationDuration: `${cycle}ms` }} />;
      })}
    </svg>
  );
}

export type VoiceGlowProps = Styled & { state?: VoiceGlowState; level?: number; paint?: AmbientPaint };

export function VoiceGlow({ state = 'idle', level = 0.5, paint = 'signal', className }: VoiceGlowProps = {}) {
  const jm = useJuiceMotion();
  const input = unit(level);
  const glow = <jm.adapter.span key={state} aria-hidden="true" className={clsx('j-amb-glow', className)}
    data-state={state} data-amb-paint={paint}
    initial={jm.active && state !== 'idle' ? { opacity: 0 } : false}
    animate={{ opacity: state === 'speaking' || state === 'thinking' ? 0.3 + input * 0.7 : 1 }} exit={{ opacity: 0 }}
    transition={{ duration: jm.active ? 0.14 : 0 }}
    style={{ '--j-amb-rise': `${12 + input * 86}%`, '--j-amb-intensity': 0.12 + input * 0.64 } as CSSVars} />;
  return <span aria-hidden="true" data-animate={jm.active ? undefined : 'off'} style={{ display: 'contents' }}>
    {jm.active && state !== 'idle' ? <jm.adapter.AnimatePresence initial={false}>{glow}</jm.adapter.AnimatePresence> : glow}
  </span>;
}

function wordCountAt(progress: number, total: number) {
  return Math.floor(unit(progress) * total + 1e-8);
}

export type VoiceWordsProps = Styled & {
  text: string;
  mode?: VoiceWordsMode;
  /** Fraction of the transcript delivered, from 0 to 1. */
  progress?: number;
  paint?: AmbientPaint;
};

export function VoiceWords({ text, mode = 'said', progress = 1, paint = 'signal', className }: VoiceWordsProps) {
  const jm = useJuiceMotion();
  // Keep original separators and punctuation so layout matches ordinary inline text.
  const words = text.match(/\S+\s*/gu) ?? [];
  const count = wordCountAt(progress, words.length);
  const leadingSpace = text.match(/^\s*/u)?.[0] ?? '';
  const complete = count === words.length;

  function inkAt(i: number) {
    if (complete) return 'full';
    if (mode === 'heard') {
      if (i === count - 1) return 'newest';
      return i === count - 2 ? 'soft' : 'full';
    }
    if (i === count - 1) return 'accent';
    return i < count ? 'full' : 'soft';
  }

  return <span className={clsx('j-amb-words', className)} data-animate={jm.active ? undefined : 'off'} data-amb-paint={paint}>
    <span className="j-sr-only">{mode === 'said' ? text : leadingSpace + words.slice(0, count).join('')}</span>
    <span aria-hidden="true">{leadingSpace}{words.map((word, i) =>
      <span key={i} data-ink={inkAt(i)} style={{ visibility: mode === 'heard' && i >= count ? 'hidden' : undefined }}>{word}</span>)}</span>
  </span>;
}

export type WorkingArcProps = Styled & {
  active?: boolean;
  /** Diameter of the mark in px. The inside edge of the arc clears it by 3px. */
  size?: number;
  strokeWidth?: number;
};

const arcSegments = Array.from({ length: 28 }, (_, i) => {
  const point = (step: number) => {
    const angle = ((step * 5 - 158) * Math.PI) / 180;
    return `${Math.cos(angle)} ${Math.sin(angle)}`;
  };
  return `M ${point(i)} A 1 1 0 0 1 ${point(i + 1)}`;
});

export function WorkingArc({ active = true, size = 32, strokeWidth = 1.5, className }: WorkingArcProps = {}) {
  const jm = useJuiceMotion();
  const stroke = dimension(strokeWidth, 1.5);
  const radius = dimension(size, 32) / 2 + 3 + stroke / 2;
  const extent = radius * 2 + stroke;
  return <svg aria-hidden="true" focusable="false" className={clsx('j-amb-arc', className)} data-active={active} style={{ transition: jm.active ? undefined : 'none' }}
    width={extent} height={extent} viewBox={`0 0 ${extent} ${extent}`} fill="none" stroke="currentColor">
    <g className="j-amb-arc-rotor" style={{ animationName: jm.active && active ? undefined : 'none' }}><g transform={`translate(${extent / 2} ${extent / 2}) scale(${radius})`}>
      {arcSegments.map((d, i) => <path key={i} d={d} strokeWidth={stroke / radius} strokeLinecap="round" opacity={i / 27} />)}
    </g></g>
  </svg>;
}

type BlockProps = { id?: string; className?: string };
type PaintControl = { paint?: AmbientPaint; defaultPaint?: AmbientPaint; onPaintChange?: (paint: AmbientPaint) => void };
type ActiveControl = { active?: boolean; defaultActive?: boolean; onActiveChange?: (active: boolean) => void };
type StateControl<T> = { state?: T; defaultState?: T; onStateChange?: (state: T) => void };

function useChoice<T extends string | number | boolean>(
  choices: readonly T[], value: T | undefined, initial: T, onChange: ((next: T) => void) | undefined, sound: JuiceSoundName,
) {
  const [current, change] = useControllableState({ value, defaultValue: initial, onChange });
  const { playSound } = useJuice();
  // Built-in Juice controls already sound on interaction. Custom controls and bridge actions sound here.
  function select(next: T, audible = true) {
    if (next === current || !choices.includes(next)) return;
    if (audible) playSound(sound);
    change(next);
  }
  return [current, select] as const;
}

function usePaint(props: PaintControl) {
  return useChoice(paints, props.paint, props.defaultPaint ?? 'signal', props.onPaintChange, 'pop');
}

function useActive(props: ActiveControl) {
  return useChoice(activeChoices, props.active, props.defaultActive ?? true, props.onActiveChange, 'latch');
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function options<T extends string>(values: readonly T[]) {
  return values.map(value => ({ value, label: titleCase(value) }));
}

const shapeOptions = options(shapes);
const orbOptions = options(orbStates);
const glowOptions = options(glowStates);
const sizeOptions = sizes.map(size => ({ value: String(size), label: `${size} px` }));
const modeOptions = [{ value: 'said', label: 'Said (Playback)' }, { value: 'heard', label: 'Heard (Dictation)' }] as const;
const paintNames = { ink: 'Ink', signal: 'Tangerine', cobalt: 'Cobalt', emerald: 'Emerald', amber: 'Amber' };

function Swatches<T extends keyof typeof paintNames>({ label, values, value, onChange }: {
  label: string; values: readonly T[]; value: T; onChange: (next: T) => void;
}) {
  const name = useId();
  return <div className="j-amb-row j-amb-swatches" role="group" aria-label={label}>
    <span className="j-amb-meta">{label} <b>{paintNames[value]}</b></span>
    <span className="j-amb-swatch-list">{values.map(item =>
      <label key={item} className="j-amb-swatch" data-amb-paint={item} title={paintNames[item]}>
        <input type="radio" name={name} checked={value === item} aria-label={paintNames[item]} onChange={() => onChange(item)} />
        <i aria-hidden="true" />
      </label>)}</span>
  </div>;
}

function Scrubber({ label, value, max, readout, onChange }: {
  label: string; value: number; max: number; readout: string; onChange: (value: number) => void;
}) {
  return <label className="j-amb-scrubber">
    <span className="j-amb-row"><span>{label}</span><span className="j-amb-readout">{readout}</span></span>
    <input type="range" min={0} max={max} step={1} value={value} aria-label={label} aria-valuetext={readout}
      style={{ '--j-amb-position': `${max ? value / max * 100 : 0}%` } as CSSVars}
      onChange={event => onChange(event.currentTarget.valueAsNumber)} />
  </label>;
}

function Panel({ id, className, label, preview, children }: BlockProps & { label: string; preview: ReactNode; children: ReactNode }) {
  const jm = useJuiceMotion();
  return <section id={id} data-animate={jm.active ? undefined : 'off'} aria-label={label} className={clsx('j-slab', 'j-amb-panel', className)}>
    <div className="j-amb-stage">{preview}</div>
    <div className="j-amb-controls">{children}</div>
  </section>;
}

type BeamShape = typeof shapes[number];
export type BeamCardProps = BlockProps & PaintControl & ActiveControl & {
  shape?: BeamShape; defaultShape?: BeamShape; onShapeChange?: (shape: BeamShape) => void;
};

export function BeamCard({ id = 'beam-card', className, ...props }: BeamCardProps = {}) {
  const jm = useJuiceMotion();
  const [active, setActive] = useActive(props);
  const [paint, setPaint] = usePaint(props);
  const [shape, setShape] = useChoice(shapes, props.shape, props.defaultShape ?? 'card', props.onShapeChange, 'tap');
  useJuiceAgentNode(id, 'BeamCard', { active, paint, shape }, { setActive, toggleActive: () => setActive(!active), setPaint, setShape });
  return <Panel id={id} className={className} label="Beam" preview={
    <jm.adapter.div className="j-amb-beam-host" data-shape={shape} layout={jm.active}
      transition={jm.spring('fluid')} style={{ borderRadius: shape === 'pill' ? 999 : shape === 'input' ? 'var(--juice-r-inner-card)' : 'var(--juice-r-outer)' }}>
      {shape === 'card' && <><FileText aria-hidden="true" size={22} strokeWidth={1.5} /><div><strong>Session notes</strong><small>Transcript attached</small></div></>}
      {shape === 'input' && <><Search aria-hidden="true" size={15} /><input aria-label="Search transcript" placeholder="Search transcript…" /></>}
      {shape === 'pill' && <><Headphones aria-hidden="true" size={15} /><strong>Voice session</strong></>}
      <Beam active={active} paint={paint} />
    </jm.adapter.div>
  }>
    <div className="j-amb-row"><span>Active</span><Switch aria-label="Active" checked={active} onChange={v => setActive(v, false)} /></div>
    <SegmentedControl aria-label="Shape" role="group" options={shapeOptions} value={shape} onChange={v => setShape(v, false)} />
    <Swatches label="Paint" values={paints} value={paint} onChange={setPaint} />
  </Panel>;
}

type OrbSize = typeof sizes[number];
export type ThinkingOrbShowcaseProps = BlockProps & StateControl<ThinkingOrbState> & {
  size?: OrbSize; defaultSize?: OrbSize; onSizeChange?: (size: OrbSize) => void;
};
const orbLabels = { reading: 'Reading notes', writing: 'Writing reply', working: 'Processing', done: 'Complete', error: 'Failed', warn: 'Needs review' };

export function ThinkingOrbShowcase({ id = 'thinking-orb', className, ...props }: ThinkingOrbShowcaseProps = {}) {
  const jm = useJuiceMotion();
  const [state, setState] = useChoice(orbStates, props.state, props.defaultState ?? 'reading', props.onStateChange, 'tap');
  const tone = state === 'done' ? 'ok' : state === 'error' ? 'danger' : state === 'warn' ? 'warn' : 'signal';
  const [size, setSize] = useChoice(sizes, props.size, props.defaultSize ?? 24, props.onSizeChange, 'tick');
  useJuiceAgentNode(id, 'ThinkingOrbShowcase', { state, size }, { setState, setSize });
  return <Panel id={id} className={className} label="Thinking orb" preview={
    <span className="j-amb-status-tag" data-state={state} role="status"
      style={{ width: '12.5em', maxWidth: '100%', minWidth: 0 }}>
      <span className="j-amb-orb-slot" style={{ color: `var(--juice-${tone}-ink)` }}><ThinkingOrb state={state} size={size} /></span>
      <span style={{ position: 'relative', flex: 1, minWidth: 0, height: '1.45em', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        <jm.adapter.AnimatePresence mode="popLayout" initial={false}>
          <jm.adapter.span key={state} initial={jm.active ? { y: 5, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }} exit={jm.active ? { y: -5, opacity: 0 } : undefined}
            transition={{ duration: jm.active ? 0.18 : 0, ease: [0.22, 1, 0.36, 1] }}
            style={{ display: 'block', whiteSpace: 'nowrap' }}>{orbLabels[state]}</jm.adapter.span>
        </jm.adapter.AnimatePresence>
      </span>
    </span>
  }>
    <SegmentedControl aria-label="Assistant state" role="group" className="j-amb-six" options={orbOptions} value={state} onChange={v => setState(v, false)} />
    <div className="j-amb-row"><span>Size</span><SegmentedControl aria-label="Orb size" role="group" options={sizeOptions} value={String(size)}
      onChange={v => setSize(Number(v) as OrbSize, false)} /></div>
  </Panel>;
}

export type VoiceGlowCardProps = BlockProps & StateControl<VoiceGlowState> & PaintControl & {
  level?: number; defaultLevel?: number; onLevelChange?: (level: number) => void;
};
const glowLabels = { idle: 'Microphone idle', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking' };

export function VoiceGlowCard({ id = 'voice-glow', className, ...props }: VoiceGlowCardProps = {}) {
  const [state, setState] = useChoice(glowStates, props.state, props.defaultState ?? 'listening', props.onStateChange, 'tap');
  const [paint, setPaint] = usePaint(props);
  const [rawLevel, changeLevel] = useControllableState({ value: props.level, defaultValue: props.defaultLevel ?? 0.64, onChange: props.onLevelChange });
  const level = unit(rawLevel);
  const { playSound } = useJuice();
  function setLevel(next: number) {
    if (!Number.isFinite(next) || unit(next) === level) return;
    playSound('scrub');
    changeLevel(unit(next));
  }
  useJuiceAgentNode(id, 'VoiceGlowCard', { state, level, paint }, { setState, setLevel, setPaint });
  return <Panel id={id} className={className} label="Voice glow" preview={
    <div className="j-amb-dictation">
      <VoiceGlow state={state} level={level} paint={paint} />
      <span className="j-amb-field-status"><Mic aria-hidden="true" size={14} />{glowLabels[state]}</span>
      <textarea aria-label="Dictation draft" spellCheck={false} rows={2} defaultValue="Leave a little room before the next take." />
    </div>
  }>
    <SegmentedControl aria-label="Voice state" role="group" options={glowOptions} value={state} onChange={v => setState(v, false)} />
    <Scrubber label="Audio level" value={Math.round(level * 100)} max={100} readout={`${Math.round(level * 100)}%`} onChange={v => setLevel(v / 100)} />
    <Swatches label="Paint" values={paints} value={paint} onChange={setPaint} />
  </Panel>;
}

const caption = 'Leave a little room before the next take.';
const captionLength = caption.split(/\s+/u).length;
export type VoiceWordsCaptionProps = BlockProps & PaintControl & {
  mode?: VoiceWordsMode; defaultMode?: VoiceWordsMode; onModeChange?: (mode: VoiceWordsMode) => void;
  progress?: number; defaultProgress?: number; onProgressChange?: (progress: number) => void;
  playing?: boolean; defaultPlaying?: boolean; onPlayingChange?: (playing: boolean) => void;
};

export function VoiceWordsCaption({ id = 'voice-words', className, ...props }: VoiceWordsCaptionProps = {}) {
  const [paint, setPaint] = usePaint(props);
  const jm = useJuiceMotion();
  const [mode, setMode] = useChoice(modes, props.mode, props.defaultMode ?? 'said', props.onModeChange, 'latch');
  const [rawProgress, changeProgress] = useControllableState({ value: props.progress, defaultValue: props.defaultProgress ?? 3 / captionLength, onChange: props.onProgressChange });
  const [playing, changePlaying] = useControllableState({ value: props.playing, defaultValue: props.defaultPlaying ?? false, onChange: props.onPlayingChange });
  const { playSound } = useJuice();
  const progress = unit(rawProgress);
  const count = wordCountAt(progress, captionLength);

  useEffect(() => {
    if (!playing) return;
    if (count === captionLength) {
      changePlaying(false);
      return;
    }
    const timer = window.setTimeout(() => changeProgress((count + 1) / captionLength), 410);
    return () => window.clearTimeout(timer);
  }, [playing, count, changeProgress, changePlaying]);

  function play() {
    if (playing) return;
    if (count === captionLength) changeProgress(0);
    playSound('tap');
    changePlaying(true);
  }
  function pause() {
    if (!playing) return;
    playSound('latch');
    changePlaying(false);
  }
  function setProgress(next: number) {
    if (!Number.isFinite(next)) return;
    if (playing) changePlaying(false);
    playSound('scrub');
    changeProgress(unit(next));
  }

  useJuiceAgentNode(id, 'VoiceWordsCaption', { mode, progress, playing, paint, wordsShown: count }, { setMode, setProgress, play, pause, setPaint });
  return <Panel id={id} className={className} label="Voice words" preview={
    <div className="j-amb-caption">
      <div className="j-amb-row"><span className="j-amb-field-status"><AudioLines size={15} aria-hidden="true" />{mode === 'said' ? 'Playback' : 'Dictation'}</span>
        <jm.adapter.button type="button" className="j-amb-transport" data-motion-press="true"
          whileTap={jm.active ? { scale: 0.95 } : undefined} transition={jm.spring('snappy')}
          style={{ transform: 'none', transitionProperty: 'background-color' }}
          aria-label={playing ? 'Pause' : count === captionLength ? 'Replay' : 'Play'} onClick={playing ? pause : play}>
          {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        </jm.adapter.button></div>
      <p><VoiceWords text={caption} mode={mode} progress={progress} paint={paint} /></p>
    </div>
  }>
    <SegmentedControl aria-label="Caption mode" role="group" options={modeOptions} value={mode} onChange={v => setMode(v, false)} />
    <Scrubber label="Word progress" max={captionLength} value={count} readout={`${count} / ${captionLength}`} onChange={v => setProgress(v / captionLength)} />
    <Swatches label="Paint" values={paints} value={paint} onChange={setPaint} />
  </Panel>;
}

type ArcTone = typeof tones[number];
export type WorkingArcShowcaseProps = BlockProps & ActiveControl & {
  tone?: ArcTone; defaultTone?: ArcTone; onToneChange?: (tone: ArcTone) => void;
};

function OrbitMark({ size, name, active, children }: { size: number; name: string; active: boolean; children: ReactNode }) {
  return <div className="j-amb-specimen"><span className="j-amb-mark" style={{ width: size, height: size }}>
    {children}<WorkingArc size={size} active={active} /></span><small>{name}</small></div>;
}

export function WorkingArcShowcase({ id = 'working-arc', className, ...props }: WorkingArcShowcaseProps = {}) {
  const [active, setActive] = useActive(props);
  const [tone, setTone] = useChoice(tones, props.tone, props.defaultTone ?? 'ink', props.onToneChange, 'pop');
  useJuiceAgentNode(id, 'WorkingArcShowcase', { active, tone }, { setActive, toggleActive: () => setActive(!active), setTone });
  return <Panel id={id} className={className} label="Working arc" preview={
    <div className="j-amb-marks" data-amb-paint={tone}>
      <OrbitMark name="Monogram" size={44} active={active}><span className="j-amb-monogram" aria-hidden="true">a</span></OrbitMark>
      <OrbitMark name="Avatar" size={36} active={active}>
        <svg viewBox="0 0 36 36" aria-hidden="true" className="j-amb-portrait">
          <circle cx="18" cy="18" r="18" fill="var(--juice-w20)" />
          <path d="M4 36c1-7 6-10 13-12-4-2-6-5-6-9 0-6 4-10 9-10 6 0 8 5 8 10l2 4-3 1c0 4-2 6-6 6v2c4 2 6 4 7 8z" fill="var(--juice-soft)" />
          <path d="M10 17C6 9 13 3 20 4c5 0 8 3 8 7-3 1-7 0-9-2-1 4-4 7-9 8z" fill="var(--fill-on)" />
        </svg>
      </OrbitMark>
      <OrbitMark name="Compact" size={22} active={active}><span className="j-amb-compact"><AudioLines size={13} aria-hidden="true" /></span></OrbitMark>
    </div>
  }>
    <div className="j-amb-row"><span>Active</span><Switch aria-label="Active" checked={active} onChange={v => setActive(v, false)} /></div>
    <Swatches label="Tone" values={tones} value={tone} onChange={setTone} />
  </Panel>;
}
