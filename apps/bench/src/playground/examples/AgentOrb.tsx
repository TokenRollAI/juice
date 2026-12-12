'use client';
import { useState } from 'react';
import { JuiceSpringButton, JuiceSwap } from '@tokenroll/juice/motion';
import { ThinkingOrb, type JuiceSpring } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import './AgentOrb.css';

export function AgentOrb({ spring }: { spring: JuiceSpring }) {
  const [complete, set] = useState(false);
  return (
    <JuiceSpringButton
      unstyled
      className="s-orb"
      aria-label={complete ? 'Complete, restart agent' : 'Thinking, finish agent'}
      aria-pressed={complete}
      onClick={() => set((done) => !done)}
      spring={spring}
      pressScale={0.93}
    >
      <JuiceSwap state={String(complete)}>
        <ThinkingOrb size={31} state={complete ? 'done' : 'working'} />
        <span>{complete ? 'Complete' : 'Thinking'}</span>
      </JuiceSwap>
    </JuiceSpringButton>
  );
}
