import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// Compile just the example data modules, without importing the React demos or
// depending on the host Node version's support for executing TypeScript.
export async function loadCatalog() {
  const dir = mkdtempSync(join(tmpdir(), 'juice-catalog-'));
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    for (const name of ['catalog', 'example-source', 'component-meta']) {
      const file = new URL(`../apps/bench/src/${name}.ts`, import.meta.url);
      // Resolve the same static ?raw imports Vite uses. Keep runnable examples
      // and the copied CLI, registry and npm sources byte-for-byte in sync.
      const source = readFileSync(file, 'utf8').replace(
        /^import (\w+) from '(\.\/studio\/[\w-]+\.(?:tsx|vue))\?raw';$/gm,
        (_, binding, path) => `const ${binding} = ${JSON.stringify(readFileSync(new URL(path, file), 'utf8'))};`,
      );
      const { outputText } = ts.transpileModule(source, {
        fileName: name + '.ts',
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2023,
          rewriteRelativeImportExtensions: true,
        },
      });
      writeFileSync(join(dir, name + '.js'), outputText);
    }
    const catalog = await import(pathToFileURL(join(dir, 'component-meta.js')));
    const { patternCode, inlinePatternModel } = await import(pathToFileURL(join(dir, 'example-source.js')));
    return { ...catalog, patternCode, inlinePatternModel };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
