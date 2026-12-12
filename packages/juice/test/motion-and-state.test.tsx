import { renderToStaticMarkup } from 'react-dom/server';
import { spring } from 'motion';
import { MotionConfig } from 'motion/react';
import { describe, expect, it, vi } from 'vitest';
import {
  JUICE_SPRINGS,
  JuiceProvider,
  SegmentedControl,
  Switch,
  ensureJuiceAgentBridge,
  notifyJuiceAgentNode,
  registerJuiceAgentNode,
  resolveJuiceSpring,
  useJuice,
  useJuiceMotion,
} from '../src/primitives.ts';
import { JuiceMotionProvider, JuiceSwap } from '../src/motion.tsx';

describe('Juice motion policy', () => {
  it('keeps the full bounce on free motion, independent of playback speed', () => {
    expect(resolveJuiceSpring()).toEqual({ type: 'spring', stiffness: 280, damping: 20, mass: 0.9 });
    expect(resolveJuiceSpring('bouncy', { speed: 2 })).toEqual({
      type: 'spring',
      stiffness: 1120,
      damping: 40,
      mass: 0.9,
    });
    expect(resolveJuiceSpring('instant', { bounded: true })).toEqual({ duration: 0 });
    expect(resolveJuiceSpring('snappy', { speed: NaN })).toEqual(JUICE_SPRINGS.snappy);
  });

  it('keeps a retargeted Day / Week / Month indicator inside both ends at every speed', () => {
    for (const speed of [0.5, 1, 2]) {
      for (const preset of ['bouncy', 'snappy', 'fluid', 'tactile'] as const) {
        const options = resolveJuiceSpring(preset, { speed, bounded: true });
        let position = 0;
        for (const target of [152, 0, 152, 76, 152, 0]) {
          const until = target === 76 ? 72 : 1200;
          const movement = spring({ ...options, keyframes: [position, target] });
          let min = Infinity,
            max = -Infinity;
          for (let t = 0; t <= until; t += 8) {
            position = Number(movement.next(t).value);
            min = Math.min(min, position);
            max = Math.max(max, position);
          }
          expect(min).toBeGreaterThanOrEqual(-0.001);
          expect(max).toBeLessThanOrEqual(152.001);
        }
        expect(position).toBeCloseTo(0, 0);
      }
    }
  });

  function Probe() {
    const { theme, fill } = useJuice();
    const { active, spring } = useJuiceMotion();
    return <output>{[theme, fill, active, JSON.stringify(spring())].join('|')}</output>;
  }

  it('inherits theme and fill and never re-enables a frozen ancestor', () => {
    const html = renderToStaticMarkup(
      <JuiceProvider theme="dark" fill="solid" animate={false}>
        <JuiceProvider animate>
          <Probe />
          <JuiceSwap state="done">Saved</JuiceSwap>
          <Switch name="alerts" form="preferences" required label="Alerts" defaultChecked />
          <SegmentedControl
            role="group"
            options={[
              { value: 'day', label: 'Day' },
              { value: 'month', label: 'Month' },
            ]}
          />
        </JuiceProvider>
      </JuiceProvider>,
    );
    expect(html.match(/class="juice-root"[^>]*data-animate="off"/g)).toHaveLength(2);
    expect(html).not.toContain('data-animate="on"');
    expect(html).toContain('dark|solid|false|{&quot;duration&quot;:0}');
    expect(html).toContain('Saved');
    expect(html).toContain('aria-pressed="true"');
    expect(html.match(/form="preferences"/g)).toHaveLength(2);
  });

  it('respects an always-reduced host even for an explicitly animated child', () => {
    const html = renderToStaticMarkup(
      <MotionConfig reducedMotion="always">
        <JuiceMotionProvider reducedMotion="never">
          <JuiceProvider>
            <Probe />
          </JuiceProvider>
        </JuiceMotionProvider>
      </MotionConfig>,
    );
    expect(html).toContain('data-animate="off"');
    expect(html).toContain('light|slab|false');
  });
});

describe('agent state', () => {
  it('notifies subscribers by id and keeps a replacement alive when an older view exits', () => {
    vi.stubGlobal('window', {});
    const host = ensureJuiceAgentBridge()!;
    const listen = vi.fn();
    const stop = host.subscribe!('period', listen);
    const old = registerJuiceAgentNode({
      id: 'period',
      type: 'Tabs',
      getState: () => ({ value: 'day' }),
      act: () => false,
    });
    const latest = registerJuiceAgentNode({
      id: 'period',
      type: 'Tabs',
      getState: () => ({ value: 'month' }),
      getActions: () => ['select'],
      act: (name) => name === 'select',
    });
    try {
      old();
      expect(host.query('period')).toEqual([{ id: 'period', type: 'Tabs', state: { value: 'month' } }]);
      expect(host.actions!('period')).toEqual(['select']);
      expect(host.act('period', 'select')).toBe(true);
      notifyJuiceAgentNode('another');
      expect(listen).toHaveBeenCalledTimes(2);
      notifyJuiceAgentNode('period');
      expect(listen).toHaveBeenCalledTimes(3);
      stop();
      latest();
      expect(host.act('period', 'select')).toBe(false);
      expect(listen).toHaveBeenCalledTimes(3);
    } finally {
      stop();
      old();
      latest();
      vi.unstubAllGlobals();
    }
  });
});
