import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './load-catalog.mjs';

const site = fileURLToPath(new URL('../apps/bench/src/', import.meta.url));
const read = (file) => readFileSync(join(site, file), 'utf8');

// Use one source of truth for the published JSON, the CLI and the site's copy buttons.
export async function writeIndex(dir) {
  const catalog = await loadCatalog();
  const examples = catalog.ORDERED_COMPONENTS.map((entry) => {
    const { block, title, aliases, pillarLabel } = entry;
    const vue = catalog.buildVueExampleCode(entry);
    return {
      id: block.id,
      title,
      aliases,
      category: pillarLabel,
      summary: block.summary,
      ...catalog.exampleComponents(entry),
      url: 'https://juice.tokenroll.ai/#/components/' + block.id,
      install: catalog.buildInstallCommand(entry, 'npm'),
      react: catalog.buildReactExampleCode(entry),
      source: {
        cli: catalog.buildReactExampleCode(entry, 'cli'),
        ...(entry.shadcnItem && { shadcn: catalog.buildReactExampleCode(entry, 'shadcn') }),
      },
      ...(vue.supported && {
        vue: vue.code,
        vueInstall: catalog.VUE_INSTALL,
        vueUrl: 'https://juice.tokenroll.ai/#/components/' + block.id + '?framework=vue',
      }),
      cli: catalog.buildInstallCommand(entry, 'cli'),
      ...(entry.shadcnItem && { shadcn: catalog.buildInstallCommand(entry, 'shadcn') }),
      ...(block.agentActions.length && {
        preview: { id: block.demoId ?? block.id, actions: block.agentActions },
      }),
    };
  });

  const patterns = JSON.parse(read('pattern-index.json')).map((item) => {
    const { id, keywords } = item;
    const { title, summary, components, actions } = JSON.parse(read('patterns/' + id + '.json'));
    const modelName = 'patterns/' + id + '-model.ts';
    const model = existsSync(join(site, modelName)) ? read(modelName) : undefined;
    const react = catalog.inlinePatternModel(read('patterns/' + id + '.tsx'), model);
    const vue = catalog.inlinePatternModel(read('patterns/' + id + '.vue'), model);
    const npm = catalog.patternCode(item, react, 'npm');
    const cli = catalog.patternCode(item, react, 'cli');
    const shadcn = catalog.patternCode(item, react, 'shadcn');
    return {
      id,
      title,
      summary,
      components,
      keywords,
      vueComponents: components.map((name) => 'J' + name),
      vue,
      vueInstall: catalog.VUE_INSTALL,
      vueUrl: 'https://juice.tokenroll.ai/#/patterns/' + id + '?framework=vue',
      url: 'https://juice.tokenroll.ai/#/patterns/' + id,
      install: npm.install,
      react: npm.code,
      cli: cli.install,
      shadcn: shadcn.install,
      source: { cli: cli.code, shadcn: shadcn.code },
      preview: { id: 'pattern-' + id, actions },
    };
  });
  mkdirSync(dir, { recursive: true });
  for (const [file, rows] of Object.entries({ components: examples, patterns })) {
    writeFileSync(join(dir, file + '.json'), JSON.stringify(rows, null, 2) + '\n');
  }
  return { examples, patterns };
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await writeIndex(fileURLToPath(new URL('../packages/juice/dist/', import.meta.url)));
}
