/**
 * _reglages — les réglages de la rubrique « Le cas du soir et le cabinet » que Dr Lô change SANS déployer (décision du 30/11/2026) :
 * le contenu (textes, épisodes, vidéos) reste dans le code ; seuls les réglages vivent dans Firestore.
 *
 * Firestore (écrit par le serveur seulement, via la fonction « rubrique-reglages », propriétaire seul) : reglages/rubrique =
 *   une:      { kind: 'seance' | 'cas' | 'chaine', id } | null        « À la une » choisie ; null = automatique (la dernière sortie)
 *   cas:      { [id]: { depart?: 'AAAA-MM-JJ', heure?: 'HH:MM', cache?: bool } }   ouverture publique et visibilité d'un cas
 *   seances:  { [id]: { sortie?: 'AAAA-MM-JJ', publique?: bool, prix?: entier } }   la séance s'ouvre pour tous le soir de sa sortie
 *                                                                                     (21 h Dakar, l'heure des vidéos), visible, prix
 * Un réglage absent = la valeur du code. Lecture mise en cache 30 s (une écriture vide le cache de l'instance).
 */
// _firebase est chargé seulement au premier accès à Firestore (les fonctions pures se testent sans lui)
const DOC = () => require('./_firebase').db.collection('reglages').doc('rubrique');
const HEURE_SORTIE = '21:00'; // heure de Dakar (= UTC) : l'heure de publication des vidéos
const VIDE = { une: null, cas: {}, seances: {} };
let cache = null; let cacheAt = 0;

const date = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const heure = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** Ne garde que des réglages valides (tout le reste est ignoré, jamais une erreur qui casse la page). */
function nettoyer(r) {
  const out = { une: null, cas: {}, seances: {} };
  if (!r || typeof r !== 'object') return out;
  if (r.une && ['seance', 'cas', 'chaine'].includes(r.une.kind) && typeof r.une.id === 'string' && r.une.id) out.une = { kind: r.une.kind, id: r.une.id };
  for (const [id, v] of Object.entries(r.cas || {})) {
    if (!v || typeof v !== 'object') continue;
    const x = {};
    if (date(v.depart)) x.depart = v.depart;
    if (heure(v.heure)) x.heure = v.heure;
    if (typeof v.cache === 'boolean') x.cache = v.cache;
    if (Object.keys(x).length) out.cas[id] = x;
  }
  for (const [id, v] of Object.entries(r.seances || {})) {
    if (!v || typeof v !== 'object') continue;
    const x = {};
    if (date(v.sortie)) x.sortie = v.sortie;
    if (typeof v.publique === 'boolean') x.publique = v.publique;
    if (Number.isInteger(v.prix) && v.prix >= 0 && v.prix <= 200) x.prix = v.prix;
    if (Object.keys(x).length) out.seances[id] = x;
  }
  return out;
}

async function lire({ frais = false } = {}) {
  if (!frais && cache && Date.now() - cacheAt < 30000) return cache;
  try {
    const d = await DOC().get();
    cache = nettoyer(d.exists ? d.data() : null);
  } catch (e) { console.error('reglages lire', e.message); cache = cache || VIDE; }
  cacheAt = Date.now();
  return cache;
}

/**
 * Applique les réglages des cas sur la liste du code, EN PLACE (toutes les fonctions de _casDuSoir lisent ces objets) :
 * chaque cas revient d'abord à sa valeur du code, puis reçoit son réglage. Sans effet si rien n'est réglé.
 */
const ORIG = new WeakMap();
function appliquerCas(histoires, r) {
  for (const h of histoires) {
    if (!ORIG.has(h)) ORIG.set(h, { depart: h.depart, heure: h.heure, cache: h.cache });
    const o = ORIG.get(h);
    h.depart = o.depart; h.heure = o.heure;
    if (o.cache === undefined) delete h.cache; else h.cache = o.cache;
    const x = (r && r.cas && r.cas[h.id]) || null;
    if (!x) continue;
    if (x.depart) h.depart = x.depart;
    if (x.heure) h.heure = x.heure;
    if (typeof x.cache === 'boolean') h.cache = x.cache;
  }
}

/** Le réglage d'une séance (sortie, publique, prix), ou {}. */
const seance = (r, id) => (r && r.seances && r.seances[id]) || {};
/** L'instant de sortie publique d'une séance (ms), ou null. */
const sortieMs = (x) => (x && x.sortie ? Date.parse(`${x.sortie}T${HEURE_SORTIE}:00Z`) : null);

/**
 * Fusionne une écriture du propriétaire dans les réglages actuels. Une valeur null retire le réglage (retour au code).
 * patch = { une?: {kind,id}|null, cas?: { id: { depart?, heure?, cache? } }, seances?: { id: { sortie?, publique?, prix? } } }
 */
function fusionner(actuel, patch) {
  const out = JSON.parse(JSON.stringify(actuel || VIDE));
  if (patch && 'une' in patch) out.une = patch.une || null;
  for (const k of ['cas', 'seances']) {
    for (const [id, v] of Object.entries((patch && patch[k]) || {})) {
      if (v === null) { delete out[k][id]; continue; }
      const cur = { ...(out[k][id] || {}) };
      for (const [c, val] of Object.entries(v || {})) { if (val === null) delete cur[c]; else cur[c] = val; }
      out[k][id] = cur;
    }
  }
  return nettoyer(out);
}

async function ecrire(patch) {
  const r = fusionner(await lire({ frais: true }), patch);
  await DOC().set({ ...r, maj: Date.now() });
  cache = r; cacheAt = Date.now();
  return r;
}

module.exports = { HEURE_SORTIE, nettoyer, lire, ecrire, fusionner, appliquerCas, seance, sortieMs };
