import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { duration } from './Hero';
import { IconDiagonal, IconPlay, IconArrow, Wordmark } from './Icons';
import './Footer.css';

gsap.registerPlugin(ScrollTrigger);

interface FooterProps {
  onOpenFilm: () => void;
  onOpenCredits: () => void;
}

export function Footer({ onOpenFilm, onOpenCredits }: FooterProps) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const scene = gsap.context(() => {
      const film = root.current!.querySelector('.cinema');
      gsap.timeline({ scrollTrigger: { trigger: film, start: 'top bottom', end: 'center center', scrub: .6 } })
        .from('.globe', { scale: .53, yPercent: 18, rotation: -34, ease: 'power1.out' }, 0)
        .from('.film-heading', { xPercent: -12, ease: 'power2.out' }, 0)
        .from('.orbit', { rotation: 34, scale: .5, opacity: .1, ease: 'power1.out' }, 0);
      gsap.from('.footer-letter', {
        scrollTrigger: { trigger: '.footer-word', start: 'top 98%', toggleActions: 'play none none reset' },
        yPercent: 103, rotation: 5, stagger: .064, duration: .78, ease: 'power4.out',
      });
      const resize = new ResizeObserver(() => ScrollTrigger.refresh());
      resize.observe(document.querySelector('.site')!);
      return () => resize.disconnect();
    }, root.current!);
    return () => scene.revert();
  }, []);

  return (
    <footer ref={root} className="site-footer">
      <section className="cinema" id="film" aria-labelledby="cinema-title">
        <div className="wrap">
          <div className="film-heading">
            <h2 id="cinema-title">Le latin,<br /><em>à l’écran.</em></h2>
            <button className="btn" data-film-trigger onClick={onOpenFilm}><IconPlay /> Voir le film <span>{duration}</span></button>
          </div>
          <div className="planet" aria-hidden="true">
            <img className="globe" src={import.meta.env.BASE_URL + 'assets/earth.webp'} width="998" height="998" alt="" loading="lazy" />
            <svg viewBox="0 0 800 800" className="orbit">
              <ellipse cx="400" cy="400" rx="384" ry="370" fill="none" stroke="currentColor" />
              <circle cx="400" cy="30" r="13" fill="var(--red)" />
              <path d="M400 733Q405 765 437 770Q405 775 400 807Q395 775 363 770Q395 765 400 733" fill="var(--paper)" />
            </svg>
          </div>
        </div>
      </section>
      <div className="wrap">
        <div className="footer-links">
          <a href="#accueil" aria-label="Latin, accueil"><Wordmark /></a>
          <button className="text-button" onClick={onOpenCredits}>Sources et crédits <IconDiagonal /></button>
          <a className="back-top" href="#accueil">Tout en haut <IconArrow /></a>
        </div>
        <a href="#accueil" className="footer-word" aria-label="Latin, retour en haut">
          {'LATIN.'.split('').map(letter => (
            <span key={letter} aria-hidden="true" className="footer-letter"><span>{letter}</span></span>
          ))}
        </a>
      </div>
    </footer>
  );
}
