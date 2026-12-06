/**
 * admin-paiements — le suivi des paiements, dans le compte admin (/admin/paiements). LECTURE SEULE.
 * GET, jeton Firebase d'un compte admin (users/{uid}.type === 'admin') ou du propriétaire (staff drlo/owner) ; sinon 403.
 *
 * Source : koris_orders/{id}, une commande d'étincelles par achat (Wave aujourd'hui, PayTech avant le 27/11/2026).
 * Renvoie { paiements: [...] }, les plus récents d'abord, sans aucune donnée personnelle :
 *   { id, at, payeLe, montant, prix, etincelles, pack, moyen, statut, client, equipe, anomalie }
 *   - at : la date de la commande ; payeLe : la date où l'argent est arrivé (commande payée) ;
 *   - montant : la somme reçue (paidAmount de Wave, sinon le prix du pack), 0 si rien n'est arrivé ;
 *   - client : un code court et stable par compte (jamais l'identifiant ni le nom), pour voir qui revient ;
 *   - equipe : la commande vient d'un compte de l'équipe (admin ou propriétaire) : ce sont des essais, exclus des totaux par défaut.
 * Les totaux, le calendrier et les filtres sont calculés dans la page (src/utils/paiements.ts).
 */
const crypto = require('crypto');
const { db, verifyAuth } = require('./_firebase');
const R = require('./_roles');
const { KORIS_PACKS } = require('./_korisPacks');

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });
const MAX = 5000;

/** Une date Firestore (texte ISO, Timestamp ou nombre) en millisecondes, ou null. */
function ms(v) {
  if (!v) return null;
  if (typeof v === 'string') { const t = Date.parse(v); return Number.isFinite(t) ? t : null; }
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v._seconds === 'number') return v._seconds * 1000;
  return null;
}
const code = (uid) => (uid ? crypto.createHash('sha256').update(`paie|${uid}`).digest('hex').slice(0, 6).toUpperCase() : '—');

function compacter(id, o, equipe) {
  const statut = ['completed', 'pending', 'failed', 'init_failed'].includes(o.status) ? o.status : 'autre';
  const prix = Number(o.price) || 0;
  const recu = Number.isFinite(Number(o.paidAmount)) && o.paidAmount !== undefined && o.paidAmount !== null ? Number(o.paidAmount) : prix;
  const p = Object.prototype.hasOwnProperty.call(KORIS_PACKS, o.packId) ? KORIS_PACKS[o.packId] : null;
  const pack = p ? p.label.replace(/^.*— /, '') : String(o.packId || '—');
  return {
    id,
    at: ms(o.createdAt),
    payeLe: statut === 'completed' ? (ms(o.completedAt) ?? ms(o.createdAt)) : null,
    montant: statut === 'completed' ? recu : 0,
    prix,
    etincelles: Number(o.koris) || 0,
    pack,
    moyen: o.provider === 'wave' ? 'wave' : (o.provider || 'paytech'),
    statut,
    client: code(o.userId),
    equipe: !!o.userId && equipe.has(o.userId),
    anomalie: o.anomaly ? String(o.anomaly).slice(0, 160) : null,
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Méthode non autorisée' });
  const user = await verifyAuth(event).catch(() => null);
  if (!user) return reply(401, { error: 'Connexion requise' });
  const [profil, role] = await Promise.all([db.collection('users').doc(user.uid).get(), R.roleOf(user.uid)]);
  if (!(profil.exists && (profil.data() || {}).type === 'admin') && !role.owner) return reply(403, { error: 'Accès réservé aux administrateurs' });
  try {
    const [snap, admins, drlo, owners] = await Promise.all([
      db.collection('koris_orders').get(),
      db.collection('users').where('type', '==', 'admin').get(),
      db.collection('staff').where('drlo', '==', true).get(),
      db.collection('staff').where('role', '==', 'owner').get(),
    ]);
    const equipe = new Set([user.uid, ...admins.docs.map(d => d.id), ...drlo.docs.map(d => d.id), ...owners.docs.map(d => d.id)]);
    const paiements = snap.docs.map(d => compacter(d.id, d.data() || {}, equipe))
      .sort((a, b) => (b.payeLe ?? b.at ?? 0) - (a.payeLe ?? a.at ?? 0))
      .slice(0, MAX);
    return reply(200, { paiements, total: snap.size });
  } catch (e) {
    console.error('admin-paiements', e);
    return reply(500, { error: 'Lecture impossible' });
  }
};

exports._compacter = compacter;
