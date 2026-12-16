import { useLayoutEffect, useRef, useState, type Dispatch, type Ref, type SetStateAction } from 'react';
import { SegmentedControl, useJuice, useJuiceAgentNode, useJuiceMotion } from '@tokenroll/juice';
import { presets, springFor, type Tuning } from './recipes.ts';
import type { Accent } from '../palette.ts';
import { animate, m, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { JuiceSpringButton } from '@tokenroll/juice/motion';
import { printCitrus } from './citrus-print.ts';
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

export type SamplerProps = {
  tuning: Tuning;
  setTuning: Dispatch<SetStateAction<Tuning>>;
  accent: Accent;
};

export function useSampler({ tuning, setTuning }: SamplerProps, replay: () => void) {
  const reduced = !useJuiceMotion().active;
  const [paused, pause] = useState(false);
  const { mode, speed } = tuning;
  const run = !paused && !reduced;
  const setSpeed = (value: number) =>
    setTuning((current) => ({ ...current, speed: Math.max(0.5, Math.min(2, Math.round(value * 20) / 20)) }));
  const select = (index: number) => {
    if (index === mode) {
      if (run) replay();
      return;
    }
    setTuning(current => ({ ...current, mode: index }));
  };
  const toggle = () => {
    if (reduced) return false;
    pause(value => !value);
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
      togglePlayback: toggle,
    },
  );
  return { run, reduced, select, toggle, setSpeed };
}

export function Instrument(props: SamplerProps) {
  const { tuning, accent } = props;
  const [take, replay] = useState(0);
  const { run, select, reduced } = useSampler(props, () => replay(n => n + 1));
  return (
    <section className="rig" aria-label="Motion sampler">
      <Orange tuning={tuning} accent={accent} take={take} run={run} reduced={reduced} onReplay={() => select(tuning.mode)} />
      <PresetControl tuning={tuning} select={select} />
    </section>
  );
}

export function PresetControl({ tuning, select, track }: {
  tuning: Tuning;
  select: (index: number) => void;
  track?: Ref<HTMLDivElement>;
}) {
  const { mode } = tuning;
  return (
    <div
      className="sampler"
      ref={track}
      onClickCapture={(event) => {
        // Juice keeps selection stable on a second press. The print can still replay.
        if (event.target instanceof Element && event.target.closest('button[aria-pressed=true]')) select(mode);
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
  );
}

function Orange({ tuning, take, accent, run, reduced, onReplay }: {
  tuning: Tuning;
  take: number;
  accent: Accent;
  run: boolean;
  reduced: boolean;
  onReplay: () => void;
}) {
  const { theme } = useJuice();
  const { mode, speed } = tuning;
  const last = useRef({ mode, take, speed });
  const shadow = useRef<HTMLCanvasElement>(null);
  const splash = useRef<HTMLCanvasElement>(null);
  const slice = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const dark = theme === 'dark';
    const draw = () => {
      printCitrus(shadow.current!, 'shadow', dark, accent);
      printCitrus(splash.current!, 'splash', dark, accent);
      printCitrus(slice.current!, 'slice', dark, accent);
    };
    draw();
    const layers = [shadow.current!, splash.current!, slice.current!];
    layers.forEach(layer => layer.addEventListener('contextrestored', draw));
    return () => layers.forEach(layer => layer.removeEventListener('contextrestored', draw));
  }, [theme, accent]);

  // A short lift gives the selected spring room to return. Repeated presses
  // retarget the same position, including halfway through the rebound.
  const lift = useMotionValue(0);
  const drift = useMotionValue(0);
  useLayoutEffect(() => {
    const prior = last.current;
    last.current = { mode, take, speed };
    if (reduced) {
      lift.jump(0);
      drift.jump(0);
      return;
    }
    if (!run) return;
    const spring = springFor({ mode, speed });
    const impulse = presets[mode]!.impulse;
    const moved = prior.mode !== mode || prior.take !== take || prior.speed !== speed;
    function move(axis: MotionValue<number>, peak: number) {
      const settle = () => {
        // A missed frame on a busy device must not add velocity at the apex.
        animate(axis, 0, { ...spring, velocity: 0 });
      };
      if (moved && peak) {
        animate(axis, peak, { duration: impulse.duration / speed, ease: [.22, .7, .32, 1], onComplete: settle });
      } else if (axis.get()) settle();
    }
    move(lift, impulse.rise);
    move(drift, impulse.drift);
    return () => {
      lift.stop();
      drift.stop();
    };
  }, [mode, speed, take, run, reduced, lift, drift]);
  const rotation = useTransform(() => lift.get() * 13 + drift.get() * 11);
  const y = useTransform(lift, value => (value * -11) + '%');
  const x = useTransform(drift, value => (value * 6) + '%');
  const radius = useTransform(lift, value => 1 - .38 * value);
  const burst = useTransform(() => 1 + .09 * lift.get() - .07 * drift.get());
  return (
    <JuiceSpringButton
      unstyled
      className="fruit"
      aria-label={'Replay ' + presets[mode]!.name}
      disabled={!run}
      aria-hidden={!run}
      onClick={onReplay}
      pressScale={.982}
      spring={springFor(tuning)}
    >
      <m.canvas aria-hidden="true" ref={shadow} style={{ x, scaleX: radius }} />
      <m.canvas aria-hidden="true" ref={splash} style={{ scale: burst }} />
      <m.canvas aria-hidden="true" ref={slice} style={{ x, y, rotate: rotation }} />
    </JuiceSpringButton>
  );
}
