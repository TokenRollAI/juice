'use client';
import { useEffect, useRef, useState } from 'react';
import { JuiceSpringButton, JuiceSwap } from '@tokenroll/juice/motion';
import { Check, Copy, X } from 'lucide-react';
import { type JuiceSpring } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import './CopyAction.css';

export function CopyAction({ spring }: { spring: JuiceSpring }) {
  const [status, set] = useState('Copy link');
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(0);
  useEffect(() => () => {
    latest.current++;
    window.clearTimeout(timer.current);
  }, []);
  async function copy() {
    const request = ++latest.current;
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(location.href);
      if (request === latest.current) set('Copied');
    } catch {
      if (request === latest.current) set('Copy failed');
    }
    if (request === latest.current) timer.current = window.setTimeout(() => set('Copy link'), 1800);
  }
  return (
    <JuiceSpringButton
      unstyled
      className="s-copy"
      aria-live="polite"
      onClick={copy}
      pressScale={0.94}
      spring={spring}
    >
      <JuiceSwap state={status}>
        {status === 'Copied' ? <Check size={17} /> : status === 'Copy failed' ? <X size={17} /> : <Copy size={16} />}
        {status}
      </JuiceSwap>
    </JuiceSpringButton>
  );
}
