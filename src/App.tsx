import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Opening } from './components/Opening';
import { Featured } from './components/Featured';
import { Collection } from './components/Collection';
import { Everyday } from './components/Everyday';
import { Footer } from './components/Footer';
import { ReaderModal } from './components/ReaderModal';
import { FilmModal } from './components/FilmModal';
import { CreditsView } from './components/CreditsView';
import { QUOTES } from './data/quotes';
import { IconArrow, IconDice } from './components/Icons';
import { useSectionScroll } from './hooks/useSectionScroll';
import { GameSection, LatinGame } from './components/LatinGame';
import { readProfile, type Run } from './lib/astra/profile';

type Dialog = number | 'film' | 'credits' | 'game' | null;

function Dock({ onRandomQuote }: { onRandomQuote: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setShow(entry.boundingClientRect.bottom <= 0));
    observer.observe(document.querySelector('.home-masthead')!);
    return () => observer.disconnect();
  }, []);
  return (
    <nav className="mobile-dock" aria-label="Navigation rapide" inert={!show} data-show={show}>
      <a className="dock-top" aria-label="Retour en haut" href="#accueil"><IconArrow /></a>
      <a className="dock-section" href="#citations"><span>Citations</span></a>
      <a className="dock-section" href="#au-quotidien"><span>Quotidien</span></a>
      <button className="dock-random" type="button" onClick={onRandomQuote}><IconDice /><span>Au hasard</span></button>
    </nav>
  );
}

export default function App() {
  useSectionScroll();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [profile, setProfile] = useState(readProfile);
  const [flight, setFlight] = useState<Run | null>(null);
  const [playing, setPlaying] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const music = useRef<HTMLAudioElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const lastQuote = useRef<number | null>(null);

  // A direct link can be resolved before React has inserted its target.
  useEffect(() => {
    const section = location.hash.slice(1);
    if (!section || section === 'accueil' || window.scrollY > 0) return;
    document.getElementById(section)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  function open(next: Dialog) {
    if (dialog === null && document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
    if (typeof next === 'number') lastQuote.current = next;
    if (next === 'film' || next === 'game') music.current?.pause();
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
            <Opening />
            <Header onRandomQuote={randomQuote} playing={playing} onToggleMusic={toggleMusic} />
            {audioMessage && <p className="audio-error" role="status">{audioMessage}</p>}
            <Hero onOpenFilm={() => open('film')} playing={playing} onToggleMusic={toggleMusic} />
          </div>
          <Featured onOpenQuote={open} />
          <Collection onOpenQuote={open} />
          <Everyday onOpenQuote={open} />
          <GameSection profile={profile} onProfile={setProfile} onPlay={run => { setFlight(run); open('game'); }} />
        </main>
        <Footer onOpenFilm={() => open('film')} onOpenCredits={() => open('credits')} />
        <Dock onRandomQuote={randomQuote} />
      </div>
      <ReaderModal isOpen={typeof dialog === 'number'} quoteIndex={typeof dialog === 'number' ? dialog : 0}
        onClose={() => setDialog(null)} onSelectQuote={open} />
      <FilmModal isOpen={dialog === 'film'} onClose={() => setDialog(null)} onOpenCredits={() => open('credits')} />
      {dialog === 'credits' && <CreditsView onClose={() => setDialog(null)} />}
      {dialog === 'game' && flight && <LatinGame initialRun={flight} profile={profile} onProfile={setProfile} onClose={() => setDialog(null)} />}
    </>
  );
}
