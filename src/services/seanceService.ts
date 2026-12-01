/**
 * seanceService — la fonction « seance » : l'ouverture des séances vidéo pour la personne (rythme de 2 jours), le
 * déblocage contre des étincelles, et la première lecture (qui lance le délai de la séance suivante).
 */
import { auth } from '../utils/firebase';

export interface SeanceEtat {
  id: string; libre: boolean; raison: 'premiere' | 'proprio' | 'debloquee' | 'delai_passe' | 'attendre' | 'precedente_a_voir' | 'sortie' | 'cachee';
  ouvreA: number | null; prix: number; connecte: boolean; videoUrl: string | null; proprio?: boolean; apercu?: boolean; sortie?: string;
}

export class SeanceError extends Error {
  status: number; data: Record<string, unknown>;
  constructor(message: string, status: number, data: Record<string, unknown>) { super(message); this.status = status; this.data = data; }
}

/** Aperçu du propriétaire (comme le cas du soir) : voir le cabinet comme un visiteur au jour 1 à 5 ; ignoré par le serveur pour les autres. */
const apercu: { jour: number | null; vue: boolean } = { jour: null, vue: false };
export const getApercuSeance = () => ({ ...apercu });
export const setApercuSeance = (jour: number | null, vue = false) => { apercu.jour = jour; apercu.vue = vue; };

async function call<T>(body: Record<string, unknown>): Promise<T> {
  try { await (auth as { authStateReady?: () => Promise<void> } | null)?.authStateReady?.(); } catch { /* ignore */ }
  const user = auth?.currentUser ?? null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  const res = await fetch('/.netlify/functions/seance', { method: 'POST', headers, body: JSON.stringify({ ...body, ...(apercu.jour ? { jour: apercu.jour, vueDuJour: apercu.vue } : {}) }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new SeanceError((data as { error?: string }).error ?? `Erreur ${res.status}`, res.status, data as Record<string, unknown>);
  return data as T;
}

export const getSeanceEtat = (id: string) => call<SeanceEtat>({ action: 'etat', id });
export type SeanceListeItem = Omit<SeanceEtat, 'connecte' | 'videoUrl' | 'proprio' | 'apercu'> & { n: number; vue: boolean; sortie?: string };
/** L'état de toutes les séances pour la personne (vue, ouverte, date, prix), sans lien vidéo : la page du cabinet. */
export const getSeancesListe = () => call<{ seances: SeanceListeItem[]; connecte: boolean; proprio?: boolean; apercu?: boolean }>({ action: 'liste' });
/** Silencieux : ne gêne jamais la lecture. */
export const noterSeanceVue = (id: string) => { call({ action: 'vu', id }).catch(() => {}); };
export const debloquerSeance = (id: string) => call<{ ok: boolean; paid?: number; deja?: boolean }>({ action: 'debloquer', id });
