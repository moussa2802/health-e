/**
 * L'exercice « Ta vie ou ton écran ? » (séance vidéo 2 du « Cabinet », « Les coachs m'ont ouvert les yeux »).
 * Proposé dans Claude outputs/seances/videos/E02_les_coachs_decoupage.md (section 7), validé avec la séance le 28/11/2026.
 * Un exercice pour réfléchir, PAS un test ni un diagnostic : il n'est jamais rangé parmi les tests. 5 questions (la 3e est
 * sautée si aucune phrase n'est restée en tête), puis une carte parmi 3. Aucune phrase n'est attribuée à quelqu'un. Aucun appel à l'IA.
 */
import type { Langue } from './exerciceLangueAmour';

export type Ressenti = 'idee' | 'rien' | 'doute';
export type Verite = 'vraie' | 'ailleurs' | 'jamais_demande';
export type Avant = 'bien' | 'pareil' | 'mal';
export type Carte = 'tes_yeux' | 'lunettes' | 'malaise';

export interface Option<T extends string> { id: T; texte: string }

export const Q_RESSENTI = {
  question: 'Après une vidéo de conseils de couple, le plus souvent, tu te sens…',
  options: [
    { id: 'idee', texte: 'J\'ai une idée utile à essayer.' },
    { id: 'rien', texte: 'Rien ne change.' },
    { id: 'doute', texte: 'Je doute davantage de mon couple.' },
  ] as Option<Ressenti>[],
};

/** Des phrases qu'on entend partout : attribuées à personne. 'aucune' saute la question 3. */
export const Q_PHRASE = {
  question: 'Laquelle de ces phrases t\'est déjà restée en tête ?',
  options: [
    { id: 'appels', texte: '« Un homme qui t\'aime t\'appelle trois fois par jour. »' },
    { id: 'photo', texte: '« S\'il ne poste jamais ta photo, il te cache. »' },
    { id: 'demande', texte: '« Une femme qui t\'aime ne te demande rien. »' },
    { id: 'telephone', texte: '« Si elle regarde ton téléphone, elle ne te respecte pas. »' },
    { id: 'mieux', texte: '« Tu mérites mieux. »' },
    { id: 'aucune', texte: 'Aucune.' },
  ] as Option<string>[],
};

export const Q_VERITE = {
  question: 'Cette phrase, dans TON couple, elle est…',
  options: [
    { id: 'vraie', texte: 'Vraie : je la vis vraiment.' },
    { id: 'ailleurs', texte: 'Vraie chez d\'autres, pas chez nous.' },
    { id: 'jamais_demande', texte: 'Je ne sais pas : je n\'ai jamais demandé.' },
  ] as Option<Verite>[],
};

/** Les 5 langues de la série (séance 1), plus « rien en ce moment ». */
export const Q_SIGNE = {
  question: 'Chez toi, qu\'est-ce qui montre que l\'autre pense à toi ?',
  options: [
    { id: 'presence', texte: 'Il ou elle est là, rien que pour moi.' },
    { id: 'mots', texte: 'Un mot gentil, un « tu as mangé ? ».' },
    { id: 'actes', texte: 'Il ou elle règle, aide, assure.' },
    { id: 'tendresse', texte: 'Un geste tendre.' },
    { id: 'attentions', texte: 'Une petite attention.' },
    { id: 'rien', texte: 'Je ne vois rien en ce moment.' },
  ] as Option<Langue | 'rien'>[],
};

export const Q_AVANT = {
  question: 'Avant de regarder ces vidéos, ton couple allait…',
  options: [
    { id: 'bien', texte: 'Plutôt bien.' },
    { id: 'pareil', texte: 'Comme aujourd\'hui.' },
    { id: 'mal', texte: 'Déjà mal : les vidéos ont mis des mots dessus.' },
  ] as Option<Avant>[],
};

export interface Reponses { ressenti?: Ressenti; phrase?: string; verite?: Verite; signe?: Langue | 'rien'; avant?: Avant }

/** Les questions à poser, dans l'ordre, selon les réponses déjà données (la 3e disparaît si « Aucune »). */
export function questions(r: Reponses): (keyof Reponses)[] {
  const q: (keyof Reponses)[] = ['ressenti', 'phrase'];
  if (r.phrase !== 'aucune') q.push('verite');
  q.push('signe', 'avant');
  return q;
}

/**
 * La carte. D'abord le malaise réel (le couple allait déjà mal, la phrase est vécue, ou plus aucun signe) : on ne le
 * met jamais sur le compte de l'écran. Puis les lunettes prêtées (les vidéos font douter). Sinon, tes yeux à toi.
 */
export function resultat(r: Reponses): Carte {
  if (r.avant === 'mal' || r.verite === 'vraie' || r.signe === 'rien') return 'malaise';
  if (r.ressenti === 'doute') return 'lunettes';
  return 'tes_yeux';
}

export interface CarteVieEcran { nom: string; texte: string; conseil: string }

export const CARTES: Record<Carte, CarteVieEcran> = {
  tes_yeux: {
    nom: 'Tes yeux à toi',
    texte: 'Tu sais faire le tri. Tu écoutes les conseils, mais tu regardes d\'abord ta vie.',
    conseil: 'Garde les conseils qui ressemblent à ta vie, laisse les autres. Et si un jour une phrase te fait douter, pose-la comme une question à l\'autre.',
  },
  lunettes: {
    nom: 'Des lunettes prêtées',
    texte: 'Ton couple n\'a peut-être pas changé. C\'est ton regard qu\'on a réglé à ta place, à coups de règles faites pour tout le monde.',
    conseil: 'Transforme la règle en question à poser : « Est-ce que c\'est vrai chez nous ? » Puis regarde ce que l\'autre fait déjà pour toi.',
  },
  malaise: {
    nom: 'Un vrai malaise à écouter',
    texte: 'Ton malaise ne vient peut-être pas de l\'écran. Il mérite qu\'on l\'écoute, pas qu\'on le fasse taire.',
    conseil: 'Parles-en : à l\'autre, à quelqu\'un de confiance, ou dans la boîte anonyme. Cette carte ne te dit ni « reste » ni « pars » : elle te dit que ce que tu ressens compte.',
  },
};

/** La phrase choisie, barrée, remplacée par cette question sur la carte. */
export const QUESTION_A_POSER = 'Est-ce que c\'est vrai chez nous ?';
export const PHRASE_SEMAINE = '« Avant de croire une règle, je regarde ma vie. »';
export const AVERTISSEMENT = 'Un exercice pour réfléchir, pas un diagnostic. Si chez toi il y a des menaces, des coups ou de la peur, ce n\'est plus une question de conseils : parles-en à quelqu\'un, ou dépose ta question, anonymement, dans la boîte.';
