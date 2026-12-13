import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emitBrowserEntries } from './browser-entries.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(root, 'packages/juice/src');
const parts = [];
const main = readFileSync(resolve(srcDir, 'styles.css'), 'utf8').replace(
  /^@import ['"]\.\/(styles-[\w-]+\.css)['"];\s*/gm,
  (_, name) => {
    if (name === 'styles-tokens.css') return readFileSync(resolve(srcDir, name), 'utf8') + '\n';
    parts.push({ name, css: readFileSync(resolve(srcDir, name), 'utf8') });
    return '';
  },
);

// The source marks the end of the tokens and the start of the scoped base selector.
const globalBase = main.indexOf('/* @juice-global-base */');
const scopedBase = main.indexOf('/* @juice-scoped-base */');
if (globalBase < 0 || scopedBase <= globalBase) throw new Error('Missing Juice CSS entry-point markers');

const tokens = main.slice(0, globalBase).trimEnd();
const components = parts.map(({ name, css }) => `/* ── ${name} ── */\n${css}`).join('\n\n').trimEnd();
const scopedBody = `${main.slice(scopedBase).trimEnd()}\n\n${components}`;
const bridge = readFileSync(resolve(srcDir, 'bridge.css'), 'utf8').trimEnd();
const TAILWIND_HEADER = `/**
 * @tokenroll/juice/tailwind.css — Tailwind v4 + shadcn/ui entry.
 *
 *   @import "tailwindcss";
 *   @import "@tokenroll/juice/tailwind.css";
 *
 * Juice tokens and the shadcn variable bridge sit in @layer theme; component styles sit in
 * @layer components. Host utilities override Juice without specificity wars, and Juice never
 * restyles the host's html/body.
 */`;
const bundles = {
  'styles.css': `${main.trimEnd()}\n\n${components}\n`,
  'tokens.css': `${tokens}\n`,
  'scoped.css': `${tokens}\n\n${scopedBody}\n`,
  'layered.css': `${tokens}\n\n@layer components {\n${scopedBody}\n}\n`,
  'bridge.css': `${bridge}\n`,
  // Tailwind v4 / shadcn: one import after `@import "tailwindcss";`. Tokens + host bridge live in
  // the low-priority theme layer, component rules in the components layer, so utilities always win
  // and nothing touches the host's html/body font or colour.
  'tailwind.css': `${TAILWIND_HEADER}\n@layer theme {\n${tokens}\n\n${bridge}\n}\n\n@layer components {\n${scopedBody}\n}\n`,
};

const packages = process.argv[2] ? [process.argv[2]] : ['juice', 'vue'];
for (const pkg of packages) {
  if (!['juice', 'vue'].includes(pkg)) throw new Error('Unknown package ' + pkg);
  const dir = resolve(root, 'packages', pkg, 'dist');
  mkdirSync(dir, { recursive: true });
  cpSync(resolve(root, 'packages/juice/assets'), dir, { recursive: true });
  cpSync(resolve(root, 'design/tokens.json'), resolve(dir, 'tokens.json'));
  for (const [name, css] of Object.entries(bundles)) writeFileSync(resolve(dir, name), css);
  emitBrowserEntries({ dir, vue: pkg === 'vue', main, tokens, parts });
}

console.log(`Bundled ${Object.keys(bundles).join(', ')} for ${packages.join(', ')}`);
