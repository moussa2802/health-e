/**
 * PaiementsAdmin — « Paiements » dans l'espace Dr Lô : tout l'argent reçu (achats d'étincelles par Wave, et PayTech avant),
 * aujourd'hui, cette semaine, ce mois-ci et depuis le début, un calendrier jour par jour, et la liste de chaque commande.
 * Lecture seule (admin-paiements). Aucune donnée personnelle : chaque client n'est qu'un code court.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { DC, card } from './DrLoShell';
import type { MomentPalette } from '../../utils/drloMoment';
import { auth } from '../../utils/firebase';
import { abandonne, cleJour, fcfa, grilleMois, parJour, resume, totalMois, type Paiement, type Somme } from '../../utils/paiements';

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const PAGE = 40;
type Filtre = 'payes' | 'attente' | 'echecs' | 'tous';

async function charger(): Promise<Paiement[]> {
  try { await (auth as { authStateReady?: () => Promise<void> } | null)?.authStateReady?.(); } catch { /* ignore */ }
  const user = auth?.currentUser;
  if (!user) throw new Error('Connexion requise');
  const res = await fetch('/.netlify/functions/admin-paiements', { headers: { Authorization: `Bearer ${await user.getIdToken()}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Erreur ${res.status}`);
  return (data as { paiements: Paiement[] }).paiements ?? [];
}

const heure = (t: number | null) => (t == null ? '—' : new Date(t).toLocaleString('fr-FR', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }));
const espace = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
const court = (n: number) => (n >= 100000 ? `${Math.round(n / 1000)}k` : espace(n));
const nb = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

const Tuile: React.FC<{ titre: string; s: Somme; accent?: string }> = ({ titre, s, accent }) => (
  <div style={{ flex: '1 1 150px', minWidth: 150, padding: '10px 12px', borderRadius: 14, border: `1px solid ${accent ? `${accent}66` : DC.line}`, background: 'rgba(255,255,255,.04)' }}>
    <div style={{ fontSize: 13, color: DC.muted, fontWeight: 700 }}>{titre}</div>
    <div style={{ fontFamily: 'Fraunces, serif', fontSize: 21, color: accent ?? DC.title, marginTop: 2, whiteSpace: 'nowrap' }}>{fcfa(s.montant)}</div>
    <div style={{ fontSize: 13, color: DC.faint }}>{nb(s.n, 'paiement')} · {espace(s.etincelles)} étincelles</div>
  </div>
);

const STATUT: Record<string, { label: string; couleur: string }> = {
  completed: { label: 'Payé', couleur: '#7CC79A' },
  pending: { label: 'En attente', couleur: '#E8C27A' },
  abandon: { label: 'Pas payé', couleur: '#B8A99A' },
  failed: { label: 'Échoué', couleur: '#F09A7A' },
  init_failed: { label: 'Pas lancé', couleur: '#F09A7A' },
  autre: { label: 'Autre', couleur: '#B8A99A' },
};

const chip = (actif: boolean, accent: string): React.CSSProperties => ({
  minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${actif ? accent : DC.line}`, background: actif ? `${accent}22` : 'transparent',
  color: actif ? DC.title : DC.soft, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
});

const PaiementsAdmin: React.FC<{ palette: MomentPalette }> = ({ palette }) => {
  const accent = palette.accent;
  const [ps, setPs] = useState<Paiement[] | null>(null);
  const [error, setError] = useState('');
  const [charge, setCharge] = useState(false);
  const [avecMoi, setAvecMoi] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [vue, setVue] = useState(() => { const d = new Date(); return { a: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  const [jour, setJour] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('payes');
  const [montres, setMontres] = useState(PAGE);

  const recharger = () => {
    setCharge(true); setError('');
    charger().then((r) => { setPs(r); setNow(Date.now()); }).catch((e) => setError(e instanceof Error ? e.message : 'Erreur')).finally(() => setCharge(false));
  };
  useEffect(recharger, []);

  const r = useMemo(() => (ps ? resume(ps, now, avecMoi) : null), [ps, now, avecMoi]);
  const jours = useMemo(() => (ps ? parJour(ps, avecMoi) : {}), [ps, avecMoi]);
  const mois = totalMois(jours, vue.a, vue.m);
  const prefixeMois = `${vue.a}-${String(vue.m + 1).padStart(2, '0')}-`;

  // Répartition du mois affiché : par formule et par moyen de paiement
  const repartition = useMemo(() => {
    const packs: Record<string, Somme> = {}, moyens: Record<string, Somme> = {};
    for (const p of ps ?? []) {
      if (p.statut !== 'completed' || p.payeLe == null || (!avecMoi && p.toi) || !cleJour(p.payeLe).startsWith(prefixeMois)) continue;
      for (const [cible, k] of [[packs, p.pack], [moyens, p.moyen === 'wave' ? 'Wave' : p.moyen === 'paytech' ? 'PayTech' : p.moyen]] as const) {
        const s = (cible[k] ??= { montant: 0, n: 0, etincelles: 0 }); s.montant += p.montant; s.n += 1; s.etincelles += p.etincelles;
      }
    }
    return { packs: Object.entries(packs).sort((a, b) => b[1].montant - a[1].montant), moyens: Object.entries(moyens).sort((a, b) => b[1].montant - a[1].montant) };
  }, [ps, avecMoi, prefixeMois]);

  const liste = useMemo(() => (ps ?? []).filter((p) => {
    if (!avecMoi && p.toi) return false;
    const t = p.payeLe ?? p.at;
    if (jour && (t == null || cleJour(t) !== jour)) return false;
    if (filtre === 'payes') return p.statut === 'completed';
    if (filtre === 'attente') return p.statut === 'pending';
    if (filtre === 'echecs') return p.statut === 'failed' || p.statut === 'init_failed';
    return true;
  }), [ps, avecMoi, jour, filtre]);
  const compte = useMemo(() => {
    const c = { payes: 0, attente: 0, echecs: 0, tous: 0 };
    for (const p of ps ?? []) {
      if (!avecMoi && p.toi) continue;
      c.tous += 1;
      if (p.statut === 'completed') c.payes += 1; else if (p.statut === 'pending') c.attente += 1; else if (p.statut === 'failed' || p.statut === 'init_failed') c.echecs += 1;
    }
    return c;
  }, [ps, avecMoi]);

  if (error && !ps) return <p role="alert" style={{ color: '#F09A7A', fontSize: 14 }}>{error}</p>;
  if (!ps || !r) return <Loader2 className="animate-spin" style={{ marginTop: 20 }} />;

  const aujourdhui = cleJour(now);
  const maxJour = Math.max(1, ...Object.entries(jours).filter(([k]) => k.startsWith(prefixeMois)).map(([, v]) => v.montant));
  const changerMois = (d: number) => { setJour(null); setVue(({ a, m }) => { const x = new Date(Date.UTC(a, m + d, 1)); return { a: x.getUTCFullYear(), m: x.getUTCMonth() }; }); };
  const mesAchats = ps.filter(p => p.toi && p.statut === 'completed').length;

  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <p style={{ margin: 0, flex: '1 1 240px', fontSize: 14, color: DC.soft }}>L'argent reçu pour les étincelles, visible par toi seul. Heure de Dakar.</p>
        <button type="button" onClick={recharger} disabled={charge} className="drl-btn" style={{ ...chip(false, accent), display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={15} className={charge ? 'animate-spin' : undefined} aria-hidden="true" /> Actualiser
        </button>
      </div>
      {error && <p role="alert" style={{ color: '#F09A7A', fontSize: 14, margin: '6px 0 0' }}>{error}</p>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <Tuile titre="Aujourd'hui" s={r.jour} accent={accent} />
        <Tuile titre="Cette semaine" s={r.semaine} />
        <Tuile titre="Ce mois-ci" s={r.mois} />
        <Tuile titre="Depuis le début" s={r.total} />
      </div>
      {mesAchats > 0 && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 14, color: DC.soft, cursor: 'pointer', minHeight: 40 }}>
          <input type="checkbox" checked={avecMoi} onChange={(e) => setAvecMoi(e.target.checked)} style={{ width: 18, height: 18 }} />
          Compter mes propres achats ({mesAchats}, tes essais)
        </label>
      )}

      <article style={{ ...card, marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" aria-label="Mois précédent" onClick={() => changerMois(-1)} className="drl-btn" style={{ ...chip(false, accent), padding: 0, width: 44, minHeight: 44 }}><ChevronLeft size={18} /></button>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <h3 style={{ margin: 0, fontFamily: 'Fraunces, serif', fontSize: 20, color: DC.title, textTransform: 'capitalize' }}>{MOIS[vue.m]} {vue.a}</h3>
            <div style={{ fontSize: 14, color: DC.soft }}>{fcfa(mois.montant)} · {nb(mois.n, 'paiement')}</div>
          </div>
          <button type="button" aria-label="Mois suivant" onClick={() => changerMois(1)} className="drl-btn" style={{ ...chip(false, accent), padding: 0, width: 44, minHeight: 44 }}><ChevronRight size={18} /></button>
        </div>
        <div role="grid" aria-label={`Calendrier des paiements, ${MOIS[vue.m]} ${vue.a}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 12 }}>
          {JOURS.map((j, i) => <div key={i} style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, color: DC.faint }}>{j}</div>)}
          {grilleMois(vue.a, vue.m).flat().map((k, i) => {
            if (!k) return <div key={i} />;
            const s = jours[k];
            const choisi = jour === k;
            const force = s ? 0.18 + 0.6 * (s.montant / maxJour) : 0;
            return (
              <button key={k} type="button" onClick={() => setJour(choisi ? null : k)} aria-pressed={choisi}
                aria-label={`${Number(k.slice(8))} ${MOIS[vue.m]} : ${s ? `${fcfa(s.montant)}, ${nb(s.n, 'paiement')}` : 'aucun paiement'}`}
                style={{ minHeight: 52, padding: '4px 2px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
                  border: `1px solid ${choisi ? accent : k === aujourdhui ? `${accent}88` : DC.line}`,
                  background: s ? `color-mix(in srgb, ${accent} ${Math.round(force * 100)}%, transparent)` : 'rgba(255,255,255,.02)' }}>
                <span style={{ fontSize: 13, color: s ? DC.title : DC.faint, fontWeight: k === aujourdhui ? 800 : 500 }}>{Number(k.slice(8))}</span>
                {s && <span style={{ fontSize: 13, fontWeight: 700, color: DC.title }}>{court(s.montant)}</span>}
              </button>
            );
          })}
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 13, color: DC.faint }}>Touche un jour pour voir ses paiements. Montants en FCFA.</p>
        {(repartition.packs.length > 0) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12 }}>
            {([['Par formule', repartition.packs], ['Par moyen', repartition.moyens]] as const).map(([titre, rows]) => (
              <div key={titre} style={{ flex: '1 1 200px' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: DC.muted }}>{titre.toUpperCase()}</div>
                {rows.map(([k, s]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, color: DC.soft, padding: '3px 0' }}>
                    <span>{k} <span style={{ color: DC.faint }}>× {s.n}</span></span><span style={{ color: DC.text }}>{fcfa(s.montant)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </article>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 16, alignItems: 'center' }}>
        {([['payes', 'Payés'], ['attente', 'En attente'], ['echecs', 'Échoués'], ['tous', 'Tous']] as const).map(([f, l]) => (
          <button key={f} type="button" onClick={() => { setFiltre(f); setMontres(PAGE); }} aria-pressed={filtre === f} className="drl-btn" style={chip(filtre === f, accent)}>{l} · {compte[f]}</button>
        ))}
        {jour && (
          <button type="button" onClick={() => setJour(null)} className="drl-btn" style={chip(true, accent)}>
            {Number(jour.slice(8))} {MOIS[Number(jour.slice(5, 7)) - 1]} ✕
          </button>
        )}
      </div>

      {liste.length === 0 ? (
        <p style={{ fontSize: 14, color: DC.muted, marginTop: 12 }}>Aucun paiement ici{jour ? ' ce jour-là' : ''}.</p>
      ) : (
        <ol style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {liste.slice(0, montres).map((p) => {
            const st = STATUT[abandonne(p, now) ? 'abandon' : p.statut] ?? STATUT.autre;
            return (
              <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px', borderRadius: 12, border: `1px solid ${DC.line}`, background: 'rgba(255,255,255,.03)' }}>
                <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                  <div style={{ fontSize: 15, color: DC.title, fontWeight: 700 }}>{p.statut === 'completed' ? fcfa(p.montant) : <span style={{ color: DC.muted }}>{fcfa(p.prix)}</span>} <span style={{ fontWeight: 500, color: DC.soft }}>· {p.pack} ({p.etincelles} ét.)</span></div>
                  <div style={{ fontSize: 13, color: DC.faint }}>{heure(p.payeLe ?? p.at)} · {p.moyen === 'wave' ? 'Wave' : p.moyen === 'paytech' ? 'PayTech' : p.moyen} · client {p.client}{p.toi ? ' (toi)' : ''}</div>
                  {p.anomalie && <div style={{ fontSize: 13, color: '#F09A7A', marginTop: 2 }}>À vérifier : {p.anomalie}</div>}
                </div>
                <span style={{ flex: 'none', fontSize: 13, fontWeight: 700, color: st.couleur, padding: '3px 10px', borderRadius: 999, border: `1px solid ${st.couleur}66` }}>{st.label}</span>
              </li>
            );
          })}
        </ol>
      )}
      {liste.length > montres && (
        <button type="button" onClick={() => setMontres(m => m + PAGE)} className="drl-btn" style={{ ...chip(false, accent), width: '100%', marginTop: 8, minHeight: 44 }}>
          Voir {Math.min(PAGE, liste.length - montres)} de plus ({liste.length - montres} restants)
        </button>
      )}
    </section>
  );
};

export default PaiementsAdmin;
