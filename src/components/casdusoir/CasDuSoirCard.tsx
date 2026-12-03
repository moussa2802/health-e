/**
 * CasDuSoirCard — l'entrée de la rubrique « Le cas du soir et le cabinet » sur l'accueil (décision du 28/11/2026).
 * L'accueil ne montre plus un cas en grand : il présente la rubrique (quelques affiches, ce qu'on y trouve) avec UN bouton
 * pour l'ouvrir. Ce qui est à la une se voit dans la rubrique. Une seule ligne de plus pour qui lit déjà un cas : « Reprendre ».
 * N'apparaît que si le serveur répond « visible ». Aucun appel à l'IA.
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DC } from '../accueil/DrLoShell';
import { IMAGES } from '../../config/images';
import { SEANCES_VIDEO, saisonDe } from '../../data/seances';
import { getEpisodesDe, getEtatDuMoment, getListe, type CdsEtat } from '../../services/casDuSoirService';

// Réponse gardée sur le téléphone : 10 minutes si visible, 6 heures si masqué (pour ne pas interroger le serveur à chaque accueil)
const CACHE = 'he_cds_etat_v2';
const read = (): CdsEtat | null => {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) || 'null') as { at: number; e: CdsEtat } | null;
    if (!c) return null;
    return Date.now() - c.at < (c.e.visible ? 10 * 60000 : 6 * 3600000) ? c.e : null;
  } catch { return null; }
};

type Liste = Awaited<ReturnType<typeof getListe>>;
type Episodes = Awaited<ReturnType<typeof getEpisodesDe>>;
const RANG: Record<string, number> = { en_cours: 0, bientot: 1, termine: 2 };

const CasDuSoirCard: React.FC<{ accent: string }> = ({ accent }) => {
  const [etat, setEtat] = useState<CdsEtat | null>(read);
  const [liste, setListe] = useState<Liste | null>(null);
  const [eps, setEps] = useState<Episodes | null>(null);
  useEffect(() => {
    if (read()) return;
    getEtatDuMoment().then(st => { setEtat(st); try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), e: st })); } catch { /* ignore */ } }).catch(() => {});
  }, []);
  const h = etat?.visible ? etat.histoire : undefined;
  const hid = h?.id;
  useEffect(() => {
    if (!hid) return;
    getListe().then(setListe).catch(() => {});
    getEpisodesDe(hid).then(setEps).catch(() => {});
  }, [hid]);
  if (!h) return null;

  // Pour qui a déjà commencé le cas du moment : un raccourci discret vers son épisode
  const episodes = eps?.episodes ?? [];
  const lus = episodes.filter(e => e.etat === 'lu').length;
  const courant = episodes.find(e => e.etat === 'a_lire') ?? null;
  const reprendre = courant && lus > 0 ? { to: `/cas-du-soir/${h.id}/${courant.n}`, label: `Reprendre « ${h.titre} » · épisode ${courant.n}` } : null;

  const seance = SEANCES_VIDEO.filter(x => x.publique || liste?.proprio || import.meta.env.DEV).sort((a, b) => saisonDe(b) - saisonDe(a) || b.n - a.n)[0];
  const cas = liste?.histoires ? [...liste.histoires].sort((a, b) => RANG[a.statut] - RANG[b.statut] || (b.ouverture ?? 0) - (a.ouverture ?? 0)) : [];
  const affiches = [...(seance ? [seance.affiche] : []), ...(cas.length ? cas.map(c => c.image || IMAGES.casDuSoir) : [h.image || IMAGES.casDuSoir])].slice(0, 3);
  const nbCas = cas.length || 1;
  // Le cabinet n'est nommé que lorsqu'une séance est visible (rien de caché ne se dévoile avant sa mise en ligne)
  const nom = seance ? 'Le cas du soir et le cabinet' : 'Le cas du soir';

  return (
    <section aria-label={nom}
      style={{ marginTop: 18, padding: 16, borderRadius: 22, border: `1px solid ${accent}55`, background: `radial-gradient(80% 70% at 100% 0%, ${accent}26, transparent 70%), ${DC.glass}` }}>
      <div aria-hidden="true" style={{ position: 'relative', height: 132, marginBottom: 14 }}>
        {affiches.map((src, i) => {
          const pos = (affiches.length === 3 ? [{ left: '50%', rot: 0, z: 3 }, { left: '24%', rot: -8, z: 2 }, { left: '76%', rot: 8, z: 1 }]
            : affiches.length === 2 ? [{ left: '60%', rot: 5, z: 2 }, { left: '40%', rot: -6, z: 1 }] : [{ left: '50%', rot: 0, z: 1 }])[i];
          return (
            <img key={i} src={src} alt="" loading="lazy"
              style={{ position: 'absolute', top: i ? 10 : 0, left: pos.left, width: 92, height: 126, transform: `translateX(-50%) rotate(${pos.rot}deg)`, zIndex: pos.z, objectFit: 'cover', borderRadius: 14, border: '2px solid #1C150F', boxShadow: '0 10px 24px rgba(0,0,0,.45)' }} />
          );
        })}
      </div>
      <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.1em', color: accent }}>CHAQUE SOIR SUR HEALTH-E</p>
      <h2 style={{ margin: '4px 0 6px', fontFamily: 'Fraunces, serif', fontSize: 24, lineHeight: 1.15, fontWeight: 600, color: DC.title }}>{nom}</h2>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: DC.soft }}>
        {seance
          ? 'Les cas du soir en épisodes, les séances en vidéo du cabinet, et bientôt les chaînes.'
          : `${nbCas > 1 ? `${nbCas} histoires` : 'Une histoire'} en épisodes, un par soir : tu votes, puis Dr Lô explique.`}
      </p>
      <Link to="/cas-du-soir" className="drl-btn"
        style={{ marginTop: 14, minHeight: 50, borderRadius: 999, background: accent, color: '#1C1612', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none' }}>
        Ouvrir la rubrique <ArrowRight size={18} aria-hidden="true" />
      </Link>
      {reprendre && (
        <Link to={reprendre.to} className="drl-btn"
          style={{ marginTop: 6, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 14, fontWeight: 700, color: DC.soft, textDecoration: 'none' }}>
          {reprendre.label}
        </Link>
      )}
    </section>
  );
};

export default CasDuSoirCard;
