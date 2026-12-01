import React from 'react';
import { FILM_DURATION } from '../data/quotes';
import { IconArrow, IconPlay } from './Icons';

interface HeroProps {
  onOpenFilm: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenFilm }) => (
  <section className="hero wrap" aria-labelledby="hero-title">
    <div className="hero-copy">
      <h1 id="hero-title">Le latin.<br /><em>Pour la vie.</em></h1>
      <p className="hero-description">
        De la Rome antique à nos conversations. Treize citations pour redécouvrir une langue toujours vivante.
      </p>
      <div className="hero-actions">
        <a className="hero-action hero-action-primary" href="#citations">
          Explorer les citations <IconArrow />
        </a>
        <button type="button" className="hero-action hero-action-film" onClick={onOpenFilm}>
          <IconPlay /> Voir le film <span>{Math.floor(FILM_DURATION / 60)}:{String(Math.floor(FILM_DURATION % 60)).padStart(2, '0')}</span>
        </button>
      </div>
    </div>
    <div className="hero-footer">
      <a className="hero-everyday" href="#au-quotidien">Le latin au quotidien <IconArrow /></a>
      <span className="hero-photo-credit">
        <a href="https://commons.wikimedia.org/wiki/File:Rome_-_Colosseum_at_night.jpg">Colisée, Rome · Güldem Üstün</a>
        {' · '}
        <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>
      </span>
    </div>
  </section>
);
