import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { JuiceProvider } from '../behaviors.tsx';
import { Accordion, Tabs } from '../components-composable.tsx';
import { TabsMorph } from '../components-extended.tsx';
import { disclosure } from '../core.ts';

function key(target: EventTarget, key: string) {
  return { key, target, altKey: false, ctrlKey: false, metaKey: false, defaultPrevented: false, preventDefault: vi.fn() };
}

// Keep the shared logic independent of a browser or a UI framework. Tests use
// DOM order, including a disabled sibling and a trigger from a nested list.
function tabList(direction = 'ltr') {
  const list = {
    ownerDocument: { defaultView: { getComputedStyle: () => ({ direction }) } },
    querySelectorAll: () => items,
  } as unknown as HTMLElement;
  const items: HTMLElement[] = ['one', 'disabled', 'two', 'nested', 'three'].map(value => ({
    dataset: { value }, tabIndex: -1,
    closest: () => value === 'nested' ? null : list,
    matches: () => value === 'disabled',
    focus: vi.fn(),
  } as unknown as HTMLElement));
  return { list, first: items[0]!, middle: items[2]!, last: items[4]!, nested: items[3]! };
}

describe('shared disclosure behavior', () => {
  it('recovers focus after a focused panel unmounts without overriding a deliberate focus move', () => {
    const focus = vi.fn();
    const body = {};
    const root = { activeElement: body, getElementById: (id: string) => id === 'next-tab' ? { focus } : undefined };
    const panel = { ownerDocument: { body }, getRootNode: () => root, contains: () => false } as unknown as HTMLElement;
    disclosure.restorePanelFocus(panel, 'next-tab');
    expect(focus).not.toHaveBeenCalled();
    disclosure.restorePanelFocus(panel, 'next-tab', true);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    root.activeElement = {};
    disclosure.restorePanelFocus(panel, 'next-tab', true);
    expect(focus).toHaveBeenCalledOnce();
  });

  it('never mutates a controlled selection or re-emits a locked or disabled item', () => {
    const change = vi.fn();
    const options = { type: 'single', value: 'one', disabled: false, collapsible: false } as const;
    const current = disclosure.accordionState(options, change);
    expect(current.locked).toBe(true);
    current.toggle('one');
    disclosure.accordionState({ ...options, disabled: true }, change).toggle('two');
    expect(change).not.toHaveBeenCalled();
    current.toggle('two');
    expect(current.expanded).toEqual(['one']);
    disclosure.accordionState({ ...options, collapsible: true }, change).toggle('one');
    expect(change.mock.calls).toEqual([['two'], ['']]);
  });

  it('removes only the toggled item and appends new items without reordering the rest', () => {
    const change = vi.fn();
    const value = ['two', 'one'];
    const state = disclosure.accordionState({ type: 'multiple', value, collapsible: false, disabled: false }, change);
    state.toggle('two');
    state.toggle('three');
    expect(change.mock.calls).toEqual([[['one']], [['two', 'one', 'three']]]);
    expect(value).toEqual(['two', 'one']);
  });

  it('maintains one tab stop, falling back without changing a controlled value', () => {
    const { list, first, last, nested } = tabList();
    const change = vi.fn();
    const options = { controlled: true, orientation: 'horizontal' } as const;
    disclosure.tabsState({ ...options, value: 'disabled' }, change).sync(list);
    expect(first.tabIndex).toBe(0);
    disclosure.tabsState({ ...options, value: 'three' }, change).sync(list);
    expect([first.tabIndex, last.tabIndex, nested.tabIndex]).toEqual([-1, 0, -1]);
    expect(change).not.toHaveBeenCalled();
    disclosure.tabsState({ ...options, controlled: false }, change).sync(list);
    expect(change.mock.calls).toEqual([['one']]);
  });

  it('uses reading direction, skips nested and disabled triggers, and wraps at both ends', () => {
    const { list, first, middle, last } = tabList('rtl');
    const change = vi.fn();
    const tabs = disclosure.tabsState({ orientation: 'horizontal', value: 'one', controlled: true }, change);
    tabs.navigate(list, key(first, 'ArrowRight'));
    tabs.navigate(list, key(first, 'ArrowLeft'));
    tabs.navigate(list, key(middle, 'End'));
    tabs.navigate(list, key(last, 'Home'));
    tabs.navigate(list, key(last, 'ArrowLeft'));
    expect(last.focus).toHaveBeenCalledTimes(2);
    expect(middle.focus).toHaveBeenCalledOnce();
    expect(first.focus).toHaveBeenCalledTimes(2);
    expect(change.mock.calls).toEqual([['three'], ['two'], ['three']]);
  });

  it('respects canceled, modified, composition and wrong-axis keys', () => {
    const { list, first, middle, nested } = tabList();
    const change = vi.fn();
    const tabs = disclosure.tabsState({ orientation: 'vertical', value: 'one', controlled: false }, change);
    for (const event of [
      key(first, 'ArrowRight'), key(nested, 'Home'), key(first, 'Tab'),
      ...['altKey', 'ctrlKey', 'metaKey', 'isComposing', 'defaultPrevented'].map(flag => ({ ...key(first, 'End'), [flag]: true })),
    ]) {
      tabs.navigate(list, event);
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
    expect(change).not.toHaveBeenCalled();
    const down = key(first, 'ArrowDown');
    tabs.navigate(list, down);
    expect(middle.focus).toHaveBeenCalledOnce();
    expect(down.preventDefault).toHaveBeenCalledOnce();
    expect(change.mock.calls).toEqual([['two']]);
  });
});

describe('React compound controls', () => {
  it('renders the workspace with a named list and a measurable, linked panel for each tab', () => {
    const html = renderToStaticMarkup(<TabsMorph id="workspace" />);
    expect(html).toContain('aria-label="Service details"');
    expect(html.match(/role="tabpanel"/g)).toHaveLength(3);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    for (const value of ['overview', 'bindings', 'logs']) {
      expect(html).toContain(`aria-controls="workspace-${value}-panel"`);
      expect(html).toContain(`aria-labelledby="workspace-${value}-tab"`);
    }
    expect(html).toContain('SESSION_STORE');
    expect(html).toContain('POST /api/act');
  });

  it('preserves controlled multi-open state and keeps closed inputs inert with motion off', () => {
    const html = renderToStaticMarkup(
      <JuiceProvider animate={false}>
        <Accordion.Root type="multiple" defaultValue={['two']} value={['one', 'three']}>
          {['one', 'two', 'three'].map(value => (
            <Accordion.Item key={value} value={value} disabled={value === 'two'}>
              <Accordion.Header><Accordion.Trigger>{value}</Accordion.Trigger></Accordion.Header>
              <Accordion.Panel><input defaultValue={value} /></Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </JuiceProvider>,
    );
    expect(html.match(/data-animate="off"/g)).toHaveLength(2);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(2);
    expect(html.match(/ inert=""/g)).toHaveLength(1);
    expect(html).toContain('value="two"');
    expect(html).toMatch(/<button[^>]* disabled=""[^>]*aria-disabled="true"/);
  });

  it('links escaped tab IDs, keeps slotted triggers and honors panel-level mounting overrides', () => {
    const html = renderToStaticMarkup(
      <Tabs.Root id="docs" value="a/b" defaultValue="c" keepMounted orientation="vertical">
        <Tabs.List aria-label="View" variant="line">
          <Tabs.Trigger value="a/b" asChild><a href="#docs">Read</a></Tabs.Trigger>
          <Tabs.Trigger value="c" disabled>Disabled</Tabs.Trigger>
          <Tabs.Trigger value="d">Other</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Panel value="a/b">Visible</Tabs.Panel>
        <Tabs.Panel value="c" className="j-tabs-panel">Retained</Tabs.Panel>
        <Tabs.Panel value="d" keepMounted={false}>Deferred</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('data-variant="line"');
    expect(html).toMatch(/<a [^>]*aria-controls="docs-a%2Fb-panel"[^>]*aria-selected="true"/);
    expect(html).toContain('aria-labelledby="docs-a%2Fb-tab"');
    expect(html).toMatch(/hidden=""[^>]*display:none[^>]*>Retained/);
    expect(html).not.toContain('Deferred');
  });
});
