/** Le rythme des séances (serveur) : la 1 libre, la suivante 2 jours après avoir vu la précédente, ou payée. Catalogue = site. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { ATTENTE_SEANCE_JOURS, SEANCES_VIDEO } from '../../src/data/seances';

const require = createRequire(import.meta.url);
const S = require('../../netlify/functions/_seances.js');
const s1 = S.seanceParId('mon-mari-ne-m-aime-pas');
const s2 = S.seanceParId('les-coachs-m-ont-ouvert-les-yeux');
const T0 = Date.UTC(2026, 11, 1, 21, 0);

test('le catalogue du serveur est celui du site (id, numéro, prix, vidéo) et le délai est le même', () => {
  assert.equal(S.ATTENTE_JOURS, ATTENTE_SEANCE_JOURS);
  assert.deepEqual(S.SEANCES.map((x: { id: string; n: number }) => [x.id, x.n]), SEANCES_VIDEO.map(x => [x.id, x.n]));
  for (const v of SEANCES_VIDEO) {
    const s = S.seanceParId(v.id);
    assert.equal(s.prix, v.prix ?? 0, v.id);
    assert.equal(s.video, v.video, v.id);
    assert.equal(!s.video.startsWith('/'), !!v.prive, `${v.id} : une vidéo privée n'est jamais un fichier public`);
  }
});

test('la séance 1 est libre pour tous, même sans compte', () => {
  assert.equal(S.etat(s1, {}).libre, true);
});

test('la séance 2 : fermée tant que la 1 n\'est pas vue, puis 2 jours d\'attente, puis libre', () => {
  assert.deepEqual(S.etat(s2, { acces: {}, now: T0 }), { libre: false, raison: 'precedente_a_voir', ouvreA: null, prix: 10 });
  const acces = { vus: { [s1.id]: T0 } };
  const e = S.etat(s2, { acces, now: T0 + 47 * 3600 * 1000 });
  assert.equal(e.libre, false); assert.equal(e.raison, 'attendre'); assert.equal(e.ouvreA, T0 + 2 * S.JOUR_MS);
  assert.equal(S.etat(s2, { acces, now: T0 + 2 * S.JOUR_MS }).libre, true);
});

test('payée, elle est ouverte tout de suite ; le propriétaire voit tout', () => {
  assert.equal(S.etat(s2, { acces: { debloques: [s2.id] }, now: T0 }).raison, 'debloquee');
  assert.equal(S.etat(s2, { owner: true }).libre, true);
});

test('aperçu du propriétaire : au jour n, les séances 1 à n−1 sont vues et la n est ouverte, la suivante fermée', () => {
  for (let jour = 1; jour <= S.SEANCES.length; jour++) {
    const acces = S.accesApercu(jour, false, T0);
    for (const s of S.SEANCES) {
      const e = S.etat(s, { acces, now: T0 });
      assert.equal(Number(acces.vus[s.id]) > 0, s.n < jour, `J${jour} séance ${s.n} vue`);
      assert.equal(e.libre, s.n <= jour, `J${jour} séance ${s.n} ouverte`);
      if (s.n === jour + 1) assert.equal(e.raison, 'precedente_a_voir');
    }
  }
});

test('aperçu « déjà vue » : la séance du jour est vue, la suivante attend 2 jours (ou des étincelles)', () => {
  const acces = S.accesApercu(3, true, T0);
  const s4 = S.SEANCES.find((x: { n: number }) => x.n === 4);
  const e = S.etat(s4, { acces, now: T0 });
  assert.equal(e.libre, false);
  assert.equal(e.raison, 'attendre');
  assert.ok(e.ouvreA > T0 + 47 * 3600e3 && e.ouvreA <= T0 + 48 * 3600e3);
  assert.equal(e.prix, 20);
  assert.deepEqual(acces.debloques, []);
});
