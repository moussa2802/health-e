/**
 * seanceService — la fonction « seance » : l'ouverture des séances vidéo pour la personne (rythme de 2 jours), le
 * déblocage contre des étincelles, et la première lecture (qui lance le délai de la séance suivante).
 */
import { auth } from '../utils/firebase';

export interface SeanceEtat {
  id: string; libre: boolean; raison: 'premiere' | 'proprio' | 'debloquee' | 'delai_passe' | 'attendre' | 'precedente_a_voir';
  ouvreA: number | null; prix: number; connecte: boolean; videoUrl: string | null;
}

export class SeanceError extends Error {
  status: number; data: Record<string, unknown>;
  constructor(message: string, status: number, data: Record<string, unknown>) { super(message); this.status = status; this.data = data; }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  try { await (auth as { authStateReady?: () => Promise<void> } | null)?.authStateReady?.(); } catch { /* ignore */ }
  const user = auth?.currentUser ?? null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  const res = await fetch('/.netlify/functions/seance', { method: 'POST', headers, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new SeanceError((data as { error?: string }).error ?? `Erreur ${res.status}`, res.status, data as Record<string, unknown>);
  return data as T;
}

export const getSeanceEtat = (id: string) => call<SeanceEtat>({ action: 'etat', id });
/** Silencieux : ne gêne jamais la lecture. */
export const noterSeanceVue = (id: string) => { call({ action: 'vu', id }).catch(() => {}); };
export const debloquerSeance = (id: string) => call<{ ok: boolean; paid?: number; deja?: boolean }>({ action: 'debloquer', id });
