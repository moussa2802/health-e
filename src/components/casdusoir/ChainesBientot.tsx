/**
 * ChainesBientot — les chaînes de Dr Lô dans la rubrique « Le cas du soir » (décision du 28/11/2026) : une vitrine « bientôt ».
 * On voit chaque chaîne et le titre de ses épisodes, mais RIEN ne s'ouvre : pas de lien, pas d'achat, même avec des étincelles.
 * Les titres viennent de channel-share?list=1 (jamais le texte ni le son). Rien ne s'affiche si le serveur ne répond pas.
 */
import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { DC } from '../accueil/DrLoShell';
import { getChainesVitrine, type ChaineVitrine } from '../../services/drloChannelService';

const MONTRES = 4;
// Les titres commencent souvent par « Épisode 1 — » : le numéro est déjà affiché à gauche
const sansNumero = (t: string) => t.replace(/^\s*épisode\s*\d+\s*[—–:\-.]\s*/i, '') || t;
const duree = (s: number) => (s >= 60 ? `${Math.round(s / 60)} min` : `${Math.max(1, Math.round(s))} s`);

export function useChainesVitrine(): ChaineVitrine[] {
  const [items, setItems] = useState<ChaineVitrine[]>([]);
  useEffect(() => { getChainesVitrine().then(setItems).catch(() => setItems([])); }, []);
  return items;
}

const ChaineCarte: React.FC<{ c: ChaineVitrine; accent: string }> = ({ c, accent }) => {
  const [tout, setTout] = useState(false);
  const eps = tout ? c.episodes : c.episodes.slice(0, MONTRES);
  const reste = c.episodes.length - eps.length;
  return (
    <article aria-label={`${c.name}, bientôt`} style={{ borderRadius: 18, overflow: 'hidden', border: `1px solid ${DC.line}`, background: DC.glass }}>
      <div style={{ position: 'relative', height: 96, background: c.imageUrl ? `center / cover url(${c.imageUrl})` : `radial-gradient(120% 90% at 20% 10%, ${accent}40, transparent 60%), linear-gradient(135deg, ${accent}22, rgba(28,20,13,.6))` }}>
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,6,3,.1), rgba(10,6,3,.75))' }} />
        <span style={{ position: 'absolute', top: 10, left: 10, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 999, background: 'rgba(19,13,8,.78)', color: accent, fontSize: 13, fontWeight: 700 }}>
          <Lock size={13} aria-hidden="true" /> Bientôt
        </span>
      </div>
      <div style={{ padding: '12px 14px 14px' }}>
        <h3 style={{ margin: 0, fontFamily: 'Fraunces, serif', fontSize: 20, lineHeight: 1.2, fontWeight: 600, color: DC.title }}>{c.name}</h3>
        {c.description && <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.45, color: DC.soft, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.description}</p>}
        {c.episodes.length > 0 && (
          <>
            <p style={{ margin: '12px 0 6px', fontSize: 13, fontWeight: 700, letterSpacing: '.06em', color: DC.muted }}>{c.episodes.length} ÉPISODE{c.episodes.length > 1 ? 'S' : ''} DÉJÀ PRÊT{c.episodes.length > 1 ? 'S' : ''}</p>
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {eps.map(e => (
                <li key={e.n} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '0 12px', borderRadius: 12, background: 'rgba(255,255,255,.04)', border: `1px solid ${DC.line}` }}>
                  <span style={{ flex: 'none', width: 22, fontSize: 13, fontWeight: 700, color: DC.muted }}>{e.n}</span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, lineHeight: 1.3, color: DC.soft, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sansNumero(e.title)}</span>
                  {e.hasAudio && e.audioSec > 0 && <span style={{ flex: 'none', fontSize: 13, color: DC.muted }}>{duree(e.audioSec)}</span>}
                  <Lock size={15} color={DC.muted} aria-label="pas encore ouvert" />
                </li>
              ))}
            </ol>
            {reste > 0 && (
              <button type="button" onClick={() => setTout(true)} className="drl-btn"
                style={{ marginTop: 6, minHeight: 44, width: '100%', border: 0, background: 'transparent', color: accent, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                {reste === 1 ? 'Voir le dernier titre' : `Voir les ${reste} autres titres`}
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
};

const ChainesBientot: React.FC<{ items: ChaineVitrine[]; accent: string }> = ({ items, accent }) => {
  if (!items.length) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {items.map(c => <ChaineCarte key={c.id} c={c} accent={accent} />)}
    </div>
  );
};

export default ChainesBientot;
