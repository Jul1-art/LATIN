// Art source for Ad Astra. Run with Node and FFmpeg to regenerate the shipped WebP maps.
// The runtime only uploads the textures. No noise generation takes place on the player's device.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { Worker, isMainThread, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

const dest = 'public/assets/astra/';
const maps = { nebula: [2560, 1600, 91], clouds: [1792, 896, 85], strata: [1024, 512, 84] };
const { abs, floor, min, max, sin, cos, exp, sqrt, PI, pow } = Math;
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, k) => a + k * (b - a);
const saturate = (x) => min(1, max(0, x));
const clip = (v) => max(0, min(255, v + 0.5)) | 0;
const rand = (seed) => () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
const random = rand(430958031);
const table = Float32Array.from({ length: 1024 * 1024 }, () => random() * 2 - 1);
function noise(x, y, period = 1024) {
  const a = floor(x),
    b = floor(y),
    fx = smooth(x - a),
    fy = smooth(y - b);
  const x0 = a & (period - 1) & 1023,
    x1 = (a + 1) & (period - 1) & 1023;
  const y0 = (b & 1023) << 10,
    y1 = ((b + 1) & 1023) << 10;
  return mix(mix(table[x0 + y0], table[x1 + y0], fx), mix(table[x0 + y1], table[x1 + y1], fx), fy);
}
function fbm(x, y, count, rough = 0.56, period = 0) {
  let value = 0,
    amp = 0.61;
  for (let i = 0; i < count; i++) {
    value += noise(x, y, period || 1024) * amp;
    const prev = x;
    if (period) {
      x = x * 2 + 26.93;
      y = y * 2 + 16.31;
      period *= 2;
    } else {
      x = x * 1.66 - y * 1.14 + 32.42;
      y = prev * 1.14 + y * 1.66 + 21.55;
    }
    amp *= rough;
  }
  return value;
}
const gauss = (x) => exp(-x * x);
function sky(x, y) {
  // Intertwined filaments of cool dust, with small regions lit by hot young stars.
  const u = x * 1.6,
    v = y;
  const a = fbm(u * 2 + 7.5, v * 2 + 19.4, 7),
    b = fbm(u * 2 - 15.7, v * 2 + 17, 7);
  const q = fbm(u * 4 + a, v * 4 + b, 8),
    p = fbm(u * 4 + b + 17, v * 4 + a - 1, 8);
  const s = u * 6 + q * 0.85 + a * 1.1,
    t = v * 6 + p * 0.85 + b * 1.1;
  const m = fbm(s, t, 9, 0.62),
    n = fbm(s * 3 + 5.7, t * 3 + 3.1, 7, 0.59);
  const dust = fbm(s * 6 + 4, t * 6 + 5, 7, 0.66);
  const strip = v - 1.14 + u * 0.64 + a * 0.17 + b * 0.065 + q * 0.05;
  const band = gauss(strip / 0.24),
    fil = gauss((strip + 0.03 * m) / 0.09);
  const band2 = gauss((v + 0.6 * u - 1.55 + b * 0.24 + p * 0.05) / 0.11);
  const plume = gauss((u - 1.19) / 0.33) * gauss((v - 0.42) / 0.46);
  const haze = gauss((u - 0.72) / 0.65) * gauss((v - 0.61) / 0.39);
  const width = 0.27 + 0.73 * smooth(saturate((x - 0.12) * 2.1));
  const gas = saturate(0.5 + m * 0.66 + n * 0.28 + q * 0.11 + dust * 0.12);
  const d = (0.19 + gas * gas * 1.75) * (band * 0.72 + fil * 0.65 + 0.4 * plume + 0.21 * haze) * width;
  const dark = 1 - 0.88 * smooth(saturate((0.29 - m * 0.85 + p * 0.2 - n * 0.65 + dust * 0.42 - 0.34) * 1.9));
  const purple = (0.45 - 0.38 * b + 0.75 * p) * d;
  const hot =
    (gauss((u - 1.33) / 0.33) * gauss((v - 0.27) / 0.25) +
      0.8 * gauss((u - 0.88) / 0.32) * gauss((v - 0.72) / 0.16)) *
    pow(gas, 3) *
    fil *
    2.1;
  const cyan = (0.5 + 0.5 * gauss((v - 0.53) / 0.18)) * d;
  const shadow = 0.58 + 0.42 * dark;
  const grain = noise(x * 4352, y * 2821) * 1.5;
  const r = 3.7 + 3 * haze + (17 * d + purple * 28 + 111 * hot + band2 * (6 + 14 * m)) * shadow;
  const g = 6.7 + 5 * haze + (34 * cyan + 16 * d + 69 * hot + band2 * (6 + 11 * m)) * shadow;
  const l = 17 + 9 * haze + (62 * cyan + 16 * purple + 34 * d + 25 * hot + band2 * (17 + 29 * m)) * shadow;
  return [r + grain, g + grain, l + grain];
}
function globe(u, v, terrestrial) {
  // Equirectangular maps with longitude wrapping, streaks and locally spinning storms.
  let x = u * 16,
    y = v * 8;
  if (terrestrial) {
    const a = fbm(x * 0.25 + 5, y * 0.25 + 9, 8, 0.57, 4),
      b = fbm(x * 0.5, y * 0.5 + 19, 8, 0.55, 8);
    const shore = fbm(x + b * 0.9, y + a * 2.3, 8, 0.63, 16) + 0.52 * a;
    const shelf = fbm(x * 4 + a * 3, y * 4 + shore, 7, 0.59, 64);
    const sea = smooth(saturate(0.52 + shore * 8));
    const relief = fbm(x * 8 + b * 4, y * 8 + shelf, 6, 0.61, 128);
    const stratus = fbm(x * 2 + a * 7, y * 3 + b * 4, 8, 0.62, 32);
    const cloud = smooth(saturate((stratus + a * 0.2 - 0.14) * 2.2));
    const depth =
      0.26 + shore * 0.36 + (shelf * 0.24 + relief * 0.17) * (0.1 + sea) + 0.24 * sea + 0.15 * gauss(shore * 12);
    const base = 255 * saturate(depth);
    return [base, cloud * 255, saturate(0.5 + relief * 0.45 + shore * 0.6) * 255];
  }
  let dx = 0,
    dy = 0;
  for (const [cx, cy, size, spin] of storms) {
    const a = (((x - cx + 24) % 16) - 8) * 0.62,
      b = y - cy,
      rr = (a * a + b * b) / (size * size);
    if (rr > 3.8) continue;
    const angle = spin * exp(-rr * 1.4),
      c = cos(angle) - 1,
      s = sin(angle);
    dx += (a * c - b * s) * 1.6;
    dy += b * c + a * s;
  }
  const swirl = fbm(x + 3, y + 3, 6, 0.58, 16),
    wind = fbm(x * 2 + 5, y * 5 + 7, 6, 0.55, 32);
  x += dx + swirl * 0.25;
  y += dy + swirl * 0.105 + wind * 0.039;
  const curls = fbm(x * 4, y * 9, 6, 0.64, 64),
    wisps = fbm(x * 8 + curls, y * 20, 5, 0.63, 128);
  y += curls * 0.058 + wisps * 0.015;
  const macro = fbm(x * 0.25, y * 2.1 + 5.9, 6, 0.47, 4);
  const linear = fbm(x * 0.5 + 3, y * 10, 6, 0.6, 8),
    fine = fbm(x * 2 + 2, y * 44, 4, 0.65, 32);
  const height =
    0.49 +
    0.21 * cos(y * 4.9 + swirl * 0.38) +
    0.13 * sin(y * 11.6 + 0.6) +
    0.28 * macro +
    0.13 * linear +
    0.07 * fine +
    0.095 * curls +
    0.053 * wisps;
  const cloud = 0.5 + 0.41 * wind + 0.25 * linear + 0.25 * fine + 0.35 * curls + 0.125 * wisps;
  return [
    255 * saturate(height),
    255 * saturate(cloud),
    255 * saturate(0.5 + 0.35 * macro + 0.22 * swirl + 0.18 * wisps + 0.14 * curls),
  ];
}
const storms = Array.from({ length: 33 }, () => [
  16 * random(),
  1 + 6 * random(),
  0.09 + 0.29 * random(),
  (random() > 0.5 ? -1 : 1) * (1.6 + random() * 2.4),
]);
storms.push([7.25, 3.29, 0.52, 3.6], [9.8, 4.4, 0.39, -3.1]);
function stars(buf, w, h) {
  const seeds = rand(34816501);
  for (let i = 0; i < 19000; i++) {
    const x = seeds() * w,
      y = seeds() * h;
    const bright = seeds() ** 7;
    const kind = seeds(),
      hue = kind > 0.92 ? [1, 0.82, 0.65] : kind < 0.46 ? [0.62, 0.8, 1] : [0.91, 0.96, 1];
    const scale = i < 25 ? 1.24 + seeds() * 0.46 : 0.25 + bright * 0.51;
    const r = Math.ceil(scale * (i < 25 ? 18 : 5));
    const mag = i < 25 ? 400 : 35 + 175 * bright;
    for (let iy = max(0, floor(y) - r); iy < min(h, floor(y) + r + 1); iy++)
      for (let ix = max(0, floor(x) - r); ix < min(w, floor(x) + r + 1); ix++) {
        const dx = (ix - x) / scale,
          dy = (iy - y) / scale,
          d2 = dx * dx + dy * dy;
        let value = exp(-d2 * 1.1) + 0.08 * exp(-d2 / 10);
        if (i < 25)
          value +=
            0.035 * exp(-d2 / 75) +
            0.15 * (exp(-dx * dx * 3 - (dy * dy) / 43) + exp((-dx * dx) / 43 - dy * dy * 3));
        const j = (iy * w + ix) * 3;
        for (let c = 0; c < 3; c++) buf[j + c] = clip(buf[j + c] + value * mag * hue[c]);
      }
  }
}
if (!isMainThread) {
  const { name, from, to, raw } = workerData;
  const [w, h] = maps[name],
    buf = new Uint8Array(raw);
  for (let y = from; y < to; y++)
    for (let x = 0; x < w; x++) {
      const v = name === 'nebula' ? sky(x / w, y / h) : globe(x / w, y / h, name === 'strata');
      const i = (x + w * y) * 3;
      buf[i] = clip(v[0]);
      buf[i + 1] = clip(v[1]);
      buf[i + 2] = clip(v[2]);
    }
} else {
  mkdirSync(dest, { recursive: true });
  for (const [name, [w, h, quality]] of Object.entries(maps)) {
    if (process.argv.length > 2 && !process.argv.includes(name)) continue;
    const raw = new SharedArrayBuffer(w * h * 3),
      count = min(10, availableParallelism());
    await Promise.all(
      Array.from(
        { length: count },
        (_, i) =>
          new Promise((resolve, reject) => {
            const thread = new Worker(new URL(import.meta.url), {
              workerData: { name, from: floor((i * h) / count), to: floor(((i + 1) * h) / count), raw },
            });
            thread.on('error', reject);
            thread.on('exit', (code) => (code ? reject(new Error('Worker failed')) : resolve()));
          }),
      ),
    );
    const data = Buffer.from(raw);
    if (name === 'nebula') stars(data, w, h);
    const result = spawnSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgb24',
        '-s',
        w + 'x' + h,
        '-i',
        'pipe:0',
        '-frames:v',
        '1',
        '-c:v',
        'libwebp',
        '-quality',
        '' + quality,
        '-compression_level',
        '6',
        dest + name + '.webp',
      ],
      { input: data },
    );
    if (result.status !== 0) throw result.error || new Error(result.stderr.toString());
    console.log('Rendered ' + name);
  }
}
