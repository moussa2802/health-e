/**
 * BoxAdmin — « Boîte » dans l'espace Dr Lô : les questions anonymes déposées sur /boite-a-questions.
 * Trois issues : répondre ici (publié sur la page), répondre en vidéo (tu le notes), ou classer sans suite.
 */
import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { DC, card } from './DrLoShell';
import type { MomentPalette } from '../../utils/drloMoment';
import { adminBoxDecide, adminBoxList, adminBoxMarquerLu, adminBoxRemove, adminBoxStats, getBox, type BoxItem, type BoxStats, type BoxStatus, type BoxTopic } from '../../services/boxService';

const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${DC.line}`, background: 'rgba(255,255,255,.06)', padding: 10, fontFamily: 'inherit', fontSize: 16, lineHeight: 1.45, color: DC.text, outline: 'none' };
const small: React.CSSProperties = { minHeight: 44, padding: '0 14px', borderRadius: 12, border: `1px solid ${DC.line}`, background: DC.glass, color: DC.text, fontSize: 14, fontWeight: 700, cursor: 'pointer' };
const LABEL: Record<BoxStatus, string> = { new: 'Nouvelle', site: 'Répondue ici', video: 'Réponse en vidéo', skipped: 'Sans suite' };
const day = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

const NOUVELLE_JOURS = 7;
const recente = (t?: number) => !!t && Date.now() - t < NOUVELLE_JOURS * 86400000;

const Row: React.FC<{ q: BoxItem; palette: MomentPalette; onDone: () => void; topics: BoxTopic[]; onLu: (id: string) => void }> = ({ q, palette, onDone, topics, onLu }) => {
  const nonLue = q.status === 'new' && !q.lu;
  const [open, setOpen] = useState(false);
  const [pub, setPub] = useState(q.publicText || q.text);
  const [answer, setAnswer] = useState(q.answer);
  const [note, setNote] = useState(q.note);
  const [topic, setTopic] = useState(q.topic || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const decide = async (status: BoxStatus) => {
    setBusy(true); setError('');
    try { await adminBoxDecide(q.id, { status, publicText: pub, answer, note, topic }); setOpen(false); onDone(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await adminBoxRemove(q.id); onDone(); } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); setBusy(false); }
  };

  return (
    <article style={{ ...card, borderColor: q.crisis ? 'rgba(232,102,79,.6)' : nonLue ? palette.accent : undefined, background: nonLue ? `${palette.accent}12` : card.background }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, color: DC.faint, alignItems: 'center' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {nonLue && <b style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: palette.accent }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: palette.accent, display: 'inline-block' }} />Non lue</b>}
          {q.status === 'new' && q.lu && <span>Lue</span>}
          {q.status === 'site' && recente(q.answeredAt) && <b style={{ color: palette.accent }}>Nouvelle réponse</b>}
          <span>{nonLue || (q.status === 'new' && q.lu) ? '· ' : ''}reçue le {day(q.createdAt)} · {LABEL[q.status]}{q.answeredAt ? ` le ${day(q.answeredAt)}` : ''}</span>
        </span>
        {q.crisis && <b style={{ color: '#F09A7A' }}>Détresse possible</b>}
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.5, color: DC.text, whiteSpace: 'pre-line', fontWeight: nonLue ? 700 : 400 }}>{q.text}</p>
      {q.status === 'site' && <p style={{ margin: '8px 0 0', fontSize: 14, color: DC.muted, whiteSpace: 'pre-line' }}>Ta réponse : {q.answer}</p>}
      {q.status === 'site' && q.reactions && <p style={{ margin: '6px 0 0', fontSize: 13, color: DC.faint }}>Chiffres bruts (toi seul) : {q.vues ?? 0} lectures · {q.reactions.utile} utile · {q.reactions.moi} moi aussi · {q.reactions.pasclair} pas clair</p>}
      {q.status === 'video' && q.note && <p style={{ margin: '8px 0 0', fontSize: 14, color: DC.muted }}>Note : {q.note}</p>}
      {!open ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <button onClick={() => { setOpen(true); if (nonLue) onLu(q.id); }} className="drl-btn" style={small}>{q.status === 'new' ? 'Décider' : 'Modifier'}</button>
          {nonLue && <button onClick={() => onLu(q.id)} className="drl-btn" style={{ ...small, color: DC.soft }}>Marquer comme lue</button>}
        </div>
      ) : (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: DC.soft }}>Question affichée (retire tout détail personnel)
            <textarea value={pub} onChange={e => setPub(e.target.value)} rows={2} style={{ ...field, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 13, fontWeight: 700, color: DC.soft }}>Ta réponse écrite
            <textarea value={answer} onChange={e => setAnswer(e.target.value)} rows={4} style={{ ...field, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 13, fontWeight: 700, color: DC.soft }}>Thème affiché sur la page
            <select value={topic} onChange={e => setTopic(e.target.value)} style={{ ...field, marginTop: 4, minHeight: 44 }}>
              <option value="">Automatique{q.topicAuto ? ` (${topics.find(t => t.id === q.topicAuto)?.label ?? 'Autres questions'})` : ''}</option>
              {topics.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 13, fontWeight: 700, color: DC.soft }}>Note pour toi (ex : vidéo TikTok du 3 nov.)
            <input value={note} onChange={e => setNote(e.target.value)} style={{ ...field, marginTop: 4, minHeight: 44 }} />
          </label>
          {error && <p role="alert" style={{ margin: 0, color: '#F09A7A', fontSize: 14 }}>{error}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button disabled={busy} onClick={() => decide('site')} className="drl-btn" style={{ ...small, background: palette.accent, color: '#1C1612', border: 'none' }}>Publier ici</button>
            <button disabled={busy} onClick={() => decide('video')} className="drl-btn" style={small}>Réponse en vidéo</button>
            <button disabled={busy} onClick={() => decide('skipped')} className="drl-btn" style={small}>Sans suite</button>
            <button disabled={busy} onClick={remove} className="drl-btn" style={{ ...small, color: '#F09A7A' }}>Supprimer</button>
            <button disabled={busy} onClick={() => setOpen(false)} className="drl-btn" style={small}>Fermer</button>
          </div>
        </div>
      )}
    </article>
  );
};

const Tuile: React.FC<{ v: number | string; l: string; c?: string }> = ({ v, l, c }) => (
  <div style={{ flex: '1 1 92px', minWidth: 92, padding: '8px 10px', borderRadius: 12, border: `1px solid ${DC.line}`, background: 'rgba(255,255,255,.04)' }}>
    <div style={{ fontFamily: 'Fraunces, serif', fontSize: 21, color: c ?? DC.title }}>{v}</div>
    <div style={{ fontSize: 13, color: DC.muted }}>{l}</div>
  </div>
);
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)} %` : '—');
type Tri = 'vues' | 'utile' | 'moi' | 'pasclair' | 'recent';

/** Les chiffres de la boîte (toi seul) : questions par état, puis vues et réactions, réponse par réponse. */
const Chiffres: React.FC<{ items: BoxItem[]; palette: MomentPalette }> = ({ items, palette }) => {
  const [st, setSt] = useState<BoxStats | null>(null);
  const [tri, setTri] = useState<Tri>('vues');
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => { adminBoxStats().then(setSt).catch(() => {}); }, []);
  const rep = items.filter(q => q.status === 'site');
  const val = (q: BoxItem) => (tri === 'vues' ? q.vues ?? 0 : tri === 'recent' ? q.answeredAt || q.createdAt : q.reactions?.[tri] ?? 0);
  const classees = [...rep].sort((a, b) => val(b) - val(a));
  const reagi = st ? st.utile + st.moi + st.pasclair : 0;
  return (
    <article style={{ ...card, marginTop: 12 }}>
      <h3 style={{ margin: 0, fontFamily: 'Fraunces, serif', fontSize: 19, color: DC.title }}>Les chiffres de la boîte</h3>
      <p style={{ margin: '2px 0 0', fontSize: 13, color: DC.faint }}>Chiffres exacts, visibles par toi seul. Tes propres visites ne comptent pas.</p>
      {st ? (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            <Tuile v={st.recues} l={`questions reçues (${st.semaine} cette semaine)`} />
            <Tuile v={st.attente} l="en attente de réponse" c={st.attente ? palette.accent : undefined} />
            <Tuile v={st.site} l="répondues ici" />
            <Tuile v={st.video + st.sansSuite} l={`en vidéo (${st.video}) ou sans suite (${st.sansSuite})`} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            <Tuile v={st.vues} l={`lectures (${st.site ? Math.round(st.vues / st.site) : 0} par réponse)`} />
            <Tuile v={st.utile} l={`« utile » (${pct(st.utile, reagi)} des réactions)`} c="#7CC79A" />
            <Tuile v={st.moi} l="« moi aussi » (même question)" />
            <Tuile v={st.pasclair} l="« pas clair » (privé)" c={st.pasclair ? '#F09A7A' : undefined} />
          </div>
        </>
      ) : <Loader2 className="animate-spin" style={{ marginTop: 10 }} />}
      <button onClick={() => setOuvert(v => !v)} aria-expanded={ouvert} className="drl-btn" style={{ ...small, marginTop: 10 }}>{ouvert ? 'Masquer le détail' : `Détail réponse par réponse (${rep.length})`}</button>
      {ouvert && (
        <>
          <div role="group" aria-label="Trier les réponses" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {([['vues', 'Les plus lues'], ['utile', 'Les plus utiles'], ['moi', '« Moi aussi »'], ['pasclair', '« Pas clair »'], ['recent', 'Les plus récentes']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTri(k)} aria-pressed={tri === k} className="drl-btn" style={{ ...small, minHeight: 40, borderColor: tri === k ? palette.accent : DC.line, color: tri === k ? palette.accent : DC.text }}>{l}</button>
            ))}
          </div>
          <ol style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {classees.map(q => {
              const r = q.reactions ?? { utile: 0, moi: 0, pasclair: 0 };
              return (
                <li key={q.id} style={{ padding: '8px 10px', borderRadius: 12, border: `1px solid ${DC.line}`, background: 'rgba(255,255,255,.03)' }}>
                  <div style={{ fontSize: 14, color: DC.text, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{q.publicText || q.text}</div>
                  <div style={{ marginTop: 4, fontSize: 13, color: DC.muted }}>
                    {day(q.answeredAt || q.createdAt)} · <b style={{ color: DC.text }}>{q.vues ?? 0}</b> lectures · <span style={{ color: '#7CC79A' }}>{r.utile} utile</span> · {r.moi} moi aussi · <span style={{ color: r.pasclair ? '#F09A7A' : undefined }}>{r.pasclair} pas clair</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </article>
  );
};

type Filtre = 'nonlues' | 'arepondre' | 'repondues' | 'toutes';

const BoxAdmin: React.FC<{ palette: MomentPalette; onNonLues?: (n: number) => void }> = ({ palette, onNonLues }) => {
  const [items, setItems] = useState<BoxItem[] | null>(null);
  const [error, setError] = useState('');
  const [filtre, setFiltre] = useState<Filtre | null>(null);
  const load = () => adminBoxList().then(r => setItems(r.items)).catch(e => setError(e instanceof Error ? e.message : 'Erreur'));
  useEffect(() => { load(); }, []);
  const [topics, setTopics] = useState<BoxTopic[]>([]);
  useEffect(() => { getBox().then(b => setTopics(b.topics)).catch(() => {}); }, []);

  if (error) return <p role="alert" style={{ color: '#F09A7A', marginTop: 16 }}>{error}</p>;
  if (!items) return <Loader2 className="animate-spin" style={{ marginTop: 20 }} />;
  const nonLues = items.filter(q => q.status === 'new' && !q.lu);
  const f: Filtre = filtre ?? (nonLues.length ? 'nonlues' : 'arepondre');
  const compte = { nonlues: nonLues.length, arepondre: items.filter(q => q.status === 'new').length, repondues: items.filter(q => q.status === 'site' || q.status === 'video').length, toutes: items.length };
  const shown = items.filter(q => f === 'toutes' || (f === 'nonlues' ? q.status === 'new' && !q.lu : f === 'arepondre' ? q.status === 'new' : q.status === 'site' || q.status === 'video'));
  if (f === 'repondues') shown.sort((a, b) => (b.answeredAt || b.createdAt) - (a.answeredAt || a.createdAt));
  const marquerLu = (ids: string[]) => {
    if (!ids.length) return;
    setItems(list => { const n = (list ?? []).map(q => (ids.includes(q.id) ? { ...q, lu: true } : q)); onNonLues?.(n.filter(q => q.status === 'new' && !q.lu).length); return n; });
    adminBoxMarquerLu(ids).catch(() => {});
  };
  return (
    <section style={{ marginTop: 14 }}>
      <p style={{ margin: 0, fontSize: 14, color: DC.muted, lineHeight: 1.5 }}>Questions anonymes de /boite-a-questions. Aucune réponse n'est promise. Rien n'est publié sans ton accord.</p>
      <Chiffres items={items} palette={palette} />
      <div role="group" aria-label="Filtrer les questions" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
        {([['nonlues', 'Non lues'], ['arepondre', 'À répondre'], ['repondues', 'Répondues'], ['toutes', 'Toutes']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFiltre(k)} aria-pressed={f === k} className="drl-btn"
            style={{ ...small, minHeight: 40, borderRadius: 999, borderColor: f === k ? palette.accent : DC.line, background: f === k ? `${palette.accent}22` : DC.glass, color: f === k ? DC.title : DC.text }}>
            {l} · {compte[k]}
          </button>
        ))}
        {nonLues.length > 0 && <button onClick={() => marquerLu(nonLues.map(q => q.id))} className="drl-btn" style={{ ...small, minHeight: 40, background: 'transparent', color: DC.soft }}>Tout marquer comme lu</button>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        {shown.length === 0 && <p style={{ color: DC.faint, fontSize: 14 }}>{f === 'nonlues' ? 'Tout est lu.' : f === 'arepondre' ? 'Aucune question en attente.' : 'Rien ici pour le moment.'}</p>}
        {shown.map(q => <Row key={q.id} q={q} palette={palette} onDone={load} topics={topics} onLu={(id) => marquerLu([id])} />)}
      </div>
    </section>
  );
};

export default BoxAdmin;
