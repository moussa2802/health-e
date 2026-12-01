/** Les réglages sans déploiement (30/11) : nettoyage, fusion, cas réglés en place, séance ouverte le soir de sa sortie, la une. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { choisirUne } from '../../src/data/alaune';

const require = createRequire(import.meta.url);
const G = require('../../netlify/functions/_reglages.js');
const S = require('../../netlify/functions/_seances.js');
const T0 = Date.UTC(2026, 11, 3, 12, 0); // jeudi 3/12, midi
const s3 = S.SEANCES.find((x: { n: number }) => x.n === 3);

test('nettoyer : seules les valeurs valides restent', () => {
  const r = G.nettoyer({ une: { kind: 'cas', id: 'plaisir' }, cas: { a: { depart: '2026-12-11', heure: '25:00', cache: 'oui' } }, seances: { b: { sortie: '3/12', publique: false, prix: 10.5 } } });
  assert.deepEqual(r, { une: { kind: 'cas', id: 'plaisir' }, cas: { a: { depart: '2026-12-11' } }, seances: { b: { publique: false } } });
  assert.deepEqual(G.nettoyer({ une: { kind: 'autre', id: 'x' } }).une, null);
});

test('fusionner : ajoute, modifie, et null retire (retour au code)', () => {
  let r = G.fusionner(null, { une: { kind: 'seance', id: 's2' }, seances: { s2: { sortie: '2026-12-03', prix: 12 } } });
  r = G.fusionner(r, { seances: { s2: { prix: null } }, cas: { c: { cache: false } } });
  assert.deepEqual(r.seances, { s2: { sortie: '2026-12-03' } });
  assert.deepEqual(r.cas, { c: { cache: false } });
  r = G.fusionner(r, { une: null, seances: { s2: null } });
  assert.equal(r.une, null); assert.deepEqual(r.seances, {});
});

test('appliquerCas : le réglage s\'applique, puis disparaît quand on le retire', () => {
  const hs = [{ id: 'x', depart: '2026-12-01', heure: '20:00', cache: true }, { id: 'y', depart: '2026-12-05', heure: '20:00' }];
  G.appliquerCas(hs, { cas: { x: { depart: '2026-12-11', cache: false } } });
  assert.equal(hs[0].depart, '2026-12-11'); assert.equal(hs[0].cache, false); assert.equal(hs[1].depart, '2026-12-05');
  G.appliquerCas(hs, { cas: {} });
  assert.equal(hs[0].depart, '2026-12-01'); assert.equal(hs[0].cache, true); assert.equal('cache' in hs[1], false);
});

test('séance : ouverte pour tous à partir du soir de sa sortie (21 h Dakar), sinon le rythme ou les étincelles', () => {
  const acces = { vus: {}, debloques: [] };
  assert.equal(S.etat(s3, { acces, now: T0, reglage: { sortie: '2026-12-03' } }).libre, false); // midi : pas encore
  const e = S.etat(s3, { acces, now: Date.UTC(2026, 11, 3, 21, 0), reglage: { sortie: '2026-12-03' } });
  assert.equal(e.libre, true); assert.equal(e.raison, 'sortie');
  assert.equal(S.etat(s3, { acces, now: T0, reglage: { prix: 7 } }).prix, 7);
  const c = S.etat(s3, { acces: { vus: {}, debloques: [s3.id] }, now: T0, reglage: { publique: false } });
  assert.equal(c.libre, false); assert.equal(c.raison, 'cachee');
  assert.equal(S.etat(s3, { acces, now: T0, owner: true, reglage: { publique: false } }).libre, true);
});

test('la une : le choix de Dr Lô passe devant ; une sortie à venir n\'est pas encore à la une', () => {
  const seances = [{ id: 's2' }, { id: 's3' }];
  const cas = [{ id: 'plaisir', statut: 'en_cours', ouverture: Date.UTC(2026, 11, 1, 20), parus: 2 }];
  const auto = choisirUne({ seances, cas, chaines: [], sorties: { s2: '2026-12-03', s3: '2026-12-05' }, now: Date.UTC(2026, 11, 3, 22) });
  assert.deepEqual([auto?.kind, auto?.id], ['seance', 's2']);
  const force = choisirUne({ seances, cas, chaines: [], sorties: {}, force: { kind: 'cas', id: 'plaisir' }, now: T0 });
  assert.deepEqual([force?.kind, force?.id], ['cas', 'plaisir']);
  const inconnu = choisirUne({ seances, cas, chaines: [], force: { kind: 'cas', id: 'nexistepas' }, now: T0 });
  assert.notEqual(inconnu?.id, 'nexistepas');
});
