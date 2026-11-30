/**
 * Ce qui est commun aux exercices simples des séances vidéo du « Cabinet » (séances 3 et 4) : 5 questions à une réponse,
 * puis une carte parmi 3, la phrase de la semaine et l'avertissement. La page qui les affiche : ExerciceSeancePage.
 * Un exercice pour réfléchir, PAS un test ni un diagnostic : jamais rangé parmi les tests. Aucun appel à l'IA.
 */
export interface OptionEx { id: string; texte: string }
export interface QuestionEx { cle: string; question: string; options: OptionEx[] }
export type ReponsesEx = Record<string, string>;
export interface CarteEx { nom: string; texte: string; conseil: string }

/** Un encart sous la carte (ex. « Ta demande, prête à dire »), avec un bouton « Copier » si `copier`. */
export interface EncartEx { titre: string; texte: string; copier?: boolean }

export interface ExerciceSimple {
  lien: string;
  /** Le bandeau en haut de la carte, en capitales */
  entete: string;
  /** Le texte de l'entrée, avant « Commencer » */
  intro: string;
  questions: QuestionEx[];
  resultat: (r: ReponsesEx) => string;
  cartes: Record<string, CarteEx>;
  /** La carte prioritaire : l'avertissement y est affiché en grand, juste sous la carte */
  alerte: string;
  /** Ce qu'on ajoute au conseil de la carte selon les réponses (ex. « Ce qui s'est passé n'était pas de ta faute. ») */
  conseilPlus?: (r: ReponsesEx, carte: string) => string | null;
  /** Une ligne de plus dans la carte (ex. « Ce que tu gardes : … ») */
  ligne?: (r: ReponsesEx, carte: string) => string | null;
  encart?: (r: ReponsesEx, carte: string) => EncartEx | null;
  phraseSemaine: string;
  avertissement: string;
  /** La question du commentaire, sous la vidéo */
  commentaire: string;
  partage: { texte: string; fichier: string };
}

/** Le texte de l'option choisie pour une question (ou null). */
export function texteChoisi(ex: ExerciceSimple, r: ReponsesEx, cle: string): string | null {
  const q = ex.questions.find(x => x.cle === cle);
  return q?.options.find(o => o.id === r[cle])?.texte ?? null;
}
