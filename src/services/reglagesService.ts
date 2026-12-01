/**
 * reglagesService — les réglages de la rubrique « Le cas du soir et le cabinet » que Dr Lô change sans déployer
 * (fonction « rubrique-reglages ») : la une, la date de sortie et la visibilité des séances, et (propriétaire) les cas.
 */
import { auth } from '../utils/firebase';

export type UneChoix = { kind: 'seance' | 'cas' | 'chaine'; id: string } | null;
export interface Reglages {
  une: UneChoix;
  seances: Record<string, { sortie?: string; publique?: boolean; prix?: number }>;
  cas?: Record<string, { depart?: string; heure?: string; cache?: boolean }>;
  proprio: boolean;
}
export type ReglagesPatch = {
  une?: UneChoix;
  seances?: Record<string, { sortie?: string | null; publique?: boolean | null; prix?: number | null } | null>;
  cas?: Record<string, { depart?: string | null; heure?: string | null; cache?: boolean | null } | null>;
};

async function call<T>(body: Record<string, unknown>): Promise<T> {
  try { await (auth as { authStateReady?: () => Promise<void> } | null)?.authStateReady?.(); } catch { /* ignore */ }
  const user = auth?.currentUser ?? null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  const res = await fetch('/.netlify/functions/rubrique-reglages', { method: 'POST', headers, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Erreur ${res.status}`);
  return data as T;
}

export const VIDES: Reglages = { une: null, seances: {}, proprio: false };
export const getReglages = () => call<Reglages>({ action: 'lire' });
export const ecrireReglages = (patch: ReglagesPatch) => call<Reglages>({ action: 'ecrire', patch });
