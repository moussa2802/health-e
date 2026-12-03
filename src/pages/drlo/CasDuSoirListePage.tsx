/**
 * CasDuSoirListePage — /cas-du-soir : la vitrine des cas, en affiches (deux colonnes) pour les voir tous d'un coup d'œil.
 * Chaque affiche : la couverture, le rayon (santé mentale / sexuelle, 18+), l'état en un mot (Ouvert, la date, Terminé), le titre,
 * l'accroche et le nombre d'épisodes. Les cas ouverts d'abord, puis ceux à venir (le plus proche en premier), puis les terminés.
 * « Débloquer tout de suite » est dans la fiche du cas.
 * Masquée tant que le serveur ne la dit pas visible (aujourd'hui : le propriétaire seulement). Aucun appel à l'IA.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import DrLoShell, { DC, usePalette } from '../../components/accueil/DrLoShell';
import { Maj, PiedCas } from '../../components/casdusoir/CdsParts';
import { IMAGES } from '../../config/images';
import { getListe, quandLabel, setHistoire } from '../../services/casDuSoirService';
import { SEANCES_VIDEO, saisonDe } from '../../data/seances';
import { choisirUne } from '../../data/alaune';
import { getReglages, VIDES, type Reglages } from '../../services/reglagesService';
import ReglagesRubrique from '../../components/casdusoir/ReglagesRubrique';
import ChainesBientot, { useChainesVitrine } from '../../components/casdusoir/ChainesBientot';
import CabinetSaison from '../../components/casdusoir/CabinetSaison';

type Liste = Awaited<ReturnType<typeof getListe>>;

export const statutLabel = (statut: string, parus: number, total: number, ouverture?: number | null) =>
  statut === 'termine' ? 'Terminé' : statut === 'bientot' ? (ouverture ? `Bientôt · ${Maj(quandLabel(ouverture))}` : 'Bientôt') : `Épisode ${parus} sur ${total}`;

type Onglet = 'tous' | 'mentale' | 'sexuelle';
const ONGLETS: { id: Onglet; label: string }[] = [{ id: 'tous', label: 'Tout' }, { id: 'mentale', label: 'Santé mentale' }, { id: 'sexuelle', label: 'Santé sexuelle' }];
const ONGLET_KEY = 'cds_onglet';
const lireOnglet = (): Onglet => { try { const v = sessionStorage.getItem(ONGLET_KEY); return v === 'mentale' || v === 'sexuelle' ? v : 'tous'; } catch { return 'tous'; } };

type Partie = 'cabinet' | 'cas' | 'chaines';
const PARTIE_KEY = 'cds_partie';
const lirePartie = (): string | null => {
  try { return new URLSearchParams(window.location.search).get('partie') || sessionStorage.getItem(PARTIE_KEY); } catch { return null; }
};
const RANG: Record<string, number> = { en_cours: 0, bientot: 1, termine: 2 };
type Histoire = NonNullable<Liste['histoires']>[number];
const rang = (h: Histoire) => RANG[h.statut] * 1e15 + (h.statut === 'bientot' ? (h.ouverture ?? 9e14) : 0);

/** Les rayons d'un cas : un seul, ou les deux quand il touche santé mentale ET santé sexuelle. */
const rayonsDe = (h: Histoire): ('mentale' | 'sexuelle')[] => {
  const un = h.categorie ?? 'mentale';
  return h.categorieAussi && h.categorieAussi !== un ? [un, h.categorieAussi] : [un];
};

/** Une affiche : toute la carte est un lien vers le cas. */
const Affiche: React.FC<{ h: Histoire; accent: string }> = ({ h, accent }) => {
  const rayons = rayonsDe(h);
  const etat = h.statut === 'termine' ? 'Terminé' : h.statut === 'bientot' ? (h.ouverture ? Maj(quandLabel(h.ouverture)) : 'Bientôt') : 'Ouvert';
  const ouvert = h.statut === 'en_cours';
  return (
    <Link to={`/cas-du-soir/${h.id}`} className="drl-btn" aria-label={`${h.titre}, ${etat}`}
      style={{ position: 'relative', display: 'block', aspectRatio: '3 / 4.2', borderRadius: 16, overflow: 'hidden', background: '#000', textDecoration: 'none', color: DC.title, minWidth: 0, border: `1px solid ${DC.line}` }}>
      <img src={h.image || IMAGES.casDuSoir} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,6,3,.55) 0, rgba(10,6,3,0) 30%, rgba(10,6,3,.2) 45%, rgba(10,6,3,.94) 100%)' }} />
      <span style={{ position: 'absolute', inset: 0, padding: 9, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {rayons.map(r => (
            <span key={r} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 700, letterSpacing: '.03em', borderRadius: 99, padding: '4px 8px', background: 'rgba(19,13,8,.68)', color: r === 'sexuelle' ? DC.intime : DC.sage }}>
              <i aria-hidden="true" style={{ width: 5, height: 5, borderRadius: '50%', background: r === 'sexuelle' ? DC.intime : DC.sage, display: 'inline-block' }} />{r === 'sexuelle' ? 'SANTÉ SEXUELLE' : 'SANTÉ MENTALE'}
            </span>
          ))}
          {h.adultes && <span style={{ fontSize: 10, fontWeight: 700, borderRadius: 99, padding: '4px 8px', background: 'rgba(19,13,8,.68)', color: DC.soft }}>18+</span>}
        </span>
        <span style={{ display: 'block' }}>
          <span style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, borderRadius: 99, padding: '4px 8px', marginBottom: 6, background: ouvert ? accent : 'rgba(19,13,8,.68)', color: ouvert ? '#1C1612' : DC.soft }}>{etat}</span>
          <span style={{ display: 'block', fontFamily: 'Fraunces, serif', fontSize: 16, lineHeight: 1.12, fontWeight: 600, textWrap: 'balance' as React.CSSProperties['textWrap'] }}>{h.titre}</span>
          <span style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginTop: 4, fontSize: 11, lineHeight: 1.35, color: DC.soft }}>{h.accroche}</span>
          <span style={{ display: 'block', marginTop: 6, fontSize: 10.5, color: DC.soft }}>
            {h.total} épisodes · {h.minutes} min
          </span>
        </span>
      </span>
    </Link>
  );
};

const CasDuSoirListePage: React.FC = () => {
  const palette = usePalette();
  const vitrine = useChainesVitrine();
  const [partieVoulue, setPartieVoulue] = useState<string | null>(lirePartie);
  const [liste, setListe] = useState<Liste | null>(null);
  const [reglages, setReglages] = useState<Reglages>(VIDES);
  const [onglet, setOnglet] = useState<Onglet>(lireOnglet);
  const barre = useRef<HTMLDivElement | null>(null);
  const choisir = (o: Onglet) => { setOnglet(o); try { sessionStorage.setItem(ONGLET_KEY, o); } catch { /* pas grave */ } };
  // Flèches gauche / droite : on passe d'un onglet à l'autre (clavier et lecteurs d'écran)
  const touche = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = ONGLETS.findIndex(o => o.id === onglet); const n = ONGLETS[(i + (e.key === 'ArrowRight' ? 1 : ONGLETS.length - 1)) % ONGLETS.length];
    choisir(n.id); window.setTimeout(() => barre.current?.querySelector<HTMLElement>(`[data-onglet="${n.id}"]`)?.focus(), 0); e.preventDefault();
  };
  const charger = () => Promise.all([
    getListe().then(setListe).catch(() => setListe({ visible: false })),
    getReglages().then(setReglages).catch(() => setReglages(VIDES)),
  ]);
  useEffect(() => { setHistoire(null); void charger(); }, []);

  if (!liste) return <DrLoShell narrow backDirect back={{ to: '/', label: 'Retour à l\'accueil' }} palette={palette}><p style={{ marginTop: 60, textAlign: 'center', color: DC.muted }}>Un instant…</p></DrLoShell>;
  if (!liste.visible || !liste.histoires) return <Navigate to="/" replace />;
  const hs = liste.histoires;
  const nb = (o: Onglet) => (o === 'tous' ? hs.length : hs.filter(h => rayonsDe(h).includes(o)).length);
  const affiches = hs.filter(h => onglet === 'tous' || rayonsDe(h).includes(onglet));
  const chaines = vitrine;
  // Visibilité d'une séance : le réglage (sans déploiement), sinon le code ; le propriétaire voit tout
  const cabinet = SEANCES_VIDEO.filter(x => (reglages.seances[x.id]?.publique ?? x.publique) || liste.proprio).sort((a, b) => saisonDe(b) - saisonDe(a) || b.n - a.n);
  // À la une : celle choisie par Dr Lô (réglage), sinon la dernière sortie (séance, cas ou chaîne)
  const sorties = Object.fromEntries(Object.entries(reglages.seances).map(([id, r]) => [id, r.sortie]));
  const une = choisirUne({ seances: cabinet, cas: hs, chaines, sorties, force: reglages.une });
  const uneVue = (() => {
    if (!une) return null;
    if (une.kind === 'seance') { const x = cabinet.find(y => y.id === une.id)!; return { image: x.affiche, kicker: `LE CABINET · ${saisonDe(x) > 1 ? `SAISON ${saisonDe(x)} · ` : ''}SÉANCE ${x.n}`, titre: x.titre, texte: x.accroche, to: `/cas-du-soir/seance/${x.id}`, partie: 'cabinet' as Partie }; }
    if (une.kind === 'cas') { const h = hs.find(y => y.id === une.id)!; return { image: h.image || IMAGES.casDuSoir, kicker: `LE CAS DU SOIR · ${statutLabel(h.statut, h.parus, h.total, h.ouverture).toUpperCase()}${h.adultes ? ' · 18+' : ''}`, titre: h.titre, texte: h.accroche, to: `/cas-du-soir/${h.id}`, partie: 'cas' as Partie }; }
    const c = chaines.find(y => y.id === une.id)!;
    return { image: c.imageUrl, kicker: 'LES CHAÎNES · BIENTÔT', titre: c.name, texte: c.description, to: null, partie: 'chaines' as Partie };
  })();
  const parties: { id: Partie; label: string; sous: string }[] = [
    ...(cabinet.length ? [{ id: 'cabinet' as Partie, label: 'Le cabinet', sous: `${cabinet.length} séance${cabinet.length > 1 ? 's' : ''}` }] : []),
    { id: 'cas', label: 'Cas du soir', sous: `${hs.length} histoire${hs.length > 1 ? 's' : ''}` },
    ...(chaines.length ? [{ id: 'chaines' as Partie, label: 'Chaînes', sous: 'bientôt' }] : []),
  ];
  // La partie ouverte : celle demandée (?partie=), sinon la dernière choisie, sinon le cabinet s'il a une séance
  const partie: Partie = parties.some(x => x.id === partieVoulue) ? (partieVoulue as Partie) : parties[0].id;
  const choisirP = (x: Partie) => { setPartieVoulue(x); try { sessionStorage.setItem(PARTIE_KEY, x); } catch { /* pas grave */ } };
  const toucheP = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const k = parties.findIndex(x => x.id === partie); const n = parties[(k + (e.key === 'ArrowRight' ? 1 : parties.length - 1)) % parties.length];
    choisirP(n.id); window.setTimeout(() => document.querySelector<HTMLElement>(`[data-partie="${n.id}"]`)?.focus(), 0); e.preventDefault();
  };
  const chip = (actif: boolean): React.CSSProperties => ({ minHeight: 44, padding: '0 16px', borderRadius: 999, cursor: 'pointer', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', fontFamily: 'inherit', border: `1px solid ${actif ? palette.accent : DC.line}`, background: actif ? palette.accent : 'transparent', color: actif ? '#1C1612' : DC.text });

  return (
    <DrLoShell narrow backDirect back={{ to: '/', label: 'Retour à l\'accueil' }} palette={palette}>
      <h1 style={{ margin: '18px 0 0', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.15, color: DC.title }}>{cabinet.length > 0 ? 'Le cas du soir et le cabinet' : 'Le cas du soir'}</h1>
      {/* À LA UNE (30/11) : au-dessus des onglets, la dernière sortie ou celle choisie par Dr Lô (réglage sans déploiement) */}
      {uneVue && (() => {
        const style: React.CSSProperties = { position: 'relative', display: 'block', width: '100%', height: 230, margin: '14px 0 0', padding: 0, borderRadius: 20, overflow: 'hidden', border: `1.5px solid ${palette.accent}`, background: '#000', textDecoration: 'none', color: DC.title, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' };
        const contenu = (
          <>
            {uneVue.image && <img src={uneVue.image} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 25%' }} />}
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,6,3,.05) 30%, rgba(10,6,3,.9))' }} />
            <span style={{ position: 'absolute', top: 12, left: 12, padding: '4px 10px', borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 13, fontWeight: 800, letterSpacing: '.04em' }}>À LA UNE</span>
            <span style={{ position: 'absolute', left: 14, right: 14, bottom: 14, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '.05em', color: palette.accent }}>{uneVue.kicker}</span>
              <span style={{ marginTop: 3, fontFamily: 'Fraunces, serif', fontSize: 25, lineHeight: 1.12, fontWeight: 600 }}>{uneVue.titre}</span>
              {uneVue.texte && <span style={{ marginTop: 4, fontSize: 14, lineHeight: 1.4, color: DC.text, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{uneVue.texte}</span>}
              <span style={{ marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 14, fontWeight: 700 }}>{uneVue.to ? (uneVue.partie === 'cabinet' ? 'Regarder' : 'Lire') : 'Voir'} <ChevronRight size={16} aria-hidden="true" /></span>
            </span>
          </>
        );
        return uneVue.to
          ? <Link to={uneVue.to} className="drl-btn" aria-label={`À la une : ${uneVue.titre}`} style={style}>{contenu}</Link>
          : <button type="button" onClick={() => choisirP('chaines')} className="drl-btn" aria-label={`À la une : ${uneVue.titre}, bientôt`} style={style}>{contenu}</button>;
      })()}
      {liste.proprio && (
        <div style={{ marginTop: 12 }}>
          <ReglagesRubrique reglages={reglages} accent={palette.accent} onSaved={() => { void charger(); }}
            seances={[...SEANCES_VIDEO].sort((a, b) => saisonDe(a) - saisonDe(b) || a.n - b.n)} cas={hs.map(h => ({ id: h.id, titre: h.titre, cache: h.cache, depart: h.depart, heure: h.heure }))} chaines={chaines.map(c => ({ id: c.id, name: c.name }))} />
        </div>
      )}
      {/* Trois rendez-vous, trois onglets (29/11) : chacun n'affiche que sa partie, plus de long défilement */}
      {parties.length > 1 && (
        <div role="tablist" aria-label="Choisir une partie" onKeyDown={toucheP}
          style={{ display: 'grid', gridTemplateColumns: `repeat(${parties.length}, minmax(0, 1fr))`, gap: 4, margin: '14px 0 0', padding: 4, borderRadius: 16, background: 'rgba(255,255,255,.05)', border: `1px solid ${DC.line}` }}>
          {parties.map(x => {
            const on = partie === x.id;
            return (
              <button key={x.id} type="button" role="tab" id={`partie-${x.id}`} data-partie={x.id} aria-selected={on} aria-controls="partie-panneau" tabIndex={on ? 0 : -1}
                onClick={() => choisirP(x.id)} className="drl-btn"
                style={{ minHeight: 52, padding: '4px 6px', borderRadius: 12, border: 0, cursor: 'pointer', fontFamily: 'inherit', background: on ? palette.accent : 'transparent', color: on ? '#1C1612' : DC.text, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                <span style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.15 }}>{x.label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, opacity: on ? 0.8 : 0.6 }}>{x.sous}</span>
              </button>
            );
          })}
        </div>
      )}
      <div role={parties.length > 1 ? 'tabpanel' : undefined} id="partie-panneau" aria-labelledby={parties.length > 1 ? `partie-${partie}` : undefined} style={{ marginTop: 16 }}>

      {/* LE CABINET (proposition 2, 30/11) : ta prochaine séance en haut, puis la saison dans l'ordre, chaque séance avec son état pour toi */}
      {partie === 'cabinet' && cabinet.length > 0 && <CabinetSaison seances={cabinet} accent={palette.accent} />}

      {/* LES CAS DU SOIR : les rayons (santé mentale, santé sexuelle) puis les affiches */}
      {partie === 'cas' && (
        <>
          <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>Une histoire en plusieurs épisodes, un par soir. À la fin de chacun, tu votes : qu'aurais-tu fait ?</p>
          <div ref={barre} role="tablist" aria-label="Choisir une catégorie" onKeyDown={touche} style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 0 12px', scrollbarWidth: 'none' }}>
            {ONGLETS.map(o => (
              <button key={o.id} type="button" role="tab" id={`onglet-${o.id}`} data-onglet={o.id} aria-selected={onglet === o.id} aria-controls="cas-panneau" tabIndex={onglet === o.id ? 0 : -1}
                onClick={() => choisir(o.id)} className="drl-btn" style={chip(onglet === o.id)}>{o.label} ({nb(o.id)})</button>
            ))}
          </div>
          <div role="tabpanel" id="cas-panneau" aria-labelledby={`onglet-${onglet}`}>
          {affiches.length === 0 ? (
            <p style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>Pas encore de cas dans cette catégorie.</p>
          ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {[...affiches].sort((a, b) => rang(a) - rang(b)).map(h => <Affiche key={h.id} h={h} accent={palette.accent} />)}
          </div>
          )}
          </div>
        </>
      )}

      {/* LES CHAÎNES : visibles, avec le titre de leurs épisodes, mais fermées pour l'instant (rien à ouvrir ni à acheter) */}
      {partie === 'chaines' && chaines.length > 0 && (
        <>
          <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>Des épisodes à écouter, sur un thème, à ton rythme. Elles ouvrent bientôt : voici déjà ce qui t'attend.</p>
          <ChainesBientot items={chaines} accent={palette.accent} />
        </>
      )}
      </div>
      {partie === 'cas' && <PiedCas avertissement={hs[0]?.avertissement} />}
    </DrLoShell>
  );
};

export default CasDuSoirListePage;
