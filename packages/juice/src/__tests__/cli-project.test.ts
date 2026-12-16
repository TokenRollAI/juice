/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import {
  chmodSync, cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const cli = resolve(import.meta.dirname, '../../bin/juice.mjs');
const { version } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../package.json'), 'utf8'));
const react = { react: '^18.3.0', 'react-dom': '^18.3.0' };
const vue = { vue: '~3.4.38' };
const juice = '@tokenroll/juice';
const juiceVue = '@tokenroll/juice-vue';
const secret = 'private-project-data';
let root: string;

function write(file: string, data: string | object = '') {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof data === 'string' ? data : JSON.stringify(data));
}
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const files = () => readdirSync(root, { recursive: true }).sort();

// The child only sees these test executables on PATH. No real package manager,
// project code, credentials, registry or network is needed for the entire suite.
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'juice-cli-'));
  mkdirSync(join(root, '.git'));
  write('bin/package.json', { type: 'commonjs' });
  write('bin/pm.cjs', `
    const fs = require('node:fs');
    const args = process.argv.slice(2);
    fs.appendFileSync('calls', args.join(' ') + '\\n');
    console.log('${secret}');
    console.error('${secret}');
    if (process.env.PM_TEST === 'fail') process.exit(42);
    if (process.env.PM_TEST === 'noop') process.exit(0);
    if (process.env.npm_config_global || process.env.npm_config_workspace) process.exit(43);
    const file = JSON.parse(fs.readFileSync('package.json'));
    const spec = args.at(-1);
    const name = spec.slice(0, spec.lastIndexOf('@'));
    const version = process.env.PM_TEST === 'drift' ? '0.0.1' : spec.slice(spec.lastIndexOf('@') + 1);
    const section = args.includes('-D') ? 'devDependencies' : 'dependencies';
    (file[section] ??= {})[name] = (args.includes('-E') ? '' : '^') + version;
    fs.writeFileSync('package.json', JSON.stringify(file));
    const folder = 'node_modules/' + name;
    fs.mkdirSync(folder, {recursive:true});
    fs.writeFileSync(folder + '/package.json', JSON.stringify({name, version}));
  `);
  for (const pm of ['npm', 'pnpm', 'yarn', 'bun']) {
    if (process.platform === 'win32') {
      write('bin/' + pm + '.cmd', `@"${process.execPath}" "%~dp0pm.cjs" ${pm} %*\r\n`);
    } else {
      write('bin/' + pm, `#!${process.execPath}\nprocess.argv.splice(2, 0, '${pm}'); require('./pm.cjs');\n`);
      chmodSync(join(root, 'bin', pm), 0o755);
    }
  }
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function run(args: string[], options: { fail?: boolean; behavior?: string; script?: string } = {}) {
  const result = spawnSync(process.execPath, [options.script ?? cli, ...args, '--json'], {
    cwd: root, encoding: 'utf8',
    env: {
      ...process.env, PATH: join(root, 'bin'), NODE_OPTIONS: '', npm_config_user_agent: 'npm/10',
      PM_TEST: options.behavior ?? '', npm_config_global: 'true', npm_config_workspace: 'other',
    },
  });
  expect(result.error).toBeUndefined();
  expect(result.stderr).toBe('');
  expect(result.stdout).not.toContain(secret);
  expect(result.stdout).not.toContain(root);
  expect(result.status, result.stdout).toBe(options.fail ? 1 : 0);
  const report = JSON.parse(result.stdout);
  expect(report).toMatchObject({ schemaVersion: 1, ok: !options.fail });
  if (options.fail) expect(report.checks).toContainEqual(expect.objectContaining({
    status: 'error', code: expect.any(String), fix: expect.any(String),
  }));
  return report;
}

describe('Juice project CLI', () => {
  it('resolves a nested app and hoisted dependencies without importing configs or logging private fields', () => {
    write('package.json', { name: secret, workspaces: { packages: ['apps/*'] }, packageManager: 'pnpm@12.0.0' });
    write('pnpm-lock.yaml');
    write('apps/shop/package.json', {
      name: secret, dependencies: { ...react, next: '^16', [juice]: '^' + version },
      devDependencies: { tailwindcss: '^4.2.0' }, scripts: { prepare: secret },
    });
    write('apps/shop/next.config.mjs', `import { writeFileSync } from 'node:fs'; writeFileSync('loaded', '${secret}')`);
    write('apps/shop/src/index.ts', secret);
    write('node_modules/' + juice + '/package.json', { version });
    write('node_modules/react/package.json', { version: '18.3.1' });
    const before = files();
    const info = run(['info', '--cwd', 'apps/shop/src']);
    expect(info).toMatchObject({
      cliVersion: version,
      project: {
        framework: 'react', frameworkVersion: '18.3.1', bundler: 'next', tailwind: '4.2.0',
        packageManager: 'pnpm', lockfiles: ['pnpm-lock.yaml'], workspace: true, workspaceRoot: false,
      },
      package: { name: juice, target: version, installed: version, declared: '^' + version },
    });
    const doctor = run(['doctor', '-C', 'apps/shop']);
    expect(doctor.checks).toContainEqual(expect.objectContaining({
      code: 'tailwind-v4', status: 'info', message: expect.stringContaining(juice + '/bridge.css'),
    }));
    expect(files()).toEqual(before);
  });

  it.each([
    ['npm', 'package-lock.json', 'install', 'react', 'vite', juice],
    ['pnpm', 'pnpm-lock.yaml', 'add', 'vue', 'nuxt', juiceVue],
    ['yarn', 'yarn.lock', 'add', 'react', 'next', juice],
    ['bun', 'bun.lock', 'add', 'vue', 'vite', juiceVue],
    ['bun', 'bun.lockb', 'add', 'vue', 'nuxt', juiceVue],
    ['npm', 'npm-shrinkwrap.json', 'install', 'react', 'vite', juice],
  ])('previews and installs one package via %s (%s), then stays idempotent', (pm, lockfile, verb, framework, bundler, name) => {
    write('package.json', { name: secret, dependencies: framework === 'react' ? { react: '^19', 'react-dom': '^19' } : vue });
    write(lockfile, secret);
    write(bundler + '.config.ts', "throw new Error('never import this')");
    const before = files();
    const manifest = read('package.json');
    const command = `${pm} ${verb} ${name}@${version}`;
    const preview = run(['init', '--dry-run', '--agent']);
    expect(preview).toMatchObject({
      dryRun: true, changed: false, project: { framework, bundler, packageManager: pm },
      plan: { action: 'install', command, agent: 'create' },
    });
    expect(files()).toEqual(before);
    expect(read('package.json')).toBe(manifest);
    const result = run(['init']);
    expect(result).toMatchObject({ changed: true, dryRun: false, package: { installed: version }, plan: { agent: null } });
    expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);
    expect(run(['doctor']).checks).toEqual([]);
    expect(run(['init'])).toMatchObject({ changed: false, plan: { action: 'none', command: null } });
    expect(run(['upgrade']).changed).toBe(false);
    expect(read('calls')).toBe(command + '\n');
    expect(read(lockfile)).toBe(secret);
  });

  it('targets the pnpm workspace member and preserves user-owned AI guidance', () => {
    write('pnpm-workspace.yaml', "packages:\n  - 'apps/*'\n");
    write('apps/my app/package.json', { devDependencies: { nuxt: '^4', ...vue } });
    const cwd = ['--cwd=apps/my app'];
    expect(run(['init', '--agent', ...cwd])).toMatchObject({
      plan: { action: 'install', agent: 'create' }, project: { packageManager: 'pnpm', workspace: true },
    });
    expect(read('apps/my app/calls')).toBe(`pnpm add ${juiceVue}@${version}\n`);
    expect(read('apps/my app/AGENTS.md')).toContain(juiceVue);
    expect(read('apps/my app/AGENTS.md')).toContain('doctor --json');
    expect(read('apps/my app/AGENTS.md')).toContain('show settings --framework vue --json');
    expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);
    write('apps/my app/AGENTS.md', secret);
    expect(run(['init', '--agent', ...cwd])).toMatchObject({ changed: false, plan: { agent: 'preserve' } });
    expect(read('apps/my app/AGENTS.md')).toBe(secret);
  });

  it('preserves a dangling AGENTS.md link and existing source files', () => {
    write('package.json', { dependencies: { ...react, [juice]: version } });
    symlinkSync(join(root, 'missing'), join(root, 'AGENTS.md'));
    expect(run(['init', '--agent'])).toMatchObject({ changed: false, plan: { agent: 'preserve' } });
    expect(existsSync(join(root, 'missing'))).toBe(false);
    write('components/juice/bridge.ts', secret);
    const before = files();
    const copy = run(['init', '--dir', 'components/juice'], { fail: true });
    expect(copy).toMatchObject({ mode: 'source', changed: false });
    expect(copy.checks[0]).toMatchObject({ code: 'source-conflict', files: ['bridge.ts'] });
    expect(files()).toEqual(before);
    expect(read('components/juice/bridge.ts')).toBe(secret);
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it('distinguishes a missing, declared and locally installed package', () => {
    write('package.json', { dependencies: react });
    expect(run(['info']).package.declared).toBeNull();
    for (const command of ['doctor', 'upgrade']) {
      expect(run([command], { fail: true }).checks[0].code).toBe('missing-package');
    }
    write('package.json', { dependencies: { ...react, [juice]: version } });
    expect(run(['doctor'], { fail: true }).checks[0].code).toBe('not-installed');
    expect(run(['init']).changed).toBe(false);
    write('node_modules/' + juice + '/package.json', { version });
    expect(run(['doctor']).package.installed).toBe(version);
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it('does not load Yarn Plug’n’Play or misidentify pnpm settings as a workspace root', () => {
    write('package.json', { dependencies: { ...vue, [juiceVue]: version } });
    write('.pnp.cjs', "throw new Error('never load project code')");
    const doctor = run(['doctor']);
    expect(doctor.project.packageManager).toBe('yarn');
    expect(doctor.checks[0]).toMatchObject({ code: 'pnp', status: 'warning' });
    write('standalone/package.json', { dependencies: react });
    write('standalone/pnpm-workspace.yaml', 'minimumReleaseAge: 1440');
    expect(run(['init', '--dry-run', '--cwd', 'standalone']).project).toMatchObject({
      packageManager: 'pnpm', workspaceRoot: false,
    });
  });

  it('does not mistake a successful manager exit for an actual workspace update', () => {
    write('package.json', { workspaces: ['apps/*'] });
    write('apps/shop/package.json', { dependencies: react });
    const failure = run(['init', '--agent', '--cwd', 'apps/shop'], { behavior: 'noop', fail: true });
    expect(failure.changed).toBe(false);
    expect(failure.checks[0]).toMatchObject({ code: 'install-mismatch', fix: expect.stringContaining('workspace') });
    expect(existsSync(join(root, 'apps/shop/AGENTS.md'))).toBe(false);
  });

  it('keeps an already-current Bun workspace link intact', () => {
    write('package.json', { dependencies: { ...vue, [juiceVue]: 'workspace:*' } });
    write('bun.lock');
    write('node_modules/' + juiceVue + '/package.json', { version });
    expect(run(['upgrade'])).toMatchObject({ changed: false, plan: { action: 'none' } });
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it.each([
    ['0.6.4', null, 'legacy-motion-missing'],
    ['0.7.0', '15.0.0', 'legacy-motion-incompatible'],
    ['0.7.0', '11.18.1', 'legacy-motion-incompatible'],
    ['0.6.0', '11.18.2', null],
    ['0.7.0', '12.0.0', null],
    ['0.7.0', '14.9.1', null],
    ['0.8.0', null, null],
    ['0.8.0', '15.0.0', null],
  ])('checks the host Motion peer only for legacy React (Juice %s, Motion %s)', (release, motion, problem) => {
    write('package.json', { dependencies: { ...react, [juice]: release, ...(motion && { motion }) } });
    write('node_modules/' + juice + '/package.json', { version: release });
    if (motion) write('node_modules/motion/package.json', { version: motion });
    const before = read('package.json');
    const result = run(['doctor'], { fail: !!problem });
    const matching = result.checks.filter((check: { code: string }) => check.code.startsWith('legacy-motion'));
    if (problem) {
      expect(matching).toMatchObject([{ code: problem, status: 'error', fix: expect.stringContaining('upgrade --dry-run') }]);
      expect(run(['upgrade', '--dry-run']).plan.command).toBe('npm install -E ' + juice + '@' + version);
    } else expect(matching).toEqual([]);
    expect(read('package.json')).toBe(before);
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it('upgrades Juice without replacing Motion 15 and ignores that peer for Vue', () => {
    const old = '0.7.0';
    write('package.json', { dependencies: { ...react, ...vue, [juice]: old, [juiceVue]: old, motion: '^15.0.0' } });
    for (const name of [juice, juiceVue]) write('node_modules/' + name + '/package.json', { version: old });
    write('node_modules/motion/package.json', { version: '15.0.0' });
    expect(run(['doctor', '--framework', 'vue']).ok).toBe(true);
    const args = ['--framework', 'react'];
    expect(run(['doctor', ...args], { fail: true }).checks[0].fix).toContain('--framework react');
    expect(run(['upgrade', ...args]).package.installed).toBe(version);
    expect(run(['doctor', ...args]).ok).toBe(true);
    expect(JSON.parse(read('package.json')).dependencies.motion).toBe('^15.0.0');
    expect(read('calls')).not.toContain('motion');
  });

  it('retains an exact version pin and reports installations behind the declaration', () => {
    write('package.json', { dependencies: { ...react, [juice]: '0.0.2' } });
    write('node_modules/' + juice + '/package.json', { version: '0.0.1' });
    expect(run(['doctor'], { fail: true }).checks).toContainEqual(
      expect.objectContaining({ code: 'stale-install', status: 'error' }),
    );
    expect(run(['upgrade']).package).toMatchObject({ installed: version, declared: version });
    expect(read('calls')).toBe('npm install -E ' + juice + '@' + version + '\n');
  });

  it('detects a stale exact pin even when the local copy happens to be current', () => {
    write('package.json', { dependencies: { ...vue, [juiceVue]: '0.0.1' } });
    write('node_modules/' + juiceVue + '/package.json', { version });
    expect(run(['doctor'], { fail: true }).checks).toContainEqual(
      expect.objectContaining({ code: 'stale-install' }),
    );
    expect(run(['init']).changed).toBe(false);
    expect(run(['upgrade']).package.declared).toBe(version);
  });

  it('upgrades only on request, preserving devDependencies and using the CLI’s own package version', () => {
    cpSync(dirname(cli), join(root, 'tool/bin'), { recursive: true });
    write('tool/package.json', { version: '2.10.0' });
    const script = join(root, 'tool/bin/juice.mjs');
    write('package.json', { dependencies: vue, devDependencies: { [juiceVue]: '~2.9.9' }, packageManager: 'yarn@4.7.0' });
    write('node_modules/' + juiceVue + '/package.json', { version: '2.9.9' });
    expect(run(['init'], { script }).changed).toBe(false);
    const upgrade = run(['upgrade', '--dry-run'], { script });
    expect(upgrade.plan).toMatchObject({ action: 'upgrade', command: 'yarn add -D ' + juiceVue + '@2.10.0' });
    expect(existsSync(join(root, 'calls'))).toBe(false);
    expect(run(['upgrade'], { script }).package.installed).toBe('2.10.0');
    expect(run(['upgrade'], { script }).changed).toBe(false);
    expect(read('calls')).toBe(upgrade.plan.command + '\n');
    expect(JSON.parse(read('package.json')).devDependencies[juiceVue]).toBe('^2.10.0');
  });

  it.each([
    ['^99.10.0', '0.0.1'], ['0.0.1', '99.10.0'], ['99.0.0', null],
  ])('never downgrades a newer declaration or installation (%s, %s)', (declared, installed) => {
    write('package.json', { dependencies: { ...react, [juice]: declared } });
    if (installed) write('node_modules/' + juice + '/package.json', { version: installed });
    const result = run(['upgrade']);
    expect(result).toMatchObject({ changed: false, plan: { action: 'none' } });
    expect(result.checks[0].code).toBe('newer-package');
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it.each(['workspace:*', 'catalog:', 'file:../' + secret, 'https://user:' + secret + '@example.invalid/pkg'])(
    'keeps custom dependencies private and untouched (%s)', spec => {
      write('package.json', { dependencies: { ...react, [juice]: spec } });
      expect(run(['info']).package.declared).toBe('custom');
      expect(run(['init']).changed).toBe(false);
      expect(run(['upgrade'], { fail: true }).checks[0].code).toBe('managed-package');
      expect(existsSync(join(root, 'calls'))).toBe(false);
    },
  );

  it('requires an explicit framework in mixed apps and rejects misdirected overrides', () => {
    write('package.json', { dependencies: { ...react, ...vue } });
    expect(run(['init'], { fail: true }).checks[0].code).toBe('ambiguous-framework');
    expect(run(['init', '--framework=vue', '--pm=bun', '--dry-run']).plan.command).toBe('bun add ' + juiceVue + '@' + version);
    write('package.json', { dependencies: vue });
    expect(run(['init', '--framework', 'react'], { fail: true }).checks[0].code).toBe('framework-mismatch');
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it.each([
    [{}, 'missing-framework'],
    [{ react: '17.0.2' }, 'unsupported-react'],
    [{ react: '^20' }, 'unsupported-react'],
    [{ ...react, 'react-dom': '~19' }, 'react-dom-mismatch'],
    [{ vue: '3.3.9' }, 'unsupported-vue'],
    [{ nuxt: '2.17.0' }, 'unsupported-nuxt'],
  ])('blocks unsupported hosts %j before writing', (dependencies, code) => {
    write('package.json', { dependencies });
    expect(run(['init', '--agent'], { fail: true }).checks[0].code).toBe(code);
    expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it('rejects conflicting lockfiles, workspace roots and manager overrides', () => {
    write('package.json', { workspaces: ['apps/*'], packageManager: 'yarn@4' });
    write('yarn.lock');
    write('apps/shop/package.json', { dependencies: react });
    expect(run(['init'], { fail: true }).checks[0].code).toBe('workspace-root');
    const cwd = ['--cwd', 'apps/shop'];
    expect(run(['init', ...cwd, '--pm', 'pnpm'], { fail: true }).checks[0].code).toBe('manager-conflict');
    write('apps/shop/package-lock.json');
    const before = files();
    const blocked = run(['init', ...cwd, '--agent'], { fail: true });
    expect(blocked).toMatchObject({ plan: { action: 'blocked', command: null, agent: null }, changed: false });
    expect(blocked.checks[0].code).toBe('manager-conflict');
    expect(files()).toEqual(before);
  });

  it('sanitizes failures and refuses unknown options before running anything', () => {
    expect(run(['info'], { fail: true }).checks[0].code).toBe('missing-manifest');
    write('package.json', '{' + secret);
    expect(run(['doctor'], { fail: true }).checks[0].code).toBe('invalid-manifest');
    write('package.json', { dependencies: vue });
    for (const flags of [['--cwd', secret], ['--pm', secret], ['--dryrun'], ['--agent', '--source'], ['--force'], ['--dir']]) {
      run(['init', ...flags], { fail: true });
    }
    expect(existsSync(join(root, 'calls'))).toBe(false);
    const failed = run(['init', '--agent', '--pm', 'pnpm'], { fail: true, behavior: 'fail' });
    expect(failed.checks[0].code).toBe('install-failed');
    const mismatch = run(['init', '--agent'], { fail: true, behavior: 'drift' });
    expect(mismatch.checks[0].code).toBe('install-mismatch');
    expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);
  });

  it('keeps source installs separate from package mode and follows shared React dependencies', () => {
    const preview = run(['init', '--source', '--dry-run']);
    expect(preview).toMatchObject({ changed: false, mode: 'source' });
    expect(preview.dependencies).toContain('motion@14');
    expect(existsSync(join(root, 'src'))).toBe(false);
    const copy = run(['add', 'dialog', 'nav-pagination']);
    expect(copy.dependencies).toContain('motion@14');
    expect(copy.dependencies).not.toContain('motion');
    expect(read('src/components/juice/components-composable.tsx')).toContain("from './disclosure'");
    expect(read('src/components/juice/disclosure.ts')).toContain('accordionState');
    expect(read('src/components/juice/components-foundation-nav.tsx')).toContain("from './navigation'");
    expect(read('src/components/juice/navigation.ts')).toContain('paginationState');
    expect(read('src/components/juice/juice.css')).toContain('.j-btn');
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it('reuses the transformed source across init and add, including Windows line endings', () => {
    const target = ['--cwd', 'app', '--dir', 'ui kit'];
    mkdirSync(join(root, 'app'));
    run(['init', '--source', ...target]);
    const behaviors = read('app/ui kit/behaviors.tsx').replace(/\r?\n/g, '\r\n');
    expect(behaviors).toContain("from './track'");
    write('app/ui kit/behaviors.tsx', behaviors);
    expect(run(['init', ...target]).changed).toBe(false);
    const args = ['add', 'Slider', 'Link', ...target];
    const preview = run([...args, '--dry-run']);
    expect(preview.files).toContainEqual({ file: 'slider.tsx', status: 'created' });
    expect(preview.files).toContainEqual({ file: 'behaviors.tsx', status: 'skipped' });
    expect(run(args)).toMatchObject({ changed: true, files: preview.files });
    expect(run(args).changed).toBe(false);
    expect(read('app/ui kit/behaviors.tsx')).toBe(behaviors);
    expect(existsSync(join(root, 'calls'))).toBe(false);
  });

  it.each([['init', '--source'], ['add', 'StateButton']])(
    'blocks mixed source after an older %s %s and previews the same explicit replacements it writes', (command, name) => {
      const dir = 'src/components/juice/';
      run([command, name]);
      const css = read(dir + 'juice.css');
      const track = read(dir + 'track.ts');
      write(dir + 'juice.css', '/* older styles */');
      write(dir + 'track.ts', 'export const legacy = true;');
      const before = files();
      const args = ['add', 'Slider'];
      for (const flags of [['--dry-run'], []]) {
        const blocked = run([...args, ...flags], { fail: true });
        expect(blocked).toMatchObject({ command: 'add', mode: 'source', dryRun: !!flags.length, changed: false });
        expect(blocked.checks[0]).toMatchObject({
          code: 'source-conflict', files: ['juice.css', 'track.ts'], fix: expect.stringContaining('--dir'),
        });
      }
      const preview = run([...args, '--force', '--dry-run']);
      expect(preview.changed).toBe(false);
      expect(preview.files).toContainEqual({ file: 'track.ts', status: 'overwritten' });
      expect(preview.files).toContainEqual({ file: 'juice.css', status: 'overwritten' });
      expect(files()).toEqual(before);
      expect(read(dir + 'track.ts')).toBe('export const legacy = true;');
      expect(read(dir + 'juice.css')).toBe('/* older styles */');
      expect(run([...args, '-f'])).toMatchObject({ changed: true, files: preview.files });
      expect(read(dir + 'track.ts')).toBe(track);
      expect(read(dir + 'juice.css')).toBe(css);
      expect(run(args).changed).toBe(false);
    },
  );

  it('checks the stylesheet alone and reports conflicts even in an already populated tree', () => {
    const args = ['init', '--source', '--dir', 'ui'];
    run(args);
    write('ui/juice.css', secret);
    expect(run(args, { fail: true }).checks[0].files).toEqual(['juice.css']);
    expect(run(['add', 'Slider', '-d', 'ui'], { fail: true }).checks[0].files).toEqual(['juice.css']);
    expect(read('ui/juice.css')).toBe(secret);
    expect(run([...args, '--force']).changed).toBe(true);
    expect(read('ui/juice.css')).toContain('.j-btn');
  });

  it('reports a late transitive conflict on stderr before copying styles or shared files', () => {
    write('ui/slider.tsx', secret);
    const before = files();
    const result = spawnSync(process.execPath, [cli, 'add', 'Slider', '-d', 'ui'], { cwd: root, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('slider.tsx');
    expect(result.stderr).toContain('--dir');
    expect(result.stderr).toContain('--force --dry-run');
    expect(result.stderr).not.toContain(secret);
    expect(files()).toEqual(before);
    expect(read('ui/slider.tsx')).toBe(secret);
  });

  it('leaves unrelated custom components and unused core helpers alone', () => {
    run(['add', 'reading', '-d', 'ui']);
    write('ui/components-reading.tsx', secret);
    write('ui/accent.ts', secret);
    expect(run(['add', 'Slider', '-d', 'ui']).changed).toBe(true);
    expect(run(['add', 'settings', '-d', 'ui', '--force']).changed).toBe(true);
    expect(read('ui/components-reading.tsx')).toBe(secret);
    expect(read('ui/accent.ts')).toBe(secret);
  });

  it('never follows links or overwrites anything before checking the last target, even with force', () => {
    write('ui/juice.css', secret);
    write('outside.ts', secret);
    linkSync(join(root, 'outside.ts'), join(root, 'ui/track.ts'));
    symlinkSync(join(root, 'missing'), join(root, 'ui/slider.tsx'));
    mkdirSync(join(root, 'ui/components-foundation-forms.tsx'));
    const before = files();
    for (const flags of [['--dry-run'], []]) {
      const blocked = run(['add', 'Slider', '-d', 'ui', '--force', ...flags], { fail: true });
      expect(blocked.checks[0]).toMatchObject({
        code: 'source-conflict', files: ['track.ts', 'slider.tsx', 'components-foundation-forms.tsx'],
      });
      expect(blocked.checks[0].fix).not.toContain('--force');
    }
    expect(files()).toEqual(before);
    expect(read('ui/juice.css')).toBe(secret);
    expect(read('outside.ts')).toBe(secret);
  });

  it('refuses redirected source directories before creating any subdirectories', () => {
    mkdirSync(join(root, 'elsewhere/app'), { recursive: true });
    symlinkSync(join(root, 'elsewhere'), join(root, 'src'), 'dir');
    const before = files();
    expect(run(['init', '--source', '--force'], { fail: true }).checks[0].code).toBe('invalid-source-directory');
    expect(run(['add', 'Slider', '--cwd', 'src/app'], { fail: true }).checks[0].code).toBe('invalid-source-directory');
    expect(files()).toEqual(before);
  });

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'preflights write permissions before replacing any files with --force', () => {
      write('ui/juice.css', secret);
      write('ui/slider.tsx', secret);
      chmodSync(join(root, 'ui/slider.tsx'), 0o444);
      const before = files();
      const blocked = run(['add', 'Slider', '-d', 'ui', '--force'], { fail: true });
      expect(blocked.checks[0]).toMatchObject({ code: 'source-conflict', files: ['slider.tsx'] });
      expect(files()).toEqual(before);
      expect(read('ui/juice.css')).toBe(secret);
      expect(read('ui/slider.tsx')).toBe(secret);
    },
  );

  it('filters complete examples and prefers a Vue component’s own page to uses in other demos', () => {
    // Keep this test runnable before the shared registry has been built.
    cpSync(dirname(cli), join(root, 'tool/bin'), { recursive: true });
    const script = join(root, 'tool/bin/juice.mjs');
    write('tool/package.json', { version });
    const reactExample = { react: '<Button />', install: 'pnpm add ' + juice, url: 'react', summary: 'shared task' };
    const paired = {
      ...reactExample, vue: '<JRollingNumber />', vueInstall: 'pnpm add ' + juiceVue, vueUrl: 'vue',
    };
    write('tool/dist/components.json', [
      { ...paired, id: 'tabs-morph', title: 'Tabs', vueComponents: ['JTabs', 'JRollingNumber'] },
      { ...paired, id: 'rolling-number', title: 'Rolling Number', vueComponents: ['JRollingNumber'] },
      { ...reactExample, id: 'other', title: 'React only', vueComponents: ['JRollingNumber'] },
      { ...paired, id: 'blank', title: 'Empty example', vue: ' ' },
    ]);
    write('tool/dist/patterns.json', [
      { ...paired, id: 'rolling', title: 'Rolling Number', summary: 'Related workflow', vueComponents: ['JRollingNumber'] },
    ]);
    const lookup = (...args: string[]) => {
      const out = spawnSync(process.execPath, [script, ...args, '--json'], { cwd: root, encoding: 'utf8' });
      expect(out.status, out.stderr).toBe(0);
      return JSON.parse(out.stdout);
    };
    expect(lookup('find', 'JRollingNumber')[0].id).toBe('rolling-number');
    expect(lookup('find', 'shared task', '--framework', 'vue').map((item: { id: string }) => item.id))
      .toEqual(['tabs-morph', 'rolling-number']);
    expect(lookup('show', 'JRollingNumber', '--framework=vue')).toMatchObject({
      id: 'rolling-number', framework: 'vue', install: paired.vueInstall, code: paired.vue, url: paired.vueUrl,
    });
    expect(lookup('show', 'JTabs', '--framework', 'vue').id).toBe('tabs-morph');
    expect(lookup('show', 'rolling-number')).toMatchObject(paired);
    expect(lookup('show', 'other', '--framework', 'react').code).toBe(reactExample.react);
    const error = run(['show', 'other', '--framework', 'vue'], { script, fail: true });
    expect(error.checks[0]).toMatchObject({ code: 'unsupported-example', fix: expect.stringContaining('--framework vue') });
  });
});
