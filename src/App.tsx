import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Featured } from './components/Featured';
import { Collection } from './components/Collection';
import { Everyday } from './components/Everyday';
import { Footer } from './components/Footer';
import { ReaderModal } from './components/ReaderModal';
import { FilmModal } from './components/FilmModal';
import { CreditsView } from './components/CreditsView';
import { QUOTES } from './data/quotes';
import { IconArrow, IconDice } from './components/Icons';

type Dialog = number | 'film' | 'credits' | null;

function Dock({ onRandomQuote }: { onRandomQuote: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setShow(entry.boundingClientRect.bottom <= 0));
    observer.observe(document.querySelector('.home-masthead')!);
    return () => observer.disconnect();
  }, []);
  return (
    <nav className="mobile-dock" aria-label="Navigation rapide" inert={!show} data-show={show}>
      <a aria-label="Retour en haut" href="#accueil"><IconArrow /></a>
      <a href="#citations">Citations</a>
      <a href="#au-quotidien">Quotidien</a>
      <button type="button" onClick={onRandomQuote}><IconDice /> Au hasard</button>
    </nav>
  );
}

export default function App() {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [playing, setPlaying] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const music = useRef<HTMLAudioElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const lastQuote = useRef<number | null>(null);

  function open(next: Dialog) {
    if (dialog === null && document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
    if (typeof next === 'number') lastQuote.current = next;
    if (next === 'film') music.current?.pause();
    setDialog(next);
  }

  function randomQuote() {
    const last = lastQuote.current;
    const next = Math.floor(Math.random() * (QUOTES.length - (last === null ? 0 : 1)));
    open(last !== null && next >= last ? next + 1 : next);
  }

  function toggleMusic() {
    const audio = music.current!;
    if (!audio.paused) { audio.pause(); return; }
    audio.volume = .38;
    setAudioMessage('');
    audio.play().catch(error => {
      if (error.name !== 'AbortError') setAudioMessage('La musique est indisponible.');
    });
  }

  useEffect(() => {
    if (dialog === null) {
      opener.current?.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [dialog]);

  return (
    <>
      <audio ref={music} src={import.meta.env.BASE_URL + 'film/music/adventure.mp3'} loop preload="none"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="site" inert={dialog !== null}>
        <a className="skip-link" href="#citations">Aller aux citations</a>
        <main>
          <div className="home-masthead">
            <Header onRandomQuote={randomQuote} playing={playing} onToggleMusic={toggleMusic} />
            {audioMessage && <p className="audio-error" role="status">{audioMessage}</p>}
            <Hero onOpenFilm={() => open('film')} playing={playing} onToggleMusic={toggleMusic} />
          </div>
          <Featured onOpenQuote={open} />
          <Collection onOpenQuote={open} />
          <Everyday onOpenQuote={open} />
        </main>
        <Footer onOpenFilm={() => open('film')} onOpenCredits={() => open('credits')} />
        <Dock onRandomQuote={randomQuote} />
      </div>
      <ReaderModal isOpen={typeof dialog === 'number'} quoteIndex={typeof dialog === 'number' ? dialog : 0}
        onClose={() => setDialog(null)} onSelectQuote={open} />
      <FilmModal isOpen={dialog === 'film'} onClose={() => setDialog(null)} onOpenCredits={() => open('credits')} />
      {dialog === 'credits' && <CreditsView onClose={() => setDialog(null)} />}
    </>
  );
}
