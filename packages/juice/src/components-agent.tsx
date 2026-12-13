'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';
import {
  Check, ChevronDown, CircleAlert, CirclePause, CircleQuestionMark, Clock3, LoaderCircle, Minus, SquareTerminal, UserRound, X,
} from 'lucide-react';
import { useControllableState, useIsomorphicLayoutEffect, useJuiceMotion, useJuiceMotionEnabled } from './behaviors.tsx';
import { observeContentHeight } from './auto-height.ts';
import { inertValue } from './react-compat.ts';
import { pressEvents } from './press.ts';
import { SegmentedControl } from './components.tsx';
import { Button } from './button.tsx';

/** Use unknown for an unconfirmed outcome. Keep any retry gated by the host. */
export type AgentRunStatus = 'queued' | 'running' | 'paused' | 'waiting' | 'unknown' | 'failed' | 'done' | 'cancelled';
export type RunStepStatus = AgentRunStatus | 'skipped';

const runStates = {
  queued: { icon: Clock3, label: 'Queued' },
  running: { icon: LoaderCircle, label: 'Running' },
  paused: { icon: CirclePause, label: 'Paused' },
  waiting: { icon: UserRound, label: 'Needs review' },
  unknown: { icon: CircleQuestionMark, label: 'Outcome unknown' },
  failed: { icon: CircleAlert, label: 'Failed' },
  done: { icon: Check, label: 'Done' },
  cancelled: { icon: X, label: 'Cancelled' },
  skipped: { icon: Minus, label: 'Skipped' },
} as const;

export type AgentRunProps = {
  id?: string;
  className?: string;
  title: string;
  /** Short secondary label for a version, environment or document revision. */
  titleMeta?: string;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Use a card for a standalone report. The default fits into an existing surface. */
  surface?: 'plain' | 'card';
  status: AgentRunStatus;
  statusLabel?: string;
  /** Omit when the amount of work is unknown. Attempts are not additional steps. */
  progress?: { completed: number; total: number; label?: string };
  actions?: ReactNode;
  children?: ReactNode;
};

/** A compact run summary. The host supplies the actual state and any permitted controls. */
export function AgentRun({
  id, className, title, titleMeta, headingLevel = 2, surface, status, statusLabel, progress, actions, children,
}: AgentRunProps) {
  const heading = useId();
  const Heading = `h${headingLevel}` as const;
  const jm = useJuiceMotion();
  const Icon = runStates[status].icon;
  const total = progress && Number.isSafeInteger(progress.total) && progress.total > 0 &&
    Number.isFinite(progress.completed) ? progress.total : 0;
  const count = total && progress ? Math.max(0, Math.min(total, Math.floor(progress.completed))) : 0;
  const progressLabel = progress?.label ?? `${count} of ${total} steps complete`;
  return (
    <section className={clsx('j-agent-run', surface === 'card' && 'j-slab j-agent-card', className)} id={id} aria-labelledby={heading}
      data-status={status} data-animate={jm.active ? undefined : 'off'}>
      <header className="j-agent-header">
        <Heading id={heading} className="j-agent-title">
          {title}
          {titleMeta && <span className="j-agent-title-meta">{titleMeta}</span>}
        </Heading>
        <div className="j-agent-summary">
          {total > 0 && (
            <div role="progressbar" aria-label={title} aria-valuetext={progressLabel}
              aria-valuenow={count} aria-valuemin={0} aria-valuemax={total} className="j-agent-progress">
              <span className="j-agent-meter" aria-hidden="true"
                style={surface === 'card' && total <= 8 ? { maskSize: (100 / total) + '% 100%' } : undefined}>
                <jm.adapter.span initial={false} animate={{ scaleX: count / total }}
                  transition={jm.spring('bouncy', { bounded: true })} />
              </span>
              <span aria-hidden="true">{count} / {total}</span>
            </div>
          )}
          <span role="status" aria-atomic="true" className="j-agent-status" data-status={status}>
            <Icon size={14} aria-hidden="true" />
            {statusLabel ?? runStates[status].label}
          </span>
          {actions}
        </div>
      </header>
      {children}
    </section>
  );
}

export type RunTool = {
  name: string;
  /** Only pass display-safe values. The component never serializes an arbitrary tool response. */
  input?: string;
  output?: string;
  /** Optional non-negative counts. Labels and values remain visible without the bars. */
  counts?: readonly { label: string; value: number }[];
  error?: string;
};

export type RunStep = {
  /** Unique within a timeline. Keep this stable across retries. */
  id: string;
  label: string;
  status: RunStepStatus;
  statusLabel?: string;
  meta?: string;
  tool?: RunTool;
  /** Supporting evidence, shown only when inspecting this step. */
  detail?: ReactNode;
  /** Persistent actions, checkpoint or artifact, outside the disclosure. */
  content?: ReactNode;
};

export type RunTimelineProps = {
  id?: string;
  className?: string;
  label?: string;
  steps: readonly RunStep[];
  currentStepId?: string;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  labels?: Partial<Record<'input' | 'output' | 'error', string>>;
  empty?: ReactNode;
};

const toolLabels = { input: 'Input', output: 'Output', error: 'Error' };

// Short values are read in place. Give only scrollable output its own keyboard stop.
function ToolValue({ text, label, open }: { text: string; label: string; open: boolean }) {
  const region = useRef<HTMLPreElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const element = region.current;
    if (!open || !element) return;
    const measure = () => setScrollable(element.scrollHeight > element.clientHeight);
    measure();
    const Observer = element.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) return;
    const observer = new Observer(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, open]);
  const focusable = open && scrollable;
  return <pre ref={region} role={focusable ? 'group' : undefined}
    aria-label={focusable ? label : undefined} tabIndex={focusable ? 0 : undefined}>{text}</pre>;
}

function ToolEvidence({ tool, labels, open }: { tool: RunTool; labels: RunTimelineProps['labels']; open: boolean }) {
  const counts = tool.counts?.filter(item => Number.isFinite(item.value) && item.value >= 0);
  const max = counts?.reduce((limit, item) => Math.max(limit, item.value), 0) || 1;
  return (
    <div className="j-agent-tool">
      <div className="j-agent-command"><SquareTerminal size={15} aria-hidden="true" /><code>{tool.name}</code></div>
      <dl className="j-agent-fields">
        {(['input', 'output', 'error'] as const).map((key) => tool[key] != null && (
          <div key={key} data-kind={key}>
            <dt>{labels?.[key] ?? toolLabels[key]}</dt>
            <dd><ToolValue text={tool[key]} open={open} label={tool.name + ' · ' + (labels?.[key] ?? toolLabels[key])} /></dd>
          </div>
        ))}
      </dl>
      {counts && counts.length > 0 && (
        <dl className="j-agent-counts">
          {counts.map(({ label, value }, i) => (
            <div key={i + ':' + label}>
              <dt>{label}</dt>
              <dd>
                <span aria-hidden="true"><i data-peak={value === max} style={{ width: (value / max) * 100 + '%' }} /></span>
                <strong>{value}</strong>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

// Preserve local input state while folding. CSS grid handles interrupted reversals and intrinsic height.
function RunFold({ id, open, children }: { id: string; open: boolean; children: ReactNode }) {
  return (
    <div className="j-agent-fold j-reveal" id={id} data-open={open} aria-hidden={!open} inert={open ? undefined : inertValue}>
      <div><div className="j-agent-fold-content">{children}</div></div>
    </div>
  );
}

function TimelineItem({ step, current, open, toggle, labels, motion }: {
  step: RunStep;
  current: boolean;
  open: boolean;
  toggle: () => void;
  labels: RunTimelineProps['labels'];
  motion: ReturnType<typeof useJuiceMotion>;
}) {
  const bodyId = useId();
  const { status } = step;
  const state = runStates[status];
  const Icon = state.icon;
  const inspectable = step.tool != null || step.detail != null;
  const row = (
    <>
      <span className="j-agent-node" aria-hidden="true">
        <motion.adapter.AnimatePresence initial={false}>
          <motion.adapter.span key={status} initial={motion.active ? { scale: 0.7 } : false}
            animate={{ scale: 1 }} transition={motion.spring('bouncy')}>
            <Icon size={14} strokeWidth={status === 'done' ? 2.6 : 2} />
          </motion.adapter.span>
        </motion.adapter.AnimatePresence>
      </span>
      <span className="j-agent-label">{step.label}</span>
      <span key={status} className="j-agent-meta">
        {step.meta != null && <span>{step.meta}</span>}
        <span className={status === 'done' && !step.statusLabel ? 'j-agent-sr' : 'j-agent-state'}>
          {step.statusLabel ?? state.label}
        </span>
      </span>
      {inspectable && (
        <span className="j-agent-caret" aria-hidden="true"><ChevronDown className="j-reveal-arrow" size={18} /></span>
      )}
    </>
  );
  return (
    <li className="j-agent-step" data-step={step.id} data-status={status} aria-current={current ? 'step' : undefined}>
      {inspectable ? (
        <>
          <button type="button" {...pressEvents} className="j-agent-row j-press-row"
            aria-expanded={open} aria-controls={bodyId} onClick={toggle}>{row}</button>
          <RunFold id={bodyId} open={open}>
            {step.tool && <ToolEvidence tool={step.tool} labels={labels} open={open} />}
            {step.detail}
          </RunFold>
        </>
      ) : <div className="j-agent-row">{row}</div>}
      {step.content != null && <div className="j-agent-content">{step.content}</div>}
    </li>
  );
}

export function RunTimeline({
  id, className, steps, label = 'Run steps', currentStepId, expanded, defaultExpanded = [],
  onExpandedChange, labels, empty = 'No steps yet',
}: RunTimelineProps) {
  const jm = useJuiceMotion();
  const [opened, setOpened] = useControllableState<readonly string[]>({
    value: expanded, defaultValue: defaultExpanded, onChange: (next) => onExpandedChange?.([...next]),
  });
  const current = currentStepId ?? steps.find(step =>
    ['waiting', 'failed', 'running', 'paused', 'unknown'].includes(step.status))?.id;
  function toggle(key: string) {
    setOpened((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return steps.filter(step => next.has(step.id) && (step.tool != null || step.detail != null)).map(step => step.id);
    });
  }
  if (!steps.length) return <div id={id} className={clsx('j-agent-empty', className)} role="status">{empty}</div>;
  return (
    <ol className={clsx('j-agent-timeline', className)} id={id} aria-label={label}
      role="list" data-animate={jm.active ? undefined : 'off'}>
      {steps.map(step => (
        <TimelineItem key={step.id} step={step} current={step.id === current} open={opened.includes(step.id)}
          toggle={() => toggle(step.id)} motion={jm} labels={labels} />
      ))}
    </ol>
  );
}

export type RunCheckpointOption<T extends string = string> = { value: T; label: string; disabled?: boolean };
export type RunCheckpointProps<T extends string = string> = {
  id?: string;
  className?: string;
  title: string;
  description?: string;
  options?: readonly RunCheckpointOption<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  details?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: { showDetails?: string; hideDetails?: string; choice?: string };
  /** Application-owned actions. Selecting an option never approves it. */
  actions?: ReactNode;
  children?: ReactNode;
};

export function RunCheckpoint<T extends string = string>({
  id, className, title, description, options, value, defaultValue, onValueChange, details, open: controlledOpen,
  defaultOpen = false, onOpenChange, labels, actions, children,
}: RunCheckpointProps<T>) {
  const motionEnabled = useJuiceMotionEnabled();
  const preview = useRef<HTMLDivElement>(null);
  const hasPreview = children != null;
  useIsomorphicLayoutEffect(() => {
    if (motionEnabled && preview.current) return observeContentHeight(preview.current, { clip: true, immediate: true });
  }, [motionEnabled, hasPreview]);
  const labelId = useId();
  const detailsId = useId();
  const descriptionId = useId();
  const [open, setOpen] = useControllableState({ value: controlledOpen, defaultValue: defaultOpen, onChange: onOpenChange });
  return (
    <div className={clsx('j-agent-checkpoint', className)} role="group" id={id} aria-labelledby={labelId}
      aria-describedby={description ? descriptionId : undefined} data-animate={motionEnabled ? undefined : 'off'}>
      <div className="j-agent-checkpoint-head">
        <strong id={labelId}>{title}</strong>
        {options && options.length > 0 && (
          <SegmentedControl role="group" aria-label={labels?.choice ?? title} spring="bouncy"
            options={options} value={value} defaultValue={defaultValue} onChange={onValueChange} />
        )}
      </div>
      {hasPreview && (
        <div className="j-agent-preview"><div className="j-agent-body" ref={preview}>{children}</div></div>
      )}
      {details != null && <RunFold id={detailsId} open={open}>{details}</RunFold>}
      {description && <p id={descriptionId} className="j-agent-description">{description}</p>}
      {(details != null || actions != null) && (
        <div className="j-agent-footer">
          {details != null && (
            <Button variant="ghost" size="sm" aria-controls={detailsId} aria-expanded={open}
              onClick={() => setOpen(prev => !prev)} leftIcon={<ChevronDown size={16} className="j-agent-caret j-reveal-arrow" aria-hidden="true" />}>
              {open ? (labels?.hideDetails ?? 'Hide details') : (labels?.showDetails ?? 'Show details')}
            </Button>
          )}
          {actions != null && <div className="j-agent-actions">{actions}</div>}
        </div>
      )}
    </div>
  );
}
