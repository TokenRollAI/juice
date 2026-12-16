import { createRenderer, createSSRApp, h, nextTick, ref, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it } from 'vitest';
import { JNumberField, JSlider } from '../src/index.ts';

const render = (view: () => VNode) => renderToString(createSSRApp({ render: view }));

it('renders a stable label and description per field and the same memory scale on every SSR request', async () => {
  const view = () => h('form', [
    h(JSlider, { label: 'Memory', description: '256 MB per step', min: 512, max: 8192, step: 256,
      defaultValue: 2048, unit: 'MB', name: 'memory' }),
    h(JNumberField, { label: 'Max instances', defaultValue: 8, name: 'instances' }),
  ]);
  const html = await render(view);
  expect(await render(view)).toBe(html);
  const labels = Array.from(html.matchAll(/aria-labelledby="([^"]+)"/g), match => match[1]);
  expect(new Set(labels).size).toBe(2);
  expect(html).toContain(`id="${labels[0]}">Memory</span>`);
  expect(html).toContain(`id="${labels[1]}">Max instances</span>`);
  const description = html.match(/aria-describedby="([^"]+)"/)?.[1];
  expect(html).toContain(`id="${description}">256 MB per step</span>`);
  expect(html).toContain('aria-valuetext="2048 MB"');
  expect(html).toContain('name="memory" value="2048"');
  expect(html).toContain('name="instances" value="8"');
  expect(html).toContain('--j-slider-position:20;');
  expect(html.match(/--tick:/g)).toHaveLength(31);
  expect(html.match(/data-major="true"/g)).toHaveLength(7);
  for (const part of ['value', 'unit', 'track', 'rail', 'fill', 'ticks', 'thumb', 'grip', 'limits']) {
    expect(html).toContain(`data-part="${part}"`);
  }
});

it('keeps a custom spoken value separate from the visible reading and form submission', async () => {
  const html = await render(() => h(JSlider, {
    label: 'Gain', min: 0, max: 1, step: .3, modelValue: .1 + .2, defaultValue: 1, unit: 'dB',
    name: 'gain', disabled: true, getValueText: value => `${value} decibels`,
  }));
  expect(html).toContain('aria-valuenow="0.3"');
  expect(html).toContain('aria-valuetext="0.3 decibels"');
  expect(html).toContain('aria-label="0.3"');
  expect(html).toContain('name="gain" value="0.3" disabled');
  expect(html).toContain('tabindex="-1"');
  expect(html).toContain('aria-disabled="true"');
  expect(html).not.toContain('aria-describedby');
  const ticks = Array.from(html.matchAll(/--tick:([^;]+);/g), match => Number(match[1]));
  expect(ticks).toEqual([0, 1, 2, 3, 1 / .3]);
  expect(html).toContain(`--intervals:${ticks.at(-1)};`);
  expect(html.match(/data-major="true"/g)).toHaveLength(2);
});

it('uses default steps for invalid input and reserves all integer places when the range is dense', async () => {
  const html = await render(() => h(JSlider, { label: 'Volume', step: 0 }));
  expect(html).toContain('aria-valuemin="0"');
  expect(html).toContain('aria-valuemax="100"');
  expect(html).toContain('aria-valuenow="0"');
  expect(html).toContain('data-reserve="000"');
  expect(html.match(/--tick:/g)).toHaveLength(21);
});

it('uses the accessible bounds for the ruler even when the lower limit is invalid', async () => {
  const html = await render(() => h(JSlider, { label: 'Level', min: -Infinity, max: 10, step: 2, modelValue: 12 }));
  expect(html).not.toMatch(/NaN|Infinity/);
  expect(html).toContain('aria-valuemin="0"');
  expect(html).toContain('aria-valuenow="10"');
  expect(html).toContain('--j-slider-position:100;');
  expect(html.match(/--tick:/g)).toHaveLength(6);
});

// Mount the real Vue adapter in Node. Only the pointer track needs a layout.
function mount(view: () => VNode, host = {}) {
  type Element = { attrs: Record<string, unknown> };
  const nodes = new Set<Element>();
  const create = () => ({ attrs: {}, ownerDocument: { defaultView: null }, ...host,
    getBoundingClientRect: () => ({ left: 0, width: 100, bottom: 0 }) });
  const app = createRenderer<Element, Element>({
    createElement: create, createText: create, createComment: create,
    patchProp(el, key, _, value) { el.attrs[key] = value; },
    insert(el) { nodes.add(el); },
    remove(el) { nodes.delete(el); },
    parentNode: () => null, nextSibling: () => null, setText() {}, setElementText() {},
  }).createApp({ render: view });
  app.mount(create());
  function find(key: string, value: string) {
    const el = [...nodes].find(node => node.attrs[key] === value);
    if (!el) throw new Error('Missing ' + key + '=' + value);
    return {
      attrs: el.attrs,
      async send(name: string, event = {}) {
        const handler = el.attrs[name];
        if (typeof handler !== 'function') throw new Error('Missing ' + name);
        handler({ currentTarget: el, preventDefault() {}, ...event });
        await nextTick();
      },
    };
  }
  return { find, unmount: () => app.unmount() };
}

it('commits only changed keys, respects external updates and steps back from a partial endpoint', async () => {
  const value = ref(1);
  const commits: number[] = [];
  const app = mount(() => h(JSlider, {
    label: 'Gain', min: 0, max: 1, step: .3, modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next; }, onCommit: next => commits.push(next),
  }));
  const slider = app.find('role', 'slider');
  await slider.send('onKeydown', { key: 'End' });
  await slider.send('onKeydown', { key: 'ArrowLeft' });
  expect(value.value).toBe(.9);
  value.value = .3;
  await nextTick();
  await slider.send('onKeydown', { key: 'ArrowRight', ctrlKey: true });
  await slider.send('onKeydown', { key: 'ArrowRight', repeat: true });
  expect(slider.attrs['aria-valuenow']).toBe(.6);
  expect(commits).toEqual([.9, .6]);
  app.unmount();
});

it('keeps free travel separate from steps, commits once on release and rolls back an interrupted drag', async () => {
  const disabled = ref(false);
  const commits: number[] = [];
  const changes: number[] = [];
  const app = mount(() => h(JSlider, {
    label: 'Volume', defaultValue: 20, step: 10, disabled: disabled.value,
    'onUpdate:modelValue': value => changes.push(value), onCommit: value => commits.push(value),
  }));
  const slider = app.find('role', 'slider');
  const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, clientX: 20, clientY: 10 };
  await slider.send('onPointerdown', pointer);
  await slider.send('onPointermove', { ...pointer, clientX: 42 });
  expect(slider.attrs.style).toEqual({ '--j-slider-position': 42 });
  expect(slider.attrs['aria-valuenow']).toBe(40);
  expect(commits).toEqual([]);
  await slider.send('onPointerup', { ...pointer, type: 'pointerup', clientX: 42 });
  expect(slider.attrs.style).toEqual({ '--j-slider-position': 40 });
  await slider.send('onPointerdown', pointer);
  await slider.send('onPointercancel', { ...pointer, type: 'pointercancel' });
  await slider.send('onPointerdown', pointer);
  disabled.value = true;
  await nextTick();
  await slider.send('onPointerup', { ...pointer, type: 'pointerup' });
  await slider.send('onKeydown', { key: 'ArrowRight' });
  expect(slider.attrs['data-held']).toBeFalsy();
  expect(slider.attrs['aria-valuenow']).toBe(40);
  expect(changes).toEqual([40, 20, 40, 20, 40]);
  expect(commits).toEqual([40]);
  app.unmount();
});

it('releases an active preview when bounds or step change, then uses the new scale', async () => {
  const limits = ref({ min: 0, max: 100, step: 5 });
  const commits: number[] = [];
  const app = mount(() => h(JSlider, {
    label: 'Volume', name: 'volume', defaultValue: 20, ...limits.value, onCommit: value => commits.push(value),
  }));
  const slider = app.find('role', 'slider');
  const input = app.find('name', 'volume');
  const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, clientX: 70, clientY: 10 };
  for (const [patch, restored] of [[{ max: 40 }, 20], [{ min: 25 }, 25], [{ step: 10 }, 25]] as const) {
    await slider.send('onPointerdown', pointer);
    expect(slider.attrs['data-held']).toBe(true);
    Object.assign(limits.value, patch);
    await nextTick();
    expect(slider.attrs['data-held']).toBeFalsy();
    await slider.send('onPointermove', { ...pointer, clientX: 90 });
    await slider.send('onPointerup', { ...pointer, type: 'pointerup' });
    expect(slider.attrs['aria-valuenow']).toBe(restored);
    expect(input.attrs.value).toBe(restored);
    expect(commits).toEqual([]);
  }
  await slider.send('onKeydown', { key: 'ArrowRight' });
  expect(input.attrs.value).toBe(35);
  expect(commits).toEqual([35]);
  app.unmount();
});

it('tracks a disabled fieldset on an unnamed slider and disconnects when unmounted', async () => {
  let disabled = true;
  let notify: (() => void) | undefined;
  const fieldset = { querySelector: () => null };
  class Observer {
    constructor(private readonly callback: () => void) {}
    observe(target: unknown) { if (target === fieldset) notify = this.callback; }
    disconnect() { notify = undefined; }
  }
  const view = Object.assign(new EventTarget(), { AbortController, MutationObserver: Observer });
  const commits: number[] = [];
  const app = mount(() => h(JSlider, {
    label: 'Volume', name: '', defaultValue: 20, onCommit: value => commits.push(value),
  }), {
    ownerDocument: Object.assign(new EventTarget(), { defaultView: view }),
    closest: (selector: string) => selector === 'fieldset' || disabled ? fieldset : null,
  });
  await nextTick();
  const slider = app.find('role', 'slider');
  expect(slider.attrs.tabindex).toBe(-1);
  expect(slider.attrs['aria-disabled']).toBe(true);
  await slider.send('onKeydown', { key: 'ArrowRight' });
  expect(commits).toEqual([]);
  disabled = false;
  notify?.();
  await nextTick();
  expect(slider.attrs.tabindex).toBe(0);
  expect(slider.attrs['aria-disabled']).toBeUndefined();
  const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, clientX: 70, clientY: 10 };
  await slider.send('onPointerdown', pointer);
  expect(slider.attrs['aria-valuenow']).toBe(70);
  disabled = true;
  notify?.();
  await nextTick();
  expect(slider.attrs['data-held']).toBeFalsy();
  expect(slider.attrs['aria-valuenow']).toBe(20);
  await slider.send('onPointerup', { ...pointer, type: 'pointerup' });
  expect(commits).toEqual([]);
  app.unmount();
  expect(notify).toBeUndefined();
});

it('starts an uninitialized stepper within range and changes it by one step', async () => {
  const app = mount(() => h(JNumberField, {
    label: 'Seats', name: 'seats', min: 2, max: 30, step: 2,
  }));
  const input = app.find('name', 'seats');
  expect(input.attrs.value).toBe(2);
  expect(app.find('class', 'j-num-val').attrs['aria-label']).toBe('Seats: 2');
  expect(app.find('aria-label', 'Decrease Seats').attrs.disabled).toBe(true);
  await app.find('aria-label', 'Increase Seats').send('onClick');
  expect(input.attrs.value).toBe(4);
  app.unmount();
});

it('disables each stepper endpoint and keeps the form and decimal reading together', async () => {
  const app = mount(() => h(JNumberField, {
    label: 'Gain', name: 'gain', min: 0, max: 1, step: .3, defaultValue: 1,
  }));
  const plus = app.find('aria-label', 'Increase Gain');
  const minus = app.find('aria-label', 'Decrease Gain');
  const input = app.find('name', 'gain');
  expect(plus.attrs.disabled).toBe(true);
  for (const value of [.9, .6, .3, 0]) {
    await minus.send('onClick');
    expect(input.attrs.value).toBe(value);
    expect(app.find('class', 'j-num-val').attrs['aria-label']).toBe('Gain: ' + value);
    expect(app.find('class', 'j-rolling-num').attrs['aria-label']).toBe(value.toFixed(1));
  }
  expect(minus.attrs.disabled).toBe(true);
  await plus.send('onClick');
  expect(input.attrs.value).toBe(.3);
  app.unmount();
});
