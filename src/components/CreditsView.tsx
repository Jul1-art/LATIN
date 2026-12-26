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
              <li><a href="https://www.clevelandart.org/art/1922.225">Le Colisée · Giovanni Battista Piranesi, 1776</a> · Cleveland Museum of Art, don de Mme Pierson D. Briggs · CC0</li>
              <li><a href="https://commons.wikimedia.org/wiki/File:Vincenzo_Camuccini_-_La_morte_di_Cesare.jpg">La Mort de César · Vincenzo Camuccini</a> · Domaine public</li>
              <li><a href="https://commons.wikimedia.org/wiki/File:Radial-labyrinth.svg">Labyrinthe radial · AnonMoos</a> · Domaine public</li>
              <li><a href="https://commons.wikimedia.org/wiki/File:Saturn_during_Equinox.jpg">Saturne à l’équinoxe · NASA, JPL et Space Science Institute</a></li>
              <li><a href="https://svs.gsfc.nasa.gov/5005/">Éruption solaire du 10 mai 2022 · NASA Scientific Visualization Studio</a></li>
              <li><a href="https://esawebb.org/images/weic2207b/">Nébuleuse de l’Anneau austral · NASA, ESA, CSA, STScI et Webb ERO Production Team</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></li>
              <li><a href="https://github.com/tanersener/ffmpeg-video-slideshow-scripts/blob/91d766eb231566215f66204a34bcc2b7221c2648/media/2.mp4">Waves · Collection de Taner Şener</a> · Domaine public selon le dépôt</li>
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
            <p className="credits-article-description">Pour le film, nous avons recadré et étalonné les images, animé des détails des œuvres et superposé les textes. Les séquences vidéo ont été remontées et leur vitesse ajustée.</p>
          </div>
        </article>

        <article className="credits-article">
          <div className="credits-article-content">
            <h2>Musique</h2>
            <p className="credits-article-description"><em>Pour la vie</em> · Composition et création sonore originales du film. Les instruments proviennent de <a href="https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e">VS Chamber Orchestra, Community Edition</a>, enregistrée par Sam Gossner et Simon Dalzell · <a href="https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE">CC0</a>.</p>
            <p className="credits-article-description"><a href={import.meta.env.BASE_URL + 'assets/astra/sidera.mp3'}><em>Sidera</em></a> · Thème original d’<em>Ad Astra</em>. Le piano à queue Kawai provient de la <a href="https://github.com/sgossner/VCSL/tree/7f9e4b50cf48d03092cbcb8091c77bc67cd81409">Versilian Community Sample Library</a> et les cordes de <a href="https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e">VS Chamber Orchestra, Community Edition</a>. La composition et les prises instrumentales sont sous <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.fr">CC0 1.0</a>.</p>
            <p className="credits-article-description">La musique du casque sur la page d’accueil est <em>Adventure</em> de Rafael Krux / CinematicWaves.com · CC0.</p>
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
