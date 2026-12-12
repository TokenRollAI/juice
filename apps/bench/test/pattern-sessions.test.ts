import { afterEach, describe, expect, it, vi } from 'vitest';
import index from '../src/pattern-index.json';
import { createPatternSessions } from '../src/pattern-sessions.ts';

afterEach(() => vi.useRealTimers());

describe('playground sessions', () => {
  it('has an isolated, initially idle model for every public workflow', () => {
    vi.useFakeTimers();
    const first = createPatternSessions();
    const second = createPatternSessions();
    expect(Object.keys(first.models).sort()).toEqual(index.map((item) => item.id).sort());
    for (const { id } of index) {
      expect(first.forPattern(id)).not.toBe(second.forPattern(id));
      const a = first.forPattern(id).read();
      const b = second.forPattern(id).read();
      // The chart view includes a formatter bound to the current date range.
      expect('snapshot' in a ? a.snapshot : a, id).toEqual('snapshot' in b ? b.snapshot : b);
    }
    expect(vi.getTimerCount()).toBe(0);
    first.dispose();
    second.dispose();
  });

  it('resets only the requested scene and cancels outstanding work on page close', () => {
    vi.useFakeTimers();
    const page = createPatternSessions();
    const { settings, agent, inbox } = page.models;
    settings.edit({ name: 'Temporary name' });
    settings.actions.save();
    agent.actions.select('all');
    agent.actions.retry();
    inbox.actions.receive();
    agent.reset();
    vi.runAllTimers();
    expect(agent.read().link).toBe('failed');
    expect(settings.read().saved.name).toBe('Temporary name');
    expect(inbox.read().items[0]?.id).toBe('draft-1');

    settings.edit({ address: 'second-save' });
    settings.actions.save();
    agent.actions.select('all');
    agent.actions.retry();
    expect(vi.getTimerCount()).toBe(2);
    page.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
