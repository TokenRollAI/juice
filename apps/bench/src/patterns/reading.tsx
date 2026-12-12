'use client';

import { useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ALargeSmall, Star } from 'lucide-react';
import {
  Button,
  Callout,
  PageOutline,
  Prose,
  SegmentedControl,
  useIsomorphicLayoutEffect,
  useJuiceAgentNode,
  useJuiceMotion,
  type PageOutlineHandle,
} from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import { createReading, readingSections, ranges, type ReadingSession } from './reading-model.ts';

export default function Reading({ session }: { session?: ReadingSession } = {}) {
  const [model] = useState(() => session ?? createReading());
  const state = useSyncExternalStore(model.subscribe, model.read, model.read);
  const { textSize, starred, range } = state;
  const prefix = useId();
  const [route, setRoute] = useState<string>();
  const items = useMemo(() => readingSections(prefix, route), [prefix, route]);
  const outline = useRef<PageOutlineHandle>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const jm = useJuiceMotion();
  const reader = useMemo(
    () =>
      model.controls(
        () => viewport.current,
        (key) => outline.current?.goTo(`${prefix}-${key}`, false),
      ),
    [model, prefix],
  );
  const { setStarred, setTextSize, setRange } = reader.actions;
  useIsomorphicLayoutEffect(() => {
    if (window.location.hash.startsWith('#/')) setRoute(window.location.href);
    return reader.mount();
  }, [reader]);
  useIsomorphicLayoutEffect(() => {
    model.restore(viewport.current);
  }, [model, textSize]);
  useJuiceAgentNode('pattern-reading', 'Reading', { ...state }, reader.actions);

  return (
    <div className="j-pattern-surface j-reading-guide">
      <div className="j-reading-layout">
        <div className="j-reading-tools">
          <PageOutline
            ref={outline}
            items={items}
            scrollRef={viewport}
            onActiveChange={reader.active}
            onMouseDown={(event) => {
              // Keep focus on the compact toggle until a link activates, including in Safari.
              if (event.button !== 0 || !(event.target instanceof Element)) return;
              const toggle = event.target.closest('button');
              if (toggle || event.currentTarget.dataset.open === 'true') event.preventDefault();
              toggle?.focus({ preventScroll: true });
            }}
            onClickCapture={(event) => {
              // Land before a second action (such as text zoom) can interrupt the jump.
              if (event.defaultPrevented || event.button !== 0) return;
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
              if (!(event.target instanceof HTMLAnchorElement)) return;
              const id = event.target.getAttribute('aria-controls');
              if (id && outline.current?.goTo(id)) event.preventDefault();
            }}
          />
          <Button
            className="j-reading-size"
            variant="ghost"
            pressed={textSize === 'large'}
            aria-label="Larger text"
            title="Larger text"
            onClick={() => setTextSize(textSize === 'large' ? 'regular' : 'large')}
          >
            <ALargeSmall size={19} aria-hidden="true" />
            <span className="j-reading-size-text">Larger text</span>
          </Button>
        </div>
        <div
          className="j-reading-viewport"
          ref={viewport}
          role="region"
          tabIndex={0}
          aria-labelledby={`${prefix}-title`}
        >
          <Prose size={textSize}>
            <h2 id={`${prefix}-title`}>Motion that stays on track</h2>
            <h3 id={items[0]!.id} tabIndex={-1}>
              {items[0]!.label}
            </h3>
            <p>A star has room to bounce. A switch thumb needs to stop at the edge of its track.</p>
            <Callout className="j-reading-example">
              <Button
                variant="secondary"
                size="icon-lg"
                pressed={starred}
                aria-label="Star this guide"
                onClick={() => setStarred(!starred)}
              >
                <jm.adapter.span
                  className="j-reading-star"
                  initial={false}
                  animate={{ scale: starred ? 1.25 : 1 }}
                  transition={jm.spring('bouncy')}
                >
                  <Star size={19} aria-hidden="true" fill={starred ? 'currentColor' : 'none'} />
                </jm.adapter.span>
              </Button>
              <span>
                <strong>Try the star.</strong> The <code>bouncy</code> spring moves the icon without shifting this text.
              </span>
            </Callout>

            <h3 id={items[1]!.id} tabIndex={-1}>
              {items[1]!.label}
            </h3>
            <p>Select Month, then Day before the highlight settles. Watch it change direction inside the track.</p>
            <SegmentedControl
              className="j-reading-range"
              role="group"
              aria-label="Time range"
              options={ranges}
              value={range}
              onChange={setRange}
              spring="bouncy"
            />
            <p>
              A bounded spring slows the highlight as it approaches the selected label. To give a custom indicator the
              same behavior, set <code>bounded</code> to <code>true</code>.
            </p>
            <pre>
              <code>{`const jm = useJuiceMotion()
const travel = jm.spring(
  'bouncy',
  { bounded: true },
)`}</code>
            </pre>

            <h3 id={items[2]!.id} tabIndex={-1}>
              {items[2]!.label}
            </h3>
            <p>
              When a reader requests reduced motion, <code>jm.spring()</code> takes the control straight to its final
              state. Check that the change still makes sense without movement.
            </p>
            <ol>
              <li>
                Turn on reduced motion in your system settings and try the star again. Its fill still tells you whether
                the guide is starred.
              </li>
              <li>
                Focus the time range and press <kbd>←</kbd> or <kbd>→</kbd>. Check that the selected label and focus
                ring remain clear without the slide.
              </li>
            </ol>
          </Prose>
        </div>
      </div>
    </div>
  );
}
