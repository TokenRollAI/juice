'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { Button, IconButton } from './button.tsx';
import { useControllableState, useIsomorphicLayoutEffect, useJuiceMotion } from './behaviors.tsx';
import { focusEdge, moveAction, mountActions, type Edge } from './quick-actions.ts';

export type QuickAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  /** Set only for toggle actions. Omit for one-shot commands. */
  pressed?: boolean;
};

export type QuickActionsProps = {
  actions: readonly QuickAction[];
  onAction: (id: string) => void;
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnSelect?: boolean;
  side?: 'auto' | 'top' | 'bottom';
  disabled?: boolean;
  className?: string;
  id?: string;
};

export function QuickActions({
  actions, onAction, label = 'Quick actions', open, defaultOpen = false, onOpenChange,
  closeOnSelect = true, side = 'auto', disabled = false, className, id,
}: QuickActionsProps) {
  const [expanded, setExpanded] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const [active, setActive] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const edge = useRef<Edge | undefined>(undefined);
  const uid = useId();
  const panelId = id ? id + '-toolbar' : uid;
  const first = actions.find(action => !action.disabled);
  const inactive = disabled || !first;
  const shown = expanded && !inactive;
  const tabStop = actions.some(item => item.id === active && !item.disabled) ? active : first?.id;
  const jm = useJuiceMotion();
  const Mark = jm.adapter.span;

  function reveal(focus?: Edge) {
    if (inactive) return;
    if (shown) {
      if (focus && panel.current) focusEdge(panel.current, focus);
      return;
    }
    edge.current = focus;
    setActive(undefined);
    setExpanded(true);
  }
  function dismiss(restore: boolean) {
    if (restore) trigger.current?.focus({ preventScroll: true });
    setExpanded(false);
  }

  const latest = useRef(dismiss);
  const requestedClose = useRef(false);
  useIsomorphicLayoutEffect(() => { latest.current = dismiss; });
  useIsomorphicLayoutEffect(() => {
    if (!shown || !trigger.current || !panel.current) return;
    const clean = mountActions(trigger.current, panel.current, edge.current, restore => latest.current(restore));
    edge.current = undefined;
    return clean;
  }, [shown]);
  useIsomorphicLayoutEffect(() => {
    if (!inactive || !expanded) requestedClose.current = false;
    else if (!requestedClose.current) {
      requestedClose.current = true;
      setExpanded(false);
    }
  }, [inactive, expanded, setExpanded]);

  return (
    <div className={clsx('j-actions', className)} id={id} data-animate={jm.active ? undefined : 'off'}>
      <IconButton ref={trigger} label={label} title={label} className="j-actions-trigger" disabled={inactive}
        aria-expanded={shown} aria-controls={panelId}
        onClick={event => shown ? dismiss(false) : reveal(event.detail === 0 ? 'first' : undefined)}
        onKeyDown={event => {
          if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault();
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          reveal(event.key === 'ArrowDown' ? 'first' : 'last');
        }}>
        <span className="j-actions-dots" aria-hidden="true"><i /><i /><i /></span>
      </IconButton>
      <div className="j-actions-panel" ref={panel} role="toolbar" aria-label={label} id={panelId}
        data-side={side} data-wide={actions.some(action => action.label.length > 14) || undefined}
        hidden={!shown} aria-hidden={!shown || undefined} onKeyDown={event => moveAction(event.currentTarget, event.nativeEvent)}>
        {actions.map(action => (
          <Button key={action.id} variant="ghost" data-command={action.id} pressed={action.pressed}
            disabled={action.disabled} tabIndex={shown && action.id === tabStop ? 0 : -1}
            onFocus={() => setActive(action.id)}
            onClick={() => {
              if (!shown || action.disabled) return;
              if (closeOnSelect) dismiss(true);
              onAction(action.id);
            }}>
            {action.icon != null && <Mark className="j-actions-mark" aria-hidden="true" initial={false}
              animate={{ scale: action.pressed ? 1.08 : 1 }} transition={jm.spring('bouncy')}>
              {action.icon}
            </Mark>}
            <span>{action.label}</span>
            {action.pressed && <Check size={12} className="j-actions-check" aria-hidden="true" />}
          </Button>
        ))}
      </div>
    </div>
  );
}
