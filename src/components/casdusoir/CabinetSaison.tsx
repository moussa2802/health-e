/**
 * CabinetSaison — l'onglet « Le cabinet » de la rubrique (proposition 2 choisie par Papa Moussa le 30/11/2026) :
 * en haut, « Ta prochaine séance » (ou « Commence ici » pour un nouveau visiteur) et la barre d'avancement ; puis la saison
 * saison par saison, la plus récente en haut (2/12/2026), chacune dans l'ordre (1 → 5), chaque séance avec SON état pour la personne : Vue ✓, À voir (la prochaine, en doré), ouverte,
 * ou fermée (la date d'ouverture, ou « après la séance n », et le prix en étincelles). Le serveur (fonction « seance »,
 * action « liste ») décide ; sans réponse, on montre la saison sans états, séance 1 en premier.
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Lock } from 'lucide-react';
import { DC } from '../accueil/DrLoShell';
import { SAISONS, saisonDe, type SeanceVideo } from '../../data/seances';
import { getApercuSeance, getSeancesListe, setApercuSeance, type SeanceListeItem } from '../../services/seanceService';

const etoiles = (n: number) => `${n} étincelle${n > 1 ? 's' : ''}`;
const quand = (ms: number) => {
  const d = new Date(ms);
  const h = d.getHours(); const m = d.getMinutes();
  return `le ${d.getDate()}/${d.getMonth() + 1} à ${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}`;
};

/**
 * Aperçu du propriétaire (visible par lui seul, comme pour le cas du soir) : voir le cabinet comme un visiteur au jour 1 à 5.
 * Jour n : séances 1 à n−1 vues, la n ouverte. « Déjà vue » : la n vient d'être regardée, la suivante attend 2 jours ou des étincelles.
 * Rien n'est enregistré ni débité en aperçu. « Mon compte » revient à la vue normale (tout ouvert pour toi).
 */
export const ApercuCabinet: React.FC<{ accent: string; onChange: () => void; total?: number }> = ({ accent, onChange, total = 5 }) => {
  const [a, setA] = useState(getApercuSeance());
  const choisir = (jour: number | null, vue = a.vue) => { setApercuSeance(jour, vue); setA(getApercuSeance()); onChange(); };
  const b = (on: boolean): React.CSSProperties => ({ minWidth: 44, minHeight: 44, padding: '0 12px', borderRadius: 12, border: `1px solid ${on ? accent : DC.line}`, background: on ? `${accent}22` : DC.glass, color: DC.text, cursor: 'pointer', fontSize: 14, fontFamily: 'inherit' });
  return (
    <div style={{ marginTop: 14, padding: 12, borderRadius: 16, border: `1px dashed ${DC.line}`, background: DC.glass }}>
      <p style={{ margin: 0, fontSize: 13, color: DC.muted }}>Aperçu (visible par toi seul) : voir le cabinet comme un visiteur au jour</p>
      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
        {Array.from({ length: total }, (_, i) => i + 1).map(j => <button key={j} type="button" aria-pressed={a.jour === j} onClick={() => choisir(j)} style={b(a.jour === j)}>J{j}</button>)}
        <button type="button" aria-pressed={a.jour === null} onClick={() => choisir(null, false)} style={b(a.jour === null)}>Mon compte</button>
      </div>
      {a.jour !== null && <>
        <p style={{ margin: '10px 0 0', fontSize: 13, color: DC.muted }}>La séance {a.jour}, ce jour-là</p>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          <button type="button" aria-pressed={!a.vue} onClick={() => choisir(a.jour, false)} style={b(!a.vue)}>Pas encore vue</button>
          <button type="button" aria-pressed={a.vue} onClick={() => choisir(a.jour, true)} style={b(a.vue)}>Déjà vue</button>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 13, color: DC.muted }}>Rien n'est enregistré ni débité pendant l'aperçu.</p>
      </>}
    </div>
  );
};

const CabinetSaison: React.FC<{ seances: SeanceVideo[]; accent: string }> = ({ seances, accent }) => {
  const [etats, setEtats] = useState<Record<string, SeanceListeItem> | null>(null);
  const [proprio, setProprio] = useState(false);
  const [tour, setTour] = useState(0);
  useEffect(() => {
    let vivant = true;
    getSeancesListe().then(r => { if (vivant) { setEtats(Object.fromEntries(r.seances.map(x => [x.id, x]))); setProprio(!!r.proprio); } }).catch(() => { if (vivant) setEtats({}); });
    return () => { vivant = false; };
  }, [tour]);

  const vue = (x: SeanceVideo) => !!etats?.[x.id]?.vue;
  // Les saisons, la plus récente en haut ; chacune a son propre rythme (sa séance 1 est libre)
  const saisons = [...new Set(seances.map(saisonDe))].sort((a, b) => b - a).map(k => {
    const liste = seances.filter(x => saisonDe(x) === k).sort((a, b) => a.n - b.n);
    const nbVues = liste.filter(vue).length;
    return { k, liste, nbVues, prochaine: liste.find(x => !vue(x)) ?? null };
  });
  // Le raccourci : la saison commencée et pas finie (la plus récente), sinon la plus récente pas encore vue
  const focus = saisons.find(z => z.nbVues > 0 && z.prochaine) ?? saisons.find(z => z.prochaine) ?? null;
  const prochaine = focus?.prochaine ?? null;
  const toutVu = !!etats && !focus;

  const sousTitre = (x: SeanceVideo): { t: string; dore?: boolean; lock?: boolean } | null => {
    const e = etats?.[x.id];
    if (!e) return null;
    if (e.vue) return { t: 'Revoir · refaire l\'exercice' };
    if (e.libre) return { t: 'Ouverte pour toi', dore: true };
    // Saison 1 : sortie réglée et encore à venir, ce soir-là ouverte pour tout le monde (si cette date vient avant)
    const sortie = e.sortie && saisonDe(x) === 1 ? Date.parse(`${e.sortie}T21:00:00Z`) : NaN;
    if (sortie > Date.now() && !(e.raison === 'attendre' && e.ouvreA && e.ouvreA < sortie)) return { t: `S'ouvre ${quand(sortie)}${e.prix ? ` · ou ${etoiles(e.prix)}` : ''}`, lock: true };
    if (e.raison === 'attendre' && e.ouvreA) return { t: `S'ouvre ${quand(e.ouvreA)}${e.prix ? ` · ou ${etoiles(e.prix)}` : ''}`, lock: true };
    return { t: `Après la séance ${x.n - 1}${e.prix ? ` · ou ${etoiles(e.prix)}` : ''}`, lock: true };
  };

  return (
    <>
      {/* Ta prochaine séance : le raccourci, avec l'avancement dans sa saison */}
      {prochaine && focus && (
        <Link to={`/cas-du-soir/seance/${prochaine.id}`} className="drl-btn" aria-label={`${focus.nbVues ? 'Ta prochaine séance' : 'Commence ici'} : saison ${focus.k}, séance ${prochaine.n}, ${prochaine.titre}`}
          style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, border: `1.5px solid ${accent}`, background: `${accent}1A`, textDecoration: 'none', color: DC.title }}>
          <img src={prochaine.affiche} alt="" style={{ flex: '0 0 auto', width: 64, height: 86, objectFit: 'cover', borderRadius: 10 }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 13, fontWeight: 800, letterSpacing: '.05em', color: accent }}>
              {focus.nbVues ? `TA PROCHAINE SÉANCE · ${prochaine.n} SUR ${focus.liste.length}` : `SAISON ${focus.k} · COMMENCE ICI`}
            </span>
            <span style={{ display: 'block', marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 19, lineHeight: 1.15, fontWeight: 600 }}>{prochaine.titre}</span>
          </span>
          <span style={{ flex: '0 0 auto', padding: '9px 14px', borderRadius: 999, background: accent, color: '#1C1612', fontSize: 14, fontWeight: 800 }}>Regarder</span>
        </Link>
      )}
      {toutVu && (
        <p style={{ margin: 0, padding: '12px 14px', borderRadius: 16, border: `1px solid ${accent}`, fontSize: 15, lineHeight: 1.45, color: DC.text }}>
          {saisons.length > 1 ? 'Tu as vu toutes les saisons du cabinet. Merci d\'avoir suivi jusqu\'au bout.' : SAISONS[saisons[0]?.k ?? 1]?.fin} La suite arrive bientôt.
        </p>
      )}
      {etats && focus && (
        <div role="progressbar" aria-label={`Ton avancement dans la saison ${focus.k}`} aria-valuemin={0} aria-valuemax={focus.liste.length} aria-valuenow={focus.nbVues}
          style={{ height: 6, margin: '10px 0 4px', borderRadius: 3, background: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
          <span style={{ display: 'block', height: '100%', width: `${(focus.nbVues / focus.liste.length) * 100}%`, background: accent }} />
        </div>
      )}

      {saisons.map(z => (
        <React.Fragment key={z.k}>
          <p style={{ margin: '14px 0 8px', fontSize: 13, fontWeight: 800, letterSpacing: '.08em', color: DC.muted }}>
            SAISON {z.k}{SAISONS[z.k] ? ` · ${SAISONS[z.k].nom.toUpperCase()}` : ''}{z === saisons[0] && saisons.length > 1 ? ' · NOUVELLE' : ''}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {z.liste.map(x => {
              const e = etats?.[x.id];
              const st = sousTitre(x);
              const estProchaine = prochaine?.id === x.id && !!etats;
              const ferme = !!st?.lock;
              return (
                <Link key={x.id} to={`/cas-du-soir/seance/${x.id}`} aria-label={`Saison ${z.k}, séance ${x.n} : ${x.titre}${e?.vue ? ', vue' : ferme ? ', pas encore ouverte' : ''}`} className="drl-btn"
                  style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, border: `${estProchaine ? 1.5 : 1}px solid ${estProchaine ? accent : DC.line}`, background: estProchaine ? `${accent}14` : DC.glass, textDecoration: 'none', color: DC.title }}>
                  <img src={x.affiche} alt="" style={{ flex: '0 0 auto', width: 58, height: 78, objectFit: 'cover', borderRadius: 10, filter: ferme ? 'grayscale(.7) brightness(.55)' : undefined }} />
                  <span style={{ flex: 1, minWidth: 0, paddingRight: e?.vue || estProchaine ? 56 : 0 }}>
                    <span style={{ display: 'block', fontSize: 13, fontWeight: 800, letterSpacing: '.05em', color: accent }}>SÉANCE {x.n}{x.n === z.liste.length && z.liste.length >= 5 ? ' · FIN DE SAISON' : ` · ${x.minutes} MIN`}{!x.publique && ' · VISIBLE PAR TOI SEULEMENT'}</span>
                    <span style={{ display: 'block', marginTop: 2, fontFamily: 'Fraunces, serif', fontSize: 17, lineHeight: 1.2, fontWeight: 600 }}>{x.titre}</span>
                    {st && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3, fontSize: 13, lineHeight: 1.35, color: st.dore ? accent : DC.soft, fontWeight: st.dore ? 700 : 500 }}>
                        {st.lock && <Lock size={13} aria-hidden="true" style={{ flex: '0 0 auto' }} />}{st.t}
                      </span>
                    )}
                  </span>
                  {e?.vue && <span style={{ position: 'absolute', top: 10, right: 10, padding: '3px 8px', borderRadius: 999, background: 'rgba(120,170,100,.22)', color: '#B9D9A8', fontSize: 13, fontWeight: 800 }}>Vue ✓</span>}
                  {estProchaine && <span style={{ position: 'absolute', top: 10, right: 10, padding: '3px 8px', borderRadius: 999, background: accent, color: '#1C1612', fontSize: 13, fontWeight: 800 }}>À voir</span>}
                  {!e?.vue && !estProchaine && !ferme && <ChevronRight size={18} aria-hidden="true" style={{ flex: '0 0 auto', color: DC.soft }} />}
                </Link>
              );
            })}
          </div>
        </React.Fragment>
      ))}
      {proprio && <ApercuCabinet accent={accent} total={Math.max(5, ...seances.map(x => x.n))} onChange={() => setTour(t => t + 1)} />}
    </>
  );
};

export default CabinetSaison;
