import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { ChangeReview, type ReviewChange } from '../src/patterns.ts';
import {
  ensureJuiceAgentBridge,
  notifyJuiceAgentNode,
  registerJuiceAgentNode,
  unregisterJuiceAgentNode,
} from '../src/bridge.ts';

describe('ChangeReview', () => {
  const changes: ReviewChange[] = [
    { id: 'title', label: 'Title', before: 'Draft', after: 'Release notes' },
    {
      id: 'access',
      label: 'Access',
      before: 'Private',
      after: 'Team',
      disabled: true,
      note: 'Only a workspace owner can change access.',
    },
  ];

  it('counts only known editable fields and connects each choice to its comparison', () => {
    const onApply = vi.fn();
    const html = renderToStaticMarkup(
      <ChangeReview
        label="Review edits"
        changes={changes}
        onApply={onApply}
        defaultSelected={['title', 'title', 'access', 'unavailable']}
      />,
    );
    expect(html).toContain('1 of 1 selected');
    expect(html.match(/role="checkbox"/g)).toHaveLength(2);
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    for (const [, id] of html.matchAll(/aria-describedby="([^"]+)"/g)) expect(html).toContain('id="' + id + '"');
    expect(html).toContain('Only a workspace owner');
    expect(onApply).not.toHaveBeenCalled();
  });

  it('shows a retryable error and exposes undo only if the host can restore the draft', () => {
    const base = { label: 'Review', changes, onApply: vi.fn(), selected: ['title'] };
    const error = renderToStaticMarkup(<ChangeReview {...base} status="error" error="Try again" />);
    expect(error).toContain('role="alert"');
    expect(error).toContain('aria-checked="true"');
    expect(renderToStaticMarkup(<ChangeReview {...base} status="applied" />)).not.toContain('Undo');
    expect(
      renderToStaticMarkup(<ChangeReview {...base} status="applied" onUndo={vi.fn()} labels={{ undo: '撤销' }} />),
    ).toContain('撤销');
    expect(renderToStaticMarkup(<ChangeReview {...base} changes={[]} />)).toContain('No changes to review');
  });
});

describe('verified agent actions', () => {
  const id = 'test-workspace';
  function mount() {
    vi.stubGlobal('window', {});
    let state: Record<string, unknown> = { status: 'dirty' };
    const act = vi.fn((name: string) => name === 'save');
    const remove = registerJuiceAgentNode({ id, type: 'Settings', act, getState: () => state });
    return {
      act,
      remove,
      bridge: ensureJuiceAgentBridge()!,
      commit(next: Record<string, unknown>) {
        state = next;
        notifyJuiceAgentNode(id);
      },
    };
  }
  afterEach(() => {
    unregisterJuiceAgentNode(id);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('acts once and waits for the expected fields, including nested values and ordered arrays', async () => {
    const { bridge, act, commit } = mount();
    const result = bridge.run!(id, {
      action: 'save',
      matches: { status: 'saved', fields: ['a', 'b'], summary: { changed: 2, errors: 0 } },
    });
    commit({ status: 'saving' });
    commit({ status: 'saved', fields: ['b', 'a'], summary: { changed: 2, errors: 0 } });
    commit({ status: 'saved', fields: ['a', 'b'], summary: { errors: 0, changed: 2 }, extra: true });
    await expect(result).resolves.toBe('verified');
    expect(act).toHaveBeenCalledTimes(1);
  });
  it('distinguishes rejection, timeout, cancellation and replacement with the same ID', async () => {
    vi.useFakeTimers();
    const { bridge, act } = mount();
    const step = { action: 'save', matches: { status: 'saved' } };
    await expect(bridge.run!(id, { ...step, matches: {} })).resolves.toBe('rejected');
    expect(act).not.toHaveBeenCalled();
    await expect(bridge.run!(id, { ...step, action: 'unknown' })).resolves.toBe('rejected');
    const wait = bridge.run!(id, step, { timeout: 15 });
    await vi.advanceTimersByTimeAsync(16);
    await expect(wait).resolves.toBe('timeout');
    const cancel = new AbortController();
    const pending = bridge.run!(id, step, { signal: cancel.signal });
    cancel.abort();
    await expect(pending).resolves.toBe('aborted');
    const late = bridge.run!(id, step);
    registerJuiceAgentNode({ id, type: 'Settings', act: () => true, getState: () => ({ status: 'saved' }) });
    await expect(late).resolves.toBe('unmounted');
    expect(vi.getTimerCount()).toBe(0);
  });
});
