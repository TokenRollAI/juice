'use client';

import { useState } from 'react';
import { AgentRun, RunTimeline, useJuiceAgentNode, type RunStep } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

const steps: RunStep[] = [
  {
    id: 'read', label: 'Read feedback', status: 'done', meta: '12 replies',
    tool: { name: 'feedback.read', input: 'Inbox · last 7 days', output: '9 requests, 3 bug reports' },
  },
  {
    id: 'group', label: 'Group requests', status: 'done', meta: '3 topics',
    tool: {
      name: 'topics.group', input: '9 feature requests',
      counts: [
        { label: 'Search', value: 4 },
        { label: 'Exports', value: 3 },
        { label: 'Sharing', value: 2 },
      ],
    },
  },
  {
    id: 'review', label: 'Review the shortlist', status: 'waiting', statusLabel: 'Your turn',
    detail: 'Search led with 4 of 9 requests. Exports came next with 3, followed by sharing with 2.',
  },
];

export default function Example({ id = 'run-timeline' }: { id?: string } = {}) {
  const [expanded, setExpanded] = useState(['group']);
  function toggle(key: unknown) {
    if (typeof key !== 'string' || !steps.some(step => step.id === key)) return false;
    setExpanded(ids => steps.map(step => step.id).filter(value => value === key ? !ids.includes(key) : ids.includes(value)));
  }
  useJuiceAgentNode(id, 'RunTimeline', { expanded: [...expanded] }, { toggle });
  return (
    <AgentRun title="Customer feedback" surface="card" status="waiting"
      progress={{ completed: steps.filter(step => step.status === 'done').length, total: steps.length }}>
      <RunTimeline id={id} label="Review feedback" steps={steps} expanded={expanded} onExpandedChange={setExpanded} />
    </AgentRun>
  );
}
