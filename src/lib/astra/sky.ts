import { clamp, randomStream, TAU, type Point } from './flight';
import { COMETS } from './profile';
import { dot, glow, star } from './light';
import { Worlds } from './world';

const random = randomStream(92558);
const dust = Array.from({ length: 310 }, () => ({
  u: random(),
  v: random(),
  layer: 0.3 + random() * 0.7,
  p: random() * TAU,
  s: random() ** 4,
}));
const fract = (t: number) => t - Math.floor(t);
const colors = ['#8fd6ff', '#d8f8ff', '#f4f2fa', '#ffc798'];
export class Sky {
  c: CanvasRenderingContext2D;
  worlds: Worlds;
  width = 0;
  height = 0;
  ratio = 1;
  protected eye: Point = { x: 0, y: 0 };
  private light: HTMLCanvasElement;
  constructor(gpu: HTMLCanvasElement, light: HTMLCanvasElement, request: () => void) {
    this.light = light;
    this.c = light.getContext('2d')!;
    this.worlds = new Worlds(gpu, this.c, request);
  }
  resize(w: number, h: number, quality = 1.75) {
    this.width = w;
    this.height = h;
    this.ratio = Math.min(devicePixelRatio, quality, Math.sqrt(3_000_000 / (w * h)));
    this.light.width = Math.round(w * this.ratio);
    this.light.height = Math.round(h * this.ratio);
    this.c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    this.worlds.resize(w, h, this.ratio);
  }
  clear() {
    this.c.clearRect(0, 0, this.width, this.height);
    this.worlds.clear();
  }
  // Alternate a lone meteor and a trailing pair, away from the launch arc.
  // The clock is flight time, so even an in-progress streak freezes on pause.
  private meteor(time: number, portrait: boolean, delay: number, strength: number) {
    const { c, width: w, height: h } = this;
    const t = time - 0.42 - delay;
    if (t < 0) return;
    const shower = Math.floor(t / 4.85);
    const u = (t % 4.85) / 1.41;
    if (u >= 1 || (delay > 0 && shower % 3 !== 0)) return;
    const side = shower % 2 ? -1 : 1;
    const altitude = shower % 3 === 1 ? 0.61 : 0.123;
    // Use a shallow angle on narrow screens, with a diffused blue wake.
    const dx = (portrait ? 0.71 : 0.39) * w * strength;
    const dy = (portrait ? 0.18 : 0.25) * h * strength;
    const start = (0.18 + 0.33 * Math.abs(Math.sin(shower * 4.21))) * (portrait ? 0.6 : 1);
    const x = w * (side > 0 ? start : 1 - start) + dx * u * side;
    const y = h * (altitude + delay * 0.26) + dy * u;
    const magnitude = Math.sin(Math.PI * u) ** 1.55 * strength;
    const len = Math.hypot(dx, dy) * 0.37 * clamp(u * 3);
    const size = clamp(Math.min(w, h) / 600, 0.91, 1.7) * strength;
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(dy, dx * side));
    const tail = c.createLinearGradient(-len, 0, 0, 0);
    tail.addColorStop(0, '#588eff00');
    tail.addColorStop(0.72, '#89caff98');
    tail.addColorStop(1, '#f1fbff');
    c.fillStyle = tail;
    for (const band of [5, 1]) {
      c.globalAlpha = magnitude * (band === 1 ? 0.71 : 0.072);
      c.beginPath();
      c.moveTo(-len, 0);
      c.lineTo(0, -size * band);
      c.lineTo(0, size * band);
      c.fill();
    }
    glow(c, 0, 0, size * 20, '#7acfff', 0.63 * magnitude);
    dot(c, 0, 0, size * 1.68, '#e3f7ff', 0.96 * magnitude);
    c.restore();
  }
  stars(time: number, distance: number, portrait: boolean, warp = 0) {
    const { c, width: w, height: h } = this;
    const travel = distance * 0.1;
    const size = Math.min(w, h);
    c.save();
    c.globalCompositeOperation = 'lighter';
    this.meteor(time, portrait, 0, 1);
    this.meteor(time, portrait, 0.165, 0.69);
    const count = Math.min(dust.length, Math.floor((w * h) / 4700) + 86);
    for (let i = 0; i < count; i++) {
      const d = dust[i],
        k = d.layer;
      const drift = time * (0.006 + k * k * 0.024) * size;
      const parallax = size * (0.01 + 0.068 * k * k);
      const tx = ((portrait ? 0 : travel) * k + this.eye.x * parallax) / w;
      const ty = ((portrait ? -travel : 0) * k + this.eye.y * parallax) / h;
      let r = (0.48 + d.s * 1.13) * k;
      let a = k * (0.73 + Math.sin(d.p + time * (1.17 + d.s)) * 0.27);
      let x: number, y: number;
      if (i % 4 === 0) {
        // The nearest dust moves towards the viewer. Fade before recycling
        // each particle at depth, keeping the field sparse at the focal point.
        const life = fract(d.u + time * (0.059 + 0.063 * k));
        const depth = ((0.13 + 0.23 * d.v) / (1.36 - life)) * (1 + 0.32 * warp);
        a *= clamp(life * 6) * clamp((1 - life) * 6);
        r *= 0.76 + depth;
        x = (fract(0.5 + (Math.cos(d.p) * depth - tx * 1.53) / 1.1) * 1.1 - 0.05) * w;
        y = (fract(0.5 + (Math.sin(d.p) * depth - ty * 1.53) / 1.1) * 1.1 - 0.05) * h;
      } else {
        x = (fract(d.u - drift / w - tx) * 1.1 - 0.05) * w;
        y = (fract(d.v + (drift * 0.63) / h - ty) * 1.1 - 0.05) * h;
      }
      const color = colors[i % 4];
      if (warp > 0.035) {
        c.globalAlpha = 0.35 * a * warp;
        c.lineWidth = Math.max(0.5, r * 0.9);
        c.strokeStyle = color;
        c.beginPath();
        c.moveTo(x, y);
        const len = warp * k * k * 135;
        c.lineTo(x + (portrait ? 0 : len), y - (portrait ? len : 0));
        c.stroke();
      }
      if (d.s > 0.83) {
        const flash = Math.max(0, Math.sin(time * 1.24 + d.p * 3)) ** 12;
        glow(c, x, y, (15 + flash * 12) * k, color, a * (0.45 + flash * 0.35));
        star(c, x, y, r * (4.8 + flash * 3.6), '#ffffff', a);
      } else dot(c, x, y, r, color, a);
    }
    c.restore();
  }
  dispose() {
    this.worlds.dispose();
  }
}

// The circular window shows the real sky. The globe, tilted rings and moons
// project beyond the paper disc and change perspective with the scroll position.
export class Showcase extends Sky {
  constructor(gpu: HTMLCanvasElement, light: HTMLCanvasElement, request: () => void) {
    super(gpu, light, request);
    this.worlds.enableSky(true);
  }
  draw(t: number, skin: number, offsetX: number, offsetY: number, scroll: number) {
    this.clear();
    const { width: w, height: h, c, worlds } = this;
    const plate = w / 1.64;
    const R = plate * (0.368 + 0.016 * Math.sin(t * 0.49) - 0.055 * scroll * scroll);
    const X = w * 0.5 + R * (Math.sin(t * 0.38) * 0.033 + offsetX * 0.11 - 0.12 * scroll);
    const Y = h * 0.5 + R * (Math.sin(t * 0.74) * 0.052 + offsetY * 0.088 - 0.25 * scroll);
    const spin = t * 0.033 + 0.057 + 0.37 * scroll + 0.096 * offsetX;
    const tilt = -0.394 + 0.56 * scroll + Math.sin(t * 0.51) * 0.085 + 0.093 * offsetX;
    const pitch = 0.322 + 0.29 * scroll + Math.sin(t * 0.68) * 0.074 + offsetY * 0.107;
    const aperture = {
      x: w * 0.5 - plate * (0.053 + 0.017 * offsetX),
      y: h * 0.5 - plate * (0.022 + 0.017 * offsetY - 0.06 * scroll),
      radius: plate * (0.464 - 0.06 * scroll * scroll),
    };
    this.eye.x = offsetX;
    this.eye.y = offsetY + scroll * 2;
    worlds.background(t, 0, false, 0, 0, 1, this.eye, aperture);
    c.save();
    c.beginPath();
    c.arc(aperture.x, aperture.y, aperture.radius, 0, TAU);
    c.clip();
    this.stars(t, 0, false);
    c.restore();

    const ink = '#191915',
      red = '#e83b22',
      paper = '#fffdf6';
    c.save();
    c.translate(X, Y);
    for (const [i, [x, y, r]] of [
      [-1.59, -0.36, 0.073],
      [-1.26, 1.02, 0.088],
      [1.08, -1.15, 0.115],
      [1.57, -0.016, 0.047],
      [0.79, -1.36, 0.042],
    ].entries()) {
      const pulse = 0.8 + 0.2 * Math.sin(t * 2.04 + i * 1.7);
      star(c, x * R, y * R, Math.max(5, R * r) * pulse, i === 1 || i === 2 ? ink : red, 0.98);
    }
    const a = 1.94 * R,
      b = (1.25 + scroll * 0.21 + offsetY * 0.12) * R,
      roll = -0.56 + scroll * 0.35 + offsetX * 0.06;
    c.rotate(roll);
    c.beginPath();
    c.ellipse(0, 0, a, b, 0, 0, TAU);
    c.strokeStyle = ink;
    c.globalAlpha = 0.62;
    c.lineWidth = 1;
    c.stroke();
    for (const phase of [3.03, 4.11, 5.96]) {
      const u = phase + t * 0.053,
        x = Math.cos(u) * a,
        y = Math.sin(u) * b;
      dot(c, x, y, Math.max(2.5, R * 0.019), ink, 0.96);
    }
    c.restore();

    // Project two inclined orbits. Depth controls apparent size as well as
    // occlusion, so either moon can disappear behind the planet and return.
    const moon = (phase: number, angle: number, size: number, type: number) => {
      const depth = Math.sin(phase);
      const radius = R * (1.47 + 0.15 * depth);
      const a = radius * Math.cos(phase),
        b = radius * depth * 0.41;
      const x = X + a * Math.cos(angle) - b * Math.sin(angle);
      const y = Y + a * Math.sin(angle) + b * Math.cos(angle);
      return { depth, draw: () => worlds.draw(x, y, R * size * (1 + 0.3 * depth), type, angle, spin * 1.7) };
    };
    const moons = [
      moon(3.32 + t * 0.37 + scroll * 2.89, 0.59, 0.14, 6),
      moon(0.1 + t * 0.28 + scroll * 2.16, 0.72, 0.2, 1),
    ];
    for (const satellite of moons) if (satellite.depth < 0) satellite.draw();
    worlds.draw(X, Y, R, 0, tilt, spin, 1.94, false, 1, clamp(pitch, 0.115, 0.69));
    for (const satellite of moons) if (satellite.depth >= 0) satellite.draw();
    c.save();
    c.translate(X, Y);
    c.rotate(roll);
    // A sharp two-tone brush tail stays legible over ink, paper and the red disc.
    const phase = 1.12 - t * 0.7 + scroll * 3.6;
    const orbit = (u: number): Point => ({ x: a * Math.cos(u), y: b * Math.sin(u) });
    const head = orbit(phase),
      tint = COMETS[skin].color;
    for (const [color, width, offset] of [
      [ink, 0.034, 0],
      [tint, 0.021, 0.011],
      [paper, 0.01, 0.036],
    ] as const) {
      c.beginPath();
      for (let i = 0; i < 98; i++) {
        const k = (i <= 48 ? i : 97 - i) / 48;
        const pt = orbit(phase + 0.89 * k);
        const d = offset + (i <= 48 ? 1 : -1) * width * (1 - k) ** 1.45;
        c.lineTo(pt.x * (1 + d), pt.y * (1 + d));
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    c.translate(head.x, head.y);
    c.rotate(-roll);
    const size = R * (0.135 + 0.012 * Math.cos(t * 4.6));
    glow(c, 0, 0, size * 2.8, tint, 0.7);
    star(c, 0, 0, size * 1.32, ink, 1, 1.08);
    star(c, 0, 0, size, paper, 1, 1.05);
    dot(c, 0, 0, size * 0.19, tint);
    c.restore();
  }
}
