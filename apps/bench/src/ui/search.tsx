import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search as SearchIcon, X } from 'lucide-react';
import { useJuice } from '@tokenroll/juice';
import { COMPONENT_COUNT, componentHref, matchesVueExample, searchComponents } from '../component-meta.ts';
import { patternHref, searchPatterns } from '../pattern-data.ts';
import { DOC_NAV_ITEMS, docHref } from '../guides.ts';

type Result = { label: string; hint: string; href?: string; vue?: boolean };
function matches(query: string, theme: string): Result[] {
  const q = query.trim().toLowerCase();
  const sections: Result[] = [
    { label: 'All components', hint: 'Library', href: '#/components/overview' },
    { label: 'Home', hint: 'Playground', href: '#/' },
    { label: theme === 'dark' ? 'Light theme' : 'Dark theme', hint: 'Appearance' },
    ...DOC_NAV_ITEMS.map((doc) => ({ label: doc.label, hint: 'Docs', href: docHref(doc.id) })),
  ];
  const pages = sections.filter((item) =>
    (item.label + ' ' + item.hint + ' ' + (item.href ?? '')).toLowerCase().includes(q),
  );
  for (const item of searchPatterns(q)) {
    pages.push({ label: item.title, hint: 'Pattern', href: patternHref(item, q) });
  }
  const components = searchComponents(query).map((entry) => {
    const vue = matchesVueExample(entry, query);
    return { label: entry.title, hint: vue ? 'Vue 3' : entry.pillarLabel, href: componentHref(entry, query), vue };
  });
  if (!q) return [...components, ...pages];
  return [
    ...pages.filter((p) => p.label.toLowerCase().startsWith(q)),
    ...components,
    ...pages.filter((p) => !p.label.toLowerCase().startsWith(q)),
  ];
}

export default function Search({ close, toggleTheme }: { close: () => void; toggleTheme: () => void }) {
  const { theme } = useJuice();
  const [query, setQuery] = useState('');
  const [index, select] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = useMemo(() => matches(query, theme), [query, theme]);
  useLayoutEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    const node = list.current?.children[index];
    if (node) node.scrollIntoView({ block: 'nearest' });
  }, [query, index]);
  function follow(item: Result) {
    close();
    if (item.href) location.hash = item.href;
    else toggleTheme();
  }
  return (
    <div className="finder">
      <div className="filter row">
        <SearchIcon size={18} />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls="choices"
          aria-autocomplete="list"
          aria-activedescendant={results.length ? 'choice-' + index : undefined}
          autoComplete="off"
          aria-label="Search components, patterns and docs"
          placeholder={'Search ' + COMPONENT_COUNT + ' components, patterns and docs'}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            select(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              select((index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              follow(results[index]!);
            }
          }}
        />
        {query && (
          <button
            className="icon"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              select(0);
              input.current?.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <div role="listbox" id="choices" ref={list} aria-label="Components, patterns and docs">
        {results.map((item, i) => (
          <div
            role="option"
            id={'choice-' + i}
            key={item.href ?? 'theme'}
            aria-selected={index === i}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) select(i);
            }}
            onClick={() => follow(item)}
          >
            <span>{item.label}</span>
            <small data-framework={item.vue ? 'vue' : undefined}>{item.hint}</small>
            <ChevronRight size={16} />
          </div>
        ))}
      </div>
      {!results.length && <p role="status">No matches. Try “switch” or “agent”.</p>}
    </div>
  );
}
