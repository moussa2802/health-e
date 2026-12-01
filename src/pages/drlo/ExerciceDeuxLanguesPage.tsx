/**
 * ExerciceDeuxLanguesPage — /exercice/nos-deux-langues : l'exercice à deux de la séance vidéo 5 (« Il est venu avec moi »).
 * Sur un seul téléphone : la première personne répond aux 4 questions, puis passe le téléphone ; la seconde répond sans voir.
 * Pour une personne seule : on répond pour soi, puis on devine pour l'autre (la carte le rappelle). La carte : une parmi 3 selon ce que chacun
 * donne et ce dont l'autre a besoin, la langue de chacun, la demande prête à dire de chacun, et votre soir à deux.
 * Aucune question sur la peur ou la violence (l'autre peut voir l'écran) : l'avertissement est montré à tous, dès l'entrée.
 * Ouvert comme sa séance (SeanceVerrou). Rien n'est envoyé à l'autre ; seule la carte peut aller dans le carnet. Aucun appel à l'IA.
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
import { CARTES as CARTES_LANGUE } from '../../data/exerciceLangueAmour';
import {
  AVERTISSEMENT_2, CARTES_2, CLES, LIEN_2, PHRASE_SEMAINE_2, QUESTIONS_2, SEUL_2, demandeDe, estLangue, resultat2, soirCommun,
  type Cle2, type Reponses2,
} from '../../data/exerciceDeuxLangues';
import { useSeanceAcces, useSeanceVisible } from './SeanceVideoVue';

type Mode = 'deux' | 'seul';
type Etape = { quoi: 'entree' } | { quoi: 'question'; qui: 'a' | 'b'; i: number } | { quoi: 'passe' } | { quoi: 'carte' };

/** Les réponses en mode « devine » : la langue nommée simplement (« La présence »), pas une phrase à la première personne. */
const optionsDevine = (cle: Cle2) => QUESTIONS_2[cle].options.map(o => ({
  id: o.id,
  texte: estLangue(o.id) ? CARTES_LANGUE[o.id].nom : o.id === 'rien' ? 'Rien : il ou elle demande déjà.' : o.texte,
}));

const ExerciceDeuxLanguesPage: React.FC = () => {
  const palette = usePalette();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const uid = currentUser?.id ?? null;
  const seance = seanceVideoDeLExercice(LIEN_2);
  const visible = useSeanceVisible(!!seance?.publique);
  const { etat, recharger } = useSeanceAcces(seance);
  const [mode, setMode] = useState<Mode>('deux');
  const [noms, setNoms] = useState({ a: '', b: '' });
  const [etape, setEtape] = useState<Etape>({ quoi: 'entree' });
  const [ra, setRa] = useState<Reponses2>({});
  const [rb, setRb] = useState<Reponses2>({});
  const [garde, setGarde] = useState<'' | 'envoi' | 'ok' | 'erreur'>('');
  const [copie, setCopie] = useState<'' | 'a' | 'b'>('');
  const carte = useRef<HTMLDivElement | null>(null);

  const retour = seance ? { to: `/cas-du-soir/seance/${seance.id}`, label: seance.titre } : { to: '/cas-du-soir', label: 'Le cas du soir' };
  if (!seance) return <Navigate to="/cas-du-soir" replace />;
  if (visible === null || !etat) return <DrLoShell narrow backDirect back={retour} palette={palette}><p style={{ marginTop: 60, textAlign: 'center', color: DC.muted }}>Un instant…</p></DrLoShell>;
  if (!visible) return <Navigate to="/" replace />;

  const kicker = <p style={{ margin: '18px 0 0', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LE CABINET · EXERCICE À DEUX{!seance.publique && ' · visible par toi seulement'}</p>;
  const titre = <h1 style={{ margin: '6px 0 10px', fontFamily: 'Fraunces, serif', fontSize: 30, lineHeight: 1.12, color: DC.title }}>{seance.exercice.titre}</h1>;
  if (!etat.libre) return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}{titre}
      <SeanceVerrou s={seance} etat={etat} accent={palette.accent} retour={LIEN_2} onDone={recharger} />
    </DrLoShell>
  );

  const nomA = noms.a.trim() || (mode === 'seul' ? 'Toi' : 'La première personne');
  const nomB = noms.b.trim() || (mode === 'seul' ? 'L\'autre' : 'La seconde personne');
  const court = (n: string) => n.split(' ')[0] === 'La' ? n.replace('La ', 'la ') : n;

  const bouton: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', minHeight: 52, padding: '0 18px', borderRadius: 999, border: 0, background: palette.accent, color: '#1C1612', fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' };
  const secondaire: React.CSSProperties = { ...bouton, minHeight: 48, marginTop: 10, background: 'transparent', border: `1px solid ${DC.line}`, color: DC.text, fontSize: 15, fontWeight: 600 };
  const champ: React.CSSProperties = { width: '100%', minHeight: 48, padding: '0 14px', marginTop: 6, borderRadius: 14, border: `1px solid ${DC.line}`, background: DC.glass, color: DC.text, fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' };
  const avert = (fort: boolean) => <p role={fort ? 'note' : undefined} style={{ margin: '14px 0 0', padding: fort ? '12px 14px' : 0, borderRadius: 14, border: fort ? `1px solid ${palette.accent}` : 0, fontSize: fort ? 14.5 : 13, lineHeight: 1.5, color: fort ? DC.text : DC.muted }}>
    {AVERTISSEMENT_2} <Link to="/boite-a-questions" style={{ color: fort ? palette.accent : DC.soft, textDecoration: 'underline' }}>Ouvrir la boîte</Link>
  </p>;
  const haut = () => window.scrollTo({ top: 0 });

  // L'entrée : à deux ou pour soi, les prénoms (facultatifs), l'avertissement
  if (etape.quoi === 'entree') return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}{titre}
      <p style={{ margin: '0 0 8px', fontSize: 16, lineHeight: 1.55, color: DC.text }}>Un exercice à faire à deux, sur un seul téléphone, en 2 minutes. Chacun répond à 4 questions, à son tour, sans regarder les réponses de l'autre. À la fin, vous découvrez vos deux langues.</p>
      {avert(true)}
      <div role="radiogroup" aria-label="Comment le faire" style={{ display: 'flex', gap: 8, margin: '18px 0 6px' }}>
        {(['deux', 'seul'] as Mode[]).map(m => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className="drl-btn"
            style={{ flex: 1, minHeight: 48, borderRadius: 999, border: `1px solid ${mode === m ? palette.accent : DC.line}`, background: mode === m ? 'rgba(232,185,106,.12)' : 'transparent', color: DC.text, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            {m === 'deux' ? 'On est deux' : 'Juste moi'}
          </button>
        ))}
      </div>
      {mode === 'seul' && <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5, color: DC.soft }}>Tu réponds pour toi, puis tu devines pour l'autre. {SEUL_2}</p>}
      {mode === 'deux' && (
        <div style={{ marginTop: 10 }}>
          <label style={{ display: 'block', fontSize: 14, color: DC.soft }}>Prénom de celui ou celle qui commence (facultatif)
            <input value={noms.a} onChange={e => setNoms({ ...noms, a: e.target.value.slice(0, 24) })} style={champ} autoComplete="off" />
          </label>
          <label style={{ display: 'block', marginTop: 10, fontSize: 14, color: DC.soft }}>Prénom de l'autre (facultatif)
            <input value={noms.b} onChange={e => setNoms({ ...noms, b: e.target.value.slice(0, 24) })} style={champ} autoComplete="off" />
          </label>
        </div>
      )}
      <button type="button" onClick={() => { setEtape({ quoi: 'question', qui: 'a', i: 0 }); haut(); }} className="drl-btn" style={{ ...bouton, marginTop: 18 }}>Commencer</button>
    </DrLoShell>
  );

  // Passer le téléphone (à deux)
  if (etape.quoi === 'passe') return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}
      <h1 style={{ margin: '24px 0 12px', fontFamily: 'Fraunces, serif', fontSize: 28, lineHeight: 1.2, color: DC.title }}>Passe le téléphone à {court(nomB)}.</h1>
      <p style={{ margin: '0 0 20px', fontSize: 16, lineHeight: 1.55, color: DC.text }}>{nomA}, ne regarde pas ses réponses. Vous découvrirez tout ensemble, à la fin.</p>
      <button type="button" onClick={() => { setEtape({ quoi: 'question', qui: 'b', i: 0 }); haut(); }} className="drl-btn" style={bouton}>C'est {court(nomB)} qui répond</button>
    </DrLoShell>
  );

  // Une question
  if (etape.quoi === 'question') {
    const { qui, i } = etape;
    const cle = CLES[i];
    const devine = mode === 'seul' && qui === 'b';
    const q = QUESTIONS_2[cle];
    const r = qui === 'a' ? ra : rb;
    const total = CLES.length * 2;
    const n = (qui === 'a' ? 0 : CLES.length) + i;
    const repondre = (val: string) => {
      const suivant = { ...r, [cle]: val } as Reponses2;
      if (qui === 'a') setRa(suivant); else setRb(suivant);
      if (i + 1 < CLES.length) setEtape({ quoi: 'question', qui, i: i + 1 });
      else if (qui === 'a') setEtape(mode === 'deux' ? { quoi: 'passe' } : { quoi: 'question', qui: 'b', i: 0 });
      else setEtape({ quoi: 'carte' });
      haut();
    };
    const precedent = () => {
      if (i > 0) setEtape({ quoi: 'question', qui, i: i - 1 });
      else if (qui === 'b') setEtape({ quoi: 'question', qui: 'a', i: CLES.length - 1 });
    };
    return (
      <DrLoShell narrow backDirect back={retour} palette={palette}>
        {kicker}
        <div role="progressbar" aria-label="Avancement" aria-valuemin={1} aria-valuemax={total} aria-valuenow={n + 1} style={{ display: 'flex', gap: 4, margin: '12px 0 4px' }}>
          {Array.from({ length: total }, (_, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 2, background: k <= n ? palette.accent : 'rgba(255,255,255,.12)' }} />)}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 13, fontWeight: 700, color: palette.accent }}>{devine ? 'Pour l\'autre (tes suppositions)' : mode === 'seul' ? 'Pour toi' : `C'est ${court(qui === 'a' ? nomA : nomB)} qui répond`}</p>
        <h1 style={{ margin: '8px 0 16px', fontFamily: 'Fraunces, serif', fontSize: 24, lineHeight: 1.25, color: DC.title }}>{devine ? q.questionAutre : q.question}</h1>
        <div role="group" aria-label="La réponse">
          {(devine ? optionsDevine(cle) : q.options).map(o => (
            <button key={o.id} type="button" onClick={() => repondre(o.id)} className="drl-btn"
              style={{ display: 'block', width: '100%', textAlign: 'left', minHeight: 52, padding: '12px 16px', marginBottom: 10, borderRadius: 16, border: `1px solid ${r[cle] === o.id ? palette.accent : DC.line}`, background: DC.glass, color: DC.text, fontSize: 16, lineHeight: 1.4, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              {o.texte}
            </button>
          ))}
        </div>
        {(i > 0 || (qui === 'b' && mode === 'seul')) && (
          <button type="button" onClick={precedent} className="drl-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 4, padding: '0 6px', border: 0, background: 'transparent', color: DC.soft, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>
            <ChevronLeft size={16} aria-hidden="true" /> Question précédente
          </button>
        )}
      </DrLoShell>
    );
  }

  // La carte
  const carteId = resultat2(ra, rb);
  const C = CARTES_2[carteId];
  const soir = soirCommun(ra, rb);
  const personnes = [{ k: 'a' as const, nom: nomA, r: ra }, { k: 'b' as const, nom: nomB, r: rb }];
  const besoin = (r: Reponses2) => (r.aime ? CARTES_LANGUE[r.aime].nom.toLowerCase() : '—');
  const texteCarnet = () => `Exercice « ${seance.exercice.titre} » : ${C.nom}.\n${C.texte}\n${personnes.map(p => `${p.nom} sent l'amour surtout par ${besoin(p.r)}. ${demandeDe(p.r) ?? ''}`).join('\n')}\n${soir ? `Notre soir à deux : le ${soir}.` : 'Notre soir à deux : à choisir ensemble.'}${mode === 'seul' ? `\n${SEUL_2}` : ''}`;
  const garder = async () => {
    if (garde === 'envoi' || garde === 'ok') return;
    setGarde('envoi');
    try { addCarnet(uid ?? 'guest', SEANCES_CARNET); await saveConfidence(uid, texteCarnet(), SEANCES_CARNET); setGarde('ok'); } catch { setGarde('erreur'); }
  };
  const envoyer = async () => {
    const url = `${window.location.origin}${LIEN_2}`;
    const text = 'Un exercice de Dr Lô à faire à deux : vous vous aimez peut-être depuis longtemps… mais est-ce que vous vous êtes vraiment entendus ?';
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch { return; } }
    window.open(whatsappTextLink(`${text} ${url}`), '_blank', 'noopener');
  };
  const enregistrer = async () => { if (carte.current) { try { await shareResultCard(carte.current, 'nos-deux-langues'); } catch { /* annulé */ } } };
  const copier = async (k: 'a' | 'b', t: string) => { try { await navigator.clipboard.writeText(t); setCopie(k); } catch { /* pas de presse-papiers */ } };
  const recommencer = () => { setRa({}); setRb({}); setGarde(''); setCopie(''); setEtape({ quoi: 'entree' }); haut(); };

  return (
    <DrLoShell narrow backDirect back={retour} palette={palette}>
      {kicker}
      <h1 style={{ margin: '6px 0 14px', fontFamily: 'Fraunces, serif', fontSize: 26, lineHeight: 1.15, color: DC.title }}>Votre carte</h1>

      <div ref={carte} style={{ padding: 20, borderRadius: 22, background: 'linear-gradient(160deg, #1B2340 0%, #121528 55%, #0C0B14 100%)', border: '1px solid rgba(255,255,255,.12)', color: '#FBF5EA' }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.1em', color: '#E8B96A' }}>NOS DEUX LANGUES</p>
        <p style={{ margin: '10px 0 0', fontFamily: 'Fraunces, serif', fontSize: 28, lineHeight: 1.12, fontWeight: 600 }}>{C.nom}</p>
        <p style={{ margin: '12px 0 0', fontSize: 15.5, lineHeight: 1.55 }}>{C.texte}</p>
        {personnes.map(p => (
          <p key={p.k} style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.5 }}>
            <strong style={{ color: '#E8B96A' }}>{p.nom}</strong> sent l'amour surtout par {besoin(p.r)}{p.r.donne ? `, et montre son amour par ${CARTES_LANGUE[p.r.donne].nom.toLowerCase()}` : ''}.
          </p>
        ))}
        <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.5 }}><strong style={{ color: '#E8B96A' }}>Votre soir à deux :</strong> {soir ? `le ${soir}.` : 'choisissez-en un ensemble.'}</p>
        {mode === 'seul' && <p style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.5, color: '#CDBFAE' }}>{SEUL_2}</p>}
        <p style={{ margin: '16px 0 0', fontSize: 13, color: '#9C93A8' }}>Le cabinet · health-e.sn</p>
      </div>

      {personnes.map(p => {
        const d = demandeDe(p.r);
        if (!d) return null;
        const vraieDemande = p.r.ose !== 'rien';
        return (
          <div key={p.k} style={{ marginTop: 14, padding: 16, borderRadius: 18, border: `1px solid ${DC.line}`, background: DC.glass }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LA DEMANDE {/^[aeiouyàâäéèêëîïôöùûüh]/i.test(p.nom) ? 'D\'' : 'DE '}{p.nom.toUpperCase()}{mode === 'seul' && p.k === 'b' ? ' (SUPPOSÉE)' : ''}</p>
            <p style={{ margin: '6px 0 0', fontFamily: 'Fraunces, serif', fontSize: 17, lineHeight: 1.4, color: DC.title }}>{vraieDemande ? `« ${d} »` : d}</p>
            {vraieDemande && (
              <button type="button" onClick={() => copier(p.k, d)} className="drl-btn" style={{ ...secondaire, marginTop: 10 }}>
                {copie === p.k ? <><Check size={18} aria-hidden="true" /> Copiée</> : <><Copy size={18} aria-hidden="true" /> Copier la demande</>}
              </button>
            )}
          </div>
        );
      })}

      <div style={{ marginTop: 16, padding: 16, borderRadius: 18, border: `1px solid ${DC.line}`, background: DC.glass }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: '.08em', color: palette.accent }}>LA PHRASE DE LA SEMAINE</p>
        <p style={{ margin: '6px 0 0', fontFamily: 'Fraunces, serif', fontSize: 18, lineHeight: 1.4, color: DC.title }}>{PHRASE_SEMAINE_2}</p>
      </div>

      <button type="button" onClick={envoyer} className="drl-btn" style={{ ...bouton, marginTop: 16 }}><Send size={18} aria-hidden="true" /> Envoie l'exercice à un couple</button>
      <button type="button" onClick={enregistrer} className="drl-btn" style={secondaire}><Upload size={18} aria-hidden="true" /> Enregistrer votre carte en image</button>
      {garde === 'ok' ? (
        <div role="status" style={{ marginTop: 10, padding: '12px 14px', borderRadius: 16, border: `1px solid ${DC.line}`, color: DC.soft, fontSize: 14, lineHeight: 1.5 }}>
          Gardée dans ton carnet « {SEANCES_CARNET} ». Le compagnon s'en souviendra.
          {!uid && <button type="button" onClick={() => creerEspaceDepuis(navigate, LIEN_2)} className="drl-btn" style={{ ...secondaire, marginTop: 10 }}>Crée ton espace pour la retrouver partout <ChevronRight size={16} aria-hidden="true" /></button>}
        </div>
      ) : (
        <button type="button" onClick={garder} disabled={garde === 'envoi'} className="drl-btn" style={secondaire}>{garde === 'envoi' ? 'Un instant…' : 'Garder la carte dans mon carnet'}</button>
      )}
      {garde === 'erreur' && <p role="alert" style={{ margin: '6px 0 0', fontSize: 13, color: '#F6C2AE' }}>Pas pu la garder. Réessaie dans un instant.</p>}

      <p style={{ margin: '18px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.text }}>Et dis-moi en commentaire, sous la vidéo : un soir par semaine rien que vous deux, tu choisirais lequel ?</p>
      <Link to={retour.to} className="drl-btn" style={secondaire}>Revoir la séance « {seance.titre} »</Link>
      <button type="button" onClick={recommencer} className="drl-btn" style={{ ...secondaire, border: 0, color: DC.soft }}>Refaire l'exercice</button>
      {avert(false)}
      <div style={{ height: 24 }} />
    </DrLoShell>
  );
};

export default ExerciceDeuxLanguesPage;
