import {
  cloneVNode, computed, defineComponent, h, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, ssrContextKey, watch, type PropType, type VNodeChild,
} from 'vue';
import { icon, JButton } from './forms.ts';
import { pressEvents, useJuiceAgentNode, useJuiceMotion, useModel } from './runtime.ts';

export type ComposerModel = { id: string; name: string; detail?: string; disabled?: boolean };
export type ComposerAttachment = { id: string; name: string; detail?: string; file?: File };
export type ComposerMessage = { text: string; model: string; attachments: readonly ComposerAttachment[] };
export type ComposerResult = void | boolean | Promise<void | boolean>;
type Tray = 'model' | 'context';
type Operation = 'send' | 'edit' | 'recall';
type ButtonRef = InstanceType<typeof JButton>;
const errors = {
  send: 'Could not send. Your draft is still here.',
  edit: 'Could not update the message. Your edits are still here.',
  recall: 'Could not recall the message. It is still in the conversation.',
};
const sampleModels: ComposerModel[] = [
  { id: 'Frontier Pro', name: 'Frontier Pro', detail: 'Complex tasks and planning' },
  { id: 'Fast Vision', name: 'Fast Vision', detail: 'Images and quick feedback' },
  { id: 'Compact Edge', name: 'Compact Edge', detail: 'Short, focused requests' },
];
const sampleContext: ComposerAttachment[] = [
  { id: 'drawer', name: 'CheckoutDrawer.tsx', detail: 'Checkout interaction' },
  { id: 'notes', name: 'Review notes.md', detail: 'Keyboard and touch feedback' },
  { id: 'theme', name: 'Theme.css', detail: 'Colors and spacing' },
];
const sampleText = 'Refactor the checkout drawer into an inline morph card';
const reviewNote = 'Check keyboard navigation, touch targets and reduced motion.';
function attachmentName(name: string) {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? [name.slice(0, dot), h('wbr'), name.slice(dot)] : name;
}
function uniqueFiles(items: readonly ComposerAttachment[]) {
  return [...new Map(items.map(item => [item.id, item])).values()];
}
const paths = {
  edit: 'M3 21l1-5L16 4a2.8 2.8 0 1 1 4 4L8 20l-5 1ZM14 6l4 4',
  file: 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-7-6Zm0 0v6h7M8 13h8M8 17h6',
  close: 'm6 6 12 12M6 18 18 6',
  clip: 'M21 11 12 20a6 6 0 1 1-8.5-8.5l9-9a4 4 0 1 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8-8',
  chevron: 'm6 9 6 6 6-6',
  check: 'm5 12 4 4L19 6',
  retry: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  send: 'M12 20V4m-7 7 7-7 7 7',
  upload: 'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
  undo: 'm9 4-6 6 6 6M3 10h12a5 5 0 1 1 0 10h-3',
};
function glyph(name: keyof typeof paths, size: number) {
  return icon([h('path', { d: paths[name] })], size);
}
const chevron = (size: number) => cloneVNode(glyph('chevron', size), { class: 'j-reveal-arrow' });
function fold(open: boolean, className: string) {
  return { class: 'j-reveal ' + className, 'data-open': String(open), 'aria-hidden': !open, inert: open ? undefined : '' };
}

let composerSequence = 0;
const optionalFlag = { type: Boolean, default: undefined };

export const JComposer = defineComponent({
  name: 'JComposer',
  props: {
    id: String, modelValue: String, defaultValue: String, model: String, defaultModel: String,
    models: Array as PropType<readonly (ComposerModel | string)[]>,
    context: Array as PropType<readonly ComposerAttachment[]>,
    attachments: Array as PropType<readonly ComposerAttachment[]>,
    defaultAttachments: Array as PropType<readonly ComposerAttachment[]>,
    allowFiles: optionalFlag, accept: String,
    placeholder: { type: String, default: 'Ask a question or describe a task…' },
    ariaLabel: { type: String, default: 'Agent prompt' },
    disabled: Boolean, sendOnEnter: Boolean, clearOnSend: optionalFlag, demo: optionalFlag, showReceipt: optionalFlag,
    // A listener prop preserves @send(text) and lets us await a rejected async handler.
    onSend: Function as PropType<(prompt: string) => unknown>,
    sendMessage: Function as PropType<(message: ComposerMessage) => ComposerResult>,
    editMessage: Function as PropType<(message: ComposerMessage, nextText: string) => ComposerResult>,
    recallMessage: Function as PropType<(message: ComposerMessage) => ComposerResult>,
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    'update:model': (_value: string) => true,
    'update:attachments': (_files: ComposerAttachment[]) => true,
  },
  setup(props, { emit }) {
    // HTML parsing removes one newline immediately after the opening textarea tag.
    const server = !!inject(ssrContextKey, null);
    const { active } = useJuiceMotion();
    const local = computed(() => !props.sendMessage && !props.onSend);
    const sample = computed(() => props.demo ?? (local.value && props.modelValue === undefined &&
      props.defaultValue === undefined && !props.attachments && !props.context));
    const choices = computed<ComposerModel[]>(() =>
      (props.models ?? (sample.value ? sampleModels : ['Claude 4.6', 'Gemini 4', 'Codex']))
        .map(item => typeof item === 'string' ? { id: item, name: item } : item));
    const enabled = computed(() => choices.value.filter(item => !item.disabled));
    const suggestions = computed(() => props.context ?? (sample.value ? sampleContext : []));
    const canPickFiles = computed(() => props.allowFiles ?? (local.value || !!props.sendMessage));
    const text = useModel(() => props.modelValue, props.defaultValue ?? (sample.value ? sampleText : ''),
      value => emit('update:modelValue', value));
    const selected = useModel(() => props.model, props.defaultModel ?? enabled.value[0]?.id ?? '',
      value => emit('update:model', value));
    const files = useModel<readonly ComposerAttachment[]>(() => props.attachments,
      props.defaultAttachments ?? (sample.value && props.context === undefined ? sampleContext.slice(0, 1) : []),
      next => emit('update:attachments', [...next]));
    const model = computed(() => props.model === undefined && props.defaultModel === undefined &&
      !enabled.value.some(option => option.id === selected.value) ? enabled.value[0]?.id ?? '' : selected.value);
    const modelName = (key: string) => choices.value.find(item => item.id === key)?.name ?? key;
    const last = shallowRef<ComposerMessage | null>(null);
    const editing = ref<string | null>(null);
    const recalled = shallowRef<ComposerMessage | null>(null);
    const inspected = ref<string | null>(null);
    const showMessage = ref(false);
    const sentCount = ref(0);
    const notice = ref('');
    const failure = ref<Operation | null>(null);
    const pending = ref<Operation | null>(null);
    const tray = ref<Tray | null>(null);
    const lastTray = ref<Tray | null>(null);
    const menuKind = computed(() => tray.value ?? (active.value ? lastTray.value : null));
    let initialItem: 'first' | 'last' | null = null;
    const excerpt = ref<HTMLButtonElement>();
    const generated = ref<string>();
    onMounted(() => { if (!props.id) generated.value = 'j-composer-' + ++composerSequence; });
    const fieldId = computed(() => props.id || generated.value);
    const input = ref<HTMLTextAreaElement>();
    const root = ref<HTMLDivElement>();
    const picker = ref<HTMLInputElement>();
    const modelButton = ref<ButtonRef>();
    const contextButton = ref<ButtonRef>();
    const panel = ref<HTMLDivElement>();
    const knownText = ref<string | null>(null);
    const composing = ref<string | null>(null);
    const isEditing = computed(() => editing.value !== null && !!last.value);
    const shown = computed(() => composing.value ?? editing.value ?? text.value);
    const locked = computed(() => props.disabled || !!pending.value);
    const canChoose = computed(() => !isEditing.value && enabled.value.length > 0);
    let request: symbol | null = null;
    onBeforeUnmount(() => { request = null; });
    const acknowledged = shallowRef<{ action: 'clear' | 'restore'; message: ComposerMessage } | null>(null);
    // Reconcile against committed props, including changes made by the parent in its callback.
    watch(acknowledged, receipt => {
      if (!receipt) return;
      acknowledged.value = null;
      const previous = receipt.message;
      if (receipt.action === 'restore') {
        if (!text.value || text.value === previous.text) {
          write(previous.text);
          choose(previous.model);
          files.value = uniqueFiles([...files.value, ...previous.attachments]);
          notice.value = 'Recalled to draft';
        } else {
          recalled.value = previous;
          notice.value = 'Recalled. Your draft is unchanged.';
        }
      } else if (text.value === previous.text && model.value === previous.model &&
        files.value.length === previous.attachments.length && files.value.every((file, index) =>
          file.id === previous.attachments[index]?.id && file.file === previous.attachments[index]?.file)) {
        write('');
        if (files.value.length) files.value = [];
      }
    }, { flush: 'post' });

    watch([locked, isEditing], () => {
      if (locked.value || isEditing.value) tray.value = null;
    });
    watch(tray, (which, _, cleanup) => {
      const menu = panel.value;
      const doc = root.value?.ownerDocument;
      if (!which || !menu || !doc) return;
      const items = menu.querySelectorAll<HTMLButtonElement>('button:enabled');
      const target = initialItem === 'last' ? items[items.length - 1] :
        initialItem === 'first' ? items[0] :
          menu.querySelector<HTMLButtonElement>('[aria-checked="true"]:enabled') ?? items[0];
      initialItem = null;
      if (target) menu.scrollTop = Math.max(0, target.offsetTop + target.offsetHeight - menu.clientHeight);
      target?.focus({ preventScroll: active.value });
      function dismiss(e: Event) {
        const node = e.target as Node;
        // WebKit may focus a host ancestor between a tap on a menu button and its click.
        if (e.type === 'focusin' && node.contains(menu ?? null)) return;
        if (!menu?.contains(node) && !modelButton.value?.$el?.contains(node) &&
          !contextButton.value?.$el?.contains(node)) tray.value = null;
      }
      doc.addEventListener('pointerdown', dismiss, true);
      doc.addEventListener('focusin', dismiss, true);
      cleanup(() => {
        doc.removeEventListener('pointerdown', dismiss, true);
        doc.removeEventListener('focusin', dismiss, true);
      });
    }, { flush: 'post' });

    function focusInput() {
      void nextTick(() => input.value?.focus?.());
    }
    function closeMenu() {
      (tray.value === 'model' ? modelButton : contextButton).value?.focus();
      tray.value = null;
    }
    function menuKey(event: KeyboardEvent) {
      if (event.key === 'Escape' || event.key === 'Tab') {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); }
        closeMenu();
        return;
      }
      const items = Array.from(panel.value?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? []);
      const at = items.indexOf(event.target as HTMLButtonElement);
      if (!items.length || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
        (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
    function trigger(which: Tray) {
      return {
        'aria-haspopup': 'menu' as const, 'aria-expanded': tray.value === which,
        'aria-controls': fieldId.value && tray.value === which ? fieldId.value + '-menu' : undefined,
        onClick: () => {
          if (tray.value === which) return closeMenu();
          lastTray.value = which;
          tray.value = which;
        },
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          initialItem = event.key === 'ArrowUp' ? 'last' : 'first';
          lastTray.value = which;
          tray.value = which;
        },
      };
    }
    function write(next: string, agent = false) {
      knownText.value = agent ? next : null;
      text.value = next;
    }
    function type(next: unknown, agent = false) {
      if (typeof next !== 'string' || props.disabled || request ||
        (agent && (isEditing.value || composing.value !== null))) return false;
      notice.value = '';
      failure.value = null;
      if (isEditing.value) editing.value = next;
      else write(next, agent);
      return true;
    }
    function choose(key: string) {
      if (!canChoose.value || props.disabled || request || !enabled.value.some(item => item.id === key)) return false;
      selected.value = key;
      return true;
    }
    function cycleModel() {
      const index = enabled.value.findIndex(item => item.id === model.value);
      const next = enabled.value[(index + 1) % enabled.value.length];
      return next && next.id !== model.value ? choose(next.id) : false;
    }
    function attach(next: readonly ComposerAttachment[]) {
      if (isEditing.value || locked.value || request) return;
      files.value = uniqueFiles(next);
      inspected.value = null;
      tray.value = null;
      focusInput();
    }
    function toggleFile(item: ComposerAttachment) {
      attach(files.value.some(file => file.id === item.id)
        ? files.value.filter(file => file.id !== item.id) : [...files.value, item]);
    }

    function perform(operation: Operation, task: () => unknown, done: () => void, fromUI: boolean) {
      if (request || props.disabled) return false;
      const token = Symbol();
      request = token;
      tray.value = null;
      notice.value = '';
      failure.value = null;
      let asyncResult = false;
      function settle(ok: boolean) {
        if (request !== token) return;
        request = null;
        pending.value = null;
        if (fromUI && (!asyncResult || root.value?.contains(root.value.ownerDocument.activeElement))) focusInput();
        if (ok) done();
        else failure.value = operation;
      }
      let result: unknown;
      try {
        result = task();
        asyncResult = result != null && typeof (result as PromiseLike<unknown>).then === 'function';
      } catch {
        settle(false);
        return false;
      }
      if (asyncResult) {
        pending.value = operation;
        void Promise.resolve(result).then(value => settle(value !== false), () => settle(false));
      } else settle(result !== false);
      return result !== false;
    }
    function submit(fromUI = false) {
      if (composing.value !== null || props.disabled || request || acknowledged.value || (isEditing.value && !fromUI)) return false;
      const prior = last.value;
      if (editing.value !== null && prior) {
        const next = editing.value.trim();
        if (!next || next === prior.text) return false;
        return perform('edit', () => props.editMessage?.(prior, next), () => {
          last.value = { ...prior, text: next };
          editing.value = null;
          notice.value = 'Message updated';
        }, fromUI);
      }
      const sent = { text: text.value, model: model.value, attachments: [...files.value] };
      if (!sent.text.trim()) return;
      return perform('send', () => props.sendMessage ? props.sendMessage(sent) : props.onSend?.(sent.text), () => {
        if (props.clearOnSend ?? (!!props.sendMessage || !props.onSend)) acknowledged.value = { action: 'clear', message: sent };
        sentCount.value++;
        last.value = (props.showReceipt ?? (local.value || !!props.editMessage || !!props.recallMessage)) ? sent : null;
        showMessage.value = false;
        inspected.value = null;
        recalled.value = null;
        notice.value = local.value ? 'Sent locally' : 'Sent';
      }, fromUI);
    }
    function editLast() {
      if (!last.value || locked.value || (!local.value && !props.editMessage)) return;
      failure.value = null;
      notice.value = '';
      tray.value = null;
      inspected.value = null;
      editing.value = last.value.text;
      focusInput();
    }
    function cancelEdit() {
      if (locked.value) return;
      editing.value = null;
      inspected.value = null;
      failure.value = null;
      focusInput();
    }
    function recall() {
      const prior = last.value;
      if (!prior || (!local.value && !props.recallMessage)) return;
      perform('recall', () => props.recallMessage?.(prior), () => {
        acknowledged.value = { action: 'restore', message: prior };
        last.value = null;
      }, true);
    }
    function handleKey(event: KeyboardEvent) {
      if (composing.value !== null || event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Escape' && isEditing.value) {
        event.preventDefault();
        event.stopPropagation();
        cancelEdit();
      }
      if (event.key === 'ArrowUp' && !shown.value && !isEditing.value && last.value && (local.value || props.editMessage)) {
        event.preventDefault();
        editLast();
      }
      if (event.key === 'Enter' && !event.shiftKey && !event.altKey && (props.sendOnEnter || event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (!event.repeat) submit(true);
      }
    }

    useJuiceAgentNode(() => props.id, 'Composer', () => ({
      text: knownText.value === text.value ? text.value : '', model: model.value, sentCount: sentCount.value,
    }), { type: (next: unknown) => type(next, true), cycleModel, submit: () => submit() });

    function menuItem(item: ComposerModel | ComposerAttachment, checked: boolean, onClick: () => void) {
      return h('button', {
        key: item.id, type: 'button', tabindex: -1, class: 'j-composer-option j-press-row', ...pressEvents,
        role: menuKind.value === 'model' ? 'menuitemradio' : 'menuitemcheckbox',
        'aria-checked': checked, disabled: 'disabled' in item && item.disabled, onClick,
      }, [
        h('span', [h('strong', item.name), item.detail && h('small', item.detail)]),
        checked && glyph('check', 16),
      ]);
    }
    function action(label: string, symbol: keyof typeof paths, onClick: () => void, small = false) {
      return h(JButton, {
        size: small ? 'icon-xs' : 'icon-sm', variant: 'ghost', class: 'j-icon-btn',
        'aria-label': label, title: label, disabled: locked.value, onClick,
      }, () => glyph(symbol, small ? 14 : 15));
    }

    return () => {
      const prior = last.value;
      const currentFiles = isEditing.value && prior ? prior.attachments : files.value;
      const selectedModel = isEditing.value && prior ? prior.model : model.value;
      const canSubmit = !props.disabled && !!shown.value.trim() && (!isEditing.value || shown.value.trim() !== prior?.text);
      const sendLabel = pending.value === 'send' ? 'Sending' : pending.value === 'edit' ? 'Saving edits' :
        isEditing.value ? 'Save edits' : failure.value === 'send' ? 'Retry send' : 'Send prompt';
      const hint = props.sendOnEnter ? 'Enter to send' : '⌘ / Ctrl + Enter';
      const uid = fieldId.value;
      const hintId = uid && uid + '-notice';
      const message = pending.value === 'recall' ? 'Recalling message…' : pending.value === 'send' ? 'Sending…' :
        pending.value === 'edit' ? 'Saving edits…' : failure.value ? errors[failure.value] : notice.value;
      const receiptId = uid && uid + '-message';
      const toolbar: VNodeChild[] = [];
      if (!isEditing.value && (canPickFiles.value || suggestions.value.length > 0)) {
        toolbar.push(h(JButton, {
          ref: contextButton, class: 'j-icon-btn', size: 'icon', variant: 'secondary', ...trigger('context'),
          disabled: locked.value, 'aria-label': 'Attach context', title: 'Attach context',
        }, () => glyph('clip', 17)));
      }
      if (canPickFiles.value && !isEditing.value) toolbar.push(h('input', {
        hidden: true, type: 'file', multiple: true, accept: props.accept, ref: picker,
        onChange(event: Event) {
          const target = event.target as HTMLInputElement;
          const picked = Array.from(target.files ?? [], file => ({
            id: 'local:' + file.name + ':' + file.size + ':' + file.lastModified, name: file.name, file,
          }));
          if (picked.length) attach([...files.value, ...picked]);
          target.value = '';
        },
      }));
      toolbar.push(canChoose.value ? h(JButton, {
        ref: modelButton, ...trigger('model'), disabled: locked.value, variant: 'ghost', class: 'j-composer-model',
        'aria-label': 'Change model, currently ' + modelName(selectedModel), title: modelName(selectedModel),
      }, () => [h('span', modelName(selectedModel) || 'Choose model'), chevron(16)]) :
        h('span', { class: 'j-composer-fixed' }, modelName(selectedModel)));
      toolbar.push(h('span', { class: 'j-composer-shortcut', 'aria-hidden': true }, hint));
      toolbar.push(h(JButton, {
        class: 'j-icon-btn j-composer-submit', variant: 'signal', size: 'icon-lg', 'aria-label': sendLabel,
        title: sendLabel + ' · ' + hint, loading: !!pending.value && pending.value !== 'recall',
        disabled: !canSubmit || pending.value === 'recall', onClick: () => submit(true),
      }, () => isEditing.value ? glyph('check', 19) : failure.value === 'send' ? glyph('retry', 17) : glyph('send', 20)));

      return h('div', {
        ref: root, id: props.id, class: 'j-slab j-composer j-composer-box',
        'data-animate': active.value ? undefined : 'off',
        'data-busy': !!pending.value, 'data-disabled': props.disabled || undefined,
      }, [
        isEditing.value && h('div', { class: 'j-composer-edit' }, [
          h('span', [glyph('edit', 14), 'Editing last message']),
          h(JButton, { variant: 'ghost', size: 'sm', disabled: locked.value, onClick: cancelEdit }, () => 'Cancel'),
        ]),
        currentFiles.length > 0 && h('div', {
          class: 'j-composer-files', role: 'group', 'aria-label': 'Attached context',
        }, currentFiles.map((file, index) => h('div', {
          key: file.id, class: 'j-composer-file', 'data-open': String(inspected.value === file.id),
        }, [
          h('button', {
            type: 'button', ...pressEvents, class: 'j-composer-file-info j-press-row', 'aria-expanded': inspected.value === file.id,
            'aria-controls': uid && uid + '-file-' + index, title: file.name, disabled: props.disabled,
            onClick() { inspected.value = inspected.value === file.id ? null : file.id; },
          }, [glyph('file', 15), h('span', attachmentName(file.name)), chevron(14)]),
          !isEditing.value && action('Remove ' + file.name, 'close', () => toggleFile(file), true),
          h('div', { ...fold(inspected.value === file.id, 'j-composer-file-detail'), id: uid && uid + '-file-' + index },
            h('div', h('small', file.detail ?? (file.file ?
              (file.file.type || 'File') + ' · ' + file.file.size.toLocaleString('en-US') + ' bytes' : 'Attached context')))),
        ]))),
        h('div', { class: 'j-composer-field' }, [
          h('div', { 'aria-hidden': true }, shown.value + ' '),
          h('textarea', {
            ref: input, 'aria-label': isEditing.value ? 'Edit last message' : props.ariaLabel,
            'aria-describedby': failure.value ? hintId : undefined,
            'aria-keyshortcuts': props.sendOnEnter ? 'Enter Control+Enter Meta+Enter' : 'Control+Enter Meta+Enter',
            rows: 2, value: server && /^[\r\n]/.test(shown.value) ? '\n' + shown.value : shown.value,
            placeholder: props.placeholder, disabled: props.disabled, readonly: !!pending.value,
            onInput(event: InputEvent) {
              const next = (event.target as HTMLTextAreaElement).value;
              if (event.isComposing || composing.value !== null) composing.value = next;
              else type(next);
            },
            onCompositionstart: () => { composing.value = shown.value; },
            onCompositionend(event: CompositionEvent) {
              composing.value = null;
              const next = (event.target as HTMLTextAreaElement).value;
              if (next !== (editing.value ?? text.value)) type(next);
            },
            onKeydown: handleKey,
          }),
        ]),
        h('div', { class: 'j-composer-choices' }, [
          h('div', { class: 'j-composer-controls' }, toolbar),
          h('div', {
            ...fold(!!tray.value, 'j-composer-tray'),
            onTransitionend(event: TransitionEvent) {
              if (event.target !== event.currentTarget || event.propertyName !== 'grid-template-rows') return;
              if (!tray.value) lastTray.value = null;
              else panel.value?.querySelector(':focus-visible')?.scrollIntoView({ block: 'nearest' });
            },
          }, h('div', [menuKind.value && h('div', {
              class: 'j-composer-menu', role: 'menu', id: uid && uid + '-menu',
              ref: panel, onKeydown: menuKey, 'aria-label': menuKind.value === 'model' ? 'Choose a model' : 'Attach context',
            }, menuKind.value === 'model' ? choices.value.map(item =>
              menuItem(item, item.id === selectedModel, () => { choose(item.id); closeMenu(); })) : [
              canPickFiles.value && h('button', {
                type: 'button', role: 'menuitem', tabindex: -1, class: 'j-composer-option j-press-row', ...pressEvents,
                onClick() { closeMenu(); picker.value?.click(); },
              }, [h('span', h('strong', 'Choose files')), glyph('upload', 15)]),
              ...suggestions.value.map(item => menuItem(item, files.value.some(file => file.id === item.id), () => toggleFile(item))),
              sample.value && !text.value.includes(reviewNote) && h('button', {
                type: 'button', ...pressEvents, role: 'menuitem', tabindex: -1, class: 'j-composer-option j-press-row',
                onClick() {
                  type(text.value ? text.value + '\n' + reviewNote : reviewNote);
                  tray.value = null;
                  focusInput();
                },
              }, [
                h('span', [h('strong', 'Add review criteria'), h('small', 'Append keyboard, touch and motion checks')]),
                glyph('edit', 15),
              ]),
            ])])),
        ]),
        message && h('div', { id: hintId, class: 'j-composer-notice', role: failure.value ? 'alert' : 'status' }, [
          !failure.value && !pending.value && glyph('check', 14), message,
        ]),
        prior && !isEditing.value && h('div', { class: 'j-composer-receipt' }, [
          h('button', {
            ref: excerpt, type: 'button', ...pressEvents, class: 'j-composer-excerpt j-press-row', 'aria-controls': receiptId,
            'aria-expanded': showMessage.value, onClick() { showMessage.value = !showMessage.value; },
          }, [
            h('small', modelName(prior.model) + (prior.attachments.length ? ' · ' + prior.attachments.length + ' attached' : '')),
            h('span', showMessage.value ? 'Hide message' : prior.text),
            chevron(16),
          ]),
          (local.value || props.editMessage) && action('Edit last message', 'edit', editLast),
          (local.value || props.recallMessage) && action('Recall message', 'undo', recall),
          h('div', { id: receiptId, ...fold(showMessage.value, 'j-composer-detail') },
            h('div', h('div', {
              class: 'j-composer-full', tabindex: 0, role: 'region', 'aria-label': 'Sent message',
              onKeydown(event: KeyboardEvent) {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                excerpt.value?.focus({ preventScroll: true });
                showMessage.value = false;
              },
            }, [prior.text, prior.attachments.length > 0 && h('small', prior.attachments.map(file => file.name).join(' · '))]))),
        ]),
        recalled.value !== null && h(JButton, {
          variant: 'secondary', disabled: locked.value,
          onClick() {
            if (recalled.value === null) return;
            type(text.value ? text.value + '\n' + recalled.value.text : recalled.value.text);
            files.value = uniqueFiles([...files.value, ...recalled.value.attachments]);
            recalled.value = null;
            focusInput();
          },
        }, () => 'Insert recalled text'),
      ]);
    };
  },
});
