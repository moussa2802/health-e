/**
 * CasDuSoirListePage — /cas-du-soir : la vitrine des cas, en affiches (deux colonnes) pour les voir tous d'un coup d'œil.
 * Chaque affiche : la couverture, le rayon (santé mentale / sexuelle, 18+), l'état en un mot (Ouvert, la date, Terminé), le titre,
 * l'accroche et le nombre d'épisodes. Les cas ouverts d'abord, puis ceux à venir (le plus proche en premier), puis les terminés.
 * « Débloquer tout de suite » est dans la fiche du cas.
 * Masquée tant que le serveur ne la dit pas visible (aujourd'hui : le propriétaire seulement). Aucun appel à l'IA.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import DrLoShell, { DC, usePalette } from '../../components/accueil/DrLoShell';
import { Maj, PiedCas } from '../../components/casdusoir/CdsParts';
import { IMAGES } from '../../config/images';
import { getListe, quandLabel, setHistoire } from '../../services/casDuSoirService';
import { SEANCES, SEANCES_PUBLIC, SEANCES_VIDEO } from '../../data/seances';
import ChainesBientot, { useChainesVitrine } from '../../components/casdusoir/ChainesBientot';

type Liste = Awaited<ReturnType<typeof getListe>>;

export const statutLabel = (statut: string, parus: number, total: number, ouverture?: number | null) =>
  statut === 'termine' ? 'Terminé' : statut === 'bientot' ? (ouverture ? `Bientôt · ${Maj(quandLabel(ouverture))}` : 'Bientôt') : `Épisode ${parus} sur ${total}`;

type Onglet = 'tous' | 'mentale' | 'sexuelle';
const ONGLETS: { id: Onglet; label: string }[] = [{ id: 'tous', label: 'Tout' }, { id: 'mentale', label: 'Santé mentale' }, { id: 'sexuelle', label: 'Santé sexuelle' }];
const ONGLET_KEY = 'cds_onglet';
const lireOnglet = (): Onglet => { try { const v = sessionStorage.getItem(ONGLET_KEY); return v === 'mentale' || v === 'sexuelle' ? v : 'tous'; } catch { return 'tous'; } };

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
  const seances = SEANCES.filter(x => onglet === 'tous' || x.categorie === onglet);
  const chip = (actif: boolean): React.CSSProperties => ({ minHeight: 44, padding: '0 16px', borderRadius: 999, cursor: 'pointer', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', fontFamily: 'inherit', border: `1px solid ${actif ? palette.accent : DC.line}`, background: actif ? palette.accent : 'transparent', color: actif ? '#1C1612' : DC.text });

  return (
    <DrLoShell narrow backDirect back={{ to: '/', label: 'Retour à l\'accueil' }} palette={palette}>
      <h1 style={{ margin: '18px 0 0', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.15, color: DC.title }}>{cabinet.length > 0 ? 'Le cas du soir et le cabinet de Dr Lô' : 'Le cas du soir'}</h1>
      {/* Trois rendez-vous dans la même rubrique (28/11) : un sommaire pour aller droit à chacun */}
      {(cabinet.length > 0 || chaines.length > 0) && (
        <nav aria-label="Dans cette rubrique" style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', margin: '12px 0 0' }}>
          {[...(cabinet.length ? [{ id: 'cabinet', label: 'Le cabinet' }] : []), { id: 'cas', label: 'Cas du soir' }, ...(chaines.length ? [{ id: 'chaines', label: 'Chaînes' }] : [])].map(x => (
            <a key={x.id} href={`#${x.id}`} onClick={e => { e.preventDefault(); document.getElementById(x.id)?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }}
              className="drl-btn" style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', borderRadius: 999, border: `1px solid ${DC.line}`, color: DC.text, fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>{x.label}</a>
          ))}
        </nav>
      )}
      {/* Le cabinet de Dr Lô : sa propre bande en tête (proposition 1 validée le 28/11), la séance la plus récente en premier.
          C'est là qu'arrive le lien en bio les soirs de séance. */}
      {cabinet.length > 0 && (
        <section id="cabinet" aria-label="Le cabinet de Dr Lô" style={{ margin: '18px 0 22px', scrollMarginTop: 70 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LE CABINET DE DR LÔ</p>
          <p style={{ margin: '4px 0 10px', fontSize: 15, lineHeight: 1.45, color: DC.soft }}>Une séance en vidéo, puis un exercice pour toi.</p>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', padding: '0 0 2px' }}>
            {cabinet.map((x, i) => (
              <Link key={x.id} to={`/cas-du-soir/seance/${x.id}`} aria-label={`Séance ${x.n} : ${x.titre}`} className="drl-btn"
                style={{ flex: '0 0 min(76%, 290px)', scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', padding: 10, borderRadius: 18, border: `1px solid ${i === 0 ? palette.accent : DC.line}`, background: DC.glass, textDecoration: 'none', color: DC.title }}>
                <span style={{ position: 'relative', display: 'block' }}>
                  <img src={x.affiche} alt="" style={{ display: 'block', width: '100%', aspectRatio: '16 / 10', borderRadius: 12, objectFit: 'cover' }} />
                  {i === 0 && <span style={{ position: 'absolute', top: 8, left: 8, padding: '3px 9px', borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 13, fontWeight: 700 }}>Nouveau</span>}
                </span>
                <span style={{ display: 'block', marginTop: 9, fontSize: 13, fontWeight: 700, letterSpacing: '.05em', color: palette.accent }}>SÉANCE {x.n} · {x.minutes} MIN{!x.publique && ' · VISIBLE PAR TOI SEULEMENT'}</span>
                <span style={{ display: 'block', marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 20, lineHeight: 1.15, fontWeight: 600 }}>{x.titre}</span>
                <span style={{ marginTop: 'auto', paddingTop: 10, display: 'block' }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 14.5, fontWeight: 700, textAlign: 'center', padding: '0 10px' }}>Regarder et faire l'exercice</span>
                </span>
              </Link>
            ))}
            <div aria-hidden="true" style={{ flex: '0 0 120px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 10, borderRadius: 18, border: `1px dashed ${DC.line}`, color: DC.faint, fontSize: 13 }}>
              <span style={{ fontFamily: 'Fraunces, serif', fontSize: 16, color: DC.soft, marginBottom: 4 }}>Séance {cabinet[0].n + 1}</span>Bientôt
            </div>
          </div>
        </section>
      )}
      <section id="cas" aria-label="Les cas du soir" style={{ scrollMarginTop: 70 }}>
      <p style={{ margin: cabinet.length > 0 ? '0 0 2px' : '14px 0 2px', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LES CAS DU SOIR</p>
      <p style={{ margin: '2px 0 12px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>Une histoire en plusieurs épisodes, un par soir. À la fin de chacun, tu votes : qu'aurais-tu fait ?</p>
      <div ref={barre} role="tablist" aria-label="Choisir une catégorie" onKeyDown={touche} style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 0 12px', scrollbarWidth: 'none' }}>
        {ONGLETS.map(o => (
          <button key={o.id} type="button" role="tab" id={`onglet-${o.id}`} data-onglet={o.id} aria-selected={onglet === o.id} aria-controls="cas-panneau" tabIndex={onglet === o.id ? 0 : -1}
            onClick={() => choisir(o.id)} className="drl-btn" style={chip(onglet === o.id)}>{o.label} ({nb(o.id)})</button>
        ))}
      </div>
      <div role="tabpanel" id="cas-panneau" aria-labelledby={`onglet-${onglet}`}>
      {/* Les séances de Dr Lô : une seule écoute, gratuite, avec des pauses pour soi (masquées au public tant qu'il ne les a pas validées) */}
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
      </section>
      {/* Les chaînes de Dr Lô : visibles, avec le titre de leurs épisodes, mais fermées pour l'instant (rien à ouvrir ni à acheter) */}
      {chaines.length > 0 && (
        <section id="chaines" aria-label="Les chaînes de Dr Lô" style={{ margin: '26px 0 0', scrollMarginTop: 70 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LES CHAÎNES DE DR LÔ · BIENTÔT</p>
          <p style={{ margin: '4px 0 12px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>Des épisodes à écouter, sur un thème, à ton rythme. Elles ouvrent bientôt : voici déjà ce qui t'attend.</p>
          <ChainesBientot items={chaines} accent={palette.accent} />
        </section>
      )}
      <PiedCas avertissement={hs[0]?.avertissement} />
    </DrLoShell>
  );
};

export default CasDuSoirListePage;
