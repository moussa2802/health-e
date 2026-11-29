/**
 * channel-share — carte PUBLIQUE d'une chaîne (lien d'invitation /c/:id). Pas de connexion requise.
 *   GET ?id=…          → { name, description, price, memberCount, minAge, testCount, hasTotems, imageUrl }
 *   GET ?id=…&img=1    → redirige vers la photo de la chaîne (adresse stable pour les aperçus WhatsApp, etc.)
 *   GET ?list=1        → { items: [{ id, name, description, imageUrl, episodes: [{ n, title, at, hasAudio, audioSec }] }] }
 *                        la vitrine « bientôt » de la rubrique Le cas du soir (28/11/2026) : le TITRE des publications seulement,
 *                        jamais leur texte, leur son, les membres ni les conditions d'entrée.
 * Ne montre rien de plus que la carte : jamais les membres ni les publications. Chaîne archivée ou inconnue → 404.
 */
const { admin, db } = require('./_firebase');
const CH = require('./_drloChannels');
const BUCKET = process.env.FIREBASE_STORAGE_BUCKET || 'health-e-af2bf.firebasestorage.app';

const json = (statusCode, body, extra = {}) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60', ...extra }, body: JSON.stringify(body) });

const ms = (t) => (t && typeof t.toMillis === 'function' ? t.toMillis() : Number(t) || 0);
const oneLine = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);

/** La vitrine des chaînes : nom, description, photo, et les titres des épisodes publiés (du premier au dernier). */
async function vitrine() {
  const [chs, posts] = await Promise.all([db.collection('channels').get(), db.collection('channelPosts').where('status', '==', 'published').get()]);
  const parChaine = {};
  posts.forEach((d) => { const p = d.data(); if (p && p.channelId) (parChaine[p.channelId] = parChaine[p.channelId] || []).push(p); });
  const items = [];
  chs.forEach((d) => {
    const card = CH.publicCard(d.id, d.data());
    if (!card || !card.name) return;
    const eps = (parChaine[d.id] || []).sort((a, b) => ms(a.createdAt) - ms(b.createdAt))
      .map((p, i) => ({ n: i + 1, title: oneLine(p.title, 80) || `Épisode ${i + 1}`, at: ms(p.createdAt), hasAudio: !!p.audio, audioSec: p.audio ? Number(p.audio.durationSec) || 0 : 0 }));
    items.push({ id: d.id, name: card.name, description: card.description, imageUrl: card.hasPhoto ? `/.netlify/functions/channel-share?id=${encodeURIComponent(d.id)}&img=1` : null, episodes: eps, at: ms(d.data().createdAt) });
  });
  items.sort((a, b) => b.episodes.length - a.episodes.length || a.at - b.at);
  return items.map(({ at, ...x }) => x);
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, {});
  if (event.queryStringParameters && event.queryStringParameters.list) {
    try { return json(200, { items: await vitrine() }, { 'Cache-Control': 'public, max-age=300' }); }
    catch (e) { console.error('channel-share list', e); return json(500, { error: 'Erreur serveur' }); }
  }
  const id = String((event.queryStringParameters && event.queryStringParameters.id) || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  if (!id) return json(400, { error: 'Chaîne manquante' });
  try {
    const snap = await db.collection('channels').doc(id).get();
    const card = snap.exists ? CH.publicCard(id, snap.data()) : null;
    if (!card) return json(404, { error: 'Chaîne introuvable' });
    const photoUrl = async () => {
      const path = snap.data().photoPath;
      if (!path) return null;
      const [u] = await admin.storage().bucket(BUCKET).file(path).getSignedUrl({ action: 'read', expires: Date.now() + 6 * 3600 * 1000 });
      return u;
    };
    if (event.queryStringParameters && event.queryStringParameters.img) {
      const u = await photoUrl().catch(() => null);
      if (!u) return { statusCode: 404, body: '' };
      return { statusCode: 302, headers: { Location: u, 'Cache-Control': 'public, max-age=3600' }, body: '' };
    }
    const { hasPhoto, ...rest } = card;
    return json(200, { ...rest, imageUrl: hasPhoto ? `/.netlify/functions/channel-share?id=${encodeURIComponent(id)}&img=1` : null });
  } catch (e) {
    console.error('channel-share', e);
    return json(500, { error: 'Erreur serveur' });
  }
};
