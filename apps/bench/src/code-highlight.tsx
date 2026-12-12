import { useMemo, useRef, useState } from 'react';
import { ChevronDown, WrapText } from 'lucide-react';
import { Button, DropdownMenu, useJuiceMotion } from '@tokenroll/juice';
import { useCopyField } from './ui/feedback.tsx';

export function Snippet({ code, label }: { code: string; label: string }) {
  const { copyButton, manualCopy } = useCopyField(code, 'Copy ' + label, 'clip');
  return (
    <section className="snippet">
      <div className="row">
        <span>{label}</span>
        {copyButton}
      </div>
      {manualCopy}
      <pre tabIndex={0}>
        <HighlightedCode code={code} showLineNumbers={false} />
      </pre>
    </section>
  );
}

type SourceSection = { name: string; line: number };

// Use the lines in the actual copyable file. CLI paths, Vue and npm imports
// all have different lengths, so static line numbers go stale quickly.
function sourceSections(source: string, vue: boolean, components: string[]): SourceSection[] {
  const lines = source.split('\n');
  const locate = (pattern: RegExp) => lines.findIndex((line) => pattern.test(line)) + 1;
  const sections = [
    { name: 'File start', line: 1 },
    { name: 'State and actions', line: locate(/^function create[A-Z]\w*\(/) },
    {
      name: vue ? 'Vue setup' : 'React component',
      line: locate(vue ? /^const props = defineProps/ : /^export default function /),
    },
    {
      name: vue ? 'Template' : 'JSX',
      line: vue ? locate(/^<template>/) : lines.findLastIndex((line) => /^  return \($/.test(line)) + 1,
    },
  ];
  const tags = components.map((component) => {
    const name = vue ? 'J' + component : component;
    return { name, line: locate(new RegExp('<' + name + '(?:[\\s<.>/]|$)')) };
  });
  return [...sections, ...tags.sort((a, b) => a.line - b.line)].filter((entry) => entry.line);
}

type ExampleCodeProps = { code: string; filename: string; components?: string[] };

export function ExampleCode({ code, filename, components }: ExampleCodeProps) {
  const vue = filename.endsWith('.vue');
  const { copyButton, manualCopy } = useCopyField(code, vue ? 'Copy Vue example' : 'Copy React example');
  const pre = useRef<HTMLPreElement>(null);
  const [wrapped, wrap] = useState(() =>
    Boolean(components && typeof window !== 'undefined' && window.innerWidth < 720),
  );
  const sections = useMemo(() => components && sourceSections(code, vue, components), [code, vue, components]);
  const highlighted = useMemo(() => <HighlightedCode code={code} />, [code]);
  const { active } = useJuiceMotion();

  function goTo(line: number) {
    const viewport = pre.current;
    const target = viewport?.querySelector<HTMLElement>('.site-code-line:nth-child(' + line + ')');
    if (!viewport || !target) return;
    viewport.querySelector('[data-selected]')?.removeAttribute('data-selected');
    target.setAttribute('data-selected', '');
    const top = line === 1 ? 0 : target.offsetTop;
    const nearby = Math.abs(viewport.scrollTop - top) < viewport.clientHeight * 2;
    viewport.scrollTo({ top, left: 0, behavior: active && nearby ? 'smooth' : 'instant' });
    // A short tail cannot scroll all the way to the top of the code pane.
    // Keep the chosen line in the visible part of the page as well.
    const pane = viewport.getBoundingClientRect();
    const y = pane.top + target.offsetTop - Math.min(top, viewport.scrollHeight - viewport.clientHeight);
    const margin = Math.min(target.offsetHeight, 90) + 16;
    if (y + margin > window.innerHeight) {
      window.scrollBy({ top: y + margin - window.innerHeight, behavior: active ? 'smooth' : 'instant' });
    }
  }

  return (
    <>
      <div className="site-comp-code-toolbar">
        {sections ? (
          <>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="pattern-code-jump" aria-label={filename + ', jump to section'}>
                <span className="site-comp-code-file">{filename}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content aria-label="Jump to section" className="pattern-menu pattern-code-menu">
                  {sections.map(({ name, line }) => (
                    <DropdownMenu.Item key={name} onSelect={() => goTo(line)}>
                      {name}
                      <span aria-hidden="true">{line}</span>
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <Button
              variant="ghost"
              className="pattern-code-wrap"
              size="icon-sm"
              aria-pressed={wrapped}
              onClick={() => {
                const view = pre.current;
                if (!view) return;
                const selected = view.querySelector<HTMLElement>('[data-selected]');
                const keepSelection =
                  selected &&
                  selected.offsetTop >= view.scrollTop - 1 &&
                  selected.offsetTop < view.scrollTop + view.clientHeight;
                const line = keepSelection
                  ? selected
                  : Array.from(view.querySelectorAll<HTMLElement>('.site-code-line')).find(
                      (row) => row.offsetTop + row.offsetHeight > view.scrollTop,
                    );
                const offset = line && !keepSelection ? line.offsetTop - view.scrollTop : 0;
                wrap(!wrapped);
                if (line) requestAnimationFrame(() => view.scrollTo({ top: line.offsetTop - offset, left: 0 }));
              }}
              aria-label="Wrap lines"
              title="Wrap lines"
            >
              <WrapText size={16} />
            </Button>
          </>
        ) : (
          <span className="site-comp-code-file">{filename}</span>
        )}
        {copyButton}
      </div>
      {manualCopy}
      <pre ref={pre} tabIndex={0} className="site-comp-code-pre enter" data-wrapped={wrapped || undefined}>
        {highlighted}
      </pre>
    </>
  );
}

type TokenKind = 'plain' | 'comment' | 'string' | 'keyword' | 'tag' | 'number' | 'prop';

type Token = {
  kind: TokenKind;
  value: string;
};

const KEYWORDS = new Set([
  'import',
  'export',
  'from',
  'default',
  'function',
  'const',
  'let',
  'var',
  'return',
  'if',
  'else',
  'type',
  'interface',
  'as',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'async',
  'await',
  'script',
  'setup',
  'template',
]);

// Lightweight, zero-dependency TSX/TS/Vue tokenizer for restrained editorial syntax tinting.
const TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|(<\/?[A-Za-z][A-Za-z0-9.-]*)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*=))|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function tokenizeCode(source: string): Token[] {
  const tokens: Token[] = [];
  let cursor = 0;

  for (const match of source.matchAll(TOKEN_REGEX)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      tokens.push({ kind: 'plain', value: source.slice(cursor, index) });
    }

    const [full, comment, str, tag, num, prop, ident] = match;
    if (comment) {
      tokens.push({ kind: 'comment', value: comment });
    } else if (str) {
      tokens.push({ kind: 'string', value: str });
    } else if (tag) {
      tokens.push({ kind: 'tag', value: tag });
    } else if (num) {
      tokens.push({ kind: 'number', value: num });
    } else if (prop) {
      tokens.push({ kind: KEYWORDS.has(prop) ? 'keyword' : 'prop', value: prop });
    } else if (ident) {
      tokens.push({ kind: KEYWORDS.has(ident) ? 'keyword' : 'plain', value: ident });
    } else {
      tokens.push({ kind: 'plain', value: full });
    }

    cursor = index + full.length;
  }

  if (cursor < source.length) {
    tokens.push({ kind: 'plain', value: source.slice(cursor) });
  }

  return tokens;
}

export function HighlightedCode({ code, showLineNumbers = true }: { code: string; showLineNumbers?: boolean }) {
  const lines = useMemo(() => {
    const rawLines = code.split('\n');
    return rawLines.map((line) => tokenizeCode(line));
  }, [code]);

  if (!showLineNumbers) {
    const flat = tokenizeCode(code);
    return (
      <code>
        {flat.map((tok, i) =>
          tok.kind === 'plain' ? (
            tok.value
          ) : (
            <span key={i} className={`site-tok-${tok.kind}`}>
              {tok.value}
            </span>
          ),
        )}
      </code>
    );
  }

  return (
    <code className="site-code-lines">
      {lines.map((lineTokens, lineIdx) => (
        <span key={lineIdx} className="site-code-line">
          <span className="site-code-gutter" aria-hidden="true">
            {lineIdx + 1}
          </span>
          <span className="site-code-line-body">
            {lineTokens.length === 0 ? ' ' : null}
            {lineTokens.map((tok, tokIdx) =>
              tok.kind === 'plain' ? (
                tok.value
              ) : (
                <span key={tokIdx} className={`site-tok-${tok.kind}`}>
                  {tok.value}
                </span>
              ),
            )}
          </span>
        </span>
      ))}
    </code>
  );
}
