// Run with npm run test:astra. Vite transpiles the same TypeScript as the browser.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
after(async () => server.close());
const { Flight, GOAL, HZ, makePlanet, PERFECT_SCORE, randomStream, SECTOR, sectorAt } =
  await server.ssrLoadModule('/src/lib/astra/flight.ts');
const { encodeRace, decodeRace, Ghost, readProfile, newRun, COMETS, PHOENIX, unlocked, saveLanding } =
  await server.ssrLoadModule('/src/lib/astra/profile.ts');
const waitFor = (game, test, seconds = 8) => {
  let remaining = Math.round(seconds * HZ);
  while (!test() && remaining-- > 0) game.step();
  assert.ok(test(), 'Unreachable state at stop ' + game.current.index + ' in ' + game.phase);
};
const shoot = (game, mode = 'perfect') => {
  assert.equal(game.phase, 'orbit');
  if (mode === 'miss') waitFor(game, () => Math.abs(game.error) > game.aperture + 0.15);
  else if (mode === 'perfect') waitFor(game, () => game.perfect);
  else waitFor(game, () => game.aligned && !game.perfect);
  assert.equal(game.launch(), true);
  assert.equal(game.launch(), false, 'No double-launch in flight');
  waitFor(game, () => game.phase === 'orbit' || game.phase === 'over' || game.phase === 'arrival', 2);
};
test('An early first attempt is always safe, then the shield covers one mistake', () => {
  const game = new Flight(930);
  shoot(game, 'miss');
  shoot(game, 'miss');
  assert.equal(game.shield, true);
  assert.equal(game.score, 0);
  shoot(game, 'normal');
  assert.equal(game.score, 10);
  shoot(game, 'miss');
  assert.equal(game.shield, false);
  assert.equal(game.phase, 'orbit');
  shoot(game, 'miss');
  assert.equal(game.phase, 'over');
  assert.equal(game.launch(), false);
  const tick = game.tick;
  for (let i = 0; i < 60; i++) game.step();
  assert.equal(game.tick, tick);
});
test('Three precise transfers restore a spent shield and a regular transfer breaks the chain', () => {
  const g = new Flight(1862);
  shoot(g);
  shoot(g, 'miss');
  assert.equal(g.streak, 0);
  shoot(g);
  shoot(g);
  assert.equal(g.shield, false);
  shoot(g);
  assert.ok(g.shield);
  assert.ok(g.wake);
  assert.equal(g.streak, 3);
  shoot(g, 'normal');
  assert.equal(g.current.index, 5);
  assert.equal(g.streak, 0);
  assert.equal(g.portals, 0);
});
test('A bullseye through a black hole skips a stop and grants a bonus', () => {
  const g = new Flight(1);
  const events = [];
  g.onAction = (event) => events.push(event);
  for (let i = 0; i < 5; i++) shoot(g);
  assert.equal(g.score, 260);
  assert.equal(g.current.index, 6);
  assert.equal(g.jumps, 5);
  assert.equal(g.portals, 1);
  assert.deepEqual(events.slice(-3), ['launch', 'warp', 'land']);
});
test('Planet paths and positions are finite and fair over 1,920 perfect transfers', () => {
  for (let seed = 0; seed < 64; seed++) {
    const g = new Flight(seed * 139);
    for (let n = 0; n < 30; n++) {
      assert.equal(g.target.index, g.current.index + 1);
      const x = g.current.x;
      const isPortal = g.target.portal;
      assert.ok(g.bullseye < g.aperture);
      const ticks = g.tick;
      shoot(g);
      assert.ok(g.tick - ticks < 5 * HZ);
      assert.ok(Number.isFinite(g.comet.x + g.comet.y));
      assert.ok(g.current.x > x + 240);
      assert.equal(g.current.index, n + 1 + g.portals);
      assert.equal(g.shortcut, isPortal);
      assert.ok(
        Math.abs(Math.hypot(g.comet.x - g.current.x, g.comet.y - g.current.y) - g.current.orbit) < 0.00001,
      );
    }
  }
});
test('A challenge replays every tap, free tutorial attempt, rescue and final position', () => {
  for (let seed = 0; seed < 20; seed++) {
    const g = new Flight(seed * 1452299),
      random = randomStream(seed);
    shoot(g, 'miss');
    for (let i = 0; i < 24; i++) {
      const n = Math.floor(random() * 97);
      for (let j = 0; j < n; j++) g.step();
      shoot(g, random() > 0.25 ? 'perfect' : 'normal');
    }
    shoot(g, 'miss');
    shoot(g, 'miss');
    assert.equal(g.phase, 'over');
    const code = encodeRace(g, seed % COMETS.length);
    assert.match(code, /^[a-zA-Z0-9_-]+$/);
    const decoded = decodeRace(code);
    assert.ok(decoded);
    assert.deepEqual(decoded.turns, g.turns);
    assert.equal(decoded.seed, g.seed);
    assert.equal(decoded.score, g.score);
    const rival = new Ghost(decoded);
    for (let i = 0; i < g.tick; i++) rival.step();
    assert.equal(rival.flight.score, g.score);
    assert.equal(rival.flight.phase, 'over');
    assert.deepEqual(rival.flight.comet, g.comet);
  }
});
test('Bad or oversized challenges and scores are ignored', () => {
  for (const code of ['', 'Z', 'ab!?', 'AA__', 'a'.repeat(1500), 'AQAAAAAAAQAAAQEAAAAA'])
    assert.equal(decodeRace(code), undefined);
  assert.equal(encodeRace(new Flight(1800), 0), '');
  assert.equal(readProfile().best, 0);
});
test('Daily mode gives the same planets to independent players', () => {
  const p = readProfile();
  const a = newRun('daily', p),
    b = newRun('daily', p);
  assert.equal(a.day, b.day);
  assert.equal(a.seed, b.seed);
  assert.deepEqual(makePlanet(a.seed, 16), makePlanet(b.seed, 16));
  assert.notDeepEqual(makePlanet(a.seed, 16), makePlanet(a.seed + 1, 16));
});
test('Leaving after a successful landing preserves a replayable personal ghost', () => {
  const g = new Flight(123123);
  shoot(g);
  const race = decodeRace(encodeRace(g, 0));
  assert.equal(race.score, 20);
  const rival = new Ghost(race);
  for (let i = 0; i <= g.tick; i++) rival.step();
  assert.equal(rival.flight.phase, 'over');
  assert.equal(rival.flight.score, g.score);
});

test('Two actual passages trigger a shield and then end the flight, including in replays', () => {
  for (let n = 0; n < 40; n++) {
    const g = new Flight(n * 7493);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 12 * HZ; j++) g.step();
      assert.equal(g.phase, 'orbit');
      assert.equal(g.lastPass, false);
      shoot(g);
    }
    const actions = [];
    g.onAction = (a) => actions.push(a);
    for (const phase of ['return', 'miss']) {
      let entries = 0;
      while (g.phase === 'orbit' && g.wait < 8 * HZ) {
        const inside = g.aligned;
        g.step();
        if (!inside && g.aligned) entries++;
        if (entries === 2 && g.aligned) assert.ok(g.lastPass);
      }
      assert.equal(entries, 2);
      assert.equal(g.phase, phase);
      assert.ok(g.timedOut);
      assert.equal(g.shield, false);
      waitFor(g, () => g.phase === 'orbit' || g.phase === 'over', 1);
    }
    assert.deepEqual(actions, ['lastPass', 'rescue', 'lastPass', 'miss', 'over']);
    const race = decodeRace(encodeRace(g, 0));
    assert.equal(race.score, g.score);
    const ghost = new Ghost(race);
    for (let i = 0; i < g.tick; i++) ghost.step();
    assert.equal(ghost.flight.phase, 'over');
    assert.deepEqual(ghost.flight.comet, g.comet);
  }
});

test('The two starting worlds drift in opposition and landing predictions meet moving orbits', () => {
  for (let n = 0; n < 40; n++) {
    const g = new Flight(n * 23089);
    const a = { ...g.current },
      b = { ...g.target };
    for (let i = 0; i < HZ; i++) g.step();
    const dx = g.current.x - a.x,
      dy = g.current.y - a.y;
    assert.ok(Math.hypot(dx, dy) > 13);
    assert.ok(dx * (g.target.x - b.x) + dy * (g.target.y - b.y) < 0);
    waitFor(g, () => g.perfect);
    g.launch();
    const expected = makePlanet(g.seed, g.target.index, g.tick + g.duration);
    waitFor(g, () => g.phase === 'orbit');
    assert.deepEqual(g.current, expected);
  }
});

test('The moving gate narrows gradually but remains playable late in a run', () => {
  const windows = [[], [], []];
  for (let n = 1; n <= 45; n++) {
    const g = new Flight(n * 72668);
    for (let i = 0; i < 30; i++) {
      const group = [0, 5, 29].indexOf(i);
      if (group !== -1) {
        waitFor(g, () => g.aligned);
        const begin = g.tick;
        waitFor(g, () => !g.aligned);
        windows[group].push(((g.tick - begin) * 1000) / HZ);
      }
      shoot(g);
    }
  }
  const [first, middle, late] = windows.map((w) => w.reduce((acc, t) => acc + t, 0) / w.length);
  assert.ok(first > 550 && first > 2 * middle && middle > 1.4 * late);
  assert.ok(Math.min(...windows[2]) >= 75);
});

test('Phoenix ends the journey once, with or without the last shortcut', () => {
  for (const how of ['normal', 'perfect']) {
    const g = new Flight(7875);
    const events = [];
    g.onAction = (a) => events.push(a);
    const jumps = how === 'perfect' ? 30 : GOAL;
    for (let i = 0; i < jumps; i++) shoot(g, how);
    assert.equal(g.phase, 'arrival');
    assert.equal(g.current.index, GOAL);
    assert.equal(sectorAt(GOAL), 'Phoenix');
    assert.equal(g.score, how === 'perfect' ? 2060 : 360);
    assert.ok(g.won);
    assert.equal(g.launch(), false);
    waitFor(g, () => g.phase === 'over', 3);
    assert.deepEqual(events.slice(-2), ['land', 'over']);
    assert.deepEqual(g.comet, { x: g.current.x, y: g.current.y });
    const tick = g.tick;
    for (let i = 0; i < HZ; i++) g.step();
    assert.equal(g.tick, tick);
    assert.equal(decodeRace(encodeRace(g, 0)).score, g.score);
  }
});

test('A checkpoint saves only completed charts, and the reward survives a restart', () => {
  let p = readProfile();
  assert.equal(unlocked({ ...p, visits: 500 }, PHOENIX), false);
  for (let start = 0; start < GOAL; start += SECTOR) {
    const initial = p;
    const run = newRun('free', p);
    assert.equal(run.startIndex, start);
    const game = new Flight(3431 + start, start);
    for (let i = 0; i < 9 * HZ; i++) game.step();
    assert.equal(game.phase, 'orbit');
    assert.equal(game.score, 0);
    for (let i = 0; i < 5; i++) {
      shoot(game);
      p = saveLanding(p, initial, game, run);
      assert.deepEqual(saveLanding(p, initial, game, run), p);
      assert.equal(p.visits, game.current.index);
      if (i < 4) assert.equal(p.checkpoint, start);
    }
    assert.equal(p.checkpoint, (start + SECTOR) % GOAL);
    assert.equal(unlocked(p, PHOENIX), start === GOAL - SECTOR);
    assert.equal(newRun('daily', p).startIndex, 0);
  }
  assert.equal(p.victories, 1);
  assert.equal(p.bestCrossing, 0);
  assert.equal(newRun('free', p).startIndex, 0);
});

test('Checkpoint duels start together without advancing either player’s main journey', () => {
  const g = new Flight(886, 30);
  for (let i = 0; i < 5; i++) shoot(g);
  const code = encodeRace(g, 2),
    race = decodeRace(code);
  assert.equal(race.startIndex, 30);
  assert.equal(race.skin, 2);
  const profile = { ...readProfile(), checkpoint: 12 };
  const duel = newRun('duel', profile, race);
  assert.equal(duel.startIndex, 30);
  const ghost = new Ghost(race);
  for (let i = 0; i < g.tick; i++) ghost.step();
  assert.equal(ghost.flight.phase, 'arrival');
  assert.deepEqual(ghost.flight.comet, g.comet);
  const updated = saveLanding(profile, profile, g, duel);
  assert.equal(updated.checkpoint, 12);
  assert.equal(updated.victories, 0);
  assert.equal(updated.bestCrossing, 0);
  assert.equal(updated.visits, 6);
  const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
  const invalid = btoa(binary[0] + String.fromCharCode(48) + binary.slice(2))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
  assert.equal(decodeRace(invalid), undefined);
});

test('Old profiles retain their comets and records, invalid saves cannot skip the journey', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let payload = { visits: 75, best: 3000, skin: 4, music: false, sound: true };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => (key === 'latin.ad-astra.v1' ? JSON.stringify(payload) : null) },
  });
  try {
    const original = readProfile();
    assert.equal(original.best, 3000);
    assert.equal(original.skin, 4);
    assert.equal(original.music, false);
    assert.equal(original.victories, 0);
    assert.equal(original.bestCrossing, 0);
    for (const checkpoint of [undefined, -6, 5, 6.5, 31, 36, 42, '12', null]) {
      payload = { ...payload, checkpoint, visits: 999, skin: PHOENIX, bestCrossing: PERFECT_SCORE };
      const p = readProfile();
      assert.equal(p.checkpoint, 0);
      assert.equal(p.bestCrossing, 0);
      assert.equal(p.skin, 0);
      assert.equal(new Flight(18, checkpoint).startIndex, 0);
    }
    payload = { ...payload, checkpoint: 24, victories: 1 };
    assert.equal(readProfile().skin, PHOENIX);
    assert.equal(readProfile().bestCrossing, PERFECT_SCORE);
    assert.equal(readProfile().checkpoint, 24);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('A complete daily run earns Phénix and a replayable personal best without moving the campaign', () => {
  assert.equal(PERFECT_SCORE, 2060);
  const before = { ...readProfile(), checkpoint: 18, visits: 18 };
  const route = newRun('daily', before);
  let saved = before;
  const g = new Flight(route.seed, route.startIndex);
  while (!g.won) {
    shoot(g);
    saved = saveLanding(saved, before, g, route);
    assert.equal(saved.checkpoint, 18);
    assert.equal(saved.victories, Number(g.won));
    assert.equal(saved.bestCrossing, g.won ? PERFECT_SCORE : 0);
  }
  assert.equal(saved.daily.score, PERFECT_SCORE);
  assert.ok(unlocked(saved, PHOENIX));
  const rival = new Ghost(newRun('daily', saved).rival);
  waitFor(g, () => g.phase === 'over', 3);
  for (let i = 0; i < g.tick; i++) rival.step();
  assert.equal(rival.flight.phase, 'over');
  assert.equal(rival.flight.score, PERFECT_SCORE);
  assert.deepEqual(rival.flight.comet, g.comet);
  const next = new Flight(route.seed);
  while (!next.won) shoot(next, 'normal');
  const slower = saveLanding(saved, saved, next, route);
  assert.equal(slower.bestCrossing, PERFECT_SCORE);
  assert.equal(slower.victories, 2);
  assert.deepEqual(slower.daily, saved.daily);
  assert.equal(newRun('free', slower).startIndex, 18);
});

test('Only old endless duel links can have turns after the last star', () => {
  const g = new Flight(87258);
  while (!g.won) shoot(g, 'normal');
  const data = Buffer.from(encodeRace(g, 1), 'base64url');
  const extended = Buffer.concat([data, Buffer.from([0, 81, 0, 33])]);
  assert.equal(decodeRace(extended.toString('base64url')), undefined);
  extended[0] = 2;
  const legacy = decodeRace(extended.toString('base64url'));
  assert.equal(legacy.startIndex, 0);
  assert.equal(legacy.skin, 1);
  assert.equal(legacy.score, g.score);
  assert.deepEqual(legacy.turns, g.turns);
  const ghost = new Ghost(legacy);
  for (let i = 0; i < g.tick + 3 * HZ; i++) ghost.step();
  assert.ok(ghost.flight.won);
  assert.equal(ghost.flight.phase, 'over');
});
