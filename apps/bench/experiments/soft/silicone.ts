import { observeJuiceContact, type JuiceContact } from '@tokenroll/juice/core';
import { createSurface, type Dimples, type Pigment, type Shell } from './surface.ts';

type Surface = ReturnType<typeof createSurface>;
type Coating = { refresh: () => void; dispose: () => void };

const targets = [
  '.visual-column > .j-slab',
  'button[data-part="action"]',
  '.visual-actions button:not([data-variant="ghost"])',
  '[data-part="thumb"]',
  '[data-part="indicator"]',
  '.j-toasts-row',
  '.j-toasts button[data-action]',
  '.j-toasts button[data-add]',
].join(',');

function followButton(button: HTMLElement, surface: Surface, centered = false) {
  return observeJuiceContact(button, ({ source, phase, x, y, pressure }: JuiceContact) => {
    if (phase === 'end' || phase === 'cancel') {
      surface.press(0, 0, 0);
      return;
    }
    const force = source === 'keyboard' || source === 'virtual' ? .65 : .65 + pressure * .7;
    surface.press(centered ? .5 : x, centered ? .5 : y, force);
  });
}

// A slider owns the drag. Only its existing held state and reading are needed
// to bias the thumb in the direction of travel.
function followSlider(track: HTMLElement, surface: Surface) {
  let last = Number(track.getAttribute('aria-valuenow'));
  function sync() {
    const value = Number(track.getAttribute('aria-valuenow'));
    const direction = Math.sign(value - last);
    last = value;
    surface.press(.5 + direction * .13, .5, track.hasAttribute('data-held') ? 1 : 0);
  }
  const observer = new MutationObserver(sync);
  observer.observe(track, { attributes: true, attributeFilter: ['data-held', 'aria-valuenow'] });
  if (track.hasAttribute('data-held')) sync();
  return () => observer.disconnect();
}

// Only blank shell areas need a local input path. Never take capture, prevent
// scrolling or listen for control releases here.
function followCard(card: HTMLElement, surface: Surface) {
  let gesture: AbortController | undefined;
  function finish() {
    gesture?.abort();
    gesture = undefined;
    surface.press(0, 0, 0);
  }
  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    if (event.target.closest('button, label, input, textarea, a, [role="slider"], [role="button"], [contenteditable]')) return;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    gesture?.abort();
    gesture = new AbortController();
    const options = { signal: gesture.signal, passive: true };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) finish();
      else surface.press(x, y, .65 + e.pressure * .7);
    };
    const release = (e: PointerEvent) => { if (e.pointerId === event.pointerId) finish(); };
    card.addEventListener('pointermove', move, options);
    card.addEventListener('pointerleave', release, options);
    card.addEventListener('pointercancel', release, options);
    card.addEventListener('pointerup', release, options);
    window.addEventListener('blur', finish, options);
    move(event);
  }
  card.addEventListener('pointerdown', start, { passive: true });
  return () => {
    gesture?.abort();
    card.removeEventListener('pointerdown', start);
  };
}

function connect(element: HTMLElement, surface: Surface) {
  if (element.matches('button')) return followButton(element, surface);
  if (element.matches('.j-slab')) return followCard(element, surface);
  const slider = element.closest<HTMLElement>('[role="slider"][data-part="track"]');
  if (slider) return followSlider(slider, surface);
  const toggle = element.closest<HTMLElement>('button[role="switch"]');
  if (toggle) return followButton(toggle, surface, true);
  if (element.matches('[data-part="indicator"]')) {
    const group = element.closest('[data-juice-segmented]');
    const options = group?.querySelectorAll<HTMLElement>('button[data-part="option"]') ?? [];
    const dispose = Array.from(options, option => observeJuiceContact(option, contact => {
      if (contact.phase === 'cancel' || contact.phase === 'end') surface.press(0, 0, 0);
      else if (option.getAttribute('aria-pressed') === 'true') surface.press(contact.x, contact.y, .7);
    }));
    return () => dispose.forEach(stop => stop());
  }
}

function grip(element: HTMLElement, width: number, height: number): Dimples | undefined {
  if (element.matches('[role="slider"] [data-part="thumb"]')) {
    return { x: width / 2 - 7, y: height / 2 - 3.5, spacing: 7, radius: 2.6, columns: 3, rows: 2 };
  }
  if (!element.matches('.j-state-card')) return;
  const amount = element.querySelector('[data-part="amount"] .j-rolling-num');
  if (!amount) return;
  const rect = element.getBoundingClientRect();
  const reading = amount.getBoundingClientRect();
  const x = width - 84;
  if (x < reading.right - rect.left + 18 || getComputedStyle(element).direction === 'rtl') return;
  return { x, y: reading.top - rect.top + reading.height / 2 - 18, spacing: 12, radius: 4, columns: 5, rows: 4 };
}

function mountFace(element: HTMLElement, color: (value: string) => Pigment): Coating | undefined {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'silicone-surface';
  canvas.setAttribute('aria-hidden', 'true');
  const surface = createSurface(ctx);
  const unsubscribe = connect(element, surface);
  let signature = '';

  function refresh() {
    const css = getComputedStyle(element);
    const width = parseFloat(css.width);
    const height = parseFloat(css.height);
    if (!(width > 0 && height > 0)) return;
    const read = (key: string) => css.getPropertyValue('--soft-' + key).trim();
    const seam = read('seam');
    const shell: Shell = {
      width, height,
      radius: Math.min(Number(read('radius')) || 16, width / 2, height / 2),
      edge: Number(read('edge')) || 5,
      pigment: color(read('color')),
      grain: Number(read('grain')),
      dimples: grip(element, width, height),
      flatEnd: seam === 'left' || seam === 'right' ? seam : undefined,
    };
    const key = JSON.stringify([shell, devicePixelRatio]);
    if (key === signature) return;
    signature = key;
    surface.resize(shell, devicePixelRatio);
    if (!canvas.parentElement) {
      element.append(canvas);
      element.setAttribute('data-silicone', '');
    }
  }
  return {
    refresh,
    dispose() {
      unsubscribe?.();
      surface.stop();
      canvas.remove();
      element.removeAttribute('data-silicone');
    },
  };
}

function createSampler() {
  const sampler = document.createElement('canvas');
  sampler.width = sampler.height = 1;
  try {
    const ink = sampler.getContext('2d', { willReadFrequently: true });
    // Some privacy settings allow the context but block pixel reads.
    ink?.getImageData(0, 0, 1, 1);
    return ink;
  } catch {
    return null;
  }
}

export function mountSilicone(area: HTMLElement): Coating | null {
  if (!window.ResizeObserver) return null;
  const ink = createSampler();
  if (!ink) return null;
  // Resolve the same CSS pigments as the board, including color-mix().
  const colors = new Map<string, Pigment>();
  const color = (value: string): Pigment => {
    const cached = colors.get(value);
    if (cached) return cached;
    ink.fillStyle = value;
    ink.fillRect(0, 0, 1, 1);
    const rgb = ink.getImageData(0, 0, 1, 1).data;
    const pigment: Pigment = [rgb[0]!, rgb[1]!, rgb[2]!];
    colors.set(value, pigment);
    return pigment;
  };

  const faces = new Map<Element, Coating>();
  const sizes = new ResizeObserver(entries => {
    for (const { target } of entries) faces.get(target)?.refresh();
  });
  function add(scope: Element) {
    for (const element of scope.querySelectorAll<HTMLElement>(targets)) {
      if (faces.has(element)) continue;
      const face = mountFace(element, color);
      if (!face) continue;
      faces.set(element, face);
      sizes.observe(element);
    }
  }
  add(area);
  // Only the notification stack creates and removes decorated controls.
  // Number ribbons, chart updates and progress ticks need no DOM scan.
  const notices = area.querySelector('.j-toasts');
  const changes = new MutationObserver(records => {
    if (!notices || !records.some(record => [...record.addedNodes, ...record.removedNodes]
      .some(node => node instanceof Element && !node.matches('canvas')))) return;
    for (const [node, face] of faces) {
      if (area.contains(node)) continue;
      sizes.unobserve(node);
      face.dispose();
      faces.delete(node);
    }
    add(notices);
  });
  if (notices) changes.observe(notices, { childList: true, subtree: true });
  const toggle = area.querySelector('button[role="switch"]');
  const thumb = toggle?.querySelector('[data-part="thumb"]');
  const checked = new MutationObserver(() => { if (thumb) faces.get(thumb)?.refresh(); });
  if (toggle) checked.observe(toggle, { attributes: true, attributeFilter: ['aria-checked'] });
  function refresh() {
    colors.clear();
    // ResizeObserver owns first paint. This avoids drawing a second set of
    // bitmaps during React's development-only mount and cleanup cycle.
    for (const [node, face] of faces) if (node.hasAttribute('data-silicone')) face.refresh();
  }
  return {
    refresh,
    dispose() {
      changes.disconnect();
      checked.disconnect();
      sizes.disconnect();
      for (const face of faces.values()) face.dispose();
      faces.clear();
    },
  };
}
