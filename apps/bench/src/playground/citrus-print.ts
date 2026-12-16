import type { Accent } from '../palette.ts';

// The poster has its own inks. The control beneath it keeps the product palette.
const inks = {
  juice: ['#ff6321', '#ce3412', '#ff9b48'],
  cobalt: ['#416bff', '#20249c', '#86b5ff'],
  lime: ['#75ce43', '#14572a', '#bde457'],
  berry: ['#ff4275', '#ae1545', '#ff9c91'],
} as const;
const black = '#171919';
const paper = '#fff9e8';
const blue = '#25bac5';
const turn = Math.PI * 2;
type Brush = CanvasRenderingContext2D;

// A regular screen, with tone coming from the diameter of each ink dot.
// Clip in the caller so the screen can run continuously across the fruit.
function screen(
  c: Brush,
  color: string,
  spacing: number,
  radius: number,
  tint: (x: number, y: number) => number,
) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = -radius; i <= radius; i += spacing) {
    for (let j = -radius; j <= radius; j += spacing) {
      const x = i * 0.94 - j * 0.342;
      const y = i * 0.342 + j * 0.94;
      const r = Math.min(.72, tint(x, y)) * spacing;
      if (r < .28) continue;
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, turn);
    }
  }
  c.fill();
}

function disc(c: Brush, radius: number, color: string, x = 0, y = 0) {
  c.beginPath();
  c.arc(x, y, radius, 0, turn);
  c.fillStyle = color;
  c.fill();
}

function path(c: Brush, color: string, d: string) {
  const plate = new Path2D(d);
  c.fillStyle = color;
  c.fill(plate);
  return plate;
}

function leaf(c: Brush, dark: boolean) {
  const ink = dark ? blue : black;
  const cut = dark ? black : paper;
  c.save();
  c.translate(344, 99);
  const outline = path(c, ink, 'M0 3C18 -60 92 -99 191 -81C163 -23 93 25 0 3Z');
  c.save();
  c.clip(outline);
  c.translate(95, -47);
  screen(c, dark ? black : blue, 5, 108, (x, y) => (32 + x * .16 + y) / 108);
  c.restore();
  path(c, cut, 'M-5 8Q55 -46 160 -71Q67 -41 8 7Z');
  c.restore();
}

function slice(c: Brush, accent: Accent) {
  const [fruit, red, highlight] = inks[accent];
  c.save();
  c.translate(313, 196);
  c.rotate(-.39);
  c.scale(1, .86);
  // The edge of the peel is a separate pass, visible under the cut face.
  path(c, black, 'M-167 0V29A167 167 0 0 0 167 29V0Z');
  c.save();
  c.clip(new Path2D('M-167 0V22A167 167 0 0 0 167 22V0Z'));
  c.fillStyle = red;
  c.fillRect(-170, 0, 340, 196);
  screen(c, black, 5.5, 212, (x, y) => .32 - x / 395 + (y - 140) / 560);
  c.restore();
  disc(c, 168, fruit);
  screenPeel(c, red);
  disc(c, 156, paper);
  c.save();
  // Hand-spaced membranes give the segments slightly different shoulders.
  const cuts = [-.22, .51, 1.19, 1.84, 2.63, 3.26, 3.92, 4.62, 5.38, turn - .22];
  const flesh = new Path2D();
  for (let i = 1; i < cuts.length; i++) {
    const start = cuts[i - 1]!;
    const end = cuts[i]!;
    const angle = (end - start) / 2;
    const h = Math.sin(angle);
    const w = Math.cos(angle);
    const r = 140 + (i * 7 % 5);
    const wedge = new Path2D();
    const tip = 8 + i * 3 % 8;
    wedge.moveTo(tip, 0);
    wedge.quadraticCurveTo(tip + 3, -tip * h + 2, 40 * w, -40 * h + 3);
    wedge.lineTo((r - 11) * w, -(r - 11) * h + 3);
    wedge.quadraticCurveTo(r * w + 2, -r * h + 2, r * w + h * 13, -r * h + 15);
    wedge.quadraticCurveTo(r * 2 - r * w - h * 10, 1, r * w + h * 13, r * h - 15);
    wedge.quadraticCurveTo(r * w + 2, r * h - 2, (r - 12) * w, (r - 12) * h - 3);
    wedge.quadraticCurveTo(47 * w, 47 * h - (i % 3 + 2), tip, 0);
    wedge.closePath();
    const rotation = (start + angle) * 360 / turn;
    flesh.addPath(wedge, new DOMMatrix().rotate(rotation));
  }
  c.clip(flesh);
  c.fillStyle = fruit;
  c.fillRect(-160, -160, 320, 320);
  screen(c, red, 5.6, 156, (x, y) => (Math.hypot(x, y) + .56 * y - .48 * x - 68) / 218);
  screen(c, highlight, 5.6, 156, (x, y) => (x - y - 45) / 315);
  // Seeded pulp and flecks of bare paper stay registered through a resize.
  let seed = 37;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 1240; i++) {
    const a = random() * turn;
    const r = 26 + Math.sqrt(random()) * 117;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    c.beginPath();
    c.ellipse(x, y, .6 + random() ** 4 * 4.8, .45 + random() * 1.28, a + random() - .5, 0, turn);
    c.fillStyle = random() < .40 ? paper : random() < .5 ? highlight : red;
    c.fill();
  }
  c.restore();
  c.restore();
}

function screenPeel(c: Brush, color: string) {
  c.save();
  c.clip();
  screen(c, color, 4.6, 171, (x, y) => .27 + (y - x) / 720);
  c.restore();
}

function splash(c: Brush, dark: boolean, accent: Accent) {
  const ink = dark ? paper : black;
  const orange = inks[accent][0];
  path(c, ink, 'M99 144Q85 110 56 93Q49 89 45 96Q42 104 52 108Q78 121 99 144Z');
  path(c, ink, 'M120 129Q120 95 110 73Q105 60 96 67Q89 72 96 83Q112 103 120 129Z');
  path(c, ink, 'M91 166Q69 150 48 149Q38 147 38 155Q39 162 50 160Q72 159 91 166Z');
  path(c, orange, 'M514 225Q528 191 547 181C567 171 579 195 558 203Q535 209 514 225Z');
  path(c, orange, 'M526 243Q556 231 576 237C589 240 588 258 574 254Q554 247 526 243Z');
  disc(c, 5.2, orange, 581, 172);
  path(c, ink, 'M98 270Q98 305 131 307Q98 309 98 344Q95 309 64 307Q95 305 98 270Z');
  path(c, ink, 'M530 72Q530 100 555 101Q530 104 530 131Q528 104 504 101Q528 100 530 72Z');
}

export function printCitrus(canvas: HTMLCanvasElement, layer: 'slice' | 'splash' | 'shadow', dark: boolean, accent: Accent) {
  const c = canvas.getContext('2d');
  if (!c) return;
  // Three small transparent plates are rasterized once, not once per frame.
  const scale = Math.min(devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(620 * scale);
  canvas.height = Math.round(414 * scale);
  c.scale(scale, scale);
  if (layer === 'shadow') {
    c.translate(316, 388);
    c.beginPath();
    c.ellipse(0, 0, 146, 13, -.025, 0, turn);
    c.clip();
    screen(c, dark ? blue : black, 4.7, 150, (x, y) => .50 - Math.abs(x) / 400 - Math.abs(y) / 80);
  } else if (layer === 'splash') {
    splash(c, dark, accent);
  } else {
    leaf(c, dark);
    slice(c, accent);
  }
}
