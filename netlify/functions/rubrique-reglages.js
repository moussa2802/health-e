/**
 * rubrique-reglages — les réglages de la rubrique « Le cas du soir et le cabinet », changés par Dr Lô sans déployer (_reglages.js).
 * POST { action }, jeton Firebase facultatif. Aucun appel à l'IA.
 *
 *   lire               → { une, seances: { id: { sortie, publique } }, proprio }   (+ cas et prix pour le propriétaire)
 *   ecrire { patch }   → propriétaire seul : { une?, cas?, seances? } fusionné (null = retour à la valeur du code) ; renvoie les réglages
 */
const { verifyAuth } = require('./_firebase');
const R = require('./_roles');
const G = require('./_reglages');

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Content-Type': 'application/json' };
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });

/** Ce que tout le monde peut savoir : la une et, pour chaque séance, sa date de sortie et sa visibilité (jamais les cas en construction). */
function publics(r) {
  const seances = {};
  for (const [id, x] of Object.entries(r.seances)) {
    const y = {};
    if (x.sortie) y.sortie = x.sortie;
    if (typeof x.publique === 'boolean') y.publique = x.publique;
    if (Object.keys(y).length) seances[id] = y;
  }
  return { une: r.une, seances };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Méthode non autorisée' });
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return reply(400, { error: 'JSON invalide' }); }
  const action = String(body.action || '');
  try {
    const user = await verifyAuth(event);
    const owner = user ? (await R.roleOf(user.uid)).owner : false;
    if (action === 'lire') {
      const r = await G.lire({ frais: owner });
      return reply(200, owner ? { ...r, proprio: true } : { ...publics(r), proprio: false });
    }
    if (action === 'ecrire') {
      if (!owner) return reply(403, { error: 'Réservé à Dr Lô.' });
      const patch = body.patch && typeof body.patch === 'object' ? body.patch : {};
      return reply(200, { ...(await G.ecrire(patch)), proprio: true });
    }
    return reply(400, { error: 'Action inconnue' });
  } catch (e) {
    console.error('rubrique-reglages', action, e);
    return reply(500, { error: 'Erreur, réessaie dans un instant.' });
  }
};
