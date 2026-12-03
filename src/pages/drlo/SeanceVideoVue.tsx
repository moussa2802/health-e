/**
 * SeanceVideoVue — une séance en vidéo du « cabinet » : le dialogue dessiné (2 minutes), puis l'exercice
 * d'une minute. Le bouton de l'exercice est en haut (ceux qui arrivent de TikTok ont déjà vu la vidéo) et revient,
 * mis en avant, à la fin de la vidéo. Visible du propriétaire seulement tant que la séance n'est pas publique.
 * Séances 2 et suivantes (vidéo privée) : ouvertes pour chacun 2 jours après qu'il a regardé la précédente, ou tout de
 * suite contre des étincelles (SeanceVerrou). Le serveur décide et ne donne le lien de la vidéo que si elle est ouverte.
 * La première lecture d'une séance (compte connecté) est notée : elle lance le délai de la suivante.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import DrLoShell, { DC, usePalette } from '../../components/accueil/DrLoShell';
import { getListe } from '../../services/casDuSoirService';
import { saisonDe, type SeanceVideo } from '../../data/seances';
import SeanceVerrou from '../../components/casdusoir/SeanceVerrou';
import { ApercuCabinet } from '../../components/casdusoir/CabinetSaison';
import { getSeanceEtat, getSeancesListe, noterSeanceVue, type SeanceEtat } from '../../services/seanceService';

/**
 * L'ouverture d'une séance pour cette personne. Séance à vidéo publique (la 1) : libre tout de suite, sans appel.
 * Séance privée : demandée au serveur ; null tant que la réponse n'est pas là.
 */
export function useSeanceAcces(s: SeanceVideo | null): { etat: SeanceEtat | null; recharger: () => void } {
  const [etat, setEtat] = useState<SeanceEtat | null>(null);
  const [tour, setTour] = useState(0);
  useEffect(() => {
    if (!s) return;
    if (!s.prive) { setEtat({ id: s.id, libre: true, raison: 'premiere', ouvreA: null, prix: 0, connecte: false, videoUrl: s.video }); return; }
    let vivant = true;
    getSeanceEtat(s.id).then(r => { if (vivant) setEtat(r); })
      .catch(() => { if (vivant) setEtat({ id: s.id, libre: false, raison: 'precedente_a_voir', ouvreA: null, prix: s.prix ?? 0, connecte: false, videoUrl: null }); });
    return () => { vivant = false; };
  }, [s, tour]);
  return { etat, recharger: () => setTour(t => t + 1) };
}

export function useSeanceVisible(publique: boolean): boolean | null {
  // En local (npm run dev), toujours visible : pour voir le rendu avant la mise en ligne. Jamais dans le site en ligne.
  const ouvert = publique || import.meta.env.DEV;
  const [visible, setVisible] = useState<boolean | null>(ouvert ? true : null);
  useEffect(() => {
    if (ouvert) return;
    getListe().then(l => setVisible(!!l.proprio)).catch(() => setVisible(false));
  }, [ouvert]);
  return visible;
}

const SeanceVideoVue: React.FC<{ s: SeanceVideo }> = ({ s }) => {
  const palette = usePalette();
  const visible = useSeanceVisible(s.publique);
  const { etat, recharger } = useSeanceAcces(s);
  const [proprio, setProprio] = useState(false);
  useEffect(() => { let v = true; getSeancesListe().then(r => { if (v) setProprio(!!r.proprio); }).catch(() => {}); return () => { v = false; }; }, []);
  const [fini, setFini] = useState(false);
  const vue = useRef(false);
  const suite = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!fini) return;
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    suite.current?.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
  }, [fini]);

  const retour = { to: '/cas-du-soir', label: 'Le cas du soir' };
  if (visible === null || !etat) return <DrLoShell narrow backDirect back={retour} palette={palette}><p style={{ marginTop: 60, textAlign: 'center', color: DC.muted }}>Un instant…</p></DrLoShell>;
  if (!visible) return <Navigate to="/" replace />;

  const bouton: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, padding: '0 18px', borderRadius: 999, background: palette.accent, color: '#1C1612', fontSize: 16, fontWeight: 700, textDecoration: 'none' };

  return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      <p style={{ margin: '18px 0 0', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LE CABINET · {saisonDe(s) > 1 ? `SAISON ${saisonDe(s)} · ` : ''}SÉANCE {s.n}{!s.publique && ' · visible par toi seulement'}</p>
      <h1 style={{ margin: '6px 0 6px', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.12, color: DC.title }}>{s.titre}</h1>
      <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>{s.accroche}</p>
      {!etat.libre ? (
        <>
        {/* Saison 2 : l'exercice promis par la vidéo des réseaux reste ouvert, même si la séance ne l'est pas encore ici */}
        {s.exerciceLibre && <Link to={s.exercice.lien} className="drl-btn" style={bouton}>{s.exercice.bouton} <ChevronRight size={18} aria-hidden="true" /></Link>}
        <SeanceVerrou s={s} etat={etat} accent={palette.accent} retour={`/cas-du-soir/seance/${s.id}`} onDone={recharger} />
        </>
      ) : (<>
      <Link to={s.exercice.lien} className="drl-btn" style={bouton}>{s.exercice.bouton} <ChevronRight size={18} aria-hidden="true" /></Link>

      <video src={etat.videoUrl ?? undefined} onPlay={() => { if (!vue.current) { vue.current = true; noterSeanceVue(s.id); } }} poster={s.affiche} controls playsInline preload="metadata" onEnded={() => setFini(true)}
        aria-label={`Vidéo : ${s.titre}, ${s.minutes} minutes`}
        style={{ display: 'block', width: '100%', maxHeight: '78vh', aspectRatio: '9 / 16', objectFit: 'contain', margin: '16px 0 0', borderRadius: 18, background: '#000' }} />

      <div ref={suite} style={{ marginTop: 16, padding: 16, borderRadius: 18, border: `1px solid ${fini ? palette.accent : DC.line}`, background: DC.glass, transition: 'border-color .6s' }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>{fini ? 'ET TOI ?' : 'APRÈS LA VIDÉO'}</p>
        <h2 style={{ margin: '4px 0 6px', fontFamily: 'Fraunces, serif', fontSize: 22, lineHeight: 1.2, color: DC.title }}>{s.exercice.titre}</h2>
        <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.5, color: DC.soft }}>{s.exercice.lien === '/exercice/nos-deux-langues' ? 'À deux, sur un seul téléphone, en 2 minutes. À la fin, votre carte et vos deux demandes.' : s.exercice.lien === '/exercice/ce-que-j-attends-de-toi' ? 'Pour les parents (ou pour l\'enfant), en 2 minutes. À la fin, la phrase que vous voulez vraiment dire.' : 'Une minute. À la fin, ta carte et un conseil de Dr Lô.'}</p>
        <Link to={s.exercice.lien} className="drl-btn" style={bouton}>{s.exercice.bouton} <ChevronRight size={18} aria-hidden="true" /></Link>
      </div>
      </>)}
      {proprio && <ApercuCabinet accent={palette.accent} onChange={() => { vue.current = false; recharger(); }} />}
      <p style={{ margin: '14px 0 24px', fontSize: 13, lineHeight: 1.5, color: DC.muted }}>Personnages inventés. Une séance ne remplace pas une consultation. En cas d'urgence, appelle le SAMU (1515).</p>
    </DrLoShell>
  );
};

export default SeanceVideoVue;
