import { expect, it, vi } from 'vitest';

// Import the actual package builds. Workspace sources normally share a module
// cache, which would mask duplicate listeners or disconnected agent registries.
it('shares the browser bridge, sound preference and press handling across independent builds', async () => {
  vi.stubGlobal('window', {});
  try {
    const reactCore = await import('../../juice/dist/core.js');
    const vueCore = await import('../dist/internal/core.js');
    const bridge = reactCore.ensureJuiceAgentBridge()!;
    expect(vueCore.ensureJuiceAgentBridge()).toBe(bridge);

    const listener = vi.fn();
    const stop = bridge.subscribe!('period', listener);
    let value = 'day';
    const release = vueCore.registerJuiceAgentNode({
      id: 'period',
      type: 'SegmentedControl',
      getState: () => ({ value }),
      act: (name) => {
        if (name !== 'advance') return false;
        value = 'week';
        vueCore.notifyJuiceAgentNode('period');
        return true;
      },
    });
    expect(await bridge.run!('period', { action: 'advance', matches: { value: 'week' } })).toBe('verified');
    release();
    expect(bridge.query('period')).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(3);
    stop();

    const change = vi.fn();
    const unsubscribe = vueCore.subscribeJuiceSound(change);
    reactCore.setJuiceSoundEnabled(true);
    expect(vueCore.isJuiceSoundEnabled()).toBe(true);
    vueCore.setJuiceSoundEnabled(false);
    expect(reactCore.isJuiceSoundEnabled()).toBe(false);
    expect(change).toHaveBeenCalledTimes(2);
    unsubscribe();

    const view = Object.assign(new EventTarget(), { AbortController, performance, clearTimeout });
    const button = Object.assign(new EventTarget(), {
      ownerDocument: { defaultView: view },
      closest: () => button,
      matches: (selector: string) => selector.includes('[data-juice-pressable]'),
      setAttribute: vi.fn(),
      removeAttribute: vi.fn(),
    });
    const press = Object.assign(new Event('pointerdown'), { pointerId: 1, button: 0, isPrimary: true });
    button.addEventListener('pointerdown', reactCore.handleJuicePress);
    button.addEventListener('pointerdown', vueCore.handleJuicePress);
    button.dispatchEvent(press);
    expect(button.setAttribute).toHaveBeenCalledTimes(1);
    view.dispatchEvent(new Event('blur'));
    expect(button.removeAttribute).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});
