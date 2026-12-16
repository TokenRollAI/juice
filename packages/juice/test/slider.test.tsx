import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { useScrubDrag } from '../src/behaviors.tsx';

// Capture the public handlers with a real React dispatcher, without a DOM.
function renderScrub() {
  const onChange = vi.fn();
  const onValueCommit = vi.fn();
  let handlers!: ReturnType<typeof useScrubDrag>['scrubProps'];
  function Field() {
    handlers = useScrubDrag({ value: 20, onChange, onValueCommit }).scrubProps;
    return <div {...handlers} />;
  }
  renderToStaticMarkup(<Field />);
  return { handlers, onChange, onValueCommit };
}

it('allows legacy callers to end a captured scrub without supplying a pointer event', () => {
  for (const name of ['onPointerUp', 'onPointerCancel', 'onLostPointerCapture'] as const) {
    const { handlers, onChange, onValueCommit } = renderScrub();
    const releasePointerCapture = vi.fn();
    const currentTarget = {
      getBoundingClientRect: () => ({ left: 0, width: 100 }),
      setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture,
    };
    handlers.onPointerDown({
      currentTarget, clientX: 70, clientY: 10, pointerId: 1, pointerType: 'mouse', button: 0, isPrimary: true,
    } as unknown as React.PointerEvent<HTMLElement>);
    handlers[name]();
    handlers[name]();
    expect(releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1);
    expect(onChange.mock.calls).toEqual([[70], [20]]);
    expect(onValueCommit).not.toHaveBeenCalled();
  }
});

it('consumes slider keys on the synthetic event and leaves composing and modified keys alone', () => {
  const { handlers, onValueCommit } = renderScrub();
  function press(key: string, isComposing = false, ctrlKey = false) {
    const nativeEvent = { isComposing, preventDefault: vi.fn() };
    const event = {
      key, ctrlKey, nativeEvent, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; nativeEvent.preventDefault(); },
    };
    handlers.onKeyDown(event as unknown as React.KeyboardEvent<HTMLElement>);
    return event.defaultPrevented;
  }
  expect(press('ArrowRight')).toBe(true);
  expect(press('ArrowRight', true)).toBe(false);
  expect(press('ArrowRight', false, true)).toBe(false);
  expect(press('Tab')).toBe(false);
  expect(onValueCommit).toHaveBeenCalledExactlyOnceWith(21);
});
