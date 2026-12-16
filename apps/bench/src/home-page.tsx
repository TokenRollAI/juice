import { useContext, type Dispatch, type SetStateAction } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { Button, Link, StateButton, useJuiceMotion } from '@tokenroll/juice';
import { Memory, Readership } from './visual-examples.tsx';
import { Instrument } from './playground/instrument.tsx';
import { InteractionGrid, WorkflowGallery } from './playground/collection.tsx';
import { initialTuning, presets, springFor, type Tuning } from './playground/recipes.ts';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { PatternCache } from './ui/pattern-cache.tsx';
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
  const cache = useContext(PatternCache);
  const spring = springFor(tuning);
  const { mode, speed } = tuning;
  const tuned = mode !== initialTuning.mode || speed !== initialTuning.speed;
  const speedLabel = speed === initialTuning.speed ? '' : ' · ' + speed.toFixed(2) + '×';
  return (
    <div className="page home">
      <div className="hero">
        <div className="intro">
          <h1>
            UI that<br />feels <em>alive.</em>
          </h1>
          <p>
            Tactile components for React and Vue.
            <br />
            Try them in{' '}
            <Link
              variant="quiet"
              id="home-mail-link"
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
            </Link>
          </p>
          <div className="actions row">
            <Button
              className="primary"
              size="lg"
              rightIcon={<ArrowRight size={18} />}
              aria-haspopup="dialog"
              onClick={event => {
                event.currentTarget.focus({ preventScroll: true });
                open('setup');
              }}
            >
              Get started
            </Button>
            <CopyAction className="secondary" label="Copy for AI" text={prompt} onDenied={() => open('ai')} />
          </div>
        </div>
        <Instrument tuning={tuning} accent={accent} setTuning={onTune} />
      </div>
      <section className="spotlight" aria-label="Try Juice components">
        <div className="visual-column">
          <StateButton id="home-transfer" title="Demo transfer" recipient="studio@kestrel.app" amount={1280} />
          <Link variant="quiet" id="home-state-button" href="#/components/state-button">State Button <ArrowUpRight size={16} /></Link>
        </div>
        <div className="visual-column">
          <Memory remember={cache?.spotlight} spring={spring} />
          <Link variant="quiet" id="home-range-number-kit" href="#/components/range-number-kit">Slider <ArrowUpRight size={16} /></Link>
        </div>
        <div className="visual-column">
          <Readership remember={cache?.spotlight} spring={spring} />
          <Link variant="quiet" id="home-metric-card" href="#/components/metric-card">Metric Card <ArrowUpRight size={16} /></Link>
        </div>
      </section>
      <MailShowcase tuning={tuning} accent={accent} />
      <InteractionGrid
        spring={spring}
        open={open}
        toolbar={
          <AnimatePresence initial={false}>
            {tuned && (
              <m.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: jm.active ? 0.16 : 0 }}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="tuned"
                  title="Reset motion"
                  aria-label={presets[mode]!.name + speedLabel + ', reset motion'}
                  onClick={() => onTune(initialTuning)}
                >
                  <JuiceSwap state={String(mode)}>{presets[mode]!.name}</JuiceSwap>{speedLabel} <X size={13} />
                </Button>
              </m.div>
            )}
          </AnimatePresence>
        }
      />
      <WorkflowGallery spring={spring} />
    </div>
  );
}
