import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import postcss from 'postcss';
import ts from 'typescript';

// Only bundle CSS for a public value when its binding survives tree shaking.
// Resolve emitted JS, not .d.ts files: types and examples are not runtime dependencies.
function publicBindings(dir, entries) {
  const options = { allowJs: true, noLib: true, types: [], module: ts.ModuleKind.ESNext };
  const host = ts.createCompilerHost(options);
  host.resolveModuleNames = (names, from) => names.map(name => name.startsWith('.')
    ? { resolvedFileName: resolve(dirname(from), name), extension: ts.Extension.Js }
    : undefined);
  const program = ts.createProgram(entries.map(entry => join(dir, entry + '.js')), options, host);
  const checker = program.getTypeChecker();
  const target = symbol => symbol?.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  const cache = new Map();

  // Follow local references across imports, factories, compound components and
  // helpers. A form that renders a Button inherits its styles, but a hook does not.
  function dependencies(symbol) {
    if (cache.has(symbol)) return cache.get(symbol);
    const classes = new Set();
    const refs = new Set();
    function visit(node) {
      if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
        for (const [, name] of node.text.matchAll(/(?:^|\s)(j-[a-z][\w-]*)/g)) classes.add(name);
      } else if (ts.isIdentifier(node)) {
        const id = ts.isShorthandPropertyAssignment(node.parent)
          ? checker.getShorthandAssignmentValueSymbol(node.parent)
          : checker.getSymbolAtLocation(node);
        const ref = target(id);
        const decl = ref?.valueDeclaration;
        if (decl?.parent && (ts.isSourceFile(decl.parent) ||
          (ts.isVariableDeclaration(decl) && ts.isSourceFile(decl.parent.parent.parent)))) refs.add(ref);
      }
      ts.forEachChild(node, visit);
    }
    if (symbol.valueDeclaration) visit(symbol.valueDeclaration);
    const result = { classes, refs };
    cache.set(symbol, result);
    return result;
  }

  function classesOf(value) {
    const seen = new Set([value]);
    const classes = new Set();
    for (const symbol of seen) {
      const dep = dependencies(symbol);
      for (const ref of dep.refs) seen.add(ref);
      for (const name of dep.classes) classes.add(name);
    }
    return classes;
  }

  return entries.map(entry => {
    const source = program.getSourceFile(join(dir, entry + '.js'));
    const exports = checker.getExportsOfModule(checker.getSymbolAtLocation(source));
    if (!exports.length) throw new Error('No browser exports found for ' + entry);
    const bindings = exports.map(symbol => ({ name: symbol.name, classes: classesOf(target(symbol)) }));
    return { entry, bindings };
  });
}

// Preserve CSS nesting, at-rules, keyframes and source order within a feature.
// The large legacy sheets already have top-level section markers. Never split
// their contents by declaration or discard hover, disabled or media rules.
function styleSections(name, css) {
  const sections = [];
  let section;
  for (const node of postcss.parse(css).nodes) {
    if (!section || (node.type === 'comment' && /^── (?:\d|[A-Z])/.test(node.text))
      || (name === 'primitives' && ['.j-chip', '.j-toggle-wrap', '.j-seg', '.j-switch', '.j-text-shimmer'].includes(node.selector))
      || (name === 'foundation' && node.selector === '.j-input')) {
      section = { name: name + (sections.length ? '-' + sections.length : ''), nodes: [] };
      sections.push(section);
    }
    section.nodes.push(node);
  }
  return sections.flatMap(({ name, nodes }) => {
    if (nodes.every(node => node.type === 'comment')) return [];
    const selectors = [];
    for (const node of nodes) {
      function add(rule) {
        for (const selector of rule.selectors) {
          const classes = [...selector.matchAll(/\.(j-[\w-]+)/g)].map(match => match[1]);
          if (classes.length) selectors.push(classes);
        }
      }
      if (node.type === 'rule') add(node);
      else if (node.type === 'atrule') node.walkRules(add);
    }
    return [{
      name,
      css: nodes.map(node => node.toString()).join('\n'),
      matches: classes => selectors.some(names => names.every(token => classes.has(token))),
    }];
  });
}

const slug = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase();
const wrap = (layer, css) => '@layer ' + layer + ' {\n' + css + '\n}\n';

export function emitBrowserEntries({ dir, vue, main, tokens, parts }) {
  const entries = vue ? ['index'] : ['index', 'blocks', 'primitives', 'patterns', 'motion'];
  const directive = vue ? '' : '"use client";\n';
  const browser = join(dir, 'browser');
  const styles = join(dir, 'styles');
  const chunks = join(styles, 'chunks');
  const direct = join(dir, 'components');
  mkdirSync(join(browser, 'components'), { recursive: true });
  mkdirSync(direct, { recursive: true });
  mkdirSync(chunks, { recursive: true });

  const base = main.indexOf('/* @juice-scoped-base */');
  const primitives = main.indexOf('\n.j-kbd {');
  const blocks = main.indexOf('/* ── 1. StateButton');
  const focus = main.indexOf('/* ── Universal Keyboard Focus Rings');
  if (base < 0 || primitives <= base || blocks <= primitives || focus <= blocks) throw new Error('Missing base stylesheet boundary');
  const sections = [
    ...styleSections('primitives', main.slice(primitives, blocks)),
    ...styleSections('blocks', main.slice(blocks, focus)),
    ...parts.flatMap(({ name, css }) => styleSections(name.slice('styles-'.length, -4), css)),
  ];
  // Defaults stay below feature styles, regardless of the order an app
  // loads its routes. Sibling components use ordinary selector specificity.
  const shared = '@layer theme, base, components, utilities;\n' + wrap('theme', tokens) +
    wrap('components.juice-base', main.slice(base, primitives) + main.slice(focus));
  writeFileSync(join(chunks, 'base.css'), shared);
  for (const section of sections) writeFileSync(join(chunks, section.name + '.css'), wrap('components', section.css));

  function stylesheet(key, classes) {
    const required = ['base', ...sections.filter(section => section.matches(classes)).map(section => section.name)];
    const files = required.map(style => 'chunks/' + style + '.css');
    writeFileSync(join(styles, key + '.css'), files.map(file => '@import "./' + file + '";\n').join(''));
    return files;
  }

  // Only the example layouts need this chrome. It should not follow the
  // corresponding input field or duration picker into a production app.
  stylesheet('examples', new Set(['j-slab', 'j-ai-header', 'j-fnd-card', 'j-tabs-card', 'j-tabs-panel', 'j-field-label-row', 'j-directory-pages']));
  stylesheet('briefing', new Set(['j-brief']));
  const components = new Map();
  for (const { entry, bindings } of publicBindings(dir, entries)) {
    const exports = [];
    for (const { name, classes } of bindings) {
      if (!/^[A-Z]/.test(name) || /^[A-Z_0-9]+$/.test(name)) {
        exports.push("export { " + name + " } from '../" + entry + ".js';");
        continue;
      }
      const key = slug(vue ? name.replace(/^J(?=[A-Z])/, '') : name);
      exports.push("export { " + name + " } from './components/" + key + ".js';");
      if (components.has(key)) {
        if (components.get(key) !== name) throw new Error('Conflicting component entry ' + key);
        continue;
      }
      components.set(key, name);
      const files = stylesheet(key, classes);
      // A direct path also works in bundlers that collect CSS before removing
      // unused JavaScript exports. Keep the Node and type paths CSS-free.
      const reexport = 'export { ' + name + " } from '../" + entry + ".js';\n";
      writeFileSync(join(direct, key + '.js'), directive + reexport);
      writeFileSync(join(direct, key + '.d.ts'), reexport);
      // A direct re-export can bypass the side-effect-free module entirely.
      // An ESM binding keeps the CSS imports with their owner without adding
      // a wrapper component, modifying refs, or changing component identity.
      const code = [
        ...files.map(file => "import '../../styles/" + file + "';"),
        "import { " + name + " as component } from '../../" + entry + ".js';",
        'export const ' + name + ' = component;',
      ];
      writeFileSync(join(browser, 'components', key + '.js'), directive + code.join('\n') + '\n');
    }
    writeFileSync(join(browser, entry + '.js'), directive + exports.join('\n') + '\n');
  }
  console.log('Emitted ' + components.size + ' ' + (vue ? 'Vue' : 'React') + ' browser style entries');
}
