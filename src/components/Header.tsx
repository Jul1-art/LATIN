import { useEffect, useRef, useState } from 'react';
import { IconDice, Wordmark } from './Icons';

interface HeaderProps {
  onRandomQuote: () => void;
  onToggleMusic: () => void;
  playing: boolean;
}

const links = [
  ['#accueil', 'Accueil'], ['#citations', 'Citations'], ['#au-quotidien', 'Au quotidien'], ['#jeu', 'Le jeu'], ['#film', 'Le film']
];

export function Header({ onRandomQuote, playing, onToggleMusic }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    const desktop = matchMedia('(min-width: 901px)');
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', escape);
    desktop.addEventListener('change', close);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', escape);
      desktop.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header ref={header} className="site-header wrap" id="accueil">
      <a className="header-wordmark" href="#accueil" aria-label="Latin, accueil" onClick={() => setOpen(false)}><Wordmark /></a>
      <nav className="main-nav" aria-label="Navigation principale">
        {links.map(([href, label]) => (
          <a href={href} className="nav-link" key={href}>{label}
            {href === '#citations' && <sup className="nav-count">13</sup>}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <button className="music-switch" type="button" aria-label="Musique d’ambiance" aria-pressed={playing}
          title={playing ? 'Couper la musique' : 'Activer la musique'} onClick={onToggleMusic}>
          <span className="equalizer" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </button>
        <button type="button" className="header-random btn" onClick={() => { setOpen(false); onRandomQuote(); }}>
          <IconDice /> Au hasard
        </button>
        <button ref={menuButton} type="button" className="menu-toggle" aria-expanded={open}
          aria-controls="compact-navigation" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOpen(!open)}>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path className="menu-line menu-line-top" d="M2 8h20" />
            <path className="menu-line menu-line-bottom" d="M2 16h20" />
          </svg>
        </button>
      </div>
      <nav id="compact-navigation" className={'compact-nav' + (open ? ' is-open' : '')}
        aria-label="Navigation compacte" aria-hidden={!open} inert={!open}>
        {links.map(([href, label], index) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>
            <span className="compact-nav-label">{label}</span>
            <span className="compact-nav-number" aria-hidden="true">0{index + 1}</span>
          </a>
        ))}
      </nav>
    </header>
  );
}
