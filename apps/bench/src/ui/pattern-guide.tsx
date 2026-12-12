import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, LoaderCircle, Play, RotateCcw } from 'lucide-react';
import { Button, ensureJuiceAgentBridge, useJuiceMotion } from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import type { Pattern, Step } from '../pattern-data.ts';

// These are scroll destinations, never focus destinations. Keyboard users can
// keep running the guide with Enter without losing the control they were on.
const targets: Record<string, Record<string, string>> = {
  reading: {
    setStarred: '.j-reading-star',
    goToSection: '.j-reading-viewport',
    setRange: '.j-reading-range',
    setTextSize: '.j-reading-viewport',
  },
  library: {
    search: '.j-library-tools',
    filter: '.j-library-filters',
    select: '.j-library-batch',
    archive: '.j-library-notice',
    undo: '.j-library-tools',
  },
  settings: { setAddress: 'input[name="address"]', save: '.j-settings-bar' },
  review: { choose: '.j-review-row', apply: '.j-review-footer', undo: '.j-review-footer' },
  inbox: {
    receive: '.j-inbox-row',
    setFilter: '.j-inbox-filter',
    archive: '.j-inbox-foot',
    undo: '.j-inbox-foot',
    markAllRead: '.j-inbox-empty',
    setMuted: '.j-inbox-header',
  },
  delight: {
    react: '.j-delight-bar',
    setOpen: '.j-delight-more',
    prepare: '.j-delight-file',
    archive: '.j-delight-tools',
    undo: '.j-delight-tools',
  },
  agent: {
    inspect: '[data-step="changes"]',
    select: '[data-step="sources"]',
    retry: '[data-step="sources"]',
    edit: '.j-agent-checkpoint',
    change: '.j-agent-title-field',
    save: '.j-agent-draft',
    apply: '.j-agent-footer',
    restore: '.j-agent-before',
  },
  workspace: {
    setCompare: '.j-workspace-cards',
    selectRange: '.j-workspace-chart',
    openArticle: '.j-workspace-detail',
    addReview: '.j-workspace-queue',
    clearSelection: '.j-workspace-cards',
    setMetric: '.j-workspace-cards',
    revisit: '.j-workspace-detail',
    removeReview: '.j-workspace-detail',
  },
  briefing: {
    select: '.j-brief-recap',
    replay: '.j-brief-recap',
    finish: '.j-brief-recap',
    setOpen: '.j-brief header',
    pin: '.j-brief-foot',
    editReminder: '.j-brief-editor',
    setMinutes: '.j-brief-wheel',
    prepare: '.j-brief-ready',
  },
};

function revealResult(controls: HTMLElement, target: HTMLElement, animate: boolean) {
  if (!target.offsetWidth) return;
  const result = target.getBoundingClientRect();
  const bar = controls.getBoundingClientRect();
  const pinnedTop = parseFloat(getComputedStyle(controls).top);
  if (!Number.isFinite(pinnedTop)) return;
  const top = pinnedTop + bar.height + 18;
  const bottom = window.innerHeight - 24;
  if (top >= bottom || (result.top >= bar.bottom + 8 && result.bottom <= bottom)) return;
  // Give a newly opened editor room to finish expanding. A second step in
  // the same area leaves the reader's position untouched.
  const available = Math.max(0, bottom - top - result.height);
  const padding = result.top < bar.bottom ? available * 0.35 : Math.max(0, available - 88);
  window.scrollBy({ top: result.top - top - padding, behavior: animate ? 'smooth' : 'instant' });
}

function previewState(node: string) {
  return ensureJuiceAgentBridge()
    ?.query(node)
    .find((entry) => entry.id === node)?.state;
}

// Subscribe to one bit of public state. Typed text never enters the guide.
function useEditedTitle(node: string, enabled: boolean) {
  const subscribe = useCallback(
    (notify: () => void) => (enabled && ensureJuiceAgentBridge()?.subscribe?.(node, notify)) || (() => {}),
    [node, enabled],
  );
  return useSyncExternalStore(
    subscribe,
    () => enabled && previewState(node)?.titleChanged === true,
    () => false,
  );
}

// A person may have already done the requested work. Acknowledge only the
// exact public result of a guided step. Never repeat the write to find out.
function reached(node: string, step: Step) {
  const state = previewState(node);
  return (
    state &&
    Object.entries(step.matches).every(
      ([field, value]) => Object.hasOwn(state, field) && JSON.stringify(state[field]) === JSON.stringify(value),
    )
  );
}

// A renderer handoff detaches the previous bridge node. The session may
// still be saving, so watch its replacement without sending a second write.
function followHandoff(node: string, step: Step, signal: AbortSignal) {
  return new Promise<'verified' | 'timeout' | 'aborted'>((resolve) => {
    const timer = window.setTimeout(() => finish('timeout'), 3000);
    const stop = ensureJuiceAgentBridge()?.subscribe?.(node, check);
    function check() {
      if (reached(node, step)) finish('verified');
    }
    function abort() {
      finish('aborted');
    }
    function finish(result: 'verified' | 'timeout' | 'aborted') {
      window.clearTimeout(timer);
      stop?.();
      signal.removeEventListener('abort', abort);
      resolve(result);
    }
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    else check();
  });
}

type GuideProps = {
  item: Pattern;
  node: string;
  reset: () => void;
  version: number;
  visible: boolean;
  guideSteps: Map<string, number>;
};

export function AgentWalkthrough({ item, node, reset, version, visible, guideSteps }: GuideProps) {
  const [index, advance] = useState(() => guideSteps.get(item.id) ?? 0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const bar = useRef<HTMLElement>(null);
  const { active } = useJuiceMotion();
  const next = item.actions[index];
  const previous = item.actions[index - 1];
  const release = item.id === 'agent';
  const titleChanged = useEditedTitle(node, visible && release);
  const keepTitle = next?.action === 'change' && titleChanged;
  const total = item.actions.length;

  useLayoutEffect(() => {
    if (version > 0) {
      guideSteps.delete(item.id);
      advance(0);
      setMessage('');
      setError('');
      setPending(false);
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [version, guideSteps, item.id]);
  useEffect(() => {
    const controls = bar.current;
    if (!visible || !controls) return;
    const live = controls.parentElement!;
    const observer = new ResizeObserver(() => {
      live.style.setProperty('--guide-height', controls.offsetHeight + 'px');
    });
    observer.observe(controls);
    return () => {
      observer.disconnect();
      live.style.removeProperty('--guide-height');
    };
  }, [visible]);

  const lastRevealed = useRef(0);
  useLayoutEffect(() => {
    if (!index) lastRevealed.current = 0;
    const controls = bar.current;
    const selector = previous && targets[item.id]?.[previous.action];
    if (!visible || !selector || !controls || lastRevealed.current === index) return;
    const target = controls.parentElement?.querySelector<HTMLElement>(selector);
    if (!target) return;
    let frame: number;
    let last = -1;
    let still = 0;
    const start = performance.now();
    const reveal = () => {
      // Messages enter and leave the list in place. Measure after the rows
      // have settled, or an empty state can scroll under the sticky guide.
      if (active && item.id === 'inbox' && performance.now() - start < 360) {
        const box = target.getBoundingClientRect();
        const bottom = box.bottom + window.scrollY;
        still = Math.abs(bottom - last) < 1 ? still + 1 : 0;
        last = bottom;
        if (still < 2) {
          frame = requestAnimationFrame(reveal);
          return;
        }
      }
      lastRevealed.current = index;
      revealResult(controls, target, active);
    };
    frame = requestAnimationFrame(reveal);
    const cancel = () => cancelAnimationFrame(frame);
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('pointerdown', cancel);
    return () => {
      cancel();
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('pointerdown', cancel);
    };
  }, [index, active, visible, previous, item.id]);

  async function run() {
    if (!next || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    try {
      const bridge = ensureJuiceAgentBridge();
      let result =
        release && reached(node, next) ? 'verified' : await bridge?.run?.(node, next, { signal: controller.signal });
      if (result === 'unmounted') result = await followHandoff(node, next, controller.signal);
      if (controller.signal.aborted) return;
      if (result === 'verified') {
        setMessage(keepTitle ? 'Your title is intact. Check the summary before saving.' : next.expect);
        guideSteps.set(item.id, index + 1);
        advance(index + 1);
      } else if (result === 'timeout') {
        setError('The result differs from the guide. Check the live state below.');
      } else if (release && previewState(node)?.invalid) {
        setError('Complete the highlighted field, then save again.');
      } else {
        setError('This step needs a different starting point. Reset to run the guide from the beginning.');
      }
    } catch {
      if (!controller.signal.aborted) setError('This step could not run. Reset to start again.');
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  return (
    <section ref={bar} hidden={!visible} className="walkthrough enter" aria-label="Guided actions">
      <div className="walkthrough-message">
        <div className="walkthrough-count">
          <strong>
            Guide {index} / {total}
          </strong>
          <div
            className="walkthrough-progress"
            role="progressbar"
            aria-label="Actions verified"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={index}
          >
            {item.actions.map((step, i) => (
              <span key={step.label} data-complete={i < index} />
            ))}
          </div>
        </div>
        <p role="status" aria-atomic="true" data-error={Boolean(error)}>
          <JuiceSwap state={error || index.toString()}>
            {error || message || previous?.expect || 'Try each action here. Changes stay on this page.'}
          </JuiceSwap>
        </p>
      </div>
      <div className="walkthrough-buttons">
        <Button variant="primary" aria-busy={pending} aria-disabled={pending} onClick={next ? run : reset}>
          <JuiceSwap state={String(index) + keepTitle}>
            {pending ? (
              <LoaderCircle className={active ? 'j-btn-spinner-spin' : undefined} size={14} aria-hidden="true" />
            ) : next ? (
              <Play size={14} aria-hidden="true" />
            ) : (
              <RotateCcw size={14} aria-hidden="true" />
            )}
            {keepTitle ? 'Keep my title' : (next?.label ?? 'Start over')}
          </JuiceSwap>
        </Button>
        {next ? (
          <Button variant="ghost" size="icon" aria-label="Reset example" title="Reset example" onClick={reset}>
            <RotateCcw size={16} />
          </Button>
        ) : (
          <span className="walkthrough-done enter" aria-hidden="true">
            <Check size={18} />
          </span>
        )}
      </div>
    </section>
  );
}
