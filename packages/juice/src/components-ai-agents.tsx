"use client";
import { useEffect, useId, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Cpu,
  FileCode2,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Server,
  ShieldAlert,
  Terminal,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useControllableState, useJuice, useJuiceAgentNode, useJuiceMotion, useIsomorphicLayoutEffect } from './behaviors.tsx';
import { inertValue } from './react-compat.ts';
import { useContentHeight } from './height-motion.ts';
import { Progress } from './components-base-ui.tsx';
import { Button } from './button.tsx';
import { pressEvents } from './press.ts';
import { clsx } from 'clsx';
import { Badge, Checkbox, Kbd, RollingNumber, SegmentedControl, Switch } from './components.tsx';

const inline = { display: 'inline-flex', alignItems: 'center', gap: 6 } as const;
const codeBlock = { margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } as const;

const APPROVAL_MODES = [
  { value: 'dry-run', label: 'Safe Dry-Run' },
  { value: 'execute', label: 'Full Execute' },
] as const;

export type ApprovalMode = (typeof APPROVAL_MODES)[number]['value'];
export type ApprovalStatus = 'pending' | 'approved' | 'denied';
export type ToolApprovalDecision = { decision: 'approved' | 'denied'; mode: ApprovalMode };
export type ToolApprovalGateProps = {
  id?: string;
  className?: string;
  tool?: string;
  command?: string;
  risk?: string;
  title?: string;
  status?: ApprovalStatus;
  defaultStatus?: ApprovalStatus;
  onStatusChange?: (status: ApprovalStatus) => void;
  mode?: ApprovalMode;
  defaultMode?: ApprovalMode;
  onModeChange?: (mode: ApprovalMode) => void;
  onDecision?: (payload: ToolApprovalDecision) => void;
  /** Only enable for a local simulation. Authorize real operations on the server. */
  allowAgentDecision?: boolean;
};

export function ToolApprovalGate({
  id, className, tool = 'reports.export', command = 'Export the weekly usage report as a CSV file.',
  risk = 'Workspace data', title = 'Tool Approval',
  status: controlledStatus, defaultStatus = 'pending', onStatusChange,
  mode: controlledMode, defaultMode = 'dry-run', onModeChange, onDecision, allowAgentDecision = false,
}: ToolApprovalGateProps = {}) {
  const instanceId = useId();
  const gateId = id ?? `tool-approval-gate-${instanceId}`;
  const { playSound } = useJuice();
  const motion = useJuiceMotion();
  const Feedback = motion.active && motion.adapter ? motion.adapter.span : 'span';
  const [status, setStatus] = useControllableState({
    value: controlledStatus, defaultValue: defaultStatus, onChange: onStatusChange,
  });
  const [mode, setMode] = useControllableState({
    value: controlledMode, defaultValue: defaultMode, onChange: onModeChange,
  });

  const commandId = useId();
  const approveButton = useRef<HTMLButtonElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (moveFocus.current) {
      (status === 'pending' ? approveButton : resetButton).current?.focus({ preventScroll: true });
      moveFocus.current = false;
    }
  }, [status]);

  const decide = (next: 'approved' | 'denied') => {
    if (status !== 'pending') return false;
    playSound(next === 'approved' ? 'paid' : 'deny');
    setStatus(next);
    onDecision?.({ decision: next, mode });
  };
  const approve = () => decide('approved');
  const deny = () => decide('denied');
  const reset = () => {
    playSound('tap');
    setMode(defaultMode);
    setStatus('pending');
  };

  useJuiceAgentNode(
    gateId,
    'ToolApprovalGate',
    { status, mode, tool },
    allowAgentDecision ? { approve, deny, reset } : {},
  );

  return (
    <div id={gateId} {...pressEvents} data-animate={motion.active ? undefined : 'off'} className={clsx('j-slab j-task-card j-ai-card', className)}>
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><ShieldAlert size={17} aria-hidden="true" /> {title}</strong>
        <Badge tone="warn">{risk}</Badge>
      </div>
      <div className="j-ai-mono-box j-ai-command" id={commandId}>
        <strong>{tool}</strong>
        <pre style={codeBlock}>{command}</pre>
      </div>
      <div className="j-ai-decision" onKeyDown={event => {
        // A held Enter must not activate the next action after focus moves.
        if (event.repeat && event.key === 'Enter') event.preventDefault();
      }}>
        {status === 'pending' ? (
          <>
            <SegmentedControl role="group" aria-label="Execution mode" options={APPROVAL_MODES} value={mode} onChange={setMode} />
            <div className="j-ai-actions">
              <Button aria-describedby={commandId} ref={approveButton} onClick={() => { moveFocus.current = true; approve(); }}>
                <Check size={13} aria-hidden="true" /> Approve
              </Button>
              <Button variant="secondary" onClick={() => { moveFocus.current = true; deny(); }}>
                <X size={13} aria-hidden="true" /> Deny
              </Button>
            </div>
          </>
        ) : (
          <div className="j-ai-row">
            <Feedback key={status} role="status" style={{ display: 'inline-flex' }}
              {...(motion.active && { initial: { scale: 0.94, y: 2 }, animate: { scale: 1, y: 0 }, transition: motion.spring('snappy') })}>
              <Badge tone={status === 'approved' ? 'ok' : 'danger'}>
                {status === 'approved' ? `Approved · ${mode === 'dry-run' ? 'Dry run' : 'Full execute'}` : 'Denied'}
              </Badge>
            </Feedback>
            <Button variant="secondary" ref={resetButton} onClick={() => { moveFocus.current = true; reset(); }}>
              <Undo2 size={13} aria-hidden="true" /> Reset
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

const WORKERS = [
  {
    id: 'carbon', name: 'Carbon', role: 'UI Architect', progress: 76, tokens: 2480,
    log: 'Checking concentric radius and tonal contrast.',
    result: 'Approved the card geometry and tonal ramp.', finalTokens: 3120,
  },
  {
    id: 'sol-1', name: 'Sol-1', role: 'Vue Adapter', progress: 48, tokens: 1310,
    log: 'Wiring the Vue adapter to the agent bridge.',
    result: 'Verified the Vue adapter action bindings.', finalTokens: 2230,
  },
  {
    id: 'sol-2', name: 'Sol-2', role: 'AI Suite', progress: 64, tokens: 1860,
    log: 'Exercising approvals, memory and tool switches.',
    result: 'Passed the AI suite interaction checks.', finalTokens: 2780,
  },
] as const;

export function SubagentSwarmBoard({ id = 'subagent-swarm-board' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [selectedWorkerId, setSelectedWorkerId] = useState<(typeof WORKERS)[number]['id']>(WORKERS[0].id);
  const [completed, setCompleted] = useState(false);
  const workers = WORKERS.map((worker) => ({
    id: worker.id,
    name: worker.name,
    role: worker.role,
    status: completed ? 'done' : 'working',
    progress: completed ? 100 : worker.progress,
    tokens: completed ? worker.finalTokens : worker.tokens,
    log: completed ? worker.result : worker.log,
  }));
  const selectedWorker = workers.find((worker) => worker.id === selectedWorkerId);

  const selectWorker = (workerId: string) => {
    const worker = WORKERS.find((entry) => entry.id === workerId);
    if (!worker) return;
    playSound('tap');
    setSelectedWorkerId(worker.id);
  };
  const completeAll = () => {
    if (completed) return;
    playSound('landed');
    setCompleted(true);
  };
  const resetSwarm = () => {
    playSound('tap');
    setCompleted(false);
    setSelectedWorkerId(WORKERS[0].id);
  };

  useJuiceAgentNode(id, 'SubagentSwarmBoard', { workers, selectedWorkerId }, {
    selectWorker, completeAll, resetSwarm,
  });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><Cpu size={17} aria-hidden="true" /> Subagent Swarm</strong>
        <span className="j-ai-sub" style={inline}>
          <span
            className="j-status-dot"
            data-tone={completed ? 'ok' : 'signal'}
            data-pulse={!completed}
            aria-hidden="true"
          />
          <span className={completed ? undefined : 'j-text-shimmer'}>{completed ? '3 done' : '3 working'}</span>
        </span>
      </div>
      <div className="j-ai-list">
        {workers.map((worker) => {
          const selected = worker.id === selectedWorkerId;
          return (
            <button
              key={worker.id}
              type="button"
              className="j-ai-row"
              aria-pressed={selected}
              onClick={() => selectWorker(worker.id)}
            >
              <svg className="j-ai-worker-ring" viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="16" cy="16" r="13" />
                <circle cx="16" cy="16" r="13" pathLength="100" strokeDasharray="100"
                  strokeDashoffset={100 - worker.progress} transform="rotate(-90 16 16)" />
                {completed && <path d="m10 16 4 4 8-8" />}
              </svg>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong>{worker.name}</strong>
                <span className="j-ai-sub" style={{ display: 'block' }}>{worker.role}</span>
              </span>
              <span className="j-ai-sub j-ai-worker-data">
                {worker.progress}% <span>{worker.tokens.toLocaleString('en-US')} tokens</span>
                <span>{worker.status === 'done' ? 'Done' : 'Working'}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="j-ai-log" role="status"><span className="j-ai-swap" key={selectedWorker?.log}>{selectedWorker?.log}</span></div>
      <div className="j-ai-actions">
        <Button variant={completed ? 'secondary' : 'primary'} onClick={completed ? resetSwarm : completeAll}>
          {completed ? <Undo2 size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
          {completed ? 'Reset Swarm' : 'Advance Swarm'}
        </Button>
      </div>
    </div>
  );
}

const PLAN_STEPS = [
  'Lock concentric token ramp',
  'Synthesize 12 Web Audio cues',
  'Mount 16 AI agent blocks',
  'Run live browser smoke check',
] as const;

export function AgentPlanChecklist({ id = 'agent-plan-checklist' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [checked, setChecked] = useState(() => PLAN_STEPS.map(() => false));
  const advance = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLSpanElement>(null);
  const focusNext = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    (advance.current ?? result.current)?.focus({ preventScroll: true });
  }, [checked]);
  const firstIncomplete = checked.indexOf(false);
  const activeStep = firstIncomplete === -1 ? PLAN_STEPS.length : firstIncomplete;
  const progress = checked.filter(Boolean).length * 100 / PLAN_STEPS.length;

  const toggleStep = (index: number) => {
    setChecked((previous) => previous.map((done, i) => i === index ? !done : done));
  };
  const advanceStep = () => {
    if (activeStep === PLAN_STEPS.length) return;
    playSound('latch');
    setChecked((previous) => {
      const next = previous.indexOf(false);
      return previous.map((done, i) => done || i === next);
    });
  };
  const setProgressStep = (step: number) => {
    if (!Number.isFinite(step)) return;
    const count = Math.max(0, Math.min(PLAN_STEPS.length, Math.trunc(step)));
    setChecked(PLAN_STEPS.map((_, index) => index < count));
  };
  const resetPlan = () => {
    playSound('tap');
    setProgressStep(0);
  };

  useJuiceAgentNode(id, 'AgentPlanChecklist', { activeStep, progress, checked }, {
    advanceStep, setProgressStep, resetPlan,
  });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><Layers size={17} aria-hidden="true" /> Agent Plan</strong>
        <Badge aria-hidden="true"><RollingNumber value={progress} suffix="%" /></Badge>
      </div>
      <Progress compact className="j-ai-plan-track" label="Plan completion" value={progress} />
      <div className="j-ai-list j-ai-plan">
        {PLAN_STEPS.map((step, index) => (
          <div
            key={step}
            className="j-ai-row"
            aria-current={activeStep === index ? 'step' : undefined}
          >
            <Checkbox checked={checked[index] ?? false} onChange={() => toggleStep(index)}
              aria-label={step} label={<span>{step}</span>} />
          </div>
        ))}
      </div>
      <div className="j-ai-actions j-ai-plan-actions" onKeyDown={event => {
        if (event.repeat && event.key === 'Enter') event.preventDefault();
      }}>
        {activeStep < PLAN_STEPS.length ? (
          <Button ref={advance}
            onClick={() => { focusNext.current = true; advanceStep(); }}>
            <ChevronRight size={13} aria-hidden="true" /> Advance Next Step
          </Button>
        ) : (
          <span ref={result} className="j-ai-plan-result" role="status" tabIndex={-1}>
            <Check size={16} aria-hidden="true" /> {activeStep}/{PLAN_STEPS.length} complete
          </span>
        )}
        <Button variant="secondary" disabled={progress === 0}
          onClick={() => { focusNext.current = true; resetPlan(); }}>Reset</Button>
      </div>
    </div>
  );
}

const ARTIFACT_VIEWS = [
  { value: 'preview', label: 'Preview' },
  { value: 'code', label: 'Code' },
  { value: 'diff', label: 'Diff' },
] as const;
const ARTIFACT_VERSIONS = ['v1', 'v2', 'v3'] as const;
type ArtifactView = (typeof ARTIFACT_VIEWS)[number]['value'];
type ArtifactVersion = (typeof ARTIFACT_VERSIONS)[number];

const ARTIFACT_METRICS = {
  v1: { label: 'Runs', value: 18 },
  v2: { label: 'Verified runs', value: 24 },
  v3: { label: 'Verified runs', value: 32 },
} satisfies Record<ArtifactVersion, { label: string; value: number }>;

function artifactSource(version: ArtifactVersion) {
  const { label, value } = ARTIFACT_METRICS[version];
  return `import { useState } from 'react';

export function AgentWorkflow() {
  const [runs, setRuns] = useState(${value});

  return (
    <section>
      <strong>{runs}</strong> ${label}
      <button onClick={() => setRuns(runs + 1)}>
        Record run
      </button>
    </section>
  );
}`;
}

export function ArtifactCanvas({ id = 'artifact-canvas' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [view, updateView] = useState<ArtifactView>('preview');
  const [version, updateVersion] = useState<ArtifactVersion>('v2');
  const [recordedRuns, setRecordedRuns] = useState({ v1: 0, v2: 0, v3: 0 });
  const metric = ARTIFACT_METRICS[version];
  const before = version === 'v3' ? 'v2' : 'v1';
  const after = version === 'v3' ? 'v3' : 'v2';
  const runs = metric.value + recordedRuns[version];

  const setView = (next: ArtifactView) => {
    if (ARTIFACT_VIEWS.some((option) => option.value === next)) updateView(next);
  };
  const setVersion = (next: ArtifactVersion) => {
    if (!ARTIFACT_VERSIONS.includes(next) || next === version) return;
    playSound('tap');
    updateVersion(next);
  };

  useJuiceAgentNode(id, 'ArtifactCanvas', { view, version, runs }, { setView, setVersion });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><FileCode2 size={17} aria-hidden="true" /> AgentWorkflow.tsx</strong>
        <div role="group" aria-label="Artifact version" className="j-ai-revisions">
          {ARTIFACT_VERSIONS.map((entry) => (
            <button
              key={entry}
              type="button"
              className="j-ai-pill-btn"
              aria-pressed={version === entry}
              data-active={version === entry}
              onClick={() => setVersion(entry)}
            >
              <span>{entry}</span>
            </button>
          ))}
        </div>
      </div>
      <SegmentedControl options={ARTIFACT_VIEWS} value={view} onChange={setView} />
      {view === 'preview' && (
        <div className="j-ai-surface j-ai-preview">
          <span className="j-ai-sub">{metric.label}</span>
          <div style={{ ...inline, justifyContent: 'space-between' }}>
            <strong className="j-ai-reading" aria-live="polite" aria-atomic="true">
              <RollingNumber value={runs} />
            </strong>
            <Button
              variant="secondary"
              onClick={() => {
                playSound('latch');
                setRecordedRuns((previous) => ({ ...previous, [version]: previous[version] + 1 }));
              }}
            >
              <Plus size={12} aria-hidden="true" /> Record run
            </Button>
          </div>
        </div>
      )}
      {view === 'code' && (
        <div className="j-ai-mono-box"><pre style={codeBlock}>{artifactSource(version)}</pre></div>
      )}
      {view === 'diff' && (
        <div className="j-ai-grid-2" role="group" aria-label={`Changes from ${before} to ${after}`}>
          <div className="j-ai-col">
            <span className="j-ai-sub">{before} · Removed</span>
            <div className="j-ai-mono-box" style={{ padding: 0, color: 'var(--juice-danger-ink)' }}>
              <code>- useState({ARTIFACT_METRICS[before].value})</code>
              <code>- {ARTIFACT_METRICS[before].label}</code>
            </div>
          </div>
          <div className="j-ai-col">
            <span className="j-ai-sub">{after} · Added</span>
            <div className="j-ai-mono-box" style={{ padding: 0, color: 'var(--juice-ok-ink)' }}>
              <code>+ useState({ARTIFACT_METRICS[after].value})</code>
              <code>+ {ARTIFACT_METRICS[after].label}</code>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type Memory = { id: string; text: string; pinned: boolean };

const INITIAL_MEMORIES: Memory[] = [
  { id: 'memory-1', text: 'Use concentric 20px -> 14px radii', pinned: true },
  { id: 'memory-2', text: 'Prefer color-mix over 1px borders', pinned: false },
  { id: 'memory-3', text: 'Verify UI with 30s smoke check', pinned: false },
];
const SUGGESTED_MEMORIES = [
  'Reuse Juice primitives for shared interactions',
  'Keep progress visible during long-running tasks',
  'Exercise agent actions during the smoke check',
] as const;

export function AgentMemoryStore({ id = 'agent-memory-store' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [memories, setMemories] = useState(INITIAL_MEMORIES);
  const [draft, setDraft] = useState('');
  const motion = useJuiceMotion();
  const input = useRef<HTMLTextAreaElement>(null);
  const memoryList = useContentHeight(motion.active);
  const reveal = useRef<{ id: string; focusPin?: boolean } | null>(null);
  const nextMemoryId = useRef(INITIAL_MEMORIES.length + 1);
  const orderedMemories = [...memories].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  useIsomorphicLayoutEffect(() => {
    const list = memoryList.current;
    const target = reveal.current;
    reveal.current = null;
    if (!list || !target) return;
    const row = list.querySelector<HTMLElement>(`[data-memory="${target.id}"]`);
    if (!row) return;
    // Keep the start of an oversized rule readable without scrolling the page.
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    list.scrollTop = Math.min(top, Math.max(list.scrollTop, bottom - list.clientHeight));
    if (target.focusPin) row.querySelector<HTMLButtonElement>('button[aria-pressed]')?.focus({ preventScroll: true });
  }, [memories, memoryList]);

  const fillExample = () => {
    const index = (nextMemoryId.current - INITIAL_MEMORIES.length - 1) % SUGGESTED_MEMORIES.length;
    setDraft(SUGGESTED_MEMORIES[index] ?? SUGGESTED_MEMORIES[0]);
    input.current?.focus();
  };
  const addMemory = (text?: string) => {
    if (typeof text !== 'string' || !text.trim()) return false;
    const entry = { id: `memory-${nextMemoryId.current++}`, text: text.trim(), pinned: false };
    reveal.current = { id: entry.id };
    playSound('pop');
    setMemories((previous) => [...previous, entry]);
    return true;
  };
  const togglePin = (memoryId: string, focusPin: boolean) => {
    reveal.current = { id: memoryId, focusPin };
    playSound('latch');
    setMemories((previous) => previous.map((memory) => (
      memory.id === memoryId ? { ...memory, pinned: !memory.pinned } : memory
    )));
  };
  const removeMemory = (memoryId: string) => {
    if (!memories.some(memory => memory.id === memoryId)) return false;
    const field = input.current;
    const focused = field?.ownerDocument.activeElement;
    const row = focused?.closest<HTMLElement>('[data-memory]');
    if (field && row && row.dataset.memory === memoryId && row.parentElement === memoryList.current) {
      const neighbor = row.nextElementSibling ?? row.previousElementSibling;
      const id = neighbor?.getAttribute('data-memory');
      if (id) reveal.current = { id, focusPin: true };
      else field.focus({ preventScroll: true });
    }
    playSound('drop');
    setMemories((previous) => previous.filter((memory) => memory.id !== memoryId));
  };
  const resetMemories = () => {
    playSound('tap');
    reveal.current = null;
    if (memoryList.current) memoryList.current.scrollTop = 0;
    nextMemoryId.current = INITIAL_MEMORIES.length + 1;
    setMemories(INITIAL_MEMORIES);
    setDraft('');
  };

  useJuiceAgentNode(id, 'AgentMemoryStore', { memories: orderedMemories }, {
    addMemory, removeMemory, resetMemories,
  });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><Bookmark size={17} aria-hidden="true" /> Agent Memory</strong>
        <Badge>{memories.filter((memory) => memory.pinned).length} pinned</Badge>
      </div>
      <div>
        <div ref={memoryList} className="j-ai-list j-ai-memory-list" onKeyDown={event => {
          if (event.repeat && event.key === 'Enter') event.preventDefault();
        }}>
          {orderedMemories.map((memory) => (
            <motion.adapter.div key={memory.id} data-memory={memory.id} className="j-ai-row j-ai-memory"
              layout={motion.active ? 'position' : false} transition={motion.spring('fluid', { bounded: true })}>
              <span dir="auto">{memory.text}</span>
              <div className="j-ai-memory-actions">
                <button
                  type="button"
                  className="j-ai-pill-btn"
                  aria-label={`Pin ${memory.text}`}
                  title={memory.pinned ? 'Unpin rule' : 'Pin rule'}
                  aria-pressed={memory.pinned}
                  data-active={memory.pinned}
                  onClick={event => togglePin(memory.id, event.currentTarget.matches(':focus'))}
                >
                  <Bookmark size={16} fill={memory.pinned ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="j-ai-pill-btn"
                  aria-label={`Delete ${memory.text}`}
                  title="Delete rule"
                  onClick={() => removeMemory(memory.id)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </motion.adapter.div>
          ))}
          {memories.length === 0 && <div className="j-ai-surface j-ai-sub">No saved rules.</div>}
        </div>
      </div>
      <form
        className="j-ai-new-rule"
        onSubmit={(event) => {
          event.preventDefault();
          if (!addMemory(draft)) return;
          setDraft('');
          input.current?.focus();
        }}
      >
        <div className="j-ai-rule-field">
          <textarea
            className="j-ai-row"
            rows={2}
            ref={input}
            aria-label="New memory rule"
            placeholder="Write a rule"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={event => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
              event.preventDefault();
              if (!event.repeat) event.currentTarget.form?.requestSubmit();
            }}
          />
          {!draft && <button type="button" className="j-ai-pill-btn" onClick={fillExample}>Use example</button>}
        </div>
        <div className="j-ai-actions">
          <Button type="submit" disabled={!draft.trim()}>
            <Plus size={13} aria-hidden="true" /> Remember Rule
            {draft.trim() && <Kbd aria-hidden="true">Enter</Kbd>}
          </Button>
          <Button variant="ghost" onClick={resetMemories}>Reset</Button>
        </div>
      </form>
    </div>
  );
}

type TerminalStatus = 'running' | 'passed' | 'failed';
const TEST_COMMAND = 'pnpm --filter @juice-ui/vue test';
const TEST_DURATION_MS = 118;

export function TerminalStreamCard({ id = 'terminal-stream-card' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const { active: animate } = useJuiceMotion();
  const [run, setRun] = useState<{ status: TerminalStatus; attempt: number }>({ status: 'running', attempt: 0 });
  const { status, attempt } = run;
  const log = useContentHeight(animate);
  const exitCode = status === 'running' ? null : status === 'passed' ? 0 : 1;

  useEffect(() => {
    if (run.status !== 'running' || run.attempt === 0) return;
    const timer = setTimeout(() => {
      setRun((previous) => previous === run ? { ...previous, status: 'passed' } : previous);
    }, TEST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [run]);

  const runPass = () => {
    playSound('landed');
    setRun((previous) => ({ ...previous, status: 'passed' }));
  };
  const runFail = () => {
    playSound('deny');
    setRun((previous) => ({ ...previous, status: 'failed' }));
  };
  const rerun = () => {
    playSound('tap');
    setRun((previous) => ({ status: animate ? 'running' : 'passed', attempt: previous.attempt + 1 }));
  };

  const lines = [
    attempt > 0 ? '› Applied the fixture fix. Rerunning tests…' : '› Starting Vue adapter tests…',
    '› Running agent bridge checks…',
  ];
  if (status === 'passed') lines.push('✓ 8 tests passed');
  if (status === 'failed') lines.push('✕ 1 failed · 7 passed — fixture mismatch');

  useJuiceAgentNode(id, 'TerminalStreamCard', { status, command: TEST_COMMAND, exitCode, attempt, lines }, {
    runPass, runFail, rerun,
  });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><Terminal size={17} aria-hidden="true" /> Terminal Stream</strong>
        {exitCode === null ? (
          <span className="j-ai-sub" style={inline}>
            <span className="j-status-dot" data-tone="signal" data-pulse="true" aria-hidden="true" />
            <span className="j-text-shimmer">Running</span>
          </span>
        ) : (
          <span style={inline}>
            <Badge tone={exitCode === 0 ? 'ok' : 'danger'}>exit {exitCode}</Badge>
            <Badge>{TEST_DURATION_MS}ms</Badge>
          </span>
        )}
      </div>
      <div><div ref={log} className="j-ai-mono-box" role="log" data-result={status}>
        <strong>$ {TEST_COMMAND}</strong>
        {lines.map((line) => <span key={line} className="j-ai-swap">{line}</span>)}
      </div></div>
      <div className="j-ai-actions j-ai-terminal">
        <Button size="sm" variant="secondary" onClick={runPass}>Pass</Button>
        <Button size="sm" variant="secondary" onClick={runFail}>Fail (Exit 1)</Button>
        <Button size="sm" variant={status === 'failed' ? 'primary' : 'secondary'} onClick={rerun}>
          <RefreshCw size={12} aria-hidden="true" /> Auto-Fix &amp; Rerun
        </Button>
      </div>
    </div>
  );
}

const RATE_LIMIT_SECONDS = 30;
const LIMITED_MODEL = 'Frontier Reasoning';
const FALLBACK_MODEL = 'Fast Vision';

function startRateLimit() {
  return { deadline: Date.now() + RATE_LIMIT_SECONDS * 1000, secondsRemaining: RATE_LIMIT_SECONDS };
}

export function RateLimitBanner({ id = 'rate-limit-banner' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [{ deadline, secondsRemaining }, setLimit] = useState<{
    deadline: number | null;
    secondsRemaining: number;
  }>(startRateLimit);
  const status = deadline === null ? 'recovered' : 'limited';
  const model = status === 'recovered' ? FALLBACK_MODEL : LIMITED_MODEL;

  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLimit((previous) => previous.deadline !== deadline || previous.secondsRemaining === remaining
        ? previous
        : { deadline: remaining === 0 ? null : deadline, secondsRemaining: remaining });
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  const triggerFallback = () => {
    if (deadline === null) return;
    playSound('paid');
    setLimit({ deadline: null, secondsRemaining: 0 });
  };
  const resetLimit = () => {
    playSound('tap');
    setLimit(startRateLimit());
  };

  useJuiceAgentNode(id, 'RateLimitBanner', { status, model, secondsRemaining }, {
    triggerFallback, resetLimit,
  });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><Clock size={17} aria-hidden="true" /> Model Fallback</strong>
        <Badge tone={status === 'limited' ? 'warn' : 'neutral'}>
          {status === 'limited' ? '429 Rate Limit' : 'Recovered'}
        </Badge>
      </div>
      <div className="j-ai-surface j-ai-limit">
        <strong className="j-ai-title" role="status">{model}</strong>
        {status === 'limited' ? (
          <span className="j-ai-sub" role="timer" aria-label={`${secondsRemaining} seconds until fallback`}>
            <span aria-hidden="true">Automatic fallback in <RollingNumber value={secondsRemaining} reserveDigits={2} suffix="s" /></span>
          </span>
        ) : (
          <span className="j-ai-sub">Routing traffic via fallback pool</span>
        )}
      </div>
      <Progress compact label="Time until fallback" value={RATE_LIMIT_SECONDS - secondsRemaining} max={RATE_LIMIT_SECONDS}
        valueLabel={status === 'limited' ? `${secondsRemaining}s remaining` : 'Recovered'} />
      <div className="j-ai-actions">
        <Button variant={status === 'limited' ? 'primary' : 'secondary'} onClick={status === 'limited' ? triggerFallback : resetLimit}>
          {status === 'limited' ? <ChevronRight size={15} aria-hidden="true" /> : <Undo2 size={15} aria-hidden="true" />}
          {status === 'limited' ? 'Fallback to Fast Vision' : 'Reset Limit'}
        </Button>
      </div>
    </div>
  );
}

const MCP_SERVERS = [
  { name: 'github-mcp', tools: 14, latency: 12 },
  { name: 'cloudflare-workers', tools: 9, latency: 12 },
  { name: 'ego-browser', tools: 11, latency: 12 },
] as const;

const MCP_SERVER_NAMES = MCP_SERVERS.map((server) => server.name);

export function McpServerRoster({ id = 'mcp-server-roster' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [enabledServers, setEnabledServers] = useState<readonly string[]>(MCP_SERVER_NAMES);
  const servers = MCP_SERVERS.map((server) => ({ ...server, enabled: enabledServers.includes(server.name) }));
  const showEnableAll = enabledServers.length < MCP_SERVERS.length;
  const activeTools = servers.reduce((total, server) => total + (server.enabled ? server.tools : 0), 0);

  const setServerEnabled = (name: string, enabled: boolean) => {
    setEnabledServers((previous) => {
      const withoutServer = previous.filter((entry) => entry !== name);
      return enabled ? [...withoutServer, name] : withoutServer;
    });
  };
  const toggleServer = (name: string) => {
    if (!MCP_SERVERS.some((server) => server.name === name)) return;
    playSound('latch');
    setEnabledServers((previous) => previous.includes(name)
      ? previous.filter((entry) => entry !== name)
      : [...previous, name]);
  };
  const enableAll = () => {
    playSound('latch');
    setEnabledServers(MCP_SERVER_NAMES);
  };

  useJuiceAgentNode(id, 'McpServerRoster', { servers, activeTools }, { toggleServer, enableAll });

  return (
    <div id={id} {...pressEvents} className="j-slab j-task-card j-ai-card">
      <div className="j-ai-header j-kit-heading">
        <strong className="j-ai-title"><Server size={17} aria-hidden="true" /> MCP Servers</strong>
        <Badge role="status"><RollingNumber value={activeTools} /> active tools</Badge>
      </div>
      <div className="j-ai-list j-ai-servers">
        {servers.map((server) => (
          <div key={server.name} className="j-ai-row">
            <span style={inline}>
              <span className="j-status-dot" data-tone={server.enabled ? 'ok' : undefined} aria-hidden="true" />
              <span>
                <strong>{server.name}</strong>
                <span className="j-ai-sub" style={{ display: 'block' }}>{server.tools} tools</span>
              </span>
            </span>
            <span style={inline}>
              <Badge>{server.enabled ? `${server.latency}ms` : 'Off'}</Badge>
              <Switch
                checked={server.enabled}
                onChange={(checked) => setServerEnabled(server.name, checked)}
                aria-label={server.name}
              />
            </span>
          </div>
        ))}
      </div>
      <div className="j-reveal j-ai-enable" data-open={showEnableAll} aria-hidden={!showEnableAll}
        inert={showEnableAll ? undefined : inertValue}>
        <div><div className="j-ai-actions">
          <Button variant="secondary" onClick={event => {
            event.currentTarget.closest('.j-ai-card')?.querySelector<HTMLElement>('[role="switch"][aria-checked="false"]')?.focus({ preventScroll: true });
            enableAll();
          }}>Enable All</Button>
        </div></div>
      </div>
    </div>
  );
}
