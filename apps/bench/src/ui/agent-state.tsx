import { useCallback, useSyncExternalStore } from 'react';
import { ensureJuiceAgentBridge } from '@tokenroll/juice';

// Subscribe only the output. Rendering the sample again would pollute the
// measurement and make a keystroke re-render the entire navigation tree.
export function AgentState({ id }: { id: string }) {
  const bridge = ensureJuiceAgentBridge();
  const subscribe = useCallback((notify: () => void) => bridge?.subscribe?.(id, notify) ?? (() => {}), [bridge, id]);
  const read = useCallback(() => {
    const state = bridge?.query(id).find((node) => node.id === id)?.state;
    return state ? JSON.stringify(state, null, 2) : '// Waiting for the preview';
  }, [bridge, id]);
  const state = useSyncExternalStore(subscribe, read, read);
  return (
    <pre className="site-json-box" tabIndex={0}>
      <code>
        {'// window.__juiceAgent.snapshot()[' + JSON.stringify(id) + '].state\n'}
        {state}
      </code>
    </pre>
  );
}
