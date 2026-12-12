import {
  buildInstallCommand,
  buildReactExampleCode,
  buildVueExampleCode,
  type EnrichedComponentEntry,
  type InstallMode,
} from '../component-meta.ts';
import { hints } from './install-mode.ts';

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
  const install = usingVue ? 'pnpm add @tokenroll/juice-vue' : buildInstallCommand(entry, mode);
  const hint = usingVue ? 'Save as Example.vue and import the stylesheet once in your Vue app.' : hints[mode];
  const agentId = block.demoId ?? block.id;
  const context = [
    prompt,
    'Use the following ' + (usingVue ? 'Vue 3' : 'React') + ' example for ' + entry.title + '.',
    install,
    hint,
    filename,
    example,
    'In the Juice preview, inspect window.__juiceAgent.actions(' +
      JSON.stringify(agentId) +
      ') before calling act. Read query after rendering. Keep approval decisions manual in the product.',
    JSON.stringify(block.agentActions, null, 2),
  ].join('\n\n');
  return { mode, example, filename, install, hint, agentId, context, supportsVue: sfc.supported };
}
