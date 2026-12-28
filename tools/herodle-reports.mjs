// =====================================================================
//  HERODLE — prijave spornih skupin 🚩 (prompt 69): pregled in zapiranje.
//
//  Uporaba (PowerShell; ključ samo v okolju, nikoli v repo):
//      $env:SUPABASE_SERVICE_ROLE_KEY = '<service role ključ>'
//      node tools/herodle-reports.mjs                    odprte prijave po kategoriji in liku, s predlogom popravka
//      node tools/herodle-reports.mjs --resolve 12,13    označi prijave kot rešene
//  Brez ključa: --in <pot.json> (izvoz vrstic herodle_group_reports iz SQL editorja).
//  Postopek popravka: games/herodle/README.md, »Prijave in popravek«.
// =====================================================================
import { readFileSync } from 'node:fs';
import { HEROES } from '../games/herodle/heroes.js';
import { buildCategories } from '../games/herodle/groups.js';
import { CURATED } from '../games/herodle/groups-curated.js';

const REASON = { lik: 'lik ne sodi zraven', 'se-en': 'še en lik bi ustrezal', ime: 'napačno ime', drugo: 'drugo' };

/** Predlog popravka za kategorijo, lik in razlog (čisto, za teste). */
export function suggest(groupId, heroId, reason) {
  const cur = CURATED.find(c => c.id === groupId);
  if (reason === 'ime') return cur ? `popravi label (in phrase) v \`${groupId}\`` : `popravi ime samodejne kategorije \`${groupId}\` v groups.js`;
  if (!heroId || reason === 'drugo') return `ročno preglej \`${groupId}\``;
  if (!cur) return `preveri polje lika \`${heroId}\` v heroes.js (ali ga dodaj v njegov unsure), kategorija \`${groupId}\``;
  if (reason === 'lik') return cur.ids.includes(heroId) ? `prestavi \`${heroId}\` iz \`ids\` v \`unsure\` v \`${groupId}\`` : `\`${heroId}\` ni več v \`ids\` kategorije \`${groupId}\`: že popravljeno`;
  return cur.ids.includes(heroId) || cur.unsure.includes(heroId) ? `\`${heroId}\` je že v \`${groupId}\`: že popravljeno` : `dodaj \`${heroId}\` v \`unsure\` v \`${groupId}\``;
}

/** Združi prijave po kategoriji, liku in razlogu; najpogostejše najprej. */
export function groupReports(rows) {
  const by = new Map();
  for (const r of rows) {
    const k = [r.group_id, r.hero_id || '', r.reason].join('|');
    if (!by.has(k)) by.set(k, { group: r.group_id, hero: r.hero_id || null, reason: r.reason, ids: [], dates: new Set(), notes: [] });
    const e = by.get(k);
    e.ids.push(r.id); e.dates.add(`${r.date}${r.mode === 'skupine-mega' ? ' (mega)' : ''}`);
    if (r.note) e.notes.push(r.note);
  }
  return [...by.values()].map(e => ({ ...e, dates: [...e.dates].sort(), fix: suggest(e.group, e.hero, e.reason) })).sort((a, b) => b.ids.length - a.ids.length || a.group.localeCompare(b.group));
}

async function main(argv) {
  const arg = name => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : null; };
  const rest = () => import('./lib/supabase-rest.mjs');
  if (argv.includes('--resolve')) {
    const ids = String(arg('resolve') || '').split(',').map(x => x.trim()).filter(x => /^\d+$/.test(x));
    if (!ids.length) throw new Error('Podaj številke prijav: --resolve 12,13');
    const done = await (await rest()).restPatch(`herodle_group_reports?id=in.(${ids.join(',')})`, { resolved: true });
    console.log(`Rešenih prijav: ${done.length} od ${ids.length}`);
    return;
  }
  const rows = arg('in') ? JSON.parse(readFileSync(arg('in'), 'utf8')).filter(r => !r.resolved)
    : await (await rest()).restGet('herodle_group_reports?resolved=is.false&select=id,date,mode,group_id,hero_id,reason,note&order=id');
  if (!rows.length) { console.log('Ni odprtih prijav.'); return; }
  const label = new Map(buildCategories(HEROES).map(c => [c.id, c.label])), name = new Map(HEROES.map(h => [h.id, h.name]));
  for (const e of groupReports(rows)) {
    console.log(`\n${e.ids.length}× ${label.get(e.group) || '(kategorije ni več)'} [${e.group}]${e.hero ? ` · ${name.get(e.hero) || e.hero}` : ''} · ${REASON[e.reason] || e.reason}`);
    console.log(`   dnevi: ${e.dates.join(', ')} · prijave: ${e.ids.join(',')}`);
    // opombe pišejo igralci: samo besedilo, brez krmilnih znakov
    for (const n of e.notes) console.log(`   »${n.replace(/[\x00-\x1f\x7f-\x9f]/g, ' ')}«`);
    console.log(`   predlog: ${e.fix}`);
  }
}

if (/herodle-reports\.mjs$/.test(process.argv[1] || '')) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
