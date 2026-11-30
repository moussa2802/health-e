/**
 * CasDuSoirListePage — /cas-du-soir : la vitrine des cas, en affiches (deux colonnes) pour les voir tous d'un coup d'œil.
 * Chaque affiche : la couverture, le rayon (santé mentale / sexuelle, 18+), l'état en un mot (Ouvert, la date, Terminé), le titre,
 * l'accroche et le nombre d'épisodes. Les cas ouverts d'abord, puis ceux à venir (le plus proche en premier), puis les terminés.
 * « Débloquer tout de suite » est dans la fiche du cas.
 * Masquée tant que le serveur ne la dit pas visible (aujourd'hui : le propriétaire seulement). Aucun appel à l'IA.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import DrLoShell, { DC, usePalette } from '../../components/accueil/DrLoShell';
import { Maj, PiedCas } from '../../components/casdusoir/CdsParts';
import { IMAGES } from '../../config/images';
import { getListe, quandLabel, setHistoire } from '../../services/casDuSoirService';
import { SEANCES, SEANCES_PUBLIC, SEANCES_VIDEO } from '../../data/seances';
import ChainesBientot, { useChainesVitrine } from '../../components/casdusoir/ChainesBientot';
import { choisirUne } from '../../data/alaune';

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
  const [onglet, setOnglet] = useState<Onglet>(lireOnglet);
  const barre = useRef<HTMLDivElement | null>(null);
  const choisir = (o: Onglet) => { setOnglet(o); try { sessionStorage.setItem(ONGLET_KEY, o); } catch { /* pas grave */ } };
  // Flèches gauche / droite : on passe d'un onglet à l'autre (clavier et lecteurs d'écran)
  const touche = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = ONGLETS.findIndex(o => o.id === onglet); const n = ONGLETS[(i + (e.key === 'ArrowRight' ? 1 : ONGLETS.length - 1)) % ONGLETS.length];
    choisir(n.id); window.setTimeout(() => barre.current?.querySelector<HTMLElement>(`[data-onglet="${n.id}"]`)?.focus(), 0); e.preventDefault();
  };
  const charger = () => getListe().then(setListe).catch(() => setListe({ visible: false }));
  useEffect(() => { setHistoire(null); void charger(); }, []);

  if (!liste) return <DrLoShell narrow backDirect back={{ to: '/', label: 'Retour à l\'accueil' }} palette={palette}><p style={{ marginTop: 60, textAlign: 'center', color: DC.muted }}>Un instant…</p></DrLoShell>;
  if (!liste.visible || !liste.histoires) return <Navigate to="/" replace />;
  const hs = liste.histoires;
  const nb = (o: Onglet) => (o === 'tous' ? hs.length : hs.filter(h => rayonsDe(h).includes(o)).length);
  const affiches = hs.filter(h => onglet === 'tous' || rayonsDe(h).includes(onglet));
  const chaines = vitrine;
  const cabinet = SEANCES_VIDEO.filter(x => x.publique || liste.proprio).sort((a, b) => b.n - a.n);
  const parties: { id: Partie; label: string; sous: string }[] = [
    ...(cabinet.length ? [{ id: 'cabinet' as Partie, label: 'Le cabinet', sous: `${cabinet.length} séance${cabinet.length > 1 ? 's' : ''}` }] : []),
    { id: 'cas', label: 'Cas du soir', sous: `${hs.length} histoire${hs.length > 1 ? 's' : ''}` },
    ...(chaines.length ? [{ id: 'chaines' as Partie, label: 'Chaînes', sous: 'bientôt' }] : []),
  ];
  // À la une : ce qui a été publié en dernier, quelle que soit la partie
  const une = choisirUne({ seances: cabinet, cas: hs, chaines });
  const uneVue = (() => {
    if (!une) return null;
    if (une.kind === 'seance') { const x = cabinet.find(y => y.id === une.id)!; return { image: x.affiche, kicker: `LE CABINET · SÉANCE ${x.n}`, titre: x.titre, texte: x.accroche, bouton: 'Regarder', to: `/cas-du-soir/seance/${x.id}` }; }
    if (une.kind === 'cas') { const h = hs.find(y => y.id === une.id)!; return { image: h.image || IMAGES.casDuSoir, kicker: `CAS DU SOIR · ÉPISODE ${h.parus} SUR ${h.total}`, titre: h.titre, texte: h.accroche, bouton: 'Lire', to: `/cas-du-soir/${h.id}` }; }
    const c = chaines.find(y => y.id === une.id)!;
    return { image: c.imageUrl, kicker: `CHAÎNE · ${c.episodes.length} ÉPISODE${c.episodes.length > 1 ? 'S' : ''} · BIENTÔT`, titre: c.name, texte: c.description, bouton: 'Voir', to: null };
  })();
  // La partie ouverte : celle demandée (?partie=), sinon la dernière choisie, sinon le cabinet s'il a une séance
  const partie: Partie = parties.some(x => x.id === partieVoulue) ? (partieVoulue as Partie) : parties[0].id;
  const choisirP = (x: Partie) => { setPartieVoulue(x); try { sessionStorage.setItem(PARTIE_KEY, x); } catch { /* pas grave */ } };
  const toucheP = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const k = parties.findIndex(x => x.id === partie); const n = parties[(k + (e.key === 'ArrowRight' ? 1 : parties.length - 1)) % parties.length];
    choisirP(n.id); window.setTimeout(() => document.querySelector<HTMLElement>(`[data-partie="${n.id}"]`)?.focus(), 0); e.preventDefault();
  };
  const seances = SEANCES.filter(x => onglet === 'tous' || x.categorie === onglet);
  const chip = (actif: boolean): React.CSSProperties => ({ minHeight: 44, padding: '0 16px', borderRadius: 999, cursor: 'pointer', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', fontFamily: 'inherit', border: `1px solid ${actif ? palette.accent : DC.line}`, background: actif ? palette.accent : 'transparent', color: actif ? '#1C1612' : DC.text });

  return (
    <DrLoShell narrow backDirect back={{ to: '/', label: 'Retour à l\'accueil' }} palette={palette}>
      <h1 style={{ margin: '18px 0 0', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.15, color: DC.title }}>{cabinet.length > 0 ? 'Le cas du soir et le cabinet' : 'Le cas du soir'}</h1>
      {/* À la une : une seule carte, la dernière publication (séance, cas ou chaîne) */}
      {uneVue && (() => {
        const contenu = (
          <>
            <span aria-hidden="true" style={{ flex: '0 0 92px', height: 120, borderRadius: 12, background: uneVue.image ? `center / cover url(${uneVue.image})` : `linear-gradient(135deg, ${palette.accent}55, rgba(28,20,13,.6))` }} />
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <span style={{ alignSelf: 'flex-start', padding: '2px 8px', borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 13, fontWeight: 700 }}>À la une</span>
              <span style={{ marginTop: 6, fontSize: 13, fontWeight: 700, letterSpacing: '.04em', color: palette.accent }}>{uneVue.kicker}</span>
              <span style={{ marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 19, lineHeight: 1.15, fontWeight: 600, color: DC.title, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{uneVue.titre}</span>
              <span style={{ marginTop: 'auto', paddingTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 14, fontWeight: 700, color: DC.text }}>{uneVue.bouton} <ChevronRight size={16} aria-hidden="true" /></span>
            </span>
          </>
        );
        const style: React.CSSProperties = { display: 'flex', gap: 12, width: '100%', margin: '14px 0 0', padding: 10, borderRadius: 18, border: `1px solid ${palette.accent}88`, background: `radial-gradient(80% 90% at 100% 0%, ${palette.accent}22, transparent 70%), ${DC.glass}`, textDecoration: 'none', color: DC.title, textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' };
        return uneVue.to
          ? <Link to={uneVue.to} className="drl-btn" aria-label={`À la une : ${uneVue.titre}`} style={style}>{contenu}</Link>
          : <button type="button" onClick={() => choisirP('chaines')} className="drl-btn" aria-label={`À la une : ${uneVue.titre}, bientôt`} style={style}>{contenu}</button>;
      })()}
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

      {/* LE CABINET : les séances en vidéo, la plus récente en premier (c'est là qu'arrive le lien en bio les soirs de séance) */}
      {partie === 'cabinet' && cabinet.length > 0 && (
        <>
          <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>Une patiente ou un patient au cabinet. Une séance en vidéo, puis un exercice pour toi.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cabinet.map((x, i) => (
              <Link key={x.id} to={`/cas-du-soir/seance/${x.id}`} aria-label={`Séance ${x.n} : ${x.titre}`} className="drl-btn"
                style={{ display: 'flex', flexDirection: 'column', padding: 10, borderRadius: 18, border: `1px solid ${i === 0 ? palette.accent : DC.line}`, background: DC.glass, textDecoration: 'none', color: DC.title }}>
                <span style={{ position: 'relative', display: 'block' }}>
                  <img src={x.affiche} alt="" style={{ display: 'block', width: '100%', aspectRatio: '16 / 10', borderRadius: 12, objectFit: 'cover' }} />
                  {i === 0 && <span style={{ position: 'absolute', top: 8, left: 8, padding: '3px 9px', borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 13, fontWeight: 700 }}>Nouveau</span>}
                </span>
                <span style={{ display: 'block', marginTop: 9, fontSize: 13, fontWeight: 700, letterSpacing: '.05em', color: palette.accent }}>SÉANCE {x.n} · {x.minutes} MIN{!x.publique && ' · VISIBLE PAR TOI SEULEMENT'}</span>
                <span style={{ display: 'block', marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 22, lineHeight: 1.15, fontWeight: 600 }}>{x.titre}</span>
                <span style={{ display: 'block', marginTop: 4, fontSize: 14, lineHeight: 1.45, color: DC.soft }}>{x.accroche}</span>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 12, minHeight: 46, borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 15, fontWeight: 700, textAlign: 'center', padding: '0 10px' }}>Regarder et faire l'exercice</span>
              </Link>
            ))}
            <p style={{ margin: 0, padding: '14px 12px', borderRadius: 16, border: `1px dashed ${DC.line}`, textAlign: 'center', fontSize: 14, color: DC.muted }}>
              <span style={{ fontFamily: 'Fraunces, serif', fontSize: 16, color: DC.soft }}>{cabinet[0].n >= 5 ? 'Saison 2' : `Séance ${cabinet[0].n + 1}`}</span> · bientôt
            </p>
          </div>
        </>
      )}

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
          {/* Les séances audio de Dr Lô : masquées au public tant qu'il ne les a pas validées */}
          {(SEANCES_PUBLIC || liste.proprio) && seances.length > 0 && (
            <section aria-label="Les séances de Dr Lô" style={{ margin: '0 0 16px' }}>
              <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LES SÉANCES DE DR LÔ{!SEANCES_PUBLIC && ' · visible par toi seulement'}</p>
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 2 }}>
                {seances.map(x => (
                  <Link key={x.id} to={`/cas-du-soir/seance/${x.id}`} className="drl-btn" aria-label={`Séance ${x.n} : ${x.titre}`}
                    style={{ flex: '0 0 auto', width: 'min(78%, 300px)', display: 'flex', gap: 12, alignItems: 'center', padding: 10, borderRadius: 16, border: `1px solid ${DC.line}`, background: DC.glass, textDecoration: 'none', color: DC.title }}>
                    <img src="/images/cas-du-soir/drlo-avatar.webp" alt="" style={{ width: 56, height: 56, borderRadius: 14, objectFit: 'cover', flex: 'none' }} />
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, letterSpacing: '.04em', color: DC.soft }}>SÉANCE {x.n} · {x.minutes} MIN · GRATUITE</span>
                      <span style={{ display: 'block', marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 16, lineHeight: 1.2, fontWeight: 600 }}>{x.titre}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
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
