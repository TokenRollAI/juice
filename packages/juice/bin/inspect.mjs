// Read only manifests and known file names. A config file is a hint, never an import.
import { existsSync, lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const LOCKS = {
  'package-lock.json': 'npm',
  'npm-shrinkwrap.json': 'npm',
  'pnpm-lock.yaml': 'pnpm',
  'yarn.lock': 'yarn',
  'bun.lock': 'bun',
  'bun.lockb': 'bun',
};
export const MANAGERS = [...new Set(Object.values(LOCKS))];
export const PACKAGES = { react: '@tokenroll/juice', vue: '@tokenroll/juice-vue' };
const SECTIONS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export class CliError extends Error {
  constructor(code, message, fix) {
    super(message);
    this.check = { code, status: 'error', message, fix };
  }
}

function manifestAt(dir) {
  const file = join(dir, 'package.json');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  try {
    if (stat.isFile()) {
      const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
      if (isObject(data) && SECTIONS.every(key => data[key] === undefined || isObject(data[key]))) return data;
    }
  } catch {
    // Parser errors may include private manifest contents.
  }
  throw new CliError('invalid-manifest', 'Cannot read package.json.', 'Check that it is a regular file with a valid JSON object.');
}

function locate(cwd) {
  if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) {
    throw new CliError('invalid-cwd', 'The application directory does not exist.', 'Set --cwd to an existing application directory.');
  }
  let app;
  const ancestors = [];
  for (let dir = realpathSync(cwd); ; dir = dirname(dir)) {
    const manifest = manifestAt(dir);
    const pnpm = join(dir, 'pnpm-workspace.yaml');
    const hasPnpm = lstatSync(pnpm, { throwIfNoEntry: false })?.isFile();
    if (manifest && !app) app = { dir, manifest };
    if (app) ancestors.push(dir);
    // A standalone app can use pnpm-workspace.yaml for settings only.
    const patterns = manifest?.workspaces?.packages ?? manifest?.workspaces;
    const workspace = (Array.isArray(patterns) && patterns.length > 0) || (hasPnpm && (
      app?.dir !== dir || /^packages\s*:/m.test(readFileSync(pnpm, 'utf8'))
    ));
    if (workspace && app) return { ...app, ancestors, root: manifest, workspace: true };
    if (workspace || existsSync(join(dir, '.git')) || dirname(dir) === dir) break;
  }
  if (!app) {
    throw new CliError('missing-manifest', 'No application package.json found.', 'Run inside a React or Vue app, or pass --cwd <app>. For editable React files use init --source.');
  }
  return { ...app, ancestors: [app.dir], root: null, workspace: false };
}

// Only expose normalized versions. Never print arbitrary dependency specs, paths,
// registry URLs, package names, scripts, or package-manager output from the app.
const VERSION = /^(\d{1,9})\.(\d{1,9})\.(\d{1,9})(?:-([0-9a-z.-]+))?(?:\+[0-9a-z.-]+)?$/i;
export const validVersion = value => typeof value === 'string' && VERSION.test(value);

// Recognize common registry pins and single ranges only. A complex range,
// alias or workspace protocol must never be rewritten as a registry pin.
export function versionFloor(spec) {
  if (typeof spec !== 'string') return null;
  const m = /^(?:[~^=]|>=)?\s*v?(\d{1,9})(?:\.(\d{1,9}|[x*]))?(?:\.(\d{1,9}|[x*]))?(-[0-9a-z.-]+)?(?:\+[0-9a-z.-]+)?$/i.exec(spec.trim());
  return m && `${m[1]}.${Number(m[2]) || 0}.${Number(m[3]) || 0}${m[4] ?? ''}`;
}

export function compareVersions(a, b) {
  const left = VERSION.exec(a);
  const right = VERSION.exec(b);
  for (let i = 1; i <= 3; i++) {
    const diff = Number(left[i]) - Number(right[i]);
    if (diff) return diff;
  }
  if (left[4] === right[4]) return 0;
  if (!left[4] || !right[4]) return left[4] ? -1 : 1;
  const x = left[4].split('.');
  const y = right[4].split('.');
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    const nx = /^\d+$/.test(x[i]);
    const ny = /^\d+$/.test(y[i]);
    if (nx !== ny) return nx ? -1 : 1;
    if (nx && x[i].length !== y[i].length) return x[i].length - y[i].length;
    return x[i] < y[i] ? -1 : 1;
  }
  return x.length - y.length;
}

function installedVersion(dirs, name) {
  for (const dir of dirs) {
    const file = join(dir, 'node_modules', name, 'package.json');
    const stat = statSync(file, { throwIfNoEntry: false });
    if (!stat) continue;
    try {
      if (!stat.isFile()) return null;
      const { version } = JSON.parse(readFileSync(file, 'utf8'));
      return validVersion(version) ? version : null;
    } catch {
      return null;
    }
  }
  return null;
}

function managerInfo(app, requested, pnp) {
  const managers = new Set();
  const lockfiles = new Set();
  let unsupported = false;
  for (const manifest of [app.manifest, app.root]) {
    const pm = manifest?.packageManager ?? manifest?.devEngines?.packageManager?.name;
    if (pm == null) continue;
    const name = typeof pm === 'string' && pm.split('@')[0];
    if (MANAGERS.includes(name)) managers.add(name);
    else unsupported = true;
  }
  for (const dir of app.ancestors) {
    for (const [file, manager] of Object.entries(LOCKS)) {
      if (existsSync(join(dir, file))) {
        lockfiles.add(file);
        managers.add(manager);
      }
    }
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) managers.add('pnpm');
  }
  if (requested) managers.add(requested);
  const userAgent = process.env.npm_config_user_agent?.split('/')[0];
  const fallback = pnp ? 'yarn' : MANAGERS.includes(userAgent) ? userAgent : 'npm';
  return {
    packageManager: unsupported || managers.size > 1 ? null : [...managers][0] ?? fallback,
    lockfiles: [...lockfiles],
    unsupported,
  };
}

export function inspectProject({ cwd, framework: requested, pm, command }) {
  const app = locate(resolve(cwd));
  const { dir, ancestors, manifest, workspace } = app;
  const section = name => SECTIONS.find(key => Object.hasOwn(manifest[key] ?? {}, name));
  const has = name => !!section(name);
  const installed = name => installedVersion(ancestors, name);
  const declaredVersion = name => {
    const range = manifest[section(name)]?.[name];
    const first = typeof range === 'string' ? range.trim().replace(/^([>=~^]+)\s+/, '$1').split(/\s+|\|\|/)[0] : null;
    return versionFloor(first);
  };
  const version = name => installed(name) ?? declaredVersion(name);
  const config = name => ['ts', 'js', 'mjs', 'cjs', 'mts', 'cts'].some(ext => existsSync(join(dir, name + '.config.' + ext)));
  const next = has('next') || config('next');
  const nuxt = has('nuxt') || config('nuxt');
  const react = next || has('react') || has('react-dom') || has('@vitejs/plugin-react') || has('@vitejs/plugin-react-swc');
  const vue = nuxt || has('vue') || has('@vitejs/plugin-vue');
  const frameworks = [...(react ? ['react'] : []), ...(vue ? ['vue'] : [])];
  const framework = requested ?? (frameworks.length === 1 ? frameworks[0] : null);
  const bundler = framework === 'react' && next ? 'next' : framework === 'vue' && nuxt ? 'nuxt'
    : has('vite') || config('vite') ? 'vite' : null;
  const tailwindName = ['tailwindcss', '@tailwindcss/vite', '@tailwindcss/postcss'].find(has);
  const pnp = ancestors.some(path => existsSync(join(path, '.pnp.cjs')));
  const { packageManager, lockfiles, unsupported } = managerInfo(app, pm, pnp);
  const localFramework = framework && installed(framework);
  const frameworkVersion = framework ? localFramework ?? declaredVersion(framework) : null;
  const project = {
    framework, frameworks, frameworkVersion,
    frameworkVersionSource: localFramework ? 'installed' : frameworkVersion ? 'declared' : null,
    bundler, packageManager, lockfiles,
    workspace, workspaceRoot: workspace && ancestors.length === 1,
    tailwind: tailwindName ? version(tailwindName) : null,
  };
  const name = PACKAGES[framework];
  const dependency = name && section(name);
  const range = dependency && manifest[dependency][name];
  const juice = name ? {
    name,
    declared: dependency ? (versionFloor(range) ? range.replace(/\s/g, '') : 'custom') : null,
    installed: installed(name),
  } : null;
  // Only the 0.6/0.7 React line imported Motion as a host peer. Prefer the
  // resolved Juice version over an older, wider declaration.
  const release = juice?.installed ?? versionFloor(juice?.declared);
  const legacyMotion = command === 'doctor' && framework === 'react' && /^0\.[67]\./.test(release)
    ? { installed: installed('motion'), declared: declaredVersion('motion') } : null;
  return {
    dir, project, juice, dependency, unsupported, pnp, legacyMotion,
    reactDom: framework === 'react' ? version('react-dom') : null,
    nuxt: bundler === 'nuxt' ? version('nuxt') : null,
  };
}
