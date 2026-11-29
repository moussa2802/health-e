import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choisirUne } from '../../src/data/alaune';

const J = 86400000;
test('à la une : la publication la plus récente gagne', () => {
  const seance = Date.parse('2026-11-28T19:00:00Z');
  const u = choisirUne({
    seances: [{ id: 'mon-mari-ne-m-aime-pas' }],
    cas: [{ id: 'a', statut: 'en_cours', ouverture: seance - 5 * J, parus: 3 }, { id: 'b', statut: 'termine', ouverture: seance + J, parus: 5 }],
    chaines: [{ id: 'c', episodes: [{ at: seance - J }] }],
  });
  assert.deepEqual(u && [u.kind, u.id], ['seance', 'mon-mari-ne-m-aime-pas']);
  const v = choisirUne({ seances: [], cas: [{ id: 'a', statut: 'en_cours', ouverture: seance, parus: 3 }], chaines: [{ id: 'c', episodes: [{ at: seance + J }] }] });
  assert.deepEqual(v && [v.kind, v.id], ['cas', 'a']);
  assert.equal(choisirUne({ seances: [{ id: 'inconnue' }], cas: [], chaines: [{ id: 'c', episodes: [] }] }), null);
});
