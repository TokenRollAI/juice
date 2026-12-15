import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Pause, Play } from 'lucide-react';
import { useJuiceAgentNode } from '@tokenroll/juice';
import { JuiceMark } from '../brand-mark.tsx';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { presets, type Tuning } from './recipes.ts';
import './instrument.css';

const frequency = [17, 9, 14] as const;
const envelope = Array.from({ length: 103 }, (_, i) => Math.sin((Math.PI * i) / 102) ** 0.68);

// Keep the phase and the animation clock alive across tuning changes. Only
// render visible frames, and never advance by an entire backgrounded tab.
function Scope({ mode, speed, run, pulse }: Tuning & { run: boolean; pulse: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ mode, speed, pulse });
  const staticMode = run ? undefined : mode;
  const wave = useRef({ time: 0, frequency: frequency[mode] as number, speed });
  useLayoutEffect(() => {
    settings.current = { mode, speed, pulse };
  }, [mode, speed, pulse]);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const current = wave.current;
    let frame = 0,
      last = 0,
      visible = true;
    function draw(now: number) {
      if (!ctx) return;
      const dt = last ? Math.min(50, now - last) : 0;
      last = now;
      const target = settings.current;
      const blend = run ? 1 - Math.exp(-dt / 90) : 1;
      current.speed += (target.speed - current.speed) * blend;
      current.frequency += (frequency[target.mode]! - current.frequency) * blend;
      current.time += dt * 0.0016 * current.speed;
      const time = current.time;
      const pop = run && target.pulse ? Math.exp(-Math.max(0, now - target.pulse) / 390) : 0;
      const size = 53 + 12 * Math.cos(time * 1.3) + pop * 18;
      ctx.clearRect(0, 0, 840, 226);
      for (let row = 0; row < 19; row++) {
        const z = row / 18;
        ctx.fillStyle = row > 13 ? '#ff9136' : '#ff6218';
        ctx.globalAlpha = 0.24 + 0.75 * Math.sin((z * 0.82 + 0.04) * Math.PI);
        ctx.beginPath();
        for (let i = 0; i < 103; i++) {
          const u = i / 102,
            x = (i + 1.5) * 8;

          const a = u * current.frequency - time + z * 2.75;
          const wave = Math.sin(a + 0.6 * Math.sin(time * 0.8 + u * 6)) * 0.78 + 0.26 * Math.cos(2 * a + z * 2.4);
          const y = 82 + 54 * z + size * envelope[i]! * wave;
          const r = 1.49 + 0.85 * z;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      if (visible && run) frame = requestAnimationFrame(draw);
    }
    if (!run) {
      draw(performance.now());
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry || visible === entry.isIntersecting) return;
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      last = 0;
      if (visible) frame = requestAnimationFrame(draw);
    });
    observer.observe(canvas);
    draw(performance.now());
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [run, staticMode]);
  return <canvas ref={ref} width={840} height={226} aria-hidden="true" />;
}

export function Instrument({
  tuning,
  setTuning,
  reduced,
}: {
  tuning: Tuning;
  setTuning: Dispatch<SetStateAction<Tuning>>;
  reduced: boolean;
}) {
  const [paused, pause] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [pulse, setPulse] = useState(0);
  const { mode, speed } = tuning;
  const run = !paused && !reduced;
  const drag = useRef<{ pointer: number; x: number; y: number; speed: number } | null>(null);
  const setSpeed = (value: number) =>
    setTuning((current) => ({ ...current, speed: Math.max(0.5, Math.min(2, Math.round(value * 20) / 20)) }));
  function finishDrag(input: HTMLInputElement, cancel: boolean) {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    if (cancel) setSpeed(start.speed);
    setAdjusting(false);
    if (input.hasPointerCapture(start.pointer)) input.releasePointerCapture(start.pointer);
  }
  const select = (index: number) => {
    setTuning((current) => ({ ...current, mode: index }));
    setPulse(performance.now());
  };
  useJuiceAgentNode(
    'motion-sampler',
    'MotionSampler',
    { preset: presets[mode]!.name, speed, paused: !run },
    {
      setSpeed(value) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0.5 || value > 2) return false;
        setSpeed(value);
      },
      selectPreset(name) {
        const index = presets.findIndex((p) => p.name === name);
        if (index < 0) return false;
        select(index);
      },
      togglePlayback() {
        if (reduced) return false;
        pause((value) => !value);
      },
    },
  );
  return (
    <section className="rig" aria-label="Motion sampler">
      <div className="sampler">
        <div className="deck">
          <div className="maker">
            <JuiceMark size={18} />
            Juice
          </div>
          <div className="grille" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        </div>
        <div className="scope">
          <div className="readout">
            <span>
              <i data-run={run} />
              <JuiceSwap state={String(mode)}>{presets[mode]!.name}</JuiceSwap>
            </span>
            <span>
              <span className="speed-label" data-visible={adjusting}>
                Speed
              </span>
              {speed.toFixed(2)}×
            </span>
          </div>
          <Scope {...tuning} run={run} pulse={pulse} />
        </div>
        <div className="keys">
          <div className="dial">
            {Array.from({ length: 29 }, (_, i) => (
              <i key={i} style={{ transform: 'rotate(' + (-140 + i * 10) + 'deg)' }} />
            ))}
            <div
              className="knob"
              data-dragging={adjusting}
              style={{ transform: 'rotate(' + (-140 + ((speed - 0.5) * 280) / 1.5) + 'deg)' }}
            />
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={speed}
              aria-label="Spring speed"
              aria-valuetext={speed.toFixed(2) + ' times'}
              title="Drag up or right to increase speed. Escape cancels. Double-click or press 0 to reset."
              aria-keyshortcuts="0"
              onChange={(e) => {
                // A native range can jump to the absolute touch point before
                // the first move. The dial uses relative motion for pointers.
                if (!drag.current) setSpeed(+e.target.value);
              }}
              onDoubleClick={() => setSpeed(1)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
                if (e.key === 'Escape' && drag.current) {
                  e.preventDefault();
                  finishDrag(e.currentTarget, true);
                } else if (e.key === '0' && !drag.current) {
                  e.preventDefault();
                  setSpeed(1);
                }
              }}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0 || drag.current) return;
                e.preventDefault();
                setAdjusting(true);
                e.currentTarget.focus({ preventScroll: true });
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, speed };
              }}
              onPointerMove={(e) => {
                const start = drag.current;
                if (start?.pointer === e.pointerId && e.currentTarget.hasPointerCapture(e.pointerId))
                  setSpeed(start.speed + (e.clientX - start.x + start.y - e.clientY) / 140);
              }}
              onPointerUp={(e) => {
                if (drag.current?.pointer === e.pointerId) finishDrag(e.currentTarget, false);
              }}
              onLostPointerCapture={(e) => {
                if (drag.current?.pointer === e.pointerId) finishDrag(e.currentTarget, true);
              }}
              onBlur={(e) => finishDrag(e.currentTarget, true)}
            />
          </div>
          <div className="pads">
            {presets.map(({ name, path }, i) => (
              <button className="key" key={name} type="button" aria-pressed={i === mode} onClick={() => select(i)}>
                <span className="key-cap">
                  <span className="lamp" />
                  <svg
                    viewBox="0 0 26 19"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={path} />
                  </svg>
                  {name}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="key transport"
            aria-label={reduced ? 'Reduced motion enabled' : run ? 'Pause waveform' : 'Play waveform'}
            disabled={reduced}
            onClick={() => pause(!paused)}
          >
            <span className="key-cap">
              <JuiceSwap state={String(run)}>
                {run ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </JuiceSwap>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
