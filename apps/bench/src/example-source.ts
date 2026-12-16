export type InstallMode = 'npm' | 'shadcn' | 'cli';

// Example imports normally come from the same module as the preview block.
const CLI_SHARED_MODULE: Readonly<Record<string, string>> = {
  QuickActions: 'components-actions',
  StreamingText: 'components-stream',
  DurationPicker: 'components-wheel',
  MetricCard: 'components-workspace',
  Accordion: 'components-composable',
  Avatar: 'components-composable',
  Button: 'components-foundation-forms',
  IconButton: 'components-foundation-forms',
  Link: 'components-foundation-forms',
  Checkbox: 'components',
  RollingNumber: 'components',
  Dialog: 'components-composable',
  DropdownMenu: 'components-composable',
  Popover: 'components-composable',
  Progress: 'components-base-ui',
  Switch: 'components',
  SegmentedControl: 'components',
  TextField: 'components-foundation-forms',
  Textarea: 'components-foundation-forms',
  Kbd: 'components',
  Tag: 'components',
  Tooltip: 'components-portal-floating',
};

export const NPM_PACKAGE = '@tokenroll/juice';
export const VUE_PACKAGE = '@tokenroll/juice-vue';
export const VUE_INSTALL = `pnpm add ${VUE_PACKAGE}`;
const SOURCE_DIR = 'components/juice';

// A copied file needs its own direct imports. Juice handles its internal dependencies.
export function reactInstallCommand(code = ''): string {
  const packages = [NPM_PACKAGE];
  if (/from ['"]motion(?:\/react)?['"]/.test(code)) packages.push('motion@14');
  if (/from ['"]lucide-react['"]/.test(code)) packages.push('lucide-react');
  return 'pnpm add ' + packages.join(' ');
}

type ParsedImport = { specifiers: string[]; start: number; end: number };

export function findPackageImports(code: string): ParsedImport[] {
  const out: ParsedImport[] = [];
  const re = /import \{([^}]*)\} from '@tokenroll\/juice';\n?/g;
  for (const m of code.matchAll(re)) {
    out.push({
      specifiers: m[1]!
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      start: m.index!,
      end: m.index! + m[0].length,
    });
  }
  return out;
}

function formatImport(specifiers: readonly string[], from: string): string {
  const one = `import { ${specifiers.join(', ')} } from '${from}';`;
  if (one.length <= 100) return one;
  return `import {\n${specifiers.map((s) => `  ${s},`).join('\n')}\n} from '${from}';`;
}

function getLocalImports(
  entry: SourceModule,
  specifiers: readonly string[],
  mode: 'cli' | 'shadcn',
): Map<string, string[]> {
  const files = new Map<string, string[]>();
  const shadcnImports = entry.shadcnImports;
  for (const specifier of specifiers) {
    const symbol = specifier.replace(/^type\s+/, '');
    const file =
      behaviorImports.has(symbol)
        ? mode === 'cli'
          ? 'behaviors'
          : 'internal/behaviors'
        : mode === 'shadcn' && entry.shadcnItem
          ? (shadcnImports?.[symbol] ?? sharedItems[symbol] ?? entry.shadcnItem)
          : (CLI_SHARED_MODULE[symbol] ?? entry.module);
    const existing = files.get(file) ?? [];
    existing.push(specifier);
    files.set(file, existing);
  }
  return files;
}

export function rewriteForLocalSource(code: string, entry: SourceModule, mode: 'shadcn' | 'cli'): string {
  const imports = findPackageImports(code);
  if (imports.length === 0) return code;
  const byFile = getLocalImports(
    entry,
    imports.flatMap(({ specifiers }) => specifiers),
    mode,
  );
  // Put the local setup at the first Juice import, after any 'use client' directive.
  const setup =
    mode === 'cli'
      ? `// Save as Example.tsx in your project root.\nimport './${SOURCE_DIR}/juice.css';`
      : '// Save as Example.tsx next to the components directory shown by shadcn.';
  const replacement = [
    setup,
    ...Array.from(byFile, ([file, specifiers]) => formatImport(specifiers, `./${SOURCE_DIR}/${file}`)),
  ].join('\n') + '\n';

  let result = code;
  for (const { start, end } of imports.toReversed()) {
    result = result.slice(0, start) + (start === imports[0]?.start ? replacement : '') + result.slice(end);
  }
  return result;
}

export const REGISTRY_BASE_URL = 'https://juice.tokenroll.ai/r';

export function commandFor(entry: SourceModule, code: string, mode: InstallMode): string {
  if (mode === 'npm') return reactInstallCommand(code);

  const specifiers = findPackageImports(code).flatMap((statement) => statement.specifiers);
  if (mode === 'shadcn' && entry.shadcnItem) {
    const files = getLocalImports(entry, specifiers, 'shadcn');
    const items = new Set([
      entry.shadcnItem,
      ...Array.from(files.keys(), (file) =>
        file === 'internal/behaviors' ? 'juice-core' : file === 'primitives' ? 'juice-primitives' : file,
      ),
    ]);
    const urls = Array.from(items, (item) => `${REGISTRY_BASE_URL}/${item}.json`);
    return `npx shadcn@latest add ${urls.join(' ')}`;
  }

  const files = getLocalImports(entry, specifiers, 'cli');
  const modules = Array.from(files.keys())
    .filter((file) => file !== 'behaviors')
    .map((file) => (cliNames[file] ?? file.replace(/^components-/, '')));
  return `npx @tokenroll/juice add ${modules.join(' ')} --dir ${SOURCE_DIR}`;
}

type SourceModule = {
  module: string;
  shadcnItem: string | null;
  shadcnImports?: Readonly<Record<string, string>>;
  pattern?: boolean;
};
const behaviorImports = new Set(['useJuiceAgentNode', 'useJuiceMotion', 'useRovingFocus', 'useIsomorphicLayoutEffect']);
const cliNames: Record<string, string> = {
  components: 'tactile', 'components-agent': 'agent-run', 'components-workspace': 'analytics',
};
const sharedItems: Record<string, string> = {
  MetricCard: 'analytics', QuickActions: 'quick-actions', DurationPicker: 'duration-picker', StreamingText: 'streaming-text',
  Button: 'button', IconButton: 'button', Link: 'button', TextField: 'text-field', Textarea: 'text-field',
  Kbd: 'primitives', Switch: 'primitives', SegmentedControl: 'primitives', RollingNumber: 'primitives',
};

// A workflow can share a small, framework-independent model in this repo.
// Copy, CLI, and the JSON index still deliver one self-contained example.
export function inlinePatternModel(source: string, model?: string) {
  if (!model) return source;
  const line = /^import \{[^}]+\} from '\.\/[\w-]+-model\.ts';$/m;
  if (!line.test(source)) throw new Error('The example must import its shared model exactly once.');
  return source.replace(line, () => '\n' + model.trim().replace(/^export /gm, ''));
}

export function patternCode(pattern: { id: string; registry: string }, source: string, mode: InstallMode) {
  const module: SourceModule = {
    module: 'components-' + pattern.id,
    shadcnItem: pattern.registry,
  };
  // Source installs already include the briefing layout in their local CSS.
  const local = source.replace(/^import '@tokenroll\/juice\/styles\/briefing\.css';\n/m, '');
  let code = mode === 'npm' ? source : rewriteForLocalSource(local, module, mode);
  if (mode === 'shadcn' && pattern.registry === 'weekly-briefing') {
    code = code.replace('// Save as Example.tsx', "import './components/juice/styles/weekly-briefing.css';\n// Save as Example.tsx");
  }
  return { code, install: commandFor(module, source, mode) };
}
