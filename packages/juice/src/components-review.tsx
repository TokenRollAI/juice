'use client';
import { useId, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { Check, Undo2 } from 'lucide-react';
import { useControllableState, useJuiceMotion } from './behaviors.tsx';
import { Checkbox } from './components.tsx';
import { Button } from './button.tsx';

export type ReviewChange = {
  /** Stable field or operation key. Identifiers must be unique within a review. */
  id: string;
  label: string;
  before: ReactNode;
  after: ReactNode;
  /** Explain the suggested change or why it cannot be applied. */
  note?: ReactNode;
  disabled?: boolean;
};

export type ChangeReviewLabels = {
  before?: string;
  after?: string;
  selected?: (count: number, total: number) => string;
  apply?: string;
  applying?: string;
  applied?: (count: number) => string;
  undo?: string;
  empty?: string;
};

export type ChangeReviewProps = {
  label: string;
  changes: readonly ReviewChange[];
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  onApply: (ids: string[]) => void;
  /** Only offer undo when the caller actually supports reverting the changes. */
  onUndo?: () => void;
  status?: 'pending' | 'applying' | 'applied' | 'error';
  error?: ReactNode;
  className?: string;
  labels?: ChangeReviewLabels;
};

/** A human review step. Selection is local by default and no changes are
 * committed until the host acknowledges onApply by setting status. */
export function ChangeReview({
  label,
  changes,
  selected,
  defaultSelected = [],
  onSelectionChange,
  onApply,
  onUndo,
  status = 'pending',
  error,
  className,
  labels = {},
}: ChangeReviewProps) {
  const prefix = useId();
  const { adapter, active, spring } = useJuiceMotion();
  const [selection, setSelection] = useControllableState<readonly string[]>({
    value: selected,
    defaultValue: defaultSelected,
    onChange: (ids) => onSelectionChange?.([...ids]),
  });
  const enabled = changes.filter((change) => !change.disabled);
  const selectedSet = new Set(selection);
  const ids = enabled.filter((change) => selectedSet.has(change.id)).map((change) => change.id);
  const applied = status === 'applied';
  const saving = status === 'applying';
  const count = ids.length;
  const before = labels.before ?? 'Current';
  const after = labels.after ?? 'Suggested';
  const summary = applied
    ? (labels.applied?.(count) ?? (count === 1 ? '1 change applied' : count + ' changes applied'))
    : (labels.selected?.(count, enabled.length) ?? count + ' of ' + enabled.length + ' selected');

  return (
    <div
      className={clsx('j-review', className)}
      role="group"
      aria-label={label}
      aria-busy={saving}
      data-status={status}
      data-animate={active ? undefined : 'off'}
    >
      {!changes.length ? (
        <p role="status">{labels.empty ?? 'No changes to review'}</p>
      ) : (
        <>
          <div className="j-review-head" aria-hidden="true">
            <span>{label}</span>
            <span>{before}</span>
            <span>{after}</span>
          </div>
          <ul className="j-review-list">
            {changes.map((change, index) => {
              const chosen = !change.disabled && selectedSet.has(change.id);
              const textId = prefix + '-' + index;
              return (
                <li key={change.id} data-field={change.id} data-chosen={chosen} className="j-review-row">
                  <div className="j-review-choice">
                    <Checkbox
                      label={change.label}
                      checked={chosen}
                      aria-describedby={textId}
                      disabled={change.disabled || saving || applied}
                      onChange={(on) => setSelection(on ? [...ids, change.id] : ids.filter((id) => id !== change.id))}
                    />
                  </div>
                  <div id={textId} className="j-review-comparison">
                    <div className="j-review-old">
                      <span>{before}</span>
                      {change.before}
                    </div>
                    <div className="j-review-new">
                      <span>{after}</span>
                      {change.after}
                    </div>
                    {change.note != null && <div className="j-review-note">{change.note}</div>}
                  </div>
                </li>
              );
            })}
          </ul>
          {status === 'error' && (
            <p role="alert" className="j-review-error">
              {error ?? 'Could not apply changes. Your selection is preserved.'}
            </p>
          )}
          <div className="j-review-footer">
            <div role="status" aria-atomic="true">
              <adapter.span
                key={status}
                className="j-review-summary"
                initial={active ? { opacity: 0, y: 2 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={spring('snappy')}
              >
                {applied && <Check size={16} aria-hidden="true" />}
                {summary}
              </adapter.span>
            </div>
            {applied ? (
              onUndo && (
                <Button variant="secondary" leftIcon={<Undo2 size={15} />} onClick={onUndo}>
                  {labels.undo ?? 'Undo'}
                </Button>
              )
            ) : (
              <Button
                loading={saving}
                disabled={!count}
                onClick={() => {
                  if (count && !saving) onApply(ids);
                }}
              >
                {saving ? (labels.applying ?? labels.apply ?? 'Apply selected') : (labels.apply ?? 'Apply selected')}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
