import { clamp, randomStream, TAU, type Point } from './flight';
import { COMETS, PHOENIX } from './profile';

type Ctx = CanvasRenderingContext2D;
const sprites = new Map<string, HTMLCanvasElement>();
export function glow(c: Ctx, x: number, y: number, r: number, color: string, opacity: number) {
  let disk = sprites.get(color);
  if (!disk) {
    disk = document.createElement('canvas');
    disk.width = disk.height = 160;
    const g = disk.getContext('2d')!;
    const ramp = g.createRadialGradient(80, 80, 0, 80, 80, 80);
    for (const [pos, alpha] of [
      [0, 'ff'],
      [0.09, 'cf'],
      [0.25, '79'],
      [0.48, '32'],
      [0.78, '0b'],
      [1, '00'],
    ] as const)
      ramp.addColorStop(pos, color + alpha);
    g.fillStyle = ramp;
    g.fillRect(0, 0, 160, 160);
    sprites.set(color, disk);
  }
  c.globalAlpha = clamp(opacity);
  c.drawImage(disk, x - r, y - r, r * 2, r * 2);
}
export function dot(c: Ctx, x: number, y: number, r: number, color: string, opacity = 1) {
  c.globalAlpha = clamp(opacity);
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
export function star(c: Ctx, x: number, y: number, r: number, color: string, alpha = 1, ratio = 0.77) {
  const w = r * ratio;
  c.globalAlpha = clamp(alpha);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.bezierCurveTo(x + w * 0.09, y - r * 0.22, x + w * 0.2, y - r * 0.09, x + w, y);
  c.bezierCurveTo(x + w * 0.2, y + r * 0.09, x + w * 0.09, y + r * 0.22, x, y + r);
  c.bezierCurveTo(x - w * 0.09, y + r * 0.22, x - w * 0.2, y + r * 0.09, x - w, y);
  c.bezierCurveTo(x - w * 0.2, y - r * 0.09, x - w * 0.09, y - r * 0.22, x, y - r);
  c.fill();
}

const seed = randomStream(2654);
const sparks = Array.from({ length: 142 }, () => [seed(), seed() - 0.5, seed(), seed()]);
// A velocity-aligned ribbon rather than a stack of circles keeps the tail smooth
// when the comet goes from the slow aiming window to a high-speed transfer.
export function comet(
  c: Ctx,
  trail: Point[],
  size: number,
  skin: number,
  t: number,
  powered = false,
  display = false,
  ghost = false,
) {
  if (trail.length < 1) return;
  const { color, light } = ghost ? { color: '#998aff', light: '#c3ceff' } : COMETS[skin];
  const strength = ghost ? 0.45 : 1;
  const head = trail[0],
    n = trail.length;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const step = Math.max(1, Math.floor(trail.length / 18));
  if (!ghost)
    for (let i = n - 1; i >= 0; i -= step) {
      const point = trail[i],
        f = 1 - i / n;
      glow(c, point.x, point.y, size * (4.4 + 4 * f), color, 0.095 * f);
    }
  if (n > 1) {
    const normals: Point[] = [];
    for (let i = 0; i < n; i++) {
      const a = trail[Math.max(0, i - 1)],
        b = trail[Math.min(n - 1, i + 1)];
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy) || 1;
      normals.push({ x: -dy / len, y: dx / len });
    }
    const ribbon = (width: number, opacity: number, tint: string, offset: number, wave: number) => {
      c.globalAlpha = opacity * strength;
      c.fillStyle = tint;
      c.beginPath();
      for (let i = 0; i < 2 * n; i++) {
        const j = i < n ? i : n * 2 - i - 1;
        const p = trail[j],
          norm = normals[j],
          f = j / (n - 1);
        const widthHere = width * (1 - f) ** 1.4 * (i < n ? 1 : -1);
        const drift = f * (offset + wave * Math.sin(f * 8 - t * 4 + offset));
        const amount = (widthHere + drift) * size;
        c.lineTo(p.x + norm.x * amount, p.y + norm.y * amount);
      }
      c.closePath();
      c.fill();
    };
    ribbon(powered ? 2.1 : 1.55, 0.18, color, 0, 0);
    ribbon(0.92, 0.48, color, 0, 0);
    ribbon(0.44, 0.75, light, 0, 0);
    ribbon(0.21, 0.95, '#fffced', 0, 0);
    if (!ghost) {
      // Phénix splits into two long flame-coloured wings. The same geometry
      // is used by the flight, the gallery and the unlock reveal.
      if (skin === PHOENIX) {
        for (const sign of [-1, 1]) {
          ribbon(0.68, 0.42, '#ff3e37', sign * 4.2, sign * 1.2);
          ribbon(0.32, 0.84, '#ffb431', sign * 3.65, sign * 1.03);
          ribbon(0.12, 0.81, '#ffdfa0', sign * 5.55, sign * 0.83);
        }
      }
      ribbon(0.13, 0.65, light, -1.35, 0.64);
      ribbon(0.14, 0.55, color, 1.84, 0.49);
      if (powered || display) {
        ribbon(0.07, 0.56, light, 2.92, 0.98);
        ribbon(0.075, 0.7, color, -3.5, 1.02);
      }
      const count = display ? 142 : powered ? 58 : 27;
      for (let i = 0; i < count; i++) {
        const [offset, dy, speed, scale] = sparks[i];
        const f = (offset + t * (0.38 + 0.8 * speed)) % 1;
        const j = Math.floor(f * (n - 1));
        const p = trail[j],
          b = trail[j + 1],
          normal = normals[j],
          u = f * (n - 1) - j;
        const amount = dy * size * (1.65 + f * (display ? 11 : 8));
        const x = p.x + (b.x - p.x) * u + normal.x * amount,
          y = p.y + (b.y - p.y) * u + normal.y * amount;
        if (skin === PHOENIX && i % 7 === 0) star(c, x, y, size * (0.42 + 0.3 * scale), '#ffde84', 1 - f);
        dot(
          c,
          x,
          y,
          Math.max(0.35, size * (0.027 + 0.12 * scale)),
          i % 3 ? color : light,
          (1 - f * 0.84) * (0.5 + 0.5 * scale),
        );
      }
    }
  }
  glow(c, head.x, head.y, size * (powered ? 11 : 8), color, strength * 0.85);
  glow(c, head.x, head.y, size * 4, light, strength * 0.9);
  dot(c, head.x, head.y, size * 1.12, light, 0.84 * strength);
  dot(c, head.x, head.y, size * 0.87, '#fffefa', strength);
  if (!ghost) {
    star(c, head.x, head.y, size * (display ? 3.1 : 2.1), '#fffafa', 0.74, display ? 2.15 : 1.25);
    if (powered) {
      c.strokeStyle = light;
      c.lineWidth = 1.2;
      c.globalAlpha = 0.73;
      c.beginPath();
      c.arc(head.x, head.y, size * (1.7 + 0.12 * Math.sin(t * 9)), 0, TAU);
      c.stroke();
    }
  }
  c.restore();
}

// Gallery and pause share the exact flight ribbon, palette and particle brush.
export function previewComet(c: Ctx, w: number, h: number, skin: number, t: number, reduced: boolean) {
  c.clearRect(0, 0, w, h);
  if (!w || !h) return;
  const intro = reduced ? 1 : 1 - (1 - clamp(t / 0.56)) ** 4;
  const size = Math.min(w * 0.028, h * 0.057);
  const palette = COMETS[skin];
  const TA = TAU / 360;
  const headAngle = 26 + 13 * Math.sin(t * 1.22) - 65 * (1 - intro);
  // Ellipse parametrised in the canvas aspect ratio. Use the same equation for
  // the engraved track and the comet, including their oblique projection.
  const path = (degrees: number, d = 1): Point => {
    const u = degrees * TA;
    return {
      x: w * (0.5 + d * 0.398 * Math.sin(u)),
      y: h * (0.49 + d * (0.215 * Math.cos(u) - 0.283 * Math.sin(u))),
    };
  };
  c.save();
  for (let i = 0; i < 61; i++) {
    const [x, y, rate, s] = sparks[i];
    const px = w * (0.065 + x * 0.87),
      py = h * (0.5 + y * 0.88);
    const k = 0.68 + 0.27 * Math.sin(t * 2.22 + rate * 13);
    if (s > 0.85) star(c, px, py, size * (i % 2 ? 0.63 : 0.34), palette.light, k);
    else dot(c, px, py, Math.max(0.5, size * 0.068 * s), '#e0eeff', k * 0.65);
  }
  for (const scale of [1, 1.115]) {
    c.setLineDash(scale === 1 ? [] : [1, 7]);
    c.strokeStyle = '#d6def4';
    c.lineWidth = 1;
    c.globalAlpha = scale === 1 ? 0.43 : 0.35;
    c.beginPath();
    for (let i = 0; i <= 180; i++) {
      const p = path(i * 2, scale);
      c.lineTo(p.x, p.y);
    }
    c.stroke();
  }
  c.setLineDash([]);
  for (const a of [103, 139, 218]) {
    const p = path(a + t * 3.9);
    star(c, p.x, p.y, size * 0.51, '#f8f6ef', 0.79);
  }
  const trail = Array.from({ length: 119 }, (_, i) => path(headAngle - i * 1.235));
  const head = trail[0];
  const energy = 0.94 + 0.06 * Math.cos(t * 3);
  // A longer coloured afterglow keeps the chosen hue legible on a bright core.
  for (let i = 5; i < 100; i += 5) {
    const p = trail[i];
    glow(c, p.x, p.y, size * 4.2, palette.color, (1 - i / 110) * 0.25);
  }
  comet(c, trail, size * energy, skin, t, true, false);
  if (intro < 1) {
    c.lineWidth = 1.6;
    c.strokeStyle = palette.light;
    c.globalAlpha = (1 - intro) * 0.86;
    c.beginPath();
    c.arc(head.x, head.y, size * (1 + 4 * intro), 0, TAU);
    c.stroke();
  }
  c.restore();
}

interface Fragment extends Point {
  vx: number;
  vy: number;
  length: number;
  life: number;
  size: number;
  tint: string;
}
interface Shock extends Point {
  born: number;
  tint: string;
  distance: number;
}
export class Bursts {
  private fragments: Fragment[] = [];
  private waves: Shock[] = [];
  private random = randomStream(8914);
  clear() {
    this.fragments.length = 0;
    this.waves.length = 0;
  }
  emit(p: Point, t: number, tint: string, count: number, radius: number) {
    this.waves.push({ ...p, born: t, tint, distance: radius });
    for (let i = 0; i < count; i++) {
      const a = this.random() * TAU,
        speed = radius * (0.34 + this.random() * 1.44);
      const life = 0.32 + this.random() * 0.49;
      this.fragments.push({
        ...p,
        vx: Math.sin(a) * speed,
        vy: Math.cos(a) * speed,
        life,
        length: life,
        size: 0.56 + this.random() * 1.75,
        tint: i % 3 ? tint : '#ffffff',
      });
    }
  }
  step(dt: number) {
    const f = this.fragments;
    for (let i = f.length - 1; i >= 0; i--) {
      const p = f[i];
      p.life -= dt;
      if (p.life <= 0) {
        f[i] = f[f.length - 1];
        f.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.977;
      p.vy *= 0.977;
    }
  }
  draw(c: Ctx, t: number, project: (point: Point) => Point, scale: number) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wave = this.waves[i],
        k = (t - wave.born) / 0.56;
      if (k >= 1) {
        this.waves.splice(i, 1);
        continue;
      }
      const { x, y } = project(wave);
      glow(c, x, y, wave.distance * scale, wave.tint, (1 - k) ** 3 * 0.83);
      c.lineWidth = 1 + (1 - k) * 2;
      c.strokeStyle = wave.tint;
      c.globalAlpha = 0.81 * (1 - k) ** 2;
      c.beginPath();
      c.arc(x, y, Math.max(0.1, (1 - (1 - k) ** 3) * wave.distance * scale), 0, TAU);
      c.stroke();
    }
    for (const p of this.fragments) {
      const f = p.life / p.length,
        { x, y } = project(p);
      dot(c, x, y, p.size * scale * f, p.tint, clamp(f * 1.5));
      if (p.size > 1.51) glow(c, x, y, p.size * scale * 4, p.tint, 0.42 * f);
    }
    c.restore();
  }
}
