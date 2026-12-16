// The Pen document is editable. CI and package consumers only need its JSON snapshot.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const jsonFile = join(root, 'design/tokens.json');
const cssFile = join(root, 'packages/juice/src/styles-tokens.css');
const timingFile = join(root, 'packages/juice/src/motion-tokens.ts');

function readPen() {
  const temp = mkdtempSync(join(tmpdir(), 'juice-pen-'));
  try {
    const command = { description: 'Read Juice variables', input: 'Print("JUICE_VARIABLES " + JSON.stringify(GetVariables()))' };
    const output = execFileSync('pen', [
      'interactive', '--in', join(root, 'design/Juice.lib.pen'), '--out', join(temp, 'preview.pen'),
    ], { encoding: 'utf8', timeout: 120000, maxBuffer: 2 ** 22, input: 'execute(' + JSON.stringify(command) + ')\nexit()\n' });
    const line = output.split('\n').find(s => s.startsWith('JUICE_VARIABLES '));
    if (!line) throw new Error('Pen did not return its variables');
    return JSON.parse(line.slice('JUICE_VARIABLES '.length));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const data = process.argv.includes('--pen') ? readPen() : JSON.parse(readFileSync(jsonFile, 'utf8'));
const { variables, themes } = data;
const names = Object.keys(variables);
const group = prefix => names.filter(key => key.startsWith(prefix + '/')).map(key => key.slice(prefix.length + 1));

function resolve(key, axes = {}, path = []) {
  const entry = variables[key];
  if (!entry || path.includes(key)) throw new Error('Invalid token reference ' + [...path, key].join(' → '));
  const selected = { mode: 'light', device: 'web', motion: 'full', ...axes };
  const match = row => Object.entries(row.theme).every(([k, v]) => selected[k] === v);
  const source = Array.isArray(entry.value) ? entry.value.find(match)?.value : entry.value;
  const value = typeof source === 'string' && source.startsWith('$') ? resolve(source.slice(1), axes, [...path, key]) : source;
  if (entry.type === 'number' ? !Number.isFinite(value) :
      entry.type === 'color' ? !/^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(value) : typeof value !== 'string') {
    throw new Error('Invalid value for ' + key + ' in ' + JSON.stringify(selected));
  }
  return value;
}

function linearRgb(hex) {
  const channels = hex.slice(1, 7).match(/../g).map(n => Number.parseInt(n, 16) / 255);
  return channels.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
}

function luminance(hex) {
  if (hex.length !== 7) throw new Error('Contrast pairs need opaque values: ' + hex);
  const [r, g, b] = linearRgb(hex);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

// The Pen samples are sRGB. At runtime a host can replace both endpoints
// of the neutral ramp, so preserve each sample's relative OKLab lightness.
function lightness(hex) {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
}

function checkContrast(mode, text, surface) {
  const a = luminance(resolve('color/' + text, { mode }));
  const b = luminance(resolve('color/' + surface, { mode }));
  if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5) {
    throw new Error([mode, text, surface].join(' / ') + ' falls below 4.5:1');
  }
}

for (const mode of themes.mode) {
  for (const device of themes.device) {
    for (const motion of themes.motion) {
      for (const key of names) resolve(key, { mode, device, motion });
    }
  }
  for (const text of ['text/primary', 'text/body', 'text/secondary', 'text/placeholder', 'accent/text']) {
    for (const surface of ['page', 'card', 'canvas', 'raised', 'track']) checkContrast(mode, text, 'surface/' + surface);
    checkContrast(mode, text, 'material/well');
  }
  for (const role of ['accent', 'success', 'danger', 'warning', 'info']) {
    checkContrast(mode, role + '/text', role + '/subtle');
    checkContrast(mode, role + '/foreground', role + '/base');
  }
  for (const role of ['contrast', 'positive']) checkContrast(mode, 'block/on-' + role, 'block/' + role);
  checkContrast(mode, 'block/on-action', 'accent/foreground');
  for (const ink of ['primary', 'secondary']) checkContrast(mode, 'text/' + ink, 'block/notice');
}
const cardInset = resolve('component/card/inset');
if (resolve('component/card/radius') - cardInset !== resolve('component/card/inner') ||
    resolve('component/card/radius') !== resolve('radius/outer') ||
    resolve('space/' + cardInset) !== cardInset) {
  throw new Error('Card radii and padding must follow the outer radius and spacing scale');
}

// Keep established CSS names and rem sizing. Local card ramps and custom theme
// colors are derived from --fill-on / --fill-slab at runtime in styles.css.
const lines = ['/* Derived from design/tokens.json by pnpm tokens:build. */'];
const emit = (key, value) => lines.push('  --juice-' + key + ': ' + value + ';');
const rem = px => px / 16 + 'rem';

function deviceDefaults(device) {
  for (const key of group('layout')) {
    const n = resolve('layout/' + key, { device });
    emit(key, key === 'field-size' ? (device === 'web' ? rem(n) : 'max(1rem, ' + n + 'px)') : n + 'px');
  }
  // Compact actions keep room for the adjoining label. A segmented control
  // includes the rail in its desktop height, with full touch targets on mobile.
  emit('compact-height', 'calc(var(--juice-target-min) - ' + resolve('space/8') + 'px)');
  emit('segment-height', device === 'web' ? 'calc(var(--juice-control-height) - ' + cardInset + 'px)' : 'var(--juice-target-min)');
  for (const key of ['title', 'value', 'page']) emit('size-' + key, rem(resolve('type/' + key + '/size', { device })));
}

function colors(mode) {
  const color = (name, key) => emit(name, resolve('color/' + key, { mode }).toLowerCase());
  for (const k of ['page', 'canvas', 'card', 'raised', 'recessed']) color(k === 'page' ? 'bg' : k, 'surface/' + k);
  color('ink', 'text/primary');
  for (const k of ['hover', 'pressed']) color('action-' + k, 'action/' + k);
  for (const k of group('color/block')) color(k, 'block/' + k);
  for (const [role, prop] of Object.entries({accent: 'signal', success: 'ok', warning: 'warn', danger: 'danger', info: 'info'})) {
    color(prop, role + '/base');
    color('on-' + prop, role + '/foreground');
    color(prop + '-ink', role + '/text');
    color(prop + '-tint', role + '/subtle');
  }
}

function ramp(mode) {
  for (const k of group('color/shadow')) emit('shadow-' + k, resolve('color/shadow/' + k, { mode }).toLowerCase());
  for (const k of group('color/material')) emit(k, resolve('color/material/' + k, { mode }).toLowerCase());
  const tone = key => lightness(resolve('color/' + key, { mode }));
  const card = tone('surface/card');
  const ink = tone('text/primary');
  for (const [role, key] of Object.entries({
    soft: 'text/body', mute: 'text/secondary', faint: 'text/placeholder',
    w4: 'surface/hover', w6: 'surface/track', w12: 'surface/pressed', w20: 'surface/divider',
    'scroll-thumb': 'scrollbar/thumb', 'scroll-active': 'scrollbar/active',
  })) {
    const fraction = (tone(key) - card) / (ink - card);
    if (!(fraction > 0 && fraction < 1)) throw new Error('Invalid ramp position for ' + key);
    emit(role + '-stop', Math.round(fraction * 200) / 2 + '%');
  }
  const border = resolve('color/surface/border', { mode });
  if (border.length !== 9) throw new Error('The surface border must carry its opacity');
  emit('edge-stop', Math.round(Number.parseInt(border.slice(7), 16) * 100 / 255) + '%');
}

lines.push(':root {');
deviceDefaults('web');
lines.push('}', '@media (pointer: coarse), (max-width: 600px) {', '  :root {');
const pos = lines.length;
deviceDefaults('mobile');
for (let i = pos; i < lines.length; i++) lines[i] = '  ' + lines[i];
lines.push('  }', '}');
for (const device of themes.device) {
  lines.push('[data-juice-device="' + device + '"] {');
  deviceDefaults(device);
  lines.push('}');
}

// Sample the same damped spring as Motion, starting at rest. CSS linear()
// interpolates between equally spaced samples. End at exactly the resting size.
function reboundCurve() {
  const mass = resolve('motion/spring/mass');
  const decay = resolve('motion/spring/damping') / (2 * mass);
  const frequency2 = resolve('motion/spring/stiffness') / mass - decay ** 2;
  const duration = resolve('motion/duration/return');
  if (!(mass > 0 && decay > 0 && frequency2 > 0 && duration > 0)) {
    throw new Error('Bounce requires an underdamped spring and a positive return duration');
  }
  const frequency = Math.sqrt(frequency2);
  const steps = Math.ceil(duration / 22);
  const samples = Array.from({ length: steps }, (_, i) => {
    const t = duration * i / steps / 1000;
    const displacement = Math.cos(frequency * t) + decay / frequency * Math.sin(frequency * t);
    return Number((1 - Math.exp(-decay * t) * displacement).toFixed(3));
  });
  return 'linear(' + [...samples, 1].join(', ') + ')';
}

lines.push(':root, .juice-root {');
colors('light');
ramp('light');
emit('font-ui', '"' + resolve('font/ui') + '", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "' + resolve('font/cjk') + '", "Noto Sans CJK SC", sans-serif');
emit('font-mono', '"' + resolve('font/mono') + '", "SF Mono", SFMono-Regular, ui-monospace, Menlo, monospace');
for (const key of group('space')) emit('space-' + key, resolve('space/' + key) + 'px');
for (const key of group('stroke')) emit(key, resolve('stroke/' + key) + 'px');
emit('r-outer', resolve('radius/outer') + 'px');
emit('r-pill', resolve('radius/pill') + 'px');
emit('pad-outer', 'var(--juice-space-' + cardInset + ')');
for (const key of group('elevation')) emit(key.replace('/', '-'), resolve('elevation/' + key) + 'px');
emit('slant', resolve('shape/slant') + 'deg');
for (const key of group('motion/easing')) emit('ease-' + key, resolve('motion/easing/' + key));
emit('ease-rebound', reboundCurve());
lines.push('}', '.dark, [data-theme="dark"], .juice-root[data-theme="dark"] {');
colors('dark');
lines.push('}', '.dark, [data-theme="dark"], .juice-root[data-theme="dark"],',
  '[data-fill="dark"]:not(.juice-root) {');
ramp('dark');
// Solid changes only the card surfaces. A standalone control on a light
// page still needs the light ramp, as does an inner light provider.
lines.push('}', '@scope (.juice-root[data-tone="solid"]) to (.juice-root) {', '  .j-slab, .j-island {');
const solidStart = lines.length;
ramp('dark');
for (let i = solidStart; i < lines.length; i++) lines[i] = '  ' + lines[i];
lines.push('  }');
// Rebind the inner radii where a product sets only the outside corner.
lines.push('}', ':root, .juice-root, [data-juice-scope] {');
emit('r-inner', 'max(0px, calc(var(--juice-r-outer) - var(--juice-pad-outer)))');
for (const key of ['inner-card', 'control', 'sm']) {
  const delta = resolve('radius/outer') - resolve('radius/' + key);
  emit('r-' + key, 'max(0px, calc(var(--juice-r-outer) - ' + delta + 'px))');
}
lines.push('}', ':root, .juice-root, [data-juice-device], [data-juice-scope] {');
for (const key of group('type').filter(k => k.endsWith('/size'))) {
  const role = key.split('/')[0];
  const n = resolve('type/' + key);
  const sz = ['title', 'page', 'value'].includes(role) ? 'var(--juice-size-' + role + ')' : rem(n);
  const font = role === 'code' ? 'mono' : 'ui';
  const r = k => resolve('type/' + role + '/' + k);
  emit('type-' + role, r('weight') + ' ' + sz + '/' + r('line') + ' var(--juice-font-' + font + ')');
  emit('tracking-' + role, Number((r('tracking') / n).toFixed(4)) + 'em');
}

// Content roles select an existing type recipe. Keeping the CSS references
// live lets a device boundary resize a value and a dark slab remap its ink.
const contentInk = new Map([
  ['$color/text/primary', '--fill-on'],
  ['$color/text/body', '--juice-soft'],
  ['$color/text/secondary', '--juice-mute'],
  ['$color/accent/text', '--juice-signal-ink'],
]);
const inkBindings = [];
for (const path of group('content')) {
  const [role, part] = path.split('/');
  const key = 'content/' + path;
  const { type, value } = variables[key];
  if (!/^[a-z-]+\/(type|ink|active-ink|marker-ink)$/.test(path)) throw new Error('Unknown content token ' + key);
  if (part === 'type') {
    if (type !== 'string' || !variables['type/' + value + '/size']) throw new Error('Unknown type role in ' + key);
    emit('content-' + role + '-font', 'var(--juice-type-' + value + ')');
    emit('content-' + role + '-tracking', 'var(--juice-tracking-' + value + ')');
  } else {
    if (type !== 'color' || !contentInk.has(value) || !variables['content/' + role + '/type']) {
      throw new Error('Expected a semantic ink alias and a type role for ' + key);
    }
    inkBindings.push(['content-' + role + '-' + part, 'var(' + contentInk.get(value) + ')']);
  }
}
lines.push('}', ':where(:root, .juice-root, [data-juice-scope], .j-slab, .j-island, .j-floating-pop, .dark, [data-theme], [data-fill]) {');
for (const [key, value] of inkBindings) emit(key, value);
lines.push('}', ':root, .juice-root, [data-juice-device] {');

function motionDurations(motion) {
  for (const k of group('motion/duration')) emit('duration-' + k, resolve('motion/duration/' + k, { motion }) + 'ms');
  emit('press-scale', resolve('motion/distance/press-scale', { motion }));
  emit('lift', resolve('motion/distance/lift', { motion }) + 'px');
}
motionDurations('full');
emit('turn', resolve('motion/distance/turn') + 'deg');
lines.push('}', '@media (prefers-reduced-motion: reduce) {','  :root, .juice-root, [data-juice-device] {');
const reducedStart = lines.length;
motionDurations('reduced');
for (let i = reducedStart; i < lines.length; i++) lines[i] = '  ' + lines[i];
lines.push('  }', '}', '');
const css = lines.join('\n');
const timings = { press: 'enter', expand: 'disclose', collapse: 'collapse', shift: 'enter', swap: 'enter', paint: 'paint' };
const enter = resolve('motion/easing/enter').match(/^cubic-bezier\((.+)\)$/)?.[1].split(',').map(Number);
if (enter?.length !== 4 || !enter.every(Number.isFinite)) throw new Error('Expected a cubic-bezier entrance curve');
const timing = [
  '// Shared by the DOM, React and Vue. Derived by pnpm tokens:build.',
  `export const juiceEase = [${enter.join(', ')}] as const;`,
  'export const juiceTiming = {',
  ...Object.entries(timings).map(([name, easing]) =>
    `  ${name}: { duration: ${resolve('motion/duration/' + name)}, easing: '${resolve('motion/easing/' + easing)}' },`),
  `  pressScale: ${resolve('motion/distance/press-scale')},`,
  `  minPress: ${resolve('motion/duration/min-press')},`,
  '} as const;',
  '',
  'export const juiceBounce = {',
  "  type: 'spring',",
  ...group('motion/spring').map(k => `  ${k}: ${resolve('motion/spring/' + k)},`),
  '} as const;',
  '',
].join('\n');
if (process.argv.includes('--check')) {
  if (process.argv.includes('--pen') && !isDeepStrictEqual(data, JSON.parse(readFileSync(jsonFile, 'utf8')))) {
    throw new Error('The Pen library changed. Run pnpm tokens:import.');
  }
  if (readFileSync(cssFile, 'utf8') !== css || readFileSync(timingFile, 'utf8') !== timing) {
    throw new Error('Style variables changed. Run pnpm tokens:build.');
  }
} else {
  if (process.argv.includes('--pen')) writeFileSync(jsonFile, JSON.stringify(data, null, 2) + '\n');
  writeFileSync(cssFile, css);
  writeFileSync(timingFile, timing);
}
console.log('Juice · ' + names.length + ' variables · ' + Object.values(themes).reduce((n, v) => n * v.length, 1) + ' theme combinations');
