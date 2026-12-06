/**
 * base-boite.ts — construit la base de connaissances de l'agent qui répond à la boîte anonyme (agent « boite-anonyme »).
 * Tout vient de ce que le site partage déjà : les réponses publiées, les tests, les cas du soir ouverts au public,
 * les séances du cabinet publiques et leurs exercices. Rien de privé (aucune question non publiée, aucun chiffre interne).
 *
 *   npx tsx scripts/base-boite.ts            → écrit « Claude outputs/boite/BASE_CONNAISSANCES.md »
 *
 * Lecture seule : un GET public sur drlo-box (les réponses publiées), le reste vient du code du site.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { ALL_SCALES } from '../src/data/scales';
import { SEANCES_VIDEO, saisonDe, SAISONS } from '../src/data/seances';

const require = createRequire(import.meta.url);
const SITE = 'https://health-e.sn';
const SORTIE = 'Claude outputs/boite/BASE_CONNAISSANCES.md';
const { HISTOIRES } = require('../netlify/functions/_casDuSoirHistoires.js');

interface Reponse { id: string; question: string; answer: string; at: number; topic: string }
interface Theme { id: string; label: string }

const jour = (t: number) => (t ? new Date(t).toISOString().slice(0, 10) : '');
const uneLigne = (s: string) => String(s || '').replace(/\s+/g, ' ').trim();

async function reponsesPubliees(): Promise<{ answers: Reponse[]; topics: Theme[] }> {
  const r = await fetch(`${SITE}/.netlify/functions/drlo-box`);
  if (!r.ok) throw new Error(`drlo-box ${r.status}`);
  return r.json() as Promise<{ answers: Reponse[]; topics: Theme[] }>;
}

/** Un cas est ouvert au public s'il n'est pas caché et que sa date publique est passée. */
function casOuverts(now = Date.now()) {
  return (HISTOIRES as Array<Record<string, any>>).filter((h) => {
    if (h.cache) return false;
    if (h.programmee === false) return false;
    const t = Date.parse(`${h.depart}T${h.heure || '20:00'}:00Z`);
    return Number.isFinite(t) && t <= now;
  });
}

async function main() {
  const { answers, topics } = await reponsesPubliees();
  const theme = (id: string) => topics.find((t) => t.id === id)?.label ?? 'Autres questions';
  const L: string[] = [];
  const now = new Date();

  L.push('# Base de connaissances : la boîte anonyme de Dr Lô', '');
  L.push(`Construite le ${now.toISOString().slice(0, 10)} par \`npx tsx scripts/base-boite.ts\`, à partir de ce que health-e.sn partage publiquement. À régénérer avant chaque séance de réponses.`, '');
  L.push('Sert à : rester cohérent avec ce que Dr Lô a déjà dit, ne pas se répéter, et orienter vers ce qui existe vraiment sur le site (test, cas, séance, exercice). Ne jamais renvoyer vers un contenu absent de cette base.', '');

  // 1. Règles de Papa Moussa
  L.push('## 1. Règles de réponse (décidées par Papa Moussa)', '');
  L.push(
    '- Toujours dans la peau de Dr Lô, médecin (santé mentale et santé sexuelle) : tutoiement, chaleureux, paragraphes courts, pas d\'emoji, rien qui sonne comme une IA.',
    '- Réponse limitée à 1500 caractères. Réécrire la question affichée : orthographe corrigée, sans prénom ni détail qui identifie, wolof traduit en français.',
    '- **Réalités culturelles et religieuses** : partir de ce qui compte pour la personne (foi, Dieu, prière, culpabilité envers Dieu, virginité, voile, mariage, pression de la famille et de l\'entourage, vouloir rendre ses parents fiers, regard des autres, polygamie, belle-famille). Respecter ces valeurs, ne jamais les balayer ni les juger, ne pas faire de prêche. Montrer comment concilier la foi et les valeurs avec le soin de soi : demander de l\'aide n\'est pas un manque de foi, la souffrance n\'est pas une punition, la honte n\'est pas la même chose que la faute.',
    '- **Urgence** : ne jamais écrire « appelle le SAMU / 1515 ». Écrire « il faut consulter les urgences » (ou « va aux urgences », « fais-toi accompagner aux urgences ») quand le contexte l\'exige.',
    '- **Crise réelle** (idées de suicide, violences en cours, danger immédiat) : ne rien publier seul, préparer un brouillon et le soumettre à Papa Moussa.',
    '- N\'inventer aucune ressource, aucun chiffre, aucun numéro. Ne mentionner que les contenus listés ci-dessous (ouverts au public).',
    '- Un doublon (même personne qui réécrit la même chose) se range en « Sans suite ».',
    '- Le nom de la série est « Le cabinet », jamais « Le cabinet de Dr Lô ».',
    '',
  );

  // 2. Ce que le site propose
  L.push('## 2. Vers quoi orienter (contenus ouverts au public)', '');
  L.push('### Tests (gratuits, quelques minutes)', '');
  for (const s of ALL_SCALES) {
    L.push(`- **${s.shortName || s.name}** (${s.category}) : ${uneLigne(s.description).slice(0, 220)} — ${SITE}/assessment/test/${s.id}`);
  }
  L.push('');

  const cas = casOuverts();
  L.push('### Cas du soir ouverts au public', '');
  if (!cas.length) L.push('- (aucun)');
  for (const h of cas) {
    const lecon = uneLigne(h.fin?.texte || '').slice(0, 600);
    L.push(`- **${h.titre}** (santé ${h.categorie}, ${(h.episodes || []).length} épisodes) — ${SITE}/cas-du-soir/${h.id}`);
    if (h.accroche) L.push(`  - Accroche : ${uneLigne(h.accroche)}`);
    if (h.testLie) L.push(`  - Test lié : ${h.testLie}${h.testAussi ? ` (et ${[].concat(h.testAussi).join(', ')})` : ''}`);
    if (lecon) L.push(`  - Ce que dit la leçon de Dr Lô (début) : ${lecon}…`);
  }
  L.push('');

  L.push('### Le cabinet : séances en vidéo publiques, et leur exercice', '');
  for (const s of SEANCES_VIDEO.filter((x) => x.publique)) {
    const sa = saisonDe(s);
    L.push(`- **Saison ${sa}${SAISONS[sa] ? ` (${SAISONS[sa].nom})` : ''}, séance ${s.n} : ${s.titre}** (santé ${s.categorie}) — ${SITE}/cas-du-soir/seance/${s.id}`);
    L.push(`  - ${uneLigne(s.accroche)}`);
    L.push(`  - Exercice : « ${s.exercice.titre} » — ${SITE}${s.exercice.lien}${s.exerciceLibre ? ' (ouvert à tous)' : ''}`);
  }
  L.push('');
  L.push('### Autres repères', '', `- Boîte à outils (respiration, ancrage, sommeil) : ${SITE}/boite-a-outils`, `- La boîte anonyme : ${SITE}/boite-a-questions`, '');

  // 3. Ce que Dr Lô a déjà répondu
  L.push(`## 3. Ce que Dr Lô a déjà répondu (${answers.length} réponses publiées)`, '');
  L.push('Relire les réponses du même thème avant d\'écrire : rester cohérent, reprendre les mêmes repères, et ne pas copier mot pour mot.', '');
  L.push('Attention : les réponses écrites avant le 06/12/2026 citent parfois « le SAMU (1515) ». Ne plus le reprendre : dire « il faut consulter les urgences ».', '');
  const parTheme = new Map<string, Reponse[]>();
  for (const a of answers) { const k = theme(a.topic); parTheme.set(k, [...(parTheme.get(k) ?? []), a]); }
  for (const [nom, list] of [...parTheme.entries()].sort((a, b) => b[1].length - a[1].length)) {
    L.push(`### ${nom} (${list.length})`, '');
    for (const a of list.sort((x, y) => y.at - x.at)) {
      L.push(`- **${uneLigne(a.question)}** (${jour(a.at)})`, `  > ${uneLigne(a.answer)}`, '');
    }
  }

  mkdirSync('Claude outputs/boite', { recursive: true });
  writeFileSync(SORTIE, `${L.join('\n')}\n`);
  console.log(`${SORTIE} : ${answers.length} réponses, ${ALL_SCALES.length} tests, ${cas.length} cas, ${SEANCES_VIDEO.filter((x) => x.publique).length} séances`);
}

main().catch((e) => { console.error(e); process.exit(1); });
