import {
  clamp,
  Flight,
  GOAL,
  HZ,
  lerp,
  locate,
  makePlanet,
  SECTOR,
  sectorIndex,
  smooth,
  TAU,
  type Action,
  type Planet,
  type Point,
} from './flight';
import { Sky } from './sky';
import { Bursts, comet, dot, glow, star } from './light';
import { COMETS } from './profile';
import { drawChart, drawCrown } from './constellations';

const gold = '#ffba58',
  blue = '#86dfff';
const hues = ['#5eafff', '#ff9656', '#cc81ff', '#63ffda', '#ffcc79', '#ff75b9'];
const curve = (t: number) => 1 - (1 - clamp(t)) ** 3;
const plus = (p: Point, r: number, a: number) => ({ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) });
const mid = (p: Point, q: Point) => ({ x: lerp(p.x, q.x, 0.48), y: lerp(p.y, q.y, 0.48) });

export class FlightScene extends Sky {
  chart = { x: 0, y: 0, width: 0 };
  private fx = new Bursts();
  private trail: Point[] = [];
  private ghostTrail: Point[] = [];
  private last: Planet | null = null;
  private pos: Point = { x: 0, y: 0 };
  private zoom = 1;
  private vertical = false;
  private cx = 0;
  private cy = 0;
  private lastLand = -1;
  private changeAt = -10;
  private stepsGained = 1;
  private next: Planet | null = null;
  private focusFrom: Point = { x: 0, y: 0 };
  private focusTo: Point = { x: 0, y: 0 };
  private scale = 1;
  private angle = 0;
  private time = 0;
  private reduced = false;
  private gaze: Point = { x: 0, y: 0 };
  private ready = false;
  private project = (p: Point): Point => {
    const dx = (p.x - this.pos.x) * this.scale,
      dy = (p.y - this.pos.y) * this.scale;
    return this.vertical ? { x: this.cx + dy, y: this.cy - dx } : { x: this.cx + dx, y: this.cy + dy };
  };
  reset(game: Flight, reduced: boolean) {
    this.worlds.enableSky();
    this.setReduced(reduced);
    this.eye.x = this.eye.y = 0;
    this.look(0, 0);
    this.last = null;
    this.next = makePlanet(game.seed, game.startIndex + 2);
    this.lastLand = -1;
    this.changeAt = -10;
    this.stepsGained = 1;
    this.time = 0;
    this.fx.clear();
    this.trail.length = 0;
    this.ghostTrail.length = 0;
    this.pos = mid(game.current, game.target);
    this.focusFrom = { ...this.pos };
    this.zoom = 1;
    this.ready = true;
    this.primeTrail(game);
  }
  setReduced(value: boolean) {
    this.reduced = value;
    if (value) {
      this.eye.x = this.eye.y = 0;
      this.look(0, 0);
    }
  }
  look(x: number, y: number) {
    this.gaze.x = x;
    this.gaze.y = y;
  }
  private primeTrail(game: Flight) {
    for (let i = 0; i < 60; i++)
      this.trail.push(plus(game.current, game.current.orbit, game.angle - game.direction * i * 0.019));
  }
  step(game: Flight, ghost?: Flight) {
    this.time = game.time;
    if (!this.reduced) {
      this.eye.x = lerp(this.eye.x, this.gaze.x, 0.049);
      this.eye.y = lerp(this.eye.y, this.gaze.y, 0.049);
    }
    this.trail.unshift({ ...game.comet });
    this.trail.length = Math.min(this.trail.length, game.wake ? 73 : 53);
    if (ghost && ghost.phase !== 'over') {
      this.ghostTrail.unshift({ ...ghost.comet });
      this.ghostTrail.length = Math.min(this.ghostTrail.length, 33);
    }
    this.fx.step(1 / HZ);
    if (game.phase === 'flight' || game.phase === 'warp') {
      const t = smooth(game.progress) * 0.73;
      this.pos.x = lerp(this.focusFrom.x, this.focusTo.x, t);
      this.pos.y = lerp(this.focusFrom.y, this.focusTo.y, t);
    } else if (game.phase !== 'miss' && game.phase !== 'over') {
      const target = game.won ? game.current : mid(game.current, game.target);
      const k = game.time - this.lastLand < 0.5 ? 0.086 : 0.042;
      this.pos.x = lerp(this.pos.x, target.x, k);
      this.pos.y = lerp(this.pos.y, target.y, k);
    }
  }
  effect(action: Action, game: Flight, skin: number) {
    const p = game.comet,
      t = game.time,
      color = COMETS[skin].color;
    const burst = (tint: string, amount: number, radius: number) =>
      this.fx.emit(p, t, tint, this.reduced ? 6 : amount, radius);
    if (action === 'launch') {
      this.last = game.current;
      this.focusFrom = { ...this.pos };
      this.next =
        game.target.index < GOAL ? makePlanet(game.seed, game.target.index + 1, game.tick + game.duration) : null;
      this.focusTo = game.shortcut || !this.next ? game.destination : mid(game.destination, this.next);
      burst(game.precise ? gold : color, game.precise ? 32 : 16, game.precise ? 99 : 67);
    } else if (action === 'warp') {
      this.focusFrom = { ...this.pos };
      burst('#dd9fff', 93, 228);
      this.next =
        game.destination.index < GOAL
          ? makePlanet(game.seed, game.destination.index + 1, game.tick + game.duration)
          : null;
      this.focusTo = this.next ? mid(game.destination, this.next) : game.destination;
    } else if (action === 'land') {
      this.lastLand = t;
      if (!game.won && game.current.index % SECTOR === 0) {
        this.changeAt = t;
        this.stepsGained = game.shortcut ? 2 : 1;
      }
      this.next = !game.won && game.target.index < GOAL ? makePlanet(game.seed, game.target.index + 1) : null;
      burst(
        game.shortcut ? '#e686ff' : game.precise ? gold : blue,
        game.precise ? 59 : 27,
        game.precise ? 147 : 93,
      );
    } else if (action === 'rescue') burst('#a4f4ff', 34, 104);
    else if (action === 'miss') burst('#ff6775', 63, 140);
  }
  private system(p: Planet, opacity: number) {
    const pos = this.project(p),
      s = this.scale;
    const r = p.body * s,
      extent = r * 2.1;
    if (
      pos.x < -extent ||
      pos.y < -extent ||
      pos.x > this.width + extent ||
      pos.y > this.height + extent ||
      opacity < 0.012
    )
      return;
    const t = this.reduced ? 0 : this.time;
    if (p.index === GOAL) {
      this.worlds.draw(pos.x, pos.y, r, 4, -0.43, t * 0.042, 0, false, opacity, 0.29, true);
      this.c.save();
      this.c.globalCompositeOperation = 'lighter';
      glow(this.c, pos.x, pos.y, 3.2 * r, '#ff9233', opacity * (0.38 + 0.065 * Math.sin(t * 3)));
      this.c.restore();
      return;
    }
    const axis = t * 0.79 + p.offset;
    const tilt = p.tilt + 0.078 * Math.sin(axis);
    const pitch = 0.302 + 0.065 * Math.cos(axis * 0.87);
    const spin = p.offset * 0.113 + t * (p.portal ? 0.14 : 0.043 + 0.006 * (p.index % 4));
    // An inclined satellite crosses the face of its planet, then slips behind
    // it. Drawing the far half first keeps the surface occlusion correct.
    const moon = !p.portal && p.index % 2 === 0;
    const a = t * (0.93 + p.rate * 0.14) + p.offset;
    const mx = r * 1.37 * Math.cos(a),
      my = r * 0.71 * Math.sin(a);
    const orbit = tilt - 0.7;
    const satellite = () =>
      this.worlds.draw(
        pos.x + mx * Math.cos(orbit) - my * Math.sin(orbit),
        pos.y + mx * Math.sin(orbit) + my * Math.cos(orbit),
        r * 0.128,
        6,
        0.2,
        -a * 0.11,
        0,
        false,
        opacity * 0.97,
      );
    if (moon && my < 0) satellite();
    this.worlds.draw(pos.x, pos.y, r, p.surface, tilt, spin, p.ring ? 1.65 : 0, p.portal, opacity, pitch);
    if (moon && my >= 0) satellite();
  }
  private ellipse(p: Point, r: number, color: string, alpha: number, thick = 1, start = 0, end = TAU) {
    const c = this.c;
    c.globalAlpha = alpha;
    c.lineWidth = thick;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(p.x, p.y, r, start, end);
    c.stroke();
  }
  private guidance(game: Flight, current: Point, dest: Point, alpha: number) {
    const { c, scale: s, time: t } = this;
    const r = game.current.orbit * s,
      rd = game.target.orbit * s;
    const gate = game.gate + this.angle,
      hit = game.aperture,
      bull = game.bullseye;
    const aligned = game.aligned,
      exact = game.perfect;
    const tint = game.target.portal ? '#ef9aff' : game.lastPass ? '#ff794c' : gold;
    const line = aligned ? '#fff7ce' : tint;
    const thick = clamp(s * 6.2, 4.6, 12.9);
    c.save();
    c.lineCap = 'round';
    this.ellipse(dest, rd, hues[game.target.surface], 0.29 * alpha, 1.1);
    c.setLineDash([1, 6]);
    this.ellipse(dest, rd + 4, '#d1eaff', 0.5 * alpha, 1.2);
    c.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const a = t * 0.35 + (i * TAU) / 3;
      const p = plus(dest, rd, a);
      dot(c, p.x, p.y, 1.9, '#c2eaff', 0.88 * alpha);
    }
    this.ellipse(current, r, '#bbdefa', 0.49 * alpha, 1.25);
    if (game.lastPass) {
      const warning = this.reduced ? 1 : 0.68 + 0.29 * Math.cos(t * 6.2);
      this.ellipse(current, r + thick * 0.9, '#ff835e', 0.48 * warning * alpha, 1.8);
    }
    const start = plus(current, r, gate);
    const dx = dest.x - start.x,
      dy = dest.y - start.y;
    const bearing = Math.atan2(dy, dx);
    const distance = Math.hypot(dx, dy) - rd;
    const pulse = 0.5 + 0.5 * Math.cos(t * 4.45);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const u = (i / 26 + t * 0.24) % 1;
      const p = plus(start, distance * u, bearing);
      dot(
        c,
        p.x,
        p.y,
        (1.2 + Number(aligned) * 0.5) * clamp(s, 0.82, 1.4),
        line,
        (aligned ? 0.7 : 0.39) * Math.sin(Math.PI * u) ** 0.55 * alpha,
      );
    }
    const speed = (t * 0.77) % 1;
    const marker = plus(start, distance * (0.19 + speed * 0.66), bearing);
    const len = clamp(s * 5, 4, 8);
    const left = plus(marker, -len, bearing - 0.67),
      right = plus(marker, -len, bearing + 0.67);
    c.globalAlpha = alpha * (0.4 + 0.55 * Math.sin(speed * Math.PI));
    c.strokeStyle = line;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(left.x, left.y);
    c.lineTo(marker.x, marker.y);
    c.lineTo(right.x, right.y);
    c.stroke();
    // Bright coasts of the gate mark the whole safe zone. The narrow diamond is
    // worth a perfect launch and becomes a shortcut at a black hole.
    for (const [width, opacity] of [
      [5, 0.055],
      [3, 0.11],
      [1.75, 0.25],
    ]) {
      this.ellipse(
        current,
        r,
        tint,
        opacity * alpha * (aligned ? 1.48 : 1),
        width * thick,
        gate - hit,
        gate + hit,
      );
    }
    this.ellipse(current, r, tint, alpha * 0.92, thick, gate - hit, gate + hit);
    this.ellipse(current, r, '#fff9cc', alpha * 0.9, thick * 0.37, gate - hit, gate + hit);
    this.ellipse(current, r, '#fffef2', alpha, thick * 1.03, gate - bull, gate + bull);
    for (const a of [gate - hit, gate + hit]) {
      const pt = plus(current, r, a);
      const a0 = plus(current, r - thick * 1.32, a),
        a1 = plus(current, r + thick * 1.32, a);
      c.strokeStyle = '#ffdd88';
      c.globalAlpha = alpha;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(a0.x, a0.y);
      c.lineTo(a1.x, a1.y);
      c.stroke();
      glow(c, pt.x, pt.y, thick * 3.8, tint, 0.62 * alpha);
    }
    glow(c, start.x, start.y, thick * (5 + pulse * 1.3), tint, alpha * (aligned ? 0.8 : 0.45));
    star(c, start.x, start.y, thick * (exact ? 2.8 : 1.93), '#fffbe1', alpha, 1);
    if (aligned)
      this.ellipse(current, r + thick * 1.97, tint, (0.45 + pulse * 0.4) * alpha, 1.4, gate - hit, gate + hit);
    const a = game.angle + this.angle + game.direction * 0.32;
    if (Math.abs(game.error) > 0.84) {
      const arrow = plus(current, r, a);
      const angle = a + game.direction * Math.PI * 0.5;
      const b = plus(arrow, -len, angle - 0.62),
        e = plus(arrow, -len, angle + 0.62);
      c.globalAlpha = 0.82 * alpha;
      c.strokeStyle = '#e9f5ff';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(arrow.x, arrow.y);
      c.lineTo(e.x, e.y);
      c.stroke();
    }
    c.restore();
  }
  private showPoints(game: Flight) {
    if (this.lastLand < 0 || !game.points) return;
    const u = clamp((this.time - this.lastLand) / 0.96);
    if (u >= 1) return;
    const p = this.project(game.current),
      r = game.current.orbit * this.scale;
    const { c } = this;
    const a = 1 - smooth(clamp((u - 0.56) / 0.44));
    const shift = this.vertical ? 1 : game.direction === 1 ? -1 : 1;
    const dy = (this.vertical ? 1 : shift * -1) * (r + 29 + (this.reduced ? 0 : curve(u) * 19));
    const size = clamp(16 * this.scale, 15, 27);
    c.save();
    c.globalAlpha = a;
    c.translate(p.x, clamp(p.y + dy, 86, this.height - 65));
    const k = this.reduced ? 1 : 1 + 0.13 * Math.sin(Math.PI * clamp(u * 3));
    c.scale(k, k);
    c.textAlign = 'center';
    c.font = '700 ' + size + 'px "Instrument Sans", sans-serif';
    c.shadowColor = '#050a17';
    c.shadowBlur = 10;
    c.fillStyle = game.shortcut ? '#f1adff' : game.precise ? '#ffd381' : '#f0f7ff';
    c.fillText((game.shortcut ? 'Faille  ' : game.precise ? 'Parfait  ' : '') + '+' + game.points, 0, 0);
    c.restore();
  }
  private celebrate(game: Flight, skin: number) {
    const { width: w, height: h, time: t, c } = this;
    const u = this.reduced ? 1 : game.progress;
    const center = this.project(game.current);
    const r = Math.min(0.36 * w, 0.254 * h);
    const flash = Math.sin(Math.PI * clamp((u - 0.38) / 0.39)) ** 2;
    const fade = 1 - smooth(clamp((u - 0.42) / 0.18));
    this.system(game.current, 1);
    this.fx.draw(c, t, this.project, this.scale);
    if (fade > 0) comet(c, this.trail.map(this.project), clamp(this.scale * 8, 6, 15) * fade, skin, t, true);
    drawCrown(c, center.x, center.y, r, this.reduced ? 0 : t, u);
    c.save();
    c.globalCompositeOperation = 'lighter';
    if (flash > 0) {
      glow(c, center.x, center.y, r * 2.6, '#ff934b', flash * 0.77);
      // A soft anamorphic flare leaves the detail of the photosphere visible.
      c.save();
      c.translate(center.x, center.y);
      c.scale(1, 0.038);
      glow(c, 0, 0, r * 2.1, '#ffd395', flash * 0.76);
      c.scale(1, 3.6);
      glow(c, 0, 0, r * 1.65, '#ff833c', flash * 0.37);
      c.restore();
      for (let i = 0; i < 12; i++) {
        const angle = (i * TAU) / 12 + u * 0.18;
        const a = plus(center, r * 0.33, angle),
          b = plus(center, r * (0.51 + 0.19 * Math.sin(i * 4.6)), angle);
        c.globalAlpha = 0.39 * flash;
        c.lineWidth = 1.25;
        c.strokeStyle = '#ffe9b5';
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    }
    const expansion = clamp((u - 0.48) / 0.52);
    if (expansion > 0 && expansion < 1) {
      for (let i = 0; i < 95; i++) {
        const angle = i * 2.4;
        const radius = r * (0.27 + (1 - (1 - expansion) ** 2) * (0.55 + (i % 17) * 0.08));
        const pt = plus(center, radius, angle);
        const k = Math.sin(expansion * Math.PI);
        star(c, pt.x, pt.y, (1.5 + 2 * (i % 3)) * k, '#ffe5ae', 0.94 * k);
      }
    }
    c.restore();
  }
  draw(game: Flight, skin: number, ghost?: Flight, paused = false) {
    if (!this.ready) return;
    this.clear();
    const { width: w, height: h, c, time: t } = this;
    this.vertical = h > w * 1.04;
    this.angle = this.vertical ? -Math.PI * 0.5 : 0;
    const jump = game.phase === 'flight',
      warp = game.phase === 'warp';
    const lunge = jump || warp ? Math.sin(game.progress * Math.PI) : 0;
    this.zoom = 1 - (this.reduced ? 0 : lunge * (warp ? 0.22 : 0.068));
    const space = this.vertical
      ? Math.min(w / 446, (h - 187) / 716)
      : Math.min(w / 805, (h - (h < 550 ? 80 : 155)) / 466);
    this.scale = Math.max(0.33, space) * this.zoom;
    if (game.won) {
      const out = this.reduced ? 1 : smooth(clamp(game.progress / 0.57));
      this.scale = lerp(this.scale, (Math.min(0.36 * w, 0.254 * h) * 0.34) / game.current.body, out);
    }
    this.cx = w * 0.5;
    this.cy = h * 0.5 + (this.vertical ? -10 : h < 550 ? -6 : 0);
    const fade = game.phase === 'over' ? 0 : game.phase === 'miss' ? 1 - smooth(game.progress) : 1;
    const time = this.reduced ? 0 : t;
    const travel = this.reduced ? 0 : this.pos.x;
    const rush = this.reduced ? 0 : lunge * (warp ? 1 : game.wake ? 0.62 : 0.34);
    this.worlds.background(
      time,
      travel,
      this.vertical,
      rush,
      sectorIndex(game.current.index),
      this.reduced ? 1 : clamp((t - this.changeAt) / 1.78),
      this.eye,
    );
    if (paused || game.phase === 'over') return;
    this.stars(time, travel, this.vertical, rush);
    if (game.won) {
      this.celebrate(game, skin);
      return;
    }
    if (this.last && this.last.index !== game.current.index) this.system(locate(this.last, game.tick), 0.32);
    if (this.next && this.next.index !== game.target.index && this.next.index !== game.current.index)
      this.system(locate(this.next, game.tick), warp ? 0.55 : 0.23);
    this.system(game.current, jump ? 1 - 0.62 * smooth(game.progress) : warp ? 0.36 : 1);
    this.system(game.target, 1);
    if (warp) this.system(locate({ ...game.destination }, game.tick), 0.55 + 0.45 * smooth(game.progress));
    const current = this.project(game.current),
      dest = this.project(game.target);
    if (!warp) this.guidance(game, current, dest, fade * (jump ? 1 - smooth(game.progress) : 1));
    const scale = this.scale,
      radius = clamp(7.6 * scale, 5.65, 14.8);
    if (
      ghost &&
      ghost.phase !== 'over' &&
      Math.abs(ghost.current.index - game.current.index) < 3 &&
      Math.hypot(game.comet.x - ghost.comet.x, game.comet.y - ghost.comet.y) > 16
    ) {
      comet(c, this.ghostTrail.map(this.project), radius * 0.79, 2, t, false, false, true);
    }
    this.fx.draw(c, t, this.project, scale);
    if (fade > 0)
      comet(
        c,
        this.trail.map(this.project),
        radius * (1 + lunge * 0.24) * Math.sqrt(fade),
        skin,
        t,
        game.wake || warp,
      );
    this.showPoints(game);
    const { x, y, width } = this.chart;
    const offset = this.reduced ? 0 : Math.sin(t * 0.49) * 2.4;
    drawChart(
      c,
      game.current.index,
      x,
      y + offset,
      width,
      time,
      this.reduced ? 10 : t - this.lastLand,
      this.reduced ? 10 : t - this.changeAt,
      this.stepsGained,
    );
  }
}
