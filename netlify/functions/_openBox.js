/**
 * _openBox — la boîte à questions : des questions anonymes, sans compte, sans promesse de réponse.
 * Dr Lô les lit dans son espace ; certaines reçoivent une réponse écrite sur le site, d'autres une vidéo.
 * Rien ici ne garde d'identité : ni compte, ni adresse IP (seulement une empreinte du jour pour limiter les envois).
 */
const crypto = require('crypto');
const C = require('./_drloComments');
const CP = require('./_compteurs');

const MIN = 8;
const MAX = 500;
const MAX_ANSWER = 1500;
const PER_DAY = 3; // questions par appareil et par jour
const GLOBAL_PER_DAY = 300;
const STATUSES = ['new', 'site', 'video', 'skipped'];

const oneSpace = (s) => String(s || '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const ms = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : Number(v) || 0);

/** { text, crisis } ou { error }. La détresse est gardée (Dr Lô la voit) mais la personne reçoit les numéros d'urgence. */
function cleanQuestion(raw) {
  const text = oneSpace(raw);
  if (text.length < MIN) return { error: 'Écris au moins une phrase.' };
  if (text.length > MAX) return { error: `Maximum ${MAX} caractères.` };
  const m = C.moderate(text);
  if (!m.ok && m.reason === 'crisis') return { text, crisis: true };
  if (!m.ok) return { error: C.REASON_TEXT[m.reason] || 'Ce message ne peut pas être envoyé.' };
  return { text, crisis: false };
}

/** Empreinte du jour : sert seulement à compter, change chaque jour, ne permet pas de retrouver l'adresse. */
function dayKey(now = Date.now()) { return new Date(now).toISOString().slice(0, 10); }
function fingerprint(ip, ua, day, secret = process.env.OPENBOX_SALT || 'health-e-box') {
  return crypto.createHash('sha256').update(`${secret}|${day}|${ip || ''}|${ua || ''}`).digest('hex').slice(0, 32);
}

/** Décision du compteur : { ok } ou { ok:false, reason:'device'|'global' }. */
function allow(deviceCount, globalCount) {
  if (globalCount >= GLOBAL_PER_DAY) return { ok: false, reason: 'global' };
  if (deviceCount >= PER_DAY) return { ok: false, reason: 'device' };
  return { ok: true };
}

/** Ce que Dr Lô décide : { status, publicText?, answer?, note? } ou { error }. */
function cleanDecision(body) {
  const status = String(body && body.status);
  if (!STATUSES.includes(status)) return { error: 'Statut inconnu.' };
  if (status !== 'site') return { status, note: oneSpace(body.note).slice(0, 200) };
  const publicText = oneSpace(body.publicText);
  const answer = String(body.answer || '').replace(/\n{3,}/g, '\n\n').trim();
  if (publicText.length < MIN || publicText.length > MAX) return { error: 'La question affichée doit faire entre 8 et 500 caractères.' };
  if (answer.length < 2 || answer.length > MAX_ANSWER) return { error: `La réponse doit faire entre 2 et ${MAX_ANSWER} caractères.` };
  const m = C.moderate(`${publicText} ${answer}`);
  if (!m.ok && m.reason !== 'crisis') return { error: 'Retire les numéros, liens ou mots blessants avant de publier.' };
  const topic = [...TOPICS, OTHER_TOPIC].some((t) => t.id === body.topic) ? body.topic : '';
  return { status, publicText, answer, note: oneSpace(body.note).slice(0, 200), topic };
}

/** Les grands thèmes de la boîte : de quoi on parle, pour s'y retrouver quand il y a beaucoup de réponses. */
const TOPICS = [
  { id: 'amour', label: 'Amour & couple', words: ['amour', 'amoureu', 'couple', 'mariage', 'marier', 'rupture', 'quitt', 'sentiments', 'declarer', 'jalou', 'ex ', 'epoux', 'fiance', 'relation', 'copain', 'copine', 'petit ami', 'oublier', 'attentionn', 'indepen'] },
  { id: 'souffrance', label: 'Mal-être & deuil', words: ['suicide', 'depress', 'deuil', 'deces', 'trauma', 'blessure', 'aucun sens', 'plus vivre', 'tristesse', 'souvenir', 'agression', 'viol', 'inceste', 'attouchement', 'effondre', 'reconstruire'] },
  { id: 'famille', label: 'Famille', words: ['mere', 'pere', 'famille', 'familial', 'parents', 'frere', 'soeur', 'belle-famille', 'maison', 'paternel', 'maternel', 'amour paternel', 'amour maternel'] },
  { id: 'anxiete', label: 'Anxiété & stress', words: ['anxi', 'stress', 'angoisse', 'panique', 'inquiet', 'inquiete', 'peur', 'coeur', 'palpitation', 'dormir', 'sommeil'] },
  { id: 'corps', label: 'Corps & sexualité', words: ['sexe', 'sexuel', 'desir', 'pulsion', 'fausse couche', 'fauche couche', 'gyneco', 'regles', 'rapports', 'erection', 'libido', 'hymen', 'virginit', 'penetration', 'masturbation', 'orgasme', 'clitoris', 'preliminaire', 'intime', 'intimite', 'contracepti', 'grossesse', 'enceinte', 'menstru', 'maux de tete', 'migraine', 'paralysie', 'douleur', 'peau', 'acide', 'aisselle', 'cancer'] },
  { id: 'soi', label: 'Confiance en soi & solitude', words: ['seule', 'seul ', 'solitude', 'confiance', 'dependance affective', 'estime', 'valeur', 'rabaiss', 'complexe'] },
];
const OTHER_TOPIC = { id: 'autre', label: 'Autres questions' };
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/\s+/g, ' ');

/** Thème d'une réponse : celui de Dr Lô s'il l'a choisi, sinon le plus proche des mots de la question (comptés triple) et de la réponse. */
function classifyTopic(row) {
  const forced = row && row.topic && [...TOPICS, OTHER_TOPIC].find((t) => t.id === row.topic);
  if (forced) return forced.id;
  const q = ` ${norm(row && (row.publicText || row.question))} `;
  const a = ` ${norm(row && row.answer)} `;
  // La question décide ; les mots de la réponse ne comptent que pour départager, ou si la question ne dit rien de clair
  const qScore = (t) => t.words.reduce((n, w) => n + (q.includes(w) ? 3 : 0), 0);
  const questionClaire = TOPICS.some((t) => qScore(t) > 0);
  let best = null; let bestScore = 0;
  for (const t of TOPICS) {
    const score = qScore(t) + t.words.reduce((n, w) => n + (a.includes(w) ? (questionClaire ? 0.25 : 1) : 0), 0);
    if (score > bestScore) { best = t; bestScore = score; }
  }
  return best ? best.id : OTHER_TOPIC.id;
}

/**
 * Les réactions d'une réponse : « Utile » et « Moi aussi » sont publiques (au-dessus du seuil seulement), « Pas clair » reste privé (Dr Lô seul).
 * Un visiteur = une seule réaction par réponse ; il peut la changer ou l'annuler.
 */
const REACTIONS = ['utile', 'moi', 'pasclair'];
const reactionsDe = (row) => { const r = (row && row.reactions) || {}; return { utile: Math.max(0, Number(r.utile) || 0), moi: Math.max(0, Number(r.moi) || 0), pasclair: Math.max(0, Number(r.pasclair) || 0) }; };
/** Ce que voit le public d'une réponse : vues, « utile », « moi aussi » (un chiffre seulement au-dessus du seuil, sinon null). */
function chiffresPublics(row) {
  const r = reactionsDe(row);
  return { vues: CP.afficher(row && row.vues, CP.SEUILS.vues), utile: CP.afficher(r.utile, CP.SEUILS.utile), moi: CP.afficher(r.moi, CP.SEUILS.moi) };
}
/** Identifiant de visiteur (tiré au hasard dans le navigateur) → empreinte qui ne permet pas de le retrouver. */
const VISITEUR_RE = /^[A-Za-z0-9-]{16,64}$/;
function visiteurHash(raw, secret = process.env.OPENBOX_SALT || 'health-e-box') {
  const v = String(raw || '');
  return VISITEUR_RE.test(v) ? crypto.createHash('sha256').update(`${secret}|react|${v}`).digest('hex').slice(0, 32) : null;
}

/** Les réponses publiées sur le site, les plus récentes d'abord, avec leur thème. */
function publicAnswers(rows, limit = 100) {
  return rows
    .filter((r) => r && r.status === 'site' && r.publicText && r.answer)
    .map((r) => ({ id: r.id, question: r.publicText, answer: r.answer, at: ms(r.answeredAt), topic: classifyTopic(r), ...chiffresPublics(r) }))
    .sort((a, b) => b.at - a.at)
    .slice(0, limit);
}

/** « Mes questions » : l'état de chaque question déposée depuis cet appareil. On ne rend que l'état, et la réponse si elle est publiée. */
const ID_RE = /^[A-Za-z0-9]{10,40}$/;
function cleanIds(raw, max = 10) {
  return [...new Set((Array.isArray(raw) ? raw : []).map(String).filter((i) => ID_RE.test(i)))].slice(0, max);
}
function mineView(id, row) {
  if (!row) return { id, state: 'gone' };
  if (row.status === 'site' && row.publicText && row.answer) return { id, state: 'answered', question: row.publicText, answer: row.answer, at: ms(row.answeredAt), topic: classifyTopic(row) };
  if (row.status === 'video') return { id, state: 'video' };
  if (row.status === 'skipped') return { id, state: 'closed' };
  return { id, state: 'waiting' };
}

/** Le message envoyé à la personne qui a demandé à être prévenue (null : on ne prévient pas, mais on oublie son compte). */
function messageReponse(status) {
  if (status === 'site') return { kind: 'drlo_answer', title: 'Health-e', body: 'Dr Lô a répondu à ta question anonyme. Viens la lire.', inboxTitle: 'Dr Lô a répondu à ta question', inboxBody: 'Ta question anonyme a reçu une réponse. Elle t\'attend dans « Tes questions ».', link: '/boite-a-questions' };
  if (status === 'video') return { kind: 'drlo_answer', title: 'Health-e', body: 'Dr Lô répond à ta question anonyme dans une vidéo.', inboxTitle: 'Ta question aura une réponse en vidéo', inboxBody: 'Dr Lô répond à ta question anonyme dans une vidéo, sur ses réseaux.', link: '/boite-a-questions' };
  return null;
}

/** Les chiffres de la boîte pour Dr Lô : questions par état, et le total des vues et réactions des réponses publiées. */
function statistiques(rows) {
  const st = { nonLues: 0, recues: 0, attente: 0, site: 0, video: 0, sansSuite: 0, vues: 0, utile: 0, moi: 0, pasclair: 0, semaine: 0 };
  const semaine = Date.now() - 7 * 86400000;
  for (const q of rows) {
    st.recues += 1;
    if (ms(q.createdAt) >= semaine) st.semaine += 1;
    if (q.status === 'new' && !q.readAt) st.nonLues += 1;
    if (q.status === 'new') st.attente += 1; else if (q.status === 'site') st.site += 1; else if (q.status === 'video') st.video += 1; else if (q.status === 'skipped') st.sansSuite += 1;
    if (q.status === 'site') { const r = reactionsDe(q); st.vues += Math.max(0, Number(q.vues) || 0); st.utile += r.utile; st.moi += r.moi; st.pasclair += r.pasclair; }
  }
  return st;
}

module.exports = { messageReponse, statistiques, REACTIONS, reactionsDe, chiffresPublics, visiteurHash, TOPICS, OTHER_TOPIC, classifyTopic, cleanIds, mineView, MIN, MAX, MAX_ANSWER, PER_DAY, GLOBAL_PER_DAY, STATUSES, cleanQuestion, dayKey, fingerprint, allow, cleanDecision, publicAnswers };
