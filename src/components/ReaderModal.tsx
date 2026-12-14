import React, { useEffect, useState, useCallback, useRef } from 'react';
import './ReaderModal.css';
import { QUOTES, sceneImage } from '../data/quotes';
import { IconClose, IconCopy, IconArrow, Wordmark, Rosette } from './Icons';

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
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ id: number; x: number; y: number; time: number } | null>(null);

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
    if (!isClosing) setIsClosing(true);
  }, [isClosing]);

  useEffect(() => {
    if (!isClosing) return;
    // Keep the dialog dismissible if the exit animation is interrupted.
    const timer = window.setTimeout(finishClose, 250);
    return () => window.clearTimeout(timer);
  }, [finishClose, isClosing]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('reader-open');
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove('reader-open');
      touchStartRef.current = null;
    };
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    touchStartRef.current = null;
  }, [quoteIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isClosing) {
        if (['Tab', 'Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
        return;
      }
      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        const controls = dialog
          ? Array.from(dialog.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )).filter((element) => element.getClientRects().length > 0)
          : [];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!first) {
          e.preventDefault();
          dialog?.focus({ preventScroll: true });
        } else if (!dialog?.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus({ preventScroll: true });
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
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
  }, [isOpen, isClosing, handleClose, handlePrev, handleNext]);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartRef.current = null;
    const target = event.target;
    if (isClosing || event.touches.length !== 1 ||
      (target instanceof Element && target.closest('button, a, input, [role="button"]')) ||
      window.getSelection()?.toString()) return;
    const touch = event.touches[0];
    touchStartRef.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY, time: performance.now() };
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start) return;
    const touch = Array.from(event.touches).find(({ identifier }) => identifier === start.id);
    if (event.touches.length !== 1 || !touch ||
      (Math.abs(touch.clientY - start.y) > 12 &&
        Math.abs(touch.clientY - start.y) > Math.abs(touch.clientX - start.x))) {
      touchStartRef.current = null;
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || isClosing || event.touches.length > 0 ||
      performance.now() - start.time > 900 || window.getSelection()?.toString()) return;
    const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === start.id);
    if (!touch) return;
    const distanceX = touch.clientX - start.x;
    const distanceY = touch.clientY - start.y;
    if (Math.abs(distanceX) < 60 || Math.abs(distanceX) < Math.abs(distanceY) * 1.5) return;
    if (distanceX < 0) handleNext();
    else handlePrev();
  };

  const handleCopy = async () => {
    if (isClosing) return;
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
      ref={dialogRef}
      className={isClosing ? 'reader-backdrop is-closing' : 'reader-backdrop'}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && isClosing && event.animationName === 'reader-out') finishClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-latin"
      aria-describedby="reader-translation"
      tabIndex={-1}
    >
      <div className="reader-top">
        <Wordmark />
        <button
          ref={closeButtonRef}
          type="button"
          className="reader-close"
          onClick={handleClose}
          aria-label="Fermer la lecture"
          disabled={isClosing}
        >
          Fermer <IconClose />
        </button>
      </div>

      <div
        ref={scrollRef}
        className="reader-scroll"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => { touchStartRef.current = null; }}
      >
        <div key={quoteIndex} className="reader-content" data-direction={direction}>
          <div className="reader-visual" aria-hidden="true">
            <img src={sceneImage(quote.id)} alt="" width="800" height="800" />
            <span>{quote.numeral}</span>
            <Rosette />
          </div>
          <div className="reader-story">
            <div aria-live="polite" aria-atomic="true">
              <h2 id="reader-latin" lang="la" data-long={quote.latin.length > 24}>{quote.latin}</h2>
              <p id="reader-translation">{quote.translation}</p>
              <p className="reader-author">{quote.author}</p>
              <p className="reader-example">{quote.example}</p>
            </div>
            <button type="button" className="copy-button" id="copy-quote" onClick={handleCopy} disabled={isClosing}>
              <IconCopy /> Copier la citation
            </button>
            <p className="copy-status" role="status">{copyStatus}</p>
          </div>
        </div>
      </div>

      <div className="reader-bottom">
        <button
          type="button"
          className="reader-prev"
          id="previous-quote"
          onClick={handlePrev}
          aria-label="Citation précédente"
          disabled={isClosing}
        >
          <IconArrow />
          <span>Précédente</span>
        </button>
        <span id="reader-position" aria-live="polite">{positionText}</span>
        <span className="reader-progress" aria-hidden="true" style={{ transform: 'scaleX(' + (quoteIndex + 1) / total + ')' }} />
        <button
          type="button"
          id="next-quote"
          onClick={handleNext}
          aria-label="Citation suivante"
          disabled={isClosing}
        >
          <span>Suivante</span>
          <IconArrow />
        </button>
      </div>
    </div>
  );
};
