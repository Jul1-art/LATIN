import { Quote, FilmChapter } from '../types';

declare const __FILM_INFO__: typeof import('../../public/film/chapters.json');
const filmInfo = __FILM_INFO__;

export const FILM_DURATION = filmInfo.duration;

export const QUOTES: Quote[] = [
  {
    id: 0,
    latin: "Tu quoque, mi fili !",
    translation: "Toi aussi, mon fils !",
    author: "Attribué à Jules César, 44 av. J.-C.",
    example: "Un ami se joint à ceux qui vous taquinent. Avec un air de tragédie, vous lui lancez « Toi aussi, mon fils ! »",
    category: "wisdom",
    numeral: "I",
  },
  {
    id: 1,
    latin: "Memento mori.",
    translation: "Souviens-toi que tu vas mourir.",
    author: "Tradition stoïcienne",
    example: "Devant une vieille photo de classe, on mesure le temps qui passe. Ces deux mots invitent à réfléchir à ce qu’on veut faire du temps qui reste.",
    category: "life",
    numeral: "II",
  },
  {
    id: 2,
    latin: "Alea jacta est.",
    translation: "Le sort en est jeté.",
    author: "Jules César, 49 av. J.-C.",
    example: "Vous venez d’envoyer votre candidature. Plus moyen de la modifier, il faut maintenant attendre la réponse.",
    category: "courage",
    numeral: "III",
  },
  {
    id: 3,
    latin: "Carpe diem.",
    translation: "Cueille le jour.",
    author: "Horace, 23 av. J.-C.",
    example: "Il fait beau et vos amis proposent une balade. Les messages attendront, vous partez avec eux.",
    category: "life",
    numeral: "IV",
  },
  {
    id: 4,
    latin: "Dura lex, sed lex.",
    translation: "La loi est dure, mais c'est la loi.",
    author: "Maxime juridique",
    example: "Votre but est refusé pour quelques centimètres de hors-jeu. Le règlement s’applique, même quand la décision fait mal.",
    category: "wisdom",
    numeral: "V",
  },
  {
    id: 5,
    latin: "Mens sana in corpore sano.",
    translation: "Un esprit sain dans un corps sain.",
    author: "Juvénal, Ier-IIe siècle",
    example: "Après une heure de révision, vous allez courir. Au retour, les idées sont plus claires.",
    category: "life",
    numeral: "VI",
  },
  {
    id: 6,
    latin: "Si vis pacem, para bellum.",
    translation: "Si tu veux la paix, prépare la guerre.",
    author: "Végèce, IVe siècle",
    example: "Deux équipes se mettent d’accord sur les règles avant le tournoi. Prévoir les désaccords peut éviter bien des disputes.",
    category: "wisdom",
    numeral: "VII",
  },
  {
    id: 7,
    latin: "Errare humanum est, perseverare diabolicum.",
    translation: "L'erreur est humaine, persévérer est diabolique.",
    author: "Sénèque (attribué)",
    example: "Confondre deux mots en latin, ça arrive. Répéter la même erreur sans jamais ouvrir le dictionnaire, c’est une autre histoire.",
    category: "wisdom",
    numeral: "VIII",
  },
  {
    id: 8,
    latin: "Veni, vidi, vici.",
    translation: "Je suis venu, j'ai vu, j'ai vaincu.",
    author: "Jules César, 47 av. J.-C.",
    example: "Une épreuve, une tentative, une victoire. Voilà de quoi raconter un succès en trois verbes.",
    category: "courage",
    numeral: "IX",
  },
  {
    id: 9,
    latin: "Ave !",
    translation: "Salut ! / Je te salue !",
    author: "Salutation romaine",
    example: "Pour saluer un camarade avec un peu de panache, essayez « Ave ! » demain matin.",
    category: "life",
    numeral: "X",
  },
  {
    id: 10,
    latin: "Omnes vulnerant, ultima necat.",
    translation: "Toutes blessent, la dernière tue.",
    author: "Inscription de cadran solaire",
    example: "Sur un cadran solaire, qui sont « toutes » celles qui blessent ? Les heures. La dernière marque la fin d’une vie.",
    category: "life",
    numeral: "XI",
  },
  {
    id: 11,
    latin: "Audacibus fortuna juvat.",
    translation: "La fortune sourit aux audacieux.",
    author: "Virgile, Ier siècle av. J.-C.",
    example: "Vous hésitez à monter sur scène. Un ami vous souffle ces mots et vous voilà au micro.",
    category: "courage",
    numeral: "XII",
  },
  {
    id: 12,
    latin: "Ad astra per ardua.",
    translation: "Vers les étoiles à travers les difficultés.",
    author: "Devise latine",
    example: "Les premières notes sonnent faux. Un an plus tard, après bien des répétitions, vous jouez votre premier concert.",
    category: "courage",
    numeral: "XIII",
  },
];

export const FILM_CHAPTERS: FilmChapter[] = filmInfo.chapters;
export const FILM_CAPTIONS = filmInfo.captions;

export function sceneImage(id: number) {
  return import.meta.env.BASE_URL + 'assets/citations/' + (id + 1) + '.webp';
}

export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
}
