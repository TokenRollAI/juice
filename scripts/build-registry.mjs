import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(root, 'packages/juice/src');
const outDir = resolve(root, 'apps/bench/public/r');
const BASE_URL = (process.env.JUICE_REGISTRY_BASE_URL || 'https://juice.tokenroll.ai/r').replace(/\/+$/, '');
const url = name => `${BASE_URL}/${name}.json`;
const readSrc = name => readFileSync(resolve(srcDir, name), 'utf8');
const items = [];

function file(name, type, content) {
  const target = `components/juice/${name}`;
  return { path: target, target, type, content: content.trimEnd() + '\n' };
}

function item(name, type, title, files, registryDeps = [], dependencies = []) {
  items.push({ name, type, title, files, registryDependencies: registryDeps.map(url), dependencies });
}

// CSS banners delimit complete rules, including media queries. Fail the build on a moved boundary.
function cssSection(source, start, end) {
  const from = start ? source.indexOf(start) : 0;
  const to = end ? source.indexOf(end, from + 1) : source.length;
  if (from < 0 || to <= from) throw new Error(`Missing CSS section: ${start} → ${end}`);
  return source.slice(from, to).trim();
}

const main = readSrc('styles.css').replace(/^@import ['"]\.\/styles-[\w-]+\.css['"];\s*/gm, '');
const foundation = readSrc('styles-foundation.css');
const webBlocks = readSrc('styles-web-blocks.css');
const webContent = readSrc('styles-web-content.css');
const ambient = readSrc('styles-ambient-ai.css');
const app = readSrc('styles-app-patterns.css');
const section = (source, start, end) => cssSection(source, '/* ── ' + start, end && '/* ── ' + end);
const styles = (name, content) => file(`styles/${name}.css`, 'registry:style', content);
const styleImport = name => `import './${name}.css';`;
const themeImport = styleImport('juice-tailwind');

const sharedCss = [
  cssSection(main, '/* @juice-scoped-base */', '/* ── 1. StateButton'),
  section(main, '6 & 7. RollingNumber', '8. Composer'),
  section(main, 'Universal Keyboard Focus Rings'),
].join('\n\n');

item('juice-tokens', 'registry:style', 'Juice tokens and Tailwind v4 theme bridge', [
  styles('tokens', cssSection(main, null, '/* @juice-global-base */')),
  styles('bridge', readSrc('bridge.css')),
  styles('base', sharedCss),
  file('juice-tailwind.css', 'registry:style', '@layer theme, base, components, utilities;\n@import "./styles/tokens.css" layer(theme);\n@import "./styles/bridge.css" layer(theme);\n@import "./styles/base.css" layer(components);'),
]);

const internal = ['behaviors.tsx', 'motion-runtime.tsx', 'sound.ts', 'bridge.ts'];
const internalPaths = new Set(internal.map(name => './' + name));
const localTargets = new Map([
  ['./components.tsx', './primitives'],
  ['./components-foundation-forms.tsx', './button'],
  ['./components-composable.tsx', './dialog'],
]);

function moduleTarget(path) {
  if (!path.startsWith('.')) return path;
  if (internalPaths.has(path)) return path.replace('./', './internal/').replace(/\.tsx?$/, '');
  if (localTargets.has(path)) return localTargets.get(path);
  throw new Error(`Missing registry import target for ${path}`);
}

item('juice-core', 'registry:lib', 'Juice behavior hooks, motion runtime and agent bridge',
  internal.map(name => file('internal/' + name, 'registry:lib',
    readSrc(name).replace(/(from\s+['"]\.\/[^'"]+)\.tsx?(['"])/g, '$1$2'))), [], ['clsx', 'motion']);

const mainSource = 'components.tsx';
const forms = 'components-foundation-forms.tsx';
const baseSymbols = ['Kbd', 'Badge', 'Chip', 'Tag', 'Switch', 'Checkbox', 'SegmentedControl', 'RollingNumber'];
const sourceNames = [
  mainSource, forms, 'components-extended.tsx', 'components-composable.tsx', 'components-ai-agents.tsx',
  'components-web-blocks.tsx', 'components-web-content.tsx', 'components-ambient-ai.tsx', 'components-app-patterns.tsx',
];
const program = ts.createProgram(sourceNames.map(name => resolve(srcDir, name)), {
  jsx: ts.JsxEmit.Preserve, noResolve: true, noLib: true, types: [],
});
const checker = program.getTypeChecker();

// Follow actual symbol bindings, so a new helper, renamed hook or type moves with its component.
// Only shared primitives and the foundation Button are imported from sibling registry items.
function extractComponent(sourceName, roots, output) {
  const source = program.getSourceFile(resolve(srcDir, sourceName));
  const exports = new Map(checker.getExportsOfModule(checker.getSymbolAtLocation(source)).map(sym => [sym.name, sym]));
  const statements = new Set();
  const imports = new Map();

  function addImport(path, specifier) {
    if (!imports.has(path)) imports.set(path, new Set());
    imports.get(path).add(specifier);
  }
  function visitSymbol(symbol) {
    for (const decl of symbol?.declarations ?? []) {
      if (decl.getSourceFile() !== source) continue;
      if (ts.isImportSpecifier(decl)) {
        const clause = decl.parent.parent;
        const path = moduleTarget(clause.parent.moduleSpecifier.text);
        addImport(path, (clause.isTypeOnly ? 'type ' : '') + decl.getText(source));
        continue;
      }
      const stmt = ts.isVariableDeclaration(decl) ? decl.parent.parent : decl;
      if (stmt.parent !== source || statements.has(stmt)) continue;
      if (sourceName === mainSource && output !== 'primitives' && baseSymbols.includes(symbol.name)) {
        addImport('./primitives', symbol.name);
        continue;
      }
      if (sourceName === forms && output !== 'button' && ['Button', 'ButtonVariant', 'ButtonSize', 'ButtonProps'].includes(symbol.name)) {
        addImport('./button', (ts.isTypeAliasDeclaration(decl) ? 'type ' : '') + symbol.name);
        continue;
      }
      statements.add(stmt);
      ts.forEachChild(stmt, walk);
    }
  }
  function walk(node) {
    if (ts.isIdentifier(node)) visitSymbol(checker.getSymbolAtLocation(node));
    if (ts.isShorthandPropertyAssignment(node)) visitSymbol(checker.getShorthandAssignmentValueSymbol(node));
    ts.forEachChild(node, walk);
  }
  for (const name of roots) {
    if (!exports.has(name)) throw new Error(`Missing ${sourceName} export ${name}`);
    visitSymbol(exports.get(name));
  }

  const lines = [...imports].map(([path, names]) => `import { ${[...names].sort().join(', ')} } from '${path}';`);
  const body = source.statements.filter(stmt => statements.has(stmt)).map(stmt => stmt.getText(source)).join('\n\n');
  return { code: [...lines, '', body].join('\n'), paths: [...imports.keys()] };
}

const registryModule = new Map([
  ['./primitives', 'juice-primitives'], ['./button', 'button'], ['./dialog', 'dialog'],
]);
function component(name, source, symbols, css, { output = name, style = name, title = symbols[0] } = {}) {
  const { code, paths } = extractComponent(source, symbols, output);
  const deps = new Set(['juice-tokens']);
  const packages = new Set();
  for (const path of paths) {
    if (path.startsWith('./internal/')) deps.add('juice-core');
    else if (registryModule.has(path)) deps.add(registryModule.get(path));
    else if (!['react', 'react-dom'].includes(path)) packages.add(path);
  }
  const imports = [themeImport];
  if (css) imports.push(styleImport('styles/' + style));
  const files = [file(output + '.tsx', 'registry:component', ['"use client";', ...imports, code].join('\n'))];
  if (css) files.push(styles(style, `@layer components {\n${css}\n}`));
  item(name, 'registry:component', title, files, [...deps], [...packages].sort());
}

component('juice-primitives', mainSource, baseSymbols, undefined, { output: 'primitives', title: 'Juice tactile primitives' });
component('button', forms, ['Button'], section(foundation, 'Standard Button Primitive', 'Standard Form Fields'));
component('text-field', forms, ['TextField'], section(foundation, 'Standard Form Fields', 'Radio & Choice Cards'));
component('dialog', 'components-composable.tsx', ['Dialog', 'Sheet'], section(foundation, 'Composable Overlays', 'Portalled Select'));

item('switch', 'registry:component', 'Switch', [
  file('switch.tsx', 'registry:component', '"use client";\nexport { Switch } from "./primitives";'),
], ['juice-primitives']);
// Older URLs install the canonical file and never write a second copy of Button.
item('juice-button', 'registry:component', 'Juice Button (compatibility alias)', [
  file('juice-button.tsx', 'registry:component', '"use client";\nexport * from "./button";'),
], ['button']);

const motion = readSrc('motion.tsx').replace(/from (['"])(\.\/[^'"]+)\1/g, (_, quote, path) => `from '${moduleTarget(path)}'`);
item('juice-motion', 'registry:component', 'Juice Motion', [
  file('motion.tsx', 'registry:component', motion.replace('"use client";', '"use client";\n' + themeImport + '\n' + styleImport('styles/button'))),
], ['juice-core', 'button', 'juice-primitives'], ['clsx', 'motion']);

for (const [name, symbol, start, end] of [
  ['state-button', 'StateButton', '1. StateButton', '2. ScrubPanel'],
  ['scrub-panel', 'ScrubPanel', '2. ScrubPanel', '3. SlideConfirm'],
  ['slide-confirm', 'SlideConfirm', '3. SlideConfirm', '4. DynamicIsland'],
  ['dynamic-island', 'DynamicIsland', '4. DynamicIsland', '5. MorphCard'],
  ['toast-stack', 'ToastStack', '11. ToastStack', '12. SplitCompare'],
  ['thinking-morph', 'ThinkingMorph', '9. ThinkingMorph', '10. CommandPalette'],
  ['drawer-sheet', 'DrawerSheet', '23. DrawerSheet', '24. TabsMorph'],
  ['tabs-morph', 'TabsMorph', '24. TabsMorph', '25. AudioWaveTrim'],
]) {
  const source = ['DrawerSheet', 'TabsMorph'].includes(symbol) ? 'components-extended.tsx' : mainSource;
  component(name, source, [symbol], section(main, start, end));
}
component('metric-ribbon', mainSource, ['MetricRibbon']);
component('tool-approval-gate', 'components-ai-agents.tsx', ['ToolApprovalGate'],
  cssSection(readSrc('styles-ai.css'), null, '/* ── Prompt-Kit Grade'));

for (const [slug, symbol, start, end] of [
  ['site-header', 'SiteHeader', '1. SiteHeader', '2. SiteFooter'],
  ['site-footer', 'SiteFooter', '2. SiteFooter', '3. CalendarRangePicker'],
  ['calendar-range-picker', 'CalendarRangePicker', '3. CalendarRangePicker', '4. MultiSelect'],
]) {
  component(slug, 'components-web-blocks.tsx', [symbol], [
    section(webBlocks, 'Shared Web Block Slab Container', '1. SiteHeader'),
    section(webBlocks, start, end), section(webBlocks, 'Coarse Pointer Touch Target'),
  ].join('\n\n'));
}

for (const [name, symbol, start, end] of [
  ['rich-text-editor', 'RichTextEditor', 'Markdown', 'Discussion'],
  ['comment-thread', 'CommentThread', 'Discussion', 'Activity log'],
  ['activity-timeline', 'ActivityTimeline', 'Activity log', 'Chart'],
  ['area-chart', 'AreaChart', 'Chart', 'Inbox'],
  ['notification-center', 'NotificationCenter', 'Inbox'],
]) {
  component(name, 'components-web-content.tsx', [symbol], [
    cssSection(webContent, null, '/* Markdown */'),
    cssSection(webContent, `/* ${start} */`, end && `/* ${end} */`),
  ].join('\n\n'));
}

for (const [name, symbol] of [['beam-card', 'BeamCard'], ['thinking-orb', 'ThinkingOrbShowcase']]) {
  component(name, 'components-ambient-ai.tsx', [symbol], ambient, { style: 'ambient-ai' });
}
for (const [name, symbol] of [['rating-card', 'RatingCard'], ['sortable-list', 'SortableList'], ['agent-trace', 'AgentTrace']]) {
  component(name, 'components-app-patterns.tsx', [symbol], app, { style: 'app-patterns' });
}

mkdirSync(outDir, { recursive: true });
function writeJson(name, value) {
  writeFileSync(resolve(outDir, name + '.json'), JSON.stringify(value, null, 2) + '\n');
}
for (const entry of items) writeJson(entry.name, { $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...entry });
writeJson('registry', {
  $schema: 'https://ui.shadcn.com/schema/registry.json',
  name: 'juice', homepage: 'https://juice.tokenroll.ai',
  items: items.map(({ files, ...meta }) => ({ ...meta, files: files.map(({ content, ...path }) => path) })),
});

const guide = `# Juice UI

> Accessible React UI with 108 interactive blocks, 200+ primitives and built-in tactile Motion.

## Install

- Package: pnpm add @tokenroll/juice motion
- Tailwind v4 / shadcn theme: add \`@import "@tokenroll/juice/tailwind.css";\` after Tailwind in your global CSS.
- Editable source: npx shadcn@latest add ${url('button')} ${url('text-field')} ${url('switch')} ${url('dialog')} ${url('tool-approval-gate')}
- Registry components import their local styles automatically. Import each component from its file under components/juice.
- Motion works without a provider. It respects reduced motion and optional JuiceProvider animate={false}.
- Optional sound utilities: import from @tokenroll/juice/sound. Sound is off by default.

## React quickstart (package imports)

\`\`\`tsx
"use client";
import { useState } from "react";
import { Button, TextField, Switch, Dialog } from "@tokenroll/juice/primitives";
import { ToolApprovalGate } from "@tokenroll/juice/blocks";

export default function ReviewJob() {
  const [name, setName] = useState("Weekly report");
  const [dryRun, setDryRun] = useState(true);
  return <>
    <TextField label="Job name" value={name} onChange={setName} />
    <Switch label="Dry run" checked={dryRun} onChange={setDryRun} />
    <Dialog.Root>
      <Dialog.Trigger asChild><Button>Review job</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content>
          <Dialog.Title>Review {name}</Dialog.Title>
          <ToolApprovalGate tool="reports.generate" command={name} risk="Read only"
            mode={dryRun ? "dry-run" : "execute"}
            onModeChange={mode => setDryRun(mode === "dry-run")}
            onDecision={({ decision, mode }) => console.info(name, decision, mode)} />
          <Dialog.Close>Close review</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
\`\`\`

## Registry

- [Registry index](${url('registry')})
${items.map(entry => `- [${entry.name}](${url(entry.name)})`).join('\n')}
`;
writeFileSync(resolve(outDir, '../llms.txt'), guide);
console.log(`Generated ${items.length} shadcn registry items and llms.txt.`);
