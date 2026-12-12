import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRelease, describeRelease } from '../src/patterns/agent-model.ts';
import guide from '../src/patterns/agent.json';

afterEach(() => vi.useRealTimers());

describe('release note example', () => {
  it('replays the public guide without relying on a particular renderer', () => {
    vi.useFakeTimers();
    const session = createRelease();
    for (const step of guide.actions) {
      const act = session.actions[step.action as keyof typeof session.actions];
      expect(act(step.payload), step.label).toBe(true);
      vi.runOnlyPendingTimers();
      expect(describeRelease(session.read()).snapshot, step.label).toMatchObject(step.matches);
    }
    const { before, draft } = describeRelease(session.read());
    expect(before.title).toBe('December update');
    expect(draft.title).toBe('Find, share and export your notes');
  });

  it('retains both versions and protects an in-progress field while one link retries', () => {
    vi.useFakeTimers();
    const session = createRelease();
    const { actions, read, input } = session;
    expect(actions.select('all')).toBe(true);
    expect(actions.apply()).toBe(false);
    expect(actions.retry()).toBe(true);
    expect(actions.retry()).toBe(false);
    expect(actions.edit()).toBe(true);
    expect(input('title', '本地手稿')).toBe(true);
    expect(actions.change({ field: 'title', value: 'Automatic replacement' })).toBe(false);
    expect(actions.change({ field: 'summary', value: 'Corrected summary' })).toBe(true);
    expect(actions.select('highlights')).toBe(false);
    vi.runAllTimers();
    expect(read().editor).toEqual({ title: '本地手稿', summary: 'Corrected summary' });
    expect(actions.apply()).toBe(false);
    expect(actions.save()).toBe(true);
    expect(actions.select('highlights')).toBe(true);
    expect(describeRelease(read()).edited).toBe(false);
    expect(actions.select('all')).toBe(true);
    expect(actions.apply()).toBe(true);
    expect(actions.apply()).toBe(false);
    expect(actions.restore()).toBe(true);
    expect(actions.restore()).toBe(false);
    expect(describeRelease(read()).draft.title).toBe('本地手稿');
    expect(JSON.stringify(describeRelease(read()).snapshot)).not.toMatch(/本地手稿|Corrected summary/);
  });

  it('cancels stale work on reset and keeps in-flight checks across renderer handoffs', () => {
    vi.useFakeTimers();
    const { actions, read, reset, subscribe, dispose } = createRelease();
    const first = vi.fn();
    const stop = subscribe(first);
    actions.select('all');
    actions.retry();
    stop();
    const second = vi.fn();
    subscribe(second);
    vi.runAllTimers();
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledOnce();
    expect(read().link).toBe('verified');
    reset();
    actions.select('all');
    actions.retry();
    reset();
    vi.runAllTimers();
    expect(read()).toEqual(createRelease().read());
    actions.select('all');
    actions.retry();
    dispose();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('only exposes included sources and keeps bad edits local to the form', () => {
    const { actions, read, input } = createRelease();
    expect(actions.source(203)).toBe(false);
    expect(actions.source(184)).toBe(true);
    expect(actions.source('184')).toBe(false);
    actions.select('all');
    expect(read().source).toBeNull();
    expect(actions.source(203)).toBe(true);
    expect(actions.inspect(['review'])).toBe(false);
    expect(actions.inspect(['sources', 'sources'])).toBe(true);
    describeRelease(read()).snapshot.expanded.length = 0;
    expect(read().expanded).toEqual(['sources']);
    actions.edit();
    expect(actions.source(184)).toBe(false);
    expect(input('title', 'One\nTwo')).toBe(false);
    expect(input('summary', 'a'.repeat(501))).toBe(false);
    input('title', '  ');
    expect(actions.save()).toBe(false);
    expect(read().invalid).toBe('title');
    expect(actions.cancel()).toBe(true);
    expect(read().invalid).toBeNull();
    expect(describeRelease(read()).edited).toBe(false);
  });
});
