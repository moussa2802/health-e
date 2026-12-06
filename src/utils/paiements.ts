/**
 * Calculs du suivi des paiements (page « Paiements » du compte admin) : totaux par période, calendrier par jour.
 * Les dates sont en heure de Dakar, c'est-à-dire en UTC (pas d'heure d'été au Sénégal).
 */
export type StatutPaiement = 'completed' | 'pending' | 'failed' | 'init_failed' | 'autre';
export interface Paiement {
  id: string; at: number | null; payeLe: number | null; montant: number; prix: number; etincelles: number;
  pack: string; moyen: string; statut: StatutPaiement; client: string; equipe: boolean; anomalie: string | null;
}
export interface Somme { montant: number; n: number; etincelles: number }

const JOUR = 86_400_000;
const vide = (): Somme => ({ montant: 0, n: 0, etincelles: 0 });

/** « 2026-12-06 » : le jour (heure de Dakar) d'un instant. */
export const cleJour = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Minuit (Dakar) du jour de t. */
export const debutJour = (t: number) => Math.floor(t / JOUR) * JOUR;
/** Lundi minuit de la semaine de t. */
export const debutSemaine = (t: number) => { const j = debutJour(t); const d = (new Date(j).getUTCDay() + 6) % 7; return j - d * JOUR; };
export const debutMois = (t: number) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };

/** Les paiements qui ont rapporté de l'argent (payés), avec ou sans les achats d'essai de l'équipe. */
export const encaisses = (ps: Paiement[], avecMoi = false) => ps.filter(p => p.statut === 'completed' && p.payeLe != null && (avecMoi || !p.equipe));

function ajouter(s: Somme, p: Paiement) { s.montant += p.montant; s.n += 1; s.etincelles += p.etincelles; }

/** Aujourd'hui, cette semaine (depuis lundi), ce mois-ci, depuis le début. */
export function resume(ps: Paiement[], now: number, avecMoi = false) {
  const r = { jour: vide(), semaine: vide(), mois: vide(), total: vide() };
  const j = debutJour(now), s = debutSemaine(now), m = debutMois(now);
  for (const p of encaisses(ps, avecMoi)) {
    const t = p.payeLe as number;
    ajouter(r.total, p);
    if (t >= m) ajouter(r.mois, p);
    if (t >= s) ajouter(r.semaine, p);
    if (t >= j) ajouter(r.jour, p);
  }
  return r;
}

/** L'argent reçu, jour par jour : { '2026-12-06': { montant, n, etincelles } }. */
export function parJour(ps: Paiement[], avecMoi = false): Record<string, Somme> {
  const out: Record<string, Somme> = {};
  for (const p of encaisses(ps, avecMoi)) ajouter((out[cleJour(p.payeLe as number)] ??= vide()), p);
  return out;
}

/** Le total d'un mois (annee, mois 0-11). */
export function totalMois(jours: Record<string, Somme>, annee: number, mois: number): Somme {
  const pre = `${annee}-${String(mois + 1).padStart(2, '0')}-`;
  const s = vide();
  for (const [k, v] of Object.entries(jours)) if (k.startsWith(pre)) { s.montant += v.montant; s.n += v.n; s.etincelles += v.etincelles; }
  return s;
}

/** La grille d'un mois, semaines du lundi au dimanche : null pour les cases hors du mois. */
export function grilleMois(annee: number, mois: number): (string | null)[][] {
  const premier = Date.UTC(annee, mois, 1);
  const nb = new Date(Date.UTC(annee, mois + 1, 0)).getUTCDate();
  const decalage = (new Date(premier).getUTCDay() + 6) % 7;
  const cases: (string | null)[] = Array(decalage).fill(null);
  for (let d = 1; d <= nb; d++) cases.push(cleJour(Date.UTC(annee, mois, d)));
  while (cases.length % 7) cases.push(null);
  const semaines: (string | null)[][] = [];
  for (let i = 0; i < cases.length; i += 7) semaines.push(cases.slice(i, i + 7));
  return semaines;
}

/** Une commande restée « en attente » plus d'une heure : la personne n'a pas payé (abandon). */
export const abandonne = (p: Paiement, now: number) => p.statut === 'pending' && p.at != null && now - p.at > 3_600_000;

export const fcfa = (n: number) => `${Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ')} FCFA`;
