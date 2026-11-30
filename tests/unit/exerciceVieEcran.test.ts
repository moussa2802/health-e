/** L'exercice « Ta vie ou ton écran ? » : la question 3 sautée sans phrase, et la bonne carte selon les réponses. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARTES, Q_PHRASE, questions, resultat } from '../../src/data/exerciceVieEcran';
import { seanceVideoDeLExercice } from '../../src/data/seances';

test('5 questions, la 3e disparaît si aucune phrase n\'est restée en tête', () => {
  assert.deepEqual(questions({}), ['ressenti', 'phrase', 'verite', 'signe', 'avant']);
  assert.deepEqual(questions({ phrase: 'aucune' }), ['ressenti', 'phrase', 'signe', 'avant']);
  assert.ok(Q_PHRASE.options.some(o => o.id === 'aucune'));
});

test('un vrai malaise n\'est jamais mis sur le compte de l\'écran', () => {
  assert.equal(resultat({ ressenti: 'doute', phrase: 'appels', verite: 'ailleurs', signe: 'mots', avant: 'mal' }), 'malaise');
  assert.equal(resultat({ ressenti: 'idee', phrase: 'mieux', verite: 'vraie', signe: 'actes', avant: 'bien' }), 'malaise');
  assert.equal(resultat({ ressenti: 'rien', phrase: 'aucune', signe: 'rien', avant: 'bien' }), 'malaise');
});

test('les vidéos font douter un couple qui allait bien : des lunettes prêtées (la carte d\'Aïssatou)', () => {
  assert.equal(resultat({ ressenti: 'doute', phrase: 'appels', verite: 'ailleurs', signe: 'mots', avant: 'bien' }), 'lunettes');
  assert.equal(resultat({ ressenti: 'doute', phrase: 'aucune', signe: 'presence', avant: 'pareil' }), 'lunettes');
});

test('sinon, tes yeux à toi ; chaque carte a son texte et son conseil', () => {
  assert.equal(resultat({ ressenti: 'idee', phrase: 'photo', verite: 'ailleurs', signe: 'tendresse', avant: 'bien' }), 'tes_yeux');
  for (const c of Object.values(CARTES)) assert.ok(c.nom && c.texte.length > 20 && c.conseil.length > 20);
});

test('l\'exercice est rattaché à la séance 2', () => {
  assert.equal(seanceVideoDeLExercice('/exercice/vie-ou-ecran')?.n, 2);
});
