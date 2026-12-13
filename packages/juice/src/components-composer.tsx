'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, Check, ChevronDown, FileText, Paperclip, Pencil, RotateCcw, Undo2, Upload, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button, IconButton } from './button.tsx';
import { useControllableState, useIsomorphicLayoutEffect, useJuiceAgentNode, useJuiceMotionEnabled } from './behaviors.tsx';
import { inertValue } from './react-compat.ts';
import { pressEvents } from './press.ts';

export type ComposerModel = { id: string; name: string; detail?: string; disabled?: boolean };
export type ComposerAttachment = { id: string; name: string; detail?: string; file?: File };
export type ComposerMessage = { text: string; model: string; attachments: readonly ComposerAttachment[] };
export type ComposerResult = void | boolean | Promise<void | boolean>;
export type ComposerProps = {
  id?: string;
  className?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  model?: string;
  defaultModel?: string;
  models?: readonly (ComposerModel | string)[];
  onModelChange?: (model: string) => void;
  /** Context suggestions. No document is read or uploaded by the composer. */
  context?: readonly ComposerAttachment[];
  attachments?: readonly ComposerAttachment[];
  defaultAttachments?: readonly ComposerAttachment[];
  onAttachmentsChange?: (attachments: ComposerAttachment[]) => void;
  allowFiles?: boolean;
  accept?: string;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  sendOnEnter?: boolean;
  clearOnSend?: boolean;
  showReceipt?: boolean;
  /** Legacy single-text callback. Use sendMessage instead to receive the chosen model and files. */
  onSend?: (prompt: string) => unknown;
  /** Return false or reject to keep the draft. Only one operation runs at a time. */
  sendMessage?: (message: ComposerMessage) => ComposerResult;
  editMessage?: (message: ComposerMessage, nextText: string) => ComposerResult;
  recallMessage?: (message: ComposerMessage) => ComposerResult;
  /** Seed the offline example. By default only the standalone composer starts with example content. */
  demo?: boolean;
};

function attachmentName(name: string) {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? <>{name.slice(0, dot)}<wbr />{name.slice(dot)}</> : name;
}

const baseModels: ComposerModel[] = [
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
type Tray = 'model' | 'context';
type Operation = 'send' | 'edit' | 'recall';
const errors: Record<Operation, string> = {
  send: 'Could not send. Your draft is still here.',
  edit: 'Could not update the message. Your edits are still here.',
  recall: 'Could not recall the message. It is still in the conversation.',
};

function uniqueFiles(items: readonly ComposerAttachment[]) {
  return [...new Map(items.map(item => [item.id, item])).values()];
}

export function Composer({
  id = 'ai-composer', className, value, defaultValue, onChange, model, defaultModel, models = baseModels,
  onModelChange, context, attachments, defaultAttachments, onAttachmentsChange, allowFiles, accept,
  placeholder = 'Ask a question or describe a task…', ariaLabel = 'Agent Prompt', disabled = false,
  sendOnEnter = false, clearOnSend, showReceipt, onSend, sendMessage, editMessage, recallMessage, demo,
}: ComposerProps = {}) {
  const local = !sendMessage && !onSend;
  const sample = demo ?? (local && value === undefined && defaultValue === undefined && !attachments && !context);
  const choices = models.map(item => typeof item === 'string' ? { id: item, name: item } as ComposerModel : item);
  const enabled = choices.filter(item => !item.disabled);
  const suggestions = context ?? (sample ? sampleContext : []);
  const canPickFiles = allowFiles ?? (local || !!sendMessage || !!onAttachmentsChange);
  const [text, setText] = useControllableState({ value, defaultValue: defaultValue ?? (sample ? sampleText : ''), onChange });
  const [selected, setSelected] = useControllableState({
    value: model, defaultValue: defaultModel ?? enabled[0]?.id ?? '', onChange: onModelChange,
  });
  const [files, setFiles] = useControllableState<readonly ComposerAttachment[]>({
    value: attachments,
    defaultValue: defaultAttachments ?? (sample && context === undefined ? sampleContext.slice(0, 1) : []),
    onChange: next => onAttachmentsChange?.([...next]),
  });
  const activeModel = model === undefined && !enabled.some(item => item.id === selected) && defaultModel === undefined
    ? (enabled[0]?.id ?? '') : selected;
  const [last, setLast] = useState<ComposerMessage | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [recalled, setRecalled] = useState<ComposerMessage | null>(null);
  const [inspected, setInspected] = useState<string | null>(null);
  const [showMessage, setShowMessage] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState<Operation | null>(null);
  const [pending, setPending] = useState<Operation | null>(null);
  const [tray, setTray] = useState<Tray | null>(null);
  const [lastTray, setLastTray] = useState<Tray | null>(null);
  const initialItem = useRef<'first' | 'last' | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const modelButton = useRef<HTMLButtonElement>(null);
  const contextButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const hintId = useId();
  const receiptId = useId();
  const excerpt = useRef<HTMLButtonElement>(null);
  const composing = useRef(false);
  const [candidate, setCandidate] = useState<string | null>(null);
  const request = useRef<symbol | null>(null);
  const acknowledged = useRef<{ action: 'clear' | 'restore'; message: ComposerMessage } | null>(null);
  const focusRequested = useRef(false);
  const knownText = useRef<string | null>(null);
  const live = useRef<ComposerMessage>({ text, model: activeModel, attachments: files });
  const motionEnabled = useJuiceMotionEnabled();
  const menuKind = tray ?? (motionEnabled ? lastTray : null);
  const isEditing = editing !== null && last !== null;
  const shown = candidate ?? (isEditing ? editing : text);
  const currentFiles = isEditing ? last.attachments : files;
  const currentModel = isEditing ? last.model : activeModel;
  const modelName = (key: string) => choices.find(item => item.id === key)?.name ?? key;
  const locked = disabled || !!pending;
  const readOnly = !isEditing && value !== undefined && !onChange;
  const canAttach = !isEditing && (attachments === undefined || !!onAttachmentsChange);
  const canChoose = !isEditing && (model === undefined || !!onModelChange) && enabled.length > 0;

  useIsomorphicLayoutEffect(() => {
    live.current = { text, model: activeModel, attachments: files };
    // The parent may replace its controlled draft in the same batch as the acknowledgement.
    const receipt = acknowledged.current;
    if (receipt) {
      acknowledged.current = null;
      const previous = receipt.message;
      if (receipt.action === 'restore') {
        if (!readOnly && (!text || text === previous.text)) {
          write(previous.text);
          if (canChoose) choose(previous.model);
          if (canAttach) setFiles(uniqueFiles([...files, ...previous.attachments]));
          setNotice('Recalled to draft');
        } else {
          setRecalled(previous);
          setNotice('Recalled. Your draft is unchanged.');
        }
      } else if (text === previous.text && activeModel === previous.model &&
        files.length === previous.attachments.length && files.every((file, index) =>
          file.id === previous.attachments[index]?.id && file.file === previous.attachments[index]?.file)) {
        if (!readOnly) write('');
        if (canAttach && files.length) setFiles([]);
      }
    }
    if (focusRequested.current) {
      focusRequested.current = false;
      input.current?.focus();
    }
  });
  useEffect(() => () => { request.current = null; }, []);
  useEffect(() => {
    if (locked || isEditing) setTray(null);
  }, [locked, isEditing]);
  useIsomorphicLayoutEffect(() => {
    if (!tray) return;
    const menu = panel.current;
    const doc = root.current?.ownerDocument;
    if (!menu || !doc) return;
    const items = menu.querySelectorAll<HTMLButtonElement>('button:enabled');
    const target = initialItem.current === 'last' ? items[items.length - 1] :
      initialItem.current === 'first' ? items[0] :
        menu.querySelector<HTMLButtonElement>('[aria-checked="true"]:enabled') ?? items[0];
    initialItem.current = null;
    if (target) menu.scrollTop = Math.max(0, target.offsetTop + target.offsetHeight - menu.clientHeight);
    target?.focus({ preventScroll: motionEnabled });
    function dismiss(e: Event) {
      const node = e.target as Node;
      // WebKit may focus a host ancestor between a tap on a menu button and its click.
      if (e.type === 'focusin' && node.contains(menu ?? null)) return;
      if (!menu?.contains(node) && !modelButton.current?.contains(node) && !contextButton.current?.contains(node)) {
        setTray(null);
      }
    }
    doc.addEventListener('pointerdown', dismiss, true);
    doc.addEventListener('focusin', dismiss, true);
    return () => {
      doc.removeEventListener('pointerdown', dismiss, true);
      doc.removeEventListener('focusin', dismiss, true);
    };
  }, [tray, motionEnabled]);

  function closeMenu() {
    (tray === 'model' ? modelButton : contextButton).current?.focus();
    setTray(null);
  }
  function menuKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); }
      closeMenu();
      return;
    }
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
    const at = items.indexOf(event.target as HTMLButtonElement);
    if (!items.length || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
      (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  }
  function trigger(which: Tray) {
    return {
      'aria-expanded': tray === which,
      'aria-haspopup': 'menu' as const,
      'aria-controls': tray === which ? menuId : undefined,
      onClick: () => {
        if (tray === which) return closeMenu();
        setLastTray(which);
        setTray(which);
      },
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        initialItem.current = e.key === 'ArrowUp' ? 'last' : 'first';
        setLastTray(which);
        setTray(which);
      },
    };
  }

  function write(next: string, fromAgent = false) {
    knownText.current = fromAgent ? next : null;
    live.current = { ...live.current, text: next };
    setText(next);
  }
  function type(next: unknown, fromAgent = false) {
    if (typeof next !== 'string' || disabled || request.current || readOnly ||
      (fromAgent && (isEditing || composing.current))) return false;
    setNotice('');
    setFailure(null);
    if (isEditing) setEditing(next);
    else write(next, fromAgent);
    return true;
  }
  function choose(key: string) {
    if (!canChoose || disabled || request.current || !enabled.some(item => item.id === key)) return false;
    live.current = { ...live.current, model: key };
    setSelected(key);
    return true;
  }
  function cycleModel() {
    const index = enabled.findIndex(item => item.id === live.current.model);
    const next = enabled[(index + 1) % enabled.length];
    return next && next.id !== live.current.model ? choose(next.id) : false;
  }
  function attach(next: readonly ComposerAttachment[]) {
    if (!canAttach || locked || request.current) return;
    const updated = uniqueFiles(next);
    live.current = { ...live.current, attachments: updated };
    setFiles(updated);
    setInspected(null);
    setTray(null);
    input.current?.focus();
  }
  function toggleFile(item: ComposerAttachment) {
    const current = live.current.attachments;
    attach(current.some(file => file.id === item.id)
      ? current.filter(file => file.id !== item.id) : [...current, item]);
  }

  // Capture a single request before calling the host, including synchronous callbacks.
  function perform(operation: Operation, task: () => unknown, done: () => void, fromUI: boolean) {
    if (request.current || disabled) return false;
    const token = Symbol();
    request.current = token;
    setTray(null);
    setNotice('');
    setFailure(null);
    function settle(ok: boolean) {
      if (request.current !== token) return;
      request.current = null;
      setPending(null);
      if (fromUI && (!asyncResult || root.current?.contains(root.current.ownerDocument.activeElement))) {
        focusRequested.current = true;
      }
      if (ok) done();
      else setFailure(operation);
    }
    let asyncResult = false;
    let result: unknown;
    try {
      result = task();
      asyncResult = result != null && typeof (result as PromiseLike<unknown>).then === 'function';
    } catch {
      settle(false);
      return false;
    }
    if (asyncResult) {
      setPending(operation);
      void Promise.resolve(result).then(value => settle(value !== false), () => settle(false));
    } else settle(result !== false);
    return result !== false;
  }

  function submit(fromUI = false) {
    if (composing.current || disabled || request.current || acknowledged.current || (isEditing && !fromUI)) return false;
    if (isEditing) {
      const next = editing.trim();
      if (!next || next === last.text) return false;
      return perform('edit', () => editMessage?.(last, next), () => {
        setLast({ ...last, text: next });
        setEditing(null);
        setNotice('Message updated');
      }, fromUI);
    }
    const sent = { ...live.current, attachments: [...live.current.attachments] };
    if (!sent.text.trim()) return;
    return perform('send', () => sendMessage ? sendMessage(sent) : onSend?.(sent.text), () => {
      if (clearOnSend ?? (!!sendMessage || !onSend)) acknowledged.current = { action: 'clear', message: sent };
      setSentCount(count => count + 1);
      setLast((showReceipt ?? (local || !!editMessage || !!recallMessage)) ? sent : null);
      setShowMessage(false);
      setInspected(null);
      setRecalled(null);
      setNotice(local ? 'Sent locally' : 'Sent');
    }, fromUI);
  }

  function editLast() {
    if (!last || locked || (!local && !editMessage)) return;
    setFailure(null);
    setNotice('');
    setTray(null);
    setInspected(null);
    setEditing(last.text);
    focusRequested.current = true;
  }
  function cancelEdit() {
    if (locked) return;
    setEditing(null);
    setInspected(null);
    setFailure(null);
    focusRequested.current = true;
  }
  function recall() {
    if (!last || (!local && !recallMessage)) return;
    perform('recall', () => recallMessage?.(last), () => {
      acknowledged.current = { action: 'restore', message: last };
      setLast(null);
    }, true);
  }
  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === 'Escape' && isEditing) {
      event.preventDefault();
      event.stopPropagation();
      cancelEdit();
    }
    if (event.key === 'ArrowUp' && !shown && !isEditing && last && (local || editMessage)) {
      event.preventDefault();
      editLast();
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.altKey && (sendOnEnter || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (!event.repeat) submit(true);
    }
  }

  // Preserve the legacy bridge shape but never echo hand-written text, files or previous messages.
  useJuiceAgentNode(id, 'Composer', {
    text: knownText.current === text ? text : '', model: activeModel, attached: files.length > 0, sentCount,
  }, { type: (next: unknown) => type(next, true), cycleModel, submit: () => submit() });

  const canSubmit = !disabled && !!shown.trim() && (!isEditing || shown.trim() !== last.text);
  const sendLabel = pending === 'send' ? 'Sending' : pending === 'edit' ? 'Saving edits' :
    isEditing ? 'Save edits' : failure === 'send' ? 'Retry send' : 'Send prompt';
  const hint = sendOnEnter ? 'Enter to send' : '⌘ / Ctrl + Enter';
  const message = pending === 'recall' ? 'Recalling message…' : pending === 'send' ? 'Sending…' :
    pending === 'edit' ? 'Saving edits…' : failure ? errors[failure] : notice;

  function menuItem(key: string, item: ComposerModel | ComposerAttachment, checked: boolean, onClick: () => void) {
    return (
      <button key={key} className="j-composer-option j-press-row" type="button" {...pressEvents} tabIndex={-1}
        role={menuKind === 'model' ? 'menuitemradio' : 'menuitemcheckbox'} aria-checked={checked}
        disabled={'disabled' in item && item.disabled} onClick={onClick}>
        <span><strong>{item.name}</strong>{item.detail && <small>{item.detail}</small>}</span>
        {checked && <Check size={16} aria-hidden="true" />}
      </button>
    );
  }

  return (
    <div ref={root} id={id} className={clsx('j-slab j-composer j-composer-box', className)}
      data-animate={motionEnabled ? undefined : 'off'} data-busy={!!pending} data-disabled={disabled || undefined}>
      {isEditing && (
        <div className="j-composer-edit">
          <span><Pencil size={14} aria-hidden="true" />Editing last message</span>
          <Button variant="ghost" size="sm" onClick={cancelEdit} disabled={locked}>Cancel</Button>
        </div>
      )}
      {currentFiles.length > 0 && (
        <div className="j-composer-files" role="group" aria-label="Attached context">
          {currentFiles.map((file, index) => (
            <div key={file.id} className="j-composer-file" data-open={inspected === file.id}>
              <button type="button" {...pressEvents} className="j-composer-file-info j-press-row"
                aria-expanded={inspected === file.id} aria-controls={menuId + '-file-' + index} title={file.name} disabled={disabled}
                onClick={() => setInspected(current => current === file.id ? null : file.id)}>
                <FileText size={15} aria-hidden="true" />
                <span>{attachmentName(file.name)}</span>
                <ChevronDown className="j-reveal-arrow" size={14} aria-hidden="true" />
              </button>
              {canAttach && (
                <IconButton label={'Remove ' + file.name} variant="ghost" size="xs"
                  disabled={locked} onClick={() => toggleFile(file)}>
                  <X size={14} aria-hidden="true" />
                </IconButton>
              )}
              <div id={menuId + '-file-' + index} className="j-composer-file-detail j-reveal"
                data-open={inspected === file.id} aria-hidden={inspected !== file.id} inert={inspected === file.id ? undefined : inertValue}>
                <div><small>{file.detail ?? (file.file ?
                  (file.file.type || 'File') + ' · ' + file.file.size.toLocaleString('en-US') + ' bytes' : 'Attached context')}</small></div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="j-composer-field">
        <div aria-hidden="true">{shown + ' '}</div>
        <textarea ref={input} aria-label={isEditing ? 'Edit last message' : ariaLabel}
          aria-describedby={failure ? hintId : undefined}
          aria-keyshortcuts={sendOnEnter ? 'Enter Control+Enter Meta+Enter' : 'Control+Enter Meta+Enter'}
          rows={2} value={shown} placeholder={placeholder} disabled={disabled} readOnly={!!pending || readOnly}
          onChange={event => {
            if (composing.current) setCandidate(event.currentTarget.value);
            else type(event.currentTarget.value);
          }}
          onCompositionStart={event => {
            composing.current = true;
            setCandidate(event.currentTarget.value);
          }}
          onCompositionEnd={event => {
            composing.current = false;
            setCandidate(null);
            if (event.currentTarget.value !== (isEditing ? editing : live.current.text)) type(event.currentTarget.value);
          }}
          onKeyDown={handleKey} />
      </div>

      <div className="j-composer-choices">
        <div className="j-composer-controls">
          {canAttach && (canPickFiles || suggestions.length > 0) && (
            <IconButton ref={contextButton} {...trigger('context')} label="Attach context" title="Attach context"
              size="md" variant="secondary" disabled={locked}><Paperclip size={17} aria-hidden="true" /></IconButton>
          )}
          {canPickFiles && canAttach && (
            <input hidden type="file" multiple accept={accept} ref={picker} onChange={event => {
              const picked = Array.from(event.target.files ?? [], file => ({
                id: 'local:' + file.name + ':' + file.size + ':' + file.lastModified, name: file.name, file,
              }));
              if (picked.length) attach([...live.current.attachments, ...picked]);
              event.target.value = '';
            }} />
          )}
          {canChoose ? (
            <Button ref={modelButton} {...trigger('model')} disabled={locked} variant="ghost"
              className="j-composer-model" aria-label={'Change model, currently ' + modelName(currentModel)}
              title={modelName(currentModel)} rightIcon={<ChevronDown className="j-reveal-arrow" size={16} aria-hidden="true" />}>
              <span>{modelName(currentModel) || 'Choose model'}</span>
            </Button>
          ) : <span className="j-composer-fixed">{modelName(currentModel)}</span>}
          <span className="j-composer-shortcut" aria-hidden="true">{hint}</span>
          <IconButton className="j-composer-submit" variant="signal" label={sendLabel} size="lg"
            title={sendLabel + ' · ' + hint} loading={!!pending && pending !== 'recall'}
            disabled={!canSubmit || pending === 'recall'} onClick={() => submit(true)}>
            {isEditing ? <Check size={19} /> : failure === 'send' ? <RotateCcw size={17} /> : <ArrowUp size={20} />}
          </IconButton>
        </div>
        <div className="j-composer-tray j-reveal" data-open={!!tray} aria-hidden={!tray} inert={tray ? undefined : inertValue}
          onTransitionEnd={event => {
            if (event.target !== event.currentTarget || event.propertyName !== 'grid-template-rows') return;
            if (!tray) setLastTray(null);
            else panel.current?.querySelector(':focus-visible')?.scrollIntoView({ block: 'nearest' });
          }}>
          <div>{menuKind && <div ref={panel} role="menu" className="j-composer-menu" id={menuId} onKeyDown={menuKey}
            aria-label={menuKind === 'model' ? 'Choose a model' : 'Attach context'}>
            {menuKind === 'model' ? choices.map(item => menuItem(item.id, item, item.id === currentModel, () => {
              choose(item.id);
              closeMenu();
            })) : (
              <>
                {canPickFiles && (
                  <button type="button" role="menuitem" tabIndex={-1} className="j-composer-option j-press-row"
                    {...pressEvents} onClick={() => { closeMenu(); picker.current?.click(); }}>
                    <span><strong>Choose files</strong></span><Upload size={15} aria-hidden="true" />
                  </button>
                )}
                {suggestions.map(item => menuItem(item.id, item, files.some(file => file.id === item.id), () => toggleFile(item)))}
                {sample && !readOnly && !text.includes(reviewNote) && (
                  <button type="button" {...pressEvents} role="menuitem" tabIndex={-1}
                    className="j-composer-option j-press-row" onClick={() => {
                      type(text ? text + '\n' + reviewNote : reviewNote);
                      setTray(null);
                      focusRequested.current = true;
                    }}>
                    <span><strong>Add review criteria</strong><small>Append keyboard, touch and motion checks</small></span>
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </div>}</div>
        </div>
      </div>
      {message && (
        <div id={hintId} className="j-composer-notice" role={failure ? 'alert' : 'status'}>
          {!failure && !pending && <Check size={14} aria-hidden="true" />}{message}
        </div>
      )}
      {last && !isEditing && (
        <div className="j-composer-receipt">
          <button ref={excerpt} type="button" {...pressEvents} className="j-composer-excerpt j-press-row"
            aria-expanded={showMessage} aria-controls={receiptId} onClick={() => setShowMessage(open => !open)}>
            <small>{modelName(last.model)}{last.attachments.length > 0 && ' · ' + last.attachments.length + ' attached'}</small>
            <span>{showMessage ? 'Hide message' : last.text}</span>
            <ChevronDown className="j-reveal-arrow" size={16} aria-hidden="true" />
          </button>
          {(local || editMessage) && <IconButton label="Edit last message" title="Edit last message" disabled={locked}
            variant="ghost" onClick={editLast}><Pencil size={15} aria-hidden="true" /></IconButton>}
          {(local || recallMessage) && <IconButton label="Recall message" title="Recall message" disabled={locked}
            variant="ghost" onClick={recall}><Undo2 size={16} aria-hidden="true" /></IconButton>}
          <div id={receiptId} className="j-composer-detail j-reveal" data-open={showMessage}
            aria-hidden={!showMessage} inert={showMessage ? undefined : inertValue}>
            <div><div className="j-composer-full" tabIndex={0} role="region" aria-label="Sent message"
              onKeyDown={event => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                excerpt.current?.focus({ preventScroll: true });
                setShowMessage(false);
              }}>
              {last.text}
              {last.attachments.length > 0 && <small>{last.attachments.map(file => file.name).join(' · ')}</small>}
            </div></div>
          </div>
        </div>
      )}
      {recalled !== null && !readOnly && (
        <Button variant="secondary" disabled={locked} onClick={() => {
          type(text ? text + '\n' + recalled.text : recalled.text);
          if (canAttach) setFiles(uniqueFiles([...files, ...recalled.attachments]));
          setRecalled(null);
          focusRequested.current = true;
        }}>Insert recalled text</Button>
      )}
    </div>
  );
}
