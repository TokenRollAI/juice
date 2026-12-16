"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDownRight, ArrowUpRight, Bold, Check,
  ChevronDown, ChevronUp, CircleCheck, Code, GitPullRequest, Heading2, Italic,
  Link as LinkIcon, List, MessageSquare, Quote, Reply, Tag, TriangleAlert,
} from 'lucide-react';
import { useControllableState, useIsomorphicLayoutEffect, useJuice, useJuiceAgentNode, useJuiceMotionEnabled, useRovingFocus } from './behaviors.tsx';
import { SimpleSelect } from './components-foundation-forms.tsx';
import { useContentHeight } from './height-motion.ts';
import { pressEvents } from './press.ts';
import { inertValue } from './react-compat.ts';
import { Badge, RollingNumber, SegmentedControl } from './components.tsx';
import { Button } from './button.tsx';

type BlockProps = { id?: string; title?: string };

function ContentFold({ id, open, className, children }: {
  id?: string; open: boolean; className: string; children: ReactNode;
}) {
  return (
    <div id={id} className={`j-reveal ${className}`} data-open={open}
      aria-hidden={!open} inert={open ? undefined : inertValue}>
      <div>{children}</div>
    </div>
  );
}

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
const formatKeys = Object.keys(formats) as MarkdownFormat[];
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
      blocks.push(<Heading key={start} data-line={start}>{inlineMarkdown(line.slice(tag.length).trimStart())}</Heading>);
      continue;
    }
    const group = [line];
    while (i < lines.length && lines[i]!.trim() && blockType(lines[i]!) === type) group.push(lines[i++]!);
    if (type === 'list') {
      blocks.push(<ul key={start}>{group.map((s, j) => <li key={j} data-line={start + j}>{inlineMarkdown(s.replace(/^[-*]\s+/, ''))}</li>)}</ul>);
    } else if (type === 'quote') {
      blocks.push(<blockquote key={start} data-line={start}>{inlineMarkdown(group.map(s => s.replace(/^>\s?/, '')).join(' '))}</blockquote>);
    } else {
      blocks.push(<p key={start} data-line={start}>{inlineMarkdown(group.join(' '))}</p>);
    }
  }
  return <>{blocks.length ? blocks : 'Nothing to preview yet.'}</>;
}

function previewTop(draft: HTMLTextAreaElement, preview: HTMLDivElement, followSelection: boolean) {
  const travel = draft.scrollHeight - draft.clientHeight;
  const max = preview.scrollHeight - preview.clientHeight;
  if (max <= 0) return 0;
  // Follow scrolling even when the caret is parked elsewhere. A selected
  // source block gives us a better anchor when Markdown wraps differently.
  const top = travel > 0 ? Math.min(1, draft.scrollTop / travel) * max : 0;
  if (!followSelection || draft.selectionStart === draft.selectionEnd) return top;
  const line = draft.value.slice(0, draft.selectionStart).split('\n').length - 1;
  const block = preview.querySelector<HTMLElement>(`[data-line="${line}"]`);
  if (!block || block.offsetHeight >= preview.clientHeight) return top;
  return Math.min(block.offsetTop, Math.max(top, block.offsetTop + block.offsetHeight - preview.clientHeight + 12));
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
  const motionEnabled = useJuiceMotionEnabled();
  const field = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const reading = useRef<{ top?: number; followSelection?: boolean }>({});
  const contentFocused = useRef(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<MarkdownFormat>('heading');
  const roving = useRovingFocus({
    items: formatKeys, active: tool, orientation: 'horizontal',
    onSelect: key => toolbar.current?.querySelector<HTMLButtonElement>(`[data-format="${key}"]`)?.focus(),
  });
  const selection = useRef<{ range: [number, number]; atEnd: boolean; value: string } | null>(null);
  const counts = useMemo(() => ({
    words: markdown.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length ?? 0,
    characters: Array.from(markdown).length,
  }), [markdown]);
  useIsomorphicLayoutEffect(() => {
    // A controlled mode change can hide the focused panel. Leave the mode
    // switch alone when it already owns focus for left/right navigation.
    if (contentFocused.current) (preview.current ?? field.current)?.focus({ preventScroll: true });
  }, [mode]);
  useIsomorphicLayoutEffect(() => { reading.current = {}; }, [markdown]);
  useIsomorphicLayoutEffect(() => {
    const draft = field.current;
    const pending = selection.current;
    selection.current = null;
    if (!draft) return;
    if (preview.current) {
      preview.current.scrollTop = reading.current.top ?? previewTop(draft, preview.current, !!reading.current.followSelection);
    } else if (pending?.value === markdown) {
      draft.focus({ preventScroll: true });
      draft.setSelectionRange(...pending.range);
      // Wrapping a new link at the end can put its selected URL below the fold.
      if (pending.atEnd) draft.scrollTop = draft.scrollHeight;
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
    const next = markdown.slice(0, start) + replacement + markdown.slice(end);
    selection.current = {
      value: next, atEnd: end === markdown.length,
      range: key === 'link'
        ? [start + prefix.length + content.length + 2, start + replacement.length - 1]
        : [start + prefix.length, start + replacement.length - suffix.length],
    };
    edit(next);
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
    <section id={id} className="j-slab j-wc-card" data-animate={motionEnabled ? undefined : 'off'} aria-label={title}>
      <header className="j-wc-head">
        <h3>{title}</h3>
        <SegmentedControl aria-label="Editor mode" options={editorModes} value={mode} onChange={setMode} />
      </header>
      <div className="j-wc-editor"
        onFocus={() => { contentFocused.current = true; }}
        onBlur={() => { contentFocused.current = false; }}>
        {/* The native field keeps its selection, scroll position and user-resized height. */}
        <div className="j-wc-write" inert={mode === 'preview' ? inertValue : undefined}>
          <div className="j-wc-tools" role="toolbar" aria-label="Markdown formatting"
            ref={toolbar} aria-orientation="horizontal" onKeyDown={event => {
              // Native forward Tab into a textarea resets its selection in WebKit.
              if (event.key === 'Tab' && !event.shiftKey && !event.metaKey && !event.altKey && !event.ctrlKey) {
                event.preventDefault();
                field.current?.focus({ preventScroll: true });
              } else roving.onKeyDown(event);
            }}>
            {formatKeys.map(key => {
              const { icon: Icon, label } = formats[key];
              return <Button key={key} size="icon-sm" variant="ghost" aria-label={label} title={label}
                data-format={key} tabIndex={tool === key ? 0 : -1} onFocus={() => setTool(key)}
                onMouseDown={event => event.preventDefault()} onClick={() => format(key)}><Icon size={15} /></Button>;
            })}
          </div>
          <textarea ref={field} aria-label="Markdown draft" placeholder="Write a draft…" value={markdown}
            onChange={event => edit(event.target.value)}
            onScroll={() => { reading.current = {}; }}
            onSelect={() => { reading.current = { followSelection: true }; }}
            aria-keyshortcuts="Meta+S Control+S Meta+B Control+B Meta+I Control+I Meta+K Control+K"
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
        </div>
        {mode === 'preview' && (
          <div className="j-wc-prose" role="tabpanel" aria-label="Markdown preview" tabIndex={0}
            ref={preview} onScroll={event => { reading.current.top = event.currentTarget.scrollTop; }}>
            <MarkdownPreview value={markdown} />
          </div>
        )}
      </div>
      <footer className="j-wc-foot">
        {failed ? <span className="j-wc-error" role="alert">Draft not saved.</span> : <span className="j-wc-meta">
          <span>{counts.words} {counts.words === 1 ? 'word' : 'words'}</span>
          <span aria-hidden="true"> · </span>
          <span>{counts.characters} {counts.characters === 1 ? 'char' : 'chars'}</span>
        </span>}
        <Button size="sm" variant="primary" className="j-wc-save" onClick={save}
          loading={saving} disabled={!markdown.trim()} aria-disabled={saved === markdown} aria-busy={saving}>
          {saved === markdown ? <><Check size={13} /> Saved</> : saving ? 'Saving…' : failed ? 'Try again' : 'Save draft'}
        </Button>
      </footer>
      <span role="status" className="j-sr-only">{saved === markdown ? 'Draft saved' : ''}</span>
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
  const motionEnabled = useJuiceMotionEnabled();
  const [seed] = useState(() => defaultComments ?? demoComments());
  const [comments, setComments] = useControllableState({ value: controlledComments, defaultValue: seed, onChange: onCommentsChange });
  const [resolved, setResolved] = useControllableState({ value: controlledResolved, defaultValue: defaultResolved, onChange: onResolvedChange });
  const [collapsed, setCollapsed] = useControllableState({ value: controlledCollapsed, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  // Keep just the last form mounted for its closing transition. Drafts belong
  // to the parent comment and are never copied into another reply field.
  const [editor, setEditor] = useState<{ parent: string | null; open: boolean }>();
  const replyTo = editor?.open ? editor.parent : undefined;
  const [drafts, setDrafts] = useState(new Map<string | null, string>());
  const [now, setNow] = useState<number | null>(null);
  const replyButton = useRef<HTMLButtonElement | null>(null);
  const replyInput = useRef<HTMLTextAreaElement>(null);
  const threadId = useId();
  const foldButton = useRef<HTMLButtonElement>(null);
  const resolveButton = useRef<HTMLButtonElement>(null);
  const draft = drafts.get(replyTo ?? null) ?? '';
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useIsomorphicLayoutEffect(() => {
    const trigger = foldButton.current;
    if (collapsed && trigger) {
      const doc = trigger.ownerDocument;
      if (doc.getElementById(threadId)?.contains(doc.activeElement)) trigger.focus({ preventScroll: true });
      return;
    }
    const field = replyInput.current;
    if (!field || replyTo === undefined) return;
    if (!resolved) field.focus({ preventScroll: true });
    else if (field.form?.contains(field.ownerDocument.activeElement)) resolveButton.current?.focus({ preventScroll: true });
  }, [replyTo, resolved, collapsed, threadId]);

  function upvote(commentId: string) {
    if (!comments.some(item => item.id === commentId)) return;
    setComments(comments.map(item => item.id === commentId
      ? { ...item, upvoted: !item.upvoted, votes: Math.max(0, item.votes + (item.upvoted ? -1 : 1)) } : item));
    playSound('pop');
  }
  function openReply(parentId: string | null) {
    if (resolved || (parentId !== null && !comments.some(item => item.id === parentId))) return;
    setCollapsed(false);
    setEditor({ parent: parentId, open: true });
    playSound('tap');
  }
  function closeReply() {
    setEditor(current => current && { ...current, open: false });
    replyButton.current?.focus({ preventScroll: true });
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
    if (typeof next === 'boolean' && next !== resolved) {
      setResolved(next);
      playSound('latch');
    }
  }
  function collapse(next: boolean) {
    if (typeof next === 'boolean' && next !== collapsed) {
      setCollapsed(next);
      playSound('latch');
    }
  }

  useJuiceAgentNode(id, 'CommentThread', { comments, resolved, collapsed, replyTo, draft }, {
    upvote, openReply, reply, setResolved: resolve, setCollapsed: collapse,
  });

  const editorId = (parent: string | null) => threadId + (parent === null ? '-new' : '-reply-' + encodeURIComponent(parent));
  function replyPanel(parent: string | null) {
    const open = !resolved && replyTo === parent;
    return <ContentFold className="j-wc-reply" id={editorId(parent)} open={open}>
      {editor?.parent === parent && <form className="j-wc-composer" onSubmit={event => { event.preventDefault(); reply({ parentId: replyTo, body: draft }); }}>
        <textarea ref={replyInput} aria-label="Your comment" placeholder="Write a reply…" rows={2} value={open ? draft : ''}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            } else if (event.key === 'Escape') {
              event.preventDefault(); event.stopPropagation(); closeReply();
            }
          }}
          onChange={event => {
            const text = event.currentTarget.value;
            setDrafts(prev => new Map(prev).set(replyTo ?? null, text));
          }} />
        <div className="j-wc-actions">
          <Button size="xs" variant="ghost" onClick={closeReply}>Cancel</Button>
          <Button size="xs" type="submit" aria-keyshortcuts="Meta+Enter Control+Enter" disabled={!draft.trim()}>{parent === null ? 'Post comment' : 'Post reply'}</Button>
        </div>
      </form>}
    </ContentFold>;
  }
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
        <div className="j-wc-entry">
          <article className="j-wc-comment">
            <span className="j-wc-avatar" aria-hidden="true">
              {item.author.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase()}
            </span>
            <div className="j-wc-comment-copy">
              <div className="j-wc-byline"><strong>{item.author}</strong>{item.role && <span>{item.role}</span>}
                <time className="j-wc-meta" dateTime={now !== null && Number.isFinite(item.postedAt) ? new Date(item.postedAt).toISOString() : undefined}>
                  {relativeTime(item.postedAt, now)}
                </time>
              </div>
              <p>{item.body}</p>
              <div className="j-wc-comment-actions">
                <Button variant="secondary" size="xs" className="j-wc-vote" aria-pressed={!!item.upvoted}
                  aria-label={`Upvote comment by ${item.author}, ${item.votes} votes`} onClick={() => upvote(item.id)}>
                  <ChevronUp size={14} aria-hidden="true" /><span aria-hidden="true"><RollingNumber value={item.votes} /></span>
                </Button>
                {!resolved && <Button size="xs" variant="ghost" aria-controls={editorId(item.id)} aria-expanded={replyTo === item.id}
                  onClick={event => {
                    replyButton.current = event.currentTarget;
                    if (replyTo === item.id) closeReply();
                    else openReply(item.id);
                  }}><Reply size={13} aria-hidden="true" />Reply</Button>}
              </div>
            </div>
          </article>
          {replyPanel(item.id)}
        </div>
        {branch(item.id, depth + 1)}
      </li>)}
    </ol>;
  }
  return (
    <section id={id} className="j-slab j-wc-card" aria-label={title} data-animate={motionEnabled ? undefined : 'off'}>
      <header className="j-wc-head j-wc-thread-head">
        <h3>{title} <span className="j-wc-total">{comments.length}</span></h3>
        <div className="j-wc-actions">
          <Button ref={resolveButton} size="xs" variant="secondary" pressed={resolved} className="j-wc-resolve"
            onClick={() => resolve(!resolved)}><CircleCheck size={13} />{resolved ? 'Resolved' : 'Resolve'}</Button>
          <Button ref={foldButton} size="icon-sm" variant="ghost" aria-label={collapsed ? 'Expand thread' : 'Collapse thread'}
            aria-expanded={!collapsed} aria-controls={threadId} onClick={() => collapse(!collapsed)}>
            <ChevronDown size={16} aria-hidden="true" className="j-reveal-arrow" /></Button>
        </div>
      </header>
      <ContentFold className="j-wc-thread" id={threadId} open={!collapsed}>
        {branch()}
        {!comments.length && <p className="j-wc-summary">No comments yet.</p>}
        {!resolved && <div className="j-wc-new">
          <Button size="sm" variant="ghost" aria-controls={editorId(null)} aria-expanded={replyTo === null}
            onClick={event => {
              replyButton.current = event.currentTarget;
              if (replyTo === null) closeReply();
              else openReply(null);
            }}>
            <MessageSquare size={14} aria-hidden="true" />Add comment
          </Button>
          {replyPanel(null)}
        </div>}
      </ContentFold>
      <ContentFold className="j-wc-count" open={collapsed}>
        <p className="j-wc-summary">{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</p>
      </ContentFold>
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
const eventCategories = [
  { value: 'release', label: 'Releases' },
  { value: 'review', label: 'Reviews' }, { value: 'incident', label: 'Incidents' },
] as const;
const activityFilters = [{ value: 'all', label: 'All' }, ...eventCategories] as const;
const sampleEvents: TimelineEvent[] = [
  { id: 'reader-24', kind: 'release', title: 'Reader 2.4 shipped', time: '14:32 UTC', detail: 'Production · v2.4.0 · Deployed by Dev Patel. Reading positions now sync across devices.' },
  { id: 'nav-review', kind: 'review', title: 'Keyboard review approved', time: '13:18 UTC', detail: 'Pull request #284 · Linnea Holm verified focus order across all reader controls.' },
  { id: 'queue', kind: 'incident', title: 'Indexing queue delayed', time: '10:46 UTC', detail: 'Search · INC-041 · Queue depth returned to normal after the worker pool scaled up.' },
];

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
  const motionEnabled = useJuiceMotionEnabled();
  const uid = useId();
  const results = useContentHeight(motionEnabled);
  const formId = uid + '-form';
  const [events, setEvents] = useControllableState({ value: controlledEvents, defaultValue: defaultEvents, onChange: onEventsChange });
  const [filter, setFilter] = useControllableState({ value: controlledFilter, defaultValue: defaultFilter, onChange: onFilterChange });
  const [expanded, setExpanded] = useControllableState({ value: expandedId, defaultValue: defaultExpandedId, onChange: onExpandedChange });
  const [composing, setComposing] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [kind, setKind] = useState<ActivityKind>('release');
  const openButton = useRef<HTMLButtonElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (composing) titleInput.current?.focus({ preventScroll: true }); }, [composing]);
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
    <section id={id} className="j-slab j-wc-card" aria-label={title} data-animate={motionEnabled ? undefined : 'off'}>
      <header className="j-wc-head"><h3>{title}</h3>
        <Button ref={openButton} variant="secondary" size="xs" aria-controls={formId} aria-expanded={composing} onClick={() => {
          if (!composing && !eventTitle.trim()) setKind(filter === 'all' ? 'release' : filter);
          setComposing(!composing); playSound('tap');
        }}>Log event<ChevronDown className="j-reveal-arrow" size={15} aria-hidden="true" /></Button>
      </header>
      <SegmentedControl className="j-wc-filter" aria-label="Activity filter" options={activityFilters} value={filter} onChange={setFilter} />
      <ContentFold className="j-wc-log" id={formId} open={composing}>
        <form className="j-wc-log-form" onKeyDown={event => {
          if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
            event.preventDefault(); event.stopPropagation(); closeForm();
          }
        }}
          onSubmit={event => { event.preventDefault(); logEvent({ kind, title: eventTitle }); }}>
          <input ref={titleInput} aria-label="Event title" placeholder="Event title" value={eventTitle} onChange={event => setEventTitle(event.target.value)} />
          <div className="j-wc-actions">
            <SimpleSelect size="sm" aria-label="Event category" options={eventCategories}
              value={kind} onValueChange={setKind} />
            <Button size="xs" variant="ghost" onClick={closeForm}>Cancel</Button>
            <Button size="xs" type="submit" disabled={!eventTitle.trim()}>Add event</Button>
          </div>
        </form>
      </ContentFold>
      <span role="status" className="j-sr-only">{visible.length} {visible.length === 1 ? 'event' : 'events'}</span>
      <div><div ref={results}>
      <ol className="j-wc-events">{visible.map(event => {
        const { label, icon: Icon, tone } = kindInfo[event.kind];
        const open = expanded === event.id;
        const detailId = `${uid}-${encodeURIComponent(event.id)}`;
        return <li key={event.id}>
          <button type="button" {...pressEvents} className="j-wc-event" aria-expanded={open} aria-controls={detailId}
            onClick={() => disclose(open ? null : event.id)}>
            <span className="j-wc-node" data-tone={tone} aria-hidden="true"><Icon size={13} /></span>
            <span><strong>{event.title}</strong><small>{label} · <span className="j-wc-meta">{event.time}</span></small></span>
            <span className="j-wc-chevron" aria-hidden="true"><ChevronDown size={16} className="j-reveal-arrow" /></span>
          </button>
          <ContentFold className="j-wc-detail" id={detailId} open={open}>
            <div className="j-wc-detail-inner"><p>{event.detail}</p></div>
          </ContentFold>
        </li>;
      })}</ol>
      {!visible.length && <p className="j-wc-summary">No {filter === 'all' ? 'events' : activityFilters.find(item => item.value === filter)?.label.toLowerCase()} logged.</p>}
      </div></div>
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
          <strong><RollingNumber motion="step" value={active.value} format={formatValue} /></strong>
          <Badge tone={delta === 0 ? 'neutral' : delta > 0 ? 'ok' : 'warn'}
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
              if (!event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              event.currentTarget.focus({ preventScroll: true });
              snapPointer(event.clientX, event.currentTarget.getBoundingClientRect());
            }}
            onPointerMove={event => event.isPrimary && snapPointer(event.clientX, event.currentTarget.getBoundingClientRect())}
            onKeyDown={event => {
              if (event.altKey || event.ctrlKey || event.metaKey) return;
              const keys: Record<string, number> = { PageUp: index + 7, PageDown: index - 7, ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last };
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

export { NotificationCenter, type InboxNotification, type NotificationUndo, type NotificationCenterProps } from './components-inbox.tsx';
