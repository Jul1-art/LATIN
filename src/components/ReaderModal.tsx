import React, { useEffect, useState, useCallback } from 'react';
import { QUOTES } from '../data/quotes';
import { IconClose, IconCopy, IconArrow } from './Icons';

interface ReaderModalProps {
  quoteIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onSelectQuote: (index: number) => void;
}

export const ReaderModal: React.FC<ReaderModalProps> = ({
  quoteIndex,
  isOpen,
  onClose,
  onSelectQuote,
}) => {
  const [copyStatus, setCopyStatus] = useState('');
  const [direction, setDirection] = useState<'next' | 'prev' | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const quote = QUOTES[quoteIndex] || QUOTES[0];
  const total = QUOTES.length;

  const handlePrev = useCallback(() => {
    if (isClosing) return;
    setDirection('prev');
    onSelectQuote((quoteIndex - 1 + total) % total);
    setCopyStatus('');
  }, [isClosing, quoteIndex, total, onSelectQuote]);

  const handleNext = useCallback(() => {
    if (isClosing) return;
    setDirection('next');
    onSelectQuote((quoteIndex + 1) % total);
    setCopyStatus('');
  }, [isClosing, quoteIndex, total, onSelectQuote]);

  const finishClose = useCallback(() => {
    setIsClosing(false);
    setDirection(null);
    setCopyStatus('');
    onClose();
  }, [onClose]);

  const handleClose = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose();
    } else {
      setIsClosing(true);
    }
  }, [finishClose]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('reader-open');
    return () => document.body.classList.remove('reader-open');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose, handlePrev, handleNext]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `${quote.latin}\n${quote.translation}\n— ${quote.author}`
      );
      setCopyStatus('Citation copiée.');
    } catch {
      setCopyStatus('La copie est indisponible. Vous pouvez sélectionner le texte.');
    }
  };

  if (!isOpen) return null;

  const positionText = `${String(quoteIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  return (
    <div
      className={isClosing ? 'reader-backdrop is-closing' : 'reader-backdrop'}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && isClosing) finishClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-latin"
      aria-describedby="reader-translation"
    >
      <div className="reader-top">
        <span className="wordmark">
          LATIN<span className="brand-period">.</span>
        </span>
        <button
          type="button"
          className="reader-close"
          onClick={handleClose}
          aria-label="Fermer la lecture"
        >
          Fermer <IconClose />
        </button>
      </div>

      <div key={quoteIndex} className="reader-content" data-direction={direction}>
        <h2 id="reader-latin">{quote.latin}</h2>
        <p id="reader-translation">{quote.translation}</p>
        <p className="reader-author" id="reader-author">{quote.author}</p>

        <button
          type="button"
          className="copy-button"
          id="copy-quote"
          onClick={handleCopy}
        >
          <IconCopy /> Copier
        </button>
        <p className="copy-status" id="copy-status" role="status">
          {copyStatus}
        </p>
      </div>

      <div className="reader-bottom">
        <button
          type="button"
          className="reader-prev"
          id="previous-quote"
          onClick={handlePrev}
          aria-label="Citation précédente"
        >
          <IconArrow />
          <span>Précédente</span>
        </button>
        <span id="reader-position">{positionText}</span>
        <button
          type="button"
          id="next-quote"
          onClick={handleNext}
          aria-label="Citation suivante"
        >
          <span>Suivante</span>
          <IconArrow />
        </button>
      </div>
    </div>
  );
};
