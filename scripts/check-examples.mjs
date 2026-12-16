// Run after pnpm build:packages and pnpm build:registry.
// Pass --keep to retain the isolated example projects for browser testing.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './load-catalog.mjs';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const reactPackage = join(root, 'packages/juice');
const vuePackage = join(root, 'packages/vue');
const vueRequire = createRequire(join(vuePackage, 'package.json'));
const { parse, compileScript } = vueRequire('vue/compiler-sfc');

const workspace = mkdtempSync(join(tmpdir(), 'juice-examples-'));
const keep = process.argv.includes('--keep');
const compilerOptions = {
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  noUnusedLocals: true,
  noUncheckedIndexedAccess: true,
  noUncheckedSideEffectImports: false, // CSS import paths are checked below.
  skipLibCheck: true,
  noEmit: true,
};

function write(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function linkPackage(name, target) {
  const link = join(workspace, 'node_modules', name);
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(target, link, 'dir');
}

function installCli(command, cwd, id) {
  const [runner, pkg, ...args] = command.split(' ');
  assert.equal(runner, 'npx', id);
  assert.equal(pkg, '@tokenroll/juice', id);
  mkdirSync(cwd, { recursive: true });
  execFileSync(process.execPath, [join(reactPackage, 'bin/juice.mjs'), ...args], {
    cwd,
    stdio: ['ignore', 'ignore', 'pipe'],
  });
}

function installRegistry(command, cwd) {
  const [runner, pkg, verb, ...urls] = command.split(' ');
  assert.deepEqual([runner, pkg, verb], ['npx', 'shadcn@latest', 'add']);
  assert(urls.length > 0);
  const installed = new Set();
  function install(url) {
    const name = new URL(url).pathname.split('/').at(-1);
    assert(name && /^[a-z0-9-]+\.json$/.test(name), url);
    if (installed.has(name)) return;
    installed.add(name);
    const item = JSON.parse(readFileSync(join(root, 'apps/bench/public/r', name), 'utf8'));
    for (const dependency of item.registryDependencies ?? []) install(dependency);
    for (const { target, content } of item.files) {
      assert(target?.startsWith('components/juice/') && !target.split('/').includes('..'), name);
      write(join(cwd, target), content);
    }
  }
  // Use the built registry files so verification works offline.
  for (const url of urls) install(url);
}

function compileExamples(files) {
  const program = ts.createProgram(files, compilerOptions);
  for (const source of program.getSourceFiles()) {
    if (source.isDeclarationFile || !source.fileName.startsWith(workspace)) continue;
    const localPath = relative(workspace, source.fileName);
    const sourceCopy = /^(cli|shadcn)\//.test(localPath);
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const name = statement.moduleSpecifier.text;
      assert(!(sourceCopy && name.startsWith('@tokenroll/juice')), `${localPath} still imports ${name}`);
      if (!name.endsWith('.css')) continue;
      const file = name.startsWith('.')
        ? resolve(dirname(source.fileName), name)
        : createRequire(source.fileName).resolve(name);
      assert(existsSync(file), `${localPath} imports missing ${name}`);
    }
  }

  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(
    errors.length,
    0,
    ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: (file) => relative(workspace, file),
      getCurrentDirectory: () => workspace,
      getNewLine: () => '\n',
    }),
  );
}

// Catch accidental React imports even when the workspace already has React installed.
function verifyVuePackage() {
  const { dependencies, peerDependencies } = JSON.parse(readFileSync(join(vuePackage, 'package.json'), 'utf8'));
  const external = new Set([...Object.keys(dependencies), ...Object.keys(peerDependencies)]);
  for (const name of ['@tokenroll/juice', 'react', 'react-dom', 'lucide-react', 'motion']) {
    assert(!external.has(name), 'Vue-only installs should not need ' + name);
  }
  const dist = join(vuePackage, 'dist');
  for (const file of readdirSync(dist, { recursive: true })) {
    if (!file.endsWith('.js') && !file.endsWith('.d.ts')) continue;
    const path = join(dist, file);
    const { importedFiles } = ts.preProcessFile(readFileSync(path, 'utf8'), true, true);
    for (const { fileName } of importedFiles) {
      if (!fileName.startsWith('.')) {
        assert(external.has(fileName), file + ' has an undeclared dependency on ' + fileName);
        continue;
      }
      // A source .ts specifier in a declaration resolves to the emitted .d.ts.
      const target = file.endsWith('.d.ts')
        ? ts.resolveModuleName(fileName, path, compilerOptions, ts.sys).resolvedModule?.resolvedFileName
        : resolve(dirname(path), fileName);
      assert(target && existsSync(target) && !relative(dist, target).startsWith('..'), file + ' needs ' + fileName);
    }
  }
}

function verifySearch(meta) {
  for (const entry of meta.ORDERED_COMPONENTS) {
    for (const slug of [entry.block.id, ...entry.aliases]) {
      assert.equal(meta.findComponentEntry(slug), entry, slug);
    }
  }
  const queries = {
    ' Calendar / Date Range ': 'calendar-range-picker',
    'date-range-picker': 'calendar-range-picker',
    ToolApprovalGate: 'tool-approval-gate',
    toolapprovalgate: 'tool-approval-gate',
    JRollingNumber: 'rolling-number',
    JSlider: 'range-number-kit',
    JNumberField: 'range-number-kit',
    JTabs: 'tabs-morph',
    JAccordion: 'accordion-kit',
    JPagination: 'nav-pagination',
    clipboard: 'copy-snippet-flash',
    sonner: 'toast-stack',
  };
  for (const [query, id] of Object.entries(queries)) {
    assert.equal(meta.searchComponents(query)[0]?.block.id, id, query);
  }
  assert.equal(meta.searchComponents('   ').length, meta.ORDERED_COMPONENTS.length);
  assert.deepEqual(meta.searchComponents('not-an-existing-component'), []);
}

try {
  for (const [name, path] of [
    ['@tokenroll/juice', reactPackage],
    ['@tokenroll/juice-vue', vuePackage],
    ['@types', join(root, 'node_modules/@types')],
    ...['react', 'react-dom', 'clsx', 'motion', 'lucide-react'].map((name) => [
      name,
      join(reactPackage, 'node_modules', name),
    ]),
    ['vue', join(vuePackage, 'node_modules/vue')],
  ])
    linkPackage(name, path);

  const tokens = readFileSync(join(root, 'design/tokens.json'), 'utf8');
  assert(readFileSync(join(root, 'apps/bench/public/tokens.json'), 'utf8') === tokens, 'Rebuild the site token export.');
  for (const pkg of [reactPackage, vuePackage]) {
    assert(existsSync(join(pkg, 'dist/index.js')), 'Run pnpm build:packages first.');
    assert(readFileSync(join(pkg, 'dist/tokens.json'), 'utf8') === tokens, 'Rebuild the package token export.');
  }

  verifyVuePackage();
  write(join(workspace, 'package.json'), JSON.stringify({ type: 'module' }));
  const meta = await loadCatalog();
  verifySearch(meta);
  function readIndex(name) {
    const publicFile = readFileSync(join(root, 'apps/bench/public', name + '.json'), 'utf8');
    assert.equal(
      readFileSync(join(reactPackage, 'dist', name + '.json'), 'utf8') === publicFile,
      true,
      'Rebuild ' + name + '.json',
    );
    return JSON.parse(publicFile);
  }
  const components = readIndex('components');
  assert.equal(components.length, meta.ORDERED_COMPONENTS.length);

  const examples = { npm: [], cli: [], shadcn: [], vue: [] };
  function addVue(id, code) {
    const file = join(workspace, 'vue', `${id}.vue`);
    const { descriptor, errors } = parse(code, { filename: file });
    assert.equal(errors.length, 0, `${id}: ${errors.join('\n')}`);
    compileScript(descriptor, { id, inlineTemplate: true });
    write(file, code);
    examples.vue.push(file);
  }
  const cliProjects = new Map();
  for (const entry of meta.ORDERED_COMPONENTS) {
    const { id } = entry.block;
    const copy = components.find((item) => item.id === id);
    assert(copy, id);
    if (['segmented-control', 'tabs-morph', 'accordion-kit', 'nav-pagination'].includes(id)) {
      assert(copy.vue && copy.preview?.actions.length, id);
      for (const step of copy.preview.actions) {
        assert(step.action && Object.keys(step.matches ?? {}).length, id + ': ' + step.label);
      }
    }
    for (const mode of ['npm', 'cli', 'shadcn']) {
      if (mode === 'shadcn' && !entry.shadcnItem) {
        assert.equal(meta.buildInstallCommand(entry, mode), meta.buildInstallCommand(entry, 'cli'), id);
        assert.equal(meta.buildReactExampleCode(entry, mode), meta.buildReactExampleCode(entry, 'cli'), id);
        continue;
      }
      const command = meta.buildInstallCommand(entry, mode);
      let cwd = join(workspace, mode, id);
      if (mode === 'cli') {
        const installed = cliProjects.get(command);
        if (installed) cwd = installed;
        else {
          installCli(command, cwd, id);
          cliProjects.set(command, cwd);
        }
      }
      if (mode === 'shadcn') installRegistry(command, cwd);

      const code = meta.buildReactExampleCode(entry, mode);
      assert.equal(mode === 'npm' ? copy.react : copy.source[mode], code, id);
      assert.equal(mode === 'npm' ? copy.install : copy[mode], command, id);
      const file = join(cwd, `${id}.tsx`);
      write(file, code);
      examples[mode].push(file);
    }
    const example = meta.buildVueExampleCode(entry);
    assert.equal(copy.vue, example.supported ? example.code : undefined, id);
    if (!example.supported) continue;

    addVue(id, example.code);
  }

  const patterns = readIndex('patterns');
  const live = await import('../packages/juice/dist/index.js');
  const vueLive = await import('../packages/vue/dist/index.js');
  for (const item of patterns) {
    const { id, preview } = item;
    assert.equal(preview.id, 'pattern-' + id);
    for (const symbol of item.vueComponents) assert(Object.hasOwn(vueLive, symbol), symbol);
    assert(item.vue.includes(preview.id), id);
    addVue('pattern-' + id, item.vue);
    assert(item.react.includes(preview.id), id);
    assert(preview.actions.length, id);
    for (const step of preview.actions) {
      assert(step.label && step.action && step.expect && Object.keys(step.matches).length, id);
    }
    for (const symbol of item.components) assert(Object.hasOwn(live, symbol), symbol);
    for (const mode of ['npm', 'cli', 'shadcn']) {
      const cwd = join(workspace, mode, 'patterns', id);
      if (mode === 'cli') installCli(item.cli, cwd, id);
      if (mode === 'shadcn') installRegistry(item.shadcn, cwd);
      const file = join(cwd, 'Example.tsx');
      write(file, mode === 'npm' ? item.react : item.source[mode]);
      examples[mode].push(file);
    }
  }

  assert(examples.vue.length > 0);
  assert(examples.shadcn.length > 0);
  for (const [mode, files] of Object.entries(examples)) {
    if (mode === 'vue') {
      const config = join(workspace, 'vue', 'tsconfig.json');
      write(
        config,
        JSON.stringify({
          compilerOptions: {
            module: 'ESNext',
            moduleResolution: 'Bundler',
            target: 'ES2023',
            strict: true,
            noUncheckedIndexedAccess: true,
            noUncheckedSideEffectImports: false,
            types: [],
            skipLibCheck: false,
            noEmit: true,
          },
          vueCompilerOptions: { target: 3.4, strictTemplates: true },
          include: ['*.vue'],
        }),
      );
      const vueTsc = createRequire(import.meta.url).resolve('vue-tsc/bin/vue-tsc.js');
      execFileSync(process.execPath, [vueTsc, '--project', config], { stdio: 'inherit' });
    } else compileExamples(files);
    console.log(`${mode}: ${files.length} examples passed`);
  }
  console.log('Catalog search and aliases passed.');
} finally {
  if (keep) console.log(`Example projects: ${workspace}`);
  else rmSync(workspace, { recursive: true, force: true });
}
