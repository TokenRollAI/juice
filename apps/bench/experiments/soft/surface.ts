// The renderer only knows about geometry, pigment and pressure. All units
// except bitmap coordinates are CSS pixels, including the contact radius.
export type Pigment = readonly [number, number, number];
export type Dimples = { x: number; y: number; spacing: number; radius: number; columns: number; rows: number };
export type Shell = {
  width: number;
  height: number;
  radius: number;
  edge: number;
  pigment: Pigment;
  grain: number;
  dimples?: Dimples;
  flatEnd?: 'left' | 'right';
};
type Load = { x: number; y: number; depth: number; shearX: number; shearY: number };
type Patch = { x: number; y: number; width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// A stable grain in material coordinates. It moves with the skin.
function grainAt(x: number, y: number) {
  let hash = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
  hash = Math.imul(hash ^ (hash >>> 16), 2246822519);
  return ((hash >>> 24) + (hash & 255) - 255) / 255;
}

function rasterize(
  shell: Shell, image: ImageData, scale: number, patch: Patch,
  load?: Load, spread = 1,
) {
  const { width, height, radius, edge, pigment, grain, dimples, flatEnd } = shell;
  const [red, green, blue] = pigment;
  const dark = .21 * red + .72 * green + .07 * blue < 100;
  const out = image.data;
  const halfW = width / 2;
  const halfH = height / 2;
  const flatInset = Math.max(radius, edge);

  for (let row = 0; row < patch.height; row++) {
    const y = (row + patch.y + .5) / scale;
    const v = load ? (y - load.y) / (.88 * spread) : 0;
    for (let col = 0, i = row * image.width * 4; col < patch.width; col++, i += 4) {
      const x = (col + patch.x + .5) / scale;
      // Most of a resting card is level. Its colour needs only the mould
      // grain, without evaluating a distance field or lighting normals.
      if (!load && x >= flatInset && x <= width - flatInset && y >= flatInset && y <= height - flatInset
          && (!dimples || x < dimples.x - dimples.radius)) {
        const noise = grainAt(col, row) * grain;
        out[i] = red + noise;
        out[i + 1] = green + noise * .98;
        out[i + 2] = blue + noise * .91;
        out[i + 3] = 255;
        continue;
      }
      let px = x, py = y;
      let nx = 0, ny = 0, strain = 0, recess = 0;

      if (load) {
        // The indentation and raised shoulder balance: the integral of
        // -(1-q) exp(-q) vanishes. Its derivative gives the changing normal.
        const u = (x - load.x) / (1.1 * spread);
        const q = .5 * (u * u + v * v);
        if (q < 7) {
          const weight = load.depth * Math.exp(-q);
          const slope = (2 - q) * weight;
          nx = -.52 * u * slope;
          ny = -.65 * v * slope;
          strain = weight * (1 - q);
          px += weight * ((x - load.x) * .31 - load.shearX);
          py += weight * ((y - load.y) * .36 - load.shearY);
        }
      }

      // Rounded rectangle distance and outward edge normal. Each half of
      // the two-button rocker has a smaller radius at the shared seam.
      const flat = flatEnd && (px < halfW ? 'left' : 'right') === flatEnd;
      const r = flat ? 5 : radius;
      const dx = Math.abs(px - halfW) - halfW + r;
      const dy = Math.abs(py - halfH) - halfH + r;
      const corner = dx > 0 && dy > 0;
      const distance = corner ? Math.sqrt(dx * dx + dy * dy) : Math.max(dx, dy);
      const inside = r - distance;
      if (inside * scale < -.5) {
        out[i + 3] = 0;
        continue;
      }
      let roll = 0, ex = 0, ey = 0;
      if (inside < edge) {
        roll = clamp(1 - inside / edge, 0, 1) ** 2;
        ex = Math.sign(px - halfW) * (corner ? dx / distance : Number(dx > dy));
        ey = Math.sign(py - halfH) * (corner ? dy / distance : Number(dy >= dx));
        const slope = roll * (.94 - .26 * strain);
        nx += slope * ex;
        ny += slope * ey;
      }

      if (dimples) {
        const { x, y, spacing, radius, rows, columns } = dimples;
        const a = Math.round((px - x) / spacing);
        const b = Math.round((py - y) / spacing);
        if (a >= 0 && a < columns && b >= 0 && b < rows) {
          const u = (px - x - a * spacing) / radius;
          const v = (py - y - b * spacing) / radius;
          const depth = Math.max(0, 1 - u * u - v * v);
          nx -= 2.6 * u * depth;
          ny -= 2.6 * v * depth;
          recess = depth * depth;
        }
      }

      // Diffuse key and room light. No glossy reflections.
      const light = (.84 - .4 * nx - .53 * ny) / Math.sqrt(1 + nx * nx + ny * ny) - .84;
      const shade = 1 + (.22 + .12 * Math.min(1, 2 * Math.abs(strain) + recess)) * light
        - .014 * roll * Math.max(ey, 0) - .08 * recess;
      const bounce = (dark ? 8 : 2) * roll * Math.max(0, -.36 * ex - .91 * ey)
        + (dark ? 18 : 9) * strain + (dark ? 48 + 125 * recess : 4) * Math.max(0, light)
        - (dark ? 14 * recess : 0) + grainAt(px * scale, py * scale) * grain;
      out[i] = red * shade + bounce;
      out[i + 1] = green * shade + bounce * .98;
      out[i + 2] = blue * shade + bounce * .91;
      out[i + 3] = (.5 + inside * scale) * 255;
    }
  }
}

// Cache one resting bitmap. Reuse a small working buffer throughout a press.
// A large card never incurs a full high-DPI raster on every pointer move.
function paintShell(ctx: CanvasRenderingContext2D, shell: Shell, pixelRatio: number) {
  const { width, height } = shell;
  const density = Math.min(2, Math.max(1.5, pixelRatio), Math.sqrt(200_000 / (width * height)));
  const w = ctx.canvas.width = Math.max(1, Math.round(width * density));
  const h = ctx.canvas.height = Math.max(1, Math.round(height * density));
  const rest = ctx.createImageData(w, h);
  rasterize(shell, rest, density, { x: 0, y: 0, width: w, height: h });
  ctx.putImageData(rest, 0, 0);

  const spread = clamp(Math.min(width, height) * .46, 9, 31);
  const rx = Math.ceil(spread * 4.13 * density);
  const ry = Math.ceil(spread * 3.3 * density);
  let working: ImageData | undefined;
  let previous: Patch | undefined;
  return (load: Load) => {
    if (previous) {
      const { x, y, width, height } = previous;
      ctx.putImageData(rest, 0, 0, x, y, width, height);
      previous = undefined;
    }
    if (!load.depth) return;
    const cx = Math.round(load.x * density);
    const cy = Math.round(load.y * density);
    const x = Math.max(0, cx - rx);
    const y = Math.max(0, cy - ry);
    const patch = { x, y, width: Math.min(w, cx + rx) - x, height: Math.min(h, cy + ry) - y };
    working ??= ctx.createImageData(Math.min(w, rx * 2), Math.min(h, ry * 2));
    rasterize(shell, working, density, patch, load, spread);
    ctx.putImageData(working, x, y, 0, 0, patch.width, patch.height);
    previous = patch;
  };
}

// One short, damped response per surface. A stationary held contact has
// no pending animation frame. A subsequent move wakes it again.
export function createSurface(ctx: CanvasRenderingContext2D) {
  let draw: ReturnType<typeof paintShell> | undefined;
  let width = 0, height = 0;
  let requestedX = .5, requestedY = .5, target = 0, velocity = 0;
  let frame = 0, last = 0;
  const load: Load = { x: 0, y: 0, depth: 0, shearX: 0, shearY: 0 };

  function advance(time: number) {
    frame = 0;
    const dt = clamp((time - last) / 1000, .001, .034);
    last = time;
    const follow = 1 - Math.exp(-dt * 35);
    const dx = (width * requestedX - load.x) * follow;
    const dy = (height * requestedY - load.y) * follow;
    load.x += dx;
    load.y += dy;
    load.shearX += (clamp(dx * 1.7, -7, 7) - load.shearX) * follow;
    load.shearY += (clamp(dy * 1.7, -5, 5) - load.shearY) * follow;
    const omega = target ? 39 : 29;
    const damping = target ? .91 : .68;
    for (let remaining = dt; remaining > 0; remaining -= .004) {
      const step = Math.min(remaining, .004);
      velocity += (omega * omega * (target - load.depth) - 2 * damping * omega * velocity) * step;
      load.depth += velocity * step;
    }
    const still = Math.abs(load.depth - target) < .002 && Math.abs(velocity) < .1
      && Math.abs(dx) + Math.abs(dy) + Math.abs(load.shearX) + Math.abs(load.shearY) < .04;
    if (still) {
      load.depth = target;
      velocity = load.shearX = load.shearY = 0;
    } else frame = requestAnimationFrame(advance);
    draw?.(load);
  }

  return {
    resize(shell: Shell, density: number) {
      width = shell.width;
      height = shell.height;
      load.x = width * requestedX;
      load.y = height * requestedY;
      draw = paintShell(ctx, shell, density);
      if (load.depth) draw(load);
    },
    press(x: number, y: number, depth: number) {
      if (target === depth && (!depth || (x === requestedX && y === requestedY))) return;
      if (depth > 0) {
        requestedX = x;
        requestedY = y;
        if (!target) {
          load.x = width * x;
          load.y = height * y;
        }
      }
      target = depth;
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(advance);
      }
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      draw = undefined;
    },
  };
}
