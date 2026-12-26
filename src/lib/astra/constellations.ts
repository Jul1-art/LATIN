// A small engraved sky chart for each of the six courses. Each vertex is lit
// as the player travels. Segments are drawn into the existing effects canvas.
import { clamp, lerp, SECTOR, sectorIndex, smooth, TAU } from './flight';
import { glow, star, dot } from './light';

type MapArt = { points: [number, number][]; edges: [number, number][] };
const charts: MapArt[] = [
  {
    // Lyra
    points: [
      [0.06, 0.36],
      [0.25, 0.13],
      [0.42, 0.37],
      [0.8, 0.28],
      [0.96, 0.77],
      [0.56, 0.9],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [2, 5],
    ],
  },
  {
    // Aquila
    points: [
      [0.06, 0.19],
      [0.28, 0.43],
      [0.45, 0.28],
      [0.54, 0.58],
      [0.85, 0.91],
      [0.96, 0.32],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [3, 5],
    ],
  },
  {
    // Orion
    points: [
      [0.24, 0.03],
      [0.75, 0.14],
      [0.5, 0.44],
      [0.32, 0.56],
      [0.14, 0.96],
      [0.84, 0.83],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [2, 5],
      [5, 4],
    ],
  },
  {
    // Cygnus
    points: [
      [0.02, 0.74],
      [0.34, 0.54],
      [0.18, 0.1],
      [0.56, 0.38],
      [0.74, 0.84],
      [0.98, 0.08],
    ],
    edges: [
      [0, 1],
      [1, 3],
      [2, 3],
      [3, 4],
      [3, 5],
    ],
  },
  {
    // Draco
    points: [
      [0.05, 0.4],
      [0.14, 0.8],
      [0.6, 0.94],
      [0.9, 0.37],
      [0.71, 0.09],
      [0.56, 0.42],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 3],
    ],
  },
  {
    // Phoenix
    points: [
      [0.02, 0.27],
      [0.36, 0.54],
      [0.45, 0.95],
      [0.73, 0.65],
      [0.62, 0.17],
      [0.96, 0.35],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 3],
      [3, 4],
      [4, 5],
      [5, 3],
    ],
  },
];

// Each landing draws the new link from its already-lit neighbour. At a sector
// boundary the last star(s) ignite, the old lines retract, then the six points
// move along separate arcs and the next outline is inked in behind them.
export function drawChart(
  c: CanvasRenderingContext2D,
  index: number,
  x: number,
  y: number,
  width: number,
  elapsed: number,
  reveal: number,
  change: number,
  gained: number,
  sector = sectorIndex(index),
) {
  const next = charts[sector];
  const prior = charts[(sector + charts.length - 1) % charts.length];
  const turning = change < 1.58;
  const close = smooth(clamp((change - 0.35) / 0.4));
  const open = smooth(clamp((change - 0.9) / 0.6));
  const height = width * 0.585;
  const k = clamp(width / 146, 0.65, 1.4) * Math.min(1, width / 36);
  const count = index - sector * SECTOR;
  const ignition = index > 0 ? smooth(clamp(reveal / 0.36)) : 1;
  const trace = (map: MapArt, lit: number, progress: number, fade: number) => {
    for (let i = 0; i < map.edges.length; i++) {
      const edge = map.edges[i];
      const a = Math.min(...edge),
        b = Math.max(...edge);
      const u = map.points[a],
        v = map.points[b];
      const sx = u[0] * width,
        sy = u[1] * height;
      const active = b < lit;
      const length = clamp(progress * 1.4 - (0.4 * i) / map.edges.length);
      const ratio = active && b === lit - 1 ? fade : 1;
      const line = (amount: number, alpha: number, color: string) => {
        c.strokeStyle = color;
        c.globalAlpha = alpha;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(lerp(sx, v[0] * width, amount), lerp(sy, v[1] * height, amount));
        c.stroke();
      };
      line(length, 0.37 * length, '#9fceff');
      if (active) line(length * ratio, 0.72 * length, '#ffd993');
      if (active && ratio < 1) {
        const px = lerp(sx, v[0] * width, ratio),
          py = lerp(sy, v[1] * height, ratio);
        glow(c, px, py, k * 12, '#fbb362', 0.94);
        star(c, px, py, k * 4.6, '#fff8e9', 1);
      }
    }
  };
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = clamp(k, 0.85, 1.4);
  if (turning && close < 1) trace(prior, SECTOR, 1 - close, smooth(clamp(change / 0.32)));
  if (open > 0) trace(next, count, open, ignition);
  const flare = turning ? Math.sin(Math.PI * clamp(change / 1.4)) : 0;
  if (flare > 0) {
    const sx = width * 0.49,
      sy = height * 0.46;
    glow(c, sx, sy, width * 0.83, '#597dda', 0.37 * flare);
    for (let n = 0; n < 26; n++) {
      const theta = (n * TAU) / 26 + change * 0.48;
      const r = (0.07 + 0.56 * clamp((change - (n % 5) * 0.032) / 1.35)) * (1 + Math.sin(n * 347) * 0.25);
      dot(
        c,
        sx + Math.cos(theta) * r * width,
        sy + Math.sin(theta) * r * height,
        1.14 * k,
        '#ffdabe',
        0.87 * flare,
      );
    }
  }
  for (let i = 0; i < SECTOR; i++) {
    const u = prior.points[i],
      v = next.points[i];
    const progress = (t: number) => smooth(clamp((t - 0.39 - i * 0.043) / 0.67));
    const lift = (t: number) => Math.sin(t * Math.PI) * 0.27;
    const dx = (t: number) => width * (lerp(u[0], v[0], t) + Math.sin(i * 2.53 + 1) * lift(t) * 0.69);
    const dy = (t: number) => height * (lerp(u[1], v[1], t) + Math.cos(i * 2.53) * lift(t));
    const tween = turning ? progress(change) : 1;
    const px = dx(tween),
      py = dy(tween);
    const current = i < count,
      finished = turning && tween < 0.62;
    const light = current || finished;
    const sparked =
      finished && i >= SECTOR - gained ? 1 - smooth(clamp((change - 0.08 * (i + gained - SECTOR)) / 0.43)) : 0;
    const pulse = i === count - 1 ? 1 - ignition : sparked;
    const energy = 0.84 + 0.15 * Math.sin(elapsed * 2.2 + i * 2.37);
    const color = light ? '#ffd493' : '#a6d6ff';
    if (tween > 0 && tween < 1) {
      for (let j = 1; j <= 9; j++) {
        const prev = progress(change - j * 0.013);
        dot(c, dx(prev), dy(prev), k * 1.46, '#faf3ff', 0.45 * (1 - j / 10));
      }
    }
    const radius = light ? 6.65 : 4.25;
    glow(c, px, py, k * ((light ? 19 : 12) + pulse * 22 + flare * 9), color, energy * (light ? 0.8 : 0.44));
    star(c, px, py, (radius + pulse * 5.3 + flare * 3.1) * k, light ? '#fff3dc' : '#cfe6ff', energy);
    dot(c, px, py, (light ? 1.67 : 1.26) * k, '#ffffff', energy);
  }
  c.restore();
}

// Assemble the actual charts the player has completed around the new star.
// The two arcs are drawn from the top, meeting as the comet reaches the core.
export function drawCrown(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  time: number,
  progress: number,
) {
  const span = smooth(clamp((progress - 0.035) / 0.54)) * Math.PI;
  const pulse = Math.sin(Math.PI * clamp((progress - 0.445) / 0.53));
  const k = clamp(radius / 180, 0.57, 1.45);
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = k;
  c.strokeStyle = '#ffe1b1';
  for (const r of [0.9, 1.21]) {
    c.globalAlpha = 0.42;
    c.setLineDash(r === 0.9 ? [] : [1.5 * k, 7 * k]);
    c.beginPath();
    c.arc(0, 0, radius * r, -Math.PI * 0.5 - span, -Math.PI * 0.5 + span);
    c.stroke();
  }
  c.setLineDash([]);
  if (pulse > 0) {
    c.globalAlpha = 0.48 * pulse;
    c.beginPath();
    c.arc(0, 0, radius * (0.25 + 1.3 * smooth(clamp((progress - 0.445) / 0.53))), 0, TAU);
    c.stroke();
  }
  for (let i = 0; i < charts.length; i++) {
    const u = smooth(clamp((progress - 0.06 - Math.min(i, charts.length - i) * 0.098) / 0.32));
    if (!u) continue;
    const angle = (i * TAU) / charts.length - Math.PI * 0.5;
    const px = Math.cos(angle) * radius,
      py = Math.sin(angle) * radius;
    const size = radius * 0.44 * u;
    glow(c, px, py, size * 0.95, '#fa8947', 0.18 + 0.35 * pulse);
    drawChart(c, (i + 1) * SECTOR, px - size * 0.5, py - size * 0.2925, size, time, u, 10, 1, i);
    const a = angle + Math.PI / charts.length;
    star(c, Math.cos(a) * radius * 0.9, Math.sin(a) * radius * 0.9, k * (6 + 4 * pulse) * u, '#fff6dc', 0.93);
  }
  c.restore();
}
