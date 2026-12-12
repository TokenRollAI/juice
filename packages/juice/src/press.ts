import { juiceTiming } from './motion-tokens.ts';

// A tap may begin and end between two paints. Hold only the visual contact
// through that gap. The browser owns clicks, focus, capture and form submission.
const contactMs = juiceTiming.minPress;
const attribute = 'data-juice-press';
type Contact = { cancel: () => void; onRest?: () => void };

// A Vue island can sit inside a React press scope. Handle a native event once,
// even if the application bundled both adapters independently.
const pressKey = Symbol.for('@tokenroll/juice/press-v1');
type PressState = { contacts: WeakMap<HTMLElement, Contact>; seen: WeakSet<Event> };
const scope: { [pressKey]?: PressState } =
  typeof window === 'undefined' ? {} : (window as Window & { [pressKey]?: PressState });
const { contacts, seen } = (scope[pressKey] ??= {
  contacts: new WeakMap<HTMLElement, Contact>(),
  seen: new WeakSet<Event>(),
});
type PressInput = Event | { nativeEvent: Event };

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
  if (!button.matches('[class^="j-"], [class*=" j-"], [data-juice-pressable], [data-motion-press]') &&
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
  contacts.get(button)?.cancel();
  const started = view.performance.now();
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  let timer: number | undefined;
  let frame: number | undefined;
  const contact: Contact = {
    cancel() {
      controller.abort();
      view.clearTimeout(timer);
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      contacts.delete(button);
      button.removeAttribute(attribute);
      contact.onRest?.();
    },
  };
  const release = () => {
    controller.abort();
    const elapsed = () => view.performance.now() - started;
    if (elapsed() >= contactMs) {
      // Keep this contact through the native click dispatched by Space on keyup.
      timer = view.setTimeout(contact.cancel, 0);
      return;
    }
    // Give a busy renderer one actual paint before starting the release clock.
    frame = view.requestAnimationFrame(() => {
      timer = view.setTimeout(contact.cancel, Math.max(48, contactMs - elapsed()));
    });
  };

  contacts.set(button, contact);
  button.setAttribute(attribute, 'true');
  if (!pointer && !key) return release();

  view.addEventListener('blur', contact.cancel, { signal: controller.signal });
  button.addEventListener('blur', contact.cancel, options);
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
  }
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
