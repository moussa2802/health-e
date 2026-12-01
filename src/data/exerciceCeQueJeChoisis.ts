/**
 * L'exercice « Ce que j'ai vu, ce que je choisis » (séance vidéo 3 du « Cabinet », « Je ne veux pas finir comme ma mère »).
 * Proposé dans Claude outputs/seances/videos/E03_comme_ma_mere_decoupage.md (section 7), texte validé le 30/11/2026,
 * codé le 30/11 à la demande de Papa Moussa (« les coder avant »). 5 questions, une carte parmi 3.
 * La question 5 est sensible : rien n'en part sur le serveur, seule la carte peut être gardée dans le carnet.
 */
import type { ExerciceSimple, ReponsesEx } from './exerciceSeance';
import { texteChoisi } from './exerciceSeance';

export const AVERTISSEMENT_MERE = 'Un exercice pour réfléchir, pas un diagnostic. Si chez toi, hier ou aujourd\'hui, il y a eu des coups, des menaces ou de la peur, ce n\'est pas qu\'un souvenir : parles-en à quelqu\'un, ou dépose ta question, anonymement, dans la boîte.';

/** La carte : d'abord la blessure (toujours prioritaire), puis la sentinelle (la carte d'Aïssatou), sinon le pont. */
export function resultatMere(r: ReponsesEx): 'blessure' | 'sentinelle' | 'pont' {
  if (r.aujourdhui === 'mal' || r.aujourdhui === 'grave') return 'blessure';
  if (r.reflexe === 'ferme' || r.reflexe === 'enerve') return 'sentinelle';
  return 'pont';
}

export const EXERCICE_MERE: ExerciceSimple = {
  lien: '/exercice/ce-que-je-choisis',
  entete: 'CE QUE J\'AI VU, CE QUE JE CHOISIS',
  intro: '5 petites questions sur ce que tu as vu chez toi, enfant, et sur ce que tu en fais aujourd\'hui. Réponds pour toi, pas pour bien faire.',
  questions: [
    {
      cle: 'enfance',
      question: 'Enfant, quand il y avait un problème entre les adultes de la maison, le plus souvent…',
      options: [
        { id: 'parlait', texte: 'On en parlait.' },
        { id: 'taisait', texte: 'On se taisait.' },
        { id: 'cris', texte: 'Ça finissait en cris.' },
        { id: 'rien', texte: 'Je ne voyais rien, ou je ne m\'en souviens pas.' },
      ],
    },
    {
      cle: 'peur',
      question: 'Aujourd\'hui, la peur qui revient le plus dans ton couple (ou quand tu penses au couple) :',
      options: [
        { id: 'absent', texte: 'Que l\'autre ne soit jamais là.' },
        { id: 'silence', texte: 'Qu\'on ne se parle plus.' },
        { id: 'disputes', texte: 'Que tout finisse en disputes.' },
        { id: 'trahison', texte: 'La déception, ou la trahison.' },
        { id: 'aucune', texte: 'Aucune en particulier.' },
      ],
    },
    {
      cle: 'reflexe',
      question: 'Quand un détail te rappelle ce que tu as vu enfant, tu…',
      options: [
        { id: 'attends', texte: 'Le remarques, et attends de voir.' },
        { id: 'question', texte: 'Poses une question à l\'autre.' },
        { id: 'ferme', texte: 'Te fermes, tu boudes.' },
        { id: 'enerve', texte: 'T\'énerves avant même de savoir.' },
      ],
    },
    {
      cle: 'garder',
      question: 'Une chose vue chez tes parents, que tu veux garder :',
      options: [
        { id: 'courage', texte: 'Leur courage.' },
        { id: 'entraide', texte: 'L\'entraide, le partage.' },
        { id: 'foi', texte: 'La foi.' },
        { id: 'humour', texte: 'L\'humour, les rires.' },
        { id: 'respect', texte: 'Le respect, devant les autres.' },
        { id: 'cherche', texte: 'Je cherche encore.' },
      ],
    },
    {
      cle: 'aujourdhui',
      question: 'Ce que tu as vu chez toi enfant, aujourd\'hui…',
      options: [
        { id: 'parle', texte: 'J\'en parle facilement.' },
        { id: 'seul', texte: 'J\'y pense souvent, sans en parler.' },
        { id: 'mal', texte: 'Ça me fait encore mal.' },
        { id: 'grave', texte: 'Il y avait des choses graves : des coups, des menaces, de la peur.' },
      ],
    },
  ],
  resultat: resultatMere,
  cartes: {
    blessure: {
      nom: 'Une blessure à écouter',
      texte: 'Ce que tu as vécu enfant compte encore aujourd\'hui. Ce n\'est pas une faiblesse : c\'est une blessure qui mérite d\'être écoutée, pas d\'être portée sans aide.',
      conseil: 'Parles-en à quelqu\'un de confiance, à un professionnel, ou dans la boîte anonyme.',
    },
    sentinelle: {
      nom: 'La sentinelle',
      texte: 'Tu guettes les signes pour ne pas revivre ce que tu as vu. Cette vigilance vient d\'une vraie douleur. Mais elle te fait parfois voir le passé à la place de la personne en face.',
      conseil: 'Quand un détail t\'alarme, pose une question avant de conclure. Regarde la personne, pas l\'horloge.',
    },
    pont: {
      nom: 'Le pont',
      texte: 'Tu connais ton histoire, mais elle ne décide pas pour toi. Tu sais ce que tu veux garder, et ce que tu veux faire autrement.',
      conseil: 'Dis à l\'autre ce que tu as reçu de tes parents et que tu veux garder. Puis ce que tu veux faire autrement. C\'est une belle conversation à deux.',
    },
  },
  alerte: 'blessure',
  conseilPlus: (r) => (r.aujourdhui === 'grave' ? 'Ce qui s\'est passé n\'était pas de ta faute.' : null),
  ligne: (r) => {
    if (r.garder === 'cherche') return 'Ce que tu gardes : tu le cherches encore, et c\'est déjà une belle question.';
    const t = texteChoisi(EXERCICE_MERE, r, 'garder');
    return t ? `Ce que tu gardes : ${t.charAt(0).toLowerCase()}${t.slice(1).replace(/\.$/, '')}.` : null;
  },
  phraseSemaine: '« Ce soir, je regarde la personne en face, pas mon passé. »',
  avertissement: AVERTISSEMENT_MERE,
  commentaire: 'Et dis-moi en commentaire, sous la vidéo : qu\'est-ce que tu veux garder de tes parents ?',
  partage: { texte: 'J\'ai fait l\'exercice de Dr Lô : ce que j\'ai vu chez mes parents, je le revis ou je le choisis ? Une minute :', fichier: 'ce-que-je-choisis' },
};
