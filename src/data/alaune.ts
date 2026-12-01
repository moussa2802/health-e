/**
 * « À la une » de la rubrique Le cas du soir (29/11/2026) : ce qui a été publié en dernier, parmi le cabinet, les cas du soir
 * et les chaînes. Les cas et les chaînes ont leurs dates côté serveur ; les séances vidéo, elles, sont des fichiers du site :
 * leur date de sortie publique est notée ici. À chaque nouvelle séance rendue publique, ajouter sa ligne (id → date).
 */
export const SORTIES_SEANCES: Record<string, string> = {
  // Valeurs du code, utilisées seulement sans réglage. Depuis le 1/12, les dates de sortie se règlent sans déploiement
  // (encadré de Dr Lô sur la page, fonction rubrique-reglages) : c'est là qu'on met la date de chaque nouvelle séance.
  'mon-mari-ne-m-aime-pas': '2026-11-29',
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
  /** dates de sortie réglées sans déploiement (rubrique-reglages) ; à défaut, SORTIES_SEANCES */
  sorties?: Record<string, string | undefined>;
  /** la une choisie par Dr Lô (rubrique-reglages) ; ignorée si elle n'est pas dans les listes visibles */
  force?: { kind: 'seance' | 'cas' | 'chaine'; id: string } | null;
  now?: number;
}): Une | null {
  const now = o.now ?? Date.now();
  if (o.force) {
    const { kind, id } = o.force;
    const ok = kind === 'seance' ? o.seances.some(x => x.id === id) : kind === 'cas' ? o.cas.some(x => x.id === id) : o.chaines.some(x => x.id === id);
    if (ok) return { kind, id, at: now } as Une;
  }
  const c: Une[] = [];
  for (const s of o.seances) {
    const d = o.sorties?.[s.id] ?? SORTIES_SEANCES[s.id];
    const at = d ? Date.parse(`${d}T21:00:00Z`) : NaN;
    if (at <= now) c.push({ kind: 'seance', id: s.id, at }); // une sortie à venir n'est pas encore « à la une »
  }
  for (const h of o.cas) if (h.statut === 'en_cours') c.push({ kind: 'cas', id: h.id, at: (h.ouverture ?? 0) + Math.max(0, h.parus - 1) * JOUR });
  for (const ch of o.chaines) { const at = Math.max(0, ...ch.episodes.map(e => e.at)); if (at) c.push({ kind: 'chaine', id: ch.id, at }); }
  return c.sort((a, b) => b.at - a.at)[0] ?? null;
}
