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
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const modalOpen = selectedQuoteIndex !== null || isFilmOpen;
  const dockVisible = showMobileDock && !modalOpen && !isEditing;

  useEffect(() => {
    const updateDockVisibility = () => {
      const masthead = document.querySelector('.home-masthead');
      setShowMobileDock(!!masthead && masthead.getBoundingClientRect().bottom < 80);
      const everyday = document.getElementById('au-quotidien');
      const collection = document.getElementById('citations');
      const readingLine = window.innerHeight * .35;
      setActiveSection(everyday && everyday.getBoundingClientRect().top <= readingLine
        ? 'au-quotidien'
        : collection && collection.getBoundingClientRect().top <= readingLine ? 'citations' : null);
    };
    const updateEditing = () => setIsEditing(document.activeElement instanceof HTMLInputElement);
    window.addEventListener('scroll', updateDockVisibility, { passive: true });
    window.addEventListener('resize', updateDockVisibility);
    document.addEventListener('focusin', updateEditing);
    document.addEventListener('focusout', updateEditing);
    updateDockVisibility();
    return () => {
      window.removeEventListener('scroll', updateDockVisibility);
      window.removeEventListener('resize', updateDockVisibility);
      document.removeEventListener('focusin', updateEditing);
      document.removeEventListener('focusout', updateEditing);
    };
  }, [currentView]);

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
      <div className={isTransitioning ? 'view-transition-out' : 'view-transition-in'} inert={modalOpen}>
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
        className={`mobile-dock${dockVisible ? ' is-visible' : ''}`}
        data-active={activeSection ?? 'citations'}
        aria-label="Navigation rapide"
        aria-hidden={!dockVisible}
        inert={!dockVisible}
      >
        <a href="#citations" aria-current={activeSection === 'citations' ? 'location' : undefined}>Citations</a>
        <a href="#au-quotidien" aria-current={activeSection === 'au-quotidien' ? 'location' : undefined}>Quotidien</a>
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
