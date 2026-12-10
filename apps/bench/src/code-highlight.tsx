import { useMemo } from 'react';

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

export function HighlightedCode({
  code,
  showLineNumbers = true,
}: {
  code: string;
  showLineNumbers?: boolean;
}) {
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
