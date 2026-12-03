/** La saison 2 du cabinet (Fallou) : son propre rythme, la date de sortie qui n'ouvre rien, et ses 5 exercices ouverts à tous. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { SEANCES_VIDEO, seancePrecedente, seanceVideoById, seanceVideoDeLExercice } from '../../src/data/seances';
import { EXERCICES_S2, fractions, malApresDefiler, toutSurMoi, entendues, PHRASES_PARENTS } from '../../src/data/exercicesSaison2';

const require = createRequire(import.meta.url);
const S = require('../../netlify/functions/_seances.js');
const T0 = Date.UTC(2026, 11, 3, 19, 0);
const s2 = (n: number) => S.SEANCES.find((x: { saison: number; n: number }) => x.saison === 2 && x.n === n);

test('la saison 2 a son propre rythme : sa séance 1 libre, la 2 après avoir vu la 1 de la saison 2', () => {
  assert.equal(S.etat(s2(1), {}).libre, true);
  // Avoir vu toute la saison 1 n'ouvre pas la séance 2 de la saison 2
  const vusS1 = Object.fromEntries(S.SEANCES.filter((x: { saison: number }) => x.saison === 1).map((x: { id: string }) => [x.id, T0 - 9 * S.JOUR_MS]));
  assert.equal(S.etat(s2(2), { acces: { vus: vusS1 }, now: T0 }).raison, 'precedente_a_voir');
  const acces = { vus: { [s2(1).id]: T0 } };
  assert.equal(S.etat(s2(2), { acces, now: T0 + S.JOUR_MS }).raison, 'attendre');
  assert.equal(S.etat(s2(2), { acces, now: T0 + 2 * S.JOUR_MS }).libre, true);
  assert.equal(S.precedente(s2(3)).id, s2(2).id);
});

test('saison 2 : la date de sortie réglée n\'ouvre rien pour tout le monde (elle sert seulement à « À la une »)', () => {
  const e = S.etat(s2(3), { acces: {}, now: T0 + 5 * S.JOUR_MS, reglage: { sortie: '2026-12-05' } });
  assert.equal(e.libre, false);
  assert.equal(e.raison, 'precedente_a_voir');
  // La saison 1, elle, garde son ouverture le soir de la sortie
  const s1b = S.seanceParId('les-coachs-m-ont-ouvert-les-yeux');
  assert.equal(S.etat(s1b, { acces: {}, now: Date.UTC(2026, 11, 2, 22), reglage: { sortie: '2026-12-02' } }).raison, 'sortie');
});

test('un numéro seul désigne toujours la saison 1 ; la précédente reste dans la même saison', () => {
  assert.equal(S.seanceParId('2').id, 'les-coachs-m-ont-ouvert-les-yeux');
  assert.equal(seanceVideoById('2')?.id, 'les-coachs-m-ont-ouvert-les-yeux');
  const d = seanceVideoById('deux-chemins')!;
  assert.equal(seancePrecedente(d)?.id, 'il-a-construit-une-maison-a-sa-mere');
  assert.equal(seancePrecedente(seanceVideoById('je-pars-jeudi')!), null);
});

test('les 5 exercices de la saison 2 : chacun rattaché à sa séance, ouverts à tous', () => {
  const saison2 = SEANCES_VIDEO.filter(s => s.saison === 2);
  assert.equal(saison2.length, 5);
  for (const ex of Object.values(EXERCICES_S2)) {
    const s = seanceVideoDeLExercice(ex.lien);
    assert.ok(s && s.saison === 2 && s.exerciceLibre, ex.lien);
    assert.ok(ex.etapes({}).length >= 3, ex.id);
  }
  assert.deepEqual(saison2.map(s => s.exercice.lien).sort(), Object.values(EXERCICES_S2).map(e => e.lien).sort());
});

test('aucun exercice ne parle de départ, de pirogue ou de voyage', () => {
  for (const ex of Object.values(EXERCICES_S2)) {
    const tout = JSON.stringify([ex, ex.etapes({}), ex.etapes({ qui: 'Je suis l\'enfant' })]).toLowerCase();
    // « des voyages » vus sur le fil et « celles qui ont vu partir un enfant » (avertissement) restent permis
    for (const mot of ['pirogue', 'départ', 'espagne', 'barça', 'projet de voyage']) assert.ok(!tout.includes(mot), `${ex.id} : ${mot}`);
  }
});

test('les parts du gâteau, la vitrine et les phrases des parents', () => {
  assert.deepEqual(fractions({}), []);
  const f = fractions({ parts: { Moi: 1, 'Le travail qui manque': 3 } });
  assert.equal(f.length, 2); assert.equal(Math.round(f.reduce((s, x) => s + x.f, 0) * 100), 100);
  assert.equal(toutSurMoi({ parts: { Moi: 3 } }), true);
  assert.equal(toutSurMoi({ parts: { Moi: 3, 'Le hasard (où et quand on est né)': 1 } }), false);
  assert.equal(malApresDefiler({ sens: 'Jaloux' }), true);
  assert.equal(malApresDefiler({ sens: 'Mieux' }), false);
  assert.equal(entendues({ phrases: [PHRASES_PARENTS[6].phrase, 'Une autre'] }).length, 1);
  // Le chemin de l'enfant a ses propres étapes
  assert.equal(EXERCICES_S2.attentes.etapes({ qui: 'Je suis l\'enfant' }).length, 3);
  assert.equal(EXERCICES_S2.attentes.etapes({ qui: 'Je suis le parent' }).length, 4);
});
