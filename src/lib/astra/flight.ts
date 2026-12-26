// Coordinates are in the plane through the planet centres. One simulation tick is
// always 1/120 s, independently of display cadence, viewport and camera movement.
export const HZ = 120;
export const TAU = Math.PI * 2;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => (3 - 2 * t) * t * t;
const diff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export interface Point {
  x: number;
  y: number;
}
export interface Planet extends Point {
  index: number;
  orbit: number;
  body: number;
  tilt: number;
  surface: number;
  ring: boolean;
  portal: boolean;
  move: number;
  offset: number;
  home: Point;
  rate: number;
}
export type Phase = 'orbit' | 'flight' | 'warp' | 'return' | 'miss' | 'arrival' | 'over';
export type Action = 'launch' | 'rescue' | 'miss' | 'warp' | 'land' | 'over' | 'lastPass';
export const SECTOR = 6;
export const SKY = ['Lyra', 'Aquila', 'Orion', 'Cygnus', 'Draco', 'Phoenix'];
export const GOAL = SECTOR * SKY.length;
const pointsFor = (streak: number, shortcut: boolean) => 10 + Math.min(5, streak) * 10 + (shortcut ? 60 : 0);
// Each perfect portal replaces two ordinary stops with one bonus landing.
export const PERFECT_SCORE = Array.from({ length: GOAL - SKY.length }, (_, i) =>
  pointsFor(i + 1, (i + 1) % (SECTOR - 1) === 0),
).reduce((sum, points) => sum + points, 0);
export const sectorIndex = (index: number) => Math.min(SKY.length - 1, Math.floor(index / SECTOR));
export const sectorAt = (index: number) => SKY[sectorIndex(index)];
export const isCheckpoint = (index: number) =>
  Number.isInteger(index) && index >= 0 && index < GOAL && index % SECTOR === 0;

// A planet depends only on its course and index, even when a portal skips a stop.
export function randomStream(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const challenge = (index: number) => 1 - Math.exp(-index * 0.105);
export function makePlanet(seed: number, index: number, tick = 0): Planet {
  const random = randomStream(seed ^ Math.imul(index + 1, 0x4ca71b35));
  const portal = index % SECTOR === SECTOR - 1;
  const ring = !portal && (index === 0 || index % 3 === 2);
  const orbit = index === 0 ? 109 : index === 1 ? 98 : 88 + random() * 20;
  const surface = index < 3 ? index : (index + Math.floor(random() * 3) * 2) % 6;
  const level = challenge(index);
  const home = {
    x: index * 366 + (index < 2 ? 0 : random() * 50 - 25),
    y: index < 2 ? (index === 0 ? 42 : -42) : (random() - 0.5) * (112 - 48 * level),
  };
  // The first two planets deliberately travel in opposition, even for seeds
  // that would otherwise happen to give them almost identical phases.
  const offset = index < 2 ? randomStream(seed)() * TAU + index * Math.PI : random() * TAU;
  return locate(
    {
      index,
      orbit,
      portal,
      ring,
      surface,
      home,
      x: home.x,
      y: home.y,
      body: orbit * (portal ? 0.58 : ring ? 0.545 : 0.61 + 0.09 * random()),
      tilt: index === 0 ? -0.39 : (random() - 0.5) * 1.3,
      move: index < 2 ? 30 + index * 7 : 34 + random() * 15 + level * 29,
      rate: index < 2 ? 1.15 : 1 + random() * 0.46 + level * 0.73,
      offset,
    },
    tick,
  );
}
// Position is absolute, not integrated. A transfer, rescue and ghost can all
// predict the very same moving point at the tick at which they will arrive.
export function locate(planet: Planet, tick: number) {
  const phase = (tick / HZ) * planet.rate + planet.offset;
  planet.y = planet.home.y + planet.move * Math.sin(phase);
  planet.x = planet.home.x + planet.move * 0.43 * Math.cos(phase);
  return planet;
}
const polar = (center: Point, r: number, a: number): Point => ({
  x: center.x + r * Math.cos(a),
  y: center.y + r * Math.sin(a),
});
const bezier = (a: number, b: number, c: number, d: number, t: number) => {
  const s = 1 - t;
  return s * s * (s * a + 3 * t * b) + t * t * (3 * s * c + t * d);
};

export class Flight {
  readonly seed: number;
  readonly startIndex: number;
  current: Planet;
  target: Planet;
  phase: Phase = 'orbit';
  tick = 0;
  angle: number;
  direction = 1;
  comet: Point;
  score = 0;
  streak = 0;
  bestStreak = 0;
  perfects = 0;
  portals = 0;
  jumps = 0;
  shield = true;
  points = 0;
  rescued = false;
  lastPass = false;
  timedOut = false;
  precise = false;
  shortcut = false;
  turns: number[] = [];
  wait = 0;
  progress = 0;
  duration = 0;
  private from: Point;
  private c1: Point;
  private c2: Point;
  private to: Point;
  private landing: Planet;
  private entry = 0;
  private newDirection = 1;
  private startTick = 0;
  onAction?: (name: Action) => void;

  constructor(seed: number, startIndex = 0) {
    this.seed = seed >>> 0;
    this.startIndex = isCheckpoint(startIndex) ? startIndex : 0;
    this.current = makePlanet(seed, this.startIndex);
    this.target = makePlanet(seed, this.startIndex + 1);
    this.landing = this.target;
    this.angle = this.gate - 1.95;
    this.comet = polar(this.current, this.current.orbit, this.angle);
    this.from = this.c1 = this.c2 = this.to = this.comet;
  }

  // The centre of the gate is the release angle whose tangent crosses the target.
  private aimFrom(origin: Planet, target: Planet, direction: number) {
    const dx = target.x - origin.x,
      dy = target.y - origin.y;
    return Math.atan2(dy, dx) - direction * Math.acos(origin.orbit / Math.hypot(dx, dy));
  }
  get gate() {
    return this.aimFrom(this.current, this.target, this.direction);
  }
  private arrival(bearing: number) {
    const direction = this.newDirection;
    if (this.landing.index === GOAL) return bearing + Math.PI - direction * 0.6;
    const next = makePlanet(this.seed, this.landing.index + 1, this.tick + this.duration);
    const gate = this.aimFrom(this.landing, next, direction);
    const preferred = bearing + Math.PI - direction * (0.52 + 0.27 * Math.sin(this.landing.offset));
    const remaining = (direction * (gate - preferred) + 2 * TAU) % TAU;
    return gate - direction * clamp(remaining, 1.94, 3.67);
  }
  get error() {
    return diff(this.angle, this.gate);
  }
  get difficulty() {
    return challenge(this.current.index);
  }
  get won() {
    return this.current.index === GOAL;
  }
  get limited() {
    return this.jumps > 0 && this.current.index >= 2;
  }
  get aperture() {
    return this.jumps === 0 ? 0.48 : 0.344 - 0.142 * this.difficulty;
  }
  get bullseye() {
    return this.jumps === 0 ? 0.143 : 0.124 - 0.057 * this.difficulty;
  }
  get aligned() {
    return this.phase === 'orbit' && Math.abs(this.error) <= this.aperture;
  }
  get perfect() {
    return this.phase === 'orbit' && Math.abs(this.error) <= this.bullseye;
  }
  get wake() {
    return this.streak >= 3;
  }
  get time() {
    return this.tick / HZ;
  }
  get destination() {
    return this.landing;
  }

  private travel(phase: Phase, seconds: number) {
    this.phase = phase;
    this.startTick = this.tick;
    this.duration = Math.round(HZ * seconds);
    this.progress = 0;
  }
  private circle() {
    this.comet.x = this.current.x + Math.cos(this.angle) * this.current.orbit;
    this.comet.y = this.current.y + Math.sin(this.angle) * this.current.orbit;
  }

  // Called on pointer-down or key-down, without waiting for a React render.
  launch(timedOut = false) {
    if (this.phase !== 'orbit') return false;
    this.timedOut = timedOut;
    this.lastPass = false;
    this.turns.push(this.wait);
    this.wait = 0;
    this.from = { ...this.comet };
    this.precise = this.perfect;
    this.shortcut = this.precise && this.target.portal;
    this.rescued = false;
    this.points = 0;
    const tangent = this.angle + this.direction * Math.PI * 0.5;
    // A tiny margin on the trailing edge compensates for one displayed frame of input lag.
    const grace = this.error * this.direction > 0 ? 0.032 : 0.01;
    if (timedOut || Math.abs(this.error) > this.aperture + grace) {
      this.streak = 0;
      this.rescued = this.jumps === 0 || this.shield;
      if (this.jumps > 0) this.shield = false;
      this.travel(this.rescued ? 'return' : 'miss', this.rescued ? 0.68 : 0.65);
      if (this.rescued) {
        const home = locate({ ...this.current }, this.tick + this.duration);
        const aim = locate({ ...this.target }, this.tick + this.duration);
        this.entry = this.aimFrom(home, aim, this.direction) - this.direction * 2.1;
        this.to = polar(home, home.orbit, this.entry);
        this.c1 = polar(this.from, 182, tangent);
        this.c2 = polar(this.to, 140, this.entry - this.direction * 0.71);
      } else {
        this.c1 = polar(this.from, 114, tangent);
        this.c2 = polar(this.from, 240, tangent);
        this.to = polar(this.from, 390, tangent);
      }
      this.onAction?.(this.rescued ? 'rescue' : 'miss');
      return true;
    }
    this.travel('flight', (0.54 - this.difficulty * 0.107) * (this.wake ? 0.83 : 1));
    this.landing = locate({ ...this.target }, this.tick + this.duration);
    this.newDirection =
      this.landing.index >= SECTOR && Math.cos(this.landing.offset) > 0.45 ? this.direction : -this.direction;
    const bearing = Math.atan2(this.landing.y - this.current.y, this.landing.x - this.current.x);
    this.entry = this.arrival(bearing);
    this.to = this.shortcut ? this.landing : polar(this.landing, this.landing.orbit, this.entry);
    this.c1 = polar(this.from, 132, tangent);
    this.c2 = this.shortcut
      ? polar(this.to, 105, this.entry)
      : polar(this.to, 83, this.entry - this.newDirection * Math.PI * 0.5);
    this.onAction?.('launch');
    return true;
  }

  private warp() {
    this.travel('warp', 0.45);
    const incoming = Math.atan2(this.comet.y - this.c2.y, this.comet.x - this.c2.x);
    this.from = { ...this.comet };
    this.landing = makePlanet(this.seed, this.target.index + 1, this.tick + this.duration);
    this.entry = this.arrival(0);
    this.to = polar(this.landing, this.landing.orbit, this.entry);
    this.c1 = polar(this.from, 141, incoming);
    this.c2 = polar(this.to, 102, this.entry - this.newDirection * Math.PI * 0.5);
    this.onAction?.('warp');
  }

  private land() {
    this.direction = this.newDirection;
    this.angle = this.entry;
    this.current = this.landing;
    if (this.won) this.travel('arrival', 2.8);
    else {
      this.target = makePlanet(this.seed, this.current.index + 1, this.tick);
      this.phase = 'orbit';
      this.progress = 0;
    }
    this.jumps++;
    if (this.shortcut) this.portals++;
    this.streak = this.precise ? this.streak + 1 : 0;
    if (this.precise) this.perfects++;
    if (this.streak && this.streak % 3 === 0) this.shield = true;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.points = pointsFor(this.streak, this.shortcut);
    this.score += this.points;
    this.circle();
    this.onAction?.('land');
  }

  step() {
    if (this.phase === 'over') return;
    const previous = this.phase === 'orbit' ? this.error * this.direction : 0;
    this.tick++;
    // Lock the last star in place as the comet spirals into its centre. The
    // final landing is scored and saved before the celebration can be closed.
    if (this.phase === 'arrival') {
      const u = (this.progress = clamp((this.tick - this.startTick) / this.duration));
      const inward = clamp(u / 0.55);
      this.angle = this.entry + this.direction * TAU * (inward * 0.54 + inward ** 2 * 0.76);
      this.comet = polar(this.current, this.current.orbit * (1 - smooth(inward)), this.angle);
      if (u === 1) {
        this.phase = 'over';
        this.onAction?.('over');
      }
      return;
    }
    locate(this.current, this.tick);
    locate(this.target, this.tick);
    if (this.phase === 'orbit') {
      this.wait++;
      const focus = smooth(clamp((Math.abs(this.error) - this.aperture) / 0.36));
      const inside = this.jumps === 0 ? 1.24 : 1.92 + this.difficulty * 1.48 + (this.wake ? 0.1 : 0);
      const outside = 2.33 + 1.53 * this.difficulty + (this.wake ? 0.26 : 0);
      this.angle = (this.angle + (this.direction * lerp(inside, outside, focus)) / HZ) % TAU;
      this.circle();
      const limit = this.aperture + 0.053;
      // Count real crossings, not elapsed seconds: a drifting gate must offer
      // exactly two chances. The first two stops remain a safe practice area.
      if (this.limited && previous < limit && this.error * this.direction >= limit) {
        if (this.lastPass) this.launch(true);
        else {
          this.lastPass = true;
          this.onAction?.('lastPass');
        }
      }
      return;
    }
    const t = (this.progress = clamp((this.tick - this.startTick) / this.duration));
    const { from: a, c1: b, c2: c, to: d } = this;
    this.comet.x = bezier(a.x, b.x, c.x, d.x, t);
    this.comet.y = bezier(a.y, b.y, c.y, d.y, t);
    if (t < 1) return;
    if (this.phase === 'flight' && this.shortcut) this.warp();
    else if (this.phase === 'return') {
      this.phase = 'orbit';
      this.angle = this.entry;
      this.progress = 0;
      this.circle();
    } else if (this.phase === 'miss') {
      this.phase = 'over';
      this.onAction?.('over');
    } else this.land();
  }
}
