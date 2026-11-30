/**
 * « À la une » de la rubrique Le cas du soir (29/11/2026) : ce qui a été publié en dernier, parmi le cabinet, les cas du soir
 * et les chaînes. Les cas et les chaînes ont leurs dates côté serveur ; les séances vidéo, elles, sont des fichiers du site :
 * leur date de sortie publique est notée ici. À chaque nouvelle séance rendue publique, ajouter sa ligne (id → date).
 */
export const SORTIES_SEANCES: Record<string, string> = {
  'mon-mari-ne-m-aime-pas': '2026-11-28',
  // Séances 2 à 5 mises en ligne ensemble (demande du 30/11) : à recaler sur le jour réel du push
  'les-coachs-m-ont-ouvert-les-yeux': '2026-11-30',
  'je-ne-veux-pas-finir-comme-ma-mere': '2026-11-30',
  'je-ne-lui-demande-jamais-rien': '2026-11-30',
  'il-est-venu-avec-moi': '2026-11-30',
};

export type Une =
  | { kind: 'seance'; at: number; id: string }
  | { kind: 'cas'; at: number; id: string }
  | { kind: 'chaine'; at: number; id: string };

const JOUR = 86400000;

/** La plus récente des trois parties. Un cas en cours compte depuis son dernier épisode paru (un par soir). */
export function choisirUne(o: {
  seances: { id: string }[];
  cas: { id: string; statut: string; ouverture?: number | null; parus: number }[];
  chaines: { id: string; episodes: { at: number }[] }[];
}): Une | null {
  const c: Une[] = [];
  for (const s of o.seances) { const d = SORTIES_SEANCES[s.id]; if (d) c.push({ kind: 'seance', id: s.id, at: Date.parse(`${d}T19:00:00Z`) }); }
  for (const h of o.cas) if (h.statut === 'en_cours') c.push({ kind: 'cas', id: h.id, at: (h.ouverture ?? 0) + Math.max(0, h.parus - 1) * JOUR });
  for (const ch of o.chaines) { const at = Math.max(0, ...ch.episodes.map(e => e.at)); if (at) c.push({ kind: 'chaine', id: ch.id, at }); }
  return c.sort((a, b) => b.at - a.at)[0] ?? null;
}
