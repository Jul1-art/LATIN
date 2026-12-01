import React, { useEffect, useRef, useState } from 'react';
import { IconDiagonal } from './Icons';
import { QUOTES } from '../data/quotes';

const featuredIndex = QUOTES.findIndex(({ latin }) => latin === 'Carpe diem.');
const featuredQuote = QUOTES[featuredIndex];

interface FeaturedProps {
  onOpenQuote: (index: number) => void;
}

export const Featured: React.FC<FeaturedProps> = ({ onOpenQuote }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [fillPercent, setFillPercent] = useState(100);
  const [shiftY, setShiftY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const height = window.innerHeight;
      const progress = Math.max(0, Math.min(1, (height - rect.top) / ((height + rect.height) / 2)));
      setFillPercent(progress * 100);
      setShiftY(12 - progress * 24);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const renderBouncyChars = (text: string) => {
    return text.split('').map((char, i) => (
      <span
        key={i}
        className={`featured-bouncy-char ${char === ' ' ? 'is-space' : ''}`}
      >
        {char === ' ' ? '\u00A0' : char}
      </span>
    ));
  };

  return (
    <section ref={sectionRef} className="featured" aria-labelledby="featured-quote">
      <div className="featured-inner wrap">
        <blockquote>
          <div
            className="featured-type featured-interactive"
            style={{ transform: `translate3d(0, ${shiftY.toFixed(2)}px, 0)` }}
            title="Carpe diem — Cueille le jour"
          >
            <p id="featured-quote" lang="la" aria-label={featuredQuote.latin}>
              {renderBouncyChars(featuredQuote.latin)}
            </p>
            <span
              className="featured-fill"
              aria-hidden="true"
              style={{
                clipPath: `inset(0 calc(100% - ${fillPercent.toFixed(2)}%) 0 0)`,
              }}
            >
              {renderBouncyChars(featuredQuote.latin)}
            </span>
          </div>
          <footer className="featured-attribution">
            <p>{featuredQuote.translation}</p>
            <span>{featuredQuote.author}</span>
          </footer>
        </blockquote>
        <div className="featured-bottom">
          <button
            type="button"
            className="text-button featured-btn-read"
            onClick={() => onOpenQuote(featuredIndex)}
            aria-label="Lire Carpe diem"
          >
            Lire <IconDiagonal className="icon read-icon" />
          </button>
        </div>
      </div>
    </section>
  );
};
