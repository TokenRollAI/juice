"use client";
import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Calendar,
  ClipboardPaste,
  KeyRound,
  Check,
  ChevronRight,
  Code,
  ArrowLeftRight,
  Cloud,
  Pencil,
  PanelLeft,
  RotateCcw,
  Eye,
  EyeOff,
  FileCode2,
  Folder,
  FolderOpen,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  Square,
  Volume2,
  VolumeX,
  Undo2,
  X,
} from 'lucide-react';
import {
  useControllableState,
  useIsomorphicLayoutEffect,
  useJuice,
  useJuiceAgentNode,
  useJuiceMotionEnabled,
  useRovingFocus,
  useScrubDrag,
} from './behaviors.tsx';
import { Button, IconButton } from './button.tsx';
import { useContentHeight } from './height-motion.ts';
import { pressEvents } from './press.ts';
import { juiceTiming } from './motion-tokens.ts';
import { rovingIndex } from './track.ts';
import { inertValue } from './react-compat.ts';
import { DualRangeSlider } from './components-radix-primitives.tsx';
import { TextField } from './components-foundation-forms.tsx';
import { OtpInput, Sheet, Tabs } from './components-composable.tsx';
import { Badge, Checkbox, RollingNumber } from './components.tsx';

// ---------------------------------------------------------------------------
// 13. OtpField (OneTimeCode — 6-Digit Auto-Advance & Paste Verification)
// ---------------------------------------------------------------------------

export function OtpField({
  id = 'otp-field',
  code: controlledCode,
  defaultCode = '4289',
  onCodeChange,
}: {
  id?: string;
  code?: string;
  defaultCode?: string;
  onCodeChange?: (code: string) => void;
}) {
  const { playSound } = useJuice();
  const [code, setCode] = useControllableState({
    value: controlledCode,
    defaultValue: defaultCode,
    onChange: onCodeChange,
  });
  const group = useRef<HTMLDivElement>(null);
  const isComplete = code.length === 6;

  const fillDemoCode = (val = '428910') => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setCode(clean);
    playSound(clean.length === 6 ? 'paid' : 'tap');
  };

  useJuiceAgentNode(
    id,
    'OtpField',
    { length: code.length, isComplete },
    {
      fill: (v?: unknown) => v === undefined || typeof v === 'string' ? fillDemoCode(v) : false,
      clear: () => {
        playSound('tap');
        setCode('');
      },
    },
  );

  return (
    <div id={id} className="j-slab j-task-card j-otp-card" data-complete={isComplete || undefined}>
      <div className="j-kit-heading">
        <strong>Security code</strong>
        <span role="status">
          <Badge tone={isComplete ? 'ok' : 'neutral'}>
            {isComplete ? <><Check size={13} aria-hidden="true" /> Complete</> : <><RollingNumber value={code.length} motion="step" /> / 6</>}
          </Badge>
        </span>
      </div>
      <p className="j-code-hint">Enter the six digits or paste the full code.</p>
      <OtpInput.Root aria-label="One-time passcode" value={code} onValueChange={next => {
        setCode(next);
        playSound(next.length === 6 ? 'paid' : 'tick');
      }}>
        <div ref={group} className="j-otp-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <OtpInput.Slot key={index} index={index} aria-label={`Digit ${index + 1}`}
              onPaste={event => {
                const text = event.clipboardData.getData('text');
                if (text.replace(/\D/g, '').length >= 6) {
                  event.preventDefault();
                  fillDemoCode(text);
                }
              }} />
          ))}
        </div>
      </OtpInput.Root>

      <div className="j-code-actions">
        <Button variant="secondary" size="sm" leftIcon={<ClipboardPaste size={15} />} onClick={() => fillDemoCode()}>
          Paste 428-910
        </Button>
        <Button size="sm" variant="ghost" disabled={!code.length} onClick={() => {
          playSound('tap');
          setCode('');
          group.current?.querySelector('input')?.focus({ preventScroll: true });
        }}>Clear</Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 14. PassStrength (Native Password Reveal & Live Rule Checklist)
// ---------------------------------------------------------------------------

export function PassStrength({
  id = 'pass-strength',
  value,
  defaultValue = 'Juice#Craft2026!',
  onChange,
  revealed: controlledRevealed,
  defaultRevealed = false,
  onRevealedChange,
}: {
  id?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
}) {
  const { playSound } = useJuice();
  const [val, setVal] = useControllableState({ value, defaultValue, onChange });
  const [revealed, setRevealed] = useControllableState({
    value: controlledRevealed,
    defaultValue: defaultRevealed,
    onChange: onRevealedChange,
  });

  const length = Array.from(val).length;
  const rules = [
    { label: '10+ characters', met: length >= 10 },
    { label: 'Mixed case', met: /[A-Z]/.test(val) && /[a-z]/.test(val) },
    { label: 'Number', met: /\d/.test(val) },
    { label: 'Symbol', met: /[^\p{L}\p{N}\s]/u.test(val) },
  ];
  const score = rules.filter((rule) => rule.met).length;
  const tone = score === rules.length ? 'ok' : score >= 2 ? 'warn' : 'neutral';
  const toggleReveal = () => {
    playSound('pop');
    setRevealed((r) => !r);
  };

  useJuiceAgentNode(
    id,
    'PassStrength',
    { length, score, revealed },
    {
      toggleReveal,
      setPassword: (next: unknown) => typeof next === 'string' && setVal(next),
    },
  );

  return (
    <div id={id} className="j-slab j-task-card j-pass-card">
      <div className="j-kit-heading">
        <label htmlFor={`${id}-input`}>Signing key password</label>
        <span role="status" dir="ltr">
          <Badge tone={tone}><RollingNumber value={score} motion="step" /> / {rules.length} rules</Badge>
        </span>
      </div>
      <TextField
        id={`${id}-input`}
        type={revealed ? 'text' : 'password'}
        autoComplete="new-password"
        autoCapitalize="off"
        spellCheck={false}
        aria-describedby={`${id}-rules`}
        value={val}
        onChange={setVal}
        prefix={<KeyRound size={16} aria-hidden="true" />}
        suffix={
          <Button variant="ghost" size="sm" className="j-pass-toggle"
            aria-controls={`${id}-input`} aria-label={revealed ? 'Hide password' : 'Show password'} onClick={toggleReveal}>
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
            {revealed ? 'Hide' : 'Show'}
          </Button>
        }
      />
      <div
        className="j-pass-bars"
        role="meter"
        aria-label="Password rules met"
        aria-valuemin={0}
        aria-valuemax={rules.length}
        aria-valuenow={score}
        data-tone={tone}
      >
        {rules.map(({ label }, i) => <span key={label} data-filled={i < score} />)}
      </div>
      <ul className="j-pass-rules" id={`${id}-rules`}>
        {rules.map(({ label, met }) => (
          <li key={label} data-met={met}>
            <span aria-hidden="true">{met && <Check size={12} strokeWidth={3} />}</span>
            <bdi dir="ltr">{label}</bdi>
            <span className="j-sr-only">{met ? ' met.' : ' required.'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 15. TimeSlotPicker (StandingCalendar — Day Strip + Slot Matrix)
// ---------------------------------------------------------------------------

const DAYS = [
  { id: 'mon', day: 'Mon', date: '18' },
  { id: 'tue', day: 'Tue', date: '19' },
  { id: 'wed', day: 'Wed', date: '20' },
  { id: 'thu', day: 'Thu', date: '21' },
  { id: 'fri', day: 'Fri', date: '22' },
] as const;

const SLOTS = ['09:30', '11:00', '14:00', '16:30'] as const;

export function TimeSlotPicker({
  id = 'time-slot-picker',
  defaultDay = 'wed',
  defaultSlot = '14:00',
}: {
  id?: string;
  defaultDay?: string;
  defaultSlot?: string;
}) {
  const { playSound } = useJuice();
  const animate = useJuiceMotionEnabled();
  const [day, setDay] = useState(() => DAYS.find(d => d.id === defaultDay) ?? DAYS[2]);
  const [slot, setSlot] = useState(() => SLOTS.find(s => s === defaultSlot) ?? SLOTS[2]);
  const [booked, setBooked] = useState(false);

  function selectDay(value: string) {
    const next = DAYS.find(d => d.id === value);
    if (!next) return false;
    if (day === next) return;
    playSound('tick');
    setDay(next);
    setBooked(false);
  }
  function selectSlot(value: string) {
    const next = SLOTS.find(s => s === value);
    if (!next) return false;
    if (slot === next) return;
    playSound('tap');
    setSlot(next);
    setBooked(false);
  }
  function book() {
    if (booked) return;
    playSound('paid');
    setBooked(true);
  }
  function reschedule() {
    if (!booked) return;
    playSound('tap');
    setBooked(false);
  }
  useJuiceAgentNode(id, 'TimeSlotPicker', { day: day.id, slot, booked }, { selectDay, selectSlot, book, reschedule });

  // Each group is one Tab stop. Up/down in the two-column grid stays in
  // the same visual column. Horizontal movement follows the reading direction.
  function move(event: React.KeyboardEvent<HTMLDivElement>, columns: number) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    const group = event.currentTarget;
    const buttons = Array.from(group.querySelectorAll('button'));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    const rtl = !vertical && group.ownerDocument.defaultView?.getComputedStyle(group).direction === 'rtl';
    const next = vertical
      ? (index + (event.key === 'ArrowUp' ? -columns : columns) + buttons.length) % buttons.length
      : rovingIndex(event.key, index, buttons.length, 'horizontal', rtl);
    if (next === undefined) return;
    event.preventDefault();
    buttons[next]?.focus();
    buttons[next]?.click();
  }

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-slot-card" data-animate={animate ? undefined : 'off'}>
      <div className="j-kit-heading">
        <strong><Calendar size={18} aria-hidden="true" /> Review</strong>
        <Badge tone={booked ? 'ok' : 'signal'}>
          {booked ? <><Check size={13} aria-hidden="true" />Booked</> : `${day.day}, Nov ${day.date}`}
        </Badge>
      </div>

      <div className="j-day-strip" role="radiogroup" aria-label="Day in November" onKeyDown={event => move(event, 1)}>
        {DAYS.map(d => (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={day === d}
            tabIndex={day === d ? 0 : -1}
            data-active={day === d || undefined}
            className="j-day-btn"
            onClick={() => selectDay(d.id)}
          >
            <span>{d.day}</span>
            <span>{d.date}</span>
          </button>
        ))}
      </div>

      <div className="j-time-grid" role="radiogroup" aria-label="Time" onKeyDown={event => move(event, 2)}>
        {SLOTS.map(s => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={slot === s}
            tabIndex={slot === s ? 0 : -1}
            data-selected={slot === s || undefined}
            className="j-time-pill"
            onClick={() => selectSlot(s)}
          >
            <span>{s}</span>
            <span><Check size={14} aria-hidden="true" /> PST</span>
          </button>
        ))}
      </div>

      <button type="button" className="j-state-btn" data-state={booked ? 'success' : 'idle'} onClick={booked ? reschedule : book}>
        <span className="j-slot-actions">
          <span aria-hidden={booked}>Confirm {slot} PST</span>
          <span aria-hidden={!booked}><RefreshCw size={14} aria-hidden="true" />Reschedule</span>
        </span>
      </button>
      <span className="j-sr-only" role="status">
        {booked && `Booked for ${day.day}, November ${day.date} at ${slot} PST.`}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 16. RadialDial (Rotary Arc Gauge & Hardware Detent Scrub Dial)
// ---------------------------------------------------------------------------

function clampDial(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0;
}

export function RadialDial({
  id = 'radial-dial',
  value,
  defaultValue = 68,
  onChange,
}: {
  id?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
}) {
  const { playSound } = useJuice();
  const [val, setVal] = useControllableState({
    value: value === undefined ? undefined : clampDial(value),
    defaultValue: clampDial(defaultValue),
    onChange,
  });
  const [held, setHeld] = useState(false);
  const drag = useRef<{
    element: HTMLDivElement;
    pointer: number;
    start: number;
    x: number;
    y: number;
    angle: number | null;
  } | null>(null);

  const change = (raw: number) => {
    const next = clampDial(raw);
    if (next === val) return;
    if (!drag.current || Math.floor(val / 5) !== Math.floor(next / 5)) playSound('tick');
    setVal(next);
  };

  useJuiceAgentNode(id, 'RadialDial', { value: val }, {
    setValue: (v: unknown) => typeof v === 'number' && Number.isFinite(v) && change(v),
  });

  // Start the sweep at the lower left. A grab in the centre uses relative
  // movement, so pressing the number never sends the dial to a random angle.
  const track = (e: React.PointerEvent<HTMLDivElement>, start = false) => {
    const el = e.currentTarget;
    if (start) {
      if (drag.current || !e.isPrimary || e.button !== 0) return;
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      setHeld(true);
      drag.current = { element: el, pointer: e.pointerId, start: val, x: e.clientX, y: e.clientY, angle: null };
    }
    const d = drag.current;
    if (d?.pointer !== e.pointerId) return;
    // A browser can lose the release when a captured mouse leaves its window.
    if (e.pointerType === 'mouse' && (!(e.buttons & 1) || e.clientX < 0 || e.clientY < 0 ||
        e.clientX > window.innerWidth || e.clientY > window.innerHeight)) {
      endDrag(el);
      return;
    }
    const box = el.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    if (!start && d.angle === null) {
      change(d.start + ((e.clientX - d.x) - (e.clientY - d.y)) * 100 / box.width);
      return;
    }
    if (Math.hypot(x, y) < box.width * 0.22) return;
    const angle = (Math.atan2(y, x) * 180 / Math.PI - 135 + 360) % 360;
    // Unwrap across the bottom gap. Dragging past either stop must not
    // wrap to the other end, but reversing back into the arc works at once.
    const previous = d.angle ?? 135;
    d.angle = angle + 360 * Math.round((previous - angle) / 360);
    // A rounded screen coordinate at an end tick can be nearly 2° off.
    const degrees = start && d.angle < 2 ? 0 : start && d.angle > 268 ? 270 : d.angle;
    change(degrees / 2.7);
  };
  const endDrag = (el: HTMLDivElement, pointer = drag.current?.pointer) => {
    if (pointer === undefined || pointer !== drag.current?.pointer) return;
    drag.current = null;
    setHeld(false);
    if (el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer);
  };
  useEffect(() => {
    if (!held) return;
    const cancel = () => {
      if (drag.current) endDrag(drag.current.element);
    };
    window.addEventListener('blur', cancel);
    return () => window.removeEventListener('blur', cancel);
  }, [held]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
    const step = e.shiftKey ? 1 : 4;
    let next: number;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowUp': next = val + step; break;
      case 'ArrowLeft': case 'ArrowDown': next = val - step; break;
      case 'PageUp': next = val + 10; break;
      case 'PageDown': next = val - 10; break;
      case 'Home': next = 0; break;
      case 'End': next = 100; break;
      case 'Escape':
        if (!drag.current) return;
        next = drag.current.start;
        e.stopPropagation();
        break;
      default: return;
    }
    e.preventDefault();
    endDrag(e.currentTarget);
    change(next);
  };

  const tone = val > 85 ? 'danger' : val > 65 ? 'warn' : 'ok';
  const level = val > 85 ? 'Critical' : val > 65 ? 'Elevated' : 'Optimal';
  const tokens = Math.round(val * 1.28);
  return (
    <div id={id} className="j-slab j-task-card j-dial-card" data-tone={tone}>
      <div className="j-kit-heading">
        <strong>Context window</strong>
        <Badge tone={tone}>{level}</Badge>
      </div>
      <div className="j-dial-well">
        <div
          className="j-dial-stage"
          role="slider"
          tabIndex={0}
          dir="ltr"
          aria-label="Context Window Pressure Dial"
          aria-describedby={`${id}-hint`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={val}
          aria-valuetext={`${val}%, ${tokens}k of 128k tokens, ${level}`}
          data-held={held || undefined}
          onPointerDown={(e) => track(e, true)}
          onPointerMove={(e) => track(e)}
          onPointerUp={(e) => endDrag(e.currentTarget, e.pointerId)}
          onPointerCancel={(e) => endDrag(e.currentTarget, e.pointerId)}
          onLostPointerCapture={(e) => endDrag(e.currentTarget, e.pointerId)}
          onBlur={(e) => endDrag(e.currentTarget)}
          onKeyDown={onKeyDown}
        >
          <svg
            viewBox="0 0 112 112"
            aria-hidden="true"
            fill="none"
            style={{ '--j-dial-value': val } as React.CSSProperties}
          >
            <g strokeWidth="8" strokeLinecap="round" transform="rotate(135 56 56)">
              <circle cx="56" cy="56" r="42" pathLength="100" stroke="var(--juice-w12)" strokeDasharray="75 100" />
              <circle cx="56" cy="56" r="42" pathLength="100" className="j-dial-fill" />
            </g>
            {Array.from({ length: 51 }, (_, i) => (
              <path key={i} d={i % 5 ? 'M107 56h1.5' : 'M105 56h4'} stroke={i % 5 ? 'var(--juice-w20)' : 'var(--juice-mute)'}
                transform={`rotate(${135 + i * 5.4} 56 56)`} />
            ))}
            <g className="j-dial-thumb">
              <circle cx="98" cy="56" r="6" fill="var(--fill-slab)" stroke="var(--fill-on)" strokeWidth="2.5" />
            </g>
          </svg>
          <span aria-hidden="true">{val}%</span>
        </div>
        <div className="j-dial-readout">
          <strong dir="ltr"><RollingNumber motion="step" value={tokens} suffix="k" /></strong>
          <span dir="ltr">of 128k tokens</span>
          <span id={`${id}-hint`}>
            Drag or use arrow keys<span className="j-sr-only">. Hold Shift for steps of 1%.</span>
          </span>
        </div>
      </div>
      <div className="j-dial-presets" role="group" aria-label="Pressure presets">
        {[32, 68, 92].map((preset) => (
          <Button
            key={preset}
            variant="secondary"
            pressed={preset === val}
            onClick={() => change(preset)}
          >
            <bdi dir="ltr">{preset}%</bdi>
          </Button>
        ))}
      </div>
    </div>
  );
}

export { SwipeCard } from './components-swipe.tsx';

// ---------------------------------------------------------------------------
// 18. SelectionToolbar (FormatBar — Floating Contextual Toolbar Morph)
// ---------------------------------------------------------------------------

export function SelectionToolbar({ id = 'selection-toolbar' }: { id?: string }) {
  const { playSound } = useJuice();
  const sample = useContentHeight(useJuiceMotionEnabled());
  const [formats, setFormats] = useState<string[]>(['bold']);
  const [aiMode, setAiMode] = useState(false);
  const [text, setText] = useState('Concentric tokens replace 1px borders with color-mix ramps.');
  const [previous, setPrevious] = useState<{ text: string; formats: string[] } | null>(null);
  const [active, setActive] = useState('bold');
  const bar = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const concise = 'Use color-mix instead of borders.';
  const css = 'background: color-mix(in oklab, var(--fill-on) 6%, var(--fill-slab));';

  const focus = (tool: string) => {
    bar.current?.querySelector<HTMLButtonElement>(`[data-tool="${tool}"]`)?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    focus(active);
  }, [active, aiMode]);

  const switchMode = (open: boolean) => {
    restoreFocus.current = !!bar.current?.contains(document.activeElement);
    setAiMode(open);
    setActive(open ? (text === concise ? 'css' : 'tighten') : 'rewrite');
  };
  const toggleFormat = (fmt: string) => {
    if (!['bold', 'code', 'link'].includes(fmt)) return false;
    playSound('tap');
    setFormats((prev) => (prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]));
  };
  const openAi = () => {
    playSound('pop');
    switchMode(true);
  };
  const rewrite = (next: string) => {
    if (text !== next) {
      setPrevious({ text, formats });
      setText(next);
      if (next === css) setFormats(['code']);
      playSound('paid');
    }
    switchMode(false);
  };
  const undo = () => {
    if (!previous) return false;
    playSound('tap');
    setText(previous.text);
    setFormats(previous.formats);
    setPrevious(null);
    switchMode(false);
  };
  const applyAiPolish = () => rewrite(concise);
  useJuiceAgentNode(id, 'SelectionToolbar', { formats, aiMode, text }, {
    toggleFormat, openAi, applyAiPolish, undoRewrite: undo,
  });

  const tools = aiMode ? [
    { key: 'tighten', label: 'Tighten copy', Icon: Scissors, run: applyAiPolish, hidden: text === concise },
    { key: 'css', label: 'To CSS', Icon: Code, run: () => rewrite(css), hidden: text === css },
    { key: 'close', label: 'Close rewrite', Icon: X, run: () => switchMode(false) },
  ] : [
    { key: 'bold', label: 'Bold', Icon: Bold, run: () => toggleFormat('bold') },
    { key: 'code', label: 'Code', Icon: Code, run: () => toggleFormat('code') },
    { key: 'link', label: 'Link', Icon: Link2, run: () => toggleFormat('link') },
    { key: 'undo', label: 'Undo rewrite', Icon: Undo2, run: undo, hidden: !previous },
    { key: 'rewrite', label: 'Rewrite', Icon: Scissors, run: openAi },
  ];
  const visible = tools.filter((tool) => !tool.hidden);
  const roving = useRovingFocus({
    items: visible.map((tool) => tool.key),
    active,
    orientation: 'horizontal',
    onSelect: focus,
  });

  let content: React.ReactNode = formats.includes('code') ? <code>{text}</code> : text;
  if (formats.includes('bold')) content = <strong>{content}</strong>;
  if (formats.includes('link')) {
    content = (
      <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix" target="_blank" rel="noreferrer">
        {content}<span className="j-sr-only"> (MDN, opens in a new tab)</span>
      </a>
    );
  }

  return (
    <div id={id} className="j-slab j-task-card j-sel-card">
      <div
        ref={bar}
        className="j-sel-bar"
        role="toolbar"
        aria-label={aiMode ? 'Rewrite options' : 'Text formatting toolbar'}
        aria-orientation="horizontal"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && aiMode) {
            e.preventDefault();
            e.stopPropagation();
            switchMode(false);
          } else roving.onKeyDown(e);
        }}
      >
        {visible.map(({ key, label, Icon, run }) => (
          <Button
            key={key}
            variant="ghost"
            className="j-sel-tool"
            data-tool={key}
            aria-label={label}
            title={label}
            pressed={['bold', 'code', 'link'].includes(key) ? formats.includes(key) : undefined}
            tabIndex={active === key ? 0 : -1}
            onFocus={() => setActive(key)}
            onClick={run}
          >
            <Icon size={16} />
            {!['link', 'undo', 'close'].includes(key) && <span>{label}</span>}
          </Button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div ref={sample} className="j-sel-preview" dir="auto"><mark>{content}</mark></div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 19. DataGrid (Coss UI + UI SDK InlineEdit — High-Density Operator Table)
// ---------------------------------------------------------------------------

type WorkerRow = { id: string; service: string; region: string; quota: number; selected: boolean };

const minimumQuota = 10;
const quotaBoost = 200;

function readQuota(draft: string) {
  if (!draft.trim()) return { error: 'Enter a cap.' };
  if (!/^-?\d+$/.test(draft)) return { error: 'Use whole numbers.' };
  const value = Number(draft);
  if (value < minimumQuota) return { error: 'Minimum is ' + minimumQuota + '.' };
  if (!Number.isSafeInteger(value)) return { error: 'Max ' + Number.MAX_SAFE_INTEGER.toLocaleString('en-US') + '.' };
  return { value };
}

export function DataGrid({ id = 'data-grid' }: { id?: string }) {
  const { playSound } = useJuice();
  const [rows, setRows] = useState<WorkerRow[]>([
    { id: 'r1', service: 'auth-edge', region: 'sjc', quota: 250, selected: false },
    { id: 'r2', service: 'juice-sync', region: 'fra', quota: 640, selected: true },
    { id: 'r3', service: 'render-worker', region: 'iad', quota: 1200, selected: false },
  ]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftQuota, setDraftQuota] = useState('');
  const [attempted, setAttempted] = useState(false);
  const draft = readQuota(draftQuota);
  const error = attempted && draft.error;
  const editing = rows.find(row => row.id === editingId);
  const wideRow = draftQuota.length > 6 ? editingId : null;
  const hintId = id + '-quota-hint';

  const returnToCell = useRef<string | null>(null);
  // A touch-generated blur and click can arrive in one React batch. The
  // second event must see the completed edit before the next render.
  const closing = useRef(false);
  const grid = useRef<HTMLTableElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (editingId) {
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    } else if (returnToCell.current) {
      grid.current?.querySelector<HTMLButtonElement>(`[data-quota="${returnToCell.current}"]`)?.focus({ preventScroll: true });
      returnToCell.current = null;
    }
  }, [editingId]);

  const selectedCount = rows.filter((r) => r.selected).length;
  const overflow = rows.some(row => {
    const quota = row.id === editingId ? draft.value ?? row.quota : row.quota;
    return row.selected && quota > Number.MAX_SAFE_INTEGER - quotaBoost;
  });

  function beginEdit(rowId: string, quota: number) {
    if (editing && !closing.current && (editing.id === rowId || commitEdit(true) === false)) return false;
    closing.current = false;
    returnToCell.current = null;
    playSound('tap');
    setDraftQuota(String(quota));
    setAttempted(false);
    setEditingId(rowId);
  }

  function closeEdit(restoreFocus: boolean) {
    closing.current = true;
    returnToCell.current = restoreFocus ? editingId : null;
    setEditingId(null);
  }

  function saveQuota(rowId: string, value: number) {
    playSound('latch');
    setRows(prev => prev.map(row => row.id === rowId ? { ...row, quota: value } : row));
  }

  function commitEdit(restoreFocus: boolean) {
    if (!editing || closing.current) return;
    if (draft.value === undefined) {
      setAttempted(true);
      if (restoreFocus) input.current?.focus();
      return false;
    }
    if (draft.value !== editing.quota) saveQuota(editing.id, draft.value);
    closeEdit(restoreFocus);
  }

  function stepQuota(step: number) {
    const next = draft.value === undefined ? undefined : draft.value + step;
    if (next === undefined) setAttempted(true);
    else if (next >= minimumQuota && Number.isSafeInteger(next)) setDraftQuota(String(next));
    input.current?.focus({ preventScroll: true });
  }

  const boostSelected = () => {
    if (!selectedCount || overflow) return false;
    if (editing && commitEdit(true) === false) return false;
    playSound('paid');
    setRows(prev => prev.map(row => row.selected ? { ...row, quota: row.quota + quotaBoost } : row));
  };

  useJuiceAgentNode(
    id,
    'DataGrid',
    { selectedCount, editingId, quotas: rows.map((r) => ({ id: r.id, quota: r.quota })) },
    {
      editSecondRow: () => beginEdit('r2', 980),
      commitSecondRow: () => {
        if (!editing) return saveQuota('r2', 980);
        if (editing.id !== 'r2' || draft.value !== 980) {
          setAttempted(true);
          return false;
        }
        return commitEdit(input.current === document.activeElement);
      },
      boostSelected,
    },
  );

  return (
    <div id={id} className="j-slab j-task-card j-grid-card"
      onKeyDown={event => {
        if (event.key === 'Enter' && event.repeat && event.target instanceof HTMLButtonElement &&
            event.target.hasAttribute('data-quota')) event.preventDefault();
        if (editing && event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          closeEdit(true);
        }
      }}
      onBlur={event => {
        // Moving between the field and its controls is still one edit.
        if (!editing || !event.target.closest('[data-quota-editor]')) return;
        if (event.relatedTarget instanceof Element && event.currentTarget.contains(event.relatedTarget) &&
            event.relatedTarget.closest('[data-quota-editor]')) return;
        commitEdit(false);
      }}>
      <div className="j-kit-heading">
        <strong>Worker quotas</strong>
        <Button size="sm" variant="secondary" disabled={!selectedCount || overflow} onClick={boostSelected}>
          +{quotaBoost} RPS ({selectedCount})
        </Button>
      </div>

      <table className="j-grid-table" ref={grid} aria-label="Worker quotas">
        <thead>
          <tr>
            <th data-part="selection" aria-label="Select" />
            <th>Service</th>
            <th data-part="region">Region</th>
            <th data-part="quota">RPS Cap</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="j-grid-row" data-selected={row.selected ? 'true' : undefined}>
              <td data-part="selection">
                <Checkbox
                  aria-label={`Select ${row.service}`}
                  checked={row.selected}
                  onChange={(next) => {
                    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, selected: next } : r)));
                  }}
                />
              </td>
              <td data-part="service">
                {row.service}
                {wideRow === row.id && <code>{row.region}</code>}
              </td>
              <td data-part="region" hidden={wideRow === row.id}>
                <code>{row.region}</code>
              </td>
              <td data-part="quota" colSpan={wideRow === row.id ? 2 : 1}>
                {editingId === row.id ? (
                  <input
                    ref={input}
                    data-quota-editor=""
                    type="text"
                    role="spinbutton"
                    inputMode="numeric"
                    autoComplete="off"
                    enterKeyHint="done"
                    dir="ltr"
                    aria-label="Edit RPS Cap"
                    aria-describedby={hintId}
                    aria-invalid={!!error || undefined}
                    aria-valuemin={minimumQuota}
                    aria-valuemax={Number.MAX_SAFE_INTEGER}
                    aria-valuenow={draft.value}
                    aria-valuetext={draft.value === undefined ? draftQuota || 'Empty' : undefined}
                    className="j-inline-input"
                    value={draftQuota}
                    onChange={(e) => setDraftQuota(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing || !['Enter', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.key === 'Enter') commitEdit(true);
                      else stepQuota(e.key === 'ArrowUp' ? 1 : -1);
                    }}
                  />
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    data-quota={row.id}
                    aria-label={`Edit ${row.service} RPS cap, ${row.quota}`}
                    leftIcon={<Pencil size={12} aria-hidden="true" />}
                    onClick={() => beginEdit(row.id, row.quota)}
                  >
                    {row.quota < 1_000_000 ? <RollingNumber value={row.quota} /> : (
                      <bdi className="j-grid-digits">
                        {row.quota.toLocaleString('en-US').split(',').map((part, index, parts) => (
                          <span key={index}>{part}{index + 1 < parts.length && ','}</span>
                        ))}
                      </bdi>
                    )}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && (
        <div className="j-grid-editor" data-quota-editor="" data-long={draftQuota.length > 10 || undefined}
          onMouseDown={event => event.preventDefault()}>
          <span id={hintId} role="status" aria-atomic="true" data-invalid={!!error || undefined}>
            <span className="j-sr-only">{editing.service}. </span>
            {error || <>Min. {minimumQuota}</>}
            {draftQuota.length > 10 && <bdi>Draft {draftQuota}</bdi>}
          </span>
          <IconButton label="Decrease RPS cap" title="Decrease by 1" disabled={draft.value === undefined || draft.value === minimumQuota}
            onClick={() => stepQuota(-1)}>−</IconButton>
          <IconButton label="Increase RPS cap" title="Increase by 1" disabled={draft.value === undefined || draft.value === Number.MAX_SAFE_INTEGER}
            onClick={() => stepQuota(1)}><Plus size={16} /></IconButton>
          <Button size="sm" aria-label="Cancel edit" title="Cancel edit (Esc)" variant="ghost" onClick={() => closeEdit(true)}>
            <X size={17} aria-hidden="true" /><span>Cancel</span>
          </Button>
          <Button size="sm" aria-label="Save RPS cap" title="Save RPS cap (Enter)" onClick={() => commitEdit(true)}>
            <Check size={18} aria-hidden="true" /><span>Save</span>
          </Button>
        </div>
      )}
      {overflow && <span className="j-grid-limit" role="alert">Boost exceeds the maximum RPS cap.</span>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 20. TreeExplorer (UI SDK TreeCollection — Hierarchical File Navigator)
// ---------------------------------------------------------------------------

export function TreeExplorer({ id = 'tree-explorer' }: { id?: string }) {
  const { playSound } = useJuice();
  const [openFolders, setOpenFolders] = useState({ src: true });
  const [activeFile, setActiveFile] = useState('styles.css');
  const [cursor, setCursor] = useState(activeFile);
  const tree = useRef<HTMLDivElement>(null);
  const search = useRef({ prefix: '', time: 0 });
  const files = [
    { name: 'styles.css', diff: '+96', tone: 'ok' as const },
    { name: 'behaviors.tsx', diff: 'M', tone: 'signal' as const },
    { name: 'sound.ts', diff: '3KB', tone: 'neutral' as const },
    { name: 'components.tsx', diff: '+46', tone: 'ok' as const },
  ];
  const open = openFolders.src;
  const nodes = open ? ['src', ...files.map((file) => file.name)] : ['src'];

  // Navigation moves focus independently of selection. The tree contributes
  // exactly one Tab stop, including while the folder is collapsing.
  const focusNode = (name: string) => {
    setCursor(name);
    tree.current?.querySelector<HTMLElement>(`[data-node="${name}"]`)?.focus();
  };
  const toggleFolder = (folder: string) => {
    if (folder !== 'src') return false;
    if (tree.current?.contains(document.activeElement) && cursor !== 'src') focusNode('src');
    else setCursor('src');
    playSound('tap');
    setOpenFolders((prev) => ({ src: !prev.src }));
  };
  const selectFile = (name: string) => {
    if (!files.some((file) => file.name === name)) return false;
    if (!open) setOpenFolders({ src: true });
    if (!tree.current?.contains(document.activeElement)) setCursor(name);
    if (activeFile !== name) playSound('tick');
    setActiveFile(name);
  };
  useJuiceAgentNode(id, 'TreeExplorer', { activeFile, openFolders }, { selectFile, toggleFolder });

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
    const index = nodes.indexOf(cursor);
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === 'ArrowDown') focusNode(nodes[index + 1] ?? cursor);
    else if (e.key === 'ArrowUp') focusNode(nodes[index - 1] ?? cursor);
    else if (e.key === 'Home') focusNode('src');
    else if (e.key === 'End') focusNode(nodes[nodes.length - 1]!);
    else if (e.key === forward) {
      if (!open) toggleFolder('src');
      else if (cursor === 'src') focusNode(nodes[1]!);
    } else if (e.key === backward) {
      if (cursor !== 'src') focusNode('src');
      else if (open) toggleFolder('src');
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (!e.repeat) {
        if (cursor === 'src') toggleFolder('src');
        else selectFile(cursor);
      }
    } else if (e.key.length === 1) {
      const key = e.key.toLowerCase();
      const { prefix, time } = search.current;
      const query = e.timeStamp - time < 600 && prefix !== key ? prefix + key : key;
      const ordered = [...nodes.slice(index + 1), ...nodes.slice(0, index + 1)];
      const match = ordered.find((name) => name.startsWith(query));
      search.current = { prefix: match ? query : '', time: e.timeStamp };
      if (match) focusNode(match);
    } else return;
    e.preventDefault();
  };

  return (
    <div id={id} className="j-slab j-task-card j-tree-card">
      <div className="j-tree-heading">
        <span role="status" dir="ltr"><span>packages/juice/</span>src/<strong>{activeFile}</strong></span>
        <Badge tone="ok"><bdi dir="ltr">+142</bdi></Badge>
      </div>
      <div
        ref={tree}
        role="tree"
        {...pressEvents}
        aria-label="Package source tree"
        onKeyDown={onKeyDown}
        onFocus={(e) => setCursor(e.target.dataset.node!)}
      >
        <div
          className="j-tree-row"
          role="treeitem"
          data-node="src"
          data-juice-pressable=""
          aria-expanded={open}
          aria-owns={`${id}-files`}
          tabIndex={cursor === 'src' ? 0 : -1}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            toggleFolder('src');
          }}
        >
          <ChevronRight size={14} aria-hidden="true" className="j-tree-arrow j-reveal-arrow" />
          <span className="j-tree-folder" aria-hidden="true"><Folder size={16} /><FolderOpen size={16} /></span>
          <span>src</span>
          <span dir="ltr">{files.length} files</span>
        </div>
        <div id={`${id}-files`} role="group" className="j-tree-branch j-reveal"
          data-open={open} aria-hidden={!open} inert={open ? undefined : inertValue}>
          <div>
            {files.map((file) => (
              <div
                key={file.name}
                role="treeitem"
                data-juice-pressable=""
                data-node={file.name}
                aria-selected={activeFile === file.name}
                tabIndex={open && cursor === file.name ? 0 : -1}
                className="j-tree-row"
                onClick={() => {
                  focusNode(file.name);
                  selectFile(file.name);
                }}
              >
                <FileCode2 size={15} />
                <span dir="ltr">{file.name}</span>
                <Badge tone={file.tone}><bdi dir="ltr">{file.diff}</bdi></Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 21. ResizableSplit (UI SDK Resize — Dual-Pane Workspace Splitter)
// ---------------------------------------------------------------------------

export function ResizableSplit({
  id = 'resizable-split',
  ratio: controlledRatio,
  defaultRatio = 42,
}: {
  id?: string;
  ratio?: number;
  defaultRatio?: number;
}) {
  const { playSound } = useJuice();
  const [requestedRatio, setRatio] = useControllableState({
    value: controlledRatio,
    defaultValue: defaultRatio,
  });
  const min = 24;
  const max = 100 - min;
  const ratio = Number.isFinite(requestedRatio) ? Math.max(min, Math.min(max, requestedRatio)) : 42;

  const left = Math.round(ratio);
  const scrub = useScrubDrag({
    value: ratio,
    continuous: true,
    panY: true,
    min,
    max,
    step: 2,
    onChange: setRatio,
    onScrubSound: () => playSound('tick'),
  });

  const reset50 = () => {
    playSound('pop');
    setRatio(50);
  };
  useJuiceAgentNode(
    id,
    'ResizableSplit',
    { leftPct: ratio, rightPct: 100 - ratio },
    {
      setRatio: (v: number) => {
        if (!Number.isFinite(v) || v < min || v > max) return false;
        playSound('tap');
        setRatio(v);
      },
      reset50,
    },
  );

  return (
    <div id={id} className="j-slab j-task-card j-resize-card">
      <div className="j-kit-heading">
        <strong>Panel widths</strong>
        <Button variant="ghost" size="sm" leftIcon={<RotateCcw size={14} />} onClick={reset50}>Split evenly</Button>
      </div>
      <div
        className="j-resize-box"
        aria-label="Resizable workspace panels"
        aria-valuetext={`Navigation ${left}%, main ${100 - left}%`}
        aria-description="Drag the divider or use the arrow keys. Double-click to split evenly."
        {...scrub.scrubProps}
        onDoubleClick={reset50}
      >
        {/* Map the physical pointer to the same interval as the visible split.
            The divider spans only the available 24–76% of the two panes. */}
        <span
          aria-hidden="true"
          className="j-resize-range"
          ref={(node) => { scrub.trackRef.current = node; }}
          style={{ width: `${max - min}%` }}
        />
        <div className="j-resize-pane" style={{ width: `${ratio}%` }}>
          <span><PanelLeft size={15} /> Nav</span>
          <strong>{left}%</strong>
        </div>
        <div
          title="Double-click to split evenly"
          className="j-resize-handle"
          data-held={scrub.held ? 'true' : undefined}
        >
          <span className="j-resize-pill" />
        </div>
        <div className="j-resize-pane">
          <span>Main</span>
          <strong>{100 - left}%</strong>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 22. FilterBar (Faceted Token Filter & Inline Operator Cycler)
// ---------------------------------------------------------------------------

export function FilterBar({ id = 'filter-bar' }: { id?: string }) {
  const { playSound } = useJuice();
  const [status, setStatus] = useState<'Active' | 'Canary' | 'Paused'>('Active');
  const [latency, setLatency] = useState<'< 50ms' | '< 120ms' | 'Any'>('< 50ms');
  const [region, setRegion] = useState<string | null>('us-east');

  const cycleStatus = () => {
    playSound('tap');
    const order = ['Active', 'Canary', 'Paused'] as const;
    setStatus(order[(order.indexOf(status) + 1) % order.length]!);
  };

  const cycleLatency = () => {
    playSound('tap');
    const order = ['< 50ms', '< 120ms', 'Any'] as const;
    setLatency(order[(order.indexOf(latency) + 1) % order.length]!);
  };

  // Cumulative sample counts for each latency cutoff, scoped to the selected region.
  const counts = region
    ? { Active: [18, 34, 40], Canary: [6, 8, 9], Paused: [2, 3, 4] }
    : { Active: [47, 78, 92], Canary: [14, 20, 23], Paused: [4, 7, 10] };
  const matchCount = counts[status][latency === '< 50ms' ? 0 : latency === '< 120ms' ? 1 : 2]!;
  const toggleRegion = () => {
    playSound(region ? 'tap' : 'pop');
    setRegion(r => r ? null : 'us-east');
  };

  useJuiceAgentNode(id, 'FilterBar', { status, latency, region, matchCount }, {
    cycleStatus, cycleLatency, toggleRegion,
  });

  return (
    <div id={id} className="j-slab j-task-card j-filter-card">
      <div className="j-kit-heading">
        <strong>Filters</strong>
        <span role="status"><RollingNumber value={matchCount} /> matches</span>
      </div>
      <div className="j-filter-tokens">
        {[
          { label: 'Status', value: status, action: cycleStatus },
          { label: 'p99', value: latency, action: cycleLatency },
          { label: 'Region', value: region, action: toggleRegion },
        ].map(({ label, value, action }) => (
          <Button key={label} variant="secondary" className="j-filter-token-val" onClick={action}
            aria-label={value ? `${label}, ${value}. ${label === 'Region' ? 'Remove' : 'Cycle'} filter` : 'Add Region filter'}>
            <span className="j-filter-token-key">{label}</span>
            {value && <strong>{value}</strong>}
            {label !== 'Region' ? <ArrowLeftRight size={14} /> : value ? <X size={15} /> : <Plus size={15} />}
          </Button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 23. DrawerSheet (Vaul-Style Scaled Backdrop Non-Blocking Sheet)
// ---------------------------------------------------------------------------

export function DrawerSheet({
  id = 'drawer-sheet',
  open: controlledOpen,
  defaultOpen = false,
}: {
  id?: string;
  open?: boolean;
  defaultOpen?: boolean;
}) {
  const { playSound } = useJuice();
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
  });

  const [restored, setRestored] = useState(false);
  const changeOpen = (next: boolean) => {
    playSound(next ? 'pop' : 'drop');
    setOpen(next);
  };
  useJuiceAgentNode(id, 'DrawerSheet', { open }, {
    open: () => changeOpen(true), close: () => changeOpen(false), toggle: () => changeOpen(!open),
  });

  return (
    <div id={id} className="j-slab j-task-card j-drawer-card">
      <Sheet.Root side="bottom" open={open} onOpenChange={changeOpen}>
        <div className="j-kit-heading">
          <strong>Production environment</strong><Badge tone="ok">Healthy</Badge>
        </div>
        <div className="j-release-status" role="status">
          <Cloud size={18} /> {restored ? 'Restored v2.3.9' : 'Running v2.4.0'}
        </div>
        <Sheet.Trigger asChild><Button leftIcon={<Undo2 size={16} />}>Open Rollback Sheet</Button></Sheet.Trigger>
        <Sheet.Portal>
          <Sheet.Overlay />
          <Sheet.Content style={{ width: 'min(36rem, 100%)', marginInline: 'auto', boxSizing: 'border-box' }}>
            <Sheet.Handle />
            <Sheet.Header>
              <Sheet.Title>Roll back production</Sheet.Title>
              <Sheet.Description>{restored ? 'Release v2.3.9 is already running.' : 'Replace v2.4.0 with release v2.3.9 in production.'}</Sheet.Description>
            </Sheet.Header>
            <Sheet.Footer>
              <Sheet.Close>Close</Sheet.Close>
              <Button disabled={restored} onClick={() => { playSound('paid'); setRestored(true); setOpen(false); }}>
                Promote v2.3.9
              </Button>
            </Sheet.Footer>
          </Sheet.Content>
        </Sheet.Portal>
      </Sheet.Root>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 24. TabsMorph (Animated Workspace Tabs with Roving Focus)
// ---------------------------------------------------------------------------

export function TabsMorph({ id = 'tabs-morph' }: { id?: string }) {
  const [tab, setTab] = useState('overview');
  useJuiceAgentNode(id, 'TabsMorph', { tab }, {
    setTab(value: string) {
      if (value !== 'overview' && value !== 'bindings' && value !== 'logs') return false;
      setTab(value);
    },
  });

  return (
    <Tabs.Root id={id} className="j-slab j-tabs-card" value={tab} onValueChange={setTab} keepMounted>
      <Tabs.List aria-label="Service details">
        <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
        <Tabs.Trigger value="bindings">Bindings</Tabs.Trigger>
        <Tabs.Trigger value="logs">Logs</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Panel value="overview" className="j-tabs-panel">
        <div className="j-tabs-summary">Requests <Badge tone="ok">99.98% SLA</Badge></div>
        <div className="j-tabs-value"><RollingNumber value={48290} /> <span>req/s</span></div>
      </Tabs.Panel>
      <Tabs.Panel value="bindings" className="j-tabs-panel j-tabs-bindings">
        <div className="j-tabs-summary">D1 · MAIN_DB <Badge tone="ok">Connected</Badge></div>
        <div className="j-tabs-summary">KV · SESSION_STORE <Badge tone="ok">Connected</Badge></div>
      </Tabs.Panel>
      <Tabs.Panel value="logs" className="j-tabs-panel">
        <code>20:18:02 GET /api/bench 200 4ms</code>
        <code>20:18:04 POST /api/act 200 7ms</code>
      </Tabs.Panel>
    </Tabs.Root>
  );
}

// ---------------------------------------------------------------------------
// 25. AudioWaveTrim (Bencho WaveTrim — Static-Safe Waveform & Range Trimmer)
// ---------------------------------------------------------------------------

// A local 20-second loop. The same levels drive the drawing and the notes.
// No media downloads, microphone access or sound until the listener opts in.
const WAVE_AMPLITUDES = [
  28, 42, 65, 50, 82, 95, 74, 60, 88, 70, 52, 90, 98, 76, 62, 84, 68, 45, 72, 86,
  58, 40, 32, 24, 42, 73, 48, 69, 84, 72, 50, 80, 45, 88, 96, 60, 36, 28, 32, 16,
];
const notes = [261.63, 329.63, 392, 493.88, 440, 392, 293.66, 329.63];
const seconds = (percent: number) => (percent / 5).toFixed(1);

function playSlice(from: number, to: number) {
  const audio = new AudioContext();
  const voice = audio.createOscillator();
  const volume = audio.createGain();
  voice.connect(volume).connect(audio.destination);
  const start = audio.currentTime;
  volume.gain.setValueAtTime(0, start);
  for (let i = Math.floor(from * 2); i < to * 2; i++) {
    const time = start + Math.max(0, i / 2 - from);
    const end = start + Math.min(to, (i + 1) / 2) - from;
    voice.frequency.setValueAtTime(notes[i % notes.length]!, time);
    volume.gain.linearRampToValueAtTime(WAVE_AMPLITUDES[i]! * 0.0006, Math.min(time + 0.012, end));
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  voice.start(start);
  voice.stop(start + to - from);
  return () => { void audio.close(); };
}

export function AudioWaveTrim({ id = 'audio-wave-trim' }: { id?: string }) {
  const active = useJuiceMotionEnabled();
  const [[startPct, endPct], setRange] = useState<[number, number]>([16, 78]);
  const [muted, setMuted] = useState(true);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [unavailable, setUnavailable] = useState(false);
  const playhead = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const session = useRef<{ started: number; timer: number; silence?: () => void } | null>(null);
  const playing = phase === 'playing';
  const duration = (endPct - startPct) / 5;

  function stop() {
    if (!session.current) return;
    window.clearInterval(session.current.timer);
    session.current.silence?.();
    session.current = null;
  }
  useEffect(() => stop, []);

  function changeRange(range: [number, number]) {
    stop();
    setPhase('ready');
    setRange(range);
  }

  function toggleSound(nextMuted: boolean) {
    const current = session.current;
    if (current) {
      current.silence?.();
      current.silence = undefined;
      if (!nextMuted) {
        try {
          const elapsed = (performance.now() - current.started) / 1000;
          if (elapsed < duration) current.silence = playSlice(startPct / 5 + elapsed, endPct / 5);
        } catch {
          setUnavailable(true);
          setMuted(true);
          return;
        }
      }
    }
    setMuted(nextMuted);
  }

  function togglePreview() {
    if (session.current) {
      stop();
      setPhase('ready');
      return;
    }
    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.min(duration, (performance.now() - started) / 1000);
      if (clock.current) clock.current.textContent = elapsed.toFixed(1);
      if (playhead.current) playhead.current.style.left = `${startPct + elapsed * 5}%`;
      if (elapsed === duration) {
        stop();
        setPhase('ended');
      }
    }, 100);
    session.current = { started, timer };
    setPhase('playing');
    if (!muted) toggleSound(false);
  }

  const tight = startPct === 28 && endPct === 64;
  const tightenTrim = () => changeRange([28, 64]);
  const resetTrim = () => changeRange([16, 78]);
  useJuiceAgentNode(id, 'AudioWaveTrim', { startPct, endPct, phase, muted }, {
    tightenTrim, resetTrim, togglePreview,
  });

  return (
    <div id={id} className="j-slab j-task-card j-trim-card" data-animate={active ? undefined : 'off'}>
      <div className="j-kit-heading">
        <strong>Sample loop</strong>
        <span className="j-trim-range" dir="ltr">{seconds(startPct)}s – {seconds(endPct)}s</span>
      </div>
      <div className="j-trim-track" dir="ltr">
        <div className="j-trim-bars" aria-hidden="true">
          {WAVE_AMPLITUDES.map((amp, i) => {
            const pct = (i + 0.5) * 100 / WAVE_AMPLITUDES.length;
            return <i key={i} data-inside={pct >= startPct && pct <= endPct} style={{ height: amp + '%' }} />;
          })}
          {playing && active && <span ref={playhead} className="j-trim-head" style={{ left: startPct + '%' }} />}
        </div>
        <DualRangeSlider
          value={[startPct, endPct]}
          onValueChange={changeRange}
          thumbLabels={['Trim start', 'Trim end']}
          formatValue={(value) => seconds(value) + ' seconds'}
          minStepsBetweenThumbs={5}
        />
      </div>
      <div className="j-trim-actions">
        <Button size="sm" variant="primary" onClick={togglePreview} leftIcon={playing ? <Square size={11} fill="currentColor" /> : <Play size={13} />}>
          {playing ? 'Stop' : phase === 'ended' ? 'Replay' : 'Play'}
        </Button>
        <IconButton size="sm" variant="ghost" label={muted ? 'Unmute preview' : 'Mute preview'}
          disabled={unavailable} onClick={() => toggleSound(!muted)}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </IconButton>
        <span className="j-trim-clock" role="timer" aria-label="Playback time">
          <span key={phase} ref={clock}>{phase === 'ended' ? duration.toFixed(1) : '0.0'}</span> / {duration.toFixed(1)}s
        </span>
        <Button size="sm" variant="ghost" onClick={tight ? resetTrim : tightenTrim}>{tight ? 'Reset' : 'Tighten'}</Button>
      </div>
      <span role="status" className={unavailable ? 'j-field-hint' : 'j-sr-only'}>
        {unavailable ? 'Audio unavailable. Previewing silently.' : playing ? 'Playing selection' : phase === 'ended' ? 'Preview finished' : 'Ready to preview'}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 26. CodeDiffReveal (AI Code Patch Morph: Diff -> Clean Applied State)
// ---------------------------------------------------------------------------

export function CodeDiffReveal({
  id = 'code-diff-reveal',
  applied: controlledApplied,
  defaultApplied = false,
}: {
  id?: string;
  applied?: boolean;
  defaultApplied?: boolean;
}) {
  const { playSound } = useJuice();
  const [applied, setApplied] = useControllableState({
    value: controlledApplied,
    defaultValue: defaultApplied,
  });

  const toggle = () => {
    const next = !applied;
    playSound(next ? 'paid' : 'tap');
    setApplied(next);
  };

  useJuiceAgentNode(id, 'CodeDiffReveal', { applied }, { apply: () => setApplied(true), revert: () => setApplied(false), toggle });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-diff-card">
      <div className="j-kit-heading">
        <strong><FileCode2 size={17} /> tokens.css <small>#19</small></strong>
        <span role="status"><Badge tone={applied ? 'ok' : 'neutral'}>{applied ? 'Applied' : '+2 -1 lines'}</Badge></span>
      </div>

      <div className="j-diff-code">
        <div className="j-diff-line">.j-slab {'{'}</div>
        <div className="j-reveal" data-open={!applied} aria-hidden={applied}>
          <div><div className="j-diff-line" data-kind="del">
            - border: 1px solid #d0d5dd;
          </div></div>
        </div>
        <div className="j-diff-line" data-kind={applied ? undefined : 'add'}>
          {applied ? '  ' : '+ '}border-radius: 20px;
        </div>
        <div className="j-diff-line" data-kind={applied ? undefined : 'add'}>
          {applied ? '  ' : '+ '}background: var(--fill-slab);
        </div>
        <div className="j-diff-line">{'}'}</div>
      </div>

      <Button variant={applied ? 'secondary' : 'primary'} onClick={toggle}
        leftIcon={applied ? <Undo2 size={16} /> : <Check size={16} />}>
        {applied ? 'Undo Patch' : 'Apply AI Patch'}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 27. SkeletonMorph (Async Lifecycle: Shimmer Skeleton -> Live Card)
// ---------------------------------------------------------------------------

export function SkeletonMorph({
  id = 'skeleton-morph',
  loading: controlledLoading,
  defaultLoading = false,
}: {
  id?: string;
  loading?: boolean;
  defaultLoading?: boolean;
}) {
  const { playSound } = useJuice();
  const [loading, setLoading] = useControllableState({
    value: controlledLoading,
    defaultValue: defaultLoading,
  });

  const toggle = () => {
    const next = !loading;
    playSound(next ? 'tap' : 'pop');
    setLoading(next);
  };

  useJuiceAgentNode(id, 'SkeletonMorph', { loading }, { setLoading: (v: boolean) => setLoading(Boolean(v)), toggle });

  return (
    <div id={id} className="j-slab j-task-card j-skel-card">
      <div className="j-kit-heading">
        <strong>Deployment</strong>
        <Button size="sm" variant="secondary" onClick={toggle} leftIcon={<RefreshCw size={14} />}>
          {loading ? 'Resolve Data' : 'Simulate Load'}
        </Button>
      </div>
      <span className="j-sr-only" role="status">{loading ? 'Loading deployment' : 'Deployment verified'}</span>
      <div className="j-skel-content" aria-busy={loading} aria-hidden={loading}>
        <div className="j-skel-cluster">
          <div><Cloud size={21} /></div>
          <div><strong>Workers Production Cluster</strong><span>310 edge locations · 0 cold starts</span></div>
        </div>
        <div className="j-skel-deploy">
          <span>Last deploy</span><strong>14s ago</strong><Badge tone="ok">Verified</Badge>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 28. TransferList (UI SDK Transfer — Dual-Column Integration Connector)
// ---------------------------------------------------------------------------

export function TransferList({ id = 'transfer-list' }: { id?: string }) {
  const { playSound } = useJuice();
  const animate = useJuiceMotionEnabled();
  const [connected, setConnected] = useState<string[]>(['GitHub', 'Cloudflare']);
  const allSources = ['GitHub', 'Cloudflare', 'Postgres', 'Linear'];
  const available = allSources.filter((s) => !connected.includes(s));
  const columns = useRef<HTMLDivElement>(null);
  const layout = useRef(new Map<string, { x: number; y: number; height: number }>());
  const focused = useRef<string | undefined>(undefined);

  function measure(root: HTMLElement) {
    const origin = root.getBoundingClientRect();
    return Array.from(root.querySelectorAll<HTMLElement>('[data-transfer]'), node => {
      const box = node.getBoundingClientRect();
      return { node, key: node.dataset.transfer!, x: box.x - origin.x, y: box.y - origin.y, height: box.height };
    });
  }

  // A transfer remounts the item under its new parent. Capture its visible
  // position (including any interrupted move) and focus before that happens.
  function update(next: Parameters<typeof setConnected>[0]) {
    const root = columns.current;
    if (root) {
      focused.current = root.querySelector<HTMLElement>(':focus')?.dataset.transfer;
      if (animate && !root.closest('[data-animate="off"], [data-animate="false"]')) {
        for (const { key, x, y, height } of measure(root)) layout.current.set(key, { x, y, height });
      }
    }
    setConnected(next);
  }

  useIsomorphicLayoutEffect(() => {
    const root = columns.current;
    if (!root || (!layout.current.size && !focused.current)) return;
    const animations: Animation[] = [];
    for (const { key, node, x, y, height } of measure(root)) {
      if (focused.current === key) node.focus({ preventScroll: true });
      const before = layout.current.get(key);
      if (!animate || !before || !node.animate) continue;
      if (node.matches('button')) {
        const dx = before.x - x, dy = before.y - y;
        if (dx || dy) animations.push(node.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], juiceTiming.shift));
      } else if (before.height !== height) {
        animations.push(node.animate([{ height: before.height + 'px' }, { height: height + 'px' }], juiceTiming.shift));
      }
    }
    layout.current.clear();
    focused.current = undefined;
    return () => animations.forEach(animation => animation.cancel());
  }, [connected, animate]);

  const move = (item: string) => {
    if (!allSources.includes(item)) return false;
    const isConn = connected.includes(item);
    playSound(isConn ? 'tap' : 'pop');
    update(prev => prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]);
  };

  useJuiceAgentNode(
    id,
    'TransferList',
    { connected, available },
    {
      toggleSource: (s: string) => move(String(s)),
      connectAll: () => {
        playSound('paid');
        update(allSources);
      },
    },
  );

  return (
    <div id={id} className="j-slab j-task-card j-transfer-card">
      <div className="j-kit-heading">
        <strong>MCP sources</strong>
        <span role="status"><RollingNumber value={connected.length} /> of {allSources.length} connected</span>
      </div>
      <div ref={columns} className="j-transfer-cols" {...pressEvents}>
        {[available, connected].map((items, index) => {
          const active = index === 1;
          const label = active ? 'Active' : 'Available';
          return (
            <div key={label} className="j-transfer-col" data-transfer={active ? 'active' : 'available'}
              role="group" aria-label={label}>
              <div>{label} ({items.length})</div>
              {items.map(item => (
                <button key={item} type="button" className="j-transfer-item" data-transfer={item}
                  aria-pressed={active} title={active ? `Disconnect ${item}` : `Connect ${item}`} onClick={() => move(item)}>
                  <span>{item}</span>
                  {active ? <Check size={15} /> : <Plus size={15} />}
                </button>
              ))}
              {!items.length && <span className="j-transfer-empty">{active ? 'None connected' : 'All connected'}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
