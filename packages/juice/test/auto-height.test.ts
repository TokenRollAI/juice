import { afterEach, expect, it, vi } from 'vitest';
import { observeContentHeight } from '../src/auto-height.ts';

afterEach(() => vi.unstubAllGlobals());

it('starts an interrupted editor transition at its visible height and drops hidden geometry', () => {
  let mutate!: () => void;
  let resize!: (width: number, height: number) => void;
  const disconnected = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    constructor(report: ResizeObserverCallback) {
      resize = (inlineSize, blockSize) => {
        const entry = { borderBoxSize: [{ inlineSize, blockSize }] } as unknown as ResizeObserverEntry;
        report([entry], this as unknown as ResizeObserver);
      };
    }
    observe() {}
    disconnect = disconnected;
  });
  vi.stubGlobal('MutationObserver', class {
    constructor(callback: () => void) { mutate = callback; }
    observe() {}
    disconnect = disconnected;
  });
  vi.stubGlobal('getComputedStyle', () => ({ height: '132.5px' }));
  const stop = vi.fn();
  const animate = vi.fn((_frames: Keyframe[]) => ({ playState: 'running', cancel: stop }));
  const body = { offsetWidth: 380, offsetHeight: 165, parentElement: { animate } };
  const dispose = observeContentHeight(body as unknown as HTMLElement, { immediate: true, clip: true });
  resize(380.25, 100);
  expect(animate).not.toHaveBeenCalled();
  mutate();
  resize(380.25, 165.125);
  expect(animate).toHaveBeenCalledOnce();
  expect(animate.mock.calls[0]?.[0].map(frame => frame.height)).toEqual(['100px', '165px']);
  body.offsetHeight = 110;
  mutate();
  expect(stop).toHaveBeenCalledOnce();
  expect(animate.mock.calls[1]?.[0].map(frame => frame.height)).toEqual(['132.5px', '110px']);
  resize(220, 205);
  resize(0, 0);
  resize(220, 178);
  expect(animate).toHaveBeenCalledTimes(2);
  dispose?.();
  expect(disconnected).toHaveBeenCalledTimes(2);
});

it('keeps the natural layout in hosts without element animation', () => {
  const body = { parentElement: {} } as unknown as HTMLElement;
  expect(observeContentHeight(body)).toBeUndefined();
});

it('accepts a font zoom immediately even if the available width stays unchanged', () => {
  let notify!: ResizeObserverCallback;
  vi.stubGlobal('ResizeObserver', class {
    constructor(report: ResizeObserverCallback) { notify = report; }
    observe() {}
    disconnect() {}
  });
  const type = { fontSize: '16px' };
  const animate = vi.fn();
  const body = {
    parentElement: { animate },
    ownerDocument: { documentElement: {}, defaultView: { getComputedStyle: () => type } },
  };
  const dispose = observeContentHeight(body as unknown as HTMLElement);
  const measure = (height: number) => notify(
    [{ borderBoxSize: [{ inlineSize: 260, blockSize: height }] } as unknown as ResizeObserverEntry],
    {} as ResizeObserver,
  );
  measure(182);
  type.fontSize = '20px';
  measure(228);
  expect(animate).not.toHaveBeenCalled();
  dispose?.();
});
