/** Les exercices des séances 3, 4 et 5 du « Cabinet » : la bonne carte, les cartes d'alerte prioritaires, la séance liée, les prix. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCICE_MERE, resultatMere } from '../../src/data/exerciceCeQueJeChoisis';
import { DEMANDES, EXERCICE_DEMANDE, resultatDemande } from '../../src/data/exerciceDemande';
import { CARTES_2, CLES, QUESTIONS_2, demandeDe, resultat2, soirCommun } from '../../src/data/exerciceDeuxLangues';
import { LANGUES } from '../../src/data/exerciceLangueAmour';
import { SEANCES_VIDEO, seanceVideoDeLExercice } from '../../src/data/seances';

test('séance 3 : la blessure passe avant tout, puis la sentinelle (Aïssatou), sinon le pont', () => {
  assert.equal(resultatMere({ reflexe: 'enerve', aujourdhui: 'mal' }), 'blessure');
  assert.equal(resultatMere({ reflexe: 'question', aujourdhui: 'grave' }), 'blessure');
  assert.equal(resultatMere({ reflexe: 'ferme', aujourdhui: 'seul' }), 'sentinelle');
  assert.equal(resultatMere({ reflexe: 'enerve', aujourdhui: 'parle' }), 'sentinelle');
  assert.equal(resultatMere({ reflexe: 'question', aujourdhui: 'parle' }), 'pont');
  assert.equal(EXERCICE_MERE.conseilPlus?.({ aujourdhui: 'grave' }, 'blessure'), 'Ce qui s\'est passé n\'était pas de ta faute.');
  assert.equal(EXERCICE_MERE.ligne?.({ garder: 'courage' }, 'pont'), 'Ce que tu gardes : leur courage.');
});

test('séance 4 : la parole qui ne passe pas est prioritaire et n\'affiche jamais de demande à faire', () => {
  assert.equal(resultatDemande({ besoin: 'attendre', devine: 'boude', reaction: 'peur' }), 'parole');
  assert.equal(resultatDemande({ besoin: 'clair', devine: 'redis', reaction: 'moque' }), 'parole');
  assert.equal(EXERCICE_DEMANDE.encart?.({ langue: 'presence', reaction: 'peur' }, 'parole'), null);
  assert.equal(resultatDemande({ besoin: 'attendre', devine: 'redis', reaction: 'ecoute' }), 'devinette');
  assert.equal(resultatDemande({ besoin: 'clair', devine: 'reproche', reaction: 'oublie' }), 'devinette');
  assert.equal(resultatDemande({ besoin: 'clair', devine: 'redis', reaction: 'ecoute' }), 'claire');
  assert.match(EXERCICE_DEMANDE.encart?.({ langue: 'tendresse' }, 'devinette')?.texte ?? '', /bras/);
  for (const l of LANGUES) assert.ok(DEMANDES[l].length > 30, l);
});

test('séance 5 : la carte selon ce que chacun donne et ce dont l\'autre a besoin', () => {
  assert.equal(resultat2({ aime: 'presence', donne: 'actes' }, { aime: 'actes', donne: 'presence' }), 'meme');
  assert.equal(resultat2({ aime: 'presence', donne: 'actes' }, { aime: 'actes', donne: 'actes' }), 'pont');
  assert.equal(resultat2({ aime: 'presence', donne: 'actes' }, { aime: 'mots', donne: 'actes' }), 'malentendu');
  assert.equal(soirCommun({ soir: 'jeudi' }, { soir: 'jeudi' }), 'jeudi');
  assert.equal(soirCommun({ soir: 'change' }, { soir: 'change' }), null);
  assert.equal(soirCommun({ soir: 'jeudi' }, { soir: 'samedi' }), null);
  assert.equal(demandeDe({ ose: 'mots' }), DEMANDES.mots);
  assert.match(demandeDe({ ose: 'rien' }) ?? '', /demandes déjà/);
  assert.deepEqual(CLES, Object.keys(QUESTIONS_2));
  for (const c of Object.values(CARTES_2)) assert.ok(c.nom && c.texte.length > 30);
  // aucune question sur la peur ou la violence : l'autre peut voir l'écran
  for (const q of Object.values(QUESTIONS_2)) assert.doesNotMatch(`${q.question} ${q.options.map(o => o.texte).join(' ')}`, /peur|menace|\bcoups\b|frappe|violen/i);
});

test('chaque exercice est rattaché à sa séance, et les séances 2 à 5 coûtent 10, 15, 20, 25 étincelles', () => {
  assert.equal(seanceVideoDeLExercice('/exercice/ce-que-je-choisis')?.n, 3);
  assert.equal(seanceVideoDeLExercice('/exercice/demande')?.n, 4);
  assert.equal(seanceVideoDeLExercice('/exercice/nos-deux-langues')?.n, 5);
  // Deux saisons, même prix progressif ; dans chaque saison, la séance 1 est publique et gratuite, les suivantes privées
  assert.deepEqual(SEANCES_VIDEO.map(s => [s.saison ?? 1, s.n, s.prix ?? 0, s.publique]), [1, 2].flatMap(k => [[k, 1, 0, true], [k, 2, 10, true], [k, 3, 15, true], [k, 4, 20, true], [k, 5, 25, true]]));
  for (const s of SEANCES_VIDEO.filter(x => x.n > 1)) assert.ok(s.prive && s.video.startsWith('seances/'), s.id);
});
