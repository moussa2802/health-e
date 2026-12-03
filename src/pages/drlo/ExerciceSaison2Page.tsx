/**
 * ExerciceSaison2Page — les 5 exercices de la saison 2 du « Cabinet » (Fallou) :
 *   /exercice/ce-que-je-me-dis (séance 1), /exercice/parts-du-gateau (2), /exercice/ce-qu-on-ne-poste-pas (3),
 *   /exercice/mes-3-petits-pas (4), /exercice/ce-que-j-attends-de-toi (5, pour les parents).
 * Une entrée, des étapes (une réponse, plusieurs, un curseur, des parts, des champs courts), puis la carte propre à chaque
 * exercice, la phrase de la semaine et l'avertissement. Ouverts à tous (choix de Papa Moussa, 2/12/2026), même si la séance
 * ne l'est pas encore pour la personne. Rien n'est envoyé : on peut enregistrer sa carte en image, envoyer l'exercice, ou
 * (séance 5) partager la phrase choisie. Aucun appel à l'IA. Textes : src/data/exercicesSaison2.ts.
 */
import React, { useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Copy, Send, Upload } from 'lucide-react';
import DrLoShell, { DC, usePalette } from '../../components/accueil/DrLoShell';
import { shareResultCard, whatsappTextLink } from '../../utils/shareCard';
import { seanceVideoDeLExercice } from '../../data/seances';
import {
  AUTRE, EXERCICES_S2, NIVEAUX, entendues, fractions, liste, malApresDefiler, nombre, texte, toutSurMoi,
  type EtapeS2, type ExerciceS2, type ReponsesS2,
} from '../../data/exercicesSaison2';
import { useSeanceVisible } from './SeanceVideoVue';

const OR = '#E8B96A';
const CREME = '#FBF5EA';
const GRIS = '#CDBFAE';

/** La couleur de chaque part : « Moi » en ambre, les autres en tons froids (mêmes couleurs dans le dessin et la légende) */
const TONS = ['#3B4A7A', '#6B7BB0', '#2E6B78', '#8A92B8', '#55618F', '#4F8A93'];
const couleurs = (r: ReponsesS2) => { let t = 0; return Object.fromEntries(fractions(r).map(x => [x.nom, x.nom === 'Moi' ? OR : TONS[t++ % TONS.length]])); };

/** Le gâteau, dessiné en SVG */
const Gateau: React.FC<{ r: ReponsesS2 }> = ({ r }) => {
  const fr = fractions(r);
  const R = 70; const C = 80;
  if (!fr.length) return null;
  let a0 = -Math.PI / 2;
  const col = couleurs(r);
  return (
    <svg viewBox="0 0 160 160" width="150" height="150" role="img" aria-label={`Le gâteau : ${fr.map(x => `${x.nom} ${Math.round(x.f * 100)} %`).join(', ')}`}>
      {fr.map(x => {
        const a1 = a0 + x.f * 2 * Math.PI;
        const fill = col[x.nom];
        const d = x.f >= 0.999
          ? `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C - 0.01} ${C - R} Z`
          : `M ${C} ${C} L ${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)} A ${R} ${R} 0 ${x.f > 0.5 ? 1 : 0} 1 ${C + R * Math.cos(a1)} ${C + R * Math.sin(a1)} Z`;
        a0 = a1;
        return <path key={x.nom} d={d} fill={fill} stroke="#0C0B14" strokeWidth={1.5} />;
      })}
    </svg>
  );
};

/** La carte de chaque exercice (ce qui part en image) */
const Carte: React.FC<{ ex: ExerciceS2; r: ReponsesS2 }> = ({ ex, r }) => {
  const p = (t: React.ReactNode, s?: React.CSSProperties) => <p style={{ margin: '12px 0 0', fontSize: 15.5, lineHeight: 1.55, ...s }}>{t}</p>;
  const etiquette = (t: string) => <span style={{ display: 'block', fontSize: 13, fontWeight: 800, letterSpacing: '.08em', color: OR }}>{t}</span>;
  if (ex.id === 'pensee') {
    const maillons: [string, string][] = [
      ['CE QUI S\'EST PASSÉ', texte(r, 'moment')], ['CE QUE JE ME DIS', texte(r, 'phrase')],
      ['CE QUE JE RESSENS', `${liste(r, 'ressens').join(', ') || '…'} · ${nombre(r, 'force')}/10`], ['CE QUE JE FAIS', texte(r, 'fais')],
    ];
    return <>
      {maillons.map(([k, v], i) => (
        <div key={k} style={{ marginTop: i ? 4 : 14 }}>
          {etiquette(k)}
          <span style={{ display: 'block', marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 18, lineHeight: 1.3 }}>{v || '…'}</span>
          {i < 3 && <span aria-hidden="true" style={{ display: 'block', color: OR, fontSize: 16, lineHeight: 1.2, marginTop: 2 }}>↓</span>}
        </div>
      ))}
      {p('Tu viens de faire ce que Fallou a fait : regarder ta pensée au lieu de la croire tout de suite. Elle n\'est ni vraie ni fausse : c\'est une phrase que tu te dis. La prochaine fois qu\'elle arrive, note sa force sur 10 : tu verras qu\'elle bouge.')}
    </>;
  }
  if (ex.id === 'gateau') {
    const morceau = liste(r, 'morceau')[0];
    return <>
      {texte(r, 'pese') && p(<>Ce qui pèse : <strong>{texte(r, 'pese')}</strong></>, { color: GRIS })}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12, flexWrap: 'wrap' }}>
        <Gateau r={r} />
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: 13.5, lineHeight: 1.5, flex: '1 1 140px' }}>
          {fractions(r).map(x => <li key={x.nom} style={{ color: x.nom === 'Moi' ? OR : GRIS, fontWeight: x.nom === 'Moi' ? 800 : 500 }}><span aria-hidden="true" style={{ display: 'inline-block', width: 10, height: 10, marginRight: 6, borderRadius: 3, background: couleurs(r)[x.nom] }} />{x.nom} · {NIVEAUX[(r.parts as Record<string, number>)[x.nom]]?.toLowerCase()}</li>)}
        </ul>
      </div>
      {morceau && p(<>Ton morceau, c'est ta responsabilité : <strong style={{ color: OR }}>{morceau}</strong></>)}
      {p('Le reste, ce n\'est pas ta dette. Tu peux en avoir de la peine, sans le porter seul.')}
      {toutSurMoi(r) && p('Tu as mis presque tout sur toi. C\'est souvent le signe qu\'on porte la culpabilité de quelque chose qui nous dépasse. Refais l\'exercice demain : regarde si les parts bougent.', { color: GRIS })}
    </>;
  }
  if (ex.id === 'vitrine') {
    const derriere = [...new Set([...liste(r, 'moi'), ...liste(r, 'eux')])];
    const col: React.CSSProperties = { flex: '1 1 0', minWidth: 0, padding: 12, borderRadius: 14, border: '1px solid rgba(255,255,255,.14)' };
    return <>
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        <div style={col}>{etiquette('LA VITRINE')}<span style={{ display: 'block', marginTop: 6, fontFamily: 'Fraunces, serif', fontSize: 16, lineHeight: 1.3 }}>{texte(r, 'vois') || '…'}</span></div>
        <div style={{ ...col, background: 'rgba(232,185,106,.08)' }}>{etiquette('L\'ARRIÈRE-BOUTIQUE')}
          <span style={{ display: 'block', marginTop: 6, fontSize: 14.5, lineHeight: 1.45 }}>{derriere.length ? derriere.join(' · ') : 'Ce que personne ne poste.'}</span></div>
      </div>
      {p('Tu compares ton arrière-boutique à leur vitrine. Eux aussi ont une arrière-boutique : tu viens de la remplir pour eux.')}
      {malApresDefiler(r) && p('Tu peux essayer une chose cette semaine : un jour sans faire défiler, et noter comment tu te sens le soir.', { color: GRIS })}
    </>;
  }
  if (ex.id === 'petits-pas') {
    const pas = liste(r, 'pas');
    const dates = Array.isArray(r.pas_dates) ? r.pas_dates as string[] : [];
    const date = (i: number) => { const d = dates[i]; if (!d) return ''; const [y, m, j] = d.split('-'); return y ? ` · avant le ${Number(j)}/${Number(m)}` : ''; };
    const rond: React.CSSProperties = { flex: '1 1 0', minWidth: 0, padding: '12px 10px', borderRadius: 999, textAlign: 'center', fontSize: 13, lineHeight: 1.35 };
    return <>
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <div style={{ ...rond, border: '1px dashed rgba(255,255,255,.25)', color: GRIS }}><strong style={{ display: 'block', fontSize: 13, letterSpacing: '.04em' }}>NE DÉPEND PAS DE MOI</strong>{liste(r, 'pasmoi').join(' · ') || '…'}</div>
        <div style={{ ...rond, border: `1.5px solid ${OR}` }}><strong style={{ display: 'block', fontSize: 13, letterSpacing: '.04em', color: OR }}>DÉPEND DE MOI</strong>{liste(r, 'moi').join(' · ') || '…'}</div>
      </div>
      <div style={{ marginTop: 14 }}>
        {etiquette('MES 3 PETITS PAS')}
        <ol style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 15.5, lineHeight: 1.5 }}>
          {pas.map((x, i) => <li key={i} style={{ marginTop: 4 }}>{x}<span style={{ color: OR }}>{date(i)}</span></li>)}
        </ol>
      </div>
      {p('Trois petits pas ne règlent pas tout. Ils te rappellent que tu n\'es pas seulement ce qui t\'arrive.')}
    </>;
  }
  // attentes
  const enfant = texte(r, 'qui') === 'Je suis l\'enfant';
  return <>
    {etiquette(enfant ? 'LA PHRASE QUE J\'AIMERAIS ENTENDRE' : 'CE QUE JE VEUX TE DIRE')}
    <p style={{ margin: '8px 0 0', fontFamily: 'Fraunces, serif', fontSize: 24, lineHeight: 1.3 }}>{texte(r, 'dire') || '…'}</p>
  </>;
};

/** Une étape : la question et sa façon de répondre */
const Etape: React.FC<{ e: EtapeS2; r: ReponsesS2; set: (cle: string, v: ReponsesS2[string]) => void; suivant: () => void; accent: string }> = ({ e, r, set, suivant, accent }) => {
  const [autreOuvert, setAutreOuvert] = useState(false);
  const [libre, setLibre] = useState('');
  // Les exemples, dans un ordre qui change à chaque ouverture
  const [exs] = useState(() => (e.type === 'champs' ? [...e.exemples].sort(() => Math.random() - 0.5) : []));
  const carte = (on: boolean): React.CSSProperties => ({ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', minHeight: 52, padding: '11px 14px', marginBottom: 8, borderRadius: 16, border: `1px solid ${on ? accent : DC.line}`, background: on ? `${accent}1A` : DC.glass, color: DC.text, fontSize: 16, lineHeight: 1.4, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' });
  const champ: React.CSSProperties = { width: '100%', minHeight: 48, padding: '10px 14px', borderRadius: 14, border: `1px solid ${DC.line}`, background: 'rgba(255,255,255,.04)', color: DC.text, fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' };
  const continuer = (ok: boolean) => <button type="button" disabled={!ok} onClick={suivant} className="drl-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', minHeight: 52, marginTop: 8, borderRadius: 999, border: 0, background: ok ? accent : 'rgba(255,255,255,.1)', color: ok ? '#1C1612' : DC.muted, fontSize: 16, fontWeight: 700, cursor: ok ? 'pointer' : 'default', fontFamily: 'inherit' }}>Continuer <ChevronRight size={18} aria-hidden="true" /></button>;
  const aide = 'aide' in e && e.aide ? <p style={{ margin: '-8px 0 14px', fontSize: 14, color: DC.muted }}>{e.aide}</p> : null;

  if (e.type === 'choix') {
    const v = texte(r, e.cle);
    return <>
      {aide}
      <div role="group" aria-label="Ta réponse">
        {e.options.map(o => <button key={o} type="button" className="drl-btn" style={carte(v === o)} onClick={() => { set(e.cle, o); suivant(); }}>{o}</button>)}
        {e.autre && <button type="button" className="drl-btn" style={carte(autreOuvert)} aria-expanded={autreOuvert} onClick={() => setAutreOuvert(true)}>{AUTRE}…</button>}
      </div>
      {autreOuvert && <>
        <input autoFocus value={libre} maxLength={120} onChange={x => setLibre(x.target.value)} placeholder="Avec tes mots" aria-label="Ta réponse, avec tes mots" style={champ} />
        <div onClickCapture={() => set(e.cle, libre.trim())}>{continuer(!!libre.trim())}</div>
      </>}
    </>;
  }
  if (e.type === 'multi') {
    const v = liste(r, e.cle);
    const autres = v.filter(x => !e.options.includes(x));
    const basculer = (o: string) => set(e.cle, v.includes(o) ? v.filter(x => x !== o) : [...v, o]);
    return <>
      {aide}
      <div role="group" aria-label="Tes réponses">
        {e.options.map(o => {
          const on = v.includes(o);
          return <button key={o} type="button" role="checkbox" aria-checked={on} className="drl-btn" style={carte(on)} onClick={() => basculer(o)}>
            <span aria-hidden="true" style={{ flex: '0 0 auto', width: 22, height: 22, borderRadius: 6, border: `1.5px solid ${on ? accent : DC.line}`, background: on ? accent : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{on && <Check size={15} color="#1C1612" />}</span>{o}
          </button>;
        })}
      </div>
      {e.autre && <input value={autres[0] ?? ''} maxLength={120} onChange={x => set(e.cle, [...v.filter(y => e.options.includes(y)), ...(x.target.value ? [x.target.value] : [])])} placeholder={`${AUTRE} (avec tes mots)`} aria-label={`${AUTRE}, avec tes mots`} style={{ ...champ, marginTop: 2 }} />}
      {e.message && v.length > 0 && <p role="note" style={{ margin: '12px 0 0', padding: '12px 14px', borderRadius: 14, border: `1px solid ${accent}`, fontSize: 15, lineHeight: 1.5, color: DC.text }}>{e.message}</p>}
      {continuer(v.some(x => x.trim()))}
    </>;
  }
  if (e.type === 'curseur') {
    const v = typeof r[e.cle] === 'number' ? r[e.cle] as number : 5;
    return <>
      {aide}
      <p aria-hidden="true" style={{ margin: '4px 0 0', textAlign: 'center', fontFamily: 'Fraunces, serif', fontSize: 44, color: DC.title }}>{v}<span style={{ fontSize: 20, color: DC.muted }}>/10</span></p>
      <input type="range" min={0} max={10} step={1} value={v} onChange={x => set(e.cle, Number(x.target.value))} aria-label="La force, de 0 à 10" style={{ width: '100%', minHeight: 44, accentColor: accent }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: DC.muted }}><span>0</span><span>10</span></div>
      <div onClickCapture={() => { if (typeof r[e.cle] !== 'number') set(e.cle, v); }}>{continuer(true)}</div>
    </>;
  }
  if (e.type === 'niveaux') {
    const v = (r[e.cle] && typeof r[e.cle] === 'object' && !Array.isArray(r[e.cle]) ? r[e.cle] : {}) as Record<string, number>;
    return <>
      {aide}
      {e.items.map(it => (
        <div key={it} role="radiogroup" aria-label={it} style={{ marginBottom: 12 }}>
          <p style={{ margin: '0 0 6px', fontSize: 15.5, fontWeight: 700, color: it === 'Moi' ? accent : DC.text }}>{it}</p>
          <div style={{ display: 'flex', gap: 6 }}>
            {NIVEAUX.map((n, i) => {
              const on = (v[it] ?? 0) === i;
              return <button key={n} type="button" role="radio" aria-checked={on} className="drl-btn" onClick={() => set(e.cle, { ...v, [it]: i })}
                style={{ flex: 1, minHeight: 44, borderRadius: 12, border: `1px solid ${on ? accent : DC.line}`, background: on ? `${accent}26` : DC.glass, color: DC.text, fontSize: 14, fontWeight: on ? 800 : 500, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>{n}</button>;
            })}
          </div>
        </div>
      ))}
      {continuer(Object.values(v).some(x => x > 0))}
    </>;
  }
  // champs
  const v = Array.isArray(r[e.cle]) ? [...r[e.cle] as string[]] : [];
  while (v.length < e.nb) v.push('');
  const dates = Array.isArray(r[`${e.cle}_dates`]) ? [...r[`${e.cle}_dates`] as string[]] : [];
  const mettre = (i: number, t: string) => { const w = [...v]; w[i] = t; set(e.cle, w); };
  const ajouter = (t: string) => { const i = v.findIndex(x => !x.trim()); mettre(i >= 0 ? i : e.nb - 1, t); };
  return <>
    {aide}
    {v.map((x, i) => (
      <div key={i} style={{ marginBottom: 10 }}>
        <input value={x} maxLength={140} onChange={y => mettre(i, y.target.value)} placeholder={e.nb > 1 ? `Petit pas ${i + 1}` : 'Avec tes mots'} aria-label={e.nb > 1 ? `Petit pas ${i + 1}` : e.question} style={champ} />
        {e.dates && <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 14, color: DC.soft }}>Je le fais avant le
          <input type="date" value={dates[i] ?? ''} onChange={y => { const d = [...dates]; d[i] = y.target.value; set(`${e.cle}_dates`, d); }} style={{ ...champ, width: 'auto', minHeight: 44, padding: '6px 10px', colorScheme: 'dark' }} /></label>}
      </div>
    ))}
    {exs.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '4px 0 8px' }}>
      {exs.map(t => <button key={t} type="button" className="drl-btn" onClick={() => ajouter(t)} disabled={v.includes(t)}
        style={{ minHeight: 40, padding: '8px 12px', borderRadius: 999, border: `1px dashed ${DC.line}`, background: 'transparent', color: v.includes(t) ? DC.muted : DC.soft, fontSize: 14, lineHeight: 1.3, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' }}>+ {t}</button>)}
    </div>}
    {e.message && <p role="note" style={{ margin: '8px 0 0', padding: '12px 14px', borderRadius: 14, border: `1px solid ${accent}`, fontSize: 15, lineHeight: 1.5, color: DC.text }}>{e.message}</p>}
    {continuer(!!e.facultatif || v.some(x => x.trim()))}
  </>;
};

const ExerciceSaison2Page: React.FC<{ quel: ExerciceS2['id'] }> = ({ quel }) => {
  const ex = EXERCICES_S2[quel];
  const palette = usePalette();
  const seance = seanceVideoDeLExercice(ex.lien);
  const visible = useSeanceVisible(!!seance?.publique);
  const [etape, setEtape] = useState(-1); // -1 : entrée ; 0..n-1 : les étapes ; n : la carte
  const [r, setR] = useState<ReponsesS2>({});
  const [copie, setCopie] = useState(false);
  const carte = useRef<HTMLDivElement | null>(null);

  const retour = seance ? { to: `/cas-du-soir/seance/${seance.id}`, label: seance.titre } : { to: '/cas-du-soir', label: 'Le cas du soir' };
  if (!seance) return <Navigate to="/cas-du-soir" replace />;
  if (visible === null) return <DrLoShell narrow backDirect back={retour} palette={palette}><p style={{ marginTop: 60, textAlign: 'center', color: DC.muted }}>Un instant…</p></DrLoShell>;
  if (!visible) return <Navigate to="/" replace />;

  const etapes = ex.etapes(r);
  const fini = etape >= etapes.length;
  const haut = () => window.scrollTo({ top: 0 });
  const set = (cle: string, v: ReponsesS2[string]) => setR(x => ({ ...x, [cle]: v }));
  const suivant = () => { setEtape(e => e + 1); haut(); };
  const recommencer = () => { setR({}); setCopie(false); setEtape(0); haut(); };
  const parents = ex.id === 'attentes';
  const enfant = parents && texte(r, 'qui') === 'Je suis l\'enfant';
  const phrase = texte(r, 'dire').replace(/^« | »$/g, '');

  const kicker = <p style={{ margin: '18px 0 0', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LE CABINET · SAISON 2 · EXERCICE{!seance.publique && ' · visible par toi seulement'}</p>;
  const bouton: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', minHeight: 52, padding: '0 18px', borderRadius: 999, border: 0, background: palette.accent, color: '#1C1612', fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' };
  const secondaire: React.CSSProperties = { ...bouton, minHeight: 48, marginTop: 10, background: 'transparent', border: `1px solid ${DC.line}`, color: DC.text, fontSize: 15, fontWeight: 600 };
  const avertir = <>{ex.avertissement} <Link to="/boite-a-questions" style={{ color: DC.soft, textDecoration: 'underline' }}>Écrire à Dr Lô dans la boîte, sans ton nom</Link></>;

  if (etape < 0) return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}
      <h1 style={{ margin: '6px 0 6px', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.12, color: DC.title }}>{seance.exercice.titre}</h1>
      <p style={{ margin: '0 0 12px', fontSize: 14.5, lineHeight: 1.5, color: DC.soft }}>{ex.sousTitre}</p>
      <p style={{ margin: '0 0 20px', fontSize: 16, lineHeight: 1.55, color: DC.text }}>{ex.intro}</p>
      <button type="button" onClick={() => { setEtape(0); haut(); }} className="drl-btn" style={bouton}>Commencer</button>
      <p style={{ margin: '14px 0 24px', fontSize: 13, lineHeight: 1.5, color: DC.muted }}>Sans compte. Personnages inventés dans la séance ; tes réponses restent sur ton téléphone.</p>
    </DrLoShell>
  );

  if (!fini) {
    const e = etapes[etape];
    return (
      <DrLoShell narrow backDirect back={retour} palette={palette}>
        {kicker}
        <div role="progressbar" aria-label="Avancement" aria-valuemin={1} aria-valuemax={etapes.length} aria-valuenow={etape + 1} style={{ display: 'flex', gap: 6, margin: '12px 0 4px' }}>
          {etapes.map((_, i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= etape ? palette.accent : 'rgba(255,255,255,.12)' }} />)}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: DC.muted }}>Étape {etape + 1} sur {etapes.length}</p>
        <h1 style={{ margin: '8px 0 16px', fontFamily: 'Fraunces, serif', fontSize: 24, lineHeight: 1.25, color: DC.title }}>{e.question}</h1>
        <Etape key={`${ex.id}-${etape}`} e={e} r={r} set={set} suivant={suivant} accent={palette.accent} />
        {etape > 0 && (
          <button type="button" onClick={() => { setEtape(x => x - 1); haut(); }} className="drl-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 6, padding: '0 6px', border: 0, background: 'transparent', color: DC.soft, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>
            <ChevronLeft size={16} aria-hidden="true" /> Étape précédente
          </button>
        )}
      </DrLoShell>
    );
  }

  const envoyerExercice = async () => {
    const url = `${window.location.origin}${ex.lien}`;
    if (navigator.share) { try { await navigator.share({ text: ex.partage.texte, url }); return; } catch { return; } }
    window.open(whatsappTextLink(`${ex.partage.texte} ${url}`), '_blank', 'noopener');
  };
  const envoyerPhrase = async () => {
    const t = `${phrase}`;
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch { return; } }
    window.open(whatsappTextLink(t), '_blank', 'noopener');
  };
  const copier = async () => { try { await navigator.clipboard.writeText(phrase); setCopie(true); } catch { /* pas de presse-papiers */ } };
  const enregistrer = async () => { if (carte.current) { try { await shareResultCard(carte.current, ex.partage.fichier); } catch { /* annulé */ } } };
  const force = nombre(r, 'force');
  const ce = entendues(r);

  return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}
      <h1 style={{ margin: '6px 0 14px', fontFamily: 'Fraunces, serif', fontSize: 26, lineHeight: 1.15, color: DC.title }}>{parents ? (enfant ? 'Ta phrase' : 'Votre phrase') : 'Ta carte'}</h1>

      <div ref={carte} style={{ padding: 20, borderRadius: 22, background: 'linear-gradient(160deg, #1B2340 0%, #121528 55%, #0C0B14 100%)', border: '1px solid rgba(255,255,255,.12)', color: CREME }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.1em', color: OR }}>{ex.entete}</p>
        <Carte ex={ex} r={r} />
        <p style={{ margin: '16px 0 0', fontSize: 13, color: '#9C93A8' }}>Le cabinet · health-e.sn</p>
      </div>

      {ex.id === 'pensee' && force >= 9 && (
        <p role="note" style={{ margin: '14px 0 0', padding: '12px 14px', borderRadius: 14, border: `1px solid ${palette.accent}`, fontSize: 15, lineHeight: 1.5, color: DC.text }}>
          Une pensée à 9 ou 10, c'est lourd à porter seul. Tu peux en parler à quelqu'un de confiance, ou à Dr Lô, sans ton nom, dans <Link to="/boite-a-questions" style={{ color: palette.accent }}>la boîte</Link>.
        </p>
      )}

      {parents && !enfant && ce.length > 0 && (
        <div style={{ marginTop: 16, padding: 16, borderRadius: 18, border: `1px solid ${DC.line}`, background: DC.glass }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>CE QUE VOTRE ENFANT PEUT ENTENDRE</p>
          {ce.map(x => (
            <p key={x.phrase} style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.text }}>
              Vous dites {x.phrase} sans doute par amour. Votre enfant peut l'entendre comme : <strong>{x.entend}</strong>
            </p>
          ))}
        </div>
      )}
      {parents && !enfant && liste(r, 'recu').length > 0 && (
        <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>On vous disait : « {liste(r, 'recu')[0]} ». Souvent, on transmet ce qu'on a reçu. Vous pouvez être celui ou celle qui arrête.</p>
      )}

      <div style={{ marginTop: 16, padding: 16, borderRadius: 18, border: `1px solid ${DC.line}`, background: DC.glass }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LA PHRASE DE LA SEMAINE</p>
        <p style={{ margin: '6px 0 0', fontFamily: 'Fraunces, serif', fontSize: 18, lineHeight: 1.4, color: DC.title }}>{ex.phraseSemaine}</p>
      </div>

      {parents && phrase && <>
        <button type="button" onClick={envoyerPhrase} className="drl-btn" style={{ ...bouton, marginTop: 16 }}><Send size={18} aria-hidden="true" /> {enfant ? 'Envoyer cette phrase à un parent' : 'Envoyer cette phrase à mon enfant'}</button>
        <button type="button" onClick={copier} className="drl-btn" style={secondaire}>{copie ? <><Check size={18} aria-hidden="true" /> Copiée</> : <><Copy size={18} aria-hidden="true" /> Copier la phrase</>}</button>
      </>}
      <button type="button" onClick={enregistrer} className="drl-btn" style={parents ? secondaire : { ...bouton, marginTop: 16 }}><Upload size={18} aria-hidden="true" /> Enregistrer ma carte en image</button>
      <button type="button" onClick={envoyerExercice} className="drl-btn" style={secondaire}><Send size={18} aria-hidden="true" /> Envoyer l'exercice à quelqu'un</button>

      <p style={{ margin: '18px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.text }}>{ex.commentaire}</p>
      <Link to={retour.to} className="drl-btn" style={secondaire}>Revoir la séance « {seance.titre} »</Link>
      <button type="button" onClick={recommencer} className="drl-btn" style={{ ...secondaire, border: 0, color: DC.soft }}>Refaire l'exercice</button>

      <p style={{ margin: '16px 0 24px', fontSize: 13, lineHeight: 1.5, color: DC.muted }}>{avertir}</p>
    </DrLoShell>
  );
};

export default ExerciceSaison2Page;
