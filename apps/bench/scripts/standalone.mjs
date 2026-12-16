// A portable review build. Use the same entry, styles and examples as the site,
// with no dev server, fetch requests or dynamic module loads on file:// URLs.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const app = new URL('../', import.meta.url);
const root = new URL('../../', app);
const destination = new URL('.tmp/juice-ui/', root);
const asset = (name) => readFileSync(new URL('public/' + name, app)).toString('base64');
const result = await build({
  root: fileURLToPath(app),
  base: './',
  publicDir: false,
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: 1_000_000,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});

const outputs = [result].flat().flatMap(({ output }) => output);
const entry = outputs.find((item) => item.type === 'chunk' && item.isEntry);
const sheet = outputs.find((item) => item.fileName.endsWith('.css'));
const page = outputs.find((item) => item.fileName === 'index.html');
assert(entry && sheet && page, 'The offline playground needs a single JS entry, stylesheet and HTML page.');
assert.equal(outputs.length, 3, 'A new asset needs to be inlined before this build can run offline.');

// Links to the public example indexes should download those exact bytes even
// when the file is opened from a different directory on another computer.
function linkDownloads(files) {
  document.addEventListener('click', (event) => {
    const href = event.target.closest?.('a')?.getAttribute('href');
    if (!Object.hasOwn(files, href)) return;
    event.preventDefault();
    const bytes = Uint8Array.from(atob(files[href]), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: href.endsWith('.json') ? 'application/json' : 'text/plain' });
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(blob);
    anchor.download = href.slice(1);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 3000);
  });
}
const files = Object.fromEntries(
  ['patterns.json', 'components.json', 'tokens.json', 'llms.txt'].map((name) => ['/' + name, asset(name)]),
);
const licenses = ['Inter', 'JetBrainsMono']
  .map((name) => readFileSync(new URL('packages/juice/assets/fonts/' + name + '-LICENSE.txt', root), 'utf8'))
  .join('\n');
const moduleTag = (code) => '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
const html = page.source
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + sheet.source + '</style>')
  .replace('href="/favicon.svg"', 'href="data:image/svg+xml;base64,' + asset('favicon.svg') + '"')
  .replace('</body>', () =>
    [
      moduleTag(entry.code),
      moduleTag('(' + linkDownloads.toString() + ')(' + JSON.stringify(files) + ');'),
      '<!-- ' + licenses.replaceAll('--', '—') + ' -->',
      '</body>',
    ].join('\n'),
  );
assert(html.includes('<script type="module">') && html.includes(sheet.source));
assert(!html.includes(entry.fileName) && !html.includes(sheet.fileName));
mkdirSync(destination, { recursive: true });
const target = new URL('Juice-UI.html', destination);
writeFileSync(target, html);
console.log('Offline playground written to', fileURLToPath(target));
