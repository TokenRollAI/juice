/** Numeric snapping, duration arithmetic and wheel gestures. */
export type Range = { min: number; max: number; step: number; last: number };

type Part = 'number' | 'hours' | 'minutes';

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function clean(n: number) {
  return Number(n.toFixed(10));
}

export function rangeOf(min = 0, max = 100, step = 1): Range {
  min = finite(min) ? min : 0;
  max = Math.max(min, finite(max) ? max : 100);
  step = finite(step) && step >= 1e-10 ? step : 1;
  const size = Math.floor((max - min) / step + 1e-9);
  const last = Number.isSafeInteger(size) ? size : 0;
  return { min, max: clean(min + last * step), step, last };
}

export function durationRange(min = 0, max = 1439, minuteStep = 1) {
  const step = Number.isInteger(minuteStep) && minuteStep > 0 && 60 % minuteStep === 0 ? minuteStep : 1;
  const lower = Math.max(0, finite(min) ? Math.ceil(min) : 0);
  const upper = Math.max(lower, finite(max) ? Math.floor(max) : 1439);
  const first = Math.ceil(lower / step) * step;
  return first > upper ? rangeOf(lower, lower, step) : rangeOf(first, upper, step);
}

function valueAt(range: Range, index: number) {
  return clean(range.min + clamp(Math.round(index), 0, range.last) * range.step);
}

export function snap(range: Range, value: number) {
  return finite(value) ? valueAt(range, (value - range.min) / range.step) : range.min;
}

export type Column = {
  part: Part;
  range: Range;
  value: number;
  label: string;
  unit: string;
  disabled: boolean;
  format: (value: number) => string;
  onChange: (value: number) => void;
  preview?: number;
  onPreview?: (value?: number) => void;
  animate: boolean;
  rate: number;
  tick: () => void;
};

export function indexOfValue({ value, range }: Column, selected = value) {
  return Math.round((selected - range.min) / range.step);
}

export function fieldValue(part: Part, value: number) {
  return part === 'minutes' ? value % 60 : value;
}

export function fieldBounds({ part, value, range, preview }: Column) {
  if (part !== 'minutes') return [range.min, range.max] as const;
  const selected = preview ?? value;
  const base = selected - selected % 60;
  const low = Math.max(0, range.min - base);
  return [low, Math.max(low, Math.min(60 - range.step, range.max - base))] as const;
}

export function wheelRows(config: Column, position: number) {
  const center = Math.round(position);
  return [-2, -1, 0, 1, 2].map(offset => {
    const index = center + offset;
    const distance = index - position;
    const depth = Math.min(Math.abs(distance), 2);
    const angle = distance * .44;
    const y = Math.sin(angle) / Math.sin(.44);
    const text = index < 0 || index > config.range.last ? '' : config.format(valueAt(config.range, index));
    return {
      index, text,
      style: {
        transform: `translateY(${(y * 100).toFixed(3)}%) rotateX(${(-Math.sign(distance) * Math.max(0, depth - 1) * 34).toFixed(2)}deg)`,
        fontSize: `calc(var(--j-wheel-scale) * ${(1 - depth * .125).toFixed(3)})`,
        opacity: Math.max(0, 1 - depth * .35).toFixed(3),
      },
    };
  });
}

export function wheelActions(range: Range, read: () => number, change: (value: number) => void, disabled: boolean) {
  function setValue(value: unknown) {
    if (disabled || !finite(value) || value !== snap(range, value)) return false;
    if (read() !== value) change(value);
  }
  return {
    setValue,
    increment: () => setValue(clean(read() + range.step)),
    decrement: () => setValue(clean(read() - range.step)),
  };
}

export function columnLabel(part: 'hours' | 'minutes', amount: number, custom?: string) {
  return custom ?? (amount === 1 ? part.slice(0, -1) : part);
}

// Native wheel listeners must be non-passive only over the actual reel. Keeping
// the fractional position here also lets a second gesture pick up a moving reel.
export function connectWheel(root: HTMLElement, get: () => Column, paint: (index: number) => void) {
  const win = root.ownerDocument.defaultView!;
  const input = root.querySelector('input')!;
  const cancel = new win.AbortController();
  const listen = { signal: cancel.signal };
  let previous = get();
  let position = indexOfValue(previous);
  let target = position;
  let frame: number | undefined;
  let verify: number | undefined;
  let wheelTimer: number | undefined;
  let editing = false;
  let displayed: number | undefined;
  let drag: {
    id: number; x: number; y: number; from: number; pitch: number; moved: boolean;
    samples: { at: number; y: number }[];
  } | null = null;

  function draw(index: number) {
    const next = clamp(index, 0, get().range.last);
    if (next === position) return;
    position = next;
    paint(next);
  }
  function preview(index?: number) {
    const { range, onPreview } = get();
    if (!onPreview || cancel.signal.aborted) return;
    const next = index === undefined ? undefined : valueAt(range, index);
    if (next === displayed) return;
    displayed = next;
    onPreview(next);
  }
  function stop() {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    if (wheelTimer !== undefined) {
      win.clearTimeout(wheelTimer);
      preview();
    }
    frame = wheelTimer = undefined;
  }
  function settle(index: number) {
    stop();
    target = index;
    const { animate, rate } = get();
    if (!animate || Math.abs(index - position) < .001) { draw(index); return; }
    const from = position;
    const start = win.performance.now();
    function tick(now: number) {
      frame = undefined;
      // Critically damped motion, with zero inherited velocity on direction change.
      const t = Math.max(0, now - start) / 1000 * rate;
      const next = index + (from - index) * (1 + t) * Math.exp(-t);
      if (!get().animate || Math.abs(next - index) < .001) { draw(index); return; }
      draw(next);
      frame = win.requestAnimationFrame(tick);
    }
    frame = win.requestAnimationFrame(tick);
  }
  function pick(index: number) {
    const config = get();
    const next = clamp(Math.round(index), 0, config.range.last);
    const changed = next !== target;
    settle(next);
    if (!changed) return;
    config.tick();
    config.onChange(valueAt(config.range, next));
    // A controlled parent may decline an edit. Never leave the drum stranded
    // at a value the form did not accept.
    if (verify !== undefined) win.cancelAnimationFrame(verify);
    verify = win.requestAnimationFrame(() => {
      verify = undefined;
      const actual = indexOfValue(get());
      if (!drag && !editing && target !== actual) {
        input.value = String(fieldValue(get().part, get().value));
        settle(actual);
      }
    });
  }
  function beginEdit(first?: string) {
    if (get().disabled) return;
    stop();
    draw(target);
    editing = true;
    root.setAttribute('data-editing', 'true');
    const config = get();
    input.value = first ?? String(fieldValue(config.part, valueAt(config.range, target)));
    input.focus({ preventScroll: true });
    if (first === undefined) input.select();
    else input.setSelectionRange(first.length, first.length);
  }
  function endEdit(save: boolean) {
    if (!editing) return;
    editing = false;
    root.removeAttribute('data-editing');
    const config = get();
    const text = input.value.trim().replace(',', '.');
    input.value = String(fieldValue(config.part, config.value));
    input.removeAttribute('aria-invalid');
    if (!save || !text || !finite(Number(text))) return;
    // Minutes are one continuous scale. Typing 60, like stepping past 55,
    // carries to the next hour without ever displaying a 60-minute column.
    const raw = Number(text) + (config.part === 'minutes' ? config.value - config.value % 60 : 0);
    pick((raw - config.range.min) / config.range.step);
    input.value = String(fieldValue(config.part, valueAt(config.range, target)));
  }
  function release() {
    const held = drag;
    drag = null;
    if (held?.moved) preview();
    root.removeAttribute('data-dragging');
    if (held && root.hasPointerCapture?.(held.id)) root.releasePointerCapture(held.id);
  }
  function abortGesture() {
    if (!drag && wheelTimer === undefined) return;
    release();
    settle(indexOfValue(get()));
  }
  function pointerDown(e: PointerEvent) {
    if (get().disabled || !e.isPrimary || e.button !== 0 || drag || (editing && e.target === input)) return;
    if (e.cancelable) e.preventDefault();
    // A touch does not focus the next field automatically. Finish the sibling
    // draft before interpreting a tap or drag against this column.
    const other = root.ownerDocument.activeElement;
    if (other !== input && other?.matches('.j-wheel-entry')) (other as HTMLInputElement).blur();
    endEdit(true);
    stop();
    const pitch = input.getBoundingClientRect().height;
    if (!pitch) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: position, pitch, moved: false,
      samples: [{ at: e.timeStamp, y: e.clientY }] };
    root.setPointerCapture?.(e.pointerId);
    if (e.pointerType !== 'touch') input.focus({ preventScroll: true });
  }
  function pointerMove(e: PointerEvent) {
    const held = drag;
    if (!held || held.id !== e.pointerId) return;
    const dy = held.y - e.clientY;
    if (!held.moved) {
      if (Math.max(Math.abs(dy), Math.abs(e.clientX - held.x)) < 4) return;
      if (Math.abs(e.clientX - held.x) > Math.abs(dy)) { abortGesture(); return; }
      held.moved = true;
      root.setAttribute('data-dragging', 'true');
    }
    const raw = held.from + dy / held.pitch;
    draw(raw);
    preview(position);
    // Rebase at the bound so reversing even one pixel responds immediately.
    if (raw !== position) { held.y = e.clientY; held.from = position; }
    held.samples.push({ at: e.timeStamp, y: e.clientY });
    while (held.samples.length > 2 && held.samples[1]!.at < e.timeStamp - 85) held.samples.shift();
  }
  function pointerUp(e: PointerEvent) {
    const held = drag;
    if (!held || held.id !== e.pointerId) return;
    release();
    if (!held.moved) {
      const rect = root.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        settle(target);
        return;
      }
      const row = clamp(Math.round((e.clientY - rect.top - rect.height / 2) / held.pitch), -1, 1);
      if (row === 0) beginEdit();
      else pick(target + row);
      return;
    }
    const a = held.samples[0]!, b = held.samples[held.samples.length - 1]!;
    const velocity = (a.y - e.clientY) / Math.max(20, e.timeStamp - a.at) / held.pitch;
    const glide = !get().animate || e.timeStamp - b.at > 80 || Math.abs(a.y - b.y) < 9
      ? 0 : clamp(velocity * 110, -6, 6);
    pick(position + glide);
  }

  function wheel(e: WheelEvent) {
    if (get().disabled || editing || drag || e.ctrlKey || e.metaKey || e.altKey ||
      !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const direction = Math.sign(e.deltaY);
    const { range } = get();
    const anchor = wheelTimer === undefined ? target : position;
    if ((direction < 0 && anchor <= 0) || (direction > 0 && anchor >= range.last)) return;
    if (!e.cancelable) return;
    e.preventDefault();
    if (e.deltaMode !== 0 || Math.abs(e.deltaY) >= 64) {
      const jumps = e.deltaMode === 2 ? 5 : e.deltaMode === 1 ? 1 : clamp(Math.round(Math.abs(e.deltaY) / 100), 1, 4);
      pick(target + direction * jumps);
    } else {
      // Fine trackpad deltas accumulate as motion, not one step per event.
      if (wheelTimer !== undefined) win.clearTimeout(wheelTimer);
      else stop();
      const pitch = input.getBoundingClientRect().height || 44;
      draw(anchor + e.deltaY / pitch);
      preview(position);
      wheelTimer = win.setTimeout(() => pick(position), 100);
    }
  }
  function key(e: KeyboardEvent) {
    if (get().disabled || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') {
      if (editing || drag || wheelTimer !== undefined) {
        e.preventDefault();
        e.stopPropagation();
        endEdit(false);
        abortGesture();
      }
      return;
    }
    if (drag) return;
    if (e.key === 'Enter' || (!editing && (e.key === ' ' || e.key === 'F2'))) {
      e.preventDefault();
      if (!e.repeat) editing ? endEdit(true) : beginEdit();
      return;
    }
    if (!editing && e.key.length === 1 && /^[0-9+.,-]$/.test(e.key)) {
      e.preventDefault();
      beginEdit(e.key);
      return;
    }
    if (editing && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const forward = (e.key === 'ArrowRight') !== (win.getComputedStyle(root).direction === 'rtl');
      const neighbor = forward ? root.nextElementSibling : root.previousElementSibling;
      const other = neighbor?.querySelector('input');
      if (other) { e.preventDefault(); other.focus({ preventScroll: true }); }
      return;
    }
    const config = get();
    const [low, high] = fieldBounds(config);
    const base = config.part === 'minutes' ? config.value - config.value % 60 : 0;
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      pick((base + (e.key === 'Home' ? low : high) - config.range.min) / config.range.step);
    } else if (Object.hasOwn(steps, e.key)) {
      e.preventDefault();
      endEdit(true);
      pick(target + steps[e.key]!);
    }
  }

  root.addEventListener('pointerdown', pointerDown, listen);
  root.addEventListener('pointermove', pointerMove, listen);
  root.addEventListener('pointerup', pointerUp, listen);
  root.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) abortGesture(); }, listen);
  root.addEventListener('lostpointercapture', e => { if (drag?.id === e.pointerId) abortGesture(); }, listen);
  root.addEventListener('wheel', wheel, { ...listen, passive: false });
  input.addEventListener('keydown', key, listen);
  input.addEventListener('blur', () => endEdit(true), listen);
  input.addEventListener('input', () => {
    if (!editing) beginEdit(input.value);
    const text = input.value.trim().replace(',', '.');
    input.setAttribute('aria-invalid', String(!text || !finite(Number(text))));
  }, listen);
  input.addEventListener('click', e => { if (!e.detail && !editing) beginEdit(); }, listen);
  win.addEventListener('blur', abortGesture, listen);
  root.ownerDocument.addEventListener('visibilitychange', abortGesture, listen);
  return {
    // Vue patches a text input's value on every render, including a last animation
    // frame. Preserve the native editor's current string until it explicitly ends.
    get draft() { return editing ? input.value : undefined; },
    sync() {
      const config = get();
      const boundsChanged = config.range.min !== previous.range.min || config.range.max !== previous.range.max ||
        config.range.step !== previous.range.step;
      const valueChanged = config.value !== previous.value;
      const instant = !config.animate && previous.animate;
      const disable = config.disabled && !previous.disabled;
      const sameMinute = config.part === 'minutes' && valueChanged && config.value % 60 === previous.value % 60;
      const previewChanged = previous.preview !== config.preview;
      previous = config;
      if (!(boundsChanged || valueChanged || disable || instant)) {
        // Keep the other column in step across an hour boundary without
        // publishing an uncommitted gesture to the form or agent.
        if (previewChanged && !drag && wheelTimer === undefined) {
          if (config.preview === undefined) settle(indexOfValue(config));
          else { stop(); draw(indexOfValue(config, config.preview)); }
        }
        return;
      }
      const index = indexOfValue(config);
      input.value = String(fieldValue(config.part, config.value));
      if (drag && !drag.moved && !boundsChanged && !disable && valueChanged) {
        // The other column just committed on blur. Keep this first contact.
        stop();
        target = drag.from = index;
        draw(index);
        return;
      }
      release();
      endEdit(false);
      if (boundsChanged || sameMinute || disable || instant) { stop(); target = index; draw(index); }
      else if (target !== index || frame === undefined) settle(index);
    },
    dispose() {
      cancel.abort();
      stop();
      release();
      if (verify !== undefined) win.cancelAnimationFrame(verify);
    },
  };
}
