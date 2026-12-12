'use client';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, Square } from 'lucide-react';
import { useJuiceMotion, useJuiceAgentNode, useJuicePress, type JuiceSpring } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import './VoiceCapsule.css';

export function VoiceCapsule({ spring }: { spring: JuiceSpring }) {
  const [listening, set] = useState(false);
  const [seconds, tick] = useState(0);
  const duration = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const reduced = !useJuiceMotion().active;
  const { pressProps } = useJuicePress();
  useEffect(() => {
    if (!listening) return;
    const start = Date.now();
    const interval = setInterval(() => tick(Math.round((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [listening]);
  function toggle() {
    set((value) => !value);
    tick(0);
  }
  useJuiceAgentNode('demo-voice', 'VoiceCapsule', { listening }, { toggle });
  return (
    <motion.button
      {...pressProps}
      className="s-voice"
      type="button"
      title="Simulate voice input without using your microphone"
      aria-label={listening ? 'Stop simulated voice input, ' + duration : 'Simulate voice input'}
      aria-pressed={listening}
      onClick={toggle}
      initial={false}
      transition={reduced ? { duration: 0 } : spring}
      animate={{ width: listening ? 226 : 186 }}
    >
      <span>
        <Square aria-hidden="true" data-visible={listening} size={13} fill="currentColor" />
        <Mic aria-hidden="true" data-visible={!listening} size={18} />
      </span>
      <span aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              height: 4 + Math.sin((Math.PI * i) / 28) * (6 + 20 * Math.abs(Math.cos(i * 0.47)) ** 2),
              animationDelay: -i * 0.129 + 's',
              animationDuration: 0.52 + 0.34 * Math.sin(i) + 's',
            }}
          />
        ))}
      </span>
      <time aria-hidden={!listening} dateTime={'PT' + seconds + 'S'}>
        {duration}
      </time>
    </motion.button>
  );
}
