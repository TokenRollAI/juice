import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useIsPresent } from 'motion/react';
import { ChevronRight, Search as SearchIcon } from 'lucide-react';
import { Button, EmptyState, Kbd, Spinner, TextField, useJuice } from '@tokenroll/juice';
import { LoadError } from './boundary.tsx';

// Mount the input synchronously. A first-time shortcut can be followed by
// several keystrokes before the examples and guides finish loading.
async function loadCatalog() {
  const [library, patterns, docs] = await Promise.all([
    import('../component-meta.ts'),
    import('../pattern-data.ts'),
    import('../guides.ts'),
  ]);
  return { library, patterns, docs };
}
type Catalog = Awaited<ReturnType<typeof loadCatalog>>;
let request: Promise<Catalog> | undefined;
export function preloadSearch() {
  // Hover, a shortcut and Strict Mode can race the same first import.
  return request ??= loadCatalog().catch((error) => {
    request = undefined;
    throw error;
  });
}

type Result = { label: string; hint: string; href?: string; vue?: boolean };
function matches(query: string, theme: string, { library, patterns, docs }: Catalog): Result[] {
  const q = query.trim().toLowerCase();
  const sections: Result[] = [
    { label: 'All components', hint: 'Library', href: '#/components/overview' },
    { label: 'Home', hint: 'Playground', href: '#/' },
    { label: theme === 'dark' ? 'Light theme' : 'Dark theme', hint: 'Appearance' },
    ...docs.DOC_NAV_ITEMS.map((doc) => ({ label: doc.label, hint: 'Docs', href: docs.docHref(doc.id) })),
  ];
  const pages = sections.filter((item) =>
    (item.label + ' ' + item.hint + ' ' + (item.href ?? '')).toLowerCase().includes(q),
  );
  for (const item of patterns.searchPatterns(q)) {
    pages.push({ label: item.title, hint: 'Pattern', href: patterns.patternHref(item, q) });
  }
  const components = library.searchComponents(query).map((entry) => {
    const vue = library.matchesVueExample(entry, query);
    return { label: entry.title, hint: vue ? 'Vue 3' : entry.pillarLabel, href: library.componentHref(entry, query), vue };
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
  const present = useIsPresent();
  const [catalog, setCatalog] = useState<Catalog | null>();
  const [query, setQuery] = useState('');
  const [index, select] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const hovered = useRef(false);
  const results = useMemo(() => catalog ? matches(query, theme, catalog) : [], [catalog, query, theme]);
  useEffect(() => {
    void preloadSearch().then(setCatalog, () => setCatalog(null));
  }, []);
  // Let Sheet capture its opener before taking focus, including on a fast reopen.
  useEffect(() => {
    if (present) input.current?.focus({ preventScroll: true });
  }, [present]);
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
  }, [results, index]);
  function follow(item: Result) {
    if (!present) return;
    close();
    if (item.href) location.hash = item.href;
    else toggleTheme();
  }
  const count = catalog ? catalog.library.COMPONENT_COUNT + ' ' : '';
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
        placeholder={'Search ' + count + 'components, patterns and docs'}
        value={query}
        clearable
        clearLabel="Clear search"
        onChange={(text) => {
          hovered.current = false;
          setQuery(text);
          select(0);
        }}
        onKeyDown={(e) => {
          if (!present || e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
          if (!results.length || e.altKey || e.metaKey || e.ctrlKey) return;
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
      <div role="listbox" id="choices" ref={list} aria-busy={catalog === undefined} aria-label="Components, patterns and docs">
        {results.map((item, i) => (
          <Button
            variant="ghost"
            tabIndex={-1}
            role="option"
            id={'choice-' + i}
            key={item.href ?? 'theme'}
            aria-selected={index === i}
            onMouseDown={(event) => event.preventDefault()}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return;
              hovered.current = true;
              select(i);
            }}
            onClick={() => follow(item)}
          >
            <span>{item.label}</span>
            <small data-framework={item.vue ? 'vue' : undefined}>{item.hint}</small>
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        ))}
      </div>
      {catalog === null ? (
        <LoadError title="Couldn’t load search results" />
      ) : !catalog ? (
        <Spinner label="Opening search…" />
      ) : !results.length ? (
        <EmptyState variant="inline" role="status" title="No matches" description="Try “switch” or “agent”." />
      ) : (
        <div className="finder-keys" aria-hidden="true">
          <span><Kbd>↑</Kbd><Kbd>↓</Kbd> Move</span>
          <span><Kbd>Enter</Kbd> Open</span>
          <span><Kbd>Esc</Kbd> Close</span>
        </div>
      )}
    </div>
  );
}
