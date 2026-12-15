import { rovingIndex } from './track.ts';

// The adapters own their reactive value. These transitions only request changes,
// so a controlled parent can reject one without the view getting out of sync.
export type AccordionValue = string | string[];
export type AccordionType = 'single' | 'multiple';
export type Orientation = 'horizontal' | 'vertical';
type KeyInput = Pick<KeyboardEvent, 'key' | 'target' | 'defaultPrevented' | 'preventDefault' |
  'altKey' | 'ctrlKey' | 'metaKey'> & { isComposing?: boolean };

export function accordionState(
  { value, type, collapsible, disabled }: {
    value: AccordionValue; type: AccordionType; collapsible: boolean; disabled: boolean;
  },
  change: (value: AccordionValue) => void,
) {
  const expanded = Array.isArray(value) ? value : value ? [value] : [];
  const locked = type === 'single' && !collapsible;
  function toggle(key: string) {
    if (disabled) return;
    const open = expanded.includes(key);
    if (type === 'multiple') change(open ? expanded.filter(item => item !== key) : [...expanded, key]);
    else if (!open) change(key);
    else if (!locked) change('');
  }
  return { expanded, locked, disabled, toggle };
}

export function restorePanelFocus(panel: HTMLElement | null, nextTab?: string, heldFocus = false) {
  if (!panel) return;
  const root = panel.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  // React can already have unmounted a focused input when the layout effect runs.
  // An explicit move to another control always wins over this fallback.
  if (panel.contains(active) || (heldFocus && (!active || active === panel.ownerDocument.body))) {
    const trigger = nextTab ?? panel.getAttribute('aria-labelledby');
    if (trigger) root.getElementById(trigger)?.focus({ preventScroll: true });
  }
}

export function moveFocus(event: KeyInput, items: HTMLElement[], orientation: Orientation, loop = true, rtl = false) {
  const index = items.indexOf(event.target as HTMLElement);
  if (index < 0 || event.defaultPrevented) return;
  const next = rovingIndex(event.key, index, items.length, orientation, rtl, loop);
  if (next === undefined) return;
  const target = items[next];
  event.preventDefault();
  target?.focus();
  return target;
}

function navigationKey(event: KeyInput) {
  return !event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey && !event.isComposing &&
    (event.key === 'Home' || event.key === 'End' || event.key.startsWith('Arrow'));
}

export function moveAccordionFocus(root: HTMLElement, event: KeyInput) {
  if (!navigationKey(event)) return;
  // A locked, expanded heading has aria-disabled but remains a focus target.
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-accordion-trigger]:not(:disabled, [hidden])'))
    .filter(item => item.closest('[data-accordion-root]') === root);
  moveFocus(event, items, 'vertical');
}

function tabItems(list: HTMLElement) {
  return Array.from(list.querySelectorAll<HTMLElement>('[role="tab"][data-value]'))
    .filter(item => item.closest('[role="tablist"]') === list);
}

function enabled(item: HTMLElement) {
  return !item.matches(':disabled, [disabled], [aria-disabled="true"], [hidden]');
}

export function tabsState(
  { value, controlled, orientation }: { value?: string; controlled: boolean; orientation: Orientation },
  change: (value: string) => void,
) {
  function select(next: string | undefined) {
    if (next !== undefined && next !== value) change(next);
  }
  function sync(list: HTMLElement) {
    const items = tabItems(list);
    const available = items.filter(enabled);
    const stop = available.find(item => item.dataset.value === value) ?? available[0];
    // Keep a way into the list even if its controlled value is disabled or was
    // removed. Only an uncontrolled group can pick a replacement on its own.
    for (const item of items) {
      const index = item === stop ? 0 : -1;
      if (item.tabIndex !== index) item.tabIndex = index;
    }
    if (!controlled) select(stop?.dataset.value);
    return items;
  }
  function navigate(list: HTMLElement, event: KeyInput) {
    if (!navigationKey(event)) return;
    const rtl = orientation === 'horizontal' && list.ownerDocument.defaultView?.getComputedStyle(list).direction === 'rtl';
    const target = moveFocus(event, tabItems(list).filter(enabled), orientation, true, rtl);
    select(target?.dataset.value);
  }
  return { value, orientation, select, sync, navigate };
}

export function itemId(rootId: string, value: string) {
  return rootId + '-' + encodeURIComponent(value);
}
