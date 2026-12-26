import { FILM_DURATION } from '../data/quotes';
import { IconArrow, IconPlay } from './Icons';
import { Portrait } from './Portrait';

interface HeroProps {
  onOpenFilm: () => void;
  playing: boolean;
  onToggleMusic: () => void;
}

export const duration = Math.floor(FILM_DURATION / 60) + ':' + String(FILM_DURATION % 60).padStart(2, '0');

export function Hero({ onOpenFilm, playing, onToggleMusic }: HeroProps) {
  return (
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">
          <span className="hero-line"><span>Le latin<span className="period">.</span></span></span>{' '}
          <span className="hero-line"><em>Pour la vie.</em></span>
          <svg className="hero-stroke" viewBox="0 0 495 47" fill="none" aria-hidden="true">
            <path d="M6 40C119 12 300 1 483 12C433 9 283 13 207 29" pathLength="1" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </h1>
        <p className="hero-description">De la Rome antique à nos conversations, treize citations pour redécouvrir une langue bien vivante.</p>
        <div className="hero-actions">
          <a className="btn btn-ink explore" href="#citations">Explorer les citations <IconArrow /></a>
          <button type="button" className="film-link" data-film-trigger onClick={onOpenFilm}>
            <span className="play-icon"><IconPlay /></span>
            Voir le film <span className="duration">{duration}</span>
          </button>
        </div>
      </div>
      <Portrait playing={playing} onToggle={onToggleMusic} />
      <a href="#decouvrir" className="scroll-cue"><span><IconArrow /></span>Défiler</a>
    </section>
  );
}
