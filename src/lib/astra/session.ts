import { Flight, GOAL, HZ, SECTOR, sectorAt } from './flight';
import { FlightScene } from './scene';
import { Ghost, type Run } from './profile';
import { FlightSound } from './sound';

import { snapshot, type Panel } from './panel';
export { Showcase } from './sky';
export { previewComet } from './light';

export class Session {
  private scene: FlightScene;
  private audio: FlightSound;
  private publish: (p: Panel) => void;
  private finish: (flight: Flight, run: Run) => void;
  private save: (flight: Flight, run: Run) => void;
  private frame = 0;
  private last = 0;
  private accumulator = 0;
  private until = 0;
  private message = '';
  private paused = false;
  private disposed = false;
  private drawn = false;
  private dirty = true;
  private resize: ResizeObserver;
  private media = matchMedia('(prefers-reduced-motion: reduce)');
  private host: HTMLElement;
  private ghost?: Ghost;
  private game: Flight;
  private skin: number;
  private enabled: boolean;
  private frames = 0;
  private slow = 0;
  private quality = 1.85;

  constructor(
    host: HTMLElement,
    gpu: HTMLCanvasElement,
    fx: HTMLCanvasElement,
    run: Run,
    skin: number,
    sound: boolean,
    publish: (p: Panel) => void,
    save: (flight: Flight, run: Run) => void,
    finish: (flight: Flight, run: Run) => void,
  ) {
    this.host = host;
    this.game = new Flight(run.seed, run.startIndex);
    this.skin = skin;
    this.enabled = sound;
    this.audio = new FlightSound();
    this.publish = publish;
    this.save = save;
    this.finish = finish;
    this.scene = new FlightScene(gpu, fx, this.invalidate);
    this.resize = new ResizeObserver(this.measure);
    this.resize.observe(host);
    this.measure();
    this.media.addEventListener('change', this.motion);
    host.addEventListener('pointermove', this.look, { passive: true });
    host.addEventListener('pointerdown', this.look, { passive: true });
    host.addEventListener('pointerleave', this.center);
    host.addEventListener('pointercancel', this.center);
    document.addEventListener('visibilitychange', this.visibility);
    window.addEventListener('blur', this.pause);
    this.start(run, skin, false);
  }
  private invalidate = () => {
    if (this.disposed || document.hidden || this.frame) return;
    this.frame = requestAnimationFrame(this.paint);
  };
  private motion = () => {
    this.scene.setReduced(this.media.matches);
    this.invalidate();
  };
  // The pointer moves only the scenery. Timing, aim and replays are independent.
  private look = (event: PointerEvent) => {
    if (this.paused || this.ended || this.media.matches) return;
    const { width, height } = this.scene;
    if (width && height) this.scene.look((2 * event.clientX) / width - 1, (2 * event.clientY) / height - 1);
  };
  private center = () => this.scene.look(0, 0);
  private measure = () => {
    if (this.host.clientWidth && this.host.clientHeight) {
      this.scene.resize(this.host.clientWidth, this.host.clientHeight, this.quality);
      // Read layout only on resize. The map follows the same safe-area insets
      // and media queries as the surrounding score and constellation name.
      const chart = this.host.querySelector<HTMLElement>('.astra-chart-space')!;
      this.scene.chart = { x: chart.offsetLeft, y: chart.offsetTop, width: chart.offsetWidth };
      this.invalidate();
    }
  };
  private visibility = () => {
    if (document.hidden) {
      this.pause();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.audio.suspend();
    } else {
      this.last = 0;
      this.invalidate();
    }
  };
  private announce(text: string, seconds: number) {
    this.message = text;
    this.until = this.game.time + seconds;
    this.dirty = true;
  }
  private sync() {
    this.publish(snapshot(this.game, this.ghost, this.message, this.paused));
    this.dirty = false;
  }
  private paint = (time: number) => {
    this.frame = 0;
    if (this.disposed || document.hidden) return;
    const game = this.game;
    const dt = this.last ? Math.min(80, Math.max(0, time - this.last)) : 0;
    this.last = time;
    if (!this.paused && game.phase !== 'over') {
      if (dt > 0 && this.quality > 1) {
        this.frames++;
        if (dt > 23) this.slow++;
        if (this.frames === 105) {
          if (this.slow > 32) {
            this.quality = Math.max(1, this.quality - 0.45);
            this.measure();
          }
          this.frames = this.slow = 0;
        }
      }
      this.accumulator += (dt * HZ) / 1000;
      const previousPhase = game.phase,
        wasAligned = game.aligned,
        wasPerfect = game.perfect,
        rival = this.ghost?.flight.score;
      while (this.accumulator >= 1 && !this.ended) {
        game.step();
        this.ghost?.step();
        this.scene.step(game, this.ghost?.flight);
        this.accumulator--;
      }
      if (!wasAligned && game.aligned) this.audio.cue();
      if (this.message && game.time >= this.until) {
        this.message = '';
        this.dirty = true;
      }
      if (
        previousPhase !== game.phase ||
        wasAligned !== game.aligned ||
        wasPerfect !== game.perfect ||
        rival !== this.ghost?.flight.score
      )
        this.dirty = true;
    }
    this.scene.draw(game, this.skin, this.ghost?.flight, this.paused);
    this.drawn = true;
    if (this.dirty) this.sync();
    if (!this.paused && !this.ended) this.invalidate();
  };
  get ended() {
    return this.game.phase === 'over';
  }
  get suspended() {
    return this.paused;
  }
  start(run: Run, skin: number, gesture = true) {
    this.paused = false;
    this.drawn = false;
    this.skin = skin;
    const g = (this.game = new Flight(run.seed, run.startIndex));
    this.ghost = run.rival ? new Ghost(run.rival) : undefined;
    this.last = this.accumulator = 0;
    this.scene.reset(g, this.media.matches);
    this.message = '';
    this.until = 0;
    if (run.mode === 'daily') this.announce('Défi du jour · ' + GOAL + ' étoiles en un seul vol', 2.4);
    else if (run.startIndex > 0)
      this.announce(sectorAt(run.startIndex) + ' · Encore ' + (GOAL - run.startIndex) + ' étoiles', 2.25);
    this.dirty = true;
    if (gesture) {
      this.audio.enable(this.enabled);
      this.audio.ready();
    }
    g.onAction = (action) => {
      this.dirty = true;
      this.audio.play(action, g);
      this.scene.effect(action, g, this.skin);
      if (action === 'rescue')
        this.announce(
          g.jumps === 0
            ? 'Attends l’arc lumineux. Réessaie !'
            : g.timedOut
              ? 'Deux passages manqués. Bouclier utilisé !'
              : 'Le bouclier t’a rattrapé !',
          g.jumps === 0 ? 0.94 : 1.38,
        );
      if (action === 'lastPass' || action === 'miss') this.message = '';
      if (action === 'launch') this.message = '';
      if (action === 'warp') this.announce('Raccourci spatial !', 1.3);
      if (action === 'land') {
        this.save(g, run);
        if (g.won) this.message = '';
        else if (g.current.index % SECTOR === 0) {
          const completed = sectorAt(g.current.index - 1) + ' illuminée';
          this.announce(
            completed +
              (run.mode === 'free' ? ' · Progression sauvée' : ' · Cap sur ' + sectorAt(g.current.index)),
            2.1,
          );
        } else if (g.current.index === GOAL - 2) this.announce('Vise le centre rose pour finir en un tir !', 2.6);
        else if (g.current.index === GOAL - 1) this.announce('Dernière étoile · Cap sur le Soleil !', 2.6);
        else if (g.target.portal) this.announce('Vise le centre rose pour ouvrir la faille', 2.6);
        else if (g.streak && g.streak % 3 === 0)
          this.announce('Série de ' + g.streak + ' · Bouclier chargé', 1.25);
        else if (g.jumps === 2) this.announce('Deux passages pour décoller !', 2.6);
        else if (g.jumps === 1) this.announce('Vise l’étoile pour un tir parfait', 1.9);
      }
      if (action === 'over') this.finish(g, run);
    };
    this.sync();
    this.invalidate();
  }
  launch = () => {
    if (this.paused || this.ended || !this.drawn || this.game.phase !== 'orbit') return;
    this.audio.enable(this.enabled);
    this.game.launch();
    this.sync();
    this.invalidate();
  };
  pause = () => {
    if (this.paused || this.ended || this.game.phase === 'miss' || this.game.won) return;
    this.paused = true;
    this.last = 0;
    this.audio.suspend();
    this.sync();
  };
  resume = () => {
    if (!this.paused) return;
    this.paused = false;
    this.last = 0;
    this.audio.enable(this.enabled);
    this.sync();
    this.invalidate();
  };
  setSound(value: boolean) {
    this.enabled = value;
    if (this.paused || this.ended) return;
    this.audio.enable(value);
    if (value) this.audio.ready();
  }
  setSkin(skin: number) {
    this.skin = skin;
    this.invalidate();
  }
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.host.removeEventListener('pointermove', this.look);
    this.host.removeEventListener('pointerdown', this.look);
    this.host.removeEventListener('pointerleave', this.center);
    this.host.removeEventListener('pointercancel', this.center);
    this.media.removeEventListener('change', this.motion);
    document.removeEventListener('visibilitychange', this.visibility);
    window.removeEventListener('blur', this.pause);
    this.audio.dispose();
    this.scene.dispose();
  }
}
