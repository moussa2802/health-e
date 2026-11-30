/**
 * ExerciceSeancePage — les exercices simples des séances vidéo 3 et 4 du « Cabinet » :
 *   /exercice/ce-que-je-choisis (séance 3) et /exercice/demande (séance 4).
 * Même parcours que l'exercice de la séance 2 (ExerciceVieEcranPage) : une entrée, 5 questions, une carte parmi 3, la phrase
 * de la semaine, l'avertissement ; enregistrer la carte en image, envoyer l'exercice, la garder dans le carnet « Séances ».
 * Ouvert comme sa séance : même rythme de 2 jours, même déblocage (SeanceVerrou). Aucun appel à l'IA.
 * Seule la carte peut partir dans le carnet : jamais le détail des réponses (questions sensibles).
 */
import React, { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Copy, Send, Upload } from 'lucide-react';
import DrLoShell, { DC, usePalette } from '../../components/accueil/DrLoShell';
import { creerEspaceDepuis } from '../../components/casdusoir/CdsParts';
import SeanceVerrou from '../../components/casdusoir/SeanceVerrou';
import { useAuth } from '../../contexts/AuthContext';
import { addCarnet, saveConfidence } from '../../services/confierService';
import { shareResultCard, whatsappTextLink } from '../../utils/shareCard';
import { SEANCES_CARNET, seanceVideoDeLExercice } from '../../data/seances';
import type { ExerciceSimple, ReponsesEx } from '../../data/exerciceSeance';
import { EXERCICE_MERE } from '../../data/exerciceCeQueJeChoisis';
import { EXERCICE_DEMANDE } from '../../data/exerciceDemande';
import { useSeanceAcces, useSeanceVisible } from './SeanceVideoVue';

const EXERCICES: Record<'mere' | 'demande', ExerciceSimple> = { mere: EXERCICE_MERE, demande: EXERCICE_DEMANDE };

const ExerciceSeancePage: React.FC<{ quel: 'mere' | 'demande' }> = ({ quel }) => {
  const ex = EXERCICES[quel];
  const palette = usePalette();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const uid = currentUser?.id ?? null;
  const seance = seanceVideoDeLExercice(ex.lien);
  const visible = useSeanceVisible(!!seance?.publique);
  const { etat, recharger } = useSeanceAcces(seance);
  const [etape, setEtape] = useState(-1); // -1 : entrée ; 0..4 : les questions ; 5 : la carte
  const [r, setR] = useState<ReponsesEx>({});
  const [garde, setGarde] = useState<'' | 'envoi' | 'ok' | 'erreur'>('');
  const [copie, setCopie] = useState(false);
  const carte = useRef<HTMLDivElement | null>(null);

  const retour = seance ? { to: `/cas-du-soir/seance/${seance.id}`, label: seance.titre } : { to: '/cas-du-soir', label: 'Le cas du soir' };
  if (!seance) return <Navigate to="/cas-du-soir" replace />;
  if (visible === null || !etat) return <DrLoShell narrow backDirect back={retour} palette={palette}><p style={{ marginTop: 60, textAlign: 'center', color: DC.muted }}>Un instant…</p></DrLoShell>;
  if (!visible) return <Navigate to="/" replace />;

  const kicker = <p style={{ margin: '18px 0 0', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LE CABINET · EXERCICE{!seance.publique && ' · visible par toi seulement'}</p>;
  const titre = <h1 style={{ margin: '6px 0 10px', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.12, color: DC.title }}>{seance.exercice.titre}</h1>;
  if (!etat.libre) return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}{titre}
      <SeanceVerrou s={seance} etat={etat} accent={palette.accent} retour={ex.lien} onDone={recharger} />
    </DrLoShell>
  );

  const qs = ex.questions;
  const fini = etape >= qs.length;
  const carteId = fini ? ex.resultat(r) : null;
  const C = carteId ? ex.cartes[carteId] : null;
  const alerte = carteId === ex.alerte;
  const plus = carteId ? ex.conseilPlus?.(r, carteId) ?? null : null;
  const ligne = carteId ? ex.ligne?.(r, carteId) ?? null : null;
  const encart = carteId ? ex.encart?.(r, carteId) ?? null : null;

  const repondre = (cle: string, val: string) => { setR({ ...r, [cle]: val }); setEtape(e => e + 1); window.scrollTo({ top: 0 }); };
  const recommencer = () => { setR({}); setGarde(''); setCopie(false); setEtape(0); window.scrollTo({ top: 0 }); };
  const texteCarnet = () => `Exercice « ${seance.exercice.titre} » : ${C?.nom}.\n${C?.texte} Mon conseil : ${C?.conseil}${plus ? ` ${plus}` : ''}${ligne ? `\n${ligne}` : ''}${encart ? `\n${encart.texte}` : ''}`;
  const garder = async () => {
    if (garde === 'envoi' || garde === 'ok') return;
    setGarde('envoi');
    try { addCarnet(uid ?? 'guest', SEANCES_CARNET); await saveConfidence(uid, texteCarnet(), SEANCES_CARNET); setGarde('ok'); } catch { setGarde('erreur'); }
  };
  const envoyer = async () => {
    const url = `${window.location.origin}${ex.lien}`;
    if (navigator.share) { try { await navigator.share({ text: ex.partage.texte, url }); return; } catch { return; } }
    window.open(whatsappTextLink(`${ex.partage.texte} ${url}`), '_blank', 'noopener');
  };
  const enregistrer = async () => { if (carte.current) { try { await shareResultCard(carte.current, ex.partage.fichier); } catch { /* annulé */ } } };
  const copier = async () => {
    if (!encart) return;
    try { await navigator.clipboard.writeText(encart.texte.replace(/^« | »$/g, '')); setCopie(true); } catch { /* pas de presse-papiers */ }
  };

  const bouton: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', minHeight: 52, padding: '0 18px', borderRadius: 999, border: 0, background: palette.accent, color: '#1C1612', fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' };
  const secondaire: React.CSSProperties = { ...bouton, minHeight: 48, marginTop: 10, background: 'transparent', border: `1px solid ${DC.line}`, color: DC.text, fontSize: 15, fontWeight: 600 };
  const avertir = <>{ex.avertissement} <Link to="/boite-a-questions" style={{ color: alerte ? palette.accent : DC.soft, textDecoration: 'underline' }}>Ouvrir la boîte</Link></>;

  // L'entrée
  if (etape < 0) return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}{titre}
      <p style={{ margin: '0 0 8px', fontSize: 16, lineHeight: 1.55, color: DC.text }}>{ex.intro}</p>
      <p style={{ margin: '0 0 20px', fontSize: 13.5, lineHeight: 1.5, color: DC.muted }}>Un exercice pour réfléchir, pas un diagnostic. Sans compte, en une minute.</p>
      <button type="button" onClick={() => setEtape(0)} className="drl-btn" style={bouton}>Commencer</button>
    </DrLoShell>
  );

  // Une question
  if (!fini) {
    const q = qs[etape];
    return (
      <DrLoShell narrow backDirect back={retour} palette={palette}>
        {kicker}
        <div role="progressbar" aria-label="Avancement" aria-valuemin={1} aria-valuemax={qs.length} aria-valuenow={etape + 1} style={{ display: 'flex', gap: 6, margin: '12px 0 4px' }}>
          {qs.map((_, i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= etape ? palette.accent : 'rgba(255,255,255,.12)' }} />)}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: DC.muted }}>Question {etape + 1} sur {qs.length}</p>
        <h1 style={{ margin: '8px 0 16px', fontFamily: 'Fraunces, serif', fontSize: 24, lineHeight: 1.25, color: DC.title }}>{q.question}</h1>
        <div role="group" aria-label="Ta réponse">
          {q.options.map(o => (
            <button key={o.id} type="button" onClick={() => repondre(q.cle, o.id)} className="drl-btn"
              style={{ display: 'block', width: '100%', textAlign: 'left', minHeight: 56, padding: '12px 16px', marginBottom: 10, borderRadius: 16, border: `1px solid ${r[q.cle] === o.id ? palette.accent : DC.line}`, background: DC.glass, color: DC.text, fontSize: 16, lineHeight: 1.4, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              {o.texte}
            </button>
          ))}
        </div>
        {etape > 0 && (
          <button type="button" onClick={() => setEtape(e => e - 1)} className="drl-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 4, padding: '0 6px', border: 0, background: 'transparent', color: DC.soft, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>
            <ChevronLeft size={16} aria-hidden="true" /> Question précédente
          </button>
        )}
      </DrLoShell>
    );
  }

  // La carte
  return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}
      <h1 style={{ margin: '6px 0 14px', fontFamily: 'Fraunces, serif', fontSize: 26, lineHeight: 1.15, color: DC.title }}>Ta carte</h1>

      <div ref={carte} style={{ padding: 20, borderRadius: 22, background: 'linear-gradient(160deg, #1B2340 0%, #121528 55%, #0C0B14 100%)', border: '1px solid rgba(255,255,255,.12)', color: '#FBF5EA' }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.1em', color: '#E8B96A' }}>{ex.entete}</p>
        <p style={{ margin: '10px 0 0', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.1, fontWeight: 600 }}>{C?.nom}</p>
        <p style={{ margin: '14px 0 0', fontSize: 15.5, lineHeight: 1.55 }}>{C?.texte}</p>
        <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.5 }}><strong style={{ color: '#E8B96A' }}>Mon conseil :</strong> {C?.conseil}{plus && <> <strong>{plus}</strong></>}</p>
        {ligne && <p style={{ margin: '10px 0 0', fontSize: 14.5, lineHeight: 1.5, color: '#CDBFAE' }}>{ligne}</p>}
        <p style={{ margin: '16px 0 0', fontSize: 13, color: '#9C93A8' }}>Le cabinet · health-e.sn</p>
      </div>

      {alerte && <p role="note" style={{ margin: '14px 0 0', padding: '12px 14px', borderRadius: 14, border: `1px solid ${palette.accent}`, fontSize: 14.5, lineHeight: 1.5, color: DC.text }}>{avertir}</p>}

      {encart && (
        <div style={{ marginTop: 16, padding: 16, borderRadius: 18, border: `1px solid ${palette.accent}`, background: DC.glass }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>{encart.titre}</p>
          <p style={{ margin: '6px 0 0', fontFamily: 'Fraunces, serif', fontSize: 18, lineHeight: 1.4, color: DC.title }}>{encart.texte}</p>
          {encart.copier && (
            <button type="button" onClick={copier} className="drl-btn" style={{ ...secondaire, marginTop: 12 }}>
              {copie ? <><Check size={18} aria-hidden="true" /> Copiée</> : <><Copy size={18} aria-hidden="true" /> Copier ma demande</>}
            </button>
          )}
        </div>
      )}

      <div style={{ marginTop: 16, padding: 16, borderRadius: 18, border: `1px solid ${DC.line}`, background: DC.glass }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LA PHRASE DE LA SEMAINE</p>
        <p style={{ margin: '6px 0 0', fontFamily: 'Fraunces, serif', fontSize: 18, lineHeight: 1.4, color: DC.title }}>{ex.phraseSemaine}</p>
      </div>

      <button type="button" onClick={envoyer} className="drl-btn" style={{ ...bouton, marginTop: 16 }}><Send size={18} aria-hidden="true" /> Envoie l'exercice à quelqu'un</button>
      <button type="button" onClick={enregistrer} className="drl-btn" style={secondaire}><Upload size={18} aria-hidden="true" /> Enregistrer ma carte en image</button>
      {garde === 'ok' ? (
        <div role="status" style={{ marginTop: 10, padding: '12px 14px', borderRadius: 16, border: `1px solid ${DC.line}`, color: DC.soft, fontSize: 14, lineHeight: 1.5 }}>
          Gardée dans ton carnet « {SEANCES_CARNET} ». Le compagnon s'en souviendra.
          {!uid && <button type="button" onClick={() => creerEspaceDepuis(navigate, ex.lien)} className="drl-btn" style={{ ...secondaire, marginTop: 10 }}>Crée ton espace pour la retrouver partout <ChevronRight size={16} aria-hidden="true" /></button>}
        </div>
      ) : (
        <button type="button" onClick={garder} disabled={garde === 'envoi'} className="drl-btn" style={secondaire}>{garde === 'envoi' ? 'Un instant…' : 'Garder ma carte dans mon carnet'}</button>
      )}
      {garde === 'erreur' && <p role="alert" style={{ margin: '6px 0 0', fontSize: 13, color: '#F6C2AE' }}>Pas pu la garder. Réessaie dans un instant.</p>}

      <p style={{ margin: '18px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.text }}>{ex.commentaire}</p>
      <Link to={retour.to} className="drl-btn" style={secondaire}>Revoir la séance « {seance.titre} »</Link>
      <button type="button" onClick={recommencer} className="drl-btn" style={{ ...secondaire, border: 0, color: DC.soft }}>Refaire l'exercice</button>

      {!alerte && <p style={{ margin: '16px 0 24px', fontSize: 13, lineHeight: 1.5, color: DC.muted }}>{avertir}</p>}
      {alerte && <div style={{ height: 24 }} />}
    </DrLoShell>
  );
};

export default ExerciceSeancePage;
