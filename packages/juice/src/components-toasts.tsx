'use client';

import { useReducer, useRef, useState } from 'react';
import { Archive, Check, ChevronDown, CircleAlert, Info, Layers, Plus, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button, IconButton } from './button.tsx';
import { useIsomorphicLayoutEffect, useJuice, useJuiceAgentNode, useJuiceMotionEnabled } from './behaviors.tsx';
import { createToastState, followToastHeight, swipeToast, type ToastStackItem, type ToastStackProps } from './toast-queue.ts';

export type { ToastStackItem, ToastDismissReason, ToastActionResult, ToastStackLabels, ToastStackProps } from './toast-queue.ts';

function ToastSymbol({ tone }: { tone: ToastStackItem['tone'] }) {
  if (tone === 'loading') return <span className="j-toasts-spinner" />;
  const Icon = tone === 'archive' ? Archive : tone === 'ok' ? Check :
    tone === 'warn' || tone === 'danger' ? CircleAlert : Info;
  return <Icon size={17} />;
}

export function ToastStack(props: ToastStackProps = {}) {
  const { playSound } = useJuice();
  const motionEnabled = useJuiceMotionEnabled();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const swipe = useRef<(() => void) | undefined>(undefined);
  const latest = useRef({ props, playSound });
  const [, render] = useReducer((n: number) => n + 1, 0);
  const [queue] = useState(() => createToastState(
    () => latest.current.props, render, () => root.current, name => latest.current.playSound(name),
  ));
  const { demo, visible, labels, open, count, running, failed, receipt, operation, archived, snapshot } = queue.view(props);
  const id = props.id ?? (demo ? 'toast-stack' : undefined);
  const listId = id ? id + '-items' : undefined;

  useIsomorphicLayoutEffect(() => {
    latest.current = { props, playSound };
    queue.sync();
  });
  useIsomorphicLayoutEffect(() => () => { swipe.current?.(); queue.dispose(); }, [queue]);
  useIsomorphicLayoutEffect(() => {
    if (motionEnabled && frame.current && list.current) return followToastHeight(frame.current, list.current);
  }, [motionEnabled]);
  useJuiceAgentNode(id, 'ToastStack', snapshot, demo
    ? { pushToast: queue.pushToast, undoTop: queue.undoTop, setExpanded: queue.setExpanded }
    : { setExpanded: queue.setExpanded });

  const front = visible[0];
  const announcement = receipt || (front ? [front.title, front.detail].filter(Boolean).join('. ') : labels.empty);
  return (
    <div ref={root} id={id} className={clsx('j-toast-stage j-toasts', props.className)}
      role="region" aria-label={labels.region} tabIndex={-1} data-expanded={open}
      data-animate={motionEnabled ? undefined : 'off'} data-depth={open ? 0 : Math.max(0, Math.min(2, count - 1))}
      onKeyDown={event => {
        if (event.repeat && event.key === 'Enter') event.preventDefault();
        if (open && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          root.current?.querySelector<HTMLButtonElement>('[data-expand]')?.focus({ preventScroll: true });
          queue.setExpanded(false);
        }
      }}>
      {(demo || count > 1) && <div className="j-toasts-tools">
        {count > 1 ? (
          <Button variant="ghost" data-expand="" aria-controls={listId} aria-expanded={open}
            data-attention={operation === 'failure' || undefined}
            onClick={() => queue.setExpanded(!open)}>
            <Layers size={15} aria-hidden="true" />
            {open ? labels.collapse : labels.expand + ' ' + count}
            <span className="j-toasts-turn j-reveal-arrow" aria-hidden="true"><ChevronDown size={16} /></span>
          </Button>
        ) : <span className="j-toasts-summary">{archived} archived</span>}
        {demo && <Button variant="secondary" data-add="" onClick={() => queue.pushToast()}>
          <Plus size={15} aria-hidden="true" />Archive draft
        </Button>}
      </div>}
      <div className="j-toasts-frame" ref={frame}>
        <div ref={list} className="j-toasts-pile">
          <div role="list" id={listId} className="j-toasts-list">
            {visible.map(item => {
              const pending = running.has(item.id);
              const error = failed.has(item.id);
              const action = item.action && (demo || props.onAction);
              const tone = error ? 'danger' : item.tone ?? 'neutral';
              return (
                <div role="listitem" className="j-toasts-row" key={item.id} data-message={item.id}
                  data-tone={tone} data-swipe={props.swipe !== false && !pending || undefined}
                  onPointerDown={event => {
                    if (pending || props.swipe === false || !event.isPrimary) return;
                    swipe.current?.();
                    swipe.current = swipeToast(event.currentTarget, event.nativeEvent, () => queue.remove(item, 'swipe'));
                  }}>
                  <span className="j-toasts-symbol" aria-hidden="true"><ToastSymbol tone={tone} /></span>
                  <div className="j-toasts-content">
                    <div className="j-toasts-body">
                      <strong>{item.title}</strong>
                      {item.detail && <span>{item.detail}</span>}
                      {error && <span role="alert" aria-hidden={pending || undefined}>{item.errorMessage ?? labels.failure}</span>}
                    </div>
                    {action && <Button variant="secondary" data-action="" loading={pending} aria-description={item.title}
                      onClick={() => queue.act(item)}>{error ? labels.retry : item.action}</Button>}
                  </div>
                  <IconButton label={labels.dismiss + ' ' + item.title} data-close="" variant="ghost"
                    aria-disabled={pending || undefined} onClick={() => queue.remove(item, 'dismiss')}>
                    <X size={15} aria-hidden="true" />
                  </IconButton>
                </div>
              );
            })}
          </div>
          {!count && demo && <div className="j-toasts-empty">
            <Check size={17} aria-hidden="true" />
            <span>{labels.empty}{receipt && <small>{receipt}</small>}</span>
          </div>}
        </div>
      </div>
      <div className={receipt && (count > 0 || !demo) ? 'j-toasts-result' : 'j-sr-only'}
        role="status" aria-atomic="true" data-result={operation}>
        {receipt && operation === 'action' && <Check size={15} aria-hidden="true" />}
        {operation === 'failure' && <CircleAlert size={15} aria-hidden="true" />}
        <span>{announcement}</span>
      </div>
    </div>
  );
}
