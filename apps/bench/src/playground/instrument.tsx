import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { SegmentedControl, useJuiceAgentNode } from '@tokenroll/juice';
import { presets, springFor, type Tuning } from './recipes.ts';
import type { Accent } from '../palette.ts';
import { createWave } from './wave.ts';
import './instrument.css';

const options = presets.map(({ name, path }) => ({
  value: name,
  label: name,
  icon: (
    <svg
      viewBox="0 0 26 19"
      width="18"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  ),
}));

export function Instrument({
  tuning,
  accent,
  setTuning,
  reduced,
}: {
  tuning: Tuning;
  accent: Accent;
  setTuning: Dispatch<SetStateAction<Tuning>>;
  reduced: boolean;
}) {
  const [paused, pause] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const wave = useRef<ReturnType<typeof createWave>>(null);
  const { mode, speed } = tuning;
  const run = !paused && !reduced;
  useLayoutEffect(() => {
    wave.current = createWave(canvas.current!, track.current!);
    return () => wave.current?.dispose();
  }, []);
  useLayoutEffect(() => {
    wave.current?.update({ mode, speed }, accent, run, reduced);
  }, [mode, speed, accent, run, reduced]);
  const setSpeed = (value: number) =>
    setTuning((current) => ({ ...current, speed: Math.max(0.5, Math.min(2, Math.round(value * 20) / 20)) }));
  const select = (index: number) => {
    setTuning((current) => ({ ...current, mode: index }));
    if (index === mode) wave.current?.replay();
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
      <canvas className="motion-field" aria-hidden="true" ref={canvas} />
      <div
        className="sampler"
        ref={track}
        onClickCapture={(event) => {
          // The active option is also a replay target. Juice skips
          // onChange for a second press on the same value.
          if (event.target instanceof Element && event.target.closest('button[aria-pressed=true]'))
            wave.current?.replay();
        }}
      >
        <SegmentedControl
          options={options}
          role="group"
          aria-label="Motion preset"
          value={presets[mode]!.name}
          onChange={(name) => select(presets.findIndex((option) => option.name === name))}
          spring={springFor(tuning)}
        />
      </div>
    </section>
  );
}
