import React, { useEffect, useState } from 'react';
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

export const App: React.FC = () => {
  const [selectedQuoteIndex, setSelectedQuoteIndex] = useState<number | null>(null);
  const [isFilmOpen, setIsFilmOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'home' | 'credits'>('home');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showMobileDock, setShowMobileDock] = useState(false);

  useEffect(() => {
    const updateDockVisibility = () => setShowMobileDock(window.scrollY > 160);
    window.addEventListener('scroll', updateDockVisibility, { passive: true });
    updateDockVisibility();
    return () => window.removeEventListener('scroll', updateDockVisibility);
  }, []);

  const handleRandomQuote = () => {
    const current = selectedQuoteIndex ?? 0;
    const offset = 1 + Math.floor(Math.random() * (QUOTES.length - 1));
    const nextIndex = (current + offset) % QUOTES.length;
    setSelectedQuoteIndex(nextIndex);
  };

  const handleOpenQuote = (index: number) => {
    setSelectedQuoteIndex(index);
  };

  const handleViewChange = (newView: 'home' | 'credits') => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentView(newView);
      setIsTransitioning(false);
    }, 400);
  };

  if (currentView === 'credits') {
    return (
      <div className={isTransitioning ? 'view-transition-out' : 'view-transition-in'}>
        <CreditsView onClose={() => handleViewChange('home')} />
      </div>
    );
  }

  return (
    <>
      <div className={isTransitioning ? 'view-transition-out' : 'view-transition-in'}>
        <a className="skip-link" href="#citations">
          Aller aux citations
        </a>

        <main>
          <div className="home-masthead">
            <img className="home-masthead-photo" src={`${import.meta.env.BASE_URL}assets/colosseum.webp`} alt="" fetchPriority="high" />
            <Header onRandomQuote={handleRandomQuote} />
            <Hero onOpenFilm={() => setIsFilmOpen(true)} />
          </div>
          <Featured onOpenQuote={handleOpenQuote} />
          <Collection onOpenQuote={handleOpenQuote} />
          <Everyday onOpenQuote={handleOpenQuote} />
        </main>

        <Footer
          onOpenFilm={() => setIsFilmOpen(true)}
          onOpenCredits={() => handleViewChange('credits')}
        />
      </div>

      <nav
        className={`mobile-dock${showMobileDock ? ' is-visible' : ''}`}
        aria-label="Navigation rapide"
        aria-hidden={!showMobileDock}
        inert={!showMobileDock}
      >
        <a href="#citations">Citations</a>
        <a href="#au-quotidien">Quotidien</a>
        <button type="button" onClick={handleRandomQuote}>Au hasard</button>
      </nav>

      {/* Modals are outside the transition wrapper so they work normally */}
      <ReaderModal
        isOpen={selectedQuoteIndex !== null}
        quoteIndex={selectedQuoteIndex ?? 0}
        onClose={() => setSelectedQuoteIndex(null)}
        onSelectQuote={setSelectedQuoteIndex}
      />

      <FilmModal
        isOpen={isFilmOpen}
        onClose={() => setIsFilmOpen(false)}
        onOpenCredits={() => {
          setIsFilmOpen(false);
          handleViewChange('credits');
        }}
      />
    </>
  );
};

export default App;
