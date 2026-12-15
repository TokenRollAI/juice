import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search as SearchIcon } from 'lucide-react';
import { TextField, useJuice } from '@tokenroll/juice';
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
  const hovered = useRef(false);
  const results = useMemo(() => matches(query, theme), [query, theme]);
  useLayoutEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    // A clipped row under the pointer should never pull the list away from
    // the user. Only keyboard navigation scrolls, and only inside this list.
    const viewport = list.current;
    const row = viewport?.children[index];
    if (hovered.current || !viewport || !row) return;
    const bounds = viewport.getBoundingClientRect();
    const item = row.getBoundingClientRect();
    if (item.top < bounds.top) viewport.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) viewport.scrollTop += item.bottom - bounds.bottom;
  }, [query, index]);
  function follow(item: Result) {
    close();
    if (item.href) location.hash = item.href;
    else toggleTheme();
  }
  return (
    <div className="finder">
      <TextField
        ref={input}
        wrapperClassName="filter"
        prefix={<SearchIcon size={18} aria-hidden="true" />}
        role="combobox"
        aria-expanded="true"
        aria-controls="choices"
        aria-autocomplete="list"
        aria-activedescendant={results.length ? 'choice-' + index : undefined}
        autoComplete="off"
        aria-label="Search components, patterns and docs"
        placeholder={'Search ' + COMPONENT_COUNT + ' components, patterns and docs'}
        value={query}
        clearable
        clearLabel="Clear search"
        onChange={(text) => {
          hovered.current = false;
          setQuery(text);
          select(0);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !results.length || e.altKey || e.metaKey || e.ctrlKey) return;
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            hovered.current = false;
            const step = e.key === 'ArrowDown' ? 1 : -1;
            select((i) => (i + step + results.length) % results.length);
          } else if (e.key === 'PageDown' || e.key === 'PageUp') {
            e.preventDefault();
            hovered.current = false;
            const viewport = list.current!;
            const rows = Math.max(1, Math.floor(viewport.clientHeight / viewport.children[index]!.clientHeight) - 1);
            const step = e.key === 'PageDown' ? rows : -rows;
            select((i) => Math.max(0, Math.min(i + step, results.length - 1)));
          } else if (e.key === 'Enter' && !e.repeat) {
            e.preventDefault();
            follow(results[index]!);
          }
        }}
      />
      <div role="listbox" id="choices" ref={list} aria-label="Components, patterns and docs">
        {results.map((item, i) => (
          <div
            role="option"
            id={'choice-' + i}
            key={item.href ?? 'theme'}
            aria-selected={index === i}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return;
              hovered.current = true;
              select(i);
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
