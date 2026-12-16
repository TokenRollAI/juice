import { useLayoutEffect, useRef } from 'react';
import { CopySnippet, IconButton, JuiceProvider, Slider, Surface } from '@tokenroll/juice';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { PresetControl, useSampler, type SamplerProps } from './instrument.tsx';
import { initialTuning, presets } from './recipes.ts';
import { createWave } from './wave.ts';
import './motion-lab.css';

export default function MotionLab(props: SamplerProps) {
  const { tuning, accent, setTuning } = props;
  const { mode, speed } = tuning;
  const canvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const wave = useRef<ReturnType<typeof createWave>>(null);
  const { run, reduced, toggle, select, setSpeed } = useSampler(props, () => wave.current?.replay());
  useLayoutEffect(() => {
    wave.current = createWave(canvas.current!, track.current!);
    return () => wave.current?.dispose();
  }, []);
  useLayoutEffect(() => {
    wave.current?.update({ mode, speed }, accent, run, reduced);
  }, [mode, speed, accent, run, reduced]);

  const spring = "resolveJuiceSpring('" + presets[mode]!.kind + "', { speed: " + speed + ' })';
  const pauseLabel = run ? 'Pause wave' : 'Play wave';
  return (
    <>
      <Surface as="section" padding="none" className="motion-lab" aria-label="Spring preview">
        <JuiceProvider theme="dark">
          <div className="wave-stage">
            <canvas className="motion-field" aria-hidden="true" ref={canvas} />
            {!reduced && (
              <IconButton className="wave-play" label={pauseLabel} title={pauseLabel} onClick={toggle}>
                {run ? <Pause size={16} /> : <Play size={16} />}
              </IconButton>
            )}
            <PresetControl tuning={tuning} select={select} track={track} />
          </div>
        </JuiceProvider>
        <div className="wave-speed">
          <Slider label="Speed" min={.5} max={2} step={.05} unit="×" value={speed} onChange={setSpeed} />
          <IconButton
            label="Reset spring"
            title="Reset spring"
            variant="ghost"
            onClick={() => setTuning(initialTuning)}
            disabled={mode === initialTuning.mode && speed === initialTuning.speed}
          >
            <RotateCcw size={17} />
          </IconButton>
        </div>
      </Surface>
      <CopySnippet
        label="spring.ts"
        code={`import { resolveJuiceSpring } from '@tokenroll/juice';

const free = ${spring};
const track = resolveJuiceSpring(free, { bounded: true });`}
      />
    </>
  );
}
