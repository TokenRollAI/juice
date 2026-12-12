'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Button, StreamingText, useIsomorphicLayoutEffect, useJuiceAgentNode, type StreamingTextStatus,
} from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

// The same component can receive an accumulated string from your own transport.
const chunks = [
  'Friday led the week with 65 saves. Readers saved 243 articles in all, up 38 from last week.',
  '\n\nThe most ', 'shared guide ', 'was “快速搜索”', ' (Quick Search).', ' It showed ', 'how to find ',
  'a note ', 'without leaving ', 'the editor.', ' Across all ', 'articles, ', 'readers shared ',
  '98 links ', 'from 12,806 reads.', '\n\nFor next week, ', 'add the ', 'search shortcut ',
  'to the first ', 'paragraph ', 'of the guide.', ' Then compare ', 'how often ', 'readers save ',
  'the updated ', 'version ', 'with this week’s ', 'results.',
];
type Progress = { status: StreamingTextStatus; received: number };
const labels = { idle: 'Ready', streaming: 'Writing', paused: 'Paused', stopped: 'Stopped', error: 'Disconnected', done: 'Complete' };

export default function Example({ id = 'streaming-text' }: { id?: string } = {}) {
  const [state, setState] = useState<Progress>({ status: 'streaming', received: 1 });
  const current = useRef(state);
  const viewport = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const primaryButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const [following, setFollowing] = useState(true);
  const { received, status } = state;
  const writing = status === 'streaming';
  const text = chunks.slice(0, received).join('');

  function update(next: Progress) {
    const bar = controls.current;
    if (next.status !== 'streaming' && bar?.contains(bar.ownerDocument.activeElement)) returnFocus.current = true;
    current.current = next;
    setState(next);
    return true;
  }

  useIsomorphicLayoutEffect(() => {
    if (returnFocus.current) primaryButton.current?.focus({ preventScroll: true });
    returnFocus.current = false;
  }, [state]);

  useEffect(() => {
    if (!writing) return;
    const wait = received === 1 ? 900 : /[.,]$/.test(text) ? 360 : 170;
    const timer = setTimeout(() => {
      if (current.current !== state) return;
      const next = received + 1;
      update({ received: next, status: next === chunks.length ? 'done' : 'streaming' });
    }, wait);
    return () => clearTimeout(timer);
  }, [state, received, text, writing]);

  function follow() {
    const el = viewport.current;
    if (!el) return;
    setFollowing(el.scrollHeight - el.clientHeight - el.scrollTop < 4);
  }
  useIsomorphicLayoutEffect(() => {
    const el = viewport.current;
    if (!el || !following) return;
    const selection = el.ownerDocument.getSelection();
    if (selection && !selection.isCollapsed && selection.containsNode(el, true)) follow();
    else el.scrollTop = el.scrollHeight;
  }, [following, received]);

  function move(from: StreamingTextStatus[], next: StreamingTextStatus) {
    const now = current.current;
    return from.includes(now.status) && update({ ...now, status: next });
  }
  const pause = () => move(['streaming'], 'paused');
  const resume = () => move(['paused', 'stopped'], 'streaming');
  const stop = () => move(['streaming', 'paused'], 'stopped');
  const disconnect = () => move(['streaming', 'paused'], 'error');
  const retry = () => move(['error'], 'streaming');
  function restart() {
    setFollowing(true);
    return update({ received: 1, status: 'streaming' });
  }
  function jump(end: boolean) {
    const el = viewport.current;
    if (!el) return false;
    el.scrollTop = end ? el.scrollHeight : 0;
    follow();
    if (el.parentElement?.contains(el.ownerDocument.activeElement)) el.focus({ preventScroll: true });
    return true;
  }
  const latest = () => jump(true);
  const readFromTop = () => current.current.status === 'done' && jump(false);
  useJuiceAgentNode(id, 'StreamingText', { status, received, total: chunks.length, following },
    { pause, resume, stop, disconnect, retry, restart, latest, readFromTop });

  const primary = writing ? pause : status === 'done' ? restart : status === 'error' ? retry : resume;
  const action = writing ? 'Pause' : status === 'done' ? 'Replay' : status === 'error' ? 'Retry' : 'Continue';
  const stoppable = writing || status === 'paused';
  return (
    <section id={id} className="j-slab j-stream-demo" aria-label="Weekly briefing">
      <div className="j-stream-head">
        <strong>Weekly briefing</strong>
        <span role="status" className={"j-stream-" + status}>{labels[status]}</span>
      </div>
      <div className="j-stream-reader" role="region" aria-label="Briefing text" tabIndex={0}
        ref={viewport} onScroll={follow}>
        <StreamingText text={text} status={status} />
      </div>
      <div ref={controls} className="j-stream-actions">
        {!following ? <Button variant="ghost" size="sm" onClick={latest}>Latest</Button> :
          status === 'done' ? <Button variant="ghost" size="sm" onClick={readFromTop}>Read from top</Button> :
          stoppable && <Button variant="ghost" size="sm" title="Simulate a lost connection" onClick={disconnect}>Disconnect</Button>}
        <div className="j-stream-playback">
          {status !== 'done' && (
            <Button variant="secondary" size="sm" onClick={stoppable ? stop : restart}>
              {stoppable ? 'Stop' : 'From start'}
            </Button>
          )}
          <Button ref={primaryButton} className="j-stream-primary" size="sm" onClick={primary}>{action}</Button>
        </div>
      </div>
    </section>
  );
}
