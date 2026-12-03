/**
 * seance — les séances en vidéo du « Cabinet » : qui peut voir quoi, et le déblocage contre des étincelles.
 * POST { action, id }, jeton Firebase facultatif (un visiteur ne voit que la séance 1). Aucun appel à l'IA.
 *
 *   etat { id }       → { id, libre, raison, ouvreA, prix, connecte, videoUrl }   videoUrl seulement si la séance est libre
 *   liste {}          → { seances: [{ id, n, libre, raison, ouvreA, prix, vue }], connecte }   (page du cabinet, sans vidéo)
 *   vu { id }         → note la première lecture de la séance (compte seulement) : c'est elle qui lance le délai de la suivante
 *   debloquer { id }  → la séance tout de suite, avant la fin du délai (prix de la séance, une fois) ; 402 si pas assez d'étincelles
 *
 * Aperçu du propriétaire (comme le cas du soir) : { jour: 1 à 5, vueDuJour: bool } → il voit le cabinet comme un visiteur qui en est
 * à la séance « jour » (les précédentes vues, celle-ci ouverte ; vueDuJour : celle-ci vue à l'instant, la suivante en attente).
 * Rien n'est écrit et rien n'est débité en aperçu. Ignoré pour tout autre compte.
 * Règle d'ouverture : _seances.js. Les vidéos privées sont dans Firebase Storage et ne sortent qu'en lien signé (2 h).
 * Firestore (écrit par le serveur seulement ; fermé au navigateur) : seanceAcces/{uid} = { vus: { id: ms }, debloques: [id] }.
 */
const { admin, db, verifyAuth } = require('./_firebase');
const R = require('./_roles');
const S = require('./_seances');
const G = require('./_reglages');
const { reserveKoris, commitKoris, releaseKoris } = require('./_koris');

const BUCKET = process.env.FIREBASE_STORAGE_BUCKET || 'health-e-af2bf.firebasestorage.app';
const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Content-Type': 'application/json' };
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });
const ACCES = () => db.collection('seanceAcces');

async function accesDe(uid) {
  if (!uid) return { vus: {}, debloques: [] };
  const d = (await ACCES().doc(uid).get()).data() || {};
  return { vus: d.vus && typeof d.vus === 'object' ? d.vus : {}, debloques: Array.isArray(d.debloques) ? d.debloques : [] };
}

async function videoUrl(path) {
  if (!path) return null;
  if (path.startsWith('/')) return path; // fichier public (séance 1)
  try {
    const file = admin.storage().bucket(BUCKET).file(path);
    const [exists] = await file.exists();
    if (!exists) return null;
    const [u] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 2 * 3600 * 1000 });
    return u;
  } catch (e) { console.error('seance video', e.message); return null; }
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Méthode non autorisée' });
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return reply(400, { error: 'JSON invalide' }); }
  const action = String(body.action || '');
  // « liste » : l'état de toutes les séances pour la personne (sans lien vidéo), pour la page du cabinet
  const s = action === 'liste' ? null : S.seanceParId(String(body.id || ''));
  if (!s && action !== 'liste') return reply(404, { error: 'Séance introuvable' });

  try {
    const user = await verifyAuth(event);
    const uid = user ? user.uid : null;
    const owner = uid ? (await R.roleOf(uid)).owner : false;
    const now = Date.now();
    // Aperçu du propriétaire : un faux parcours de visiteur, calculé ici, jamais enregistré
    const jour = owner ? Math.floor(Number(body.jour)) : NaN;
    const apercu = jour >= 1 && jour <= Math.max(...S.SEANCES.map((x) => x.n)); // jour n dans chaque saison
    const acces = apercu ? S.accesApercu(jour, !!body.vueDuJour, now) : await accesDe(uid);
    const proprio = owner && !apercu; // en aperçu, le propriétaire est traité comme un visiteur
    const reglages = await G.lire();
    const opt = (x) => ({ acces, now, owner: proprio, reglage: G.seance(reglages, x.id) });

    if (action === 'liste') {
      const seances = S.SEANCES.map((x) => ({ id: x.id, saison: S.saisonDe(x), n: x.n, ...S.etat(x, opt(x)), vue: Number(acces.vus[x.id]) > 0, ...(G.seance(reglages, x.id).sortie ? { sortie: G.seance(reglages, x.id).sortie } : {}) }));
      return reply(200, { seances, connecte: !!uid, proprio: owner, apercu });
    }

    if (action === 'etat') {
      const e = S.etat(s, opt(s));
      const sortie = G.seance(reglages, s.id).sortie;
      return reply(200, { id: s.id, ...e, connecte: !!uid, proprio: owner, apercu, ...(sortie ? { sortie } : {}), videoUrl: e.libre ? await videoUrl(s.video) : null });
    }

    if (action === 'vu') {
      if (!uid) return reply(200, { ok: true, compte: false });
      if (apercu) return reply(200, { ok: true, apercu: true });
      if (!S.etat(s, opt(s)).libre) return reply(403, { error: 'Cette séance n\'est pas encore ouverte pour toi.' });
      if (Number(acces.vus[s.id]) > 0) return reply(200, { ok: true, deja: true });
      await ACCES().doc(uid).set({ vus: { [s.id]: now } }, { merge: true });
      return reply(200, { ok: true });
    }

    if (action === 'debloquer') {
      if (!uid) return reply(401, { error: 'Crée ton espace pour débloquer cette séance.', compte: true });
      const e = S.etat(s, opt(s));
      if (e.libre) return reply(200, { ok: true, deja: true });
      if (!(e.prix > 0) || e.raison === 'cachee') return reply(409, { error: 'Cette séance ne se débloque pas.' });
      if (apercu) return reply(409, { error: `Aperçu : rien n'est débité. Un visiteur paierait ici ${e.prix} étincelles.`, apercu: true });
      const hold = await reserveKoris(uid, 'seance', e.prix, { seance: s.id, quoi: 'debloquer' });
      if (hold.error) return reply(402, { error: 'Pas assez d\'étincelles', required: e.prix });
      try {
        await ACCES().doc(uid).set({ debloques: admin.firestore.FieldValue.arrayUnion(s.id) }, { merge: true });
      } catch (er) { await releaseKoris(hold.holdId); throw er; }
      await commitKoris(hold.holdId);
      return reply(200, { ok: true, paid: e.prix });
    }

    return reply(400, { error: 'Action inconnue' });
  } catch (e) {
    console.error('seance', action, e);
    return reply(500, { error: 'Erreur, réessaie dans un instant.' });
  }
};
