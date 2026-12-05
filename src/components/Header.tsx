import React, { useEffect, useRef, useState } from 'react';
import { IconLogoMark, IconDiagonal, IconClose } from './Icons';

interface HeaderProps {
  onRandomQuote: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onRandomQuote }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const desktop = window.matchMedia('(min-width: 901px)');
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeWithEscape);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeWithEscape);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [menuOpen]);

  return (
    <header ref={headerRef} className="site-header wrap" id="accueil" role="banner">
      <a className="wordmark header-wordmark" href="#accueil" aria-label="LATIN, accueil">
        <IconLogoMark className="logo-mark" />
        <span className="brand-letters">LATIN</span>
        <span className="brand-period">.</span>
      </a>
      <nav className="main-nav" aria-label="Navigation principale">
        <a href="#accueil" className="nav-link">Découvrir</a>
        <a href="#citations" className="nav-link">
          Les citations <span className="nav-count">13</span>
        </a>
        <a href="#au-quotidien" className="nav-link">Au quotidien</a>
      </nav>
      <div className="header-actions">
        <button
          type="button"
          className="header-random header-btn-random"
          onClick={onRandomQuote}
        >
          Au hasard <IconDiagonal className="icon" />
        </button>
        <button
          ref={menuButtonRef}
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="compact-navigation"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setMenuOpen(open => !open)}
        >
          {menuOpen ? <IconClose /> : <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>}
        </button>
      </div>
      <nav
        id="compact-navigation"
        className={`compact-nav${menuOpen ? ' is-open' : ''}`}
        aria-label="Navigation compacte"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <a href="#accueil" onClick={() => setMenuOpen(false)}>Découvrir <span>01</span></a>
        <a href="#citations" onClick={() => setMenuOpen(false)}>Les citations <span>02</span></a>
        <a href="#au-quotidien" onClick={() => setMenuOpen(false)}>Au quotidien <span>03</span></a>
      </nav>
    </header>
  );
};
