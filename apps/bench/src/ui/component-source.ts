import {
  buildInstallCommand,
  buildReactExampleCode,
  buildVueExampleCode,
  VUE_INSTALL,
  type EnrichedComponentEntry,
  type InstallMode,
} from '../component-meta.ts';
import { exampleSetup, hints } from './install-mode.ts';

// The playground sheet and the component page must copy the same runnable module.
export function componentSource(
  entry: EnrichedComponentEntry,
  prompt: string,
  vue: boolean,
  preference: InstallMode = 'npm',
) {
  const { block } = entry;
  const mode = preference === 'shadcn' && !entry.shadcnItem ? 'npm' : preference;
  const sfc = buildVueExampleCode(entry);
  const usingVue = vue && sfc.supported;
  const example = usingVue ? sfc.code : buildReactExampleCode(entry, mode);
  const filename = usingVue ? 'Example.vue' : 'Example.tsx';
  const install = usingVue ? VUE_INSTALL : buildInstallCommand(entry, mode);
  const target = usingVue ? 'vue' : mode;
  const hint = hints[target];
  // A CLI copy needs its local CSS even when only the import line is copied.
  const importLine =
    target === 'npm'
      ? entry.importLine
      : (
          example.match(
            /^import\s+(?:\{[^}]+\}\s*from\s+)?['"](?:@tokenroll\/juice-vue|\.\/components\/juice\/[^'"]+)['"];/gm,
          ) ?? []
        )
          .map((line) => line.replace(/\s+/g, ' '))
          .join('\n');
  const agentId = block.demoId ?? block.id;
  const context = [
    prompt,
    'Use the following ' + (usingVue ? 'Vue 3' : 'React') + ' example for ' + entry.title + '.',
    exampleSetup(target, install),
    filename,
    example,
    `In the Juice preview, inspect window.__juiceAgent.actions(${JSON.stringify(agentId)}) before acting. Check the committed state with query, or use run with a nonempty matches object and require "verified". Use unique IDs in your app and keep approvals manual.`,
    JSON.stringify(block.agentActions, null, 2),
  ].join('\n\n');
  return { mode, example, filename, importLine, install, hint, agentId, context, supportsVue: sfc.supported };
}
