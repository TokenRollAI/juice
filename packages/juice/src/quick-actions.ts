/** Anchor placement and spatial keyboard navigation for QuickActions. */
export type Edge = 'first' | 'last';

function actionButtons(panel: HTMLElement) {
  return Array.from(panel.querySelectorAll<HTMLButtonElement>('button[data-command]:enabled'));
}

function focusAction(panel: HTMLElement, target?: HTMLButtonElement) {
  if (!target) return;
  target.focus({ preventScroll: true });
  const top = target.offsetTop - 4;
  const bottom = top + target.offsetHeight + 8;
  if (top < panel.scrollTop) panel.scrollTop = top;
  else if (bottom > panel.scrollTop + panel.clientHeight) panel.scrollTop = bottom - panel.clientHeight;
}

export function focusEdge(panel: HTMLElement, edge: Edge) {
  focusAction(panel, actionButtons(panel).at(edge === 'first' ? 0 : -1));
}

// Horizontal navigation follows reading order. Vertical navigation uses the
// actual rows so wrapping labels, disabled items and short last rows still work.
export function moveAction(panel: HTMLElement, event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const { key } = event;
  if (!['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
  const buttons = actionButtons(panel);
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const current = buttons[index]!;
  let target: HTMLButtonElement | undefined;
  if (key === 'Home' || key === 'End') {
    target = buttons.at(key === 'Home' ? 0 : -1);
  } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const rtl = getComputedStyle(panel).direction === 'rtl';
    const step = (key === 'ArrowLeft') !== rtl ? -1 : 1;
    target = buttons[(index + step + buttons.length) % buttons.length];
  } else {
    const rows = [...new Set(buttons.map(button => button.offsetTop))];
    const step = key === 'ArrowUp' ? -1 : 1;
    if (rows.length === 1) target = buttons[(index + step + buttons.length) % buttons.length];
    else {
      const y = rows[(rows.indexOf(current.offsetTop) + step + rows.length) % rows.length];
      const distance = (button: HTMLElement) => Math.abs(button.offsetLeft - current.offsetLeft);
      target = buttons.filter(button => button.offsetTop === y).sort((a, b) => distance(a) - distance(b))[0];
    }
  }
  focusAction(panel, target);
}

// Keep DOM ancestry for the local theme and tab sequence. A manual popover
// escapes clipping and transformed ancestors without moving the trigger.
export function mountActions(
  trigger: HTMLButtonElement,
  panel: HTMLElement,
  edge: Edge | undefined,
  close: (restore: boolean) => void,
) {
  const doc = trigger.ownerDocument;
  const win = doc.defaultView!;
  const root = trigger.parentElement!;
  const topLayer = typeof panel.showPopover === 'function';
  if (topLayer) panel.setAttribute('popover', 'manual');
  panel.inert = false;
  panel.dataset.shown = '';
  if (topLayer) panel.showPopover();
  panel.scrollTop = 0;
  let frame = 0;
  let last = '';
  let focused: HTMLButtonElement | undefined;
  const place = () => {
    if (focused && (!focused.isConnected || focused.disabled)) {
      focused = undefined;
      if (doc.activeElement === doc.body) focusEdge(panel, 'first');
    }
    const box = trigger.getBoundingClientRect();
    const viewport = win.visualViewport;
    const left = (viewport?.offsetLeft ?? 0) + 8;
    const top = (viewport?.offsetTop ?? 0) + 8;
    const width = Math.min(doc.documentElement.clientWidth, viewport?.width ?? win.innerWidth) - 16;
    const bottom = top + (viewport?.height ?? win.innerHeight) - 16;
    const side = panel.dataset.side;
    const wide = panel.hasAttribute('data-wide');
    const count = panel.children.length;
    const rtl = win.getComputedStyle(trigger).direction === 'rtl';
    const key = [box.x, box.y, box.width, box.height, top, left, width, bottom, side, count, rtl, wide,
      panel.offsetWidth, panel.scrollHeight].join('/');
    if (key !== last) {
      last = key;
      const fit = Math.max(1, Math.floor((width - 8) / (wide ? 128 : 76)));
      let columns = Math.min(count, fit, wide ? 2 : count <= 4 ? 4 : 3);
      if (count === 4 && columns === 3) columns = 2;
      panel.style.setProperty('--j-actions-columns', String(Math.max(1, columns)));
      panel.style.maxWidth = Math.max(0, width) + 'px';
      const above = box.top - 8 - top;
      const below = bottom - box.bottom - 8;
      const needed = panel.scrollHeight;
      const preferTop = side === 'top' || (side === 'auto' && below < needed && above > below);
      const up = preferTop ? above >= needed || above >= below : below < needed && above > below;
      panel.style.maxHeight = Math.max(44, up ? above : below) + 'px';
      const w = panel.offsetWidth;
      const h = panel.offsetHeight;
      const x = Math.max(left, Math.min(rtl ? box.left : box.right - w, left + width - w));
      const y = Math.max(top, Math.min(up ? box.top - 8 - h : box.bottom + 8, bottom - h));
      panel.style.left = x + 'px';
      panel.style.top = y + 'px';
      panel.style.transformOrigin = Math.max(0, Math.min(w, box.left + box.width / 2 - x)) + 'px ' + (up ? 'bottom' : 'top');
    }
    // ResizeObserver alone misses moving toolbars and scrolled/translated parents.
    frame = win.requestAnimationFrame(place);
  };
  place();
  const outside = (event: Event) => {
    if (!event.composedPath().includes(root)) close(false);
    else if (event.type === 'focusin') {
      const el = event.target as HTMLButtonElement;
      focused = panel.contains(el) ? el : undefined;
    }
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  };
  const hideAnchor = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    if (entries[0] && !entries[0].isIntersecting) close(false);
  });
  hideAnchor?.observe(trigger);
  doc.addEventListener('pointerdown', outside, true);
  doc.addEventListener('focusin', outside);
  doc.addEventListener('keydown', escape, true);
  if (edge) focusEdge(panel, edge);
  return () => {
    win.cancelAnimationFrame(frame);
    hideAnchor?.disconnect();
    doc.removeEventListener('pointerdown', outside, true);
    doc.removeEventListener('focusin', outside);
    doc.removeEventListener('keydown', escape, true);
    panel.inert = true;
    delete panel.dataset.shown;
    if (topLayer && panel.matches(':popover-open')) panel.hidePopover();
  };
}
