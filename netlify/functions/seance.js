/**
 * seance — les séances en vidéo du « Cabinet » : qui peut voir quoi, et le déblocage contre des étincelles.
 * POST { action, id }, jeton Firebase facultatif (un visiteur ne voit que la séance 1). Aucun appel à l'IA.
 *
 *   etat { id }       → { id, libre, raison, ouvreA, prix, connecte, videoUrl }   videoUrl seulement si la séance est libre
 *   vu { id }         → note la première lecture de la séance (compte seulement) : c'est elle qui lance le délai de la suivante
 *   debloquer { id }  → la séance tout de suite, avant la fin du délai (prix de la séance, une fois) ; 402 si pas assez d'étincelles
 *
 * Règle d'ouverture : _seances.js. Les vidéos privées sont dans Firebase Storage et ne sortent qu'en lien signé (2 h).
 * Firestore (écrit par le serveur seulement ; fermé au navigateur) : seanceAcces/{uid} = { vus: { id: ms }, debloques: [id] }.
 */
const { admin, db, verifyAuth } = require('./_firebase');
const R = require('./_roles');
const S = require('./_seances');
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
  const s = S.seanceParId(String(body.id || ''));
  if (!s) return reply(404, { error: 'Séance introuvable' });

  try {
    const user = await verifyAuth(event);
    const uid = user ? user.uid : null;
    const owner = uid ? (await R.roleOf(uid)).owner : false;
    const now = Date.now();
    const acces = await accesDe(uid);

    if (action === 'etat') {
      const e = S.etat(s, { acces, now, owner });
      return reply(200, { id: s.id, ...e, connecte: !!uid, videoUrl: e.libre ? await videoUrl(s.video) : null });
    }

    if (action === 'vu') {
      if (!uid) return reply(200, { ok: true, compte: false });
      if (!S.etat(s, { acces, now, owner }).libre) return reply(403, { error: 'Cette séance n\'est pas encore ouverte pour toi.' });
      if (Number(acces.vus[s.id]) > 0) return reply(200, { ok: true, deja: true });
      await ACCES().doc(uid).set({ vus: { [s.id]: now } }, { merge: true });
      return reply(200, { ok: true });
    }

    if (action === 'debloquer') {
      if (!uid) return reply(401, { error: 'Crée ton espace pour débloquer cette séance.', compte: true });
      const e = S.etat(s, { acces, now, owner });
      if (e.libre) return reply(200, { ok: true, deja: true });
      if (!(s.prix > 0)) return reply(409, { error: 'Cette séance ne se débloque pas.' });
      const hold = await reserveKoris(uid, 'seance', s.prix, { seance: s.id, quoi: 'debloquer' });
      if (hold.error) return reply(402, { error: 'Pas assez d\'étincelles', required: s.prix });
      try {
        await ACCES().doc(uid).set({ debloques: admin.firestore.FieldValue.arrayUnion(s.id) }, { merge: true });
      } catch (er) { await releaseKoris(hold.holdId); throw er; }
      await commitKoris(hold.holdId);
      return reply(200, { ok: true, paid: s.prix });
    }

    return reply(400, { error: 'Action inconnue' });
  } catch (e) {
    console.error('seance', action, e);
    return reply(500, { error: 'Erreur, réessaie dans un instant.' });
  }
};
