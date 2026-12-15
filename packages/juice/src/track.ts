import { juiceBounce } from './motion-tokens.ts';

/** Index into the enabled items only. Logical order follows the inline axis. */
export function rovingIndex(
  key: string, index: number, count: number,
  axis: 'horizontal' | 'vertical' | 'both', rtl = false, loop = true,
) {
  if (count < 1 || index < 0 || index >= count) return;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  let step: number;
  if (axis !== 'vertical' && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    step = (key === 'ArrowRight') !== rtl ? 1 : -1;
  } else if (axis !== 'horizontal' && (key === 'ArrowUp' || key === 'ArrowDown')) {
    step = key === 'ArrowDown' ? 1 : -1;
  } else return;
  return loop ? (index + step + count) % count : Math.min(count - 1, Math.max(0, index + step));
}

// Both renderers draw the same normalized SVG path. CSS can reverse a partial
// stroke without remounting the check or loading layout animation features.
export function checkboxMark(visible: boolean) {
  return {
    strokeDasharray: 1,
    strokeDashoffset: visible ? 0 : 1,
    opacity: visible ? 1 : 0,
    transition: 'stroke-dashoffset var(--juice-fade), opacity var(--juice-fade)',
  };
}

type ScrubPoint = Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY'>;

// Leave vertical motion to the page. A tap commits on release, a horizontal
// drag commits as it moves, and a second finger cannot take over the track.
export function startScrubGesture(start: ScrubPoint & Pick<PointerEvent, 'pointerType'>, panY = true) {
  const { pointerId, clientX, clientY } = start;
  let axis: 'pending' | 'horizontal' | 'vertical' = panY && start.pointerType === 'touch' ? 'pending' : 'horizontal';
  return {
    id: pointerId,
    read(point: ScrubPoint, final = false) {
      if (point.pointerId !== pointerId) return;
      if (axis === 'pending') {
        const dx = Math.abs(point.clientX - clientX);
        const dy = Math.abs(point.clientY - clientY);
        if (Math.max(dx, dy) < 6) return final ? point.clientX : undefined;
        axis = dx > dy ? 'horizontal' : 'vertical';
      }
      return axis === 'horizontal' ? point.clientX : undefined;
    },
  };
}

// Re-grabbing during a return starts at the visible thumb. Read layout only at
// pointer down. Both renderers paint a fraction of the available track in CSS.
export function startSlideGesture(thumb: HTMLElement, event: Pick<PointerEvent, 'pointerId' | 'clientX'>) {
  const track = thumb.closest<HTMLElement>('.j-slide-track')!;
  const rail = track.getBoundingClientRect();
  const knob = thumb.getBoundingClientRect();
  const css = getComputedStyle(track);
  const scale = rail.width / (track.offsetWidth || 1);
  const inset = parseFloat(css.paddingLeft) * scale;
  const distance = rail.width - inset - parseFloat(css.paddingRight) * scale - knob.width;
  const origin = knob.left - rail.left - inset;
  const read = (clientX: number) => distance > 0
    ? Math.min(1, Math.max(0, (origin + clientX - event.clientX) / distance))
    : 0;
  return {
    id: event.pointerId,
    read,
    committed: (clientX: number) => clientX > event.clientX + 3 && read(clientX) >= 0.85,
  };
}

// Both renderers measure in the rail's local coordinate system. A CSS press
// affects the label only, so bounds remain stable while the pointer is down.
type Box = [left: number, top: number, width: number, height: number];
type Bounds = { width: number; height: number };
const axes = [0, 1, 2, 3] as const;

function contain([left, top, width, height]: Box, bounds: Bounds): Box {
  width = Math.max(1, Math.min(width, bounds.width));
  height = Math.max(1, Math.min(height, bounds.height));
  return [
    Math.max(0, Math.min(left, bounds.width - width)),
    Math.max(0, Math.min(top, bounds.height - height)),
    width,
    height,
  ];
}

export function attachSegmentIndicator(
  lane: HTMLElement,
  pill: HTMLElement,
  buttons: ReadonlyMap<string, HTMLElement>,
  onReady: (ready: boolean) => void,
) {
  const view = lane.ownerDocument.defaultView!;
  let button: HTMLElement | undefined;
  let animate = false;
  let rate = 0;
  let ready = false;
  function signal(next: boolean) {
    if (next === ready) return;
    ready = next;
    onReady(ready);
  }
  let resize: ResizeObserver | undefined;
  let direction: MutationObserver | undefined;
  const observed = new Set<HTMLElement>();
  let frame: number | undefined;
  let lastTime = 0;
  let bounds: Bounds = { width: 0, height: 0 };
  let target: Box = [0, 0, 0, 0];
  let position: Box | undefined;
  const velocity: Box = [0, 0, 0, 0];

  let lastPaint: Box | undefined;
  function paint(box: Box) {
    const [left, top, width, height] = box;
    if (!lastPaint || left !== lastPaint[0] || top !== lastPaint[1]) {
      pill.style.transform = `translate(${left}px, ${top}px)`;
    }
    if (width !== lastPaint?.[2]) pill.style.width = `${width}px`;
    if (height !== lastPaint?.[3]) pill.style.height = `${height}px`;
    lastPaint = box;
  }

  function cancel() {
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    frame = undefined;
    velocity.fill(0);
  }

  function tick(time: number) {
    frame = undefined;
    if (!position) return;
    const elapsed = Math.max(0, (time - lastTime) / 1000);
    const falloff = Math.exp(-rate * elapsed);
    lastTime = time;

    const next: Box = [0, 0, 0, 0];
    for (const axis of axes) {
      const displacement = position[axis] - target[axis];
      const slope = velocity[axis] + rate * displacement;
      const step = displacement + slope * elapsed;
      next[axis] = target[axis] + step * falloff;
      velocity[axis] = (slope - rate * step) * falloff;
    }
    position = contain(next, bounds);
    for (const axis of axes) {
      if (position[axis] !== next[axis]) velocity[axis] = 0;
    }

    if (position.every((value, index) => Math.abs(value - target[index]!) < 0.2 && Math.abs(velocity[index]!) < 3)) {
      position = target;
      velocity.fill(0);
    } else {
      frame = view.requestAnimationFrame(tick);
    }
    paint(position);
  }

  function syncLayout() {
    if (resize) {
      const current = new Set([lane, ...buttons.values()]);
      for (const element of observed) {
        if (current.has(element)) continue;
        resize.unobserve(element);
        observed.delete(element);
      }
      for (const element of current) {
        if (observed.has(element)) continue;
        resize.observe(element);
        observed.add(element);
      }
    }

    const resized = bounds.width !== lane.clientWidth || bounds.height !== lane.clientHeight;
    bounds = { width: lane.clientWidth, height: lane.clientHeight };
    if (!button?.offsetWidth || !button.offsetHeight || !bounds.width || !bounds.height) {
      cancel();
      position = undefined;
      signal(false);
      return;
    }

    // Offsets stay in the track's own coordinates even inside a scaled preview.
    // Keep subpixel flex widths when viewport geometry agrees with those offsets.
    const local: Box = [button.offsetLeft, button.offsetTop, button.offsetWidth, button.offsetHeight];
    const origin = lane.getBoundingClientRect?.();
    if (origin) {
      const rect = button.getBoundingClientRect();
      const precise: Box = [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height];
      if (axes.every(axis => Math.abs(precise[axis] - local[axis]) <= 0.5)) {
        for (const axis of axes) local[axis] = precise[axis];
      }
    }
    target = contain(local, bounds);
    if (!position || !animate || resized) {
      cancel();
      position = target;
    } else {
      position = contain(position, bounds);
      // A rapid retarget must not sail past a nearer tab or continue in the
      // old direction. A critically damped spring approaches monotonically
      // for initial velocities between zero and rate * remaining distance.
      for (const axis of axes) {
        const limit = rate * (target[axis] - position[axis]);
        if (velocity[axis] * limit <= 0) velocity[axis] = 0;
        else if (Math.abs(velocity[axis]) > Math.abs(limit)) velocity[axis] = limit;
      }
      if (frame === undefined && position.some((value, index) => value !== target[index])) {
        lastTime = view.performance.now();
        frame = view.requestAnimationFrame(tick);
      }
    }
    paint(position);
    signal(true);
  }

  if (view.ResizeObserver) resize = new view.ResizeObserver(syncLayout);
  if (view.MutationObserver) {
    direction = new view.MutationObserver(syncLayout);
    for (let ancestor = lane.parentElement; ancestor; ancestor = ancestor.parentElement) {
      direction.observe(ancestor, { attributes: true, attributeFilter: ['dir'] });
    }
  }

  return {
    sync(selected: string | null | undefined, active: boolean, stiffness: number = juiceBounce.stiffness, mass: number = juiceBounce.mass) {
      button = selected == null ? undefined : buttons.get(selected);
      animate = active && stiffness > 0 && mass > 0 && Number.isFinite(stiffness / mass);
      rate = animate ? Math.sqrt(stiffness / mass) : 0;
      syncLayout();
    },
    dispose() {
      cancel();
      resize?.disconnect();
      direction?.disconnect();
      observed.clear();
    },
  };
}
