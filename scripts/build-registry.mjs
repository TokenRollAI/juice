import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { writeIndex } from './build-index.mjs';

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

const main = readSrc('styles.css').replace(
  /^@import ['"]\.\/(styles-[\w-]+\.css)['"];\s*/gm,
  (_, name) => name === 'styles-tokens.css' ? readSrc(name) + '\n' : '',
);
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

const internal = ['behaviors.tsx', 'motion-runtime.tsx', 'motion-tokens.ts', 'sound.ts', 'bridge.ts', 'track.ts', 'segmented-motion.ts', 'press.ts', 'accent.ts', 'palette.ts', 'react-compat.ts'];
// Emit a feature's framework-neutral logic only when the chosen component uses it.
const localLogic = new Set(['auto-height', 'height-motion', 'inbox', 'streaming', 'feedback', 'swipe', 'toast-queue', 'trends', 'wheel', 'quick-actions', 'disclosure', 'navigation', 'rolling']);
const internalPaths = new Set([
  ...internal.map(name => './' + name),
  ...Array.from(localLogic, name => './' + name + '.ts'),
]);
const localTargets = new Map([
  ['./components.tsx', './primitives'],
  ['./button.tsx', './button'],
  ['./components-composable.tsx', './dialog'],
  ['./components-portal-floating.tsx', './floating'],
  ['./components-foundation-forms.tsx', './select'],
]);

function moduleTarget(path, symbol) {
  if (!path.startsWith('.')) return path;
  if (path === './components-composable.tsx' && symbol === 'Tabs') return './tabs';
  if (internalPaths.has(path)) return path.replace('./', './internal/').replace(/\.tsx?$/, '');
  if (localTargets.has(path)) return localTargets.get(path);
  throw new Error(`Missing registry import target for ${path}`);
}

// Shared and per-component helpers are siblings after installation. A host
// TypeScript project can resolve these without allowImportingTsExtensions.
function internalFile(name) {
  const source = readSrc(name).replace(/(from\s+['"]\.\/[^'"]+)\.tsx?(['"])/g, '$1$2');
  return file('internal/' + name, 'registry:lib', source);
}
item('juice-core', 'registry:lib', 'Juice behavior hooks, motion runtime and agent bridge',
  internal.map(internalFile), [], ['clsx', 'motion@14']);

const mainSource = 'components.tsx';
const forms = 'components-foundation-forms.tsx';
const baseSymbols = ['Kbd', 'Badge', 'Chip', 'Tag', 'Switch', 'Checkbox', 'SegmentedControl', 'RollingNumber'];
const sourceNames = readdirSync(srcDir).filter(name => /^(button|slider|components(?:-[\w-]+)?)\.tsx$/.test(name)).sort();
const program = ts.createProgram(sourceNames.map(name => resolve(srcDir, name)), {
  jsx: ts.JsxEmit.Preserve, noResolve: true, noLib: true, types: [],
});
const checker = program.getTypeChecker();

// Follow actual symbol bindings, so a new helper, renamed hook or type moves with its component.
// Only shared primitives and the foundation Button are imported from sibling registry items.
function extractComponent(sourceName, roots, output) {
  const source = program.getSourceFile(resolve(srcDir, sourceName));
  const module = source && checker.getSymbolAtLocation(source);
  if (!module) throw new Error(`Missing registry source ${sourceName}`);
  const exports = new Map(checker.getExportsOfModule(module).map(sym => [sym.name, sym]));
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
        const path = moduleTarget(clause.parent.moduleSpecifier.text, (decl.propertyName ?? decl.name).text);
        addImport(path, (clause.isTypeOnly ? 'type ' : '') + decl.getText(source));
        continue;
      }
      const stmt = ts.isVariableDeclaration(decl) ? decl.parent.parent : decl;
      if (stmt.parent !== source || statements.has(stmt)) continue;
      if (sourceName === mainSource && output !== 'primitives' && baseSymbols.includes(symbol.name)) {
        addImport('./primitives', symbol.name);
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

  const reexports = source.statements.flatMap(stmt => {
    if (!ts.isExportDeclaration(stmt) || !stmt.isTypeOnly || !stmt.moduleSpecifier) return [];
    const target = stmt.moduleSpecifier.text;
    if (!internalPaths.has(target) || !imports.has(moduleTarget(target))) return [];
    return [stmt.getText(source).replace(target, moduleTarget(target))];
  });
  const lines = [...imports].map(([path, names]) => `import { ${[...names].sort().join(', ')} } from '${path}';`);
  const body = source.statements.filter(stmt => statements.has(stmt)).map(stmt => stmt.getText(source)).join('\n\n');
  return { code: [...lines, ...reexports, '', body].join('\n'), paths: [...imports.keys()] };
}

const registryModule = new Map([
  ['./floating', 'juice-floating'], ['./select', 'select'],
  ['./primitives', 'juice-primitives'], ['./button', 'button'], ['./dialog', 'dialog'], ['./tabs', 'tabs'],
]);
function component(name, source, symbols, css, { output = name, style = name, title = symbols[0] } = {}) {
  const { code, paths } = extractComponent(source, symbols, output);
  const deps = new Set(['juice-tokens']);
  const packages = new Set();
  for (const path of paths) {
    if (path.startsWith('./internal/')) deps.add('juice-core');
    else if (registryModule.has(path)) deps.add(registryModule.get(path));
    else if (!['react', 'react-dom'].includes(path)) packages.add(path === 'motion/react' ? 'motion@14' : path);
  }
  const imports = [themeImport];
  if (css) imports.push(styleImport('styles/' + style));
  const files = [file(output + '.tsx', 'registry:component', ['"use client";', ...imports, code].join('\n'))];
  for (const path of paths) {
    const logic = path.replace(/^\.\/internal\//, '');
    if (localLogic.has(logic)) files.push(internalFile(logic + '.ts'));
    if (logic === 'height-motion') files.push(internalFile('auto-height.ts'));
  }
  if (css) files.push(styles(style, `@layer components {\n${css}\n}`));
  item(name, 'registry:component', title, files, [...deps], [...packages].sort());
}

component('juice-primitives', mainSource, baseSymbols, undefined, { output: 'primitives', title: 'Juice tactile primitives' });
component('button', 'button.tsx', ['Button','IconButton','Link'], section(foundation, 'Standard Button Primitive', 'Standard Form Fields'));
component('text-field', forms, ['TextField','Textarea'], section(foundation, 'Standard Form Fields', 'Radio & Choice Cards'));
const fieldLabels = cssSection(foundation, '.j-field {', '.j-field-hint {');
const numberRow = cssSection(foundation, '.j-field-label-row.j-number-row {', '.j-num-stepper {');
component('number-field', forms, ['NumberField'], [
  fieldLabels, numberRow, cssSection(foundation, '.j-num-stepper {', '.j-slider-track {'),
].join('\n\n'));
component('slider', 'slider.tsx', ['Slider'], [
  fieldLabels, numberRow,
  cssSection(foundation, '.j-slider-track {', '/* A measured fill'),
  cssSection(foundation, '.j-slider .j-number-row {', '.j-compute-limits >'),
].join('\n\n'));
component('progress', 'components-base-ui.tsx', ['Progress', 'Meter'], [
  fieldLabels,
  cssSection(foundation, '.j-slider-rail {', '.j-slider-thumb {'),
  cssSection(foundation, '.j-slider, .j-progress-rail {', '.j-slider .j-number-row {'),
  cssSection(foundation, '@media (prefers-contrast: more) {', '@media (forced-colors: active) {'),
  cssSection(foundation, '.j-meter-dial {', '.j-monitor .j-seg-btn'),
].join('\n\n'));
component('alert', 'components-foundation-nav.tsx', ['Alert'], cssSection(foundation, '.j-alert {', '.j-avatar-group {'));
component('dialog', 'components-composable.tsx', ['Dialog', 'Sheet'], section(foundation, 'Composable Overlays', 'Portalled Select'));
component('tabs', 'components-composable.tsx', ['Tabs']);
component('juice-floating', 'components-portal-floating.tsx',
  ['floatingEntrance', 'floatingRest', 'useFloatingPosition', 'FloatingPlacement'],
  cssSection(readSrc('styles-studio.css'), '.j-floating-pop {', '.j-tooltip-pill {'), { output: 'floating' });
component('select', forms, ['SimpleSelect', 'SelectMenu'], [
  cssSection(foundation, '.j-menu-list {', '.j-acc-item {'),
  section(foundation, 'Portalled Select', 'Composable RadioGroup'),
].join('\n\n'));

item('switch', 'registry:component', 'Switch', [
  file('switch.tsx', 'registry:component', '"use client";\nexport { Switch } from "./primitives";'),
], ['juice-primitives']);
item('segmented-control', 'registry:component', 'Segmented Control', [
  file('segmented-control.tsx', 'registry:component', '"use client";\nexport { SegmentedControl, type SegmentedOption } from "./primitives";'),
], ['juice-primitives']);
// Older URLs install the canonical file and never write a second copy of Button.
item('juice-button', 'registry:component', 'Juice Button (compatibility alias)', [
  file('juice-button.tsx', 'registry:component', '"use client";\nexport * from "./button";'),
], ['button']);

const motion = readSrc('motion.tsx').replace(/from (['"])(\.\/[^'"]+)\1/g, (_, quote, path) => `from '${moduleTarget(path)}'`);
item('juice-motion', 'registry:component', 'Juice Motion', [
  file('motion.tsx', 'registry:component', motion.replace('"use client";', '"use client";\n' + themeImport + '\n' + styleImport('styles/button'))),
], ['juice-core', 'button', 'juice-primitives'], ['clsx', 'motion@14']);

for (const [name, symbol, start, end] of [
  ['state-button', 'StateButton', '1. StateButton', '2. ScrubPanel'],
  ['scrub-panel', 'ScrubPanel', '2. ScrubPanel', '3. SlideConfirm'],
  ['slide-confirm', 'SlideConfirm', '3. SlideConfirm', '4. DynamicIsland'],
  ['dynamic-island', 'DynamicIsland', '4. DynamicIsland', '5. MorphCard'],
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
  ['area-chart', 'AreaChart', 'Chart'],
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

for (const [source, name, symbols] of [
  ['toasts', 'toast-stack', ['ToastStack']],
  ['swipe', 'swipe-card', ['SwipeCard', 'SwipeRow']],
  ['composer', 'composer', ['Composer']],
  ['actions', 'quick-actions', ['QuickActions']],
  ['stream', 'streaming-text', ['StreamingText']],
  ['wheel', 'duration-picker', ['WheelPicker', 'DurationPicker']],
  ['inbox', 'notification-center', ['NotificationCenter', 'NotificationBell', 'NotificationBadge']],
  ['delight', 'release-actions', ['ReactionButton', 'ReactionBar', 'HoldToConfirm', 'ProgressButton']],
  ['agent', 'agent-run', ['AgentRun', 'RunTimeline', 'RunCheckpoint']],
  ['workspace', 'analytics', ['MetricCard', 'TrendChart']],
  ['reading', 'reading', ['Prose', 'PageOutline', 'Callout']],
  ['library', 'resource-table', ['ResourceTable']],
  ['settings', 'settings', ['ErrorSummary', 'SaveBar']],
  ['review', 'change-review', ['ChangeReview']],
]) {
  component(name, 'components-' + source + '.tsx', symbols, readSrc('styles-' + source + '.css'));
}

item('weekly-briefing', 'registry:style', 'Weekly briefing', [
  styles('weekly-briefing', '@layer components {\n' + readSrc('styles-briefing.css') + '\n}'),
], ['juice-tokens']);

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

// The playground, copied snippets and the machine-readable guide share one
// catalog. Only advertise Vue and registry support for actual implementations.
const {examples, patterns} = await writeIndex(resolve(outDir, '..'));
copyFileSync(resolve(root, 'design/tokens.json'), resolve(outDir, '../tokens.json'));

const guide = `# Juice UI

> ${examples.length} live React examples, ${examples.filter(example => example.vue).length} native Vue 3 examples and ${patterns.length} workflows in both frameworks.

## Start with a task

- [Complete React and Vue 3 patterns with code and verifiable actions](https://juice.tokenroll.ai/patterns.json)
${patterns.map(p => `- [${p.title}](${p.url}) — ${p.components.join(', ')}. ${p.summary}`).join('\n')}
- Search offline after installing the package with \`juice find "form validation" --json\`. Get the exact source and preview actions with \`juice show settings --json\`.
- Use \`react\` with \`install\` or \`vue\` with \`vueInstall\`. For editable files pair \`source.cli\` with the \`cli\` command or \`source.shadcn\` with the \`shadcn\` command. Keep relative imports. The comments in the sample explain where to save it.

## Choose a component

- [Code and installation commands for ${examples.length} live examples](https://juice.tokenroll.ai/components.json)
- Match the title, aliases or category. The react field is a complete example. Use Vue or shadcn only if the matching field exists. Open the native Vue preview with vueUrl and check vueComponents for exact import names.
- For links use React Link with href. AppShell accepts scrollMode="document" for long pages. Multiline input uses Textarea or JTextarea.
- Controlled StateButton and JStateButton request pending and wait for the app to supply success or error. Only uncontrolled demos simulate a result.
- For presses use Button, IconButton or ReactionBar. Bind loading to real pending work. For progress, cancellation or deliberate confirmation use ProgressButton, HoldToConfirm or SlideConfirm.
- For stepped values use Slider or JSlider. Preview with onChange or v-model. Save onValueCommit or @commit after release or a changed keyboard step. Escape restores the starting value. Use NumberField or JNumberField for explicit increment and decrement buttons.
- For compact controls try QuickActions, SwipeRow, WheelPicker and DurationPicker. A duration is a number of minutes. A swipe reveals actions and needs a separate activation.
- For an assistant use Composer with a send callback, StreamingText with an accumulated string, and AgentRun with RunTimeline and RunCheckpoint. Model access, data writes and approvals belong to the host.
- Preview IDs and actions describe the running playground. Assign unique IDs in your app.
- When the CLI reports source-conflict, copy all required components to an empty directory and merge project edits with the matching juice.css.
- [Interactive playground](https://juice.tokenroll.ai/)

## Install in an existing app

1. Run \`npx @tokenroll/juice@latest info --json\` from the application directory (Node 22+). In a workspace select the app with \`--cwd apps/web\`. For mixed apps choose \`--framework react\` or \`--framework vue\`.
2. Preview \`npx @tokenroll/juice@latest init --dry-run --json\`. Run \`init\` to install the matching package. Add \`--agent\` if the project wants a new AGENTS.md. Existing guidance is preserved.
3. Run \`npx @tokenroll/juice@latest doctor --json\`. Check \`ok\` and the reported fixes. Use \`upgrade --dry-run\` to preview a version change. Respect the project's lockfile and package age policy.
4. Find a supported example, e.g. \`npx @tokenroll/juice@latest find "tabs" --framework vue --json\`. Use its exact framework imports and install any extra packages referenced directly. Run the app's type check and build, then test the interaction.

- For manual installation in React 18/19 use \`pnpm add @tokenroll/juice\`. Motion is included. Only add a direct Motion dependency for your own Motion imports.
- For Vue 3.4+ use \`pnpm add @tokenroll/juice-vue\`. The Vue package is standalone.
- Browser bundlers include scoped styles with components. No provider, global stylesheet or plugin is required. For a single entry use \`@tokenroll/juice/components/button\` or \`@tokenroll/juice-vue/components/button\`. Local fonts are available from \`fonts.css\`.
- Node imports are CSS-free. For explicit SSR styles import from \`@tokenroll/juice/unstyled\` and load \`@tokenroll/juice/styles/button.css\` or the full \`@tokenroll/juice/styles.css\` in your stylesheet pipeline. Vue has the same subpaths.
- Tailwind v4 can map theme variables with \`@tokenroll/juice/bridge.css\` after Tailwind. Existing projects can keep the complete \`@tokenroll/juice/tailwind.css\` entry. Vue has the same subpaths.
- To own React source use \`init --source\` or \`add <module>\`, import the generated juice.css once, and install the dependencies printed by the CLI, including motion@14.
- Editable React source: npx shadcn@latest add ${url('button')} ${url('text-field')} ${url('switch')} ${url('dialog')} ${url('tool-approval-gate')}
- Registry components load their local CSS. Import them from the generated files in components/juice.

## Motion and interaction

- Use light surfaces, high-contrast text, a citrus accent and visible keyboard focus. Reserve --juice-signal-ink for accent text.
- [Try the visual language](https://juice.tokenroll.ai/#/docs/visual-language) in grayscale. Use a bold color block for the main decision. Grips and progress are vertical by default. Customize --juice-slant on a local group.
- Use createJuiceAccent('#1857c2', mode) inside the active theme on an element with data-juice-scope. Observe accepted presses with observeJuiceContact. Keep the action callback responsible for confirmation.
- [Preview content roles, type and layouts](https://juice.tokenroll.ai/#/docs/theming-tokens) or read the [design variables](https://juice.tokenroll.ai/tokens.json). Resolve $ aliases using mode, device and motion. A content/<role>/type string selects a type family. Both packages export tokens.json and tokens.css.
- Choose --juice-type-title for a task, --juice-type-body for reading, --juice-type-label for controls and --juice-type-caption for metadata. Use --fill-on for headings, --juice-soft for body text and --juice-mute for secondary text.
- Default sizing follows the pointer and viewport. Set device="h5" on JuiceProvider or JProvider for embedded web views. Preserve 44px primary touch targets.
- Keep the focused control mounted and its hit area still. Press in over 64ms, hold short tap feedback for 104ms, transition paint in both directions over 180ms. Move the disclosure arrow, height and following content together over 340ms opening and 270ms closing. Support immediate reversal.
- Use {"type":"spring","stiffness":280,"damping":20,"mass":0.9} for custom Motion transitions.
- Use resolveJuiceSpring('bouncy', { bounded: true }) for constrained movement. Switch and SegmentedControl apply this constraint internally.
- [Try the feedback sequence](https://juice.tokenroll.ai/#/docs/provider-optional). A press acknowledges contact. Keep the target still, expose one current label and leave completion to the task. In controlled StateButton and JStateButton, the caller supplies the result after pending. Uncontrolled transfers simulate success.
- Respect reduced motion. JuiceProvider animate={false} stops movement while work continues. Sound is off by default.
- On mounted previews use window.__juiceAgent.query(id), actions(id), act(id, action, payload) and subscribe(id, callback). Read snapshot() after the state commits. Call the returned unsubscribe function on cleanup.
- Each pattern includes a complete file for each framework. The playground retains local edits when switching renderers. Start a guided replay from a fresh example. Inspect existing state before resetting or changing a user's draft.
- Replay steps with nonempty matches in order from a fresh, mounted playground example. Stop on any result other than "verified". For a component action without matches, inspect the state after it commits. The preview id belongs to the example and may differ in copied code.
- Keep credentials and drafts out of snapshots. Authorize real writes on the server. ToolApprovalGate only exposes decisions to the bridge if allowAgentDecision is explicitly enabled for a local demo.

\`\`\`js
const { id, actions } = pattern.preview
for (const step of actions) {
  const result = await window.__juiceAgent.run(id, step)
  if (result !== 'verified') throw new Error(step.label + ' ' + result)
}
\`\`\`

## React quickstart

\`\`\`tsx
${examples.find(example => example.id === 'settings-rows').react}
\`\`\`

## Vue quickstart

\`\`\`vue
${examples.find(example => example.id === 'settings-rows').vue}
\`\`\`

## Registry

- [Registry index](${url('registry')})
${items.map(entry => `- [${entry.name}](${url(entry.name)})`).join('\n')}
`;
writeFileSync(resolve(outDir, '../llms.txt'), guide);
console.log(`Generated ${items.length} shadcn registry items, ${examples.length} component examples, ${patterns.length} patterns and llms.txt.`);
