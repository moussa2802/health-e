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

/** id, numéro, prix (étincelles), vidéo : chemin public ('/…') ou chemin dans Firebase Storage (vidéo privée). */
const SEANCES = [
  { id: 'mon-mari-ne-m-aime-pas', n: 1, prix: 0, video: '/videos/seances/e01-mon-mari-ne-m-aime-pas.mp4' },
  { id: 'les-coachs-m-ont-ouvert-les-yeux', n: 2, prix: 10, video: 'seances/e02-les-coachs-m-ont-ouvert-les-yeux.mp4' },
  { id: 'je-ne-veux-pas-finir-comme-ma-mere', n: 3, prix: 15, video: 'seances/e03-je-ne-veux-pas-finir-comme-ma-mere.mp4' },
  { id: 'je-ne-lui-demande-jamais-rien', n: 4, prix: 20, video: 'seances/e04-je-ne-lui-demande-jamais-rien.mp4' },
  { id: 'il-est-venu-avec-moi', n: 5, prix: 25, video: 'seances/e05-il-est-venu-avec-moi.mp4' },
];

const seanceParId = (id) => SEANCES.find((s) => s.id === id || String(s.n) === String(id)) || null;
const precedente = (s) => SEANCES.find((x) => x.n === s.n - 1) || null;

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
  const sortie = reglage.sortie ? Date.parse(`${reglage.sortie}T21:00:00Z`) : NaN;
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
 * Le parcours d'un visiteur « au jour n » pour l'aperçu du propriétaire : séances 1 à n−1 vues (la n−1 il y a 2 jours et 1 h,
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

module.exports = { ATTENTE_JOURS, JOUR_MS, SEANCES, seanceParId, precedente, etat, accesApercu };
