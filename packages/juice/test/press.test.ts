import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleJuicePress, observeJuicePress } from '../src/press.ts';

// Exercise both native and delegated paths against the same event. The host
// supplies its own clock and animation frames, as an embedded preview would.
function control(disabled = false) {
  const view = Object.assign(new EventTarget(), {
    performance,
    AbortController,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16),
    cancelAnimationFrame: clearTimeout,
  });
  const attributes = new Map<string, string>();
  const button = Object.assign(new EventTarget(), {
    ownerDocument: { defaultView: view },
    matches: (selector: string) => selector.includes('[data-motion-press]') || (disabled && selector.includes(':disabled')),
    closest: () => button,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  });
  for (const type of ['pointerdown', 'keydown', 'click']) {
    button.addEventListener(type, handleJuicePress);
  }
  function emit(type: string, values = {}, target: EventTarget = button) {
    const event = Object.assign(new Event(type, { cancelable: true }), {
      pointerId: 1, button: 0, isPrimary: true, detail: 0, ...values,
    });
    target.dispatchEvent(event);
    return event;
  }
  return {
    pressed: () => attributes.has('data-juice-press'),
    down: (values?: Record<string, unknown>) => emit('pointerdown', values),
    up: (id = 1) => emit('pointerup', { pointerId: id }, view),
    emit, view,
    element: button as unknown as HTMLElement,
  };
}

describe('contact feedback', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

  it('paints a quick tap without consuming or deferring the click', () => {
    const tap = control();
    const onClick = vi.fn();
    tap.element.addEventListener('click', onClick);
    const event = tap.down();
    const done = vi.fn();
    expect(observeJuicePress({ currentTarget: tap.element, nativeEvent: event }, done)).toBe(true);
    handleJuicePress({ nativeEvent: event });
    tap.up();
    const click = tap.emit('click', { detail: 1 });
    expect(onClick).toHaveBeenCalledOnce();
    expect(click.defaultPrevented).toBe(false);
    vi.advanceTimersByTime(84);
    expect(tap.pressed()).toBe(true);
    vi.advanceTimersByTime(30);
    expect(tap.pressed()).toBe(false);
    expect(done).toHaveBeenCalledOnce();
  });

  it('retargets rapid presses and ignores other pointers and non-primary clicks', () => {
    const tap = control();
    tap.down({ button: 2 });
    tap.down({ isPrimary: false });
    expect(tap.pressed()).toBe(false);
    tap.down();
    tap.up();
    vi.advanceTimersByTime(70);
    tap.down({ pointerId: 2 });
    tap.up(1);
    vi.advanceTimersByTime(150);
    expect(tap.pressed()).toBe(true);
    tap.up(2);
    vi.advanceTimersByTime(1);
    expect(tap.pressed()).toBe(false);
  });

  it('cancels immediately when scrolling, leaving the target or losing focus', () => {
    const tap = control();
    for (const type of ['pointercancel', 'pointerleave', 'lostpointercapture', 'blur']) {
      tap.down();
      tap.emit(type, {}, type === 'pointercancel' ? tap.view : tap.element);
      expect(tap.pressed()).toBe(false);
    }
  });

  it('honors keyboard activation, virtual clicks and disabled controls', () => {
    const tap = control();
    for (const detail of [{ key: 'a' }, { key: 'Enter', repeat: true }, { key: ' ', isComposing: true }]) {
      tap.emit('keydown', detail);
      expect(tap.pressed()).toBe(false);
    }
    tap.emit('keydown', { key: ' ' });
    tap.emit('keyup', { key: 'Enter' }, tap.view);
    vi.advanceTimersByTime(200);
    expect(tap.pressed()).toBe(true);
    tap.emit('keyup', { key: ' ' }, tap.view);
    tap.emit('click');
    vi.advanceTimersByTime(1);
    expect(tap.pressed()).toBe(false);
    tap.emit('click');
    expect(tap.pressed()).toBe(true);
    vi.advanceTimersByTime(120);
    expect(tap.pressed()).toBe(false);
    const inert = control(true);
    inert.down();
    inert.emit('click');
    expect(inert.pressed()).toBe(false);
  });
});
