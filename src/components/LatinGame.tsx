import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { IconArrow, IconClose, IconLogoMark, IconMuted, IconPause, IconPlay } from './Icons';
import { Astrum, Calendar, CometMark, Cup, Pointer, Retry, Send, Shield } from './AstraIcons';
import { Flight, GOAL, PERFECT_SCORE, SECTOR, SKY, sectorAt, sectorIndex } from '../lib/astra/flight';
import {
  bestFor,
  COMETS,
  encodeRace,
  newRun,
  persist,
  PHOENIX,
  raceUrl,
  saveLanding,
  unlocked,
  sharedRace,
  today,
  type Profile,
  type Run,
} from '../lib/astra/profile';
import type { Showcase } from '../lib/astra/sky';
import type { Session } from '../lib/astra/session';
import { snapshot } from '../lib/astra/panel';
import { useGameMusic } from '../hooks/useGameMusic';
import './LatinGame.css';

const format = (n: number) => n.toLocaleString('fr-FR');
const skies = [0, 40, 123, 181, 258, 320];
const loadFlight = () => import('../lib/astra/session');
interface Player {
  profile: Profile;
  onProfile: (p: Profile) => void;
}
interface GameProps extends Player {
  initialRun: Run;
  onClose: () => void;
}
interface Result {
  record: boolean;
  score: number;
  perfects: number;
  skin?: number;
  code: string;
}

function SpaceArt({ skin, camera, play }: { skin: number; camera: { current: number }; play: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null);
  const selection = useRef(skin);
  const redraw = useRef(() => {});
  useEffect(() => {
    selection.current = skin;
    redraw.current();
  }, [skin]);
  useEffect(() => {
    const element = canvas.current!,
      light = overlay.current!,
      host = element.closest('section')!;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const site = element.closest('.site');
    let scene: Showcase | null = null;
    let disposed = false,
      visible = false,
      loading = false,
      frame = 0,
      last = 0,
      time = 0;
    let px = 0,
      py = 0,
      scroll = camera.current,
      dx = 0,
      dy = 0;
    const allowed = () => visible && !document.hidden && !site?.hasAttribute('inert');
    const wake = () => {
      if (!disposed && !frame && scene && allowed()) frame = requestAnimationFrame(paint);
    };
    const paint = (now: number) => {
      frame = 0;
      if (!allowed() || !scene || disposed) {
        last = 0;
        return;
      }
      const moving = Math.abs(camera.current - scroll) + Math.abs(dx - px) + Math.abs(dy - py) > 0.004;
      if (!media.matches && !moving && last && now - last < 31) {
        wake();
        return;
      }
      const dt = last ? Math.min(0.085, (now - last) / 1000) : 0;
      if (!media.matches) time += dt;
      const follow = 1 - Math.exp(-dt * 8);
      px += follow * (dx - px);
      py += follow * (dy - py);
      scroll += (1 - Math.exp(-dt * 12)) * (camera.current - scroll);
      if (media.matches) scene.draw(0, selection.current, 0, 0, 0);
      else scene.draw(time, selection.current, px, py, scroll);
      last = now;
      if (!media.matches) wake();
    };
    redraw.current = wake;
    const resize = () => {
      if (element.clientWidth && element.clientHeight)
        scene?.resize(element.clientWidth, element.clientHeight, 1.55);
      wake();
    };
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || media.matches) return;
      const rect = host.getBoundingClientRect();
      dx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      dy = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const reset = () => {
      dx = dy = 0;
    };
    // Start fetching while approaching the plate, animate only visible pixels.
    const preload = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        if (!scene && !loading) {
          loading = true;
          try {
            const game = await loadFlight();
            if (disposed) return;
            scene = new game.Showcase(element, light, wake);
            preload.disconnect();
          } catch {
            loading = false;
            return;
          }
          resize();
        }
        wake();
      },
      { rootMargin: '760px 0px' },
    );
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = 0;
        scroll = camera.current;
        wake();
      }
    });
    const size = new ResizeObserver(resize),
      mutations = new MutationObserver(wake);
    preload.observe(host);
    observer.observe(element);
    size.observe(element);
    if (site) mutations.observe(site, { attributes: true, attributeFilter: ['inert'] });
    media.addEventListener('change', wake);
    document.addEventListener('visibilitychange', wake);
    host.addEventListener('pointermove', hover);
    host.addEventListener('pointerleave', reset);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      preload.disconnect();
      observer.disconnect();
      size.disconnect();
      mutations.disconnect();
      scene?.dispose();
      media.removeEventListener('change', wake);
      document.removeEventListener('visibilitychange', wake);
      host.removeEventListener('pointermove', hover);
      host.removeEventListener('pointerleave', reset);
    };
  }, [camera]);
  return (
    <div className="astra-atlas">
      <button className="astra-disc" type="button" aria-label="Lancer Ad Astra" tabIndex={-1} onClick={play} />
      <div className="astra-print" aria-hidden="true">
        <canvas ref={canvas} className="astra-canvas" />
        <canvas ref={overlay} className="astra-canvas" />
      </div>
      <div className="astra-caption" aria-hidden="true">
        Vers les étoiles !
        <svg
          viewBox="0 0 100 62"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 6Q10 53 84 45M67 33Q75 41 90 44Q78 49 68 58" pathLength="1" />
        </svg>
      </div>
    </div>
  );
}

function Flourish() {
  return (
    <svg className="astra-flourish" viewBox="0 0 428 39" fill="none" aria-hidden="true">
      <path
        d="M6 34C121 10 284 1 421 11C349 9 259 15 178 27"
        pathLength="1"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CometPreview({ skin }: { skin: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d')!;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let render: typeof import('../lib/astra/session').previewComet | undefined;
    let disposed = false,
      frame = 0,
      start = 0;
    const draw = (now: number) => {
      frame = 0;
      if (!render || disposed || document.hidden) return;
      if (!start) start = now;
      render(
        ctx,
        element.clientWidth,
        element.clientHeight,
        skin,
        media.matches ? 0 : (now - start) / 1000,
        media.matches,
      );
      if (!media.matches) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      element.width = Math.round(element.clientWidth * ratio);
      element.height = Math.round(element.clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    media.addEventListener('change', resize);
    document.addEventListener('visibilitychange', resize);
    loadFlight()
      .then((m) => {
        if (!disposed) {
          render = m.previewComet;
          resize();
        }
      })
      .catch(() => {});
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      media.removeEventListener('change', resize);
      document.removeEventListener('visibilitychange', resize);
    };
  }, [skin]);
  return (
    <canvas
      className="astra-preview"
      role="img"
      aria-label={'Aperçu de la comète ' + COMETS[skin].name}
      ref={canvas}
    />
  );
}

function Collection({ profile, onProfile }: { profile: Profile; onProfile: Player['onProfile'] }) {
  const [shown, setShown] = useState(profile.skin);
  const current = COMETS[shown];
  const missing = Math.max(0, (current.unlock ?? 0) - profile.visits);
  const start = useRef<number | null>(null);
  const sample = (index: number) => {
    const i = (index + COMETS.length) % COMETS.length;
    setShown(i);
    if (unlocked(profile, i) && profile.skin !== i) onProfile({ ...profile, skin: i });
  };
  const color = [
    'Or solaire',
    'Bleu glacier',
    'Violet boréal',
    'Vert émeraude',
    'Rouge corail',
    'Lilas',
    'Feu et or',
  ][shown];
  return (
    <div
      className="astra-collection"
      style={{ '--highlight': current.light } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          sample(shown + (event.key === 'ArrowLeft' ? -1 : 1));
        }
      }}
    >
      <div
        className="astra-showroom"
        onTouchStart={(e) => {
          start.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
        onTouchEnd={(e) => {
          if (start.current !== null) {
            const dx = e.changedTouches[0].clientX - start.current;
            if (Math.abs(dx) >= 32) sample(shown + (dx < 0 ? 1 : -1));
          }
          start.current = null;
        }}
      >
        <CometPreview skin={shown} />
      </div>
      <div className="astra-carousel">
        <button
          type="button"
          className="astra-nav"
          aria-label="Comète précédente"
          onClick={() => sample(shown - 1)}
        >
          <IconArrow />
        </button>
        <div className="astra-selected" aria-live="polite" aria-atomic="true">
          <b key={current.name}>{current.name}</b>
          <span>
            {shown === PHOENIX && !unlocked(profile, shown) ? (
              'Rallume les ' + SKY.length + ' constellations'
            ) : (
              <>
                {color} · {missing > 0 ? 'Encore ' + missing + ' étape' + (missing === 1 ? '' : 's') : 'Équipée'}
              </>
            )}
          </span>
        </div>
        <button type="button" className="astra-nav" aria-label="Comète suivante" onClick={() => sample(shown + 1)}>
          <IconArrow />
        </button>
      </div>
      <div className="astra-selection" aria-label="Couleur de la comète" role="group">
        {COMETS.map((item, i) => {
          const disabled = !unlocked(profile, i);
          return (
            <button
              key={item.name}
              type="button"
              data-locked={disabled}
              aria-pressed={profile.skin === i}
              aria-current={shown === i}
              aria-label={
                item.name +
                (disabled
                  ? i === PHOENIX
                    ? ' · Rallume les ' + SKY.length + ' constellations'
                    : ' · ' + item.unlock + ' étapes requises'
                  : '')
              }
              style={{ '--core': item.light, '--tail': item.color } as CSSProperties}
              onClick={() => sample(i)}
            >
              <svg viewBox="0 0 28 28" aria-hidden="true">
                <path d="M14 0C15.5 10 18 12.5 28 14C18 15.5 15.5 18 14 28C12.5 18 10 15.5 0 14C10 12.5 12.5 10 14 0Z" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function GameSection({ profile, onProfile, onPlay }: Player & { onPlay: (run: Run) => void }) {
  const [race] = useState(sharedRace);
  const [picker, setPicker] = useState(false);
  const cleared = profile.checkpoint / SECTOR;
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const daily = profile.daily.day === today() ? profile.daily.score : 0;
  const section = useRef<HTMLElement>(null);
  const camera = useRef(0);
  const play = () => onPlay(newRun(race ? 'duel' : 'free', profile, race));
  useLayoutEffect(() => {
    const cover = section.current!;
    // Tie the composition to what is actually in the viewport. This also works
    // when the magazine changes height (filters, accordions or font loading).
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
      last = 0,
      current = 0,
      goal = 0;
    let fromBelow = cover.getBoundingClientRect().bottom <= 0;
    let animation: gsap.core.Timeline;
    const paint = (time: number) => {
      const dt = last ? Math.min(60, time - last) : 16;
      last = time;
      const difference = goal - current;
      // Damping keeps the reveal visible after a link jump or a fast wheel.
      current += difference * (1 - Math.exp(-dt / 99));
      if (Math.abs(difference) < 0.001) current = goal;
      animation.progress(current);
      frame = current === goal ? 0 : requestAnimationFrame(paint);
      if (!frame) last = 0;
    };
    const measure = () => {
      const { top, bottom, height } = cover.getBoundingClientRect();
      const extent = Math.min(height, innerHeight);
      camera.current = Math.max(-1, Math.min(1, top / extent));
      // Let the whole cover stay readable while leaving. Reset only once
      // it has left the viewport, so returning from the film also reveals it.
      if (top >= innerHeight) fromBelow = false;
      if (bottom <= 0) fromBelow = true;
      const fraction = Math.max(0, (fromBelow ? bottom : innerHeight - top) / extent);
      if (media.matches) {
        current = goal = 1;
        animation.progress(1);
        return;
      }
      goal = top >= innerHeight || bottom <= 0 ? 0 : Math.min(1, fraction / (fromBelow ? 0.31 : 0.57));
      if (!frame && goal !== current) frame = requestAnimationFrame(paint);
    };
    const build = () => {
      animation?.revert();
      const q = gsap.utils.selector(cover);
      animation = gsap.timeline({ paused: true, defaults: { ease: 'power1.out' } });
      animation
        .from(q('.astra-eyebrow'), { opacity: 0, y: 22, duration: 0.24 }, 0)
        .from(q('h2>span>*'), { opacity: 0, yPercent: 89, rotation: 4, stagger: 0.07, duration: 0.35 }, 0.09)
        .from(q('.astra-disc'), { scale: 0.78, opacity: 0, duration: 0.34 }, 0)
        .from(q('.astra-print'), { opacity: 0, duration: 0.19 }, 0)
        .from(q('.astra-copy>p'), { opacity: 0, y: 26, duration: 0.31 }, 0.26)
        .from(
          q('.astra-launchers .btn'),
          { opacity: 0, y: 23, stagger: 0.046, duration: 0.28, clearProps: 'transform' },
          0.34,
        )
        .from(q('.astra-flourish path'), { strokeDashoffset: 1, duration: 0.3 }, 0.44)
        .from(q('.astra-caption'), { opacity: 0, y: 15, duration: 0.24 }, 0.12)
        .from(q('.astra-caption path'), { strokeDashoffset: 1, duration: 0.32 }, 0.25)
        .from(q('.astra-cover-foot'), { opacity: 0, y: 18, duration: 0.24, clearProps: 'transform' }, 0.64);
      animation.progress(current);
      measure();
    };
    const focused = () => {
      if (cover.matches(':focus-within') && !cover.matches(':focus')) {
        goal = current = 1;
        animation.progress(1);
      }
    };
    build();
    const size = new ResizeObserver(measure);
    size.observe(cover);
    size.observe(document.body);
    media.addEventListener('change', build);
    cover.addEventListener('focusin', focused);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      animation.revert();
      media.removeEventListener('change', build);
      cover.removeEventListener('focusin', focused);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);
  useLayoutEffect(() => {
    const cover = section.current!;
    // Preserve a direct game link across rotation and a changing magazine layout.
    // Once the reader scrolls away, normal browser scroll anchoring takes over.
    let width = innerWidth,
      aligned = location.hash === '#jeu';
    let raf = 0;
    const track = () => {
      if (width === innerWidth && !raf) aligned = Math.abs(cover.getBoundingClientRect().top) < 5;
    };
    const align = () => {
      if (!aligned || !cover.isConnected) return;
      cover.scrollIntoView({ behavior: 'instant' });
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
      });
    };
    const onResize = () => {
      if (width !== innerWidth) {
        width = innerWidth;
        align();
      }
    };
    const mountedAtGame = location.hash === '#jeu';
    if (mountedAtGame) {
      align();
      void document.fonts.ready.then(align);
    }
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', track);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  useLayoutEffect(() => {
    if (!picker) return;
    const anchor = trigger.current!,
      popup = box.current!;
    // Escape the animated plate's clipping and keep the gallery next to its
    // trigger, even when the reader has scrolled into the following section.
    popup.showPopover?.();
    const place = () => {
      const r = anchor.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) {
        setPicker(false);
        return;
      }
      const width = popup.offsetWidth,
        height = popup.offsetHeight;
      const top = r.top >= height + 18 ? r.top - height - 9 : r.bottom + 9;
      popup.style.top = Math.max(8, Math.min(innerHeight - height - 8, top)) + 'px';
      popup.style.left = Math.max(10, Math.min(innerWidth - width - 10, r.left + (r.width - width) / 2)) + 'px';
    };
    place();
    const size = new ResizeObserver(place);
    size.observe(popup);
    size.observe(anchor);
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    const outside = (e: Event) => {
      if (!popup.contains(e.target as Node) && !anchor.contains(e.target as Node)) setPicker(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPicker(false);
        trigger.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    return () => {
      size.disconnect();
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', key);
    };
  }, [picker]);
  return (
    <section ref={section} className="astra-cover astra" id="jeu" aria-labelledby="astra-title">
      <div className="astra-copy">
        <div className="astra-eyebrow">
          <Astrum />
          <span>
            {race
              ? 'Défi reçu'
              : cleared
                ? 'Cap sur ' + sectorAt(profile.checkpoint)
                : profile.victories
                  ? profile.victories + (profile.victories === 1 ? ' victoire' : ' victoires')
                  : 'Le jeu'}
          </span>
        </div>
        <h2 lang="la" id="astra-title">
          <span>
            <span>Ad</span>
          </span>{' '}
          <span>
            <em>Astra.</em>
          </span>
          <Flourish />
        </h2>
        <p>
          {race ? (
            <>
              Un ami a marqué <strong>{format(race.score)} points.</strong>
              <br />
              {race.score === PERFECT_SCORE
                ? 'Peux-tu égaler son vol parfait ?'
                : 'Suis son fantôme et bats son record.'}
            </>
          ) : cleared ? (
            <>
              <strong>
                {cleared} {cleared === 1 ? 'constellation illuminée' : 'constellations illuminées'}
              </strong>{' '}
              sur {SKY.length}.
              <br />
              Encore {GOAL - profile.checkpoint} étoiles{' '}
              {profile.victories ? 'pour gagner.' : 'pour libérer Phénix.'}
            </>
          ) : profile.bestCrossing === PERFECT_SCORE ? (
            <>
              <strong>Vol parfait</strong> · {format(PERFECT_SCORE)} points.
              <br />
              {daily === PERFECT_SCORE
                ? 'Défi du jour réussi sans faute !'
                : 'Tente le même score sur le défi du jour !'}
            </>
          ) : profile.bestCrossing ? (
            <>
              <strong>{GOAL} étoiles en un vol</strong> · {format(profile.bestCrossing)} points.
              <br />
              Vise les {format(PERFECT_SCORE)} points du vol parfait.
            </>
          ) : profile.victories ? (
            <>
              Tu as libéré la comète <strong>Phénix</strong>.
              <br />
              Peux-tu rallumer les {GOAL} étoiles en un vol ?
            </>
          ) : (
            <>
              Rallume les {GOAL} étoiles des {SKY.length} constellations
              <br />
              pour libérer la comète <strong>Phénix</strong>.
            </>
          )}
        </p>
        <div className="astra-launchers">
          <button className="btn btn-ink astra-primary" type="button" onClick={play}>
            <span>{race ? 'Relever le défi' : cleared ? 'Continuer' : 'Jouer'}</span>
            <IconPlay />
          </button>
          <button
            className="btn astra-secondary"
            type="button"
            onClick={() => onPlay(newRun(race ? 'free' : 'daily', profile))}
            title={
              race
                ? 'Rejoindre ton parcours'
                : daily
                  ? 'Record du jour · ' + format(daily)
                  : 'Un même parcours pour tout le monde'
            }
          >
            {race ? <CometMark /> : <Calendar />}
            <span>{race ? 'Parcours' : 'Défi du jour'}</span>
          </button>
        </div>
      </div>
      <SpaceArt skin={profile.skin} camera={camera} play={play} />
      <div className="astra-cover-foot">
        <div className="astra-personal">
          <Cup />
          Record <b>{profile.best ? format(profile.best) : '—'}</b>
        </div>
        <div className="astra-picker">
          <button
            type="button"
            ref={trigger}
            className="astra-customize"
            aria-expanded={picker}
            onClick={() => setPicker(!picker)}
          >
            <CometMark />
            Mes comètes{' '}
            <small>
              {COMETS.filter((_, i) => unlocked(profile, i)).length}/{COMETS.length}
            </small>
          </button>
        </div>
      </div>
      {picker && (
        <div ref={box} className="astra-pop" popover="manual">
          <Collection
            profile={profile}
            onProfile={(p) => {
              onProfile(p);
              persist(p);
            }}
          />
        </div>
      )}
    </section>
  );
}

export function LatinGame({ initialRun, profile, onProfile, onClose }: GameProps) {
  const stage = useRef<HTMLButtonElement>(null),
    gpu = useRef<HTMLCanvasElement>(null),
    fx = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null),
    primary = useRef<HTMLButtonElement>(null);
  const session = useRef<Session | null>(null);
  const [run, setRun] = useState(initialRun);
  const [view, setView] = useState(() => snapshot(new Flight(initialRun.seed, initialRun.startIndex)));
  const [result, setResult] = useState<Result | null>(null);
  const [share, setShare] = useState('');
  const [loading, setLoading] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({ profile, onProfile, onClose });
  const before = useRef(profile);
  latest.current = { profile, onProfile, onClose };
  const live = loading === 'ready' && !view.paused && view.phase !== 'over';
  const audible = profile.music || profile.sound;
  const { soundtrack, musicError } = useGameMusic(
    stage,
    profile.music,
    !view.paused && view.phase !== 'over' && loading !== 'error',
  );
  const daily = run.mode === 'daily',
    duel = run.mode === 'duel';
  const best = bestFor(profile, run);
  const ghost = run.rival;
  const update = (next: Profile) => {
    persist(next);
    latest.current.onProfile(next);
  };
  const skinChange = (next: Profile) => {
    update(next);
    session.current?.setSkin(next.skin);
  };
  const save = (flight: Flight, route: Run) => {
    update(saveLanding(latest.current.profile, before.current, flight, route));
  };
  const finish = (flight: Flight, route: Run) => {
    const { score, perfects } = flight;
    const record = score > bestFor(before.current, route);
    const { skin } = latest.current.profile;
    const code = encodeRace(flight, skin);
    const reward = COMETS.reduce(
      (last, _, i) => (!unlocked(before.current, i) && unlocked(latest.current.profile, i) ? i : last),
      -1,
    );
    setResult({ score, perfects, record, code, skin: reward < 0 ? undefined : reward });
  };
  const restart = (mode = run.mode) => {
    before.current = profile;
    const next = mode === 'duel' ? run : newRun(mode, profile);
    setResult(null);
    setShare('');
    setRun(next);
    session.current?.start(next, profile.skin);
  };
  const shareScore = async () => {
    if (!result) return;
    const link = raceUrl(result.code);
    const text =
      (view.index === GOAL ? 'J’ai rallumé le ciel ! ' : 'J’ai fait ') +
      format(result.score) +
      ' points sur Ad Astra. À toi de jouer !';
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'Ad Astra', text, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setShare('Lien copié !');
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') setShare(link);
    }
  };

  useLayoutEffect(() => {
    document.body.classList.add('game-open');
    let disposed = false;
    loadFlight()
      .then((module) => {
        if (disposed) return;
        session.current = new module.Session(
          stage.current!,
          gpu.current!,
          fx.current!,
          initialRun,
          latest.current.profile.skin,
          latest.current.profile.sound,
          setView,
          save,
          finish,
        );
        setLoading('ready');
      })
      .catch(() => {
        if (!disposed) setLoading('error');
      });
    const keys = (event: KeyboardEvent) => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      if (event.key === 'Tab') {
        const buttons = Array.from(
          root.current!.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href]'),
        ).filter((el) => el.getClientRects().length > 0 && !el.closest('[inert]'));
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (!first) return;
        const active = document.activeElement;
        if (
          !root.current?.contains(active) ||
          (event.shiftKey && active === first) ||
          (!event.shiftKey && active === last)
        ) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus({ preventScroll: true });
        }
        return;
      }
      const driver = session.current;
      if (!driver) {
        if (event.key === 'Escape') latest.current.onClose();
        return;
      }
      if (event.repeat) {
        if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        if (driver.suspended || driver.ended) latest.current.onClose();
        else driver.pause();
      } else if (event.code === 'KeyP' && !driver.ended) {
        event.preventDefault();
        if (driver.suspended) driver.resume();
        else driver.pause();
      } else if ((event.key === ' ' || event.key === 'Enter') && document.activeElement === stage.current) {
        event.preventDefault();
        driver.launch();
      }
    };
    window.addEventListener('keydown', keys);
    return () => {
      window.removeEventListener('keydown', keys);
      document.body.classList.remove('game-open');
      disposed = true;
      session.current?.dispose();
      session.current = null;
    };
  }, [initialRun, attempt]);
  useLayoutEffect(() => {
    (live ? stage : primary).current?.focus({ preventScroll: true });
  }, [live, view.paused, loading]);

  const sector = sectorIndex(view.index);
  const won = view.index === GOAL;
  const fullCrossing = won && run.startIndex === 0;
  const perfectFlight = fullCrossing && view.score === PERFECT_SCORE;
  const remaining = (sector + 1) * SECTOR - view.index;
  const checkpoint = !daily && !duel && !won && profile.checkpoint > 0;
  const progress = (
    <span className="astra-route" aria-hidden="true">
      {SKY.map((name, i) => (
        <i key={name} style={{ '--filled': Math.max(0, Math.min(1, view.index / SECTOR - i)) } as CSSProperties} />
      ))}
    </span>
  );
  const ahead = ghost && view.score > ghost.score;
  const first = view.index === run.startIndex;
  const title = result
    ? perfectFlight
      ? ['Vol', 'parfait !']
      : won && !duel
        ? ['Ciel', 'illuminé !']
        : duel && ahead
          ? ['Défi', 'réussi !']
          : result.record
            ? ['Nouveau', 'record !']
            : ['Fin de', 'vol.']
    : ['En', 'pause.'];
  return (
    <div
      ref={root}
      className="astra astra-game"
      role="dialog"
      aria-modal="true"
      aria-label="Ad Astra"
      data-phase={view.paused ? 'paused' : view.phase}
      data-aligned={view.aligned}
      data-perfect={view.perfect}
      data-index={view.index}
      data-won={won}
      data-mode={run.mode}
      data-last-pass={view.lastPass}
    >
      <audio ref={soundtrack} src={import.meta.env.BASE_URL + 'assets/astra/sidera.mp3'} preload="none" loop />
      <div className="astra-background" aria-hidden="true">
        {(sector ? [sector - 1, sector] : [0]).map((n) => (
          <div
            key={n}
            className="astra-nebula"
            style={{ filter: 'hue-rotate(' + skies[n % skies.length] + 'deg)', scale: n % 2 ? '-1 1' : '1 1' }}
          >
            <div />
          </div>
        ))}
      </div>
      <button
        ref={stage}
        className="astra-field"
        aria-label="Propulser la comète"
        aria-describedby="astra-how"
        type="button"
        tabIndex={live ? 0 : -1}
        inert={!live}
        onPointerDown={(event) => {
          if (event.isPrimary && event.button === 0) {
            event.preventDefault();
            stage.current?.focus({ preventScroll: true });
            session.current?.launch();
          }
        }}
        onClick={(event) => {
          if (event.detail === 0) session.current?.launch();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="astra-chart-space" aria-hidden="true" />
        <canvas ref={gpu} className="astra-canvas" aria-hidden="true" />
        <canvas ref={fx} className="astra-canvas" aria-hidden="true" />
      </button>
      <span id="astra-how" className="sr-only">
        Rallume les {GOAL} étoiles des {SKY.length} constellations. Touche l’écran, clique ou appuie sur Espace
        quand ta comète passe dans l’arc lumineux. Vise son centre pour un tir parfait. À partir de la troisième
        planète, pars en deux passages maximum.
      </span>
      <div className="astra-top">
        <div className="astra-brand">
          <IconLogoMark />
          <span lang="la">
            Ad <em>Astra.</em>
          </span>
        </div>
        {(live || view.paused) && (
          <div className="astra-score">
            <span>{duel ? 'Duel' : daily ? 'Défi du jour' : 'Score'}</span>
            <strong key={view.score} data-testid="astra-score">
              {format(view.score)}
            </strong>
            <i>pts</i>
          </div>
        )}
        <div className="astra-controls">
          <button
            type="button"
            className="astra-control music-switch"
            aria-label={audible ? 'Couper le son' : 'Activer le son'}
            aria-pressed={audible}
            title={audible ? 'Sidera · Couper le son' : 'Activer la musique et les effets'}
            onClick={(event) => {
              const sound = !audible;
              update({ ...profile, sound, music: sound });
              session.current?.setSound(sound);
              if (live && event.detail) stage.current?.focus({ preventScroll: true });
            }}
          >
            {audible ? (
              <span className="equalizer" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : (
              <IconMuted />
            )}
          </button>
          {musicError && (
            <span className="astra-music-error" role="status">
              Musique indisponible
            </span>
          )}
          {live && !won && (
            <button
              type="button"
              className="astra-control astra-pause"
              aria-label="Mettre en pause"
              onClick={() => session.current?.pause()}
            >
              <IconPause />
              <span>Pause</span>
            </button>
          )}
          <button type="button" className="astra-control astra-close" aria-label="Fermer le jeu" onClick={onClose}>
            <IconClose />
          </button>
        </div>
      </div>
      {live && won && (
        <div className="astra-finale" role="status">
          Les {SKY.length} constellations sont illuminées !
        </div>
      )}
      {live && !won && (
        <>
          {view.streak > 0 && (
            <div className="astra-streak" key={'streak-' + view.streak}>
              ×{view.streak} <span>parfait{view.streak > 1 ? 's' : ''}</span>
            </div>
          )}
          <div
            key={'sector-' + sector}
            className="astra-journey"
            role="img"
            aria-label={
              view.sector +
              ', constellation ' +
              (sector + 1) +
              ' sur ' +
              SKY.length +
              ', ' +
              view.index +
              ' étoiles sur ' +
              GOAL
            }
          >
            <em>{view.sector}</em>
            <span className="astra-count" key={view.index}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 0Q11.4 8.7 20 10Q11.4 11.3 10 20Q8.6 11.3 0 10Q8.6 8.7 10 0Z" />
              </svg>
              {view.index}
              <i> / {GOAL}</i>
            </span>
            {progress}
          </div>
          <div className="astra-corner">
            <span data-active={view.shield}>
              <Shield full={view.shield} />
              {view.shield ? 'Bouclier' : 'Sans bouclier'}
            </span>
            {ghost ? (
              <span className="astra-rival">
                <CometMark />
                Fantôme {format(view.opponent || 0)} / {format(ghost.score)}
              </span>
            ) : (
              <span>
                <Cup />
                Record <b>{format(Math.max(best, view.score))}</b>
              </span>
            )}
          </div>
          <div className="astra-tip" aria-live="polite" data-active={view.aligned}>
            {view.lastPass ? (
              <span className="astra-last">
                <Astrum />
                Dernier passage !
              </span>
            ) : view.message ? (
              <span key={view.message} className="astra-notice">
                {view.message}
              </span>
            ) : first ? (
              <>
                <Pointer />
                <span>
                  <b className="astra-tap">Touche l’écran</b>
                  <b className="astra-click">Clique</b> quand la comète{' '}
                  <span>
                    traverse <em>l’arc doré</em>
                  </span>
                </span>
                <kbd>Espace</kbd>
              </>
            ) : view.index >= GOAL - 2 ? (
              <span className="astra-portal">
                {view.portal ? 'Un tir parfait pour finir !' : 'Dernière étoile !'}
              </span>
            ) : view.portal ? (
              <span className="astra-portal">Centre rose · Raccourci</span>
            ) : view.limited && view.phase === 'orbit' ? (
              <span className="astra-passes">Deux passages pour décoller</span>
            ) : null}
          </div>
        </>
      )}
      {loading !== 'ready' && (
        <div className="astra-curtain">
          <div className="astra-summary" role="status">
            {loading === 'error' ? (
              <>
                <p className="astra-instructions">Le jeu n’a pas pu se charger. Vérifie ta connexion.</p>
                <button
                  type="button"
                  ref={primary}
                  className="btn btn-ink astra-primary"
                  onClick={() => {
                    setLoading('loading');
                    setAttempt((a) => a + 1);
                  }}
                >
                  Réessayer
                </button>
              </>
            ) : (
              <div className="astra-kicker">
                <Astrum />
                Chargement
              </div>
            )}
          </div>
        </div>
      )}
      {loading === 'ready' && !live && (
        <div className="astra-curtain" data-menu={result ? 'results' : 'pause'}>
          <div className="astra-summary" data-result={!!result}>
            {result && (
              <div className="astra-kicker">
                <i />
                <Astrum />
                {duel
                  ? 'Duel'
                  : daily
                    ? 'Défi du jour'
                    : fullCrossing
                      ? GOAL + ' étoiles en un seul vol'
                      : won
                        ? 'Les ' + SKY.length + ' constellations'
                        : view.sector + ' · Constellation ' + (sector + 1) + ' sur ' + SKY.length}
                <i />
              </div>
            )}
            <h2>
              {title[0]}{' '}
              <em>
                {title[1]}
                <Flourish />
              </em>
            </h2>
            {result ? (
              <>
                <div className="astra-total">
                  <strong>{format(result.score)}</strong> <span>points</span>
                </div>
                <div className="astra-breakdown">
                  <div>
                    <b>
                      {view.index} / {GOAL}
                    </b>
                    <span>Étoiles</span>
                  </div>
                  <div>
                    <b>{result.perfects}</b>
                    <span>Tirs parfaits</span>
                  </div>
                  <div>
                    <b>{format(best)}</b>
                    <span>Record{daily ? ' du jour' : ''}</span>
                  </div>
                </div>
                {result.skin !== undefined ? (
                  <button
                    className="astra-new"
                    type="button"
                    onClick={() => skinChange({ ...profile, skin: result.skin! })}
                  >
                    {result.skin === PHOENIX ? <CometPreview skin={PHOENIX} /> : <CometMark />}
                    <span>
                      {profile.skin === result.skin ? (
                        COMETS[result.skin].name + ' activée'
                      ) : (
                        <>
                          <span className="astra-earned">Nouvelle comète · </span>Équiper{' '}
                          {COMETS[result.skin].name}
                        </>
                      )}
                    </span>
                  </button>
                ) : (
                  <p className="astra-encourage">
                    {ghost
                      ? ahead
                        ? 'Tu as battu le fantôme de ' + format(result.score - ghost.score) + ' points.'
                        : result.score === ghost.score
                          ? 'Égalité avec le fantôme !'
                          : format(ghost.score - result.score) + ' points pour rattraper le fantôme.'
                      : perfectFlight
                        ? 'Les ' + SKY.length + ' failles traversées et tous les tirs parfaits !'
                        : fullCrossing
                          ? 'Encore ' + format(PERFECT_SCORE - result.score) + ' points pour un vol parfait.'
                          : won
                            ? 'Tente les ' + GOAL + ' étoiles en un seul vol !'
                            : 'Il te manquait ' +
                              remaining +
                              (remaining === 1 ? ' étoile' : ' étoiles') +
                              ' pour rallumer ' +
                              view.sector +
                              '.'}
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="astra-instructions">
                  <p>
                    {run.startIndex
                      ? 'Après le premier tir, vise l’arc en deux passages.'
                      : 'Dès la troisième planète, vise l’arc en deux passages.'}{' '}
                    Trois tirs parfaits de suite rechargent ton bouclier.
                  </p>
                  <p>
                    <Astrum />
                    <span>
                      {view.index} / {GOAL} étoiles · {view.sector} ({sector + 1}/{SKY.length}).{' '}
                      {duel
                        ? ghost?.score === PERFECT_SCORE
                          ? 'Égale le vol parfait de ton ami.'
                          : 'Bats le score de ton ami.'
                        : daily
                          ? 'Rallume tout le ciel en un seul vol.'
                          : 'Chaque constellation terminée est sauvegardée.'}
                    </span>
                  </p>
                </div>
                <Collection profile={profile} onProfile={skinChange} />
              </>
            )}
            <div className="astra-actions">
              <button
                ref={primary}
                className="btn btn-ink astra-primary"
                type="button"
                onClick={() => (result ? restart() : session.current?.resume())}
              >
                {result ? <Retry /> : <IconPlay />}
                {result ? (checkpoint ? 'Rejouer ' + sectorAt(profile.checkpoint) : 'Rejouer') : 'Reprendre'}
              </button>
              {result?.code ? (
                <button type="button" className="btn astra-secondary" onClick={shareScore}>
                  <Send />
                  {share === 'Lien copié !' ? share : 'Défier un ami'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn astra-secondary"
                  onClick={() => restart(result ? (daily ? 'free' : 'daily') : run.mode)}
                >
                  {result ? <Calendar /> : <Retry />}
                  {result
                    ? daily
                      ? 'Parcours'
                      : 'Défi du jour'
                    : checkpoint
                      ? 'Rejouer ' + sectorAt(profile.checkpoint)
                      : 'Recommencer'}
                </button>
              )}
            </div>
            {share.startsWith('http') && (
              <label className="astra-link">
                Lien du défi
                <input
                  readOnly
                  type="text"
                  value={share}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.currentTarget.select()}
                />
              </label>
            )}
            <button type="button" className="astra-back" onClick={onClose}>
              Retour au menu
              <IconArrow />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
