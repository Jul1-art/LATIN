import { Quote, FilmChapter } from '../types';
import filmInfo from '../../public/film/chapters.json';

export const FILM_DURATION = filmInfo.duration;

export const QUOTES: Quote[] = [
  {
    id: 0,
    latin: "Tu quoque, mi fili !",
    translation: "Toi aussi, mon fils !",
    author: "Jules César, 44 av. J.-C.",
    icon: "account_balance",
    category: "wisdom",
    numeral: "I",
  },
  {
    id: 1,
    latin: "Memento mori.",
    translation: "Souviens-toi que tu vas mourir.",
    author: "Tradition Stoïcienne",
    icon: "hourglass_empty",
    category: "life",
    numeral: "II",
  },
  {
    id: 2,
    latin: "Alea jacta est.",
    translation: "Le sort en est jeté.",
    author: "Jules César, 49 av. J.-C.",
    icon: "swords",
    category: "courage",
    numeral: "III",
  },
  {
    id: 3,
    latin: "Carpe diem.",
    translation: "Cueille le jour.",
    author: "Horace, 23 av. J.-C.",
    icon: "local_florist",
    category: "life",
    numeral: "IV",
  },
  {
    id: 4,
    latin: "Dura lex, sed lex.",
    translation: "La loi est dure, mais c'est la loi.",
    author: "Maxime Juridique",
    icon: "gavel",
    category: "wisdom",
    numeral: "V",
  },
  {
    id: 5,
    latin: "Mens sana in corpore sano.",
    translation: "Un esprit sain dans un corps sain.",
    author: "Juvénal, Ier-IIe siècle",
    icon: "self_improvement",
    category: "life",
    numeral: "VI",
  },
  {
    id: 6,
    latin: "Si vis pacem, para bellum.",
    translation: "Si tu veux la paix, prépare la guerre.",
    author: "Végèce, IVe siècle",
    icon: "shield",
    category: "wisdom",
    numeral: "VII",
  },
  {
    id: 7,
    latin: "Errare humanum est, perseverare diabolicum.",
    translation: "L'erreur est humaine, persévérer est diabolique.",
    author: "Sénèque (attribué)",
    icon: "psychology_alt",
    category: "wisdom",
    numeral: "VIII",
  },
  {
    id: 8,
    latin: "Veni, vidi, vici.",
    translation: "Je suis venu, j'ai vu, j'ai vaincu.",
    author: "Jules César, 47 av. J.-C.",
    icon: "emoji_events",
    category: "courage",
    numeral: "IX",
  },
  {
    id: 9,
    latin: "Ave !",
    translation: "Salut ! / Je te salue !",
    author: "Salutation Romaine",
    icon: "waving_hand",
    category: "life",
    numeral: "X",
  },
  {
    id: 10,
    latin: "Omnes vulnerant, ultima necat.",
    translation: "Toutes blessent, la dernière tue.",
    author: "Inscription de cadran solaire",
    icon: "watch",
    category: "life",
    numeral: "XI",
  },
  {
    id: 11,
    latin: "Audacibus fortuna juvat.",
    translation: "La fortune sourit aux audacieux.",
    author: "Virgile, Ier siècle av. J.-C.",
    icon: "monetization_on",
    category: "courage",
    numeral: "XII",
  },
  {
    id: 12,
    latin: "Ad astra per ardua.",
    translation: "Vers les étoiles à travers les difficultés.",
    author: "Devise latine",
    icon: "stars",
    category: "courage",
    numeral: "XIII",
  },
];

export const FILM_CHAPTERS: FilmChapter[] = filmInfo.chapters;
export const FILM_CAPTIONS = filmInfo.captions;

export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
}
