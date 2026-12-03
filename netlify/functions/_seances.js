/**
 * _seances — les séances en vidéo du « Cabinet » côté serveur : le catalogue et la règle d'ouverture.
 *
 * Règle (Papa Moussa, 28/11/2026, comme les cas du soir) : la séance 1 est libre pour tous. La séance n s'ouvre
 * gratuitement pour une personne ATTENTE_JOURS jours après qu'elle a regardé la séance n-1 (son propre rythme).
 * Avant, elle se débloque contre des étincelles (prix de la séance), une fois pour toutes.
 * Le catalogue doit rester identique à SEANCES_VIDEO (src/data/seances.ts) : un test le vérifie.
 */
const ATTENTE_JOURS = 2;
const JOUR_MS = 24 * 3600 * 1000;

/**
 * id, saison, numéro dans la saison, prix (étincelles), vidéo : chemin public ('/…') ou chemin dans Firebase Storage (vidéo privée).
 * Chaque saison a son propre rythme : sa séance 1 est libre, la suivante 2 jours après avoir vu la précédente (Papa Moussa, 2/12/2026 :
 * « on garde la logique de toujours », même si les vidéos sortent un autre jour sur les réseaux). Saison 2 : la date de sortie
 * réglée sert seulement à « À la une », elle n'ouvre rien pour tout le monde.
 */
const SEANCES = [
  { id: 'mon-mari-ne-m-aime-pas', saison: 1, n: 1, prix: 0, video: '/videos/seances/e01-mon-mari-ne-m-aime-pas.mp4' },
  { id: 'les-coachs-m-ont-ouvert-les-yeux', saison: 1, n: 2, prix: 10, video: 'seances/e02-les-coachs-m-ont-ouvert-les-yeux.mp4' },
  { id: 'je-ne-veux-pas-finir-comme-ma-mere', saison: 1, n: 3, prix: 15, video: 'seances/e03-je-ne-veux-pas-finir-comme-ma-mere.mp4' },
  { id: 'je-ne-lui-demande-jamais-rien', saison: 1, n: 4, prix: 20, video: 'seances/e04-je-ne-lui-demande-jamais-rien.mp4' },
  { id: 'il-est-venu-avec-moi', saison: 1, n: 5, prix: 25, video: 'seances/e05-il-est-venu-avec-moi.mp4' },
  { id: 'je-pars-jeudi', saison: 2, n: 1, prix: 0, video: '/videos/seances/s2e01-je-pars-jeudi.mp4' },
  { id: 'ma-mere-a-tout-mise-sur-moi', saison: 2, n: 2, prix: 10, video: 'seances/s2e02-ma-mere-a-tout-mise-sur-moi.mp4' },
  { id: 'il-a-construit-une-maison-a-sa-mere', saison: 2, n: 3, prix: 15, video: 'seances/s2e03-il-a-construit-une-maison-a-sa-mere.mp4' },
  { id: 'deux-chemins', saison: 2, n: 4, prix: 20, video: 'seances/s2e04-deux-chemins.mp4' },
  { id: 'je-l-ai-dit-a-ma-mere', saison: 2, n: 5, prix: 25, video: 'seances/s2e05-je-l-ai-dit-a-ma-mere.mp4' },
];

const saisonDe = (s) => s.saison || 1;
// Un numéro seul désigne une séance de la saison 1 (anciens liens /s/<n>)
const seanceParId = (id) => SEANCES.find((s) => s.id === id || (saisonDe(s) === 1 && String(s.n) === String(id))) || null;
const precedente = (s) => SEANCES.find((x) => saisonDe(x) === saisonDe(s) && x.n === s.n - 1) || null;

/**
 * L'état d'une séance pour une personne.
 *   acces : { vus: { [id]: ms de la première lecture }, debloques: [id] }
 * → { libre, raison, ouvreA (ms ou null), prix }
 *   raison : 'premiere' | 'proprio' | 'debloquee' | 'delai_passe' | 'attendre' (vu la précédente, délai en cours)
 *            | 'precedente_a_voir' (la précédente n'a pas encore été regardée) | 'sortie' (sa vidéo est sortie : ouverte pour tous)
 *            | 'cachee' (cachée par un réglage)
 */
function etat(s, { acces = {}, now = Date.now(), owner = false, reglage = {} } = {}) {
  // Réglages sans déploiement (_reglages.js) : prix, séance cachée, date de sortie (ouverte pour tous ce soir-là, 21 h Dakar)
  const prix = Number.isInteger(reglage.prix) ? reglage.prix : (s.prix || 0);
  if (owner) return { libre: true, raison: s.n <= 1 ? 'premiere' : 'proprio', ouvreA: null, prix: s.n <= 1 ? 0 : prix };
  if (reglage.publique === false) return { libre: false, raison: 'cachee', ouvreA: null, prix };
  if (s.n <= 1) return { libre: true, raison: 'premiere', ouvreA: null, prix: 0 };
  const sortie = reglage.sortie && saisonDe(s) === 1 ? Date.parse(`${reglage.sortie}T21:00:00Z`) : NaN;
  if (sortie <= now) return { libre: true, raison: 'sortie', ouvreA: null, prix };
  if ((acces.debloques || []).includes(s.id)) return { libre: true, raison: 'debloquee', ouvreA: null, prix };
  const p = precedente(s);
  const vu = p && acces.vus ? Number(acces.vus[p.id]) : NaN;
  if (!(vu > 0)) return { libre: false, raison: 'precedente_a_voir', ouvreA: null, prix };
  const ouvreA = vu + ATTENTE_JOURS * JOUR_MS;
  if (now >= ouvreA) return { libre: true, raison: 'delai_passe', ouvreA, prix };
  return { libre: false, raison: 'attendre', ouvreA, prix };
}

/**
 * Le parcours d'un visiteur « au jour n » (dans chaque saison) pour l'aperçu du propriétaire : séances 1 à n−1 vues (la n−1 il y a 2 jours et 1 h,
 * donc la n est ouverte) ; avec vueDuJour, la n vient d'être vue (la n+1 attend 2 jours, ou se débloque).
 */
function accesApercu(jour, vueDuJour = false, now = Date.now()) {
  const vus = {};
  for (const s of SEANCES) {
    if (s.n < jour) vus[s.id] = now - (jour - s.n) * ATTENTE_JOURS * JOUR_MS - 3600 * 1000;
    else if (s.n === jour && vueDuJour) vus[s.id] = now - 60 * 1000;
  }
  return { vus, debloques: [] };
}

module.exports = { ATTENTE_JOURS, JOUR_MS, SEANCES, saisonDe, seanceParId, precedente, etat, accesApercu };
