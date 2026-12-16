import { juiceTiming } from './motion-tokens.ts';

// A tap may begin and end between two paints. Hold only the visual contact
// through that gap. The browser owns clicks, focus, capture and form submission.
const contactMs = juiceTiming.minPress;
const attribute = 'data-juice-press';

/**
 * Fractions of the hit area measured from its physical top left. Keyboard and
 * virtual presses start at the center with pressure 0.5. End and cancel keep
 * the last position and drop pressure to zero.
 */
export type JuiceContact = Readonly<{
  phase: 'start' | 'move' | 'end' | 'cancel';
  source: 'mouse' | 'pen' | 'touch' | 'keyboard' | 'virtual';
  x: number;
  y: number;
  pressure: number;
}>;

type Listener = (contact: JuiceContact) => void;
type Observers = ReturnType<typeof createObservers>;
type Contact = {
  cancel: () => void;
  onRest?: () => void;
  onFinish?: (phase: 'end' | 'cancel') => void;
  detach?: (listener: Listener) => void;
};

// A Vue island can sit inside a React press scope. Handle a native event once,
// even if the application bundled both adapters independently.
const pressKey = Symbol.for('@tokenroll/juice/press-v1');
type PressState = {
  contacts: WeakMap<HTMLElement, Contact>;
  seen: WeakSet<Event>;
  observers?: WeakMap<HTMLElement, Observers>;
};
const scope: { [pressKey]?: PressState } =
  typeof window === 'undefined' ? {} : (window as Window & { [pressKey]?: PressState });
const state: PressState = (scope[pressKey] ??= {
  contacts: new WeakMap<HTMLElement, Contact>(),
  seen: new WeakSet<Event>(),
});
const { contacts, seen } = state;
type PressInput = Event | { nativeEvent: Event };

/** Observe the next and subsequent Juice presses on this element. Returns an unsubscribe function. */
export function observeJuiceContact(element: HTMLElement, listener: Listener): () => void {
  const observers = state.observers ??= new WeakMap<HTMLElement, Observers>();
  const group = observers.get(element) ?? createObservers(element);
  observers.set(element, group);
  // Each registration owns its lifetime, even when two callers share a callback.
  const notify: Listener = sample => listener(sample);
  group.listeners.add(notify);
  return () => {
    if (!group.listeners.delete(notify)) return;
    if (!group.listeners.size) observers.delete(element);
    contacts.get(element)?.detach?.(notify);
  };
}

function unit(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.5;
}

// Keeping the sampler on the subscription lets unused observation code tree-shake away.
function createObservers(button: HTMLElement) {
  const listeners = new Set<Listener>();
  const pending: { active: Set<Listener>; sample: JuiceContact }[] = [];

  function publish(active: Set<Listener>, sample: JuiceContact) {
    // A listener can synchronously blur the button. Deliver start to everyone before cancel.
    pending.push({ active, sample: Object.freeze(sample) });
    if (pending.length > 1) return;
    for (const entry of pending) {
      for (const listener of entry.active) {
        if (!listeners.has(listener)) continue;
        try {
          listener(entry.sample);
        } catch (error) {
          console.error('Juice contact listener failed', error);
        }
      }
    }
    pending.length = 0;
  }

  function start(contact: Contact, pointer: PointerEvent | undefined, keyboard: boolean, signal: AbortSignal) {
    const view = button.ownerDocument.defaultView!;
    const active = new Set(listeners);
    const type = pointer?.pointerType;
    const source = pointer ? (type === 'touch' || type === 'pen' ? type : 'mouse') : keyboard ? 'keyboard' : 'virtual';
    let x = 0.5, y = 0.5;
    function emit(phase: JuiceContact['phase'], event?: PointerEvent) {
      if (!active.size) return;
      if (event) {
        const rect = button.getBoundingClientRect();
        x = unit((event.clientX - rect.left) / rect.width);
        y = unit((event.clientY - rect.top) / rect.height);
      }
      const pressure = event ? unit(event.pressure) : phase === 'start' ? 0.5 : 0;
      publish(active, { phase, source, x, y, pressure });
    }
    const move = (event: PointerEvent) => {
      if (event.pointerId === pointer?.pointerId) emit('move', event);
    };
    if (pointer) view.addEventListener('pointermove', move, { signal, capture: true, passive: true });
    contact.detach = listener => {
      if (active.delete(listener) && !active.size && pointer) view.removeEventListener('pointermove', move, { capture: true });
    };
    contact.onFinish = phase => emit(phase);
    emit('start', pointer);
  }
  return { listeners, start };
}

/** A held key can activate a decision only once. Escape disarms Space
 * before the browser synthesizes its click on keyup. */
export function guardActionKey(event: KeyboardEvent) {
  if (event.defaultPrevented || (event.key !== ' ' && event.key !== 'Enter')) return;
  if (event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) {
    event.preventDefault();
    return;
  }
  if (event.key !== ' ' || !event.target) return;
  const target = event.target as HTMLElement;
  const view = target.ownerDocument.defaultView;
  if (!view) return;
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  const stop = () => controller.abort();
  const contact = contacts.get(target);
  let escaped = false;
  target.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    escaped = true;
    // Clear the visual press now. Keyup only disarms the native click.
    contact?.cancel();
  }, options);
  target.addEventListener('keyup', e => {
    if (e.key !== ' ') return;
    if (escaped) e.preventDefault();
    stop();
  }, options);
  target.addEventListener('blur', stop, options);
  view.addEventListener('blur', stop, { signal: controller.signal });
}

export const pressEvents = {
  onPointerDownCapture: handleJuicePress,
  onKeyDownCapture: handleJuicePress,
  onClickCapture: handleJuicePress,
};

/** Shared by native events in Vue and delegated events in React. */
export function handleJuicePress(input: PressInput) {
  const event = 'nativeEvent' in input ? input.nativeEvent : input;
  if (seen.has(event) || event.defaultPrevented) return;
  const origin = event.target as Element | null;
  const button = origin?.closest?.<HTMLElement>('button, a, [role="button"], [data-juice-pressable]');
  if (!button) return;
  // A direct native binding is explicit. Delegated handlers must ignore unrelated controls.
  if (event.currentTarget !== button &&
      !button.matches('[class^="j-"], [class*=" j-"], [data-juice-pressable], [data-motion-press]') &&
      !button.closest('[data-juice-press-scope]')) return;
  beginContact(button, event);
}

function beginContact(button: HTMLElement, event: Event) {
  if (button.matches(':disabled, [disabled], [aria-disabled="true"], [data-disabled="true"]')) return;
  const view = button.ownerDocument.defaultView;
  if (!view) return;
  const pointer = event.type === 'pointerdown' ? event as PointerEvent : undefined;
  const key = event.type === 'keydown' ? event as KeyboardEvent : undefined;
  if (pointer && (!pointer.isPrimary || pointer.button !== 0)) return;
  if (key && (key.repeat || key.isComposing || key.metaKey || key.ctrlKey || key.altKey ||
      (key.key !== 'Enter' && (key.key !== ' ' || button.matches('a[href]:not([role="button"])'))))) return;
  // Assistive technology and HTMLElement.click() can activate without a down event.
  // A physical click already has its own contact.
  if (!pointer && !key && (event.type !== 'click' || (event as MouseEvent).detail || contacts.has(button))) return;

  seen.add(event);
  const previous = contacts.get(button);
  if (previous) {
    previous.cancel();
    if (contacts.has(button)) return; // A cancel callback already started a newer press.
  }
  const started = view.performance.now();
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  let timer: number | undefined;
  let frame: number | undefined;
  const contact: Contact = { cancel: () => finish('cancel') };
  const finish = (phase: 'end' | 'cancel' = 'end') => {
    if (contacts.get(button) !== contact) return;
    controller.abort();
    view.clearTimeout(timer);
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    contacts.delete(button);
    button.removeAttribute(attribute);
    contact.onFinish?.(phase);
    contact.onRest?.();
  };
  const release = () => {
    controller.abort();
    const elapsed = () => view.performance.now() - started;
    if (elapsed() >= contactMs) {
      // Keep this contact through the native click dispatched by Space on keyup.
      timer = view.setTimeout(finish, 0);
      return;
    }
    // Give a busy renderer one actual paint before starting the release clock.
    frame = view.requestAnimationFrame(() => {
      timer = view.setTimeout(finish, Math.max(48, contactMs - elapsed()));
    });
  };

  contacts.set(button, contact);
  button.setAttribute(attribute, 'true');
  if (pointer || key) {
    view.addEventListener('blur', contact.cancel, { signal: controller.signal });
    button.addEventListener('blur', contact.cancel, options);
  }
  if (pointer) {
    view.addEventListener('pointerup', (e) => {
      if (e.pointerId === pointer.pointerId) release();
    }, options);
    const cancel = (e: PointerEvent) => {
      if (e.pointerId === pointer.pointerId) contact.cancel();
    };
    // An icon can shrink away from the pointer while it is still over the
    // button. Listen only for a leave on the hit area itself.
    button.addEventListener('pointerleave', cancel, { signal: controller.signal });
    button.addEventListener('lostpointercapture', cancel, options);
    view.addEventListener('pointercancel', cancel, options);
  } else if (key) {
    view.addEventListener('keyup', (e) => {
      if (e.key === key.key) release();
    }, options);
  } else release();

  state.observers?.get(button)?.start(contact, pointer, !!key, controller.signal);
}

/** Motion consumers can follow the exact same lifetime as the CSS feedback. */
export function observeJuicePress(input: { nativeEvent: Event; currentTarget: HTMLElement }, onRest: () => void) {
  if (input.nativeEvent.defaultPrevented) return false;
  if (!seen.has(input.nativeEvent)) beginContact(input.currentTarget, input.nativeEvent);
  const contact = contacts.get(input.currentTarget);
  if (!contact) return false;
  contact.onRest = onRest;
  return true;
}
