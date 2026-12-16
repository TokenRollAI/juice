import { describe, expect, it, vi } from 'vitest';
import { createToastState, type ToastStackProps } from '../toast-queue.ts';

const first = { id: 1, title: 'First', action: 'Undo' };
const second = { id: 2, title: 'Second', action: 'Undo' };
const last = { id: 3, title: 'Last', action: 'Undo' };

function queueFor(props: ToastStackProps) {
  return createToastState(() => props, vi.fn(), () => null, vi.fn());
}

describe('toast queue', () => {
  it('combines concurrent completions until the host commits its controlled list', async () => {
    const onItemsChange = vi.fn();
    const props = { items: [first, second, last], onAction: () => true, onItemsChange };
    const queue = queueFor(props);
    queue.act(last);
    queue.act(second);
    await Promise.resolve();

    expect(onItemsChange.mock.calls).toEqual([[[first, second]], [[first]]]);
    expect(queue.view(props).count).toBe(3);
    // An authoritative host can reorder or retain an item.
    props.items = [last, first];
    queue.sync();
    expect(queue.remove(first, 'dismiss')).toBe(true);
    expect(onItemsChange).toHaveBeenLastCalledWith([last]);
  });

  it('keeps the retry and its explanation mounted while the next attempt is pending', async () => {
    const onAction = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(false)
      .mockResolvedValueOnce('Restored');
    const props = { defaultItems: [first, second], onAction };
    const queue = queueFor(props);
    queue.act(first);
    await Promise.resolve();
    expect(queue.view(props).operation).toBe('failure');

    queue.setExpanded(true);
    expect(queue.act(first)).toBe(true);
    expect(queue.view(props).failed.has(first.id)).toBe(true);
    expect(queue.view(props).running.has(first.id)).toBe(true);
    expect(queue.act(first)).toBe(false);
    expect(queue.remove(first, 'swipe')).toBe(false);
    queue.setExpanded(false);
    expect(queue.view(props).receipt).toBe('');
    await Promise.resolve();
    expect(queue.view(props).operation).toBe('failure');

    queue.act(first);
    await Promise.resolve();
    expect(onAction).toHaveBeenCalledTimes(3);
    expect(queue.view(props)).toMatchObject({ count: 1, visible: [second], receipt: 'Restored' });
    expect(queue.view(props).failed.size).toBe(0);
  });

  it('ignores late replies when a removed ID is reused', async () => {
    const onDismiss = vi.fn();
    const props = { items: [first, second], onAction: () => true, onDismiss };
    const queue = queueFor(props);
    queue.act(first);
    const job = queue.view(props).running.get(first.id);
    props.items = [second];
    queue.sync();
    expect(job?.signal.aborted).toBe(true);
    props.items = [second, { ...first, title: 'Replacement' }];
    queue.sync();
    await Promise.resolve();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(queue.view(props).receipt).toBe('');
  });
});
