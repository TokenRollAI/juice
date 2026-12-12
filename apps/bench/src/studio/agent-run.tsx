'use client';

import { useEffect, useState } from 'react';
import { AgentRun, Button, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'agent-run' }: { id?: string } = {}) {
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(2);
  const total = 5;
  const status = completed === total ? 'done' : running ? 'running' : 'paused';

  useEffect(() => {
    if (status !== 'running') return;
    const timer = setTimeout(() => setCompleted(n => Math.min(total, n + 1)), 480);
    return () => clearTimeout(timer);
  }, [status, completed]);

  function resume() {
    if (status !== 'paused') return false;
    setRunning(true);
  }
  function pause() {
    if (status !== 'running') return false;
    setRunning(false);
  }
  function restart() {
    if (status !== 'done') return false;
    setRunning(false);
    setCompleted(0);
  }
  useJuiceAgentNode(id, 'AgentRun', { status, completed }, { resume, pause, restart });
  return (
    <AgentRun id={id} title="Check references" status={status} progress={{ completed, total }}>
      <p style={{ margin: '0 0 14px', color: 'var(--juice-soft)' }}>
        {status === 'done' ? 'All five sources are linked.' : 'Reference ' + (completed + 1) + ' of 5 is next.'}
      </p>
      <Button onClick={status === 'done' ? restart : running ? pause : resume}>
        {status === 'done' ? 'Reset check' : running ? 'Pause' : 'Resume'}
      </Button>
    </AgentRun>
  );
}
