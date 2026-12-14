import React, { useEffect } from 'react';
import { IconClose, Wordmark } from './Icons';
import './CreditsView.css';

interface CreditsViewProps {
  onClose: () => void;
}

export const CreditsView: React.FC<CreditsViewProps> = ({ onClose }) => {
  useEffect(() => {
    document.querySelector<HTMLElement>('.credits-close-btn')?.focus({ preventScroll: true });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="credits-view" role="dialog" aria-modal="true" aria-labelledby="credits-title" onKeyDown={e => {
      if (e.key !== 'Tab') return;
      const controls = e.currentTarget.querySelectorAll<HTMLElement>('a,button');
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
    }}>
      <header className="credits-header wrap">
        <button
          type="button"
          onClick={onClose}
          className="credits-brand" aria-label="Latin, retour au site"
        >
          <Wordmark />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="credits-close-btn reader-close"
        >
          Fermer <IconClose />
        </button>
      </header>

      <div className="credits-main wrap">
        <h2 className="credits-title" id="credits-title">Sources et <em>crédits.</em></h2>
        <p className="credits-intro">
          Treize citations latines, leurs traductions et une séquence sur le latin au quotidien.
        </p>

        <article className="credits-article">
          <div className="credits-article-content">
            <h2>Images</h2>
            <ul className="credits-article-description">
              <li><a href="https://github.com/mdn/interactive-examples/blob/13024db581b08fae11a0ca229497198b9b0534e7/live-examples/media/cc0-videos/flower.mp4">Flower · MDN · CC0</a></li>
              <li><a href="https://www.pexels.com/video/rolling-dice-on-wooden-surface-random-chance-40321382/">Lancer de dé · Clément Proust</a> · <a href="https://www.pexels.com/license/">Licence Pexels</a></li>
              <li><a href="https://www.eso.org/public/videos/uhd-cm-vlt2014-3/">Yepun to the Universe · ESO/C. Malin (christophmalin.com)</a> · <a href="https://www.eso.org/public/copyright/">CC BY 4.0</a></li>
              <li><a href="https://github.com/nasa/NASA-3D-Resources">NASA 3D Resources</a> · Terre et empreinte Apollo</li>
              <li><a href="https://commons.wikimedia.org/wiki/File:2017_Total_Solar_Eclipse_(35909952653).jpg">Éclipse de 2017 · NASA/Aubrey Gemignani</a> · <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a></li>
              <li><a href="https://www.pexels.com/video/car-driving-at-night-13643105/">Route de nuit · Erik Mclean</a></li>
              <li><a href="https://www.pexels.com/video/close-up-view-of-handwriting-in-notebook-11995909/">Carnet · Harvey Tan Villarino</a></li>
              <li><a href="https://www.pexels.com/video/a-man-freestyle-swimming-8685988/">Natation · Kindel Media</a></li>
              <li><a href="https://www.pexels.com/video/people-talking-while-holding-a-cup-of-coffee-5908344/">Conversation · Katerina Holmes</a></li>
            </ul>
            <p className="credits-article-description">Les extraits et les images fixes du site proviennent du film et de ses rushes. Les plans ont été raccourcis et recadrés.</p>
          </div>
        </article>

        <article className="credits-article">
          <div className="credits-article-content">
            <h2>Musique</h2>
            <p className="credits-article-description">Adventure · Rafael Krux / CinematicWaves.com · CC0.</p>
          </div>
        </article>

        <article className="credits-article">
          <div className="credits-article-content">
            <h2>Graphisme</h2>
            <p className="credits-article-description">Le portrait de marbre des archives du projet est associé à deux créations 3D pour le site, le casque et l’ordinateur. Les caractères Instrument Serif, Instrument Sans et Nothing You Could Do sont diffusés sous licence SIL Open Font License.</p>
          </div>
        </article>
      </div>

      <footer className="credits-footer wrap">
        <span>LATIN — Pour la vie</span>
        <button
          type="button"
          onClick={onClose}
          className="credits-back-link"
        >
          Retour au site ↗
        </button>
      </footer>
    </div>
  );
};
