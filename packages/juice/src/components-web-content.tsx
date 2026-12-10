"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Archive, ArrowBigUp, ArrowDownRight, ArrowUpRight, AtSign, Bold, Check, CheckCheck,
  ChevronDown, CircleCheck, Code, GitPullRequest, Heading2, Inbox, Italic,
  Link as LinkIcon, List, MessageSquare, Plus, Quote, RotateCcw, Tag, TriangleAlert,
} from 'lucide-react';
import { useControllableState, useIsomorphicLayoutEffect, useJuice, useJuiceAgentNode, useJuiceMotion } from './behaviors.tsx';
import { Badge, RollingNumber, SegmentedControl } from './components.tsx';
import { Button } from './components-foundation-forms.tsx';

type BlockProps = { id?: string; title?: string };

function nextId(items: readonly { id: string }[], prefix: string) {
  const ids = new Set(items.map(item => item.id));
  let index = items.length + 1;
  while (ids.has(`${prefix}-${index}`)) index++;
  return `${prefix}-${index}`;
}

const formats = {
  heading: { label: 'Heading', icon: Heading2, prefix: '## ', suffix: '', sample: 'Heading' },
  bold: { label: 'Bold', icon: Bold, prefix: '**', suffix: '**', sample: 'bold text' },
  italic: { label: 'Italic', icon: Italic, prefix: '_', suffix: '_', sample: 'italic text' },
  code: { label: 'Inline code', icon: Code, prefix: '`', suffix: '`', sample: 'code' },
  quote: { label: 'Quote', icon: Quote, prefix: '> ', suffix: '', sample: 'Quote' },
  bullet: { label: 'Bullet list', icon: List, prefix: '- ', suffix: '', sample: 'List item' },
  link: { label: 'Link', icon: LinkIcon, prefix: '[', suffix: '](https://example.com)', sample: 'link text' },
} as const;

export type MarkdownFormat = keyof typeof formats;
type EditorMode = 'write' | 'preview';
const editorModes = [{ value: 'write', label: 'Write' }, { value: 'preview', label: 'Preview' }] as const;
const sampleDraft = '## Release notes\n\nThe new reader keeps your place between visits.\n\n- Resume at the last paragraph\n- Use **arrow keys** to turn a page';

function safeHref(raw: string) {
  try {
    const url = new URL(raw, 'https://preview.invalid/');
    if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return raw;
  } catch { /* Keep incomplete Markdown links readable while editing. */ }
  return undefined;
}

function inlineMarkdown(text: string, depth = 0): ReactNode {
  if (depth > 4) return text;
  const tokens = /(`([^`\n]+)`|\*\*(.+?)\*\*|_([^_\n]+)_|\*([^*\n]+)\*|\[([^\]\n]+)\]\(([^()\s]+)\))/g;
  const nodes: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(tokens)) {
    const at = match.index;
    nodes.push(text.slice(end, at));
    const [, token, code, bold, underscore, star, label, href] = match;
    if (code) nodes.push(<code key={at}>{code}</code>);
    else if (bold) nodes.push(<strong key={at}>{inlineMarkdown(bold, depth + 1)}</strong>);
    else if (underscore || star) nodes.push(<em key={at}>{inlineMarkdown((underscore || star)!, depth + 1)}</em>);
    else if (label && href && safeHref(href)) nodes.push(<a key={at} href={href}>{label}</a>);
    else nodes.push(label ?? token);
    end = at + match[0].length;
  }
  return [...nodes, text.slice(end)];
}

function MarkdownPreview({ value }: { value: string }) {
  const lines = value.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  const blockType = (line: string) => /^(#{1,6})\s+/.test(line) ? 'heading'
    : /^>\s?/.test(line) ? 'quote' : /^[-*]\s+/.test(line) ? 'list' : 'paragraph';
  for (let i = 0; i < lines.length;) {
    const start = i;
    const line = lines[i++]!;
    if (!line.trim()) continue;
    const type = blockType(line);
    if (type === 'heading') {
      const tag = /^#+/.exec(line)![0];
      const Heading = `h${tag.length}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
      blocks.push(<Heading key={start}>{inlineMarkdown(line.slice(tag.length).trimStart())}</Heading>);
      continue;
    }
    const group = [line];
    while (i < lines.length && lines[i]!.trim() && blockType(lines[i]!) === type) group.push(lines[i++]!);
    if (type === 'list') {
      blocks.push(<ul key={start}>{group.map((s, j) => <li key={j}>{inlineMarkdown(s.replace(/^[-*]\s+/, ''))}</li>)}</ul>);
    } else if (type === 'quote') {
      blocks.push(<blockquote key={start}>{inlineMarkdown(group.map(s => s.replace(/^>\s?/, '')).join(' '))}</blockquote>);
    } else {
      blocks.push(<p key={start}>{inlineMarkdown(group.join(' '))}</p>);
    }
  }
  return <div className="j-wc-prose" aria-label="Markdown preview">{blocks.length ? blocks : 'Nothing to preview yet.'}</div>;
}

export type RichTextEditorProps = BlockProps & {
  value?: string; defaultValue?: string; onChange?: (markdown: string) => void;
  mode?: EditorMode; defaultMode?: EditorMode; onModeChange?: (mode: EditorMode) => void;
  onSave?: (markdown: string) => void | Promise<void>;
};

export function RichTextEditor({
  id = 'rich-text-editor', title = 'Draft editor', value, defaultValue = sampleDraft, onChange,
  mode: controlledMode, defaultMode = 'write', onModeChange, onSave,
}: RichTextEditorProps = {}) {
  const { playSound } = useJuice();
  const [markdown, setMarkdown] = useControllableState({ value, defaultValue, onChange });
  const [mode, setMode] = useControllableState({ value: controlledMode, defaultValue: defaultMode, onChange: onModeChange });
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<[number, number] | null>(null);
  const counts = useMemo(() => ({
    words: markdown.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length ?? 0,
    characters: Array.from(markdown).length,
  }), [markdown]);
  useIsomorphicLayoutEffect(() => {
    if (field.current && selection.current) {
      field.current.focus();
      field.current.setSelectionRange(...selection.current);
      selection.current = null;
    }
  }, [markdown, mode]);

  function edit(text: string) {
    if (typeof text !== 'string') return;
    setFailed(false);
    setMarkdown(text);
  }
  function format(key: MarkdownFormat, range?: { start: number; end: number }) {
    if (!Object.hasOwn(formats, key) || mode !== 'write' || !field.current) return;
    const { prefix, suffix, sample } = formats[key];
    let { selectionStart: start, selectionEnd: end } = field.current;
    if (range) {
      if (!Number.isInteger(range.start) || !Number.isInteger(range.end)) return;
      start = Math.max(0, Math.min(markdown.length, range.start));
      end = Math.max(start, Math.min(markdown.length, range.end));
    }
    if (!suffix) {
      const lastChar = end > start ? end - 1 : end;
      const nextBreak = markdown.indexOf('\n', lastChar);
      start = markdown.slice(0, start).lastIndexOf('\n') + 1;
      end = nextBreak < 0 ? markdown.length : nextBreak;
    }
    const content = markdown.slice(start, end) || sample;
    const replacement = suffix ? prefix + content + suffix : content.split('\n').map(line => prefix + line).join('\n');
    selection.current = key === 'link'
      ? [start + prefix.length + content.length + 2, start + replacement.length - 1]
      : [start + prefix.length, start + replacement.length - suffix.length];
    edit(markdown.slice(0, start) + replacement + markdown.slice(end));
    playSound('tap');
  }
  async function save() {
    if (inFlight.current || !markdown.trim() || saved === markdown) return;
    inFlight.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await onSave?.(markdown);
      setSaved(markdown);
      playSound('paid');
    } catch {
      setFailed(true);
      playSound('deny');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }
  useJuiceAgentNode(id, 'RichTextEditor', { value: markdown, mode, ...counts, saved: saved === markdown, saving, failed }, {
    setValue: edit,
    format: (input?: MarkdownFormat | { format: MarkdownFormat; start: number; end: number }) => {
      if (typeof input === 'string') format(input);
      else if (input) format(input.format, input);
    },
    setMode: (next: EditorMode) => {
      if (next === 'write' || next === 'preview') setMode(next);
    }, save,
  });
  return (
    <section id={id} className="j-slab j-wc-card" aria-label={title}>
      <header className="j-wc-head">
        <h3>{title}</h3>
        <SegmentedControl aria-label="Editor mode" options={editorModes} value={mode} onChange={setMode} />
      </header>
      <div className="j-wc-editor">
        {mode === 'write' ? <>
          <div className="j-wc-tools" role="group" aria-label="Markdown formatting">
            {(Object.keys(formats) as MarkdownFormat[]).map(key => {
              const { icon: Icon, label } = formats[key];
              return <Button key={key} size="icon-sm" variant="ghost" aria-label={label} title={label}
                onMouseDown={event => event.preventDefault()} onClick={() => format(key)}><Icon size={15} /></Button>;
            })}
          </div>
          <textarea ref={field} aria-label="Markdown draft" placeholder="Write a draft…" value={markdown}
            onChange={event => edit(event.target.value)}
            onKeyDown={event => {
              if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.nativeEvent.isComposing) return;
              const key = event.key.toLowerCase();
              const shortcut = { b: 'bold', i: 'italic', k: 'link' } as const;
              if (key === 's') {
                event.preventDefault();
                void save();
              } else if (key === 'b' || key === 'i' || key === 'k') {
                event.preventDefault();
                format(shortcut[key]);
              }
            }} />
        </> : <MarkdownPreview value={markdown} />}
      </div>
      <footer className="j-wc-foot">
        <span className="j-wc-meta">{counts.words} {counts.words === 1 ? 'word' : 'words'} · {counts.characters} chars</span>
        <Button size="sm" variant="primary" className="j-wc-save" onClick={save}
          disabled={saving || !markdown.trim() || saved === markdown} aria-busy={saving}>
          {saved === markdown ? <><Check size={13} /> Saved</> : saving ? 'Saving…' : 'Save draft'}
        </Button>
      </footer>
      {failed && <p className="j-wc-error" role="alert">Couldn’t save this draft. Try again.</p>}
    </section>
  );
}

export type ThreadComment = {
  id: string; parentId?: string; author: string; role?: string; body: string;
  /** Unix timestamp in milliseconds. */
  postedAt: number;
  votes: number; upvoted?: boolean;
};

function demoComments(): ThreadComment[] {
  const now = Date.now();
  return [
    { id: 'reader', author: 'Linnea Holm', role: 'Design', body: 'Can we keep the reading position when someone switches themes?',
      postedAt: now - 38 * 60_000, votes: 6 },
    { id: 'position', parentId: 'reader', author: 'Dev Patel', role: 'Engineer', body: 'It now follows the paragraph anchor. The patch is in review.',
      postedAt: now - 12 * 60_000, votes: 3 },
  ];
}

function relativeTime(time: number, now: number | null) {
  if (now === null) return '…';
  const minutes = Math.max(0, Math.floor((now - time) / 60_000));
  if (minutes === 0) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

export type CommentThreadProps = BlockProps & {
  comments?: ThreadComment[]; defaultComments?: ThreadComment[]; onCommentsChange?: (items: ThreadComment[]) => void;
  resolved?: boolean; defaultResolved?: boolean; onResolvedChange?: (resolved: boolean) => void;
  collapsed?: boolean; defaultCollapsed?: boolean; onCollapsedChange?: (collapsed: boolean) => void;
  currentAuthor?: string; currentRole?: string;
};

export function CommentThread({
  id = 'comment-thread', title = 'Reader feedback', comments: controlledComments, defaultComments, onCommentsChange,
  resolved: controlledResolved, defaultResolved = false, onResolvedChange,
  collapsed: controlledCollapsed, defaultCollapsed = false, onCollapsedChange, currentAuthor = 'You', currentRole,
}: CommentThreadProps = {}) {
  const { playSound } = useJuice();
  const jm = useJuiceMotion();
  const [seed] = useState(() => defaultComments ?? demoComments());
  const [comments, setComments] = useControllableState({ value: controlledComments, defaultValue: seed, onChange: onCommentsChange });
  const [resolved, setResolved] = useControllableState({ value: controlledResolved, defaultValue: defaultResolved, onChange: onResolvedChange });
  const [collapsed, setCollapsed] = useControllableState({ value: controlledCollapsed, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const [replyTo, setReplyTo] = useState<string | null>();
  const [drafts, setDrafts] = useState(new Map<string | null, string>());
  const [now, setNow] = useState<number | null>(null);
  const replyButton = useRef<HTMLButtonElement | null>(null);
  const replyInput = useRef<HTMLTextAreaElement>(null);
  const threadId = useId();
  const draft = drafts.get(replyTo ?? null) ?? '';
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!resolved && !collapsed && replyTo !== undefined) replyInput.current?.focus();
  }, [replyTo, resolved, collapsed]);

  function upvote(commentId: string) {
    if (!comments.some(item => item.id === commentId)) return;
    setComments(comments.map(item => item.id === commentId
      ? { ...item, upvoted: !item.upvoted, votes: Math.max(0, item.votes + (item.upvoted ? -1 : 1)) } : item));
    playSound('pop');
  }
  function openReply(parentId: string | null) {
    if (resolved || (parentId !== null && !comments.some(item => item.id === parentId))) return;
    setCollapsed(false);
    setReplyTo(parentId);
    playSound('tap');
  }
  function closeReply() {
    setReplyTo(undefined);
    replyButton.current?.focus();
  }
  function reply(payload?: { parentId?: string | null; body?: string }) {
    const parentId = payload?.parentId ?? undefined;
    const body = payload?.body?.trim();
    if (!body || resolved || (parentId !== undefined && !comments.some(item => item.id === parentId))) return;
    const postedAt = Date.now();
    setComments([...comments, { id: nextId(comments, 'comment'), parentId, author: currentAuthor,
      role: currentRole, body, postedAt, votes: 0 }]);
    setNow(postedAt);
    setDrafts(prev => { const next = new Map(prev); next.delete(parentId ?? null); return next; });
    closeReply();
    playSound('paid');
  }
  function resolve(next: boolean) {
    if (typeof next === 'boolean' && next !== resolved) { setResolved(next); playSound('latch'); }
  }
  function collapse(next: boolean) {
    if (typeof next === 'boolean' && next !== collapsed) { setCollapsed(next); playSound('latch'); }
  }

  useJuiceAgentNode(id, 'CommentThread', { comments, resolved, collapsed, replyTo, draft }, {
    upvote, openReply, reply, setResolved: resolve, setCollapsed: collapse,
  });

  const composer = (
    <form className="j-wc-composer" onSubmit={event => { event.preventDefault(); reply({ parentId: replyTo, body: draft }); }}>
      <textarea ref={replyInput} aria-label="Your comment" placeholder="Write a reply…" rows={2} value={draft}
        onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeReply(); } }}
        onChange={event => {
          const text = event.currentTarget.value;
          setDrafts(prev => new Map(prev).set(replyTo ?? null, text));
        }} />
      <div className="j-wc-actions">
        <Button size="xs" variant="ghost" onClick={closeReply}>Cancel</Button>
        <Button size="xs" type="submit" disabled={!draft.trim()}>{replyTo === null ? 'Post comment' : 'Post reply'}</Button>
      </div>
    </form>
  );
  const childrenByParent = new Map<string | undefined, ThreadComment[]>();
  for (const item of comments) {
    const siblings = childrenByParent.get(item.parentId) ?? [];
    siblings.push(item);
    childrenByParent.set(item.parentId, siblings);
  }
  function branch(parentId?: string, depth = 0): ReactNode {
    const children = childrenByParent.get(parentId);
    if (!children?.length) return null;
    return <ol className="j-wc-thread-list" data-nested={depth > 0 || undefined} data-indent={depth > 0 && depth < 3 || undefined}>
      {children.map(item => <li key={item.id}>
        <article className="j-wc-comment">
          <span className="j-wc-avatar" aria-hidden="true">
            {item.author.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase()}
          </span>
          <div className="j-wc-comment-copy">
            <div className="j-wc-byline"><strong>{item.author}</strong>{item.role && <Badge size="xs">{item.role}</Badge>}
              <time className="j-wc-meta" dateTime={now !== null && Number.isFinite(item.postedAt) ? new Date(item.postedAt).toISOString() : undefined}>
                {relativeTime(item.postedAt, now)}
              </time>
            </div>
            <p>{item.body}</p>
            <div className="j-wc-comment-actions">
              <Button variant="secondary" size="xs" className="j-wc-vote" aria-pressed={!!item.upvoted}
                aria-label={`Upvote comment by ${item.author}, ${item.votes} votes`} onClick={() => upvote(item.id)}>
                <ArrowBigUp size={14} /><span aria-hidden="true"><RollingNumber value={item.votes} /></span>
              </Button>
              {!resolved && <Button size="xs" variant="ghost" aria-expanded={replyTo === item.id}
                onClick={event => { replyButton.current = event.currentTarget; openReply(item.id); }}>Reply</Button>}
            </div>
          </div>
        </article>
        <jm.adapter.AnimatePresence initial={false}>
          {!resolved && replyTo === item.id && (
            <jm.adapter.div
              key="inline-composer"
              initial={jm.active ? { height: 0, opacity: 0 } : false}
              animate={{ height: 'auto', opacity: 1 }}
              exit={jm.active ? { height: 0, opacity: 0 } : undefined}
              transition={jm.spring('fluid')}
              style={{ overflow: 'hidden' }}
            >
              {composer}
            </jm.adapter.div>
          )}
        </jm.adapter.AnimatePresence>
        {branch(item.id, depth + 1)}
      </li>)}
    </ol>;
  }
  return (
    <section id={id} className="j-slab j-wc-card" aria-label={title}>
      <header className="j-wc-head"><h3>{title}</h3><div className="j-wc-actions">
        <Button size="xs" variant="secondary" pressed={resolved} className="j-wc-resolve"
          onClick={() => resolve(!resolved)}><CircleCheck size={13} />{resolved ? 'Resolved' : 'Resolve'}</Button>
        <Button size="icon-sm" variant="ghost" aria-label={collapsed ? 'Expand thread' : 'Collapse thread'}
          aria-expanded={!collapsed} aria-controls={threadId} onClick={() => collapse(!collapsed)}>
          <ChevronDown size={15} className="j-wc-chevron" data-open={!collapsed} /></Button>
      </div></header>
      <jm.adapter.div
        id={threadId}
        initial={false}
        animate={{ height: collapsed ? 0 : 'auto', opacity: collapsed ? 0 : 1 }}
        transition={jm.spring('fluid')}
        style={{ overflow: 'hidden' }}
        aria-hidden={collapsed}
        inert={collapsed || undefined}
      >
        {branch()}
        {!comments.length && <div className="j-wc-empty"><MessageSquare size={22} /><p>No comments yet.</p>
          {!resolved && (replyTo === null ? composer : <Button size="sm" onClick={event => {
            replyButton.current = event.currentTarget; openReply(null);
          }}>Add comment</Button>)}</div>}
      </jm.adapter.div>
      <jm.adapter.AnimatePresence initial={false}>
        {collapsed && (
          <jm.adapter.div
            key="collapsed-summary"
            initial={jm.active ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={jm.active ? { height: 0, opacity: 0 } : undefined}
            transition={jm.spring('fluid')}
            style={{ overflow: 'hidden' }}
          >
            <p className="j-wc-summary">{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</p>
          </jm.adapter.div>
        )}
      </jm.adapter.AnimatePresence>
    </section>
  );
}

export type ActivityKind = 'release' | 'review' | 'incident';
type ActivityFilter = 'all' | ActivityKind;
export type TimelineEvent = { id: string; kind: ActivityKind; title: string; time: string; detail: string };
const kindInfo = {
  release: { label: 'Release', icon: Tag, tone: 'ok' },
  review: { label: 'Review', icon: GitPullRequest, tone: 'signal' },
  incident: { label: 'Incident', icon: TriangleAlert, tone: 'warn' },
} as const;
const activityFilters = [
  { value: 'all', label: 'All' }, { value: 'release', label: 'Releases' },
  { value: 'review', label: 'Reviews' }, { value: 'incident', label: 'Incidents' },
] as const;
const sampleEvents: TimelineEvent[] = [
  { id: 'reader-24', kind: 'release', title: 'Reader 2.4 shipped', time: '14:32 UTC', detail: 'Production · v2.4.0 · Deployed by Dev Patel. Reading positions now sync across devices.' },
  { id: 'nav-review', kind: 'review', title: 'Keyboard review approved', time: '13:18 UTC', detail: 'Pull request #284 · Linnea Holm verified focus order across all reader controls.' },
  { id: 'queue', kind: 'incident', title: 'Indexing queue delayed', time: '10:46 UTC', detail: 'Search · INC-041 · Queue depth returned to normal after the worker pool scaled up.' },
];

function EventDetail({ open, children, id }: { open: boolean; children: ReactNode; id: string }) {
  const jm = useJuiceMotion();
  const content = <div className="j-wc-detail-inner"><p>{children}</p></div>;
  return jm.adapter
    ? <jm.adapter.div id={id} className="j-wc-motion-detail" aria-hidden={!open} initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }} transition={jm.spring('fluid')}>{content}</jm.adapter.div>
    : <div id={id} className="j-wc-detail" data-open={open} aria-hidden={!open}>{content}</div>;
}

export type ActivityTimelineProps = BlockProps & {
  events?: TimelineEvent[]; defaultEvents?: TimelineEvent[]; onEventsChange?: (events: TimelineEvent[]) => void;
  filter?: ActivityFilter; defaultFilter?: ActivityFilter; onFilterChange?: (filter: ActivityFilter) => void;
  expandedId?: string | null; defaultExpandedId?: string | null; onExpandedChange?: (id: string | null) => void;
};

export function ActivityTimeline({
  id = 'activity-timeline', title = 'Activity timeline', events: controlledEvents, defaultEvents = sampleEvents, onEventsChange,
  filter: controlledFilter, defaultFilter = 'all', onFilterChange, expandedId, defaultExpandedId = null, onExpandedChange,
}: ActivityTimelineProps = {}) {
  const { playSound } = useJuice();
  const uid = useId();
  const [events, setEvents] = useControllableState({ value: controlledEvents, defaultValue: defaultEvents, onChange: onEventsChange });
  const [filter, setFilter] = useControllableState({ value: controlledFilter, defaultValue: defaultFilter, onChange: onFilterChange });
  const [expanded, setExpanded] = useControllableState({ value: expandedId, defaultValue: defaultExpandedId, onChange: onExpandedChange });
  const [composing, setComposing] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [kind, setKind] = useState<ActivityKind>('release');
  const openButton = useRef<HTMLButtonElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (composing) titleInput.current?.focus(); }, [composing]);
  function disclose(eventId: string | null) {
    if (eventId !== null && !events.some(event => event.id === eventId)) return;
    setExpanded(eventId);
    playSound('latch');
  }
  function closeForm() {
    setComposing(false);
    openButton.current?.focus();
  }
  function logEvent(payload?: Pick<TimelineEvent, 'kind' | 'title'> & Partial<Pick<TimelineEvent, 'detail' | 'time'>>) {
    if (!payload?.title?.trim() || !Object.hasOwn(kindInfo, payload.kind)) return;
    const time = payload.time ?? `${new Date().toISOString().slice(11, 16)} UTC`;
    const item = { id: nextId(events, 'event'), title: payload.title.trim(), kind: payload.kind, time,
      detail: payload.detail?.trim() || `${kindInfo[payload.kind].label} · Logged manually at ${time}.` };
    setEvents([item, ...events]);
    if (filter !== 'all' && filter !== item.kind) setFilter(item.kind);
    if (composing) closeForm();
    setEventTitle('');
    playSound('paid');
  }
  const visible = events.filter(event => filter === 'all' || event.kind === filter);
  useJuiceAgentNode(id, 'ActivityTimeline', { events, filter, expandedId: expanded }, {
    setFilter: (next: ActivityFilter) => { if (activityFilters.some(item => item.value === next)) setFilter(next); },
    setExpanded: disclose, logEvent,
  });
  return (
    <section id={id} className="j-slab j-wc-card" aria-label={title}>
      <header className="j-wc-head"><h3>{title}</h3>
        <Button ref={openButton} variant="secondary" size="xs" aria-expanded={composing} onClick={() => {
          if (!composing && !eventTitle.trim()) setKind(filter === 'all' ? 'release' : filter);
          setComposing(!composing); playSound('tap');
        }}><Plus size={13} />Log event</Button>
      </header>
      <SegmentedControl className="j-wc-filter" aria-label="Activity filter" options={activityFilters} value={filter} onChange={setFilter} />
      {composing && <form className="j-wc-log-form" onKeyDown={event => { if (event.key === 'Escape') closeForm(); }}
        onSubmit={event => { event.preventDefault(); logEvent({ kind, title: eventTitle }); }}>
        <input ref={titleInput} aria-label="Event title" placeholder="Event title" value={eventTitle} onChange={event => setEventTitle(event.target.value)} />
        <div className="j-wc-actions">
          <select aria-label="Event category" value={kind} onChange={event => setKind(event.target.value as ActivityKind)}>
            {activityFilters.slice(1).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <Button size="xs" variant="ghost" onClick={closeForm}>Cancel</Button>
          <Button size="xs" type="submit" disabled={!eventTitle.trim()}>Add event</Button>
        </div>
      </form>}
      <ol className="j-wc-events">{visible.map(event => {
        const { label, icon: Icon, tone } = kindInfo[event.kind];
        const open = expanded === event.id;
        const detailId = `${uid}-${encodeURIComponent(event.id)}`;
        return <li key={event.id}>
          <span className="j-wc-node" data-tone={tone} aria-hidden="true"><Icon size={13} /></span>
          <div className="j-wc-event-copy">
            <button type="button" className="j-wc-event" aria-expanded={open} aria-controls={detailId} onClick={() => disclose(open ? null : event.id)}>
              <span><strong>{event.title}</strong><small>{label} · <span className="j-wc-meta">{event.time}</span></small></span>
              <ChevronDown size={14} className="j-wc-chevron" data-open={open} />
            </button>
            <EventDetail open={open} id={detailId}>{event.detail}</EventDetail>
          </div>
        </li>;
      })}</ol>
      {!visible.length && <p className="j-wc-summary">No {filter === 'all' ? 'events' : activityFilters.find(item => item.value === filter)?.label.toLowerCase()} logged.</p>}
    </section>
  );
}

export type ChartPeriod = '7D' | '30D' | '90D';
export type AreaChartPoint = { label: string; value: number };
export type AreaChartSeries = Record<ChartPeriod, readonly AreaChartPoint[]>;
const chartPeriods = [{ value: '7D', label: '7D' }, { value: '30D', label: '30D' }, { value: '90D', label: '90D' }] as const;

function readerSeries(): AreaChartSeries {
  const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const today = new Date();
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const points = Array.from({ length: 90 }, (_, i) => ({
    label: dateFormat.format(end - (89 - i) * 86_400_000),
    value: Math.round(480 + i * 7.8 + 115 * Math.sin(i * .55) + 48 * Math.sin(i * 1.72)),
  }));
  return { '7D': points.slice(-7), '30D': points.slice(-30), '90D': points };
}

const chartW = 400, chartH = 152, plotLeft = 8, plotRight = chartW - 8, baseline = chartH - 4;
const defaultMetricFormat = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });

function plotSeries(points: readonly AreaChartPoint[]) {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) { low = Math.min(low, point.value); high = Math.max(high, point.value); }
  if (!points.length) return { coords: [], path: '', ticks: [] };
  const yFor = (value: number) => low === high ? chartH / 2
    : baseline - 8 - (value - low) / (high - low) * (baseline - 16) / 1.12;
  const ticks = (low === high ? [low] : [high, low / 2 + high / 2, low])
    .map(value => ({ value, y: yFor(value) }));
  const coords = points.map(({ value }, i) => ({
    x: points.length === 1 ? chartW / 2 : plotLeft + i / (points.length - 1) * (plotRight - plotLeft),
    y: yFor(value),
  }));
  // A horizontal tangent at each local extremum keeps the curve inside its sample range.
  const slopes = coords.slice(1).map((p, i) => (p.y - coords[i]!.y) / (p.x - coords[i]!.x));
  const tangent = (i: number) => {
    const left = slopes[i - 1], right = slopes[i];
    if (left === undefined || right === undefined) return left ?? right ?? 0;
    return left * right > 0 ? 2 * left * right / (left + right) : 0;
  };
  let path = '';
  for (const [i, point] of coords.entries()) {
    const prev = coords[i - 1];
    if (!prev) { path = `M ${point.x} ${point.y}`; continue; }
    const dx = (point.x - prev.x) / 3;
    path += ` C ${prev.x + dx} ${prev.y + dx * tangent(i - 1)}, ${point.x - dx} ${point.y - dx * tangent(i)}, ${point.x} ${point.y}`;
  }
  return { coords, path, ticks };
}

export type AreaChartProps = BlockProps & {
  /** Equally spaced observations for each timeframe, ordered oldest to newest. */
  series?: AreaChartSeries;
  period?: ChartPeriod; defaultPeriod?: ChartPeriod; onPeriodChange?: (period: ChartPeriod) => void;
  activeIndex?: number | null; defaultActiveIndex?: number | null; onActiveIndexChange?: (index: number | null) => void;
  formatValue?: (value: number) => string;
};

export function AreaChart({
  id = 'area-chart', title = 'Article reads', series, period: controlledPeriod, defaultPeriod = '7D', onPeriodChange,
  activeIndex, defaultActiveIndex = null, onActiveIndexChange, formatValue = defaultMetricFormat,
}: AreaChartProps = {}) {
  const { playSound } = useJuice();
  const gradient = useId();
  const data = useMemo(() => series ?? readerSeries(), [series]);
  const [period, setPeriod] = useControllableState({ value: controlledPeriod, defaultValue: defaultPeriod, onChange: onPeriodChange });
  const [position, setPosition] = useControllableState({ value: activeIndex, defaultValue: defaultActiveIndex, onChange: onActiveIndexChange });
  const points = useMemo(() => data[period].filter(point => Number.isFinite(point.value)), [data, period]);
  const { coords, path, ticks } = useMemo(() => plotSeries(points), [points]);
  const last = points.length - 1;
  const index = Math.min(last, Math.max(0, position == null || !Number.isFinite(position) ? last : Math.round(position)));
  const active = points[index], coord = coords[index], first = points[0];
  const delta = active && first ? active.value - first.value : 0;
  const deltaText = first?.value
    ? `${Math.abs(100 * delta / first.value).toFixed(1)}%` : formatValue(Math.abs(delta));
  function changePeriod(next: ChartPeriod) {
    if (period === next || !chartPeriods.some(item => item.value === next)) return;
    setPeriod(next);
    setPosition(null);
  }
  function selectPoint(next: number) {
    if (!Number.isFinite(next) || last < 0) return;
    const snapped = Math.max(0, Math.min(last, Math.round(next)));
    if (snapped === index) return;
    setPosition(snapped);
    playSound('tick');
  }
  function snapPointer(clientX: number, rect: DOMRect) {
    if (rect.width) selectPoint(((clientX - rect.left) / rect.width * chartW - plotLeft) / (plotRight - plotLeft) * last);
  }
  useJuiceAgentNode(id, 'AreaChart', { period, activeIndex: index, point: active ?? null, delta }, {
    setPeriod: changePeriod, selectPoint,
  });
  return (
    <section id={id} className="j-slab j-wc-card j-wc-chart" style={{ width: '100%' }} aria-label={title}>
      <header className="j-wc-head"><h3>{title}</h3>
        <SegmentedControl aria-label="Chart timeframe" value={period} options={chartPeriods} onChange={changePeriod} />
      </header>
      {active && coord && first ? <>
        <div className="j-wc-metric">
          <strong aria-label={formatValue(active.value)}><span aria-hidden="true"><RollingNumber value={active.value} format={formatValue} /></span></strong>
          <Badge size="xs" tone={delta === 0 ? 'neutral' : delta > 0 ? 'ok' : 'warn'}
            title={`Change since ${first.label}`}>
            {delta !== 0 && (delta > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />)}
            {delta > 0 ? '+' : delta < 0 ? '−' : ''}{deltaText}
          </Badge>
          <span className="j-wc-baseline">since {first.label}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'fit-content(25%) minmax(0, 1fr)' }}>
          <div aria-hidden="true" className="j-wc-meta" style={{ display: 'grid', minWidth: 0, paddingInlineEnd: 3 }}>
            {ticks.map(tick => (
              <span key={tick.y} style={{ gridArea: '1 / 1', alignSelf: 'start', textAlign: 'end',
                marginTop: tick.y, transform: 'translateY(-50%)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {formatValue(tick.value)}
              </span>
            ))}
          </div>
          <div className="j-wc-plot" role="slider" tabIndex={0} aria-label={`${title} by date`}
            aria-valuemin={0} aria-valuemax={last} aria-valuenow={index} aria-valuetext={`${active.label}, ${formatValue(active.value)}`}
            onPointerDown={event => {
              event.currentTarget.focus({ preventScroll: true });
              snapPointer(event.clientX, event.currentTarget.getBoundingClientRect());
            }}
            onPointerMove={event => snapPointer(event.clientX, event.currentTarget.getBoundingClientRect())}
            onKeyDown={event => {
              const keys: Record<string, number> = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last };
              if (Object.hasOwn(keys, event.key)) { event.preventDefault(); selectPoint(keys[event.key]!); }
            }}>
            <svg width="100%" height="100%" viewBox={`0 0 ${chartW} ${chartH}`} preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
                <stop offset="0%" stopColor="var(--juice-signal)" stopOpacity=".23" />
                <stop offset="100%" stopColor="var(--juice-signal)" stopOpacity=".015" />
              </linearGradient></defs>
              {ticks.map(({ y }) => <line key={y} x1={plotLeft} x2={plotRight} y1={y} y2={y} className="j-wc-gridline" />)}
              {last > 0 && <><path d={`${path} L ${plotRight} ${baseline} L ${plotLeft} ${baseline} Z`} fill={`url(#${gradient})`} />
                <path className="j-wc-trend" d={path} /></>}
              <line x1={coord.x} x2={coord.x} y1={coord.y} y2={baseline} className="j-wc-crosshair" />
            </svg>
            <span aria-hidden="true" className="j-wc-point" style={{ left: `${coord.x / chartW * 100}%`, top: `${coord.y / chartH * 100}%` }} />
            <div aria-hidden="true" className="j-wc-pill-track" style={{ top: `${coord.y / chartH * 100}%` }}>
              <span className="j-wc-value-pill" style={{ ...(coord.y < 32 && { top: 9, bottom: 'auto' }), left: `${coord.x / chartW * 100}%`, transform: `translateX(-${coord.x / chartW * 100}%)` }}>
                <span>{active.label}</span><b>{formatValue(active.value)}</b>
              </span>
            </div>
          </div>
          <div aria-hidden="true" className="j-wc-axis" style={{ gridColumn: 2 }}><span>{first.label}</span>
            {last > 2 && <span>{points[Math.floor(last / 2)]!.label}</span>}{last > 0 && <span>{points[last]!.label}</span>}
          </div>
        </div>
      </> : <div className="j-wc-empty"><p>No readings in this period.</p></div>}
    </section>
  );
}

export type InboxNotification = {
  id: string; kind: 'mention' | 'reply' | 'release'; title: string; detail: string;
  time: string; unread: boolean;
};
type InboxFilter = 'all' | 'unread' | 'mentions';
const inboxFilters = [{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }, { value: 'mentions', label: 'Mentions' }] as const;
const inboxIcons = { mention: AtSign, reply: MessageSquare, release: Tag };
const sampleInbox: InboxNotification[] = [
  { id: 'mention', kind: 'mention', title: 'Linnea mentioned you', detail: 'Reader handoff · “Can you check the focus order?”', time: '6m', unread: true },
  { id: 'approved', kind: 'reply', title: 'Dev replied to your review', detail: 'Keyboard navigation · Pull request #284', time: '24m', unread: true },
  { id: 'published', kind: 'release', title: 'Reader 2.4 is live', detail: 'Production release · Web reader', time: '1h', unread: false },
];

export type NotificationCenterProps = BlockProps & {
  notifications?: InboxNotification[]; defaultNotifications?: InboxNotification[];
  onNotificationsChange?: (items: InboxNotification[]) => void;
  filter?: InboxFilter; defaultFilter?: InboxFilter; onFilterChange?: (filter: InboxFilter) => void;
};

export function NotificationCenter({
  id = 'notification-center', title = 'Inbox', notifications: controlledItems, defaultNotifications = sampleInbox, onNotificationsChange,
  filter: controlledFilter, defaultFilter = 'all', onFilterChange,
}: NotificationCenterProps = {}) {
  const { playSound } = useJuice();
  const [items, setItems] = useControllableState({ value: controlledItems, defaultValue: defaultNotifications, onChange: onNotificationsChange });
  const [filter, setFilter] = useControllableState({ value: controlledFilter, defaultValue: defaultFilter, onChange: onFilterChange });
  const unread = items.filter(item => item.unread).length;
  const visible = items.filter(item => filter === 'all' || (filter === 'unread' ? item.unread : item.kind === 'mention'));
  function markRead(itemId: string) {
    if (!items.some(item => item.id === itemId && item.unread)) return;
    setItems(items.map(item => item.id === itemId ? { ...item, unread: false } : item));
    playSound('tap');
  }
  function markAllRead() {
    if (!unread) return;
    setItems(items.map(item => item.unread ? { ...item, unread: false } : item));
    playSound('paid');
  }
  function archive(itemId: string) {
    if (!items.some(item => item.id === itemId)) return;
    setItems(items.filter(item => item.id !== itemId));
    playSound('swipe');
  }
  function restore() {
    if (items.length) return;
    setItems(sampleInbox.map(item => ({ ...item })));
    setFilter('all');
    playSound('pop');
  }
  useJuiceAgentNode(id, 'NotificationCenter', { notifications: items, filter, unread }, {
    setFilter: (next: InboxFilter) => { if (inboxFilters.some(item => item.value === next)) setFilter(next); },
    markRead, markAllRead, archive, restore,
  });
  return (
    <section id={id} className="j-slab j-wc-card" aria-label={title}>
      <header className="j-wc-head">
        <div className="j-wc-inbox-title"><h3>{title}</h3><Badge size="xs" tone={unread ? 'signal' : 'neutral'} aria-live="polite">
          {unread} unread
        </Badge></div>
        <Button size="xs" variant="ghost" disabled={!unread} onClick={markAllRead}><CheckCheck size={14} />Mark all read</Button>
      </header>
      <SegmentedControl className="j-wc-filter" aria-label="Inbox filter" options={inboxFilters} value={filter} onChange={setFilter} />
      {visible.length ? <ul className="j-wc-inbox">{visible.map(item => {
        const Icon = inboxIcons[item.kind];
        return <li key={item.id} data-unread={item.unread}>
          <button className="j-wc-notice" type="button" aria-label={`${item.title}. ${item.detail}. ${item.time}. ${item.unread ? 'Mark as read' : 'Read'}`}
            aria-disabled={!item.unread} onClick={() => markRead(item.id)}>
            <span className="j-wc-notice-icon" aria-hidden="true"><Icon size={15} />{item.unread && <i />}</span>
            <span className="j-wc-notice-copy"><strong>{item.title}</strong><span>{item.detail}</span></span>
            <span className="j-wc-meta">{item.time}</span>
          </button>
          <Button size="icon-sm" variant="ghost" aria-label={`Archive ${item.title}`} title="Archive" onClick={() => archive(item.id)}>
            <Archive size={14} /></Button>
        </li>;
      })}</ul> : <div className="j-wc-empty"><Inbox size={22} /><p>
        {!items.length ? 'Inbox is clear.' : filter === 'mentions' ? 'No mentions.' : 'You’re all caught up.'}
      </p>
        {!items.length
          ? <Button size="sm" variant="secondary" onClick={restore}><RotateCcw size={13} />Restore demo</Button>
          : <Button size="sm" variant="ghost" onClick={() => { setFilter('all'); playSound('tap'); }}>View all notifications</Button>}
      </div>}
    </section>
  );
}
