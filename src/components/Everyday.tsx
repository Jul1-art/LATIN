import { useEffect, useRef, useState } from 'react';
import { IconArrow, IconDiagonal, Rosette } from './Icons';
import './Everyday.css';

const stories = [
  {
    name: 'Audi', theme: 'Automobile', translation: 'Écoute !', art: 'road',
    text: <>En allemand, <em lang="de">horch !</em> veut dire « écoute ! ». C’est aussi le nom du fondateur, August Horch. En le traduisant en latin, on obtient le nom de la marque.</>,
  },
  {
    name: 'Expecto Patronum', theme: 'Magie', translation: 'J’attends un protecteur.', art: 'stars',
    text: <>Dans les romans <em>Harry Potter</em>, ce sortilège fait apparaître un gardien. La formule donne déjà un indice sur ce qu’on espère invoquer.</>,
  },
  {
    name: 'Acer', theme: 'Informatique', translation: 'Vif, aigu, piquant.', art: 'computer',
    text: <>Vous avez peut-être déjà vu ce mot sur un ordinateur. En latin, on peut aussi s’en servir pour décrire un esprit vif ou un goût piquant.</>,
  },
  {
    name: 'Et cetera', theme: 'Écriture', translation: 'Et les autres choses.', art: 'writing',
    text: <>Un crayon, une gomme, un cahier, etc. Ces trois lettres à la fin de la liste sont l’abréviation de deux mots latins que l’on prononce encore aujourd’hui.</>,
  },
];

const words = [ ['Anima', 'L’âme'], ['Sana', 'Saine'], ['In', 'Dans'], ['Corpore', 'Un corps'], ['Sano', 'Sain'] ];
const expressions = [
  ['A priori', 'Au premier abord', 'On avance une première idée avant de l’avoir vérifiée.', 'A priori, on peut faire le trajet en une heure.'],
  ['Vice versa', 'Et réciproquement', 'Ce qu’on vient de dire reste vrai si l’on inverse les rôles.', 'Elle m’aide en maths et vice versa.'],
  ['A contrario', 'Au contraire', 'On s’appuie sur le cas opposé pour en tirer une conclusion.', 'Les places en rouge sont prises. A contrario, celles en vert sont libres.'],
];
const media = import.meta.env.BASE_URL + 'assets/';

function Clip({ name }: { name: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    let visible = false;
    function sync() {
      if (!visible || document.hidden || video.closest('[inert]')) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) video.src = media + name + '.mp4';
      void video.play().catch(() => {});
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.intersectionRatio >= .32; sync(); }, { threshold: .32 });
    observer.observe(video);
    const dialogObserver = new MutationObserver(sync);
    const site = video.closest('.site');
    if (site) dialogObserver.observe(site, { attributes: true, attributeFilter: ['inert'] });
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      dialogObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [name]);
  return <video ref={ref} preload="none" poster={media + name + '.webp'} muted loop playsInline aria-hidden="true" />;
}

function Stories() {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const start = useRef<{x: number; y: number} | null>(null);
  const story = stories[current];
  function change(n: number, focus = false) {
    const next = (n + stories.length) % stories.length;
    setCurrent(next);
    if (focus) tabs.current?.querySelectorAll('button')[next].focus();
  }
  return (
    <div className="stories" role="region" aria-label="Marques et expressions" aria-roledescription="carrousel">
      <div ref={tabs} className="story-tabs" role="tablist" aria-label="Choisir un exemple" onKeyDown={e => {
        const moves: Record<string, number> = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: stories.length - 1 };
        if (e.key in moves) { e.preventDefault(); change(moves[e.key], true); }
      }}>
        {stories.map(({theme}, i) => (
          <button type="button" key={theme} id={'story-' + i} role="tab" aria-controls="current-story" tabIndex={current === i ? 0 : -1}
            aria-selected={current === i} onClick={() => change(i)}>{theme}</button>
        ))}
      </div>
      <div className="story-panel" id="current-story" role="tabpanel" aria-labelledby={'story-' + current} tabIndex={0}
        onTouchStart={e => { start.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={e => {
          if (!start.current || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - start.current.x;
          const dy = e.changedTouches[0].clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.6)) change(current + (dx > 0 ? -1 : 1));
        }}>
        <div className={'story-art scene-' + story.art} key={story.art} aria-hidden="true">
          {story.art === 'computer' ? <img src={media + 'computer.webp'} alt="" /> : <Clip name={story.art} />}
          {story.art === 'road' && <svg width="240" height="120" viewBox="0 0 240 120" className="road-scribble" fill="none">
            <path pathLength="1" d="M10 94C52 65 154 84 177 52C199 19 123 11 135 45C145 76 207 56 231 26L224 55M231 26L201 28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          {story.art === 'stars' && <Rosette />}
          {story.art === 'writing' && <span>etc.</span>}
        </div>
        <div className="story-body" aria-live="polite" aria-atomic="true">
          <div key={story.name} className="story-copy">
            <h3 lang="la" data-long={story.name.length > 10}>{story.name}</h3>
            <p className="story-translation">« {story.translation} »</p>
            <p>{story.text}</p>
          </div>
        </div>
      </div>
      <div className="story-controls">
        <button className="round-btn" type="button" aria-label="Exemple précédent" onClick={() => change(current - 1)}><IconArrow /></button>
        <span>0{current + 1} / 0{stories.length}</span>
        <button className="round-btn" type="button" aria-label="Exemple suivant" onClick={() => change(current + 1)}><IconArrow /></button>
      </div>
    </div>
  );
}

function Conversation() {
  const [opened, setOpened] = useState<number[]>([]);
  return (
    <div className="conversation wrap">
      <h3>Dans la <em>conversation.</em></h3>
      <div className="expressions">
        {expressions.map(([title, meaning, explanation, example], i) => {
          const expanded = opened.includes(i);
          return (
            <div className="phrase" key={title}>
              <h4>
                <button type="button" aria-expanded={expanded} aria-controls={'meaning-' + i}
                  onClick={() => setOpened(expanded ? opened.filter(k => k !== i) : [...opened, i])}>
                  <span lang="la">{title}</span><span>{meaning}</span><span className="cross" aria-hidden="true" />
                </button>
              </h4>
              <div className="phrase-detail" id={'meaning-' + i} aria-hidden={!expanded} inert={!expanded}>
                <div><p>{explanation}</p><blockquote>« {example} »</blockquote></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Everyday({ onOpenQuote }: { onOpenQuote: (id: number) => void }) {
  return (
    <section className="everyday" id="au-quotidien" aria-labelledby="everyday-title">
      <div className="wrap">
        <div className="everyday-heading">
          <h2 id="everyday-title" className="section-title">Le latin, <em>incognito.</em></h2>
          <p>Sur une calandre, dans un sortilège ou au détour d’une phrase, on croise le latin tous les jours. Parfois, on le parle déjà.</p>
        </div>
        <Stories />
      </div>
      <article className="asics" aria-labelledby="asics-title">
        <Clip name="swimmer" />
        <div className="wrap">
          <h3 id="asics-title"><span className="sr-only">ASICS. </span>Une âme saine dans un corps sain.</h3>
          <dl className="asics-words" aria-label="Les cinq mots de la devise ASICS">
            {words.map(([latin, french]) => (
              <div key={latin}>
                <dt lang="la"><span aria-hidden="true">{latin[0]}</span><span>{latin}</span></dt>
                <dd>{french}</dd>
              </div>
            ))}
          </dl>
          <div className="asics-bottom">
            <p>Les cinq lettres d’<strong>ASICS</strong> reprennent les initiales de cette devise, inspirée d’une maxime de Juvénal.</p>
            <button type="button" className="text-button" onClick={() => onOpenQuote(5)}>Lire la maxime <IconDiagonal /></button>
          </div>
        </div>
      </article>
      <Conversation />
    </section>
  );
}
