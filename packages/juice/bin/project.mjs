import { spawnSync } from 'node:child_process';
import { lstatSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CliError, compareVersions, inspectProject, validVersion, versionFloor } from './inspect.mjs';

const runner = 'npx @tokenroll/juice@latest';
const pinned = spec => typeof spec === 'string' && validVersion(spec.replace(/^=?v?/, ''));

function diagnose({ project, reactDom, nuxt, unsupported }, check) {
  const { framework, frameworks, frameworkVersion, packageManager, workspaceRoot } = project;
  if (workspaceRoot) {
    check('workspace-root', 'error', 'This is a workspace root.', 'Select the application with --cwd <app>.');
  }
  if (unsupported) {
    check('unsupported-manager', 'error', 'Unsupported package manager.', 'Use npm, pnpm, Yarn or Bun, or install Juice manually.');
  } else if (!packageManager) {
    check('manager-conflict', 'error', 'Package manager settings and lockfiles disagree.', 'Check --pm, packageManager and lockfiles in the app and workspace. Use one manager.');
  }
  if (!frameworks.length) {
    check('missing-framework', 'error', 'No React or Vue app detected.', 'Run in an existing React 18/19 or Vue 3.4+ app with --cwd <app>.');
  } else if (!framework) {
    check('ambiguous-framework', 'error', 'Both React and Vue are present.', 'Choose --framework react or --framework vue.');
  } else if (!frameworks.includes(framework)) {
    check('framework-mismatch', 'error', 'The selected framework is not present.', 'Check --framework or select another app with --cwd.');
  } else if (framework === 'vue' && nuxt && compareVersions(nuxt, '3.0.0') < 0) {
    check('unsupported-nuxt', 'error', 'Nuxt 2 uses Vue 2.', 'Use a Nuxt project with Vue 3.4 or later.');
  } else if (!frameworkVersion) {
    check('unknown-framework-version', 'warning', 'Could not verify the framework version.', 'Verify React 18/19 or Vue 3.4+ in this app before using Juice.');
  } else if (framework === 'react') {
    if (!/^(18|19)\./.test(frameworkVersion)) {
      check('unsupported-react', 'error', 'Unsupported React version.', 'Use React 18 or 19 and matching react-dom.');
    } else if (reactDom && reactDom.split('.')[0] !== frameworkVersion.split('.')[0]) {
      check('react-dom-mismatch', 'error', 'React and react-dom have different major versions.', 'Align react and react-dom before installing Juice.');
    } else if (!reactDom) {
      check('missing-react-dom', 'warning', 'Could not verify react-dom.', 'Check that react-dom matches your React version.');
    }
  } else if (!frameworkVersion.startsWith('3.') || compareVersions(frameworkVersion, '3.4.0') < 0) {
    check('unsupported-vue', 'error', 'Unsupported Vue version.', 'Use Vue 3.4 or later in the Vue 3 series.');
  }
}

function checkLegacyMotion(motion, pnp, preview, check) {
  const version = motion.installed ?? motion.declared;
  // The 0.6 and 0.7 releases declared ^11.18.2 || ^12.0.0 || ^14.0.0.
  const compatible = version && (/^(12|14)\./.test(version)
    || (version.startsWith('11.') && compareVersions(version, '11.18.2') >= 0));
  if (version && !compatible) {
    check('legacy-motion-incompatible', 'error',
      'Juice React 0.6/0.7 cannot use Motion ' + version + '. It supports 11.18.2+ within 11, 12.x or 14.x.',
      'Keep your app’s Motion version. Preview a Juice upgrade with ' + preview + '.');
  } else if (!motion.installed && !pnp) {
    check('legacy-motion-missing', 'error', 'Juice React 0.6/0.7 needs Motion installed in the app.',
      'Preview a Juice upgrade with ' + preview + '. If staying on this release, restore a compatible Motion installation such as motion@14.');
  } else return false;
  return true;
}

function planPackage({ project, juice, dependency, pnp, legacyMotion }, command, target, check) {
  if (!juice) return null;
  const { declared, installed, name } = juice;
  const { packageManager: pm, framework, frameworks } = project;
  const select = frameworks.length > 1 ? ' --framework ' + framework : '';
  const preview = runner + ' upgrade --dry-run' + select;
  const install = pm ? pm + ' install' : 'your package manager’s install command';
  if (!declared) {
    if (command === 'doctor' || command === 'upgrade') {
      check('missing-package', 'error', name + ' is not declared by this app.', 'Run ' + runner + ' init' + select + '.');
    } else if (command === 'init') {
      if (installed && compareVersions(installed, target) > 0) {
        check('newer-package', 'error', 'A newer version of ' + name + ' is already available in this workspace.', 'Use a CLI at least as new as the installed package.');
      } else {
        return 'install';
      }
    }
    return null;
  }

  const floor = versionFloor(declared);
  const drift = installed && floor ? compareVersions(installed, floor) : 0;
  const stale = drift < 0 || (drift > 0 && pinned(declared));
  if (!installed && command === 'doctor') {
    if (pnp) {
      check('pnp', 'warning', 'Yarn Plug’n’Play detected. Local package resolution cannot be checked without loading the project.', 'Verify the import with your app’s build.');
    } else {
      check('not-installed', 'error', name + ' is declared but not installed.', 'Run ' + install + ' and repeat doctor.');
    }
  }
  const motionProblem = legacyMotion && checkLegacyMotion(legacyMotion, pnp, preview, check);
  const managed = !floor || !['dependencies', 'devDependencies'].includes(dependency);
  if ([floor, installed].some(v => v && compareVersions(v, target) > 0)) {
    check('newer-package', 'warning', 'Juice is newer than this CLI. Keeping the current version.', 'Run ' + runner + ' info to compare versions.');
  } else if (installed && compareVersions(installed, target) === 0 && !stale) {
    // Bun can save a local workspace package as workspace:* even for an exact
    // version request. Already-current managed packages need no changes.
    return null;
  } else if (managed && command === 'upgrade') {
    check('managed-package', 'error', 'Juice uses a custom dependency or a managed version.', 'Update the workspace, catalog or dependency declaration manually.');
  } else if (!managed && compareVersions(floor, target) < 0) {
    if (command === 'upgrade') return 'upgrade';
    if (!motionProblem) check('upgrade-available', 'warning', 'This CLI can update the Juice declaration.', 'Preview with ' + preview + '.');
  } else if (command === 'init' && !installed && !pnp) {
    check('not-installed', 'warning', 'Keeping the existing Juice declaration.', 'Run ' + install + ' to restore dependencies.');
  }
  if (stale) {
    const fix = drift > 0 ? 'Review the exact version pin in package.json before restoring dependencies.' : 'Run ' + install + ' and repeat doctor.';
    check('stale-install', command === 'doctor' ? 'error' : 'warning', 'The installed package does not match its declaration.', fix);
  }
  return null;
}

function agentGuide({ project, juice }) {
  const react = project.framework === 'react';
  const choice = project.frameworks.length > 1 ? ' --framework ' + project.framework : '';
  return `# Juice UI

Use \`${juice.name}\` in this ${react ? 'React' : 'Vue'} app. Import components directly, for example
\`import { ${react ? 'Button' : 'JButton'} } from '${juice.name}'\`. Supported bundlers include component styles automatically.
A provider is optional. Keep existing theme imports.${project.tailwind?.startsWith('4.') ? ' For Tailwind v4 theme mapping, load `' + juice.name + '/bridge.css` after Tailwind.' : ''}

- Check the app with \`${runner} doctor${choice} --json\` before changing dependencies.
- Search with \`${runner} find "form validation" --framework ${project.framework} --json\`.
  Use \`${runner} show settings --framework ${project.framework} --json\` for the matching \`code\` and \`install\` command.
- Verify the mounted example with test data. Check \`window.__juiceAgent?.actions?.(preview.id)\`.
  For a preview step with nonempty \`matches\`, use \`await window.__juiceAgent.run(preview.id, step)\`
  and continue only after \`verified\`. Keep private data out of snapshots and ask before real writes.
`;
}

function installPackage(args, cwd, check) {
  const [pm, ...flags] = args;
  // A parent npm invocation can export selectors that redirect a child install
  // to another workspace or a global prefix. The chosen app is the only target.
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^npm_config_(global|prefix|workspace|workspaces|include_workspace_root)$/i.test(key)) delete env[key];
  }
  // Arguments come only from allow-listed tools, package names and the CLI's
  // bundled version. Never interpolate project values into a shell command.
  const result = process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', ...args], { cwd, env, stdio: 'ignore' })
    : spawnSync(pm, flags, { cwd, env, stdio: 'ignore' });
  if (result.error && 'code' in result.error && result.error.code === 'ENOENT') {
    check('manager-unavailable', 'error', pm + ' was not found.', 'Make ' + pm + ' available on PATH and retry.');
  } else if (result.status !== 0) {
    const age = pm === 'pnpm' ? ' A new release may need to clear pnpm’s release-age policy.' : '';
    check('install-failed', 'error', pm + ' could not complete the installation.', 'Review local changes and run ' + args.join(' ') + ' in the app for details.' + age);
  } else {
    return true;
  }
  return false;
}

export function runProject(options, cliVersion) {
  if (!validVersion(cliVersion)) {
    throw new CliError('invalid-cli-version', 'The CLI package has an invalid version.', 'Install a published version of @tokenroll/juice.');
  }
  const { command, dryRun, agent } = options;
  const app = inspectProject(options);
  const { project, juice, dir } = app;
  const report = {
    schemaVersion: 1, command, cliVersion, ok: true,
    project, package: juice && { ...juice, target: cliVersion }, checks: [],
  };
  function check(code, status, message, fix) {
    if (command === 'info' && status === 'error') status = 'warning';
    if (status === 'error') report.ok = false;
    report.checks.push({ code, status, message, fix });
  }
  diagnose(app, check);
  const action = report.ok ? planPackage(app, command, cliVersion, check) : null;
  if (juice && project.tailwind?.startsWith('4.')) {
    check('tailwind-v4', 'info', 'For Tailwind v4 theme mapping, import ' + juice.name + '/bridge.css after Tailwind. Existing apps can keep the full ' + juice.name + '/tailwind.css bundle.');
  }
  if (command === 'info' || command === 'doctor') return report;

  const pm = project.packageManager;
  const args = [pm, pm === 'npm' ? 'install' : 'add'];
  if (app.dependency === 'devDependencies') args.push('-D');
  // npm otherwise turns an existing exact pin into a caret range.
  if (action === 'upgrade' && pinned(juice.declared)) args.push('-E');
  if (action) args.push(juice.name + '@' + cliVersion);
  const agentFile = join(dir, 'AGENTS.md');
  const plan = {
    action: report.ok ? action ?? 'none' : 'blocked',
    command: report.ok && action ? args.join(' ') : null,
    agent: report.ok && agent ? (lstatSync(agentFile, { throwIfNoEntry: false }) ? 'preserve' : 'create') : null,
  };
  Object.assign(report, { plan, dryRun, changed: false });
  if (!report.ok || dryRun) return report;

  if (action) {
    if (!options.json) console.log('Running ' + plan.command);
    if (!installPackage(args, dir, check)) return report;
    const after = inspectProject(options);
    report.changed = after.juice?.declared !== juice.declared || after.juice?.installed !== juice.installed;
    report.project = after.project;
    report.package = { ...after.juice, target: cliVersion };
    const resolved = after.juice?.installed ?? versionFloor(after.juice?.declared);
    if (after.juice?.name !== juice.name || !after.juice.declared || !resolved || compareVersions(resolved, cliVersion) !== 0) {
      const fix = project.workspace && !after.juice?.declared
        ? 'Check workspace membership, run ' + pm + ' install at the workspace root, then retry inside the app.'
        : 'Check the application manifest, lockfile and package manager policy. Run ' + runner + ' doctor --json.';
      check('install-mismatch', 'error', pm + ' exited successfully but the requested Juice version could not be verified.', fix);
      return report;
    }
    if (!after.juice.installed && !after.pnp) {
      check('unverified-install', 'warning', 'The dependency is declared but no local installation was found.', 'Run ' + pm + ' install, then repeat doctor.');
    }
  }
  if (plan.agent === 'create') {
    try {
      writeFileSync(agentFile, agentGuide(app), { flag: 'wx' });
      report.changed = true;
    } catch (error) {
      if (error.code === 'EEXIST') plan.agent = 'preserve';
      else check('agent-write-failed', 'error', 'Could not create AGENTS.md.', 'Check application directory permissions and repeat init --agent.');
    }
  }
  return report;
}

export function printReport(report) {
  const { project, package: juice, checks, plan, dryRun, ok, command } = report;
  if (project) {
    const framework = project.framework === 'react' ? 'React' : project.framework === 'vue' ? 'Vue' : null;
    console.log([framework && [framework, project.frameworkVersion].filter(Boolean).join(' '), project.bundler, project.packageManager, project.workspace && 'workspace'].filter(Boolean).join(' · ') || 'Juice UI');
    if (juice) console.log(`${juice.name} · declared ${juice.declared ?? '—'} · installed ${juice.installed ?? '—'} · CLI ${juice.target}`);
  }
  if (dryRun && plan?.command) console.log('Would run ' + plan.command);
  if (plan?.agent) console.log((plan.agent === 'preserve' ? 'Keeping' : dryRun ? 'Would create' : ok ? 'Created' : 'Planned') + ' AGENTS.md');
  for (const { status, message, fix } of checks) {
    const log = status === 'error' ? console.error : console.log;
    log([message, fix].filter(Boolean).join(' '));
  }
  if (ok && command === 'doctor' && !checks.some(c => c.status === 'warning')) console.log('Juice checks passed.');
  if (ok && plan && !plan.command && plan.agent !== 'create') console.log('Keeping the current dependencies.');
  if (ok && command === 'init' && !dryRun && juice) {
    console.log(`import { ${project.framework === 'react' ? 'Button' : 'JButton'} } from '${juice.name}';`);
  }
}
