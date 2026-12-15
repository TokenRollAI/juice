"use client";
import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Calendar,
  Check,
  ChevronRight,
  Code,
  Database,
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
  useJuiceMotion,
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
import { OtpInput, Sheet, Tabs } from './components-composable.tsx';
import { Badge, Checkbox, Kbd, RollingNumber } from './components.tsx';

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
    <div id={id} className="j-slab j-otp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ font: 'var(--juice-type-item)', letterSpacing: '-0.016em' }}>2FA Security Code</div>
          <div style={{ font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' }}>Enter all six digits to verify.</div>
        </div>
        <Badge tone={isComplete ? 'ok' : 'neutral'}>{isComplete ? 'Verified' : `${code.length}/6`}</Badge>
      </div>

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

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className="j-chip" onClick={() => fillDemoCode('428910')}>
          Paste 428-910
        </button>
        <button
          type="button"
          className="j-chip"
          onClick={() => {
            playSound('tap');
            setCode('');
            group.current?.querySelector('input')?.focus({ preventScroll: true });
          }}
        >
          Clear
        </button>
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
    <div id={id} className="j-slab j-pass-card">
      <div className="j-pass-heading">
        <label htmlFor={`${id}-input`}>Signing key password</label>
        <span role="status" dir="ltr">
          <Badge tone={tone}>{score}/{rules.length} rules</Badge>
        </span>
      </div>
      <div className="j-pass-input-wrap">
        <input
          id={`${id}-input`}
          className="j-pass-input"
          type={revealed ? 'text' : 'password'}
          autoComplete="new-password"
          autoCapitalize="off"
          spellCheck={false}
          aria-describedby={`${id}-rules`}
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
        <Button
          variant="ghost"
          className="j-pass-toggle"
          aria-controls={`${id}-input`}
          aria-label={revealed ? 'Hide password' : 'Show password'}
          onClick={toggleReveal}
        >
          {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          {revealed ? 'Hide' : 'Show'}
        </Button>
      </div>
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
    <div id={id} {...pressEvents} className="j-slab j-slot-card" data-animate={animate ? undefined : 'off'}>
      <div className="j-slab-heading">
        <span><Calendar size={14} aria-hidden="true" />Review</span>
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
            <span>PST</span>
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
    <div id={id} className="j-slab j-dial-card" data-tone={tone}>
      <div className="j-dial-heading">
        <span>Context window</span>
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
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d="M105 56h3" stroke="var(--juice-mute)" transform={`rotate(${135 + i * 27} 56 56)`} />
            ))}
            <g className="j-dial-thumb">
              <circle cx="98" cy="56" r="6" fill="var(--fill-slab)" stroke="var(--fill-on)" strokeWidth="2.5" />
            </g>
          </svg>
          <span aria-hidden="true">{val}%</span>
        </div>
        <div className="j-dial-readout">
          <strong dir="ltr"><RollingNumber value={tokens} suffix="k" /></strong>
          <span dir="ltr">of 128k tokens</span>
          <span id={`${id}-hint`}>
            Drag the dial<span className="j-sr-only"> or use the arrow keys. Hold Shift for steps of 1%.</span>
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
    <div id={id} className="j-slab j-sel-card">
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
        <div ref={sample} className="j-sel-preview" dir="auto">{content}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 19. DataGrid (Coss UI + UI SDK InlineEdit — High-Density Operator Table)
// ---------------------------------------------------------------------------

type WorkerRow = { id: string; service: string; region: string; quota: number; selected: boolean };

export function DataGrid({ id = 'data-grid' }: { id?: string }) {
  const { playSound } = useJuice();
  const [rows, setRows] = useState<WorkerRow[]>([
    { id: 'r1', service: 'auth-edge', region: 'sjc', quota: 250, selected: false },
    { id: 'r2', service: 'juice-sync', region: 'fra', quota: 640, selected: true },
    { id: 'r3', service: 'render-worker', region: 'iad', quota: 1200, selected: false },
  ]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftQuota, setDraftQuota] = useState<string>('640');

  const selectedCount = rows.filter((r) => r.selected).length;

  const commitEdit = (rowId: string, val: number) => {
    playSound('latch');
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, quota: Math.max(10, val) } : r)));
    setEditingId(null);
  };

  useJuiceAgentNode(
    id,
    'DataGrid',
    { selectedCount, editingId, quotas: rows.map((r) => ({ id: r.id, quota: r.quota })) },
    {
      editSecondRow: () => {
        playSound('tap');
        setEditingId('r2');
        setDraftQuota('980');
      },
      commitSecondRow: () => commitEdit('r2', 980),
      boostSelected: () => {
        playSound('paid');
        setRows((prev) => prev.map((r) => (r.selected ? { ...r, quota: r.quota + 200 } : r)));
      },
    },
  );

  return (
    <div id={id} className="j-slab j-grid-card">
      <div className="j-slab-heading">
        <span>Worker quotas</span>
        {selectedCount > 0 ? (
          <button
            type="button"
            className="j-chip"
            onClick={() => {
              playSound('paid');
              setRows((prev) => prev.map((r) => (r.selected ? { ...r, quota: r.quota + 200 } : r)));
            }}
          >
            +200 RPS ({selectedCount})
          </button>
        ) : (
          <Badge tone="neutral">3 services</Badge>
        )}
      </div>

      <table className="j-grid-table">
        <thead>
          <tr>
            <th style={{ width: 24 }} />
            <th>Service</th>
            <th>Region</th>
            <th style={{ textAlign: 'right' }}>RPS Cap</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="j-grid-row" data-selected={row.selected ? 'true' : undefined}>
              <td style={{ verticalAlign: 'middle' }}>
                <Checkbox
                  aria-label={`Select ${row.service}`}
                  checked={row.selected}
                  onChange={(next) => {
                    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, selected: next } : r)));
                  }}
                />
              </td>
              <td>{row.service}</td>
              <td>
                <Kbd>{row.region}</Kbd>
              </td>
              <td style={{ textAlign: 'right' }}>
                {editingId === row.id ? (
                  <input
                    type="number"
                    aria-label="Edit RPS Cap"
                    className="j-inline-input"
                    autoFocus
                    value={draftQuota}
                    onChange={(e) => setDraftQuota(e.target.value)}
                    onBlur={() => commitEdit(row.id, Number(draftQuota) || row.quota)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit(row.id, Number(draftQuota) || row.quota);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="j-chip"
                    style={{
                      padding: '0 7px',
                      marginLeft: 'auto',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                    onClick={() => {
                      playSound('tap');
                      setEditingId(row.id);
                      setDraftQuota(String(row.quota));
                    }}
                  >
                    <RollingNumber value={row.quota} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
    <div id={id} className="j-slab j-tree-card">
      <div className="j-tree-heading">
        <span role="status" dir="ltr"><span>packages/juice/</span>src/{activeFile}</span>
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
      reset50: () => {
        playSound('pop');
        setRatio(50);
      },
    },
  );

  return (
    <div id={id} className="j-slab j-resize-card">
      <div
        className="j-resize-box"
        aria-label="Resizable workspace panels"
        aria-valuetext={`Navigation ${left}%, main ${100 - left}%`}
        aria-description="Drag the divider or use the arrow keys. Double-click to split evenly."
        {...scrub.scrubProps}
        onDoubleClick={() => {
          playSound('pop');
          setRatio(50);
        }}
      >
        {/* Map the physical pointer to the same interval as the visible split.
            The divider spans only the available 24–76% of the two panes. */}
        <span
          aria-hidden="true"
          className="j-resize-range"
          ref={(node) => { scrub.trackRef.current = node; }}
          style={{ width: `calc((100% - var(--j-divider)) * ${(max - min) / 100})` }}
        />
        <div className="j-resize-pane" style={{ width: `calc((100% - var(--j-divider)) * ${ratio / 100})` }}>
          <span>Nav</span>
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

  const matchCount = status === 'Active' ? (latency === '< 50ms' ? 18 : 34) : status === 'Canary' ? 6 : 2;

  useJuiceAgentNode(
    id,
    'FilterBar',
    { status, latency, region, matchCount },
    {
      cycleStatus,
      cycleLatency,
      toggleRegion: () => {
        playSound('pop');
        setRegion((r) => (r ? null : 'us-east'));
      },
    },
  );

  return (
    <div id={id} className="j-slab j-filter-card">
      <div className="j-slab-heading">
        <span>Filters</span>
        <Badge tone="signal">
          <RollingNumber value={matchCount} suffix=" matches" />
        </Badge>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        <div className="j-filter-token">
          <span className="j-filter-token-key">Status</span>
          <button type="button" className="j-filter-token-val" onClick={cycleStatus}>
            {status}
          </button>
        </div>

        <div className="j-filter-token">
          <span className="j-filter-token-key">p99</span>
          <button type="button" className="j-filter-token-val" onClick={cycleLatency}>
            {latency}
          </button>
        </div>

        {region ? (
          <div className="j-filter-token">
            <span className="j-filter-token-key">Region</span>
            <button
              type="button"
              className="j-filter-token-val"
              onClick={() => {
                playSound('tap');
                setRegion(null);
              }}
            >
              {region} ×
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="j-chip"
            onClick={() => {
              playSound('pop');
              setRegion('us-east');
            }}
          >
            <Plus size={12} />
            <span>Region</span>
          </button>
        )}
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

  const changeOpen = (next: boolean) => {
    playSound(next ? 'pop' : 'drop');
    setOpen(next);
  };
  useJuiceAgentNode(id, 'DrawerSheet', { open }, {
    open: () => changeOpen(true), close: () => changeOpen(false), toggle: () => changeOpen(!open),
  });

  return (
    <div id={id} className="j-slab j-drawer-card">
      <Sheet.Root side="bottom" open={open} onOpenChange={changeOpen}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <strong>Production environment</strong><Badge tone="ok">Healthy</Badge>
        </div>
        <Sheet.Trigger className="j-state-btn" style={{ marginTop: 12 }}><span>Open Rollback Sheet</span></Sheet.Trigger>
        <Sheet.Portal>
          <Sheet.Overlay />
          <Sheet.Content style={{ width: 'min(36rem, 100%)', marginInline: 'auto', boxSizing: 'border-box' }}>
            <Sheet.Handle />
            <Sheet.Header>
              <Sheet.Title>Roll back production</Sheet.Title>
              <Sheet.Description>Restore production to release v2.3.9.</Sheet.Description>
            </Sheet.Header>
            <Sheet.Footer>
              <Sheet.Close>Close</Sheet.Close>
              <button type="button" className="j-btn" data-variant="primary"
                onClick={() => { playSound('paid'); setOpen(false); }}>
                Promote v2.3.9
              </button>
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
    <div id={id} className="j-slab j-trim-card" data-animate={active ? undefined : 'off'}>
      <div className="j-ai-header">
        <span className="j-ai-title"><Scissors size={14} aria-hidden="true" /> Sample loop</span>
        <span className="j-ai-sub">{seconds(startPct)}s – {seconds(endPct)}s</span>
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
    <div id={id} {...pressEvents} className="j-slab j-diff-card">
      <div className="j-slab-heading">
        <span>tokens.css · #19</span>
        <Badge tone={applied ? 'ok' : 'warn'}>{applied ? 'Applied' : '+2 -1 lines'}</Badge>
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

      <button
        type="button"
        className="j-chip"
        style={{
          justifyContent: 'center',
          background: 'var(--fill-on)',
          color: 'var(--fill-slab)',
        }}
        onClick={toggle}
      >
        {applied ? (
          <>
            <Undo2 size={12} />
            <span>Undo Patch</span>
          </>
        ) : (
          <>
            <Check size={12} />
            <span>Apply AI Patch</span>
          </>
        )}
      </button>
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
    <div id={id} className="j-slab j-skel-card">
      <div className="j-slab-heading">
        <span>Deployment</span>
        <button type="button" className="j-chip" style={{ height: 23 }} onClick={toggle}>
          <RefreshCw size={11} />
          <span>{loading ? 'Resolve Data' : 'Simulate Load'}</span>
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '6px 0' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="j-skel-bar" style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="j-skel-bar" style={{ width: '68%', height: 12 }} />
              <div className="j-skel-bar" style={{ width: '44%', height: 10 }} />
            </div>
          </div>
          <div className="j-skel-bar" style={{ width: '100%', height: 32, borderRadius: 10 }} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 0' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--juice-w12)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
              }}
            >
              CF
            </div>
            <div>
              <div style={{ font: 'var(--juice-type-item)', letterSpacing: '-0.016em' }}>Workers Production Cluster</div>
              <div style={{ font: 'var(--juice-type-caption)', color: 'var(--juice-mute)' }}>310 edge locations · 0 cold starts</div>
            </div>
          </div>
          <div
            style={{
              height: 32,
              borderRadius: 'var(--juice-r-control)',
              background: 'var(--juice-w6)',
              padding: '0 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              font: 'var(--juice-type-caption)',
            }}
          >
            <span style={{ color: 'var(--juice-mute)' }}>Last deploy</span>
            <span style={{ fontWeight: 600 }}>14s ago · Verified</span>
          </div>
        </div>
      )}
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
    <div id={id} className="j-slab j-transfer-card">
      <div className="j-slab-heading">
        <span>MCP sources</span>
        <Badge tone="ok">{connected.length} Connected</Badge>
      </div>

      <div ref={columns} className="j-transfer-cols">
        <div className="j-transfer-col" data-transfer="available">
          <div>Available ({available.length})</div>
          {available.map((item) => (
            <button key={item} type="button" className="j-transfer-item" data-transfer={item} aria-pressed={false} onClick={() => move(item)}>
              <span>{item}</span>
              <Plus size={12} />
            </button>
          ))}
        </div>

        <div className="j-transfer-col" data-transfer="active">
          <div>Active ({connected.length})</div>
          {connected.map((item) => (
            <button key={item} type="button" className="j-transfer-item" data-transfer={item} aria-pressed={true} onClick={() => move(item)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Database size={11} />
                <span>{item}</span>
              </span>
              <Check size={12} style={{ color: 'var(--juice-ok)' }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
