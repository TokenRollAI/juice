'use client';
import { useState } from 'react';
import { JuiceSpringButton } from '@tokenroll/juice/motion';
import { Minus, Plus } from 'lucide-react';
import { RollingNumber, useJuiceAgentNode, type JuiceSpring } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import './Counter.css';

export function Counter({ spring }: { spring: JuiceSpring }) {
  const [value, set] = useState(128);
  const subtract = () => set((n) => Math.max(n - 1, 0));
  const add = () => set((n) => Math.min(n + 1, 999));
  useJuiceAgentNode('demo-count', 'Counter', { value }, { add, subtract });
  const press = { unstyled: true, pressScale: 0.84, spring };
  return (
    <div className="s-count">
      <JuiceSpringButton {...press} disabled={value === 0} aria-label="Decrease" onClick={subtract}>
        <Minus size={19} />
      </JuiceSpringButton>
      <output>
        <RollingNumber value={value} />
      </output>
      <JuiceSpringButton {...press} disabled={value === 999} aria-label="Increase" onClick={add}>
        <Plus size={19} />
      </JuiceSpringButton>
    </div>
  );
}
