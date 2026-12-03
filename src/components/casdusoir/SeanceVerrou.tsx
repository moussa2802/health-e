/**
 * SeanceVerrou — une séance vidéo pas encore ouverte pour cette personne (rythme de 2 jours après la séance précédente).
 * Elle dit quand la séance s'ouvrira sans rien payer, et propose de la débloquer tout de suite contre des étincelles.
 * Un tap ouvre TOUJOURS la fenêtre de confirmation (FenetreConfirmer) : rien ne se paie d'un seul tap.
 * Un visiteur est envoyé créer son espace ; un solde insuffisant ouvre la fenêtre d'achat.
 */
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Unlock } from 'lucide-react';
import { DC } from '../accueil/DrLoShell';
import { FenetreConfirmer, creerEspaceDepuis, etoiles } from './CdsParts';
import { useKoris } from '../../contexts/KorisContext';
import { ATTENTE_SEANCE_JOURS, saisonDe, seancePrecedente, type SeanceVideo } from '../../data/seances';
import { SeanceError, debloquerSeance, type SeanceEtat } from '../../services/seanceService';

/** « dans 5 h », « demain à 14 h », « le 3/12 à 9 h » (heure de Dakar = UTC). */
export function ouvreLabel(ms: number, now = Date.now()): string {
  const h = Math.ceil((ms - now) / 3600000);
  if (h <= 1) return 'dans moins d\'une heure';
  if (h < 12) return `dans ${h} h`;
  const d = new Date(ms); const heure = `${d.getUTCHours()} h${d.getUTCMinutes() ? ` ${String(d.getUTCMinutes()).padStart(2, '0')}` : ''}`;
  const jour = (x: number) => Math.floor(x / 86400000);
  if (jour(ms) - jour(now) === 1) return `demain à ${heure}`;
  return `le ${d.getUTCDate()}/${d.getUTCMonth() + 1} à ${heure}`;
}

const SeanceVerrou: React.FC<{ s: SeanceVideo; etat: SeanceEtat; accent: string; retour: string; onDone: () => void }> = ({ s, etat, accent, retour, onDone }) => {
  const navigate = useNavigate();
  const { openNoKorisModal, refreshBalance } = useKoris();
  const [ouvert, setOuvert] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const prec = seancePrecedente(s);
  const attendre = etat.raison === 'attendre' && etat.ouvreA
    ? `La séance ${s.n} s'ouvre pour toi ${ouvreLabel(etat.ouvreA)}, sans rien payer.`
    : `Regarde d'abord la séance ${s.n - 1}${prec ? ` « ${prec.titre} »` : ''} : la séance ${s.n} s'ouvrira pour toi ${ATTENTE_SEANCE_JOURS} jours après, sans rien payer.`;
  // Date de sortie réglée (sans déploiement) et encore à venir : ce soir-là, la séance s'ouvre pour tout le monde
  const sortieMs = etat.sortie && saisonDe(s) === 1 ? Date.parse(`${etat.sortie}T21:00:00Z`) : NaN;
  const sortieTxt = sortieMs > Date.now() ? ` Ou attends ${ouvreLabel(sortieMs)} : elle s'ouvrira pour tout le monde.` : '';
  const clic = () => {
    if (!etat.connecte) { creerEspaceDepuis(navigate, retour); return; }
    setError(''); setOuvert(true);
  };
  const payer = async () => {
    setBusy(true); setError('');
    try { await debloquerSeance(s.id); refreshBalance?.(); setOuvert(false); onDone(); }
    catch (er) {
      if (er instanceof SeanceError && er.status === 402) { setOuvert(false); openNoKorisModal('Débloquer cette séance', etat.prix); }
      else setError(er instanceof Error ? er.message : 'Erreur');
    } finally { setBusy(false); }
  };
  return (
    <div style={{ marginTop: 16, padding: 18, borderRadius: 18, border: `1px solid ${accent}`, background: DC.glass }}>
      <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: accent }}><Lock size={15} aria-hidden="true" /> PAS ENCORE OUVERTE POUR TOI</p>
      <p style={{ margin: '8px 0 14px', fontSize: 16, lineHeight: 1.5, color: DC.text }}>{etat.raison === 'cachee' ? 'Cette séance n\'est pas disponible pour le moment.' : `${attendre}${sortieTxt}`}</p>
      {etat.raison === 'precedente_a_voir' && prec && (
        <Link to={`/cas-du-soir/seance/${prec.id}`} className="drl-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: 10, borderRadius: 999, border: `1px solid ${DC.line}`, color: DC.text, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>Voir la séance {prec.n}</Link>
      )}
      {etat.prix > 0 && etat.raison !== 'cachee' && (
        <button type="button" onClick={clic} className="drl-btn"
          style={{ width: '100%', minHeight: 52, borderRadius: 999, border: 0, background: accent, color: '#1C1612', fontSize: 16, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit' }}>
          <Unlock size={18} aria-hidden="true" />
          {etat.connecte ? `La voir maintenant · ${etoiles(etat.prix)}` : 'Crée ton espace pour la débloquer'}
        </button>
      )}
      {ouvert && <FenetreConfirmer titre={`Voir « ${s.titre} » maintenant ?`} prix={etat.prix} gratuit={attendre} accent={accent} busy={busy} error={error} onConfirm={payer} onClose={() => setOuvert(false)} />}
    </div>
  );
};

export default SeanceVerrou;
