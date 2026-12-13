// Test what an application actually installs. The playground intentionally
// bypasses the browser entries to share one complete sheet across all demos.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '..');
const bench = createRequire(join(root, 'apps/bench/package.json'));
const { build } = await import(pathToFileURL(bench.resolve('vite')).href);
const workspace = mkdtempSync(join(tmpdir(), 'juice-adoption-'));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const write = (path, body) => writeFileSync(path, body + '\n');

function pack(folder, target) {
  const cwd = join(root, 'packages', folder);
  const { name, version } = json(join(cwd, 'package.json'));
  const archive = name.slice(1).replace('/', '-') + '-' + version + '.tgz';
  execFileSync('pnpm', ['pack', '--pack-destination', workspace, '--silent'], { cwd });
  const pkg = join(target, 'node_modules', name);
  mkdirSync(pkg, { recursive: true });
  execFileSync('tar', ['-xzf', join(workspace, archive), '--strip-components=1', '-C', pkg]);
  const manifest = json(join(pkg, 'package.json'));
  // No registry or lifecycle scripts. Use the pinned peers available in CI,
  // without linking either package's sources or exposing the other framework.
  const modules = join(target, 'node_modules');
  for (const dependency of [...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies)]) {
    symlinkSync(join(cwd, 'node_modules', dependency), join(modules, dependency), 'junction');
  }
  if (folder === 'juice') symlinkSync(join(root, 'node_modules/@types'), join(modules, '@types'), 'junction');
  write(join(target, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
  return pkg;
}

async function bundle(app, source) {
  const input = join(app, 'entry.js');
  write(input, source);
  const result = await build({
    configFile: false, root: app, logLevel: 'silent', publicDir: false,
    build: {
      write: false, target: 'es2022', reportCompressedSize: false,
      rollupOptions: { input },
    },
  });
  const content = result.output.filter(file => file.type === 'asset' && file.fileName.endsWith('.css'))
    .map(file => file.source).join('\n');
  const modules = result.output.flatMap(file => file.type === 'chunk' ? Object.keys(file.modules) : []);
  return { content, modules };
}

async function check(folder) {
  const vue = folder === 'vue';
  const app = join(workspace, folder);
  const pkg = pack(folder, app);
  const { name, exports, dependencies } = json(join(pkg, 'package.json'));
  const symbol = vue ? 'JButton' : 'Button';
  if (!vue) assert.match(dependencies.motion, /14\./, 'React installs its compatible Motion dependency');
  const legacy = await import(pathToFileURL(join(pkg, exports['.'].import)).href);
  const direct = await import(pathToFileURL(join(pkg, 'dist/components/button.js')).href);
  assert.equal(legacy[symbol], direct[symbol], name + ' direct import should preserve identity');

  // Package declarations and the JS/SSR public surface must stay in sync.
  const files = [join(app, 'app.ts')];
  const imports = [
    "import * as root from '" + name + "';",
    "import * as manual from '" + name + "/unstyled';",
    ...(!vue ? ["import * as animated from '@tokenroll/juice/motion';"] : []),
    "import { " + symbol + " } from '" + name + "/components/button';",
    "const same: typeof root." + symbol + " = " + symbol + ";",
  ];
  for (const [entry, paths] of Object.entries(exports)) {
    if (!paths.browser || entry.includes('*')) continue;
    const node = await import(pathToFileURL(join(pkg, paths.import)).href);
    const barrel = readFileSync(join(pkg, paths.browser), 'utf8');
    // React Server Components must see the client boundary that imports
    // styles, even on a page with no client-side imports of its own.
    if (!vue) assert.equal(paths['react-server'], paths.browser);
    assert.equal(barrel.startsWith('"use client";'), !vue);
    const names = [...barrel.matchAll(/export \{ (\w+) \} from/g)].map(match => match[1]);
    assert.deepEqual(names.sort(), Object.keys(node).sort(), name + ' public entry ' + entry);
    for (const [, key] of barrel.matchAll(/from '\.\/components\/([\w-]+)\.js'/g)) {
      const declaration = join(pkg, 'dist/components', key + '.d.ts');
      const js = join(pkg, 'dist/browser/components', key + '.js');
      assert(existsSync(js) && existsSync(join(pkg, 'dist/styles', key + '.css')), key);
      for (const [, path] of readFileSync(js, 'utf8').matchAll(/import '([^']+\.css)'/g)) {
        assert(existsSync(resolve(dirname(js), path)), key + ' missing ' + path);
      }
      files.push(declaration);
    }
  }
  write(files[0], imports.join('\n'));
  const program = ts.createProgram([...new Set(files)], {
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2023,
    types: [], skipLibCheck: false, strict: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => app, getNewLine: () => '\n',
  }));

  const button = suffix => "import { " + symbol + " } from '" + name + suffix + "'; console.log(" + symbol + ");";
  const single = await bundle(app, button(''));
  assert.match(single.content, /\.j-btn\s*\{/);
  assert.match(single.content, /--juice-signal:/);
  assert.doesNotMatch(single.content, /\.j-(?:workspace-metric|wheel-column|inbox-list|seg-indicator)\s*\{/);
  assert(!single.modules.some(id => /framer-motion.*(?:dom-max|projection\/node)|motion-dom.*gestures/.test(id)),
    'A plain button should not load the layout engine');
  const bytes = gzipSync(single.content).length;
  const full = gzipSync(readFileSync(join(pkg, 'dist/styles.css'))).length;
  assert(bytes < full / 5, name + ' button CSS is too large: ' + bytes);
  const manual = await bundle(app, button('/unstyled'));
  assert.equal(manual.content, '', 'Explicit styling must not auto-import a stylesheet');
  const explicit = await bundle(app, button('/components/button'));
  assert.equal(single.content, explicit.content, 'Direct and root styles should match');
  const fields = vue ? 'JAccordion, JSegmentedControl, JSwitch, JTabs, JTextField' : 'Accordion, SegmentedControl, Switch, Tabs, TextField';
  const form = await bundle(app, "import { " + fields + " } from '" + name + "'; console.log(" + fields + ");");
  for (const selector of ['.j-acc-trigger', '.j-seg-btn', '.j-switch-thumb', '.j-field', '.j-reveal', '.j-tab-frame']) {
    assert(form.content.includes(selector), name + ' form missing ' + selector);
  }
  const copies = css => css.match(/--juice-page-gutter:\s*32px/g)?.length ?? 0;
  assert(copies(single.content) > 0);
  assert.equal(copies(form.content), copies(single.content), 'Shared tokens should load once per application');
  assert(!form.modules.some(id => id.includes('/projection/node/')), 'Native controls should not load layout projection');
  console.log(name + ' packed exports, strict types and browser entries passed (' + bytes + ' bytes of gzipped Button CSS)');
}

try {
  await check('juice');
  await check('vue');
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
