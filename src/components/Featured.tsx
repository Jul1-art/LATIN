import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IconDiagonal } from './Icons';
import { QUOTES } from '../data/quotes';
import './Featured.css';

gsap.registerPlugin(ScrollTrigger);
const featured = QUOTES.find(({ latin }) => latin === 'Carpe diem.')!;
const asset = import.meta.env.BASE_URL + 'assets/flower';

export function Featured({ onOpenQuote }: { onOpenQuote: (id: number) => void }) {
  const section = useRef<HTMLElement>(null);
  const flower = useRef<HTMLVideoElement>(null);

  useLayoutEffect(() => {
    const video = flower.current!;
    const panel = section.current!;
    const scene = gsap.context(() => {
      const load = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        video.src = asset + '.mp4';
        load.disconnect();
      }, { rootMargin: '380px' });
      load.observe(panel);
      // For fast wheels or slow decoders, seek to the latest frame as soon as
      // the previous request completes. Never queue a seek for every scroll event.
      const playhead = { frame: 0 };
      const seek = () => {
        if (!video.duration || video.seeking) return;
        const time = playhead.frame * (video.duration - .06);
        if (Math.abs(video.currentTime - time) > .035) video.currentTime = time;
      };
      video.addEventListener('loadedmetadata', seek);
      video.addEventListener('seeked', seek);
      const tl = gsap.timeline({
        scrollTrigger: { trigger: panel, start: 'top bottom', end: 'center 43%', scrub: .45 },
        defaults: { ease: 'power2.out' },
      });
      tl.from('.flower-window', { scale: .25, rotation: -21, duration: .9 }, 0)
        .from('.flower-orbit', { rotation: -93, scale: .5, opacity: 0, duration: .86 }, 0)
        .from('.carpe', { xPercent: -25, duration: .82 }, 0)
        .from('.diem', { xPercent: 25, duration: .82 }, 0)
        .from('.featured-caption', { opacity: 0, y: 18, duration: .4 }, .35)
        .to(playhead, { frame: 1, duration: .93, ease: 'none', onUpdate: seek }, .07);
      return () => {
        load.disconnect();
        video.removeEventListener('loadedmetadata', seek);
        video.removeEventListener('seeked', seek);
        if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
      };
    }, panel);
    return () => scene.revert();
  }, []);

  return (
    <section ref={section} className="featured" aria-labelledby="featured-quote" id="decouvrir">
      <div className="wrap">
        <div className="featured-meta">
          <span>Citation {featured.numeral}</span>
          <span>{featured.author}</span>
        </div>
        <blockquote>
          <p id="featured-quote" className="featured-type" lang="la" aria-label={featured.latin}>
            <span className="carpe">Carpe</span>{' '}
            <span className="flower" aria-hidden="true">
              <span className="flower-window"><video ref={flower} muted playsInline preload="auto" poster={asset + '.webp'} /></span>
              <svg className="flower-orbit" viewBox="0 0 300 300" fill="none">
                <ellipse cx="150" cy="150" rx="140" ry="138" stroke="currentColor" />
                <path d="M151-14Q154 7 174 10Q154 13 151 34Q148 13 127 10Q148 7 151-14M150 271Q154 285 170 288Q154 291 150 305Q146 291 131 288Q146 285 150 271" fill="var(--paper)" />
              </svg>
            </span>
            <em className="diem">diem.</em>
          </p>
          <footer className="featured-caption">
            <span>{featured.translation}</span>
            <button className="text-button" type="button" onClick={() => onOpenQuote(featured.id)}>Lire la citation <IconDiagonal /></button>
          </footer>
        </blockquote>
      </div>
    </section>
  );
}
