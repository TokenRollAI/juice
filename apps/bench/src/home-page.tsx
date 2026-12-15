import type { Dispatch, SetStateAction } from 'react';
import { ArrowDown, ArrowRight, X } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { Button, useJuiceMotion } from '@tokenroll/juice';
import { Instrument } from './playground/instrument.tsx';
import { InteractionGrid, WorkflowGallery } from './playground/collection.tsx';
import { initialTuning, presets, springFor, type Tuning } from './playground/recipes.ts';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { CopyAction } from './ui/feedback.tsx';
import { MailShowcase } from './mail/mail-showcase.tsx';
import type { Accent } from './palette.ts';
import type { PanelId } from './ui/panel.tsx';

export function HomePage({
  tuning,
  accent,
  onTune,
  prompt,
  open,
}: {
  tuning: Tuning;
  accent: Accent;
  onTune: Dispatch<SetStateAction<Tuning>>;
  prompt: string;
  open: (id: PanelId) => void;
}) {
  const jm = useJuiceMotion();
  const spring = springFor(tuning);
  const { mode, speed } = tuning;
  const tuned = mode !== initialTuning.mode || speed !== initialTuning.speed;
  const speedLabel = speed === initialTuning.speed ? '' : ' · ' + speed.toFixed(2) + '×';
  return (
    <div className="page home">
      <div className="hero juice-root" data-theme="dark">
        <div className="intro">
          <h1>
            <span>UI that feels</span>{' '}
            <em>alive.</em>
          </h1>
          <p>
            Tactile components for React and Vue.
            <br />
            Try them in{' '}
            <a
              className="mail-link"
              href="#mail"
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
                const demo = document.getElementById('mail');
                if (!demo) return;
                event.preventDefault();
                if (location.hash !== '#mail') history.pushState(null, '', '#mail');
                demo.focus({ preventScroll: true });
                demo.scrollIntoView({ block: 'start', behavior: jm.active ? 'smooth' : 'instant' });
              }}
            >
              Juice Mail <ArrowDown size={15} />
            </a>
          </p>
          <div className="actions row">
            <Button className="primary" rightIcon={<ArrowRight size={17} />} onClick={() => open('setup')}>
              Get started
            </Button>
            <CopyAction className="secondary" label="Copy for AI" text={prompt} onDenied={() => open('ai')} />
          </div>
        </div>
        <Instrument tuning={tuning} accent={accent} setTuning={onTune} reduced={!jm.active} />
      </div>
      <MailShowcase tuning={tuning} accent={accent} />
      <InteractionGrid
        spring={spring}
        open={open}
        toolbar={
          <AnimatePresence initial={false}>
            {tuned && (
              <m.button
                className="tuned"
                title="Reset motion"
                aria-label={presets[mode]!.name + speedLabel + ', reset motion'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: jm.active ? 0.16 : 0 }}
                onClick={() => onTune(initialTuning)}
              >
                <JuiceSwap state={String(mode)}>{presets[mode]!.name}</JuiceSwap>{speedLabel} <X size={13} />
              </m.button>
            )}
          </AnimatePresence>
        }
      />
      <WorkflowGallery spring={spring} />
    </div>
  );
}
