'use client';
import { useEffect, useRef, useState } from 'react';
import { JuiceSpringButton, JuiceSwap } from '@tokenroll/juice/motion';
import { Check, Copy, X } from 'lucide-react';
import { type JuiceSpring } from '@tokenroll/juice';
import './CopyAction.css';

export function CopyAction({ spring }: { spring: JuiceSpring }) {
  const [status, set] = useState('Copy link');
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(0);
  const pending = useRef(false);
  useEffect(
    () => () => {
      latest.current++;
      pending.current = false;
      window.clearTimeout(timer.current);
    },
    [],
  );
  async function copy() {
    if (pending.current) return;
    pending.current = true;
    const request = ++latest.current;
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(location.href);
      if (request === latest.current) set('Copied');
    } catch {
      if (request === latest.current) set('Copy failed');
    }
    if (request === latest.current) {
      pending.current = false;
      timer.current = window.setTimeout(() => set('Copy link'), 1800);
    }
  }
  return (
    <JuiceSpringButton
      variant="primary"
      size="lg"
      className="s-copy"
      aria-label={status}
      aria-live="polite"
      onClick={copy}
      pressScale={0.94}
      spring={spring}
    >
      <JuiceSwap state={status}>
        {status === 'Copied' ? <Check size={16} /> : status === 'Copy failed' ? <X size={16} /> : <Copy size={16} />}
      </JuiceSwap>
      <span className="s-copy-caption" aria-hidden="true">
        <span>Copy failed</span>
        <JuiceSwap state={status}>{status}</JuiceSwap>
      </span>
    </JuiceSpringButton>
  );
}
