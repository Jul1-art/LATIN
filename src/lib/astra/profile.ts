import { Flight, HZ, isCheckpoint, PERFECT_SCORE, SECTOR } from './flight';

export const COMETS = [
  { name: 'Sol', color: '#ff903e', light: '#fff19a', unlock: 0 },
  { name: 'Glacies', color: '#2a95ff', light: '#94ffff', unlock: 5 },
  { name: 'Aurora', color: '#d449ff', light: '#ffb3dd', unlock: 15 },
  { name: 'Silva', color: '#17db85', light: '#d3ff7b', unlock: 36 },
  { name: 'Rubra', color: '#ff274f', light: '#ffb074', unlock: 70 },
  { name: 'Lux', color: '#9d91ff', light: '#fffde7', unlock: 120 },
  { name: 'Phénix', color: '#ff4967', light: '#ffec96', unlock: null },
];
export const PHOENIX = COMETS.length - 1;
export function unlocked(p: Pick<Profile, 'visits' | 'victories'>, i: number) {
  const item = COMETS[i];
  return !!item && (item.unlock === null ? p.victories > 0 : p.visits >= item.unlock);
}
export type Mode = 'free' | 'daily' | 'duel';
export interface Race {
  startIndex: number;
  seed: number;
  turns: number[];
  score: number;
  skin: number;
}
export interface Run {
  startIndex: number;
  mode: Mode;
  seed: number;
  day: string;
  rival?: Race;
}
export interface Profile {
  checkpoint: number;
  victories: number;
  bestCrossing: number;
  best: number;
  visits: number;
  skin: number;
  sound: boolean;
  music: boolean;
  daily: { day: string; score: number; replay: string };
}
const KEY = 'latin.ad-astra.v1';
const REPLAY_VERSION = 3;
const MAX_TURNS = 520;
const integer = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0);
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
}
export function readProfile(): Profile {
  let data: Partial<Profile> = {};
  try {
    data = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    /* Private storage can be unavailable. */
  }
  const visits = integer(data.visits);
  const victories = integer(data.victories);
  const checkpoint = integer(data.checkpoint);
  const crossing = integer(data.bestCrossing);
  let skin = integer(data.skin);
  if (!unlocked({ visits, victories }, skin)) skin = 0;
  return {
    checkpoint: isCheckpoint(checkpoint) ? checkpoint : 0,
    victories,
    bestCrossing: victories > 0 && crossing <= PERFECT_SCORE ? crossing : 0,
    best: integer(data.best),
    visits,
    skin,
    sound: data.sound !== false,
    music: data.music !== false,
    daily: {
      day: typeof data.daily?.day === 'string' ? data.daily.day : '',
      score: integer(data.daily?.score),
      replay: typeof data.daily?.replay === 'string' ? data.daily.replay : '',
    },
  };
}
export function persist(data: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* The in-memory profile still works. */
  }
}
export const bestFor = (p: Profile, run: Run) =>
  run.mode === 'daily' ? (p.daily.day === run.day ? p.daily.score : 0) : p.best;

export function newRun(mode: Mode, p: Profile, race?: Race): Run {
  const day = today();
  if (mode === 'duel' && race)
    return { mode: 'duel', seed: race.seed, day, startIndex: race.startIndex, rival: race };
  if (mode === 'daily') {
    const seed = Math.imul(Number(day.replaceAll('-', '')), 0x1a35db77) >>> 0;
    const saved = p.daily.day === day ? decodeRace(p.daily.replay) : undefined;
    return {
      mode,
      seed,
      day,
      startIndex: 0,
      rival: saved?.seed === seed && saved.startIndex === 0 ? saved : undefined,
    };
  }
  return { mode: 'free', startIndex: p.checkpoint, day, seed: Math.floor(Math.random() * 4294967296) };
}

// Derive cumulative counters from the start of the run, even when a landing
// is saved more than once. Only the main journey moves its checkpoints.
export function saveLanding(stored: Profile, before: Profile, game: Flight, run: Run): Profile {
  const { score, won, startIndex, current } = game;
  const cleared = Math.floor(current.index / SECTOR) * SECTOR;
  const finish = won && (run.mode === 'free' || startIndex === 0);
  return {
    ...stored,
    checkpoint: run.mode !== 'free' ? stored.checkpoint : won ? 0 : Math.max(before.checkpoint, cleared),
    victories: before.victories + Number(finish),
    bestCrossing: won && startIndex === 0 ? Math.max(stored.bestCrossing, score) : stored.bestCrossing,
    visits: before.visits + current.index - startIndex,
    best: Math.max(stored.best, score),
    daily:
      run.mode === 'daily' && score > bestFor(stored, run)
        ? { day: run.day, score, replay: encodeRace(game, stored.skin) }
        : stored.daily,
  };
}

// Portable replay. Each 16-bit value is the exact number of orbit ticks preceding
// one thrust. No personal details or external service are needed to race a friend.
export function encodeRace(game: Flight, skin: number) {
  if (
    !game.score ||
    game.turns.length > MAX_TURNS ||
    game.turns.some((t) => t > 65535) ||
    game.turns.reduce((sum, t) => sum + t, 0) > HZ * 3600
  )
    return '';
  const bytes = new Uint8Array(6 + game.turns.length * 2);
  const data = new DataView(bytes.buffer);
  data.setUint8(0, REPLAY_VERSION);
  // Three low bits select a comet, the high bits carry the starting chart.
  data.setUint8(1, (game.startIndex / SECTOR) * 8 + skin);
  data.setUint32(2, game.seed);
  game.turns.forEach((wait, i) => data.setUint16(6 + 2 * i, wait));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}
export function decodeRace(code: string): Race | undefined {
  if (!code || code.length > 1400 || !/^[a-zA-Z0-9_-]+$/.test(code)) return;
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
    const legacy = bytes[0] === 2;
    const skin = legacy ? bytes[1] : bytes[1] & 7;
    const startIndex = legacy ? 0 : (bytes[1] >> 3) * SECTOR;
    if (
      (!legacy && bytes[0] !== REPLAY_VERSION) ||
      !isCheckpoint(startIndex) ||
      !COMETS[skin] ||
      bytes.length < 8 ||
      bytes.length % 2 ||
      bytes.length > MAX_TURNS * 2 + 6
    )
      return;
    const data = new DataView(bytes.buffer),
      seed = data.getUint32(2);
    const turns = Array.from({ length: (bytes.length - 6) / 2 }, (_, i) => data.getUint16(6 + 2 * i));
    // Validate untrusted links by replaying a bounded amount of simulation. The
    // score is always calculated locally and cannot be specified by the link.
    if (turns.reduce((sum, t) => sum + t, 0) > HZ * 3600) return;
    const ghost = new Flight(seed, startIndex);
    for (const wait of turns) {
      // Older flights could run past the Sun. Keep the playable prefix of
      // those shared routes, including all the steps up to the final landing.
      if (legacy && ghost.won) break;
      if (ghost.phase !== 'orbit') return;
      for (let i = 0; i < wait; i++) {
        if (ghost.phase !== 'orbit') return;
        ghost.step();
      }
      // On a timeout the last simulation tick has already triggered the miss.
      if (ghost.phase === 'orbit') ghost.launch();
      while (ghost.phase !== 'orbit' && ghost.phase !== 'over') ghost.step();
    }
    if (!ghost.score) return;
    return { seed, startIndex, turns: ghost.turns, score: ghost.score, skin };
  } catch {
    return;
  }
}
export function sharedRace() {
  return decodeRace(new URL(location.href).searchParams.get('astra') || '');
}
export function raceUrl(code: string) {
  const url = new URL(location.pathname, location.origin);
  if (code) url.searchParams.set('astra', code);
  url.hash = 'jeu';
  return url.toString();
}
export class Ghost {
  flight: Flight;
  private turns: number[];
  constructor(race: Race) {
    this.flight = new Flight(race.seed, race.startIndex);
    this.turns = race.turns;
  }
  step() {
    const f = this.flight;
    // A personal record can end at the last landing if the player exits early.
    if (f.phase === 'orbit' && f.turns.length === this.turns.length) {
      f.phase = 'over';
      return;
    }
    if (f.phase === 'orbit' && f.wait === this.turns[f.turns.length]) f.launch();
    f.step();
  }
}
