/**
 * ReglagesRubrique — l'encadré de Dr Lô (visible par lui seul) sous « À la une » : choisir la une, et régler sans déployer
 * la date de sortie, la visibilité et le prix des séances, la date d'ouverture et la visibilité des cas (fonction rubrique-reglages).
 * Chaque changement est enregistré tout de suite sur le serveur ; la page se recharge ensuite.
 */
import React, { useState } from 'react';
import { DC } from '../accueil/DrLoShell';
import type { SeanceVideo } from '../../data/seances';
import { SORTIES_SEANCES } from '../../data/alaune';
import { ecrireReglages, type Reglages, type ReglagesPatch, type UneChoix } from '../../services/reglagesService';

type CasR = { id: string; titre: string; cache?: boolean; depart?: string; heure?: string };
type ChaineR = { id: string; name: string };

const ReglagesRubrique: React.FC<{
  reglages: Reglages; seances: SeanceVideo[]; cas: CasR[]; chaines: ChaineR[]; accent: string; onSaved: () => void;
}> = ({ reglages, seances, cas, chaines, accent, onSaved }) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const save = async (patch: ReglagesPatch, ok = 'Enregistré.') => {
    setBusy(true); setMsg('');
    try { await ecrireReglages(patch); setMsg(ok); onSaved(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Erreur'); } finally { setBusy(false); }
  };
  const pill = (on: boolean): React.CSSProperties => ({ minHeight: 40, padding: '0 11px', borderRadius: 10, border: `1px solid ${on ? accent : DC.line}`, background: on ? `${accent}26` : 'transparent', color: DC.text, cursor: 'pointer', fontSize: 13.5, fontFamily: 'inherit' });
  const champ: React.CSSProperties = { minHeight: 38, padding: '0 8px', borderRadius: 9, border: `1px solid ${DC.line}`, background: 'rgba(0,0,0,.25)', color: DC.text, fontSize: 14, fontFamily: 'inherit', colorScheme: 'dark' };
  const une = reglages.une;
  const est = (u: UneChoix) => (u === null ? une === null : !!une && une.kind === u.kind && une.id === u.id);
  const choix: { u: UneChoix; label: string }[] = [
    { u: null, label: 'Automatique' },
    ...seances.map(x => ({ u: { kind: 'seance' as const, id: x.id }, label: `${(x.saison ?? 1) > 1 ? `S${x.saison} · ` : ''}Séance ${x.n}` })),
    ...cas.map(h => ({ u: { kind: 'cas' as const, id: h.id }, label: h.titre })),
    ...chaines.map(c => ({ u: { kind: 'chaine' as const, id: c.id }, label: c.name })),
  ];
  return (
    <section aria-label="Réglages de la rubrique (visible par toi seul)" style={{ margin: '0 0 12px', padding: 12, borderRadius: 14, border: `1px dashed ${DC.line}`, background: DC.glass }}>
      <p style={{ margin: 0, fontSize: 13, color: DC.muted }}>Choisir la une (visible par toi seul, sans déploiement)</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {choix.map(c => (
          <button key={c.u ? `${c.u.kind}-${c.u.id}` : 'auto'} type="button" disabled={busy} aria-pressed={est(c.u)} onClick={() => save({ une: c.u }, 'La une est changée.')} style={pill(est(c.u))}>{c.label}</button>
        ))}
      </div>
      <button type="button" aria-expanded={ouvert} onClick={() => setOuvert(o => !o)} style={{ ...pill(false), marginTop: 10, width: '100%' }}>
        {ouvert ? 'Fermer les dates et la visibilité' : 'Dates de sortie, visibilité et prix'}
      </button>
      {ouvert && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 800, letterSpacing: '.06em', color: DC.muted }}>LE CABINET · la séance s'ouvre pour tous le soir de sa sortie (21 h)</p>
          {seances.map(x => {
            const r = reglages.seances[x.id] || {};
            const publique = r.publique ?? x.publique;
            return (
              <div key={x.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <span style={{ flex: '1 0 100%', fontSize: 14, color: DC.title }}>{(x.saison ?? 1) > 1 ? `Saison ${x.saison} · ` : ''}Séance {x.n} · {x.titre}{(x.saison ?? 1) > 1 ? ' (la date sert seulement à « À la une »)' : ''}</span>
                <label style={{ fontSize: 13, color: DC.soft }}>Sortie <input type="date" style={champ} defaultValue={r.sortie ?? SORTIES_SEANCES[x.id] ?? ''} disabled={busy}
                  onChange={e => save({ seances: { [x.id]: { sortie: e.target.value || null } } })} /></label>
                <label style={{ fontSize: 13, color: DC.soft }}>Prix <input type="number" min={0} max={200} style={{ ...champ, width: 64 }} defaultValue={r.prix ?? x.prix ?? 0} disabled={busy || x.n <= 1}
                  onBlur={e => { const v = Math.round(Number(e.target.value)); if (Number.isInteger(v) && v !== (r.prix ?? x.prix ?? 0)) void save({ seances: { [x.id]: { prix: v } } }); }} /></label>
                <button type="button" disabled={busy} aria-pressed={publique} onClick={() => save({ seances: { [x.id]: { publique: !publique } } })} style={pill(publique)}>{publique ? 'Visible' : 'Cachée'}</button>
              </div>
            );
          })}
          <p style={{ margin: '6px 0 0', fontSize: 13, fontWeight: 800, letterSpacing: '.06em', color: DC.muted }}>LES CAS DU SOIR · ouverture publique et visibilité</p>
          {cas.map(h => (
            <div key={h.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <span style={{ flex: '1 0 100%', fontSize: 14, color: DC.title }}>{h.titre}</span>
              <label style={{ fontSize: 13, color: DC.soft }}>Ouverture <input type="date" style={champ} defaultValue={h.depart ?? ''} disabled={busy}
                onChange={e => { if (e.target.value) void save({ cas: { [h.id]: { depart: e.target.value } } }); }} /></label>
              <label style={{ fontSize: 13, color: DC.soft }}>à <input type="time" style={champ} defaultValue={h.heure ?? '20:00'} disabled={busy}
                onChange={e => { if (e.target.value) void save({ cas: { [h.id]: { heure: e.target.value } } }); }} /></label>
              <button type="button" disabled={busy} aria-pressed={!h.cache} onClick={() => save({ cas: { [h.id]: { cache: !h.cache } } })} style={pill(!h.cache)}>{h.cache ? 'Caché' : 'Visible'}</button>
            </div>
          ))}
          <p style={{ margin: 0, fontSize: 13, color: DC.muted }}>Heures de Dakar. Un changement s'applique au site en moins d'une minute.</p>
        </div>
      )}
      {msg && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: accent }}>{msg}</p>}
    </section>
  );
};

export default ReglagesRubrique;
