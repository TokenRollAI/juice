import { lazy, Suspense, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, CodeXml } from 'lucide-react';
import { useInView } from 'motion/react';
import { SegmentedControl, useJuiceMotion, type JuiceSpring } from '@tokenroll/juice';
import { Boundary } from '../ui/boundary.tsx';
import { PatternCache } from '../ui/pattern-cache.tsx';
import { usePreviewHeight } from '../ui/preview-height.ts';
import { exhibits, studioTitles, type Exhibit } from './recipes.ts';
import type { StudioId } from './studio-samples.tsx';
import type { WorkflowId } from './workflow-samples.tsx';

const StudioSample = lazy(() => import('./studio-samples.tsx'));
const WorkflowSample = lazy(() => import('./workflow-samples.tsx'));
const filters = [
  { value: 'all', label: 'All' },
  { value: 'press', label: 'Press' },
  { value: 'feedback', label: 'Feedback' },
  { value: 'controls', label: 'Controls' },
  { value: 'ai', label: 'AI' },
] as const;
type Category = (typeof filters)[number]['value'];
type Sample = ({ name: Exhibit } | { id: StudioId }) & { tags: Category[] };
const samples: Sample[] = [
  { id: 'notification-bell', tags: ['feedback'] },
  { id: 'hold-to-confirm', tags: ['press'] },
  { id: 'reaction-bar', tags: ['press', 'feedback'] },
  { id: 'progress-button', tags: ['press', 'feedback'] },
  { name: 'SlidingTabs', tags: ['controls'] },
  { name: 'Counter', tags: ['controls', 'press'] },
  { name: 'SpringSwitch', tags: ['controls', 'press'] },
  { name: 'VoiceCapsule', tags: ['ai', 'feedback'] },
  { name: 'CopyAction', tags: ['press', 'feedback'] },
  { id: 'metric-card', tags: ['controls'] },
  { name: 'AgentOrb', tags: ['feedback', 'ai'] },
  { id: 'run-checkpoint', tags: ['controls', 'ai'] },
];
const workflows = [
  { value: 'workspace', label: 'Analytics' },
  { value: 'briefing', label: 'Briefing' },
  { value: 'agent', label: 'Agent' },
  { value: 'inbox', label: 'Inbox' },
  { value: 'delight', label: 'Release' },
] as const;

function SampleTile({ sample, spring }: { sample: Sample; spring: JuiceSpring }) {
  if ('name' in sample) {
    const { Demo } = exhibits[sample.name];
    return <Demo spring={spring} />;
  }
  return (
    <Boundary>
      <Suspense fallback={<span className="sample-loading" aria-label="Loading example" role="status" />}>
        <StudioSample id={sample.id} />
      </Suspense>
    </Boundary>
  );
}

export function InteractionGrid({
  spring,
  open,
  toolbar,
}: {
  spring: JuiceSpring;
  open: (name: Exhibit | StudioId) => void;
  toolbar: ReactNode;
}) {
  const [filter, select] = useState<Category>('all');
  const results = samples.filter((sample) => filter === 'all' || sample.tags.includes(filter));
  const grid = usePreviewHeight(true);
  const { active } = useJuiceMotion();
  const lastSlots = useRef<HTMLElement[]>([]);
  useLayoutEffect(() => {
    if (!grid.current) return;
    const before = lastSlots.current;
    const slots = Array.from(grid.current.querySelectorAll<HTMLElement>(':scope > article:not([hidden])'));
    lastSlots.current = slots;
    if (!active || !before.length) return;
    // Reveal only changed slots. Keep the live controls mounted, and never
    // project a slider or its focus ring through a neighboring card.
    const reveals = slots
      .filter((slot, index) => slot !== before[index])
      .map((slot) =>
        slot.animate(
          [
            { opacity: 0.35, translate: '0 5px' },
            { opacity: 1, translate: '0 0' },
          ],
          {
            duration: 205,
            easing: 'cubic-bezier(.22,1,.36,1)',
          },
        ),
      );
    return () => reveals.forEach((animation) => animation.cancel());
  }, [active, filter, grid]);
  return (
    <section className="playground" id="playground" aria-labelledby="play-heading">
      <div className="row bar">
        <h2 id="play-heading">Playground</h2>
        {toolbar}
        <SegmentedControl
          className="home-filter"
          role="group"
          aria-label="Interaction type"
          value={filter}
          options={filters}
          onChange={select}
          spring={spring}
        />
        <a className="browse" href="#/components/overview" aria-label="All components">
          All<span> components</span> <ArrowRight size={16} />
        </a>
      </div>
      <span role="status" className="home-result-count">
        {results.length} interactive examples
      </span>
      <div className="exhibit-stage">
        <div ref={grid} className="exhibits">
          {samples.map((sample) => {
            const title = 'name' in sample ? exhibits[sample.name].title : studioTitles[sample.id];
            const key = 'name' in sample ? sample.name : sample.id;
            const caption = (
              <>
                {title}
                <span aria-hidden="true">
                  <CodeXml size={16} />
                  <ArrowUpRight size={17} />
                </span>
              </>
            );
            return (
              <article className="exhibit" key={key} data-sample={key} hidden={!results.includes(sample)}>
                <button
                  className="caption"
                  type="button"
                  aria-label={'View ' + title + ' code'}
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    open(key);
                  }}
                >
                  {caption}
                </button>
                <div className="display">
                  <SampleTile sample={sample} spring={spring} />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function WorkflowGallery({ spring }: { spring: JuiceSpring }) {
  const cache = useContext(PatternCache);
  const [id, show] = useState<WorkflowId>(() => cache?.workflow ?? 'workspace');
  const section = useRef<HTMLElement>(null);
  const visible = useInView(section, { once: true, margin: '720px 0px' });
  const body = usePreviewHeight(visible);
  return (
    <section ref={section} className="home-workflows" aria-labelledby="workflow-title">
      <div className="row bar">
        <h2 id="workflow-title">Workflows</h2>
        <SegmentedControl
          className="home-filter"
          role="group"
          aria-label="Workflow"
          options={workflows}
          value={id}
          spring={spring}
          onChange={(key) => {
            show(key);
            if (cache) cache.workflow = key;
          }}
        />
        <a className="browse" href={'#/patterns/' + id}>
          View<span> code &amp; actions</span> <ArrowRight size={16} />
        </a>
      </div>
      <div className="home-workflow-stage">
        <div ref={body}>
          {visible && (
            <div key={id} className="enter">
              <Boundary>
                <Suspense
                  fallback={
                    <div role="status" className="home-workflow-loading">
                      Opening example…
                    </div>
                  }
                >
                  <WorkflowSample id={id} />
                </Suspense>
              </Boundary>
            </div>
          )}
        </div>
      </div>
      <a className="home-patterns" href="#/patterns/reading">
        Explore complete workflows <ArrowRight size={16} />
      </a>
    </section>
  );
}
