import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { animate, type AnimationPlaybackControls } from 'motion/react';
import { IconButton, useJuiceMotion } from '@tokenroll/juice';

const edge = 47;

// The original links remain in the natural Tab order. On narrow screens reveal
// an entire label without moving the page or committing a different selection.
export function CategoryStrip({ active, children }: { active: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const travel = useRef<AnimationPlaybackControls | null>(null);
  const { active: motion, spring } = useJuiceMotion();

  function stop() {
    travel.current?.stop();
    travel.current = null;
  }

  function reveal(target: Element | null, smooth = false) {
    const strip = ref.current;
    stop();
    if (!strip || !target || strip.scrollWidth <= strip.clientWidth) return;
    const { left, right } = target.getBoundingClientRect();
    const area = strip.getBoundingClientRect();
    const start = strip.hasAttribute('data-clip-left') ? edge : 0;
    const end = strip.hasAttribute('data-clip-right') ? edge : 0;
    if (left >= area.left + start && right <= area.right - end) return;
    const from = strip.scrollLeft;
    const limit = strip.scrollWidth - strip.clientWidth;
    const center = from + (left + right - area.left - area.right) / 2;
    const to =
      getComputedStyle(strip).direction === 'rtl'
        ? Math.max(-limit, Math.min(0, center))
        : Math.max(0, Math.min(limit, center));
    if (!smooth || !motion || Math.abs(to - from) < 1) {
      strip.scrollLeft = to;
      return;
    }
    // End on first contact. Rebounding would shift the next target under the pointer.
    travel.current = animate(from, to, {
      ...spring('bouncy'),
      onUpdate(value) {
        const reached = to > from ? value >= to : value <= to;
        strip.scrollLeft = reached ? to : value;
        if (reached) stop();
      },
    });
  }

  useLayoutEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const rtl = getComputedStyle(strip).direction === 'rtl';
    const edges = () => {
      const offset = Math.abs(strip.scrollLeft);
      strip.toggleAttribute(rtl ? 'data-clip-right' : 'data-clip-left', offset > 2);
      strip.toggleAttribute(
        rtl ? 'data-clip-left' : 'data-clip-right',
        offset + strip.clientWidth < strip.scrollWidth - 2,
      );
    };
    const current = strip.querySelector('[aria-current="page"],[aria-pressed="true"]');
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.matches(':focus-visible')) reveal(event.target);
    };
    let width = strip.clientWidth;
    let length = strip.scrollWidth;
    const observer = new ResizeObserver(() => {
      edges();
      if (strip.clientWidth !== width || strip.scrollWidth !== length) {
        width = strip.clientWidth;
        length = strip.scrollWidth;
        reveal(current);
      }
    });
    edges();
    reveal(current, initialized.current);
    edges();
    initialized.current = true;
    observer.observe(strip);
    for (const item of strip.children) observer.observe(item);
    strip.addEventListener('scroll', edges, { passive: true });
    strip.addEventListener('focusin', focus);
    strip.addEventListener('wheel', stop, { passive: true });
    strip.addEventListener('pointerdown', stop);
    return () => {
      stop();
      strip.removeEventListener('scroll', edges);
      strip.removeEventListener('focusin', focus);
      strip.removeEventListener('wheel', stop);
      strip.removeEventListener('pointerdown', stop);
      observer.disconnect();
    };
  }, [active, motion]);

  function page(direction: -1 | 1, keyboard: boolean) {
    const strip = ref.current;
    if (!strip) return;
    const area = strip.getBoundingClientRect();
    const choices = Array.from(strip.querySelectorAll<HTMLElement>('a,button'));
    // Choose the nearest clipped item in physical screen order, including RTL.
    if ((getComputedStyle(strip).direction === 'rtl') !== direction < 0) choices.reverse();
    const target = choices.find((item) => {
      const r = item.getBoundingClientRect();
      return direction < 0 ? r.left < area.left + edge : r.right > area.right - edge;
    });
    if (!target) return;
    if (keyboard) target.focus({ preventScroll: true });
    reveal(target, !keyboard);
  }

  return (
    <div className="site-strip-frame is-categories" role="group" aria-label="Filter by category">
      <div className="site-category-strip" ref={ref}>
        {children}
      </div>
      <IconButton
        className="site-strip-step is-left"
        variant="ghost"
        size="md"
        label="Scroll categories left"
        onClick={(event) => page(-1, event.detail === 0)}
      >
        <ChevronLeft size={17} />
      </IconButton>
      <IconButton
        className="site-strip-step is-right"
        variant="ghost"
        size="md"
        label="Scroll categories right"
        onClick={(event) => page(1, event.detail === 0)}
      >
        <ChevronRight size={17} />
      </IconButton>
    </div>
  );
}
