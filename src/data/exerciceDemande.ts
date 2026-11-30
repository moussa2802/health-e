/**
 * L'exercice « De la devinette à la demande » (séance vidéo 4 du « Cabinet », « Je ne lui demande jamais rien »).
 * Proposé dans Claude outputs/seances/videos/E04_je_ne_demande_rien_decoupage.md (section 7), texte validé le 30/11/2026,
 * codé le 30/11. 5 questions, une carte parmi 3, et « Ta demande, prête à dire » (sauf sur la carte d'alerte : on ne
 * pousse pas quelqu'un qui a peur à aller demander). Les demandes prêtes servent aussi à l'exercice à deux (séance 5).
 */
import type { Langue } from './exerciceLangueAmour';
import type { ExerciceSimple, ReponsesEx } from './exerciceSeance';

/** La demande prête à dire, selon la langue de l'amour (quoi, quand, pourquoi : la règle de la séance 4). */
export const DEMANDES: Record<Langue, string> = {
  presence: 'Samedi soir, j\'aimerais une heure rien que nous deux, téléphones posés. Ça me ferait du bien.',
  mots: 'Ce soir, j\'aimerais que tu me dises ce que tu aimes chez moi. Ça me ferait du bien.',
  actes: 'Cette semaine, j\'aimerais que tu m\'aides pour… (à compléter). Ça me soulagerait.',
  tendresse: 'Ce soir, j\'aimerais qu\'on se prenne dans les bras, juste un moment. Ça me ferait du bien.',
  attentions: 'Cette semaine, j\'aimerais un petit signe que tu as pensé à moi. Ça me ferait du bien.',
};

export const AVERTISSEMENT_DEMANDE = 'Un exercice pour réfléchir, pas un diagnostic. Si demander te fait peur, parce qu\'on te crie dessus, te menace ou te frappe, ce n\'est plus une question de demande : parles-en à quelqu\'un, ou dépose ta question, anonymement, dans la boîte.';

/** La carte : d'abord la parole qui ne passe pas (toujours prioritaire), puis la devinette (la carte d'Aïssatou), sinon la demande claire. */
export function resultatDemande(r: ReponsesEx): 'parole' | 'devinette' | 'claire' {
  if (r.reaction === 'moque' || r.reaction === 'peur') return 'parole';
  if (['allusions', 'attendre', 'explose'].includes(r.besoin) || ['boude', 'reproche', 'garde'].includes(r.devine)) return 'devinette';
  return 'claire';
}

export const EXERCICE_DEMANDE: ExerciceSimple = {
  lien: '/exercice/demande',
  entete: 'DE LA DEVINETTE À LA DEMANDE',
  intro: '5 petites questions sur ta façon de demander (ou de ne pas demander) dans ton couple. À la fin, ta demande est prête à dire.',
  questions: [
    {
      cle: 'besoin',
      question: 'Quand tu as besoin de quelque chose dans ton couple, le plus souvent…',
      options: [
        { id: 'clair', texte: 'Je le dis clairement.' },
        { id: 'allusions', texte: 'Je fais des allusions.' },
        { id: 'attendre', texte: 'J\'attends que l\'autre devine.' },
        { id: 'explose', texte: 'Je me tais, puis j\'explose.' },
      ],
    },
    {
      cle: 'devine',
      question: 'Quand l\'autre ne devine pas, tu…',
      options: [
        { id: 'redis', texte: 'Le redis, simplement.' },
        { id: 'boude', texte: 'Boudes.' },
        { id: 'reproche', texte: 'Fais un reproche.' },
        { id: 'garde', texte: 'Gardes tout pour toi.' },
      ],
    },
    {
      cle: 'frein',
      question: 'Ce qui t\'empêche le plus de demander :',
      options: [
        { id: 'non', texte: 'La peur d\'entendre non.' },
        { id: 'compte', texte: '« Si je dois demander, ça ne compte plus. »' },
        { id: 'gens', texte: 'Ce que disent les gens autour de moi.' },
        { id: 'sais_pas', texte: 'Je ne sais pas toujours ce que je veux.' },
        { id: 'rien', texte: 'Rien : je demande.' },
      ],
    },
    {
      cle: 'langue',
      question: 'En ce moment, ce qui te ferait le plus de bien :',
      options: [
        { id: 'presence', texte: 'Du temps, rien que tous les deux.' },
        { id: 'mots', texte: 'Un mot gentil.' },
        { id: 'actes', texte: 'Un coup de main.' },
        { id: 'tendresse', texte: 'Un geste tendre.' },
        { id: 'attentions', texte: 'Une petite attention.' },
      ],
    },
    {
      cle: 'reaction',
      question: 'Quand tu demandes quelque chose, l\'autre…',
      options: [
        { id: 'ecoute', texte: 'Écoute, même s\'il ou elle dit parfois non.' },
        { id: 'oublie', texte: 'Oublie souvent.' },
        { id: 'moque', texte: 'Se moque, ou s\'énerve.' },
        { id: 'peur', texte: 'Me fait peur.' },
        { id: 'jamais', texte: 'Je ne sais pas : je ne demande jamais.' },
      ],
    },
  ],
  resultat: resultatDemande,
  cartes: {
    parole: {
      nom: 'Une parole qui ne passe pas',
      texte: 'Si demander te vaut des moqueries ou de la colère, le problème n\'est pas ta façon de demander.',
      conseil: 'Parles-en à quelqu\'un de confiance, ou dans la boîte anonyme. Si tu as peur de l\'autre, ce n\'est plus une question de demande.',
    },
    devinette: {
      nom: 'La devinette',
      texte: 'Tu attends que l\'autre devine, puis tu lui en veux de ne pas avoir trouvé. Ce n\'est pas un caprice : souvent, c\'est la peur d\'entendre non.',
      conseil: 'Donne la question avec l\'examen : quoi, quand, pourquoi. Et souviens-toi : un non à une demande n\'est pas un non à toi.',
    },
    claire: {
      nom: 'La demande claire',
      texte: 'Tu sais dire ce dont tu as besoin. C\'est un cadeau pour l\'autre : il sait comment t\'aimer.',
      conseil: 'Remercie quand l\'autre répond. On refait plus volontiers ce qui a fait du bien.',
    },
  },
  alerte: 'parole',
  encart: (r, carte) => (carte === 'parole' || !r.langue || !(r.langue in DEMANDES) ? null
    : { titre: 'TA DEMANDE, PRÊTE À DIRE', texte: `« ${DEMANDES[r.langue as Langue]} »`, copier: true }),
  phraseSemaine: '« Personne ne lit dans les pensées : je demande. »',
  avertissement: AVERTISSEMENT_DEMANDE,
  commentaire: 'Et dis-moi en commentaire, sous la vidéo : tu demandes, ou tu attends qu\'on devine ?',
  partage: { texte: 'J\'ai fait l\'exercice de Dr Lô : tu demandes, ou tu attends qu\'on devine ? Une minute :', fichier: 'demande' },
};
