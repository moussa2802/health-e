/**
 * Les exercices de la saison 2 du « Cabinet » (Fallou), un par séance, d'après les découpages validés par Papa Moussa
 * (Claude outputs/seances/videos/S2E0n_*_decoupage.md, section 7). Page : ExerciceSaison2Page.
 * Ouverts à tous, même quand la séance ne l'est pas encore pour la personne (choix du 2/12/2026) : la vidéo des réseaux
 * envoie vers l'exercice. Des exercices pour réfléchir, PAS des tests : ni score, ni appel à l'IA, jamais rangés parmi les tests.
 * Les réponses restent sur le téléphone : rien n'est envoyé au serveur (on peut seulement enregistrer sa carte en image,
 * ou partager une phrase, si la personne le choisit). Aucune question sur le départ, la pirogue ou un projet de voyage.
 */

export type ValeurEx = string | string[] | number | Record<string, number>;
export type ReponsesS2 = Record<string, ValeurEx>;

export type EtapeS2 =
  /** Une réponse ; « autre » ouvre un champ libre */
  | { type: 'choix'; cle: string; question: string; options: string[]; autre?: boolean }
  /** Plusieurs réponses ; `message` s'affiche dès qu'on a coché quelque chose */
  | { type: 'multi'; cle: string; question: string; aide?: string; options: string[]; autre?: boolean; message?: string }
  /** Un curseur de 0 à 10 */
  | { type: 'curseur'; cle: string; question: string; aide?: string }
  /** Une part pour chaque ligne : aucune, petite, moyenne, grosse */
  | { type: 'niveaux'; cle: string; question: string; aide?: string; items: string[] }
  /** Un ou plusieurs champs courts, avec des exemples à toucher ; `dates` : « je le fais avant le » */
  | { type: 'champs'; cle: string; question: string; aide?: string; nb: number; exemples: string[]; dates?: boolean; facultatif?: boolean; message?: string };

export interface ExerciceS2 {
  id: 'pensee' | 'gateau' | 'vitrine' | 'petits-pas' | 'attentes';
  lien: string;
  /** Le bandeau en haut de la carte, en capitales */
  entete: string;
  sousTitre: string;
  intro: string;
  etapes: (r: ReponsesS2) => EtapeS2[];
  phraseSemaine: string;
  avertissement: string;
  /** La question de la fin (comme en commentaire sous la vidéo) */
  commentaire: string;
  partage: { texte: string; fichier: string };
}

export const NIVEAUX = ['Aucune', 'Petite', 'Moyenne', 'Grosse'] as const;
export const AUTRE = 'Autre';

const AVERT = 'Un exercice pour réfléchir, pas un diagnostic. Tes réponses restent sur ton téléphone.';
const AVERT_MAL = `${AVERT} Si tu penses à te faire du mal, n'attends pas : parles-en tout de suite à quelqu'un.`;

/** Séance 1 « Je pars jeudi » : la chaîne de la pensée (ce qui s'est passé → ce que je me dis → ce que je ressens → ce que je fais) */
export const EX_PENSEE: ExerciceS2 = {
  id: 'pensee',
  lien: '/exercice/ce-que-je-me-dis',
  entete: 'MA CHAÎNE',
  sousTitre: 'Un exercice pour regarder ta pensée, en 1 minute. Ce n\'est pas un test.',
  intro: 'Comme Fallou dans la séance, tu vas regarder une pensée qui revient, au lieu de la croire tout de suite. Cinq petites questions.',
  etapes: () => [
    { type: 'choix', cle: 'moment', question: 'Le moment où ça pèse le plus, c\'est…', autre: true, options: [
      'Le soir, quand je rentre.', 'Quand je vois mes parents fatigués.', 'Quand je regarde les réseaux.',
      'Quand on me demande ce que je deviens.', 'Quand je n\'ai rien dans les poches.'] },
    { type: 'choix', cle: 'phrase', question: 'La phrase qui arrive toute seule, à ce moment-là :', autre: true, options: [
      '« Je ne vaux rien. »', '« Tout repose sur moi. »', '« Les autres ont réussi, pas moi. »',
      '« Ils souffrent à cause de moi. »', '« Il n\'y a rien pour moi ici. »'] },
    { type: 'multi', cle: 'ressens', question: 'Ce que tu ressens :', aide: 'Plusieurs réponses possibles.', autre: true, options: [
      'Honte', 'Colère', 'Tristesse', 'Peur', 'Fatigue', 'Culpabilité'] },
    { type: 'curseur', cle: 'force', question: 'La force de ce que tu ressens, sur 10 :', aide: '0 : presque rien. 10 : ça prend toute la place.' },
    { type: 'choix', cle: 'fais', question: 'Ce que tu fais ensuite, le plus souvent :', autre: true, options: [
      'Je m\'isole.', 'Je fais défiler les réseaux.', 'Je m\'énerve contre quelqu\'un.', 'Je ne dors pas.',
      'Je prends une grosse décision d\'un coup.'] },
  ],
  phraseSemaine: 'Une pensée n\'est pas un ordre.',
  avertissement: AVERT_MAL,
  commentaire: 'Et toi, ta pensée du soir, elle pèse combien sur 10 ?',
  partage: { texte: 'Un petit exercice d\'une minute pour regarder une pensée qui revient le soir :', fichier: 'ma-chaine' },
};

/** Séance 2 « Ma mère a tout misé sur moi » : les parts du gâteau */
export const PARTS = ['L\'argent et les prix', 'Le travail qui manque', 'La santé de quelqu\'un', 'Les choix d\'autres personnes (famille, entourage)',
  'Ce qui dépend des responsables du pays', 'Le hasard (où et quand on est né)', 'Moi'] as const;
export const EX_GATEAU: ExerciceS2 = {
  id: 'gateau',
  lien: '/exercice/parts-du-gateau',
  entete: 'LES PARTS DU GÂTEAU',
  sousTitre: 'Un exercice pour faire le tri dans ce qui pèse sur toi, en 1 minute. Ce n\'est pas un test.',
  intro: 'Comme Fallou avec la fatigue de sa mère, tu vas découper ce qui pèse sur toi en parts. Trois étapes.',
  etapes: () => [
    { type: 'choix', cle: 'pese', question: 'Ce qui pèse sur toi en ce moment :', autre: true, options: [
      'La fatigue d\'un parent.', 'L\'argent qui manque à la maison.', 'Ce que ma famille attend de moi.', 'Ma situation (études, travail).'] },
    { type: 'niveaux', cle: 'parts', question: 'Pour chaque cause, quelle part ?', aide: 'Il n\'y a pas de bonne réponse. Le gâteau se dessine à la fin.', items: [...PARTS] },
    { type: 'champs', cle: 'morceau', question: 'À ma taille, cette semaine, je peux :', aide: 'Une action concrète. Touche un exemple, ou écris la tienne.', nb: 1,
      exemples: ['Aider une heure à la maison.', 'Être là un soir, sans téléphone.', 'Demander conseil à quelqu\'un.', 'Chercher une formation.'] },
  ],
  phraseSemaine: 'Mon morceau, je le porte. Le reste n\'est pas ma dette.',
  avertissement: AVERT,
  commentaire: 'Et toi, tu te sens redevable ?',
  partage: { texte: 'Un petit exercice d\'une minute pour faire le tri dans ce qui pèse sur toi :', fichier: 'mes-parts-du-gateau' },
};

/** Séance 3 « Il a construit une maison à sa mère » : la vitrine et l'arrière-boutique */
const PAS_POSTE = ['Un jour sans argent', 'Un échec', 'Un jour où je pleure', 'Une dispute', 'Ma peur'];
export const EX_VITRINE: ExerciceS2 = {
  id: 'vitrine',
  lien: '/exercice/ce-qu-on-ne-poste-pas',
  entete: 'LA VITRINE ET L\'ARRIÈRE-BOUTIQUE',
  sousTitre: 'Un exercice pour regarder ton fil autrement, en 1 minute. Ce n\'est pas un test.',
  intro: 'Sur les réseaux, on voit la vitrine des autres. Quatre petites questions pour voir aussi ce qu\'il y a derrière.',
  etapes: () => [
    { type: 'choix', cle: 'vois', question: 'Ce que je vois le plus sur mon fil :', autre: true, options: [
      'Des réussites d\'argent', 'Des maisons, des voitures', 'Des mariages, des couples', 'Des corps parfaits', 'Des voyages'] },
    { type: 'choix', cle: 'sens', question: 'Après avoir fait défiler, je me sens :', options: [
      'Mieux', 'Pareil', 'En retard sur les autres', 'Honteux', 'Jaloux', 'Triste'] },
    { type: 'multi', cle: 'moi', question: 'Moi, je ne posterais jamais :', aide: 'Plusieurs réponses possibles.', autre: true, options: PAS_POSTE },
    { type: 'multi', cle: 'eux', question: 'Ceux que je regarde, à mon avis, ne postent pas non plus :', aide: 'Plusieurs réponses possibles.', autre: true, options: PAS_POSTE },
  ],
  phraseSemaine: 'Je compare ma vie, pas leur vitrine.',
  avertissement: AVERT,
  commentaire: 'Et toi, après avoir fait défiler, tu te sens mieux ou moins bien ?',
  partage: { texte: 'Un petit exercice d\'une minute pour regarder les réseaux autrement :', fichier: 'ma-vitrine' },
};

/** Séance 4 « Il n'y a vraiment que deux chemins ? » : mes 3 petits pas */
export const EXEMPLES_PAS = [
  'Demander à un garage, un atelier ou une boutique s\'ils prennent un apprenti.',
  'Me renseigner sur une formation près de chez moi.',
  'Dire à quelqu\'un de ma famille que je suis fatigué.',
  'Me coucher avant minuit trois soirs par semaine.',
  'Appeler un ancien camarade qui a trouvé quelque chose ici.',
];
export const EX_PETITS_PAS: ExerciceS2 = {
  id: 'petits-pas',
  lien: '/exercice/mes-3-petits-pas',
  entete: 'MON TROISIÈME CHEMIN',
  sousTitre: 'Un exercice pour choisir ce qui dépend de toi, en 1 minute. Ce n\'est pas un test.',
  intro: 'Fallou ne voyait que deux chemins. Trois étapes pour trier ce qui dépend de toi, et choisir tes petits pas du mois.',
  etapes: () => [
    { type: 'multi', cle: 'pasmoi', question: 'Ce qui ne dépend pas de toi :', aide: 'Plusieurs réponses possibles.', autre: true,
      options: ['L\'État', 'L\'économie', 'Les décisions des autres', 'Le passé', 'Le hasard'],
      message: 'Tu as le droit d\'en être déçu ou en colère. Mais ce n\'est pas là que tu peux agir cette semaine.' },
    { type: 'multi', cle: 'moi', question: 'Ce qui dépend de toi, même un peu :', aide: 'Plusieurs réponses possibles.', autre: true,
      options: ['Mon temps', 'Une demande que je peux faire', 'Une information que je peux chercher', 'Une personne à qui je peux parler', 'Mon sommeil'] },
    { type: 'champs', cle: 'pas', question: 'Mes 3 petits pas, pour les 30 prochains jours :', aide: 'Des choses petites, que tu peux vraiment faire. Touche un exemple pour l\'ajouter.',
      nb: 3, exemples: EXEMPLES_PAS, dates: true },
  ],
  phraseSemaine: 'Mon espoir, je ne le mets plus dans un seul panier.',
  avertissement: AVERT_MAL,
  commentaire: 'Et toi, ton premier petit pas, ce serait quoi ?',
  partage: { texte: 'Un petit exercice d\'une minute pour choisir ce qui dépend de toi :', fichier: 'mes-3-petits-pas' },
};

/** Séance 5 « Je l'ai dit à ma mère » : pour les parents (et un chemin pour l'enfant) */
export const PHRASES_PARENTS: { phrase: string; entend: string }[] = [
  { phrase: '« Quand tu réussiras, c\'est toi qui me construiras une maison. »', entend: '« Je dois payer une dette avant d\'avoir le droit de vivre ma vie. »' },
  { phrase: '« Le fils (la fille) de la voisine a envoyé de l\'argent. »', entend: '« Je ne suis pas assez bien pour eux. »' },
  { phrase: '« Tu es l\'homme (la femme) de la maison maintenant. »', entend: '« Je n\'ai plus le droit d\'être fatigué, ni d\'avoir peur. »' },
  { phrase: '« Que Dieu fasse que ce soit toi qui nous sortes de là. »', entend: '« Si je ne réussis pas, toute la famille souffrira à cause de moi. »' },
  { phrase: '« Après tout ce que j\'ai fait pour toi… »', entend: '« Je leur dois tout, et je ne pourrai jamais rembourser. »' },
  { phrase: '« Regarde ton frère, ta cousine : il a réussi, lui. »', entend: '« Ils préfèrent quelqu\'un d\'autre. »' },
  { phrase: '« On compte sur toi. »', entend: '« Si j\'échoue, je les laisse tomber. »' },
];
export const PHRASES_A_DIRE = [
  '« Tu ne me dois rien. Je veux mon enfant, pas une maison. »',
  '« Je suis fier de toi, même quand tu n\'as rien à m\'envoyer. »',
  '« Si tu as peur, tu peux me le dire. Ça ne me décevra pas. »',
  '« Ce que j\'attends vraiment de toi, c\'est que tu ailles bien. »',
];
export const EX_ATTENTES: ExerciceS2 = {
  id: 'attentes',
  lien: '/exercice/ce-que-j-attends-de-toi',
  entete: 'CE QUE J\'ATTENDS VRAIMENT DE TOI',
  sousTitre: 'Un exercice pour les parents, en 2 minutes. Ce n\'est pas un test, et personne n\'est coupable.',
  intro: 'Les parents disent souvent des phrases par amour, sans savoir comment l\'enfant les entend. Trois étapes, puis une phrase que vous pouvez lui envoyer, si vous le voulez.',
  etapes: (r) => {
    const enfant = r.qui === 'Je suis l\'enfant';
    const qui: EtapeS2 = { type: 'choix', cle: 'qui', question: 'Vous faites l\'exercice comme…', options: ['Je suis le parent', 'Je suis l\'enfant'] };
    if (enfant) return [qui,
      { type: 'multi', cle: 'phrases', question: 'Les phrases que j\'entends à la maison :', aide: 'Coche celles que tu entends, sans juger personne.', autre: true, options: PHRASES_PARENTS.map(p => p.phrase) },
      { type: 'choix', cle: 'dire', question: 'La phrase que j\'aimerais entendre :', aide: 'Tu peux la garder pour toi, ou l\'envoyer.', autre: true, options: PHRASES_A_DIRE },
    ];
    return [qui,
      { type: 'multi', cle: 'phrases', question: 'Les phrases que je dis (ou que j\'ai dites) sans m\'en rendre compte :', aide: 'Cochez celles que vous dites. Sans jugement.', autre: true, options: PHRASES_PARENTS.map(p => p.phrase) },
      { type: 'champs', cle: 'recu', question: 'Et vous, on vous disait quoi ?', aide: 'Une phrase qu\'on vous disait quand vous étiez jeune. Facultatif.', nb: 1, exemples: [], facultatif: true,
        message: 'Souvent, on transmet ce qu\'on a reçu. Vous pouvez être celui ou celle qui arrête.' },
      { type: 'choix', cle: 'dire', question: 'La phrase que je veux lui dire :', aide: 'Elle deviendra une carte, que vous pourrez lui envoyer si vous le voulez.', autre: true, options: PHRASES_A_DIRE },
    ];
  },
  phraseSemaine: 'Je veux mon enfant, pas une maison.',
  avertissement: 'Un exercice pour réfléchir, pas un diagnostic. Rien n\'est envoyé sans que vous le choisissiez. Respect pour toutes les familles : rien ici ne juge celles qui ont vu partir un enfant.',
  commentaire: 'Mamans, papas : qu\'est-ce que vous attendez vraiment de votre enfant ?',
  partage: { texte: 'Un exercice de 2 minutes pour les parents (et les enfants) :', fichier: 'ce-que-j-attends-de-toi' },
};

export const EXERCICES_S2: Record<ExerciceS2['id'], ExerciceS2> = {
  pensee: EX_PENSEE, gateau: EX_GATEAU, vitrine: EX_VITRINE, 'petits-pas': EX_PETITS_PAS, attentes: EX_ATTENTES,
};

/* ---------- Lecture des réponses (utilisées par la page et les tests) ---------- */

export const texte = (r: ReponsesS2, cle: string): string => {
  const v = r[cle];
  return typeof v === 'string' ? v.trim() : '';
};
export const liste = (r: ReponsesS2, cle: string): string[] => {
  const v = r[cle];
  return Array.isArray(v) ? v.map(x => x.trim()).filter(Boolean) : [];
};
export const nombre = (r: ReponsesS2, cle: string): number => {
  const v = r[cle];
  return typeof v === 'number' ? v : 0;
};
export const parts = (r: ReponsesS2): Record<string, number> => {
  const v = r.parts;
  return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, number> : {};
};

/** Les parts du gâteau : « moi » en grosse part et tout le reste à « aucune » */
export function toutSurMoi(r: ReponsesS2): boolean {
  const p = parts(r);
  return (p.Moi ?? 0) === 3 && PARTS.filter(x => x !== 'Moi').every(x => (p[x] ?? 0) === 0);
}

/** Les parts du gâteau, en fractions (pour le dessin) ; vide si tout est à « aucune » */
export function fractions(r: ReponsesS2): { nom: string; f: number }[] {
  const p = parts(r);
  const tot = PARTS.reduce((s, x) => s + (p[x] ?? 0), 0);
  if (!tot) return [];
  return PARTS.filter(x => (p[x] ?? 0) > 0).map(x => ({ nom: x, f: (p[x] ?? 0) / tot }));
}

/** La vitrine : se sentir mal après avoir fait défiler */
export const malApresDefiler = (r: ReponsesS2) => ['En retard sur les autres', 'Honteux', 'Jaloux', 'Triste'].includes(texte(r, 'sens'));

/** Ce qu'un enfant peut entendre, pour les phrases cochées (parents) */
export const entendues = (r: ReponsesS2) => PHRASES_PARENTS.filter(p => liste(r, 'phrases').includes(p.phrase));
