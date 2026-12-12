import { juiceTiming } from './motion-tokens.ts';

// Measure the inner box and animate its unpadded wrapper. Children keep
// their natural width, font metrics, scroll position and keyboard focus.
export function observeContentHeight(body: HTMLElement, { clip = false, immediate = false } = {}) {
  const frame = body.parentElement;
  if (!frame?.animate || typeof ResizeObserver === 'undefined') return;
  const doc = body.ownerDocument;
  const rootStyle = doc?.defaultView?.getComputedStyle(doc.documentElement);
  let rootSize = rootStyle?.fontSize;
  let width = 0;
  let height = 0;
  let when = -Infinity;
  let animation: Animation | undefined;

  const measure = (inline: number, block: number, direct: boolean) => {
    // Font zoom can reflow every ancestor without changing the inline size.
    // Interpolating two nested wrappers would then resize an already measured
    // ancestor inside this same ResizeObserver delivery.
    const fontSize = rootStyle?.fontSize;
    const reflow = rootSize !== fontSize || Math.abs(inline - width) >= 1;
    rootSize = fontSize;
    // offsetHeight and the observer can differ by a fractional pixel.
    if (!reflow && Math.abs(block - height) < 1) return;
    const previous = height;
    width = inline;
    height = block;
    const from = animation?.playState === 'running' ? parseFloat(getComputedStyle(frame).height) : previous;
    animation?.cancel();
    const now = performance.now();
    // Never replay a previous breakpoint's height or start an animation when
    // showing a hidden tab. Let continuously resizing children own their motion.
    const canAnimate = previous && block && !reflow && (direct || now - when > 48) && Math.abs(block - from) > 1;
    // A CSS disclosure already interpolates the content height. Starting a
    // second resize here would move the trigger on its first and last frames.
    const followingChild = canAnimate && body.getAnimations?.({ subtree: true }).some(
      effect => 'transitionProperty' in effect &&
        (effect.transitionProperty === 'grid-template-rows' || effect.transitionProperty === 'height'),
    );
    if (canAnimate && !followingChild) {
      const overflow = clip ? { overflow: 'clip' } : {};
      animation = frame.animate(
        [
          { height: from + 'px', ...overflow },
          { height: block + 'px', ...overflow },
        ],
        block > from ? juiceTiming.expand : juiceTiming.collapse,
      );
    }
    when = now;
  };

  const sizes = new ResizeObserver(([entry]) => {
    const box = entry?.borderBoxSize[0];
    if (box) measure(box.inlineSize, box.blockSize, false);
  });
  sizes.observe(body, { box: 'border-box' });

  // When an editor replaces a draft, anchor the controls below it before
  // the next animation frame. Never observe the animated wrapper itself.
  const changes =
    immediate && typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => measure(body.offsetWidth, body.offsetHeight, true))
      : undefined;
  changes?.observe(body, { childList: true, subtree: true, characterData: true });
  return () => {
    changes?.disconnect();
    sizes.disconnect();
    animation?.cancel();
  };
}
