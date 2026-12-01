/**
 * L'exercice à deux « Nos deux langues » (séance vidéo 5 du « Cabinet », « Il est venu avec moi », fin de la saison 1).
 * Proposé dans Claude outputs/seances/videos/E05_il_est_venu_avec_moi_decoupage.md (section 7), texte validé le 30/11/2026,
 * codé le 30/11. Sur UN seul téléphone : chacun répond à son tour aux 4 questions, sans voir les réponses de l'autre.
 * Pour une personne seule : on répond pour soi, puis on devine pour l'autre (la carte le dit). Aucune question sur la peur ou la violence
 * (l'autre pourrait voir la réponse) : l'avertissement est affiché à tous, avant de commencer et sur la carte.
 * Réutilise les 5 langues (séance 1) et les demandes prêtes (séance 4). Ni score, ni appel à l'IA.
 */
import { LANGUES, type Langue } from './exerciceLangueAmour';
import { DEMANDES } from './exerciceDemande';

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;
export type Jour = typeof JOURS[number];

export interface Reponses2 { aime?: Langue; donne?: Langue; ose?: Langue | 'rien'; soir?: Jour | 'change' }
export type Cle2 = keyof Reponses2;
export const CLES: Cle2[] = ['aime', 'donne', 'ose', 'soir'];

export interface Q2 { question: string; questionAutre: string; options: { id: string; texte: string }[] }

export const QUESTIONS_2: Record<Cle2, Q2> = {
  aime: {
    question: 'Je sens l\'amour de l\'autre surtout quand il ou elle…',
    questionAutre: 'D\'après toi, l\'autre sent ton amour surtout quand tu…',
    options: [
      { id: 'presence', texte: 'est là, rien que pour moi.' },
      { id: 'mots', texte: 'me dit un mot gentil.' },
      { id: 'actes', texte: 'm\'aide, règle, assure.' },
      { id: 'tendresse', texte: 'a un geste tendre.' },
      { id: 'attentions', texte: 'a une petite attention.' },
    ],
  },
  donne: {
    question: 'Moi, pour montrer mon amour, je…',
    questionAutre: 'D\'après toi, pour montrer son amour, l\'autre…',
    options: [
      { id: 'presence', texte: 'donne mon temps.' },
      { id: 'mots', texte: 'dis des mots gentils.' },
      { id: 'actes', texte: 'aide, règle, assure.' },
      { id: 'tendresse', texte: 'fais des gestes tendres.' },
      { id: 'attentions', texte: 'pense à de petites attentions.' },
    ],
  },
  ose: {
    question: 'Ce que je n\'ose pas toujours demander en ce moment :',
    questionAutre: 'D\'après toi, ce que l\'autre n\'ose pas toujours te demander :',
    options: [
      { id: 'presence', texte: 'Du temps, rien que tous les deux.' },
      { id: 'mots', texte: 'Un mot gentil.' },
      { id: 'actes', texte: 'Un coup de main.' },
      { id: 'tendresse', texte: 'Un geste tendre.' },
      { id: 'attentions', texte: 'Une petite attention.' },
      { id: 'rien', texte: 'Rien : je demande déjà.' },
    ],
  },
  soir: {
    question: 'Le soir de la semaine où je suis le plus libre :',
    questionAutre: 'D\'après toi, le soir où l\'autre est le plus libre :',
    options: [...JOURS.map(j => ({ id: j, texte: j.charAt(0).toUpperCase() + j.slice(1) })), { id: 'change', texte: 'Ça change tout le temps.' }],
  },
};

export type Carte2 = 'meme' | 'pont' | 'malentendu';

/** La carte, selon ce que chacun donne (question 2) et ce dont l'autre a besoin (question 1). */
export function resultat2(a: Reponses2, b: Reponses2): Carte2 {
  const ab = !!a.donne && a.donne === b.aime;
  const ba = !!b.donne && b.donne === a.aime;
  if (ab && ba) return 'meme';
  if (ab || ba) return 'pont';
  return 'malentendu';
}

/** Le premier soir où les deux sont libres (le même jour), sinon null : « Choisissez-en un ensemble ». */
export function soirCommun(a: Reponses2, b: Reponses2): Jour | null {
  return a.soir && a.soir !== 'change' && a.soir === b.soir ? a.soir : null;
}

/** La demande prête à dire, d'après ce qu'on n'ose pas demander ; « rien » : on garde ce qui marche déjà. */
export function demandeDe(r: Reponses2): string | null {
  if (!r.ose) return null;
  if (r.ose === 'rien') return 'Tu demandes déjà : continue. C\'est un cadeau pour l\'autre.';
  return DEMANDES[r.ose];
}

export const CARTES_2: Record<Carte2, { nom: string; texte: string }> = {
  meme: {
    nom: 'Le même langage',
    texte: 'Vous vous comprenez déjà. Le piège : croire que l\'autre sait tout, et arrêter de le dire.',
  },
  pont: {
    nom: 'Un pont à moitié',
    texte: 'L\'un de vous est bien compris, l\'autre un peu moins. Ce n\'est pas un manque d\'amour : c\'est une langue à apprendre.',
  },
  malentendu: {
    nom: 'Le malentendu d\'Aïssatou et Malick',
    texte: 'Vous vous aimez peut-être fort, mais chacun dans sa langue. L\'un donne, l\'autre ne le voit pas. Comme Aïssatou et Malick, vous pouvez traduire.',
  },
};

export const LIEN_2 = '/exercice/nos-deux-langues';
export const PHRASE_SEMAINE_2 = '« Un soir par semaine, rien que nous deux. »';
export const AVERTISSEMENT_2 = 'Un exercice pour réfléchir à deux, pas un diagnostic. Il suppose que chacun se sent en sécurité avec l\'autre. Si ce n\'est pas le cas, ne le faites pas ensemble : parles-en à quelqu\'un, de ton côté, ou dépose ta question, anonymement, dans la boîte.';
export const SEUL_2 = 'Ce sont tes suppositions : vérifie-les avec l\'autre.';

export const estLangue = (x: unknown): x is Langue => (LANGUES as string[]).includes(x as string);
