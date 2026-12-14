import { useRef, useState } from 'react';
import { QUOTES, normalizeText, sceneImage } from '../data/quotes';
import { CategoryFilter } from '../types';
import { IconSearch, IconDiagonal, IconClose } from './Icons';
import './Collection.css';

const filters = { all: 'Toutes', life: 'Vivre', courage: 'Oser', wisdom: 'Penser' };
const categories = Object.keys(filters) as CategoryFilter[];

export function Collection({ onOpenQuote }: { onOpenQuote: (index: number) => void }) {
  const [active, setActive] = useState<CategoryFilter>('all');
  const [term, setTerm] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const needle = normalizeText(term.trim());
  const results = QUOTES.filter(quote => (active === 'all' || quote.category === active)
    && normalizeText([quote.latin, quote.translation, quote.author].join(' ')).includes(needle));

  return (
    <section className="collection wrap" id="citations" aria-labelledby="collection-title">
      <div className="collection-heading">
        <h2 id="collection-title" className="section-title">Les <em>citations.</em></h2>
        <span className="collection-total" aria-hidden="true">
          {QUOTES.length}
          <svg viewBox="0 0 142 109" fill="none">
            <path pathLength="1" d="M96 12C62 0 0 29 7 68C16 120 137 93 136 45C135 4 74-7 36 22" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        </span>
      </div>
      <div className="collection-tools">
        <div className="filters" role="group" aria-label="Filtrer les citations">
          {categories.map(key => (
            <button key={key} type="button" className="filter" onClick={() => setActive(key)} aria-pressed={active === key}>
              {filters[key]}
            </button>
          ))}
        </div>
        <div className="search">
          <IconSearch />
          <input ref={search} type="search" id="quote-search" placeholder="Mot, traduction, auteur…"
            value={term} onChange={e => setTerm(e.target.value)} aria-label="Rechercher une citation" enterKeyHint="search"
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
          {term && <button type="button" className="search-clear" aria-label="Effacer la recherche"
            onClick={() => { setTerm(''); search.current?.focus(); }}><IconClose /></button>}
        </div>
      </div>
      <ol className="quote-list" id="quote-list" aria-label="Citations latines" key={active}>
        {results.map((quote, i) => (
          <li key={quote.id} className="quote-item" style={{ animationDelay: Math.min(i * 32, 210) + 'ms' }}>
            <button type="button" className="quote-row" onClick={() => onOpenQuote(quote.id)} aria-haspopup="dialog">
              <span className="quote-number" aria-hidden="true">{quote.numeral}</span>
              <img className="quote-photo" src={sceneImage(quote.id)} alt="" width="84" height="84" loading="lazy" />
              <span className="quote-latin" lang="la">{quote.latin}</span>
              <span className="quote-info">
                <span className="quote-translation">{quote.translation}</span>
                <span className="quote-source">{quote.author}</span>
              </span>
              <span className="row-arrow" aria-hidden="true"><IconDiagonal /></span>
            </button>
          </li>
        ))}
      </ol>
      {results.length === 0 && (
        <div className="empty-state">
          <p>Aucune citation trouvée.</p>
          <button type="button" className="btn btn-ink" onClick={() => { setTerm(''); setActive('all'); search.current?.focus(); }}>Afficher toutes les citations</button>
        </div>
      )}
      <p className="sr-only" role="status">{results.length} citation{results.length > 1 ? 's' : ''} à découvrir</p>
    </section>
  );
}
