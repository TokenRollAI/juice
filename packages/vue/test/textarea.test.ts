import { createRenderer, createSSRApp, h, nextTick, ref, shallowRef, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JTextarea } from '../src/index.ts';

const render = (view: () => VNode) => renderToString(createSSRApp({ render: view }));

describe('JTextarea', () => {
  it('renders multiline text safely and associates native attributes, instructions and errors with the control', async () => {
    const html = await render(() => h(JTextarea, {
      id: 'notes', label: 'Notes', modelValue: '\nReview <files>\nSecond line', defaultValue: 'Unused',
      name: 'body', form: 'editor', required: true, rows: 4, maxlength: 500, class: 'draft',
      hint: 'Include dates', error: 'Add a date', 'aria-describedby': 'instructions', 'aria-invalid': false,
    }));
    const field = html.match(/<textarea[^>]*>/)?.[0];
    expect(html).toContain('<label for="notes">Notes</label>');
    expect(html).toContain('class="j-input-box j-textarea-box" data-invalid="true"');
    for (const attr of ['id="notes"', 'name="body"', 'form="editor"', ' required', 'rows="4"', 'maxlength="500"',
      'draft', 'j-input-el', 'aria-invalid="true"', 'aria-describedby="instructions notes-hint notes-error"']) {
      expect(field).toContain(attr);
    }
    expect(html).toContain('id="notes-hint"');
    expect(html).toMatch(/id="notes-error"[^>]*aria-live="polite"[^>]*><span>Add a date/);
    expect(html).toContain('>\n\nReview &lt;files&gt;\nSecond line</textarea>');
    expect(html).not.toContain('Unused');
  });

  it('keeps generated IDs stable within each SSR tree and preserves external validity and descriptions', async () => {
    const view = () => h('form', [
      h(JTextarea, { label: 'Draft', defaultValue: 'First\nSecond', readonly: true, 'aria-invalid': 'false' }),
      h(JTextarea, { label: 'Recap', 'aria-describedby': 'tip', 'aria-invalid': 'spelling', disabled: true }),
    ]);
    const html = await render(view);
    expect(await render(view)).toBe(html);
    const ids = [...html.matchAll(/<label for="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(html).toContain('id="' + id + '"');
    expect(html).toMatch(/<textarea[^>]* readonly[^>]*>First\nSecond<\/textarea>/);
    expect(html).toMatch(/<textarea[^>]* disabled/);
    expect(html).toContain('aria-describedby="tip"');
    expect(html).toContain('aria-invalid="spelling"');
    expect(html.match(/data-invalid="true"/g)).toHaveLength(1);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('reconciles a controlled edit even when normalization leaves the owner value unchanged', async () => {
    const title = ref('First line');
    const { field, input, unmount } = mount(() => h(JTextarea, {
      modelValue: title.value, 'onUpdate:modelValue': (next) => { title.value = next.replace(/\n/g, ' '); },
    }));
    await input('First\nline');
    expect(field.value).toBe('First line');
    await input('First\nline revised');
    expect(field.value).toBe('First line revised');
    unmount();
  });

  it('commits an IME candidate only when composition ends and exposes native focus and selection', async () => {
    const value = ref('Draft');
    const control = shallowRef<InstanceType<typeof JTextarea>>();
    const changes: string[] = [];
    const { field, input, unmount } = mount(() => h(JTextarea, {
      ref: control, modelValue: value.value,
      'onUpdate:modelValue': (next) => { changes.push(next); value.value = next; },
    }));
    expect(field.value).toBe('Draft');
    field.dispatchEvent(new Event('compositionstart'));
    await input('Draft zhong');
    expect(changes).toEqual([]);
    field.value = 'Draft 中文';
    field.dispatchEvent(new Event('compositionend'));
    await nextTick();
    expect(changes).toEqual(['Draft 中文']);
    value.value = 'Updated\nby owner';
    await nextTick();
    expect(field.value).toBe(value.value);
    control.value?.focus({ preventScroll: true });
    control.value?.select();
    expect(field.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(field.select).toHaveBeenCalledOnce();
    unmount();
  });

  it('honors canceled resets, restores the default only when uncontrolled and detaches the form listener', async () => {
    const changes: string[] = [];
    const owner = ref<string>();
    const { field, input, reset, unmount } = mount(() => h(JTextarea, {
      modelValue: owner.value, defaultValue: 'Original', 'onUpdate:modelValue': (next) => changes.push(next),
    }));
    await input('New draft');
    await reset(true);
    expect(field.value).toBe('New draft');
    await reset();
    expect(field.value).toBe('Original');
    owner.value = 'Controlled';
    await nextTick();
    await reset();
    expect(field.value).toBe('Controlled');
    expect(changes).toEqual(['New draft', 'Original']);
    unmount();
    await reset();
    expect(field.value).toBe('');
  });

  it('waits for the native reset action when the browser flushes Vue during event dispatch', async () => {
    const { field, input, unmount } = mount(() => h(JTextarea, { defaultValue: 'Original' }));
    let paint: FrameRequestCallback | undefined;
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { paint = fn; });
    await input('Edited');
    const reset = new Event('reset', { cancelable: true });
    Object.defineProperty(reset, 'eventPhase', { value: Event.AT_TARGET });
    field.form.dispatchEvent(reset);
    await nextTick();
    expect(field.value).toBe('Edited');
    field.value = '';
    paint?.(0);
    expect(field.value).toBe('Original');
    unmount();
  });
});

// Vue's native vModelText directive handles real input/composition events on this small host.
function mount(view: () => VNode) {
  vi.stubGlobal('document', { activeElement: null });
  const form = new EventTarget();
  const field = Object.assign(new EventTarget(), { form, value: '', focus: vi.fn(), select: vi.fn() });
  const node = () => new EventTarget();
  const app = createRenderer<EventTarget, EventTarget>({
    createElement: (tag) => tag === 'textarea' ? field : node(),
    createText: node, createComment: node, parentNode: () => null, nextSibling: () => null,
    insert() {}, remove() {}, patchProp() {}, setText() {}, setElementText() {},
  }).createApp({ render: view });
  app.mount(node());
  return {
    field,
    async input(value: string) {
      field.value = value;
      field.dispatchEvent(new Event('input'));
      await nextTick();
    },
    async reset(cancel = false) {
      if (cancel) form.addEventListener('reset', (event) => event.preventDefault(), { once: true });
      if (form.dispatchEvent(new Event('reset', { cancelable: true }))) field.value = '';
      await nextTick();
      await nextTick();
    },
    unmount: () => app.unmount(),
  };
}
