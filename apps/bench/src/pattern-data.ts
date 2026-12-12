import index from './pattern-index.json';

export type Step = {
  label: string;
  action: string;
  payload?: unknown;
  expect: string;
  matches: Record<string, unknown>;
};

type PatternDetails = {
  title: string;
  summary: string;
  components: string[];
  actions: Step[];
};
export type Pattern = (typeof index)[number] & PatternDetails;
const details = import.meta.glob<PatternDetails>('./patterns/*.json', { eager: true, import: 'default' });

export const patterns: Pattern[] = index.map((item) => ({
  ...item,
  ...details['./patterns/' + item.id + '.json']!,
}));

const normalize = (value: string) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

export function searchPatterns(query: string) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return query.trim() ? [] : patterns;
  return patterns.filter((item) => {
    const names = [
      'patterns',
      item.id,
      item.title,
      item.summary,
      item.registry,
      ...item.keywords,
      ...item.components.flatMap((name) => [name, 'J' + name]),
    ].map(normalize);
    return terms.every((term) => names.some((name) => name.includes(term)));
  });
}

export function patternHref(item: Pattern, query: string) {
  const vue = item.components.some((name) => normalize('J' + name) === normalize(query));
  return '#/patterns/' + item.id + (vue ? '?framework=vue' : '');
}
