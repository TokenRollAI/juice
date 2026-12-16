import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, Play, RotateCcw } from 'lucide-react';
import { Button, ensureJuiceAgentBridge, IconButton } from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import type { BlockSpec } from '../catalog.ts';
import { AgentState } from './agent-state.tsx';

type Action = BlockSpec['agentActions'][number];
const instruction = 'Run an action or use the preview. Both change the same state.';

export function AgentActions({ id, actions, reveal, reset }: {
  id: string;
  actions: Action[];
  reveal: () => void;
  reset: () => void;
}) {
  const bridge = ensureJuiceAgentBridge();
  const subscribe = useCallback((notify: () => void) => bridge?.subscribe?.(id, notify) ?? (() => {}), [bridge, id]);
  const available = useCallback(() => !!bridge?.query(id).some(item => item.id === id), [bridge, id]);
  const ready = useSyncExternalStore(subscribe, available, () => false);
  const timer = useRef<number>(undefined);
  const [message, say] = useState('');
  const [sent, setSent] = useState('');
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function run(step: Action) {
    if (!ready) return;
    reveal();
    window.clearTimeout(timer.current);
    const accepted = bridge?.act(id, step.action, step.payload);
    setSent(accepted ? step.label : '');
    say(accepted ? '' : 'This action isn’t available in the current state. Try a different step or reset the example.');
    timer.current = window.setTimeout(() => setSent(''), 1100);
  }
  return (
    <section className="site-comp-section" aria-label="Agent actions">
      <div className="site-comp-section-head site-agent-heading">
        <div className="row" style={{ flex: 1, minWidth: 0, flexWrap: 'wrap', gap: '4px 10px' }}>
          <h2 className="site-comp-h2">Agent actions</h2>
          <code className="site-comp-agent-tag">id="{id}"</code>
        </div>
        <IconButton
          label="Reset example"
          title="Reset example"
          variant="ghost"
          size="md"
          onClick={() => {
            window.clearTimeout(timer.current);
            say('');
            setSent('');
            reveal();
            reset();
          }}
        >
          <RotateCcw size={15} />
        </IconButton>
      </div>
      <p className="site-comp-subnote" role="status" aria-atomic="true">
        <JuiceSwap state={message || String(ready)}>
          {message || (ready ? instruction : 'Opening the preview…')}
        </JuiceSwap>
      </p>
      <div className="site-driver-chips">
        {actions.map(step => (
          <Button
            variant="outline"
            size="sm"
            className="site-driver-btn"
            key={step.label}
            aria-disabled={!ready}
            data-sent={step.label === sent || undefined}
            onClick={() => run(step)}
            leftIcon={
              <JuiceSwap state={step.label === sent ? 'sent' : 'idle'}>
                {step.label === sent ? <Check size={13} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}
              </JuiceSwap>
            }
          >
            {step.label}
          </Button>
        ))}
      </div>
      <AgentState id={id} />
    </section>
  );
}
