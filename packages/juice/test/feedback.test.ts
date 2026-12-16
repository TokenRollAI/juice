import { describe, expect, it, vi } from 'vitest';
import { createTransferActions, progressFeedback, returnActionFocus, syncProgress, transferFeedback, type TransferStage } from '../src/feedback.ts';

describe('Feedback across renderers', () => {
  it('hands focus back before removing Cancel and leaves unrelated focus alone', () => {
    const root = { activeElement: {} };
    const cancel = { getRootNode: () => root } as unknown as HTMLElement;
    const focus = vi.fn(() => { root.activeElement = action; });
    const action = { focus } as unknown as HTMLElement;
    const update = vi.fn();
    const { keyDown, actions } = createTransferActions(
      () => ({ stage: 'confirming', controlled: false, update, playSound: vi.fn() }),
      () => returnActionFocus(cancel, action),
    );
    root.activeElement = cancel;
    keyDown({ key: 'Escape', repeat: false, preventDefault: vi.fn(), stopPropagation: vi.fn() });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(focus).toHaveBeenCalledBefore(update);
    expect(update).toHaveBeenCalledWith('idle');
    root.activeElement = { other: true };
    actions.reset();
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('distinguishes unknown work, zero, a full bar and completion', () => {
    expect(progressFeedback('pending', null).fill).toBeUndefined();
    expect(progressFeedback('pending', NaN).fill).toBeUndefined();
    expect(progressFeedback('pending', 0).fill).toBe(0);
    expect(progressFeedback('pending', 100)).toMatchObject({ pending: true, success: false, fill: 1 });
    expect(progressFeedback('success', 82)).toMatchObject({ pending: false, success: true, fill: 1 });
  });

  it('leaves a controlled outcome to the owner and returns a rejection to review', () => {
    vi.useFakeTimers();
    try {
      let stage: TransferStage = 'idle';
      const update = vi.fn((next: TransferStage) => { stage = next; });
      const { actions } = createTransferActions(() => ({ stage, controlled: true, update, playSound: vi.fn() }));
      actions.press();
      expect(transferFeedback(stage, 12345.5).label).toBe('Confirm $12,345.50');
      actions.press();
      expect(actions.press()).toBe(false);
      expect(actions.setStage(['success'])).toBe(false);
      vi.runAllTimers();
      expect(stage).toBe('pending');
      expect(update).toHaveBeenCalledTimes(2);
      stage = 'error';
      actions.press();
      expect(stage).toBe('confirming');
    } finally {
      vi.useRealTimers();
    }
  });

  it('treats a double click or a burst of taps as one request to review', () => {
    let stage: TransferStage = 'idle';
    const update = vi.fn((next: TransferStage) => { stage = next; });
    const playSound = vi.fn();
    const { activate, actions } = createTransferActions(() => ({ stage, controlled: true, update, playSound }));
    activate({ detail: 1, timeStamp: 40 });
    expect(activate({ detail: 1, timeStamp: 208 })).toBe(false);
    expect(activate({ detail: 2, pointerType: 'mouse', timeStamp: 292 })).toBe(false);
    expect(stage).toBe('confirming');
    expect(update).toHaveBeenCalledTimes(1);
    expect(playSound).toHaveBeenCalledTimes(1);
    activate({ detail: 2, pointerType: 'touch', timeStamp: 445 });
    expect(stage).toBe('pending');
    actions.setStage('error');
    activate({ detail: 1, timeStamp: 610 });
    activate({ detail: 0, timeStamp: 620 });
    expect(stage).toBe('pending');
  });
});

it('clears a completed measurement before a new run starts moving forward', () => {
  const toggleAttribute = vi.fn();
  const fill = { toggleAttribute } as unknown as HTMLElement;
  syncProgress(fill, 100);
  syncProgress(fill, 0);
  expect(toggleAttribute).toHaveBeenCalledWith('data-restart', true);
  toggleAttribute.mockClear();
  syncProgress(fill, 1);
  expect(toggleAttribute).toHaveBeenCalledWith('data-restart', false);
  expect(toggleAttribute).toHaveBeenCalledWith('data-streaming', true);
  toggleAttribute.mockClear();
  syncProgress(fill, 0);
  expect(toggleAttribute).not.toHaveBeenCalledWith('data-restart', true);
});

it('uses continuous progress only for a stream of small forward changes', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const toggleAttribute = vi.fn();
  const fill = { toggleAttribute } as unknown as HTMLElement;
  try {
    for (const [time, value, stream] of [
      [0, 0, false], [100, 2, true], [200, 4, true], [280, 55, false],
      [380, 0, false], [470, null, false], [570, 2, false], [850, 3, false],
    ] as const) {
      clock.mockReturnValue(time);
      syncProgress(fill, value);
      expect(toggleAttribute).toHaveBeenLastCalledWith('data-streaming', stream);
    }
  } finally { clock.mockRestore(); }
});

it('distinguishes a missing amount from zero on every activation path', () => {
  const update = vi.fn();
  const playSound = vi.fn();
  for (const amount of [NaN, Infinity, -Infinity]) {
    for (const stage of ['idle', 'error', 'confirming'] as const) {
      expect(transferFeedback(stage, amount)).toMatchObject({ unavailable: true, label: 'Amount unavailable' });
      const { actions } = createTransferActions(() => ({ stage, amount, controlled: false, update, playSound }));
      expect(actions.press()).toBe(false);
    }
  }
  expect(update).not.toHaveBeenCalled();
  expect(playSound).not.toHaveBeenCalled();
  expect(transferFeedback('confirming', 0)).toMatchObject({ unavailable: false, label: 'Confirm $0.00' });
});
