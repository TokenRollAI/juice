"use client";

import {
  forwardRef, useEffect, useId, useRef, useState,
  type ComponentPropsWithoutRef, type KeyboardEvent, type PointerEvent,
} from 'react';
import { clsx } from 'clsx';
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowRightLeft, ArrowUp, Check,
  ChevronDown, ChevronsUpDown, CircleCheck, CircleDot, Columns2,
  Copy, FolderGit2, GripVertical, Inbox, Layers, ListOrdered,
  PanelLeftClose, PanelLeftOpen, Plus, RadioTower, RotateCcw, Star,
  Terminal, TriangleAlert, X,
} from 'lucide-react';
import {
  useControllableState, useIsomorphicLayoutEffect, useJuice, useJuiceAgentNode,
  useJuiceMotion,
  useJuiceMotionEnabled,
} from './behaviors.tsx';
import { juiceTiming } from './motion-tokens.ts';
import { useContentHeight } from './height-motion.ts';
import { useSegmentedIndicator } from './segmented-motion.ts';
import { SimpleSelect } from './components-foundation-forms.tsx';
import { pressEvents } from './press.ts';
import { inertValue } from './react-compat.ts';
import { DropdownMenu } from './components-composable.tsx';
import { Kbd, RollingNumber, SegmentedControl } from './components.tsx';
import { Button } from './button.tsx';

type DivProps = ComponentPropsWithoutRef<'div'>;
type ShowcaseProps = { id?: string };

export type ButtonGroupProps = DivProps & { orientation?: 'horizontal' | 'vertical' };

export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { orientation = 'horizontal', className, ...props }, ref,
) {
  return <div role="group" {...props} ref={ref} className={clsx('j-app-buttons', className)} data-orientation={orientation} />;
});

export const InputGroup = forwardRef<HTMLDivElement, DivProps>(function InputGroup({ className, ...props }, ref) {
  return <div role="group" {...props} ref={ref} className={clsx('j-app-input-group', className)} />;
});

export const InputGroupAddon = forwardRef<HTMLSpanElement, ComponentPropsWithoutRef<'span'>>(function InputGroupAddon(
  { className, ...props }, ref,
) {
  return <span {...props} ref={ref} className={clsx('j-app-addon', className)} />;
});

export const InputGroupInput = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<'input'>>(function InputGroupInput(
  { className, ...props }, ref,
) {
  return <input {...props} ref={ref} className={clsx('j-app-input', className)} />;
});

export type RatingProps = ShowcaseProps & {
  value?: number | null;
  defaultValue?: number | null;
  max?: number;
  readOnly?: boolean;
  clearable?: boolean;
  /** Show a decorative expression beside a five-star rating. */
  expressive?: boolean;
  labels?: readonly string[];
  onValueChange?: (value: number | null) => void;
  ariaLabel?: string;
};

const ratingWords = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'] as const;

function StarFill({ fill }: { fill: number }) {
  return (
    <span className="j-app-star" aria-hidden="true">
      <Star /><span style={{ width: `${fill * 100}%` }}><Star /></span>
    </span>
  );
}

// Keep the expression decorative. The radio labels and caption carry the score.
function RatingFace({ value }: { value: number | null }) {
  const smile = value == null ? 4 : (value - 3) * 4.5;
  return (
    <svg className="j-rating-face" aria-hidden="true" viewBox="0 0 64 64"
      style={{ rotate: (value == null ? -9 : (value - 3) * 5) + 'deg' }}>
      <g fill="var(--juice-control-active)">
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx="32" cy="10" r="9.3" transform={`rotate(${i * 30} 32 32)`} />)}
        <circle cx="32" cy="32" r="23" />
      </g>
      <g fill="none" stroke="var(--juice-on-control-active)" strokeWidth="3.3" strokeLinecap="round">
        {value === 5
          ? <path d="M21 29q3-6 6 0M37 29q3-6 6 0" />
          : <path d="M24 26v4M40 26v4" />}
        <path d={`M22 39Q32 ${39 + smile} 42 39`} />
      </g>
    </svg>
  );
}

export function Rating({
  id, value, defaultValue = null, max = 5, readOnly = false, clearable = false,
  labels, onValueChange, ariaLabel, expressive = false,
}: RatingProps) {
  const jm = useJuiceMotion();
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const [hover, setHover] = useState<number | null>(null);
  const radios = useRef<Array<HTMLButtonElement | null>>([]);
  const count = Number.isFinite(max) ? Math.max(1, Math.floor(max)) : 5;
  const bounded = current == null || !Number.isFinite(current) ? null : Math.min(count, Math.max(0, current));
  const selected = readOnly ? bounded : bounded ? Math.round(bounded) || 1 : null;
  const preview = readOnly ? selected : hover ?? selected;
  const word = (n: number) => labels?.[n - 1] ?? (count === 5 ? ratingWords[n - 1] : undefined) ?? `${n} of ${count}`;
  const options = Array.from({ length: count }, (_, i) => i + 1);
  const scoreLabel = selected == null ? 'Unrated' : `${selected} out of ${count} stars`;

  function select(n: number | null) {
    setHover(null);
    if (n !== selected) setCurrent(n);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, n: number) {
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowDown': next = n === 1 ? count : n - 1; break;
      case 'ArrowRight': case 'ArrowUp': next = n === count ? 1 : n + 1; break;
      case 'Home': next = 1; break;
      case 'End': next = count; break;
      default: return;
    }
    event.preventDefault();
    select(next);
    radios.current[next - 1]?.focus();
  }

  if (readOnly) return (
    <span id={id} className="j-app-rating-static" role="img" aria-label={ariaLabel ? `${ariaLabel}, ${scoreLabel}` : scoreLabel}>
      <span className="j-app-score" aria-hidden="true">{selected ?? '—'}<small> / {count}</small></span>
      <span className="j-app-stars-static" aria-hidden="true">{options.map(n =>
        <StarFill key={n} fill={Math.min(1, Math.max(0, (selected ?? 0) - n + 1))} />)}</span>
    </span>
  );
  return (
    <div id={id} className="j-app-rating" data-expressive={expressive && count === 5 || undefined}
      data-animate={jm.active ? undefined : 'off'}>
      {expressive && count === 5 && <RatingFace value={preview} />}
      <div className="j-app-stars" role="radiogroup" aria-label={ariaLabel ?? 'Rating'} onPointerLeave={() => setHover(null)}>
        {options.map(n => (
          <jm.adapter.button key={n} type="button" role="radio" className="j-press-icon" data-motion-press="true"
            style={{ transform: 'none', transitionProperty: 'background-color' }}
            initial={false} animate={selected === n ? 'selected' : 'rest'}
            whileHover={jm.active ? 'hover' : undefined} whileTap={jm.active ? 'tap' : undefined} aria-checked={selected === n}
            aria-label={`${n} of ${count}, ${word(n)}`} tabIndex={n === (selected ?? 1) ? 0 : -1}
            ref={(el: HTMLButtonElement | null) => { radios.current[n - 1] = el; }}
            onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => navigate(event, n)} onClick={() => select(n)}
            onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => { if (event.pointerType !== 'touch') setHover(n); }}>
            <jm.adapter.span style={{ display: 'inline-flex' }} transition={jm.spring('bouncy')}
              variants={{ rest: { scale: 1 }, selected: { scale: jm.active ? 1.06 : 1 }, hover: { scale: 1.14 }, tap: { scale: 0.92 } }}>
              <StarFill fill={n <= (preview ?? 0) ? 1 : 0} />
            </jm.adapter.span>
          </jm.adapter.button>
        ))}
      </div>
      <div className="j-app-rating-word">
        <span key={preview}>{preview ? word(preview) : 'Choose a rating'}</span>
        {clearable && <Button size="sm" variant="ghost" disabled={selected === null}
          onClick={() => { select(null); radios.current[0]?.focus(); }}>Clear</Button>}
      </div>
    </div>
  );
}

const reviewCounts = [82, 29, 9, 5, 3];
const reviewTotal = reviewCounts.reduce((sum, n) => sum + n, 0);
const reviewPoints = reviewCounts.reduce((sum, n, i) => sum + n * (5 - i), 0);

export function RatingCard({ id = 'rating-card', value, defaultValue = null, onValueChange }:
  ShowcaseProps & Pick<RatingProps, 'value' | 'defaultValue' | 'onValueChange'> = {}) {
  const { playSound } = useJuice();
  const [score, setScore] = useControllableState({ value, defaultValue, onChange: onValueChange });
  function rate(next: number | null) {
    if (next !== null && (!Number.isInteger(next) || next < 1 || next > 5)) return;
    setScore(next);
    playSound(next === null ? 'tap' : 'latch');
  }
  const vote = score != null && Number.isInteger(score) && score >= 1 && score <= 5 ? score : null;
  const total = reviewTotal + (vote === null ? 0 : 1);
  const average = Number(((reviewPoints + (vote ?? 0)) / total).toFixed(1));
  useJuiceAgentNode(id, 'RatingCard', { value: score, average, reviews: total }, {
    setRating: rate, clear: () => rate(null),
  });
  return (
    <section id={id} className="j-slab j-app-card j-reviews">
      <header className="j-app-head"><h3>Runbook reviews</h3><span>Last 30 days</span></header>
      <div className="j-app-review-sum">
        <div>
          <Rating readOnly value={average} />
          <span className="j-app-muted"><RollingNumber value={total} motion="step" /> reviews</span>
        </div>
        <ol className="j-app-histogram" aria-label="Rating distribution">{reviewCounts.map((base, i) => {
          const stars = 5 - i;
          const mine = vote === stars;
          const count = base + (mine ? 1 : 0);
          return (
            <li key={i} data-voted={mine || undefined} aria-label={`${stars} ${stars === 1 ? 'star' : 'stars'}, ${count} reviews`}>
              <span>{stars}</span><i><b style={{ width: `${count / total * 100}%` }} /></i>
              <RollingNumber value={count} motion="step" />
            </li>
          );
        })}</ol>
      </div>
      <div className="j-app-well">
        <h4>How helpful was this runbook?</h4>
        <Rating value={vote} expressive clearable onValueChange={rate} ariaLabel="Runbook helpfulness" />
      </div>
    </section>
  );
}

export type SortLane = 'Backlog' | 'In Progress';
export type PriorityTask = { id: string; title: string; lane: SortLane };
type SortMode = 'list' | 'board';
export type SortableListProps = ShowcaseProps & {
  tasks?: readonly PriorityTask[]; defaultTasks?: readonly PriorityTask[];
  onTasksChange?: (tasks: readonly PriorityTask[]) => void;
  mode?: SortMode; defaultMode?: SortMode; onModeChange?: (mode: SortMode) => void;
};

const lanes: readonly SortLane[] = ['Backlog', 'In Progress'];
const queueViews = [
  { value: 'list', label: 'List', icon: <ListOrdered size={15} aria-hidden="true" /> },
  { value: 'board', label: 'Board', icon: <Columns2 size={15} aria-hidden="true" /> },
] as const;
const initialTasks: readonly PriorityTask[] = [
  { id: 'OPS-42', title: 'Pin the runner image', lane: 'Backlog' },
  { id: 'OPS-38', title: 'Trace queue retries', lane: 'In Progress' },
  { id: 'OPS-36', title: 'Rotate staging keys', lane: 'Backlog' },
  { id: 'OPS-31', title: 'Rebuild search index', lane: 'In Progress' },
];

type DropTarget = { lane: SortLane | 'all'; targetId?: string; after?: boolean };

export function SortableList({
  id = 'sortable-list', tasks: controlledTasks, defaultTasks = initialTasks, onTasksChange,
  mode: controlledMode, defaultMode = 'list', onModeChange,
}: SortableListProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const flips = useRef<Animation[]>([]);
  const [tasks, setTasks] = useControllableState({ value: controlledTasks, defaultValue: defaultTasks, onChange: onTasksChange });
  const [mode, setMode] = useControllableState({ value: controlledMode, defaultValue: defaultMode, onChange: onModeChange });
  const root = useRef<HTMLElement>(null);
  const hintId = useId();
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; over: DropTarget | null } | null>(null);
  const over = drag?.over;
  const dragging = !!drag;
  const lanesRef = useContentHeight(jm.active, false);
  const [announcement, setAnnouncement] = useState('');
  const pointer = useRef<{
    id: number; task: string; x: number; y: number; dragging: boolean; origin: DOMRect; bounds: DOMRect;
  } | null>(null);
  const previousRects = useRef(new Map<string, DOMRect>());
  const focusAfter = useRef<string | null>(null);

  function rows() { return Array.from(root.current?.querySelectorAll<HTMLElement>('[data-task]') ?? []); }

  function captureLayout() {
    if (jm.active) previousRects.current = new Map(rows().map(row => [row.dataset.task!, row.getBoundingClientRect()]));
  }

  useIsomorphicLayoutEffect(() => {
    for (const flip of flips.current) flip.cancel();
    flips.current = [];
    for (const row of rows()) {
      const key = row.dataset.task!;
      if (focusAfter.current === key) row.querySelector<HTMLButtonElement>('.j-app-handle')?.focus({ preventScroll: true });
      const before = previousRects.current.get(key);
      if (!before || !jm.active || !row.animate) continue;
      const after = row.getBoundingClientRect();
      const dx = before.left - after.left, dy = before.top - after.top;
      if (dx || dy) flips.current.push(row.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], juiceTiming.shift));
    }
    previousRects.current.clear();
    focusAfter.current = null;
  }, [tasks, jm.active, mode, dragging]);

  function move(taskId: string, target: DropTarget, focus = false) {
    const task = tasks.find(t => t.id === taskId);
    if (!task || target.targetId === taskId) return;
    const lane = target.lane === 'all' ? task.lane : target.lane;
    const next = tasks.filter(t => t.id !== taskId);
    const index = target.targetId ? next.findIndex(t => t.id === target.targetId) : next.length;
    if (index < 0) return;
    next.splice(index + (target.after ? 1 : 0), 0, { ...task, lane });
    if (tasks.every((t, i) => t.id === next[i]?.id && t.lane === next[i]?.lane)) return;
    captureLayout();
    if (focus) focusAfter.current = taskId;
    setTasks(next);
    const slice = mode === 'list' ? next : next.filter(t => t.lane === lane);
    const place = slice.findIndex(t => t.id === taskId) + 1;
    setAnnouncement(`${task.title}, position ${place} of ${slice.length}${mode === 'board' ? ' in ' + lane : ''}.`);
    playSound('tick');
  }

  function step(taskId: string, direction: -1 | 1, focus = false) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const slice = mode === 'list' ? tasks : tasks.filter(t => t.lane === task.lane);
    const neighbor = slice[slice.findIndex(t => t.id === taskId) + direction];
    if (neighbor) move(taskId, { targetId: neighbor.id, lane: mode === 'list' ? 'all' : task.lane, after: direction > 0 }, focus);
  }

  function changeLane(taskId: string, focus = false) {
    const task = tasks.find(t => t.id === taskId);
    if (task && mode === 'board') move(taskId, { lane: task.lane === 'Backlog' ? 'In Progress' : 'Backlog' }, focus);
  }
  function changeMode(next: SortMode) {
    captureLayout();
    setPicked(null); setDrag(null); pointer.current = null;
    setMode(next);
  }

  function keyMove(event: KeyboardEvent<HTMLButtonElement>, task: PriorityTask) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat) return;
      const release = picked === task.id;
      setPicked(release ? null : task.id);
      setAnnouncement(`${task.title} ${release ? 'dropped' : 'picked up'}.`);
      playSound(release ? 'drop' : 'lift');
    } else if (picked === task.id) {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault(); step(task.id, event.key === 'ArrowUp' ? -1 : 1, true);
      } else if (event.key === 'Escape' || event.key === 'Tab') {
        setPicked(null); setAnnouncement(`${task.title} dropped.`); playSound('drop');
      } else if (mode === 'board' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        const lane = event.key === 'ArrowLeft' ? 'Backlog' : 'In Progress';
        if (task.lane !== lane) move(task.id, { lane }, true);
      }
    }
  }

  function hit(event: PointerEvent, origin: DOMRect): DropTarget | null {
    // The row stays in flow while its painted face moves. Dropping in the
    // original slot is a no-op, not an instruction to append to the lane.
    if (event.clientX >= origin.left && event.clientX <= origin.right &&
        event.clientY >= origin.top && event.clientY <= origin.bottom) return null;
    const node = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY);
    const lane = node?.closest<HTMLElement>('[data-task-lane]');
    if (!lane || !root.current?.contains(lane)) return null;
    const row = node?.closest<HTMLElement>('[data-task]');
    const rect = row?.getBoundingClientRect();
    return { lane: lane.dataset.taskLane as DropTarget['lane'], targetId: row?.dataset.task,
      after: rect ? event.clientY > rect.top + rect.height / 2 : undefined };
  }
  function pointerMove(event: PointerEvent) {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    if (!p.dragging && Math.hypot(event.clientX - p.x, event.clientY - p.y) < 5) return;
    if (!p.dragging) { p.dragging = true; setPicked(p.task); playSound('lift'); }
    const { origin, bounds } = p;
    setDrag({
      x: mode === 'list' ? 0 : Math.max(bounds.left - origin.left, Math.min(event.clientX - p.x, bounds.right - origin.right)),
      y: Math.max(bounds.top - origin.top, Math.min(event.clientY - p.y, bounds.bottom - origin.bottom)),
      over: hit(event, origin),
    });
  }
  function finishPointer(event: PointerEvent, cancel: boolean) {
    const p = pointer.current;
    if (!p || event.pointerId !== p.id) return;
    pointer.current = null;
    if (p.dragging) {
      captureLayout();
      const target = cancel ? null : hit(event, p.origin);
      if (target) move(p.task, target, true);
      if (!cancel) playSound('drop');
    }
    setDrag(null); setPicked(null);
  }

  useJuiceAgentNode(id, 'SortableList', { mode, tasks, picked }, {
    setMode: next => {
      if (next !== mode && (next === 'board' || next === 'list')) {
        changeMode(next);
        playSound('latch');
      }
    },
    moveUp: key => step(key, -1), moveDown: key => step(key, 1), moveLane: key => changeLane(key),
  });
  return (
    <section id={id} ref={root} className="j-slab j-app-card j-app-queue" {...pressEvents} data-animate={jm.active ? undefined : 'off'} onPointerMove={pointerMove}
      onPointerUp={e => finishPointer(e, false)} onPointerCancel={e => finishPointer(e, true)}
      onLostPointerCapture={e => finishPointer(e, true)}>
      <header className="j-app-head"><h3>Priority queue</h3>
        <SegmentedControl role="group" aria-label="Queue layout" options={queueViews} value={mode} onChange={changeMode} />
      </header>
      <span id={hintId} className="j-app-sr">Press Space to pick up or drop. Use up and down arrows to reorder, or left and right arrows to change lanes in board view.</span>
      <div><div className="j-app-lanes" ref={lanesRef} data-mode={mode}>
        {(mode === 'list' ? ['all' as const] : lanes).map(lane => {
          const visible = lane === 'all' ? tasks : tasks.filter(t => t.lane === lane);
          return <div key={lane} className="j-app-lane" data-task-lane={lane} data-drop={over?.lane === lane && !over.targetId || undefined}>
            {lane !== 'all' && <h4>{lane}<small>{visible.length}</small></h4>}
            <div role="list" aria-label={lane === 'all' ? 'Priorities' : lane}>
              {visible.map((task, index) => <jm.adapter.div key={task.id} role="listitem" className="j-app-task" data-task={task.id}
                initial={false} animate={{ y: jm.active && !dragging && picked === task.id ? -2 : 0 }} transition={jm.spring('snappy')}
                style={drag && picked === task.id ? { translate: `${drag.x}px ${drag.y}px`, pointerEvents: 'none' } : undefined}
                data-picked={picked === task.id || undefined}
                data-edge={over?.targetId === task.id && picked !== task.id ? (over.after ? 'after' : 'before') : undefined}>
                <button type="button" className="j-app-handle" title={`Reorder ${task.title}`}
                  aria-label={`Reorder ${task.title}`} aria-pressed={picked === task.id} aria-describedby={hintId}
                  onKeyDown={e => keyMove(e, task)} onPointerDown={e => {
                    if (e.button !== 0 || !e.isPrimary || pointer.current) return;
                    const row = e.currentTarget.closest<HTMLElement>('[data-task]');
                    if (!row || !lanesRef.current) return;
                    pointer.current = { id: e.pointerId, task: task.id, x: e.clientX, y: e.clientY, dragging: false,
                      origin: row.getBoundingClientRect(), bounds: lanesRef.current.getBoundingClientRect() };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}><GripVertical /></button>
                <div className="j-app-task-name">
                  <strong>{task.title}</strong>
                  <small>{task.id}{mode === 'list' && <span>{task.lane}</span>}</small>
                </div>
                <div className="j-app-task-actions">
                  <IconButton label={`Move ${task.title} up`} disabled={index === 0} onClick={() => step(task.id, -1, true)}><ArrowUp /></IconButton>
                  <IconButton label={`Move ${task.title} down`} disabled={index === visible.length - 1} onClick={() => step(task.id, 1, true)}><ArrowDown /></IconButton>
                  {mode === 'board' && <IconButton label={`Move ${task.title} to ${lane === 'Backlog' ? 'In Progress' : 'Backlog'}`}
                    onClick={() => changeLane(task.id, true)}><ArrowRightLeft /></IconButton>}
                </div>
              </jm.adapter.div>)}
            </div>
            {!visible.length && <p className="j-app-empty">{mode === 'board' ? 'Drop a task here' : 'Queue is empty'}</p>}
          </div>;
        })}
      </div></div>
      <span className="j-app-sr" role="status" aria-live="polite">{announcement}</span>
    </section>
  );
}

function PressButton({ children, ...props }: ComponentPropsWithoutRef<'button'>) {
  return <button type="button" {...pressEvents} {...props} data-motion-press="true">
    <span className="j-app-press-content">{children}</span>
  </button>;
}

function IconButton({ label, children, className, ...props }: ComponentPropsWithoutRef<'button'> & { label: string }) {
  return <PressButton type="button" className={clsx('j-app-icon', className)} title={label} aria-label={label} {...props}>{children}</PressButton>;
}

const routes = [
  { id: 'inbox', title: 'Inbox', group: 'Workspace', icon: Inbox, field: 'Open threads' },
  { id: 'projects', title: 'Projects', group: 'Workspace', icon: FolderGit2, field: 'Active projects' },
  { id: 'activity', title: 'Activity', group: 'Workspace', icon: Activity, field: 'Recent events' },
  { id: 'runners', title: 'Runners', group: 'System', icon: Terminal, field: 'Online runners' },
  { id: 'monitors', title: 'Monitors', group: 'System', icon: RadioTower, field: 'Live checks' },
] as const;
type AppRoute = typeof routes[number]['id'];
const workspaceFiles = {
  Relay: {
    inbox: ['Retry budget', 'Webhook delay', 'Cache miss'],
    projects: ['Edge ingest', 'Warm standby'],
    activity: ['Tag pushed', 'Build passed', 'Index synced'],
    runners: ['relay-east-1', 'relay-west-2'],
    monitors: ['Queue depth', 'Event lag', 'Read latency'],
  },
  Foundry: {
    inbox: ['Image digest', 'Build timeout'],
    projects: ['Base images', 'Build cache', 'Provenance'],
    activity: ['Image signed', 'Cache pruned'],
    runners: ['arm-build-1', 'x64-build-2', 'x64-build-3'],
    monitors: ['Disk usage', 'Build time'],
  },
} as const;
type WorkspaceName = keyof typeof workspaceFiles;
export type AppSidebarProps = ShowcaseProps & {
  route?: AppRoute; defaultRoute?: AppRoute; onRouteChange?: (route: AppRoute) => void;
  collapsed?: boolean; defaultCollapsed?: boolean; onCollapsedChange?: (value: boolean) => void;
  workspace?: WorkspaceName; defaultWorkspace?: WorkspaceName; onWorkspaceChange?: (workspace: WorkspaceName) => void;
};

export function AppSidebar({
  id = 'app-sidebar', route, defaultRoute = 'inbox', onRouteChange,
  collapsed, defaultCollapsed = false, onCollapsedChange,
  workspace, defaultWorkspace = 'Relay', onWorkspaceChange,
}: AppSidebarProps = {}) {
  const { playSound } = useJuice();
  const [current, setCurrent] = useControllableState({ value: route, defaultValue: defaultRoute, onChange: onRouteChange });
  const [compact, setCompact] = useControllableState({ value: collapsed, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const [space, setSpace] = useControllableState({ value: workspace, defaultValue: defaultWorkspace, onChange: onWorkspaceChange });
  const active = routes.find(item => item.id === current) ?? routes[0];
  const [buttons] = useState(() => new Map<AppRoute, HTMLButtonElement>());
  const { animate, rail, pill, ready } = useSegmentedIndicator(buttons, active.id, 'tactile');
  const files = workspaceFiles[space];
  const records = files[active.id];
  function navigate(next: AppRoute) {
    if (routes.some(r => r.id === next)) { setCurrent(next); playSound('tap'); }
  }
  function switchSpace(next: WorkspaceName) {
    if (Object.hasOwn(workspaceFiles, next)) { setSpace(next); playSound('latch'); }
  }
  function toggle() { setCompact(!compact); playSound('swipe'); }
  useJuiceAgentNode(id, 'AppSidebar', { route: current, collapsed: compact, workspace: space }, {
    navigate, toggleCollapsed: toggle, setWorkspace: switchSpace,
  });
  return (
    <section id={id} {...pressEvents} data-animate={animate ? undefined : 'off'} className="j-slab j-app-card j-app-shell" aria-label="Workspace navigation preview" data-compact={compact}>
      <div className="j-app-nav" role="navigation" aria-label="Application" data-indicator={ready || undefined}>
        <span ref={rail} className="j-seg-indicator" aria-hidden="true" style={{ visibility: ready ? undefined : 'hidden' }}>
          <span ref={pill} className="j-app-active-nav" />
        </span>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="j-app-switch-space" title={`Switch workspace, ${space}`} aria-label={`${space} · Switch workspace`}>
            <span className="j-app-workmark"><Layers size={17} /></span>
            {!compact && <><strong>{space}</strong><ChevronsUpDown size={13} /></>}
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content aria-label="Switch workspace">
              <DropdownMenu.RadioGroup value={space} onValueChange={next => switchSpace(next as WorkspaceName)}>
                {Object.keys(workspaceFiles).map(name => <DropdownMenu.RadioItem key={name} value={name}>
                  {name}<DropdownMenu.ItemIndicator><Check size={13} /></DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>)}
              </DropdownMenu.RadioGroup>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        {(['Workspace', 'System'] as const).map(group => <div key={group} className="j-app-nav-group" role="group" aria-label={group}>
          <h4 aria-hidden="true">{group}</h4>
          {routes.filter(r => r.group === group).map(r => {
            const badge = r.id === 'inbox' || r.id === 'runners' ? files[r.id].length : undefined;
            const label = badge === undefined ? r.title : `${r.title}, ${badge}`;
            return <button key={r.id} type="button" className="j-press-row" title={compact ? label : undefined} aria-label={compact ? label : undefined}
              ref={button => {
                if (button) buttons.set(r.id, button);
                else buttons.delete(r.id);
              }}
              aria-current={active.id === r.id ? 'page' : undefined} onClick={() => navigate(r.id)}>
              <r.icon />
              {!compact && <><span>{r.title}</span>{badge !== undefined && <small>{badge}</small>}</>}
            </button>;
          })}
        </div>)}
        <div className="j-app-operator" title="Inez Ruiz · Operator"><b aria-hidden="true">IR</b>
          <div className={compact ? 'j-app-sr' : undefined}><strong>Inez Ruiz</strong><small>Operator</small></div>
        </div>
      </div>
      <div className="j-app-route">
        <div className="j-app-route-head"><span>{space}</span>
          <IconButton label={compact ? 'Expand navigation' : 'Collapse navigation'} onClick={toggle} aria-expanded={!compact}>
            <span className="j-app-rail-icon" aria-hidden="true"><PanelLeftOpen /><PanelLeftClose /></span></IconButton>
        </div>
        <div className="j-app-route-content" key={space + current} aria-live="polite">
          <h3>{active.title}</h3><strong className="j-app-route-total">{String(records.length).padStart(2, '0')}</strong>
          <p>{active.field}</p>
          <ul>{records.map(item => <li key={item}><i aria-hidden="true" />{item}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

const intakeAreas = ['Queue worker', 'Read replica', 'Event relay', 'Build runner'] as const;
const intakeChecks = ['Rollback tested', 'Owner assigned', 'Metrics live', 'Runbook linked'] as const;
const confidenceWords = ['Uncertain', 'Low', 'Moderate', 'High', 'Very high'] as const;
export type QuestionnaireState = {
  step: 0 | 1 | 2 | 3;
  area: typeof intakeAreas[number] | null;
  checks: readonly typeof intakeChecks[number][];
  confidence: number | null;
};
export type QuestionnaireProps = ShowcaseProps & {
  value?: QuestionnaireState; defaultValue?: QuestionnaireState; onValueChange?: (state: QuestionnaireState) => void;
};
const blankIntake: QuestionnaireState = { step: 0, area: null, checks: [], confidence: null };
const questions = ['Which service is changing?', 'Which checks are complete?', 'How confident are you?', 'Review recorded'];

export function Questionnaire({ id = 'questionnaire', value, defaultValue = blankIntake, onValueChange }: QuestionnaireProps = {}) {
  const { playSound } = useJuice();
  const [form, setForm] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const { step, area, checks, confidence } = form;
  const jm = useJuiceMotion();
  const stage = useContentHeight(jm.active);
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  const fieldId = useId();
  const complete = step === 3;
  const ready = [!!area, checks.length > 0, confidence !== null][step];
  useEffect(() => {
    if (previous.current !== step) heading.current?.focus({ preventScroll: true });
    previous.current = step;
  }, [step]);

  function chooseArea(next: typeof intakeAreas[number]) {
    if (step === 0 && intakeAreas.includes(next)) { setForm({ ...form, area: next }); playSound('latch'); }
  }
  function toggleCheck(next: typeof intakeChecks[number]) {
    if (step !== 1 || !intakeChecks.includes(next)) return;
    setForm({ ...form, checks: checks.includes(next) ? checks.filter(c => c !== next) : [...checks, next] });
    playSound('latch');
  }
  function rate(next: number | null) {
    if (step === 2 && next !== null && Number.isInteger(next) && next >= 1 && next <= 5) {
      setForm({ ...form, confidence: next }); playSound('tick');
    }
  }
  function next() {
    if (!ready || complete) return;
    setForm({ ...form, step: (step + 1) as QuestionnaireState['step'] });
    playSound(step === 2 ? 'landed' : 'tap');
  }
  function back() {
    if (step > 0) { setForm({ ...form, step: (step - 1) as QuestionnaireState['step'] }); playSound('tap'); }
  }
  function reset() { setForm(blankIntake); playSound('swipe'); }
  function shortcut(e: KeyboardEvent<HTMLElement>) {
    if (step || e.repeat || e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey || !/^[1-4]$/.test(e.key)) return;
    const index = Number(e.key) - 1;
    e.preventDefault();
    chooseArea(intakeAreas[index]!);
    e.currentTarget.querySelectorAll<HTMLInputElement>('input[type=radio]')[index]?.focus();
  }

  useJuiceAgentNode(id, 'Questionnaire', { ...form, complete }, { chooseArea, toggleCheck, setConfidence: rate, next, back, reset });
  return <section id={id} className="j-slab j-app-card j-app-questionnaire" {...pressEvents} data-animate={jm.active ? undefined : 'off'} onKeyDown={shortcut}>
    <header className="j-app-head"><h3>Release intake</h3><span className="j-app-muted">{complete ? 'Complete' : <>Step <RollingNumber value={step + 1} /> of 3</>}</span></header>
    <div className="j-app-progress" role="progressbar" aria-label="Intake progress" aria-valuemin={0}
      aria-valuenow={Math.min(step + 1, 3)} aria-valuemax={3}>
      <jm.adapter.span style={{ display: 'block', height: '100%', background: 'currentColor', transformOrigin: 'left' }}
        initial={false} animate={{ scaleX: Math.min(step + 1, 3) / 3 }} transition={jm.spring('fluid', { bounded: true })} />
    </div>
    <div><div ref={stage} className="j-app-intake">
      <jm.adapter.AnimatePresence initial={false}>
        <jm.adapter.div key={step} initial={jm.active ? { x: step > previous.current ? 16 : -16, opacity: .65 } : false}
          animate={{ x: 0, opacity: 1 }} transition={jm.spring('fluid')}>
          <h4 ref={heading} id={fieldId} tabIndex={-1}>{complete && <CircleCheck />}{questions[step]}</h4>
          {step === 0 && <div className="j-app-choices" role="radiogroup" aria-labelledby={fieldId}>
            {intakeAreas.map((option, i) => (
              <label key={option} data-juice-pressable="" data-selected={area === option}>
                <input type="radio" name={fieldId} value={option} checked={area === option}
                  onChange={() => chooseArea(option)} aria-keyshortcuts={String(i + 1)} />
                <i aria-hidden="true" /><span>{option}</span><Kbd aria-hidden="true">{i + 1}</Kbd>
              </label>
            ))}
          </div>}
          {step === 1 && <div className="j-app-checks" role="group" aria-labelledby={fieldId}>
            <p>Select all that apply.</p>
            {intakeChecks.map(option => (
              <label key={option} data-juice-pressable="" data-selected={checks.includes(option)}>
                <input type="checkbox" checked={checks.includes(option)} onChange={() => toggleCheck(option)} />
                {checks.includes(option) ? <Check /> : <Plus />}<span>{option}</span>
              </label>
            ))}
          </div>}
          {step === 2 && <Rating ariaLabel="Release confidence" value={confidence} onValueChange={rate} labels={confidenceWords} />}
          {complete && <dl className="j-app-receipt">
            <dt>Service</dt><dd>{area}</dd><dt>Checks</dt><dd>{checks.join(' · ')}</dd>
            <dt>Confidence</dt><dd>{confidence && confidenceWords[confidence - 1]} · {confidence} / 5</dd>
          </dl>}
        </jm.adapter.div>
      </jm.adapter.AnimatePresence>
    </div></div>
    <div className="j-app-intake-foot">
      {complete ? <button className="j-app-control" type="button" onClick={reset}><RotateCcw />Reset</button> : <>
        <button className="j-app-control" type="button" onClick={back} disabled={step === 0}><ArrowLeft />Back</button>
        <button className="j-app-control j-app-primary" type="button" onClick={next} disabled={!ready}>
          {step === 2 ? 'Record review' : 'Next'}<ArrowRight />
        </button></>}
    </div>
  </section>;
}

function CopyIcon({ copied }: { copied: boolean }) {
  const jm = useJuiceMotion();
  return <jm.adapter.AnimatePresence initial={false}>
    <jm.adapter.span key={String(copied)} style={{ display: 'inline-flex' }} aria-hidden="true"
      initial={jm.active ? { scale: 0.85 } : false} animate={{ scale: 1 }} transition={jm.spring('snappy')}>
      {copied ? <Check /> : <Copy />}
    </jm.adapter.span>
  </jm.adapter.AnimatePresence>;
}

type PresetFormat = 'JSON' | 'TOML';
const currencySigns = { USD: '$', EUR: '€', JPY: '¥' } as const;
const currencyOptions = (Object.keys(currencySigns) as (keyof typeof currencySigns)[]).map(value => ({ value, label: value }));
const formatOptions = (['JSON', 'TOML'] as const).map(value => ({ value, label: value }));
export type EndpointPreset = { host: string; amount: string; currency: keyof typeof currencySigns; environment: 'Test' | 'Live' };
export type InputButtonGroupKitProps = ShowcaseProps & {
  value?: EndpointPreset; defaultValue?: EndpointPreset; onValueChange?: (value: EndpointPreset) => void;
};
const initialPreset: EndpointPreset = { host: 'relay.studio/events', amount: '250', currency: 'USD', environment: 'Test' };
const environments = [{ value: 'Test', label: 'Test' }, { value: 'Live', label: 'Live' }] as const;

export function InputButtonGroupKit({ id = 'input-button-group', value, defaultValue = initialPreset, onValueChange }: InputButtonGroupKitProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const [preset, setPreset] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const { host, amount, currency, environment } = preset;
  const [format, setFormat] = useState<PresetFormat>('JSON');
  const [feedback, setFeedback] = useState<{ target: 'url' | 'preset'; text: string; ok: boolean } | null>(null);
  const copyVersion = useRef(0);
  const hostField = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const address = host.trim();
  const url = `https://${address}`;
  let validURL = false;
  try {
    validURL = !!new URL(url).hostname && !address.startsWith('/') &&
      !/^[a-z][\w+.-]*:\/\/|[\s\\]/i.test(address);
  } catch {
    // Keep an incomplete address editable.
  }
  const validAmount = currency === 'JPY' ? /^\d+$/.test(amount) : /^\d+(?:\.\d{1,2})?$/.test(amount);
  const hostError = host && !validURL ? 'Enter a host and path, such as relay.studio/events.' : '';
  const amountError = amount && !validAmount ? (currency === 'JPY' ? 'Use whole yen' : 'Use up to two decimals') : '';
  const config = { environment, url, amount, currency };
  const serialized = format === 'JSON' ? JSON.stringify(config, null, 2) :
    Object.entries(config).map(([key, val]) => `${key} = ${JSON.stringify(val)}`).join('\n');
  const currentCopyText = feedback?.target === 'url' ? url : serialized;
  const result = feedback?.text === currentCopyText ? feedback : null;

  function change(patch: Partial<EndpointPreset>) { setPreset({ ...preset, ...patch }); }
  function setHost(next: string) { if (typeof next === 'string') change({ host: next.replace(/^https:\/\//i, '') }); }
  function setAmount(next: string) { if (typeof next === 'string') change({ amount: next }); }
  function setCurrency(next: EndpointPreset['currency']) {
    if (Object.hasOwn(currencySigns, next)) { change({ currency: next }); playSound('latch'); }
  }
  function setEnvironment(next: EndpointPreset['environment']) {
    if (next === 'Live' || next === 'Test') { change({ environment: next }); playSound('latch'); }
  }
  function chooseFormat(next: PresetFormat) {
    if (next === 'JSON' || next === 'TOML') { setFormat(next); playSound('latch'); }
  }
  async function copy(target: 'url' | 'preset') {
    if (!validURL || (target === 'preset' && !validAmount)) return;
    const text = target === 'url' ? url : serialized;
    const request = ++copyVersion.current;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { /* Render permission feedback below. */ }
    if (request !== copyVersion.current) return;
    setFeedback({ target, text, ok }); playSound(ok ? 'paid' : 'deny');
  }
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 2500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useJuiceAgentNode(id, 'InputButtonGroupKit', { ...preset, format, copied: result?.ok ? result.target : null }, {
    setHost, setAmount, setCurrency, setEnvironment, setFormat: chooseFormat, copyUrl: () => copy('url'), copyPreset: () => copy('preset'),
  });
  return <section id={id} className="j-slab j-app-card j-app-preset" data-animate={jm.active ? undefined : 'off'}>
    <header className="j-app-head"><h3>Endpoint preset</h3>
      <SegmentedControl role="group" aria-label="Environment" options={environments} value={environment}
        onChange={environment => change({ environment })} />
    </header>
    <div className="j-app-fields">
      <label htmlFor={fieldId}>Endpoint URL</label>
      <InputGroup aria-label="Endpoint URL">
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput ref={hostField} id={fieldId} value={host} spellCheck={false} autoCapitalize="none" inputMode="url" placeholder="host/path"
          onChange={e => setHost(e.target.value)} aria-invalid={!!hostError}
          aria-describedby={hostError ? fieldId + '-host-error' : undefined} />
        <InputGroupAddon>
          <IconButton label="Clear endpoint" disabled={!host} onClick={() => { setHost(''); hostField.current?.focus(); playSound('tap'); }}><X /></IconButton>
          <IconButton label="Copy URL" disabled={!validURL} onClick={() => copy('url')}><CopyIcon copied={result?.ok === true && result.target === 'url'} /></IconButton>
        </InputGroupAddon>
      </InputGroup>
      {hostError && <span className="j-app-error" role="alert" id={fieldId + '-host-error'}>{hostError}</span>}
      <label htmlFor={fieldId + '-amount'}>Monthly budget</label>
      <InputGroup aria-label="Monthly budget">
        <InputGroupAddon>{currencySigns[currency]}</InputGroupAddon>
        <InputGroupInput id={fieldId + '-amount'} inputMode={currency === 'JPY' ? 'numeric' : 'decimal'} value={amount}
          aria-invalid={!!amountError} onChange={e => setAmount(e.target.value)}
          aria-describedby={amountError ? fieldId + '-amount-error' : undefined} />
        <InputGroupAddon>
          <SimpleSelect size="sm" aria-label="Budget currency" value={currency}
            options={currencyOptions} onValueChange={next => change({ currency: next })} />
        </InputGroupAddon>
      </InputGroup>
      {amountError && <span className="j-app-error" role="alert" id={fieldId + '-amount-error'}>{amountError}</span>}
    </div>
    <div className="j-app-preset-foot">
      <span role="status" data-failed={result && !result.ok || undefined}>
        {result ? (result.ok ? (result.target === 'url' ? 'URL copied' : 'Preset copied') : 'Clipboard unavailable') : ''}
      </span>
      <ButtonGroup className="j-app-split" aria-label="Export preset">
        <PressButton disabled={!validURL || !validAmount} onClick={() => copy('preset')}>
          <CopyIcon copied={result?.ok === true && result.target === 'preset'} />Copy {format}
        </PressButton>
        <SimpleSelect size="sm" aria-label="Export format" value={format}
          options={formatOptions} onValueChange={setFormat} />
      </ButtonGroup>
    </div>
  </section>;
}

export type AgentTraceSpan = {
  id: string; name: string; startMs: number; durationMs: number;
  tone: 'ok' | 'signal' | 'warn'; status: string; tokens: number; costUSD: number;
  input: Record<string, unknown>; output: Record<string, unknown>;
  children?: readonly AgentTraceSpan[];
};
export type AgentTraceProps = ShowcaseProps & {
  root?: AgentTraceSpan; selected?: string; defaultSelected?: string; onSelectedChange?: (id: string) => void;
  expanded?: readonly string[]; defaultExpanded?: readonly string[]; onExpandedChange?: (ids: readonly string[]) => void;
};
const exampleTrace: AgentTraceSpan = {
  id: 'run', name: 'Agent Run', startMs: 0, durationMs: 842, tone: 'ok', status: 'Completed', tokens: 1860, costUSD: 0.0042,
  input: { change: 'events_v3', base: 'main' }, output: { patch: 'events.diff', files: 2 },
  children: [
    { id: 'context', name: 'Retrieve context', startMs: 0, durationMs: 118, tone: 'ok', status: 'Cache hit',
      tokens: 420, costUSD: 0.0006, input: { index: 'runbooks', limit: 4 }, output: { matches: 4, cache: 'hit' } },
    { id: 'diff', name: 'Tool: schema.diff', startMs: 118, durationMs: 246, tone: 'warn', status: 'Drift detected',
      tokens: 180, costUSD: 0.0004, input: { from: 'events_v2', to: 'events_v3' }, output: { changed: 2, review: 'required' } },
    { id: 'patch', name: 'Synthesize patch', startMs: 364, durationMs: 478, tone: 'signal', status: 'Patch ready',
      tokens: 1260, costUSD: 0.0032, input: { changes: 2, format: 'diff' }, output: { file: 'events.diff', lines: 38 } },
  ],
};

function traceEntries(span: AgentTraceSpan, parents: readonly string[] = []): { span: AgentTraceSpan; parents: readonly string[] }[] {
  return [{ span, parents }, ...(span.children ?? []).flatMap(child => traceEntries(child, [...parents, span.id]))];
}

export function AgentTrace({
  id = 'agent-trace', root = exampleTrace, selected: controlled, defaultSelected = root.id, onSelectedChange,
  expanded: controlledExpanded, defaultExpanded = [root.id], onExpandedChange,
}: AgentTraceProps = {}) {
  const motionEnabled = useJuiceMotionEnabled();
  const { playSound } = useJuice();
  const [selected, setSelected] = useControllableState({ value: controlled, defaultValue: defaultSelected, onChange: onSelectedChange });
  const [expanded, setExpanded] = useControllableState({ value: controlledExpanded, defaultValue: defaultExpanded, onChange: onExpandedChange });
  const entries = traceEntries(root);
  const treeId = useId();
  const tree = useRef<HTMLDivElement>(null);
  // A programmatic collapse can hide the row that still owns keyboard focus.
  useIsomorphicLayoutEffect(() => {
    const host = tree.current;
    const focused = host?.ownerDocument.activeElement;
    if (!host || !focused || !host.contains(focused)) return;
    // When several levels close together, only the outermost trigger stays reachable.
    const folded = Array.from(host.querySelectorAll('.j-app-branch-body[inert]')).find(node => node.contains(focused));
    if (!folded) return;
    const trigger = folded.previousElementSibling?.querySelector<HTMLButtonElement>('[aria-expanded]');
    trigger?.focus({ preventScroll: true });
  }, [expanded]);
  const active = entries.find(({ span, parents }) =>
    span.id === selected && parents.every(key => expanded.includes(key)))?.span ?? root;
  const total = Math.max(0, root.durationMs);
  function inspect(key: string) {
    const entry = entries.find(e => e.span.id === key);
    if (!entry) return;
    const missing = entry.parents.filter(parent => !expanded.includes(parent));
    if (missing.length) setExpanded([...expanded, ...missing]);
    setSelected(key); playSound('tap');
  }
  function toggle(key: string) {
    const entry = entries.find(e => e.span.id === key);
    if (!entry?.span.children?.length) return;
    if (expanded.includes(key)) {
      setExpanded(expanded.filter(parent => parent !== key));
      if (entries.find(e => e.span.id === selected)?.parents.includes(key)) setSelected(key);
    } else setExpanded([...expanded, key]);
    playSound('latch');
  }
  function renderBranch(span: AgentTraceSpan, depth: number) {
    const open = expanded.includes(span.id);
    const branchId = `${treeId}-${encodeURIComponent(span.id)}`;
    const start = total ? Math.max(0, Math.min(1, (span.startMs - root.startMs) / total)) : 0;
    const length = total ? Math.min(1 - start, Math.max(0, span.durationMs / total)) : 0;
    const hasChildren = !!span.children?.length;
    return <div key={span.id}>
      <div className="j-app-trace-row" data-tone={span.tone} data-selected={active.id === span.id}>
        <div className="j-app-trace-name" style={{ paddingInlineStart: Math.min(depth, 3) * 9 }}>
          {hasChildren ? <IconButton label={`${open ? 'Collapse' : 'Expand'} ${span.name}`}
            aria-expanded={open} aria-controls={branchId} onClick={() => toggle(span.id)}>
            <ChevronDown className="j-reveal-arrow" aria-hidden="true" />
          </IconButton> : <span className="j-app-branch" aria-hidden="true" />}
          <button type="button" className="j-press-row" aria-pressed={active.id === span.id} onClick={() => inspect(span.id)}
            title={`${span.name} · ${span.status} · ${span.durationMs} ms`}>{span.name}
            <span className="j-app-sr">, {span.status}, {span.durationMs} milliseconds</span>
          </button>
        </div>
        <div className="j-app-trace-track" aria-hidden="true"><i style={{ left: `${start * 100}%`, width: `${length * 100}%` }} /></div>
        <span className="j-app-duration" aria-hidden="true">{span.durationMs}<small> ms</small></span>
      </div>
      {hasChildren && <div id={branchId} className="j-app-branch-body j-reveal"
        data-open={open} aria-hidden={!open} inert={open ? undefined : inertValue}>
        <div>{span.children?.map(child => renderBranch(child, depth + 1))}</div>
      </div>}
    </div>;
  }
  useJuiceAgentNode(id, 'AgentTrace', { selected: active.id, expanded, durationMs: total, tokens: active.tokens, costUSD: active.costUSD }, {
    inspect, toggle,
  });
  return <section id={id} className="j-slab j-app-card j-app-trace" {...pressEvents} data-animate={motionEnabled ? undefined : 'off'}>
    <header className="j-app-head"><h3>Execution trace</h3><span className="j-app-mono">{entries.length} spans</span></header>
    <div ref={tree} className="j-app-waterfall">
      <div className="j-app-trace-axis" aria-hidden="true"><span>Span</span><div><span>0</span><span>{total} ms</span></div><span>Time</span></div>
      {renderBranch(root, 0)}
    </div>
    <div key={active.id} className="j-app-inspector" data-tone={active.tone} aria-label="Span details">
      <div className="j-app-inspect-head"><h4>{active.name}</h4>
        <span className="j-app-status">{active.tone === 'warn' ? <TriangleAlert /> : active.tone === 'signal' ? <CircleDot /> : <CircleCheck />}{active.status}</span>
      </div>
      <p className="j-app-resources">
        <span>{active.durationMs} ms</span>
        <span>{active.tokens.toLocaleString('en-US')} tokens</span>
        <span>${active.costUSD.toFixed(4)}</span>
      </p>
      <div className="j-app-payloads">{(['input', 'output'] as const).map(side => <div key={side}>
        <h5>{side === 'input' ? 'Input' : 'Output'}</h5>
        <pre>{JSON.stringify(active[side], null, 2)}</pre>
      </div>)}</div>
    </div>
  </section>;
}
