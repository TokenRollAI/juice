import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guardActionKey, handleJuicePress, observeJuiceContact, observeJuicePress, type JuiceContact } from '../src/press.ts';

// Exercise both native and delegated paths against the same event. The host
// supplies its own clock and animation frames, as an embedded preview would.
function control(disabled = false, press = handleJuicePress) {
  const view = Object.assign(new EventTarget(), {
    performance,
    AbortController,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16),
    cancelAnimationFrame: clearTimeout,
  });
  const attributes = new Map<string, string>();
  const measure = vi.fn(() => ({ left: 10, top: 20, width: 200, height: 100 }));
  const button = Object.assign(new EventTarget(), {
    ownerDocument: { defaultView: view },
    getBoundingClientRect: measure,
    matches: (selector: string) => selector.includes('[data-motion-press]') || (disabled && selector.includes(':disabled')),
    closest: (selector: string) => selector.includes('button') ? button : null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  });
  for (const type of ['pointerdown', 'keydown', 'click']) {
    button.addEventListener(type, press);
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
    emit, view, measure,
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

  it('shares one immutable sample per accepted pointer event and ends at visual rest', () => {
    const tap = control();
    const samples: JuiceContact[] = [];
    const pressed: boolean[] = [];
    const mirror = vi.fn();
    const rest = vi.fn();
    observeJuiceContact(tap.element, sample => {
      pressed.push(tap.pressed());
      samples.push(sample);
    });
    observeJuiceContact(tap.element, mirror);
    const down = tap.down({ pointerType: 'pen', clientX: 60, clientY: 95, pressure: 0.7 });
    handleJuicePress({ nativeEvent: down });
    observeJuicePress({ nativeEvent: down, currentTarget: tap.element }, rest);
    tap.emit('pointermove', { pointerId: 2 }, tap.view);
    tap.emit('pointermove', { clientX: 220, clientY: -5, pressure: 1.2 }, tap.view);
    tap.up();
    tap.emit('lostpointercapture');
    tap.emit('pointermove', {}, tap.view);
    tap.emit('click', { detail: 1 });
    vi.advanceTimersByTime(103);
    expect(samples).toEqual([
      { phase: 'start', source: 'pen', x: 0.25, y: 0.75, pressure: 0.7 },
      { phase: 'move', source: 'pen', x: 1, y: 0, pressure: 1 },
    ]);
    expect(rest).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(samples[2]).toEqual({ phase: 'end', source: 'pen', x: 1, y: 0, pressure: 0 });
    expect(pressed).toEqual([true, true, false]);
    expect(samples.every(Object.isFrozen)).toBe(true);
    expect(mirror.mock.calls.map(([sample]) => sample)).toEqual(samples);
    expect(tap.measure).toHaveBeenCalledTimes(2);
    expect(rest).toHaveBeenCalledOnce();
  });

  it('does no measurement or move tracking without live subscribers for this press', () => {
    const tap = control();
    const add = vi.spyOn(tap.view, 'addEventListener');
    const remove = vi.spyOn(tap.view, 'removeEventListener');
    const moves = () => add.mock.calls.filter(([name]) => name === 'pointermove');
    tap.down();
    tap.up();
    vi.runAllTimers();
    const fn = vi.fn();
    const first = observeJuiceContact(tap.element, fn);
    const second = observeJuiceContact(tap.element, fn);
    expect(moves()).toHaveLength(0);
    expect(tap.measure).not.toHaveBeenCalled();
    tap.down();
    expect(moves()).toHaveLength(1);
    expect(fn).toHaveBeenCalledTimes(2);
    first();
    first();
    tap.emit('pointermove', {}, tap.view);
    expect(fn).toHaveBeenCalledTimes(3);
    const late = vi.fn();
    const stop = observeJuiceContact(tap.element, late);
    second();
    expect(remove.mock.calls.some(([name]) => name === 'pointermove')).toBe(true);
    tap.emit('pointermove', {}, tap.view);
    expect(tap.pressed()).toBe(true);
    tap.up();
    vi.runAllTimers();
    expect(late).not.toHaveBeenCalled();
    expect(tap.measure).toHaveBeenCalledTimes(2);
    tap.down();
    expect(late).toHaveBeenCalledOnce();
    stop();
    tap.up();
    vi.runAllTimers();
    tap.down();
    tap.up();
    vi.runAllTimers();
    expect(moves()).toHaveLength(2);
    expect(tap.measure).toHaveBeenCalledTimes(3);
  });

  it('observing alone never opts a plain button into pressing or binds another down handler', () => {
    const tap = control(false, () => {});
    const add = vi.spyOn(tap.element, 'addEventListener');
    vi.spyOn(tap.element, 'matches').mockReturnValue(false);
    const fn = vi.fn();
    observeJuiceContact(tap.element, fn);
    expect(add).not.toHaveBeenCalled();
    tap.down();
    tap.emit('click');
    expect(fn).not.toHaveBeenCalled();
    tap.element.addEventListener('pointerdown', handleJuicePress);
    // Node's EventTarget can leave currentTarget null inside the handler.
    const down = Object.assign(new Event('pointerdown'), { isPrimary: true, button: 0, pointerId: 1 });
    Object.defineProperty(down, 'currentTarget', { value: tap.element });
    tap.element.dispatchEvent(down);
    tap.up();
    vi.runAllTimers();
    expect(fn.mock.calls.map(([sample]) => sample.phase)).toEqual(['start', 'end']);
  });

  it('cancels a decision on Escape while Space is still held', () => {
    const tap = control();
    const events: string[] = [];
    tap.element.addEventListener('keydown', guardActionKey);
    observeJuiceContact(tap.element, ({ phase }) => events.push(phase));
    tap.emit('keydown', { key: ' ' });
    expect(tap.pressed()).toBe(true);
    tap.emit('keydown', { key: 'Escape' });
    expect(tap.pressed()).toBe(false);
    expect(events).toEqual(['start', 'cancel']);
    expect(tap.emit('keyup', { key: ' ' }).defaultPrevented).toBe(true);
    tap.emit('keyup', { key: ' ' }, tap.view);
    vi.runAllTimers();
    expect(events).toEqual(['start', 'cancel']);
    expect(tap.emit('keyup', { key: ' ' }).defaultPrevented).toBe(false);
  });

  it('ignores rejected input and reports one centered contact for keyboard or virtual activation', () => {
    const tap = control();
    const disabled = control(true);
    const fn = vi.fn();
    observeJuiceContact(tap.element, fn);
    observeJuiceContact(disabled.element, fn);
    disabled.down();
    disabled.emit('click');
    tap.down({ button: 1 });
    tap.down({ isPrimary: false });
    tap.emit('keydown', { key: 'Enter', ctrlKey: true });
    const prevented = new Event('keydown', { cancelable: true });
    prevented.preventDefault();
    tap.element.dispatchEvent(Object.assign(prevented, { key: 'Enter' }));
    tap.emit('click', { detail: 1 });
    expect(fn).not.toHaveBeenCalled();
    for (const key of [' ', 'Enter']) {
      tap.emit('keydown', { key });
      tap.emit('keydown', { key, repeat: true });
      if (key === 'Enter') tap.emit('click');
      vi.advanceTimersByTime(250);
      expect(fn).toHaveBeenCalledOnce();
      tap.emit('keyup', { key }, tap.view);
      if (key === ' ') tap.emit('click');
      vi.runAllTimers();
      expect(fn.mock.calls).toEqual([
        [{ phase: 'start', source: 'keyboard', x: 0.5, y: 0.5, pressure: 0.5 }],
        [{ phase: 'end', source: 'keyboard', x: 0.5, y: 0.5, pressure: 0 }],
      ]);
      fn.mockClear();
    }
    tap.emit('click', { clientX: 10, clientY: 20 });
    vi.runAllTimers();
    expect(fn.mock.calls).toEqual([
      [{ phase: 'start', source: 'virtual', x: 0.5, y: 0.5, pressure: 0.5 }],
      [{ phase: 'end', source: 'virtual', x: 0.5, y: 0.5, pressure: 0 }],
    ]);
    expect(tap.measure).not.toHaveBeenCalled();
    expect(disabled.measure).not.toHaveBeenCalled();
  });

  it('cancels the matching contact once and drops stale frames and timers on replacement', () => {
    const tap = control();
    const events: string[] = [];
    observeJuiceContact(tap.element, ({ source, phase }) => events.push(source + ':' + phase));
    for (const reason of ['pointercancel', 'pointerleave', 'lostpointercapture', 'blur', 'window-blur']) {
      const rest = vi.fn();
      const down = tap.down({ pointerType: 'touch' });
      observeJuicePress({ nativeEvent: down, currentTarget: tap.element }, rest);
      tap.emit('pointercancel', { pointerId: 2 }, tap.view);
      tap.emit(reason === 'window-blur' ? 'blur' : reason, {},
        reason === 'pointercancel' || reason === 'window-blur' ? tap.view : tap.element);
      tap.up();
      tap.emit('pointermove', {}, tap.view);
      vi.runAllTimers();
      expect(events.splice(0)).toEqual(['touch:start', 'touch:cancel']);
      expect(rest).toHaveBeenCalledOnce();
    }
    tap.down();
    tap.up();
    tap.down();
    tap.up();
    vi.advanceTimersByTime(70);
    tap.down({ pointerId: 2 });
    vi.advanceTimersByTime(200);
    expect(tap.pressed()).toBe(true);
    tap.up(2);
    vi.runAllTimers();
    expect(events).toEqual(['mouse:start', 'mouse:cancel', 'mouse:start', 'mouse:cancel', 'mouse:start', 'mouse:end']);
  });

  it('keeps notification order when a listener blurs or starts another press synchronously', () => {
    const tap = control();
    const events: string[] = [];
    observeJuiceContact(tap.element, ({ phase, source }) => {
      if (source === 'mouse' && phase === 'start') tap.emit('blur');
      if (source === 'touch' && phase === 'cancel') tap.down({ pointerType: 'pen', pointerId: 3 });
    });
    observeJuiceContact(tap.element, sample => events.push(sample.source + ':' + sample.phase));
    tap.down();
    expect(events.splice(0)).toEqual(['mouse:start', 'mouse:cancel']);
    tap.down({ pointerType: 'touch' });
    tap.down({ pointerId: 2 });
    tap.up(2);
    vi.runAllTimers();
    expect(tap.pressed()).toBe(true);
    tap.up(3);
    vi.runAllTimers();
    expect(events).toEqual(['touch:start', 'touch:cancel', 'pen:start', 'pen:end']);
  });

  it('keeps bad geometry and a throwing observer from disrupting clicks or recovery', () => {
    const tap = control();
    tap.measure.mockReturnValue({ left: 10, top: 20, width: 0, height: 0 });
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    const rest = vi.fn(), other = vi.fn(), click = vi.fn();
    tap.element.addEventListener('click', click);
    try {
      observeJuiceContact(tap.element, () => { throw new Error('observer'); });
      observeJuiceContact(tap.element, other);
      const down = tap.down({ pointerType: 'mouse', clientX: 10, clientY: 100, pressure: -1 });
      observeJuicePress({ nativeEvent: down, currentTarget: tap.element }, rest);
      tap.up();
      expect(tap.emit('click', { detail: 1 }).defaultPrevented).toBe(false);
      vi.runAllTimers();
      expect(other).toHaveBeenNthCalledWith(1, { phase: 'start', source: 'mouse', x: 0.5, y: 0.5, pressure: 0 });
      expect(other).toHaveBeenCalledTimes(2);
      expect(report).toHaveBeenCalledTimes(2);
      expect(click).toHaveBeenCalledOnce();
      expect(rest).toHaveBeenCalledOnce();
      expect(tap.pressed()).toBe(false);
    } finally {
      report.mockRestore();
    }
  });

  it('shares observers and event deduplication across independent adapter bundles', async () => {
    vi.stubGlobal('window', {});
    try {
      vi.resetModules();
      const react = await import('../src/press.ts');
      vi.resetModules();
      const vue = await import('../src/press.ts');
      expect(react.handleJuicePress).not.toBe(vue.handleJuicePress);
      const tap = control(false, vue.handleJuicePress);
      const parent = control();
      const childListener = vi.fn(), parentListener = vi.fn();
      react.observeJuiceContact(tap.element, childListener);
      react.observeJuiceContact(parent.element, parentListener);
      const event = tap.down();
      react.handleJuicePress({ nativeEvent: event });
      tap.up();
      vi.runAllTimers();
      expect(childListener.mock.calls.map(([sample]) => sample.phase)).toEqual(['start', 'end']);
      expect(parentListener).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });
});
