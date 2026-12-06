import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resume, parJour, grilleMois, totalMois, abandonne, fcfa, debutSemaine, type Paiement } from '../../src/utils/paiements';

const P = (o: Partial<Paiement>): Paiement => ({ id: 'x', at: null, payeLe: null, montant: 0, prix: 0, etincelles: 0, pack: '', moyen: 'wave', statut: 'completed', client: 'A', equipe: false, anomalie: null, ...o });
const t = (s: string) => Date.parse(s);
const NOW = t('2026-12-06T15:00:00Z'); // un dimanche

test('resume : jour, semaine (depuis lundi), mois, total, sans les commandes non payées ni les essais de l’équipe', () => {
  const ps = [
    P({ payeLe: t('2026-12-06T09:00:00Z'), montant: 1000, etincelles: 55 }),
    P({ payeLe: t('2026-12-01T09:00:00Z'), montant: 500, etincelles: 25 }), // mardi 1er
    P({ payeLe: t('2026-11-30T23:00:00Z'), montant: 2500, etincelles: 150 }), // lundi 30/11 : cette semaine, mais le mois d'avant
    P({ statut: 'pending', at: t('2026-12-06T10:00:00Z'), prix: 5000 }),
    P({ payeLe: t('2026-12-06T10:00:00Z'), montant: 5000, equipe: true }),
  ];
  const r = resume(ps, NOW);
  assert.deepEqual([r.jour.montant, r.semaine.montant, r.mois.montant, r.total.montant], [1000, 4000, 1500, 4000]);
  assert.equal(r.total.n, 3);
  assert.equal(r.total.etincelles, 230);
  assert.equal(resume(ps, NOW, true).jour.montant, 6000);
});

test('la semaine commence le lundi', () => {
  assert.equal(new Date(debutSemaine(NOW)).toISOString(), '2026-11-30T00:00:00.000Z');
});

test('parJour et totalMois', () => {
  const j = parJour([P({ payeLe: t('2026-12-06T09:00:00Z'), montant: 1000 }), P({ payeLe: t('2026-12-06T20:00:00Z'), montant: 500 }), P({ payeLe: t('2026-11-02T09:00:00Z'), montant: 2500 })]);
  assert.deepEqual(j['2026-12-06'], { montant: 1500, n: 2, etincelles: 0 });
  assert.equal(totalMois(j, 2026, 11).montant, 1500);
  assert.equal(totalMois(j, 2026, 10).montant, 2500);
});

test('grilleMois : décembre 2026 commence un mardi', () => {
  const g = grilleMois(2026, 11);
  assert.deepEqual(g[0].slice(0, 2), [null, '2026-12-01']);
  assert.equal(g.flat().filter(Boolean).length, 31);
  assert.ok(g.every(s => s.length === 7));
});

test('abandon après une heure, montant lisible', () => {
  assert.equal(abandonne(P({ statut: 'pending', at: NOW - 2 * 3_600_000 }), NOW), true);
  assert.equal(abandonne(P({ statut: 'pending', at: NOW - 60_000 }), NOW), false);
  assert.equal(fcfa(12500), '12 500 FCFA');
});
