import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { mint } from './denarius';
import './Opening.css';

const assets = import.meta.env.BASE_URL + 'assets/';
const radians = Math.PI / 180;

// Opening the page at a section or going back to a reading position should
// take the reader straight there. In-page links never remount this scene.
function atHome() {
  return (!location.hash || location.hash === '#accueil') && window.scrollY < 2;
}

export function Opening() {
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(atHome);

  useLayoutEffect(() => {
    const scene = stage.current;
    if (!scene) return;
    const masthead = scene.parentElement!;
    const disc = masthead.querySelector<SVGCircleElement>('.portrait-disc')!;
    const token = scene.querySelector<HTMLElement>('.denarius')!;
    const canvas = scene.querySelector('canvas')!;
    const flat = scene.querySelector<HTMLElement>('.denarius-flat')!;
    const frame = token.getBoundingClientRect();
    canvas.width = canvas.height = Math.min(1024, Math.ceil(frame.width * Math.max(1.6, devicePixelRatio)));
    const face = { pitch: 23, yaw: 248, roll: -32, shine: -1.7 };
    let renderer: ReturnType<typeof mint> = null;
    let done = false;
    const showFlat = () => {
      if (done) return;
      flat.hidden = false;
      canvas.hidden = true;
    };
    const draw = () => {
      if (done) return;
      const { pitch, yaw, roll, shine } = face;
      if (renderer && !canvas.hidden) renderer.draw(pitch * radians, yaw * radians, roll * radians, shine);
      else flat.style.transform = `rotateZ(${-roll}deg) rotateX(${-pitch}deg) rotateY(${-yaw}deg)`;
    };
    const die = new Image();
    die.src = assets + 'denarius.webp';
    die.decode().then(() => {
      // If decoding ran long, keep the CSS coin through the reveal instead of
      // compiling a shader while the user is already reaching the page.
      if (done || timeline.time() > .77) return;
      renderer = mint(canvas, die);
      if (!renderer) return showFlat();
      draw();
      flat.hidden = true;
    }).catch(showFlat);
    canvas.addEventListener('webglcontextlost', showFlat);

    // The red screen and the coin converge on the actual SVG circle. All
    // coordinates are relative to the viewport, including on a stacked layout.
    const model = masthead.querySelector<SVGGElement>('.portrait-model')!;
    for (const node of [disc, model]) node.getAnimations().forEach(animation => animation.finish());
    const target = disc.getBoundingClientRect();
    const x = target.x + target.width / 2;
    const y = target.y + target.height / 2;
    const dx = x - frame.x - frame.width / 2;
    const dy = y - frame.y - frame.height / 2;
    const targetScale = target.width / (frame.width * .95);
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    const radius = Math.hypot(width/2, height/2) + 2;
    const entrance = masthead.getAnimations({ subtree: true }).filter(animation =>
      animation instanceof CSSAnimation && animation.playState !== 'finished' &&
      animation.effect?.getComputedTiming().iterations !== Infinity);
    entrance.forEach(animation => animation.pause());
    const timeline = gsap.timeline({ onUpdate: draw, onComplete: () => setActive(false) });
    draw();
    let rise: Animation | undefined;
    const items = gsap.utils.selector(scene);
    const orbit = items('.opening-orbit');
    const letters = items('.roma-letter span');
    const gleams = items('.opening-gleam');
    const note = items('.opening-note');
    timeline
      .fromTo(token, { x: width/2 - frame.x - frame.width/2, y: height/2 - frame.y - frame.height/2, scale: 2.7 },
        { x: 0, y: 0, scale: 1, duration: .64, ease: 'power3.out' }, 0)
      .to(face, { yaw: 167, pitch: -8, roll: 7, shine: .95, duration: .55, ease: 'power3.out' }, 0)
      .fromTo(letters, { yPercent: 112, rotation: 7 }, { yPercent: 0, rotation: 0, duration: .62, stagger: .055, ease: 'power4.out' }, .075)
      .fromTo(orbit, { strokeDashoffset: 1, rotation: -26 }, { strokeDashoffset: 0, rotation: 0, duration: .93, ease: 'power2.out' }, .07)
      .fromTo(gleams, { scale: 0, rotation: -65 }, { scale: 1, rotation: 0, stagger: .063, duration: .5, ease: 'back.out(2)' }, .22)
      .fromTo(note, { autoAlpha: 0, y: 16, rotation: -8 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .32, ease: 'power3.out' }, .38)
      .fromTo(items('.opening-note path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .42, ease: 'power2.out' }, .5)
      .to(face, { yaw: -12, pitch: 5, roll: -7, shine: -1.1, duration: .54, ease: 'power2.inOut' }, .55)
      .to(face, { yaw: 5, pitch: -3, roll: 1, duration: .48, ease: 'power2.out' }, 1.09)
      .to(face, { shine: 1.65, duration: .57, ease: 'sine.inOut' }, 1.02)
      .fromTo(items('.coin-glint'), { scale: .08, rotation: -50, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: .15, ease: 'power2.out' }, 1.12)
      .to(items('.coin-glint'), { scale: .12, rotation: 38, opacity: 0, duration: .27, ease: 'power2.inOut' }, 1.27)
      .to(letters, { yPercent: -112, rotation: -4, duration: .34, stagger: .04, ease: 'power3.in' }, 1.12)
      .to(note, { autoAlpha: 0, y: -14, duration: .2, ease: 'sine.in' }, 1.14)
      .to(orbit, { strokeDashoffset: -1, rotation: 21, duration: .5, ease: 'power2.in' }, 1.03)
      .to(gleams, { scale: 0, rotation: 68, stagger: .03, duration: .22, ease: 'power2.in' }, 1.15)
      .to(token, { x: dx, y: dy, scale: targetScale, duration: .74, ease: 'power3.inOut' }, 1.25)
      .fromTo(scene, { clipPath: `circle(${radius}px at ${width/2}px ${height/2}px)` }, {
        clipPath: `circle(${target.width/2}px at ${x}px ${y}px)`, duration: .66, ease: 'power3.inOut',
      }, 1.37)
      .call(() => entrance.forEach(animation => animation.play()), [], 1.55)
      .call(() => {
        scene.classList.add('is-revealing');
        rise = model.animate([
          { transform: 'translateY(110%) rotate(9deg)' },
          { transform: 'translateY(0) rotate(0)' },
        ], { duration: 690, easing: 'cubic-bezier(.16, .89, .24, 1)' });
      }, [], 1.78)
      .to(face, { yaw: 41, roll: 18, pitch: -14, shine: -.4, duration: .48, ease: 'power2.in' }, 1.58)
      .to(token, { opacity: 0, duration: .3, ease: 'sine.inOut' }, 1.79);

    const events = new AbortController();
    const skip = () => {
      timeline.kill();
      rise?.finish();
      entrance.forEach(animation => animation.finish());
      setActive(false);
    };
    const settings = { signal: events.signal, passive: true };
    window.addEventListener('keydown', event => {
      if (['Escape', 'Tab', 'Enter', ' ', 'ArrowDown', 'PageDown', 'End'].includes(event.key)) skip();
    }, settings);
    window.addEventListener('wheel', skip, settings);
    window.addEventListener('scroll', () => { if (!atHome()) skip(); }, settings);
    window.addEventListener('hashchange', skip, settings);
    window.addEventListener('pagehide', skip, settings);
    window.addEventListener('resize', () => {
      if (width !== scene.clientWidth || Math.abs(height - scene.clientHeight) > 100) skip();
    }, settings);
    scene.addEventListener('click', skip, settings);
    return () => {
      done = true;
      events.abort();
      canvas.removeEventListener('webglcontextlost', showFlat);
      if (timeline.progress() < 1) rise?.cancel();
      renderer?.dispose();
      // React Strict Mode immediately re-measures the same DOM on remount.
      timeline.revert();
      entrance.forEach(animation => { if (animation.playState === 'paused') animation.play(); });
    };
  }, [active]);

  if (!active) return null;
  return (
    <div className="opening" aria-hidden="true" ref={stage}>
      <div className="roma">
        <span className="roma-letter"><span>R</span></span>
        <div className="denarius">
          <div className="denarius-flat"><i /><i /></div>
          <canvas />
          <svg className="coin-glint" viewBox="-50 -50 100 100" fill="currentColor">
            <path d="M0-50C3-8 6-4 48 0C6 4 3 8 0 50C-3 8-6 4-48 0C-6-4-3-8 0-50Z" />
            <path d="M-17-17Q0-2 17-17Q2 0 17 17Q0 2-17 17Q-2 0-17-17Z" />
          </svg>
        </div>
        <span className="roma-letter"><span>M</span></span>
        <span className="roma-letter"><span>A</span></span>
        <svg className="opening-track" viewBox="0 0 1200 620" fill="none">
          <ellipse className="opening-orbit" cx="600" cy="310" rx="652" ry="235" pathLength="1" />
        </svg>
        <div className="opening-note">Ave !
          <svg viewBox="0 0 156 21" fill="none">
            <path d="M3 15C45 6 101 1 151 7Q95 7 66 17" pathLength="1" />
          </svg>
        </div>
        {[0,1,2,3].map(i => (
          <svg key={i} className={'opening-gleam gleam-' + i} viewBox="-40 -48 80 96">
            <path d="M0-46C5-8 9-5 37 0 9 5 5 8 0 46-5 8-9 5-37 0-9-5-5-8 0-46Z" />
          </svg>
        ))}
      </div>
    </div>
  );
}
