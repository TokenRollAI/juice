import type { JuiceSpring } from '@tokenroll/juice';
import { presets, springFor, type Tuning } from './recipes.ts';
import { getAccentSpec, type Accent } from '../palette.ts';

const { cos, sin, exp } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function ease(x: number, from: number, to: number) {
  const t = Math.max(0, Math.min((x - from) / (to - from), 1));
  return t * t * (3 - 2 * t);
}

// The free spring in the illustration can overshoot. The actual segmented
// control uses Juice's bounded indicator for these same settings.
function springResponse({ stiffness, damping, mass }: JuiceSpring) {
  const decay = damping / (2 * mass);
  const square = stiffness / mass - decay * decay;
  if (square < 0) {
    const offset = Math.sqrt(-square);
    return (t: number) => 1 - exp(-decay * t) * (Math.cosh(offset * t) + (decay / offset) * Math.sinh(offset * t));
  }
  const frequency = Math.sqrt(square);
  if (!frequency) return (t: number) => 1 - (1 + decay * t) * exp(-decay * t);
  return (t: number) => 1 - exp(-decay * t) * (cos(frequency * t) + (decay / frequency) * sin(frequency * t));
}

// Sample shared values once per column. At high pixel densities it is
// considerably cheaper than evaluating the spring once per strand.
class Slice {
  x = 0;
  y = 0;
  z = 0;
  dx = 0;
  dy = 0;
  depth = 0;
  bend = 0;
  ripple = 0;
  sway = 0;
  targetX = 0;
  targetY = 0;
  value = Number.NaN;
}

export function createWave(canvas: HTMLCanvasElement, track: HTMLElement) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const mist = document.createElement('canvas');
  const halo = mist.getContext('2d');
  if (!ctx || !halo) return null;

  return animate(canvas, track, ctx, halo);
}

function animate(
  canvas: HTMLCanvasElement,
  track: HTMLElement,
  c: CanvasRenderingContext2D,
  halo: CanvasRenderingContext2D,
) {
  let width = 0,
    height = 0,
    top = 0,
    left = 0,
    length = 0,
    bottom = 0;
  let clock = 0,
    elapsed = 4,
    last = 0,
    frame = 0;
  let running = false,
    visible = true;
  let spring: JuiceSpring, sample: ReturnType<typeof springResponse>;
  let preset = -1;
  let rate = 1,
    targetRate = 1;
  let hold = 0;
  let still = false;
  let gather = 0,
    dock = 0,
    quality = 1,
    slowFrames = 0;
  const mist = halo.canvas;
  const slices: Slice[] = [];
  let color = '',
    gold = '';
  const pointer = { x: 0.65, y: 0.44, power: 0, target: 0, aimX: 0.65, aimY: 0.44 };
  // Match the current toolbar border, including after a font or size change.
  let corner = 0;
  let breadth = Number.NaN;
  let entry = 0,
    snap = 0,
    glide = 0,
    glint = 0.23;
  const pulses: { x: number; amplitude: number; age: number }[] = [];
  const bloom = document.createElement('canvas').getContext('2d');

  function resizeBuffer() {
    // Keep the backing buffer proportional to the measured rendering budget.
    const scale = Math.min(window.devicePixelRatio, 2, Math.sqrt((1_400_000 * quality) / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }
  function measure() {
    const box = canvas.getBoundingClientRect(),
      control = track.getBoundingClientRect();
    width = box.width;
    height = box.height;
    top = control.top - box.top;
    bottom = control.bottom - box.top;
    left = control.left - box.left;
    length = control.width;
    corner = parseFloat(getComputedStyle(track).borderTopLeftRadius) + 1;
    if (!width || !height) return;
    mist.width = Math.ceil(width / 11);
    mist.height = Math.ceil(height / 11);
    if (bloom) {
      bloom.canvas.width = mist.width;
      bloom.canvas.height = mist.height;
    }
    slices.length = 0;
    for (let i = 0; i <= Math.ceil(width / 4); i++) slices.push(new Slice());
    resizeBuffer();
    if (spring) draw();
  }

  function draw(dt = 0) {
    if (!width || !height) return;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = '#0d0d0c';
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'lighter';

    // Sample geometry in spring time. Changing speed scales both the sweep
    // and the marks on its time axis, without accelerating the physics twice.
    const blend = 1 - exp(-dt * 16);
    const release = ease(elapsed, 2.58, 3.32);
    const enter = Math.max(gather, ease(elapsed, 0, 0.48));
    gather = mix(gather, elapsed < 2.58 ? enter : 1 - release, 1 - exp(-dt * 24));
    dock = mix(dock, ease(elapsed, 1.72, 2.22), 1 - exp(-dt * 22));
    const travel = ease(elapsed, 0.37, 1.57);
    const x0 = Math.max(left, width * 0.09);
    const x1 = Math.min(width - 32, left + length);
    const low = top * 0.7,
      rise = top * 0.39;

    const count = width < 500 ? 84 : 136;
    const strands = Math.round(count * quality);
    const steps = slices.length - 1;
    // A glint precedes the unfurling fibres, then joins the ambient sweep.
    const opened = ease(entry, 0, 1.48);

    let hover = 0,
      previousX = 0;
    const twist = clock * 0.7;
    const time = 1.836 + 0.2 * sin(clock * 0.86) - 0.13 * sin(clock * 1.46);
    const profile = presets[preset]!.kind;
    const shapeBlend = Number.isNaN(breadth) ? 1 : 1 - exp(-dt * 5);
    snap = mix(snap, profile === 'snappy' ? 1 : 0, shapeBlend);
    glide = mix(glide, profile === 'fluid' ? 1 : 0, shapeBlend);
    const gap = Math.min(32, top * 0.12);
    const amplitude = (top - gap * 2) / 1080;
    const q = Math.sqrt(spring.stiffness * spring.mass) / spring.damping;
    // The same damping ratio that governs the overshoot sets the breadth
    // of the moving silk, so changing a preset leaves a visible difference.
    const targetBreadth = 0.68 + (q - 0.5) * 1.02;
    breadth = Number.isNaN(breadth) ? targetBreadth : mix(breadth, targetBreadth, blend);

    // A cross-section of the same rotating ribbon as the opening shot.
    // Share its basis between filaments, then project each point by depth.
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        u = (t - 0.5) * 2.5;
      const f = 4.08 * u - time * 1.94 + 0.26 * cos(4 * u + time) + 0.5;
      const a = 5.3 * u + 2.65 * time + 0.72 * cos(2.75 * u - time * 1.31) + 0.56 * sin(twist);
      const open = 0.13 + 0.87 * ease(entry, t * 0.59, 0.95 + 0.59 * t);
      const ribbonRadius = 430 * breadth * open * (0.88 + 0.17 * sin(2 * time + u * 4.8));
      const s = slices[i]!;
      s.x = 1160 * u + 120 * sin(2.96 * u + time * 1.5);
      s.z = 217 * cos(3 * u - time * 1.91);
      // Pointer coordinates are in screen space. Project the center strand
      // first, then locate the two samples on either side of the fingertip.
      const x = 0.5 + (1750 * s.x) / (1920 * (1750 - s.z));
      if (i && previousX <= pointer.x && x > pointer.x)
        hover = (i - 1 + (pointer.x - previousX) / (x - previousX)) / steps;
      previousX = x;
      const drift = pointer.power * exp(-30 * (x - pointer.x) ** 2);
      let ripple = 0;
      for (const pulse of pulses) {
        const front = Math.abs(x - pulse.x) - pulse.age * 0.8;
        const envelope = ease(pulse.age, 0, 0.08) * exp(-front * front * 58 - 3.95 * pulse.age);
        ripple += pulse.amplitude * sin(front * 29) * envelope;
      }
      // A tight step, a long arc and the film's two-fold rebound. Blend the
      // centerlines in space so retargeting doesn't pop the silhouette.
      const rebound = 256 * sin(f) + 74 * sin(1.95 * f + 0.86 + time * 0.58) - 186 * u;
      const step = -228 * Math.tanh(7 * (u - 0.22 - 0.08 * sin(twist))) + 45 * sin(8 * u - clock * 1.5);
      const arc = -304 * sin(2.98 * u - 0.44 + 0.43 * sin(twist));
      const turn = a + glide * (1.65 - 2.35 * u) + snap * (0.72 + 0.58 * sin(clock));
      s.y = rebound * (1 - glide - snap) + glide * arc + snap * step + (368 * drift * (pointer.y - 0.5) + ripple);
      s.dx = ribbonRadius * 0.305 * sin(3.5 * u - 2.3 * time);
      s.dy = ribbonRadius * cos(turn);
      s.bend = 99 * open * sin(6 * u + time * 1.55);
      s.ripple = 16 * sin(u * 9.47 + time * 1.83);
      s.depth = ribbonRadius * sin(turn);
      s.sway = 16 * cos(u * 9.47 + time * 1.83);
      const response = sample(t * 0.5);
      s.value = Number.isNaN(s.value) ? response : mix(s.value, response, blend);
      s.targetX = mix(mix(x0, x1, t), left - 1 + corner + (length + 2 - 2 * corner) * t, dock);
      s.targetY = mix(low - rise * s.value, top - 1, dock);
    }

    // Compress only the outer folds. A literal clip produces a visible
    // crease across the top when a pointer lifts the wave.
    function project(y: number) {
      return top * 0.5 + (amplitude * y) / Math.sqrt(1 + (y / 650) ** 2);
    }

    function thread(v: number, progress: number, paint = c) {
      paint.beginPath();
      const ripple = cos(v * 9.85),
        sway = sin(v * 9.85);
      for (let i = 0; i <= steps; i += paint === halo ? 6 : 1) {
        const p = slices[i]!;
        const scale = 1750 / (1750 - p.z - v * p.depth);
        const x = width * (0.5 + (scale * (p.x + p.dx * v)) / 1920);
        const y3 = p.y + v * (p.dy + p.bend * v + p.sway * sway - p.ripple * ripple);
        const y = project(scale * y3);
        const px = mix(x, p.targetX, progress),
          py = mix(y, p.targetY, progress);
        paint.lineTo(px, py);
        if (v === 0 && i === head) {
          headX = px;
          headY = py;
        } else if (v === 0 && i === head + 1) {
          headX = mix(headX, px, cursor - head);
          headY = mix(headY, py, cursor - head);
        }
      }
    }
    // Release the spark where the finger left it. Mixing two independent
    // playheads would jump when the ambient loop wrapped during a drag.
    if (pointer.target) glint = mix(glint, hover, 1 - exp(-dt * 14));
    const showing = elapsed < 3.1;
    const u = showing ? travel : glint;
    const cursor = steps * Math.max(0, Math.min(1, u));
    const head = Math.floor(cursor);
    let headX = 0,
      headY = 0;
    // On release, re-illuminate the strands in place. Pulling them back
    // out of the toolbar would create a detached second wave.
    const folding = elapsed < 2.3 ? gather : 0;
    const density = (1 - gather) ** 1.5 * mix(0.25, 1, opened);
    const residual = gather * (0.28 + 0.58 * dock);
    const ambient = 1 - gather + residual;

    // Two radii at 1/11 scale give the silk a soft bloom without filtering
    // the full retina canvas. These paths follow the animated geometry.
    halo.clearRect(0, 0, width, height);
    halo.setTransform(mist.width / width, 0, 0, mist.height / height, 0, 0);
    halo.globalCompositeOperation = 'lighter';
    halo.strokeStyle = color;
    halo.lineWidth = top * 0.215;
    halo.globalAlpha = 0.047;
    for (let j = -6; j <= 6; j++) {
      thread(j / 6, 0, halo);
      halo.stroke();
    }
    halo.lineWidth = Math.max(14, top * 0.063);
    halo.globalAlpha = 0.13;
    for (let j = -3; j <= 3; j++) {
      thread(j / 7, 0, halo);
      halo.stroke();
    }
    c.globalAlpha = 0.56 * ambient;
    if (bloom && 'filter' in bloom) {
      bloom.clearRect(0, 0, mist.width, mist.height);
      bloom.filter = 'blur(1.55px)';
      bloom.drawImage(mist, 0, 0);
      c.drawImage(bloom.canvas, 0, 0, width, height);
    } else {
      c.drawImage(mist, 0, 0, width, height);
    }

    // Slightly offset the strands as they converge. Retain a subdued
    // second fold to carry the movement behind the spring response.
    for (let j = 0; j < strands; j++) {
      const v = ((j + 0.5) * 2) / strands - 1;
      const light = (0.5 + 0.5 * cos(v * 16 - clock * 1.32)) ** 3;
      const focus = 0.35 + 0.65 * (1 - v * v);
      const echo = j % 3 === 1;
      const power = echo ? density + residual * 2.15 : density;
      if (power < 0.005) continue;
      thread(v, echo ? 0 : folding * (1 - v * v * 0.12));
      c.strokeStyle = j % 6 === 0 ? gold : color;
      c.globalAlpha = Math.min(1, ((0.179 + 0.22 * light + 0.35 * sin(j * 135.47) ** 8) * power * focus) / quality);
      c.lineWidth = j % 17 === 0 ? 1.24 : 0.78;
      c.stroke();
    }

    // A continuous bright band threads through the two crests. Light
    // moves through its filaments at a different pace from the large folds.
    const lightX = width * mix(0.32 + 0.29 * opened + 0.235 * sin(clock * 1.28), pointer.x, pointer.power);
    const light = c.createLinearGradient(lightX - width * 0.34, 0, lightX + width * 0.34, 0);
    light.addColorStop(0, color + '14');
    light.addColorStop(0.28, color + '8f');
    light.addColorStop(0.5, gold);
    light.addColorStop(0.78, color + '88');
    light.addColorStop(1, color + '14');
    c.strokeStyle = light;
    for (let i = -9; i <= 9; i++) {
      thread(i * 0.01, folding);
      c.lineWidth = 1.42;
      c.globalAlpha = (0.21 - 0.014 * Math.abs(i)) * (1 - 0.956 * gather) * mix(0.47, 1, opened);
      c.stroke();
    }

    if (density > 0.04 && quality > 0.6) {
      c.beginPath();
      for (let i = 0; i < steps * 5; i++) {
        const p = slices[i % steps]!;
        const v = sin(i * 53.13);
        const z = 1750 / (1750 - p.z - v * p.depth);
        const x = width * (0.5 + (z * (p.x + v * p.dx)) / 1920);
        const y = project(z * (p.y + v * p.dy + p.bend * v * v));
        const size = 0.4 + 0.68 * (0.5 + 0.5 * sin(clock * 3.9 + i)) ** 3;
        c.rect(x, y + 22 * sin(128 * i), size, size);
      }
      c.globalAlpha = density * 0.55;
      c.fillStyle = gold;
      c.fill();
    }

    const chart = ease(gather, 0.66, 0.99) * (1 - ease(dock, 0, 0.22));
    if (chart > 0) drawScale(x0, x1, low, rise, chart);

    // The sharp leading strand stays on the toolbar while the surrounding
    // filaments open up behind it. Fade to the free-moving core afterwards.
    const reveal = ease(elapsed, 2.65, 3.02);
    const trace = showing && elapsed > 2.18 ? 1 : folding;
    thread(0, trace);
    if (chart > 0 && headX > x0) {
      // Illuminate the portion already traversed. The rest stays visible
      // for a direct comparison when retargeting another preset mid-sweep.
      const beam = c.createLinearGradient(headX - 62, 0, headX + 8, 0);
      beam.addColorStop(0, gold);
      beam.addColorStop(0.84, '#fff2cd');
      beam.addColorStop(1, gold + '78');
      c.strokeStyle = beam;
    } else c.strokeStyle = gold;
    c.lineWidth = 1.7;
    c.globalAlpha = showing ? (0.36 + 0.6 * trace) * (1 - reveal) : 0.36 * ease(elapsed, 3.1, 3.33);
    c.stroke();
    const dot = showing
      ? ease(elapsed, 0.38, 0.55) * (1 - ease(elapsed, 2.31, 2.43))
      : ease(elapsed, 3.1, 3.4) * ease(u, 0.2, 0.35) * (1 - ease(u, 0.9, 1));

    if (chart * dot > 0) {
      c.globalAlpha = chart * dot * 0.48;
      const crosshair = c.createLinearGradient(headX, headY, headX, low + 7);
      crosshair.addColorStop(0, gold + 'dd');
      crosshair.addColorStop(1, gold + '44');
      c.strokeStyle = crosshair;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(headX, headY);
      c.lineTo(headX, low);
      c.stroke();
      c.fillStyle = gold;
      c.globalAlpha = chart * dot;
      c.beginPath();
      c.arc(headX, low, 2.25, 0, 2 * Math.PI);
      c.fill();
    }
    drawOutline(reveal);
    if (dot > 0) {
      c.globalAlpha = dot;
      const radius = 35 + pointer.power * 10 - 9 * gather;
      const glow = c.createRadialGradient(headX, headY, 0, headX, headY, radius);
      glow.addColorStop(0, '#ffedb1');
      glow.addColorStop(0.095, gold);
      glow.addColorStop(0.18, color + '81');
      glow.addColorStop(1, color + '00');
      c.fillStyle = glow;
      c.fillRect(headX - radius, headY - radius, 2 * radius, 2 * radius);
    }
  }

  function drawScale(x0: number, x1: number, low: number, rise: number, grid: number) {
    c.fillStyle = '#ebe9e2';
    c.font = '500 12px ui-monospace, monospace';
    c.textAlign = 'center';
    c.strokeStyle = '#ccc9c3';
    c.lineWidth = 1;
    c.globalAlpha = 0.26 * grid;
    c.setLineDash([2, 6]);
    c.beginPath();
    c.moveTo(x0, low - rise);
    c.lineTo(x1, low - rise);
    c.moveTo(x0, low);
    c.lineTo(x1, low);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const x = mix(x0, x1, i / 20);
      c.moveTo(x, low + 5);
      c.lineTo(x, low + (i % 5 ? 9 : 14));
      if (i % 10 === 0) {
        c.globalAlpha = 0.85 * grid;
        c.fillText(i ? Math.round((i * 25) / targetRate) + ' ms' : '0', x, low + 32);
      }
    }
    c.globalAlpha = 0.44 * grid;
    c.lineWidth = 1;
    c.stroke();
  }

  function drawOutline(reveal: number) {
    // Trace the measured outer contour, clockwise from the end of the top
    // edge. The second, round-capped dash is the moving specular highlight.
    const outline = ease(elapsed, 2.3, 2.81);
    if (outline > 0 && reveal < 1) {
      const x = left - 1,
        y = top - 1;
      const w = length + 2,
        h = bottom - top + 2;
      const path = w + 2 * h + (2 * Math.PI - 6) * corner;
      c.globalAlpha = 1 - reveal;
      c.lineWidth = 1.5;
      c.strokeStyle = gold;
      c.beginPath();
      c.moveTo(x + w - corner, y);
      c.arcTo(x + w, y, x + w, y + h, corner);
      c.arcTo(x + w, y + h, x, y + h, corner);
      c.arcTo(x, y + h, x, y, corner);
      c.arcTo(x, y, x + w, y, corner);
      c.setLineDash([path * outline, path]);
      c.stroke();
      c.setLineDash([0.1, path * 2]);
      c.lineDashOffset = -outline * path;
      c.lineCap = 'round';
      c.lineWidth = 5;
      c.strokeStyle = '#fff3bf';
      c.stroke();
      c.setLineDash([]);
      c.lineDashOffset = 0;
      c.lineCap = 'butt';
    }
  }

  function tick(now: number) {
    const dt = last ? Math.min(50, now - last) / 1000 : 0;
    last = now;
    const opening = ease(entry, 0, 1.48);
    entry = Math.min(1.6, entry + dt);
    rate = mix(rate, targetRate, 1 - exp(-dt * 18));
    const advance = (dt * rate * Math.sqrt(spring.stiffness / spring.mass)) / 23;
    clock += advance;
    if (!pointer.target) {
      glint += 0.17 * advance + 0.2 * (ease(entry, 0, 1.48) - opening);
      if (glint > 0.94) glint = 0.14;
    }
    // After a rapid retarget, let the new shape settle under the same
    // marker before the line starts tracing the toolbar.
    hold = Math.max(0, hold - dt);
    const step = elapsed + dt * rate;
    elapsed = hold > 0 && elapsed < 1.72 ? Math.min(step, 1.71) : step;
    for (const pulse of pulses) pulse.age += dt;
    if (pulses[0] && pulses[0].age >= 1) pulses.shift();
    pointer.power = mix(pointer.power, pointer.target, 1 - exp(-dt * 10));
    const follow = 1 - exp(-dt * 12);
    pointer.x = mix(pointer.x, pointer.aimX, follow);
    pointer.y = mix(pointer.y, pointer.aimY, follow);
    if (quality > 0.5 && slowFrames >= 8 && width && height) {
      quality *= 0.7;
      slowFrames = 0;
      resizeBuffer();
    }
    const start = performance.now();
    draw(dt);
    // Some browsers rasterize additive strokes on the CPU. Preserve the
    // interaction clock and shed strands if painting eats the frame budget.
    const behind = performance.now() - start > 9 || dt > 0.023;
    slowFrames = behind ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && running && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function move(event: PointerEvent) {
    if (!running || !event.isPrimary || !width) return;
    pointer.target = 1;
    pointer.aimX = Math.max(0, Math.min(1, event.offsetX / width));
    pointer.aimY = Math.max(0, Math.min(1, event.offsetY / Math.max(top, 1)));
  }
  function press(event: PointerEvent) {
    if (!running || !event.isPrimary || event.button !== 0 || !width) return;
    if (pulses.length === 4) pulses.shift();
    move(event);
    const amplitude = event.pointerType === 'touch' ? 305 : 195;
    pulses.push({ x: pointer.aimX, amplitude: pointer.aimY > 0.5 ? amplitude : -amplitude, age: 0 });
  }
  function leave() {
    pointer.target = 0;
  }
  function suspend() {
    leave();
    visible = false;
    sync();
  }
  function restore() {
    // A restored WebView may have discarded the scheduled frame without
    // changing the intersection ratio. Recheck the viewport on return.
    if (document.hidden) return suspend();
    const box = canvas.getBoundingClientRect();
    visible = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    if (width !== box.width || height !== box.height) measure();
    sync();
  }
  function restoreContext() {
    measure();
    restore();
  }
  const intersection = new IntersectionObserver((entries) => {
    // A fast swipe out and back can deliver both changes in one batch.
    const entry = entries[entries.length - 1];
    if (!entry || visible === entry.isIntersecting) return;
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(measure);
  intersection.observe(canvas);
  resize.observe(canvas);
  resize.observe(track);
  document.addEventListener('visibilitychange', restore);
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', restore);
  canvas.addEventListener('contextlost', suspend);
  canvas.addEventListener('contextrestored', restoreContext);
  canvas.addEventListener('pointerdown', press, { passive: true });
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('pointercancel', leave);
  function replay() {
    if (!running) return;
    // Preserve the head's position while the curve is being drawn. If
    // already returning, lift it back from its current height.
    if (elapsed >= 1.72) elapsed = 0.36 * gather;
    hold = 0.48;
  }
  return {
    update(tuning: Tuning, accent: Accent, run: boolean, reduced: boolean) {
      const changed = running !== run;
      const first = preset < 0;
      running = run;
      if (changed) sync();
      // Freeze the actual pixels and simulation, including mid-transition.
      // React passes the most recent tuning again when playback resumes.
      if (!first && !run && !reduced && !still) return;
      const selecting = preset !== tuning.mode;
      if (!first && selecting) replay();
      if (selecting) {
        preset = tuning.mode;
        spring = springFor({ mode: preset, speed: 1 });
        sample = springResponse(spring);
      }
      targetRate = tuning.speed;
      if (first || reduced) rate = targetRate;
      if (reduced || still) {
        elapsed = 4;
        entry = 1.6;
        glint = 0.52;
        pulses.length = 0;
        gather = dock = clock = pointer.power = pointer.target = hold = 0;
        breadth = Number.NaN;
      }
      still = reduced;
      color = accent === 'juice' ? '#ff3a09' : getAccentSpec(accent).light;
      gold = accent === 'juice' ? '#ff9139' : getAccentSpec(accent).dark;
      if (!width) measure();
      else if (!run) draw();
    },
    replay,
    dispose() {
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', restore);
      window.removeEventListener('pagehide', suspend);
      window.removeEventListener('pageshow', restore);
      canvas.removeEventListener('contextlost', suspend);
      canvas.removeEventListener('contextrestored', restoreContext);
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointercancel', leave);
    },
  };
}
