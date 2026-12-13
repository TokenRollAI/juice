'use client';
import { forwardRef, useId, useMemo, useRef, type HTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { Check, Save } from 'lucide-react';
import { composeRefs, useIsomorphicLayoutEffect, useJuiceMotion, useJuiceMotionEnabled } from './behaviors.tsx';
import { Button } from './button.tsx';

export type ErrorSummaryItem = {
  /** The id of the input, without a leading #. */
  fieldId: string;
  /** Use the same message next to the field. */
  message: string;
};

export type ErrorSummaryProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  errors: readonly ErrorSummaryItem[];
  heading?: string;
  /** Focus on appearance. Change focusKey on a repeated invalid submission. */
  autoFocus?: boolean;
  focusKey?: string | number;
};

export const ErrorSummary = /* @__PURE__ */ forwardRef<HTMLDivElement, ErrorSummaryProps>(function ErrorSummary(
  { errors, heading = 'There is a problem', autoFocus = true, focusKey, className, ...rest },
  forwardedRef,
) {
  const id = useId();
  const active = useJuiceMotionEnabled();
  const summary = useRef<HTMLDivElement>(null);
  const ref = useMemo(() => composeRefs(summary, forwardedRef), [forwardedRef]);
  const visible = errors.length > 0;
  useIsomorphicLayoutEffect(() => {
    if (visible && autoFocus) summary.current?.focus();
  }, [visible, autoFocus, focusKey]);

  if (!visible) return null;
  return (
    <div
      data-animate={active ? undefined : 'off'}
      {...rest}
      ref={ref}
      className={clsx('j-settings-summary', className)}
      role="alert"
      tabIndex={-1}
      aria-labelledby={`${id}-heading`}
      aria-describedby={`${id}-errors`}
    >
      <h3 id={`${id}-heading`}>{heading}</h3>
      <ul id={`${id}-errors`}>
        {errors.map(({ fieldId, message }) => (
          <li key={fieldId}>
            <a
              href={`#${encodeURIComponent(fieldId)}`}
              onClick={(event) => {
                // Leave hash-based routers and the browser's history untouched.
                event.preventDefault();
                event.currentTarget.ownerDocument.getElementById(fieldId)?.focus();
              }}
            >
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
});

export type SaveBarStatus = 'idle' | 'dirty' | 'saving' | 'error' | 'saved';
export type SaveBarLabels = Record<SaveBarStatus | 'save' | 'retry' | 'discard' | 'undo', string>;
export type SaveBarProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  status: SaveBarStatus;
  /** The id of the owning form if the bar is outside it. */
  form?: string;
  disabled?: boolean;
  onDiscard?: () => void;
  onUndo?: () => void;
  labels?: Partial<SaveBarLabels>;
};

const defaultLabels: SaveBarLabels = {
  idle: 'No changes',
  dirty: 'Unsaved changes',
  saving: 'Saving…',
  error: 'Changes not saved',
  saved: 'Changes saved',
  save: 'Save changes',
  retry: 'Retry save',
  discard: 'Discard',
  undo: 'Undo',
};

/** Controlled feedback and native form actions. Handle save and retry in the form's onSubmit. */
export const SaveBar = /* @__PURE__ */ forwardRef<HTMLDivElement, SaveBarProps>(function SaveBar(
  { status, form, disabled, onDiscard, onUndo, labels, className, ...rest },
  ref,
) {
  const jm = useJuiceMotion();
  const copy = { ...defaultLabels, ...labels };
  const saving = status === 'saving';
  const canSave = !disabled && (status === 'dirty' || status === 'error');
  const undo = status === 'saved' && onUndo;
  return (
    <div data-animate={jm.active ? undefined : 'off'} {...rest} ref={ref} className={clsx('j-settings-bar', className)} data-status={status}>
      <span className="j-settings-status" role="status" aria-atomic="true">
        {status === 'saved' && (
          <jm.adapter.span
            aria-hidden="true"
            initial={jm.active ? { scale: 0.7 } : false}
            animate={{ scale: 1 }}
            transition={jm.spring('bouncy')}
          >
            <Check size={16} strokeWidth={2.25} />
          </jm.adapter.span>
        )}
        {copy[status]}
      </span>
      <div className="j-settings-actions">
        {undo ? (
          <Button type="button" variant="secondary" disabled={disabled} onClick={undo}>
            <span key="undo">{copy.undo}</span>
          </Button>
        ) : (
          onDiscard && (
            <Button type="button" variant="secondary" disabled={!canSave} onClick={onDiscard}>
              <span key="discard">{copy.discard}</span>
            </Button>
          )
        )}
        <Button type="submit" form={form} leftIcon={<Save size={15} aria-hidden="true" />} loading={saving} disabled={!canSave}>
          {status === 'error' ? copy.retry : copy.save}
        </Button>
      </div>
    </div>
  );
});
