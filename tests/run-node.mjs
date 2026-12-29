// Zagon testov brez brskalnika:
//   node tests/run-node.mjs               vsi testi (~4 min, eno jedro polno obremenjeno) — enkrat, pred commitom kode
//   node tests/run-node.mjs jamar kolo    samo testi teh iger (začetek imena testa ali id igre)
//   node tests/run-node.mjs --hitro       vsi razen dolgih simulacij (SLOW spodaj); združljivo z imeni iger
import { readFile } from 'node:fs/promises';
import { runAll } from './tests.js';
import { planckNode } from './planck-node.mjs';
import { opravilo, casi, shraniCase } from '../tools/lib/napredek.mjs';
import { marks } from '../games/optikova-hisa/rewards.js';
import { marks as gostilnaMarks } from '../games/vrazja-gostilna/rewards.js';
import { createGame as createGostilna } from '../games/vrazja-gostilna/engine/game.js';

/* Dolge simulacije (čez ~3 s), ki jih --hitro izpusti. Nov dolg test dodaj sem (izpis »Najdaljši« na koncu pomaga). */
const SLOW = [
  'jamar 2: dnevni nivo', 'jamar 2: DRUGI LOV', 'jamar: nivoji so veljavni', 'alu 2: generator ugank', 'alu: dnevni izziv',
  'gneca: dnevni nivo', 'gneca 2: avtopilot', 'svetisce: bot reši', 'patrulja: bot brez nesmrtnosti', 'arkana dvoboj: protokol', 'arkana tv: gledalec', 'herodle7: Vsiljivec — 2000',
  'aluminijada izzivi: rešljivost', 'aluminijada izzivi: okno strela', 'aluminijada boti: 100 položajev', 'aluminijada boti: Mojster', 'aluminijada mreza dolgo', 'aluminijada mreza: odhod in osvežitev vodje med', 'aluminijada tv dolgo', 'aluminijada ozemlja: Griči', 'aluminijada ozemlja: Otoki', 'aluminijada ozemlja: Jama', 'aluminijada ozemlja: Stolpi', 'aluminijada ozemlja: Hala', 'aluminijada ozemlja: Zima', 'kazino: RTP', 'alu 3: bot proti botu',
];
const args = process.argv.slice(2);
const fast = args.includes('--hitro');
const only = args.filter(a => a !== '--hitro');
const bad = only.filter(a => a.startsWith('-'));
if (bad.length) { console.error(`Neznana možnost: ${bad.join(' ')} (na voljo: --hitro in imena iger)`); process.exit(2); }
const matches = (name, a) => name.startsWith(a) || a.startsWith(name.split(/[ :]/)[0] + '-');   // alu-obramba → »alu: …«
const skipped = [], hit = new Set(), times = [];
const pick = name => {
  if (only.length) {
    const m = only.filter(a => matches(name, a));
    if (!m.length) return false;
    m.forEach(a => hit.add(a));
  }
  if (fast && SLOW.some(p => name.startsWith(p))) { skipped.push(name); return false; }
  return true;
};

const root = new URL('../', import.meta.url);
const games = JSON.parse(await readFile(new URL('games.json', root), 'utf8'));
const schema = JSON.parse(await readFile(new URL('games.schema.json', root), 'utf8'));
const schemaSql = await readFile(new URL('supabase/schema.sql', root), 'utf8');
const kIdx = JSON.parse(await readFile(new URL('games/krogla/levels/index.json', root), 'utf8'));
const kroglaLevels = await Promise.all(kIdx.levels.map(async f => JSON.parse(await readFile(new URL('games/krogla/levels/' + f, root), 'utf8'))));

const kroglaCups = JSON.parse(await readFile(new URL('games/krogla/levels/cups.json', root), 'utf8'));

const rIdx = JSON.parse(await readFile(new URL('games/rusilec/arenas/index.json', root), 'utf8'));
const rusilecArenas = await Promise.all(rIdx.arenas.map(async f => JSON.parse(await readFile(new URL('games/rusilec/arenas/' + f, root), 'utf8'))));

const fIdx = JSON.parse(await readFile(new URL('games/frnikole/tracks/index.json', root), 'utf8'));
const frnikoleTracks = await Promise.all(fIdx.tracks.map(async f => JSON.parse(await readFile(new URL('games/frnikole/tracks/' + f, root), 'utf8'))));

const dIdx = JSON.parse(await readFile(new URL('games/dirka/tracks/index.json', root), 'utf8'));
const dirkaTracks = await Promise.all(dIdx.tracks.map(async f => JSON.parse(await readFile(new URL('games/dirka/tracks/' + f, root), 'utf8'))));

const sIdx = JSON.parse(await readFile(new URL('games/skoki/hills/index.json', root), 'utf8'));
const skokiHills = await Promise.all(sIdx.hills.map(async f => JSON.parse(await readFile(new URL('games/skoki/hills/' + f, root), 'utf8'))));
const skokiParams = JSON.parse(await readFile(new URL('games/skoki/physics-params.json', root), 'utf8'));
const skokiSql = await readFile(new URL('supabase/games/skoki.sql', root), 'utf8');
const jIdx = JSON.parse(await readFile(new URL('games/jamar/levels/index.json', root), 'utf8'));
const jamarLevels = await Promise.all(jIdx.levels.map(async id => JSON.parse(await readFile(new URL(`games/jamar/levels/${id}.json`, root), 'utf8'))));
const jamarChunks = Object.fromEntries(await Promise.all(['gozd', 'jame', 'led', 'vulkan'].map(async t => [t, JSON.parse(await readFile(new URL(`games/jamar/chunks/${t}.json`, root), 'utf8'))])));
const jamarSql = await readFile(new URL('supabase/games/jamar.sql', root), 'utf8');
const koloSql = await readFile(new URL('supabase/games/kolo.sql', root), 'utf8');
const skokiRef = JSON.parse(await readFile(new URL('tests/fixtures/skoki-ref.json', root), 'utf8'));
const skokiBotRef = JSON.parse(await readFile(new URL('tests/fixtures/skoki-bot-ref.json', root), 'utf8'));
const skokiCareerOld = JSON.parse(await readFile(new URL('tests/fixtures/skoki-career-old.json', root), 'utf8'));

const herodleFixture = JSON.parse(await readFile(new URL('tests/fixtures/herodle-compare.json', root), 'utf8'));
const herodleHeroesSql = await readFile(new URL('supabase/games/herodle-heroes.sql', root), 'utf8');
const herodleHintsSql = await readFile(new URL('supabase/games/herodle-hints.sql', root), 'utf8');
const herodleOfflineV1 = JSON.parse(await readFile(new URL('tests/fixtures/herodle-offline-v1.json', root), 'utf8'));
const herodleOfflineV2 = JSON.parse(await readFile(new URL('tests/fixtures/herodle-offline-v2.json', root), 'utf8'));
const herodleOfflineV3 = JSON.parse(await readFile(new URL('tests/fixtures/herodle-offline-v3.json', root), 'utf8'));
const herodleFill = JSON.parse(await readFile(new URL('tests/fixtures/herodle-fill.json', root), 'utf8'));
const herodleStages = JSON.parse(await readFile(new URL('tests/fixtures/herodle-stages.json', root), 'utf8'));
const herodleGroups4 = JSON.parse(await readFile(new URL('tests/fixtures/herodle-groups-4x4.json', root), 'utf8'));
const herodleGroupRules = JSON.parse(await readFile(new URL('tests/fixtures/herodle-groups-rules.json', root), 'utf8'));
const herodleSql = await readFile(new URL('supabase/games/herodle.sql', root), 'utf8');

const aluIdx = JSON.parse(await readFile(new URL('games/alu-obramba/levels/index.json', root), 'utf8'));
const aluLevels = await Promise.all(aluIdx.worlds.flatMap(w => w.levels).map(async f => JSON.parse(await readFile(new URL('games/alu-obramba/levels/' + f, root), 'utf8'))));
const aluCoop = await Promise.all(JSON.parse(await readFile(new URL('games/alu-obramba/levels/coop/index.json', root), 'utf8')).levels.map(async f => JSON.parse(await readFile(new URL('games/alu-obramba/levels/coop/' + f, root), 'utf8'))));
const gIdx = JSON.parse(await readFile(new URL('games/gneca/levels/index.json', root), 'utf8'));
const gnecaLevels = await Promise.all(gIdx.sets.flatMap(s => s.levels).map(async f => JSON.parse(await readFile(new URL('games/gneca/levels/' + f, root), 'utf8'))));

const advent = JSON.parse(await readFile(new URL('shared/advent.json', root), 'utf8'));

const kazinoGolden = JSON.parse(await readFile(new URL('tests/kazino-golden.json', root), 'utf8'));
const kazinoSql = await readFile(new URL('supabase/games/kazino.sql', root), 'utf8');
const arkanaGolden = JSON.parse(await readFile(new URL('tests/arkana-golden.json', root), 'utf8'));
const arkanaSql = await readFile(new URL('supabase/games/arkana.sql', root), 'utf8');

const mIdx = JSON.parse(await readFile(new URL('games/motorist/tracks/index.json', root), 'utf8'));
const motoristAll = await Promise.all(mIdx.sets.flatMap(s => s.tracks).map(async f => JSON.parse(await readFile(new URL('games/motorist/tracks/' + f, root), 'utf8'))));
const motoristTracks = motoristAll.filter(t => t.set <= 2);
const motoristDaily = JSON.parse(await readFile(new URL('games/motorist/tracks/daily.json', root), 'utf8'));
const motoristCups = JSON.parse(await readFile(new URL('games/motorist/tracks/cups.json', root), 'utf8'));
const motoristSql = await readFile(new URL('supabase/games/motorist.sql', root), 'utf8');
const minigolf3dHoles = JSON.parse(await readFile(new URL('godot/minigolf3d/holes/index.json', root), 'utf8'));
const planck = await planckNode();

// literalni ključi dosežkov v kodi iger (test skladnosti s katalogom shared/achievements.js)
const { readdir } = await import('node:fs/promises');
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'tests') continue;
    const p = new URL(e.name + (e.isDirectory() ? '/' : ''), dir);
    if (e.isDirectory()) out.push(...await walk(p)); else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const codeAch = [];
const ACH_RE = [/\bunlock\(\s*'([a-z0-9_-]+)'/g, /\bach\.push\(\s*'([a-z0-9_-]+)'\s*\)/g, /const ach = \['([a-z0-9_-]+)'\]/g,
  /achievements: n => \(.*?\['([a-z0-9_-]+)'\]/g, /&& \{ key: '([a-z0-9_-]+)' \}/g, /\bunlock\([^)]*\? '([a-z0-9_-]+)' : '[a-z0-9_-]+'\)/g,
  /\bunlock\([^)]*\? '[a-z0-9_-]+' : '([a-z0-9_-]+)'\)/g];
// čiste funkcije, ki vrnejo seznam ključev dosežkov (logic.js, cups.js): out.push('…') in [prag, '…']
const ACH_RE_LOGIC = [/\bout\.push\('([a-z0-9_-]+)'\)/g, /\[\d+, '([a-z0-9_-]+)'\]/g];
for (const f of await walk(new URL('games/', root))) {
  const rel = f.href.slice(root.href.length);
  const game = rel.split('/')[1];
  const src = await readFile(f, 'utf8');
  for (const re of ACH_RE) for (const m of src.matchAll(re)) codeAch.push({ game, key: m[1], file: rel });
  if (/\/(logic|cups)\.js$/.test(rel)) for (const re of ACH_RE_LOGIC) for (const m of src.matchAll(re)) codeAch.push({ game, key: m[1], file: rel });
}
for (const m of (await readFile(new URL('recap.js', root), 'utf8')).matchAll(/unlock\('([a-z0-9_-]+)', \{ game: 'hub'/g)) codeAch.push({ game: 'hub', key: m[1], file: 'recap.js' });
// Herodex: mejniki zbirke (collection.js → ach: '…'), Krogla: pokali (cups.json → ach)
for (const m of (await readFile(new URL('games/herodle/collection.js', root), 'utf8')).matchAll(/ach: '([a-z0-9_-]+)'/g)) codeAch.push({ game: 'herodle', key: m[1], file: 'games/herodle/collection.js' });
// Herodle: sezone in liga tedna (seasons.js, league.js — čiste funkcije vrnejo ključe)
const hdSeasons = await import('../games/herodle/seasons.js'), hdLeague = await import('../games/herodle/league.js');
for (const key of [...hdSeasons.seasonAchievements(Object.fromEntries(hdSeasons.THEMES.map((_, i) => [`2027-${String(i + 1).padStart(2, '0')}`, { sp: 300, tier: 3 }]))), ...hdLeague.winAchievements(10)]) codeAch.push({ game: 'herodle', key, file: 'games/herodle/seasons.js, league.js' });
// Optikova hiša: dosežki iz napredka (rewards.js → marks) in iz tabele korakov (['unlock', '…'])
for (const key of Object.keys(marks({ rooms: {}, mixed: {}, shards: [], ends: [] }, { last: {} }))) codeAch.push({ game: 'optikova-hisa', key, file: 'games/optikova-hisa/rewards.js' });
for (const m of (await readFile(new URL('games/optikova-hisa/rewards.js', root), 'utf8')).matchAll(/\['unlock', '([a-z0-9_-]+)'\]/g)) codeAch.push({ game: 'optikova-hisa', key: m[1], file: 'games/optikova-hisa/rewards.js' });
// Vražja gostilna: dosežki iz končnega stanja (rewards.js → marks)
for (const key of Object.keys(gostilnaMarks(createGostilna({ players: [{ name: 'A' }, { name: 'B' }] }), 0, 1))) codeAch.push({ game: 'vrazja-gostilna', key, file: 'games/vrazja-gostilna/rewards.js' });
for (const c of kroglaCups.cups || []) if (c.ach) codeAch.push({ game: 'krogla', key: c.ach, file: 'games/krogla/levels/cups.json' });

// Aluminijada: dosežki iz končnega stanja (play/nagrade.js → dosezki)
for (const m of /export function dosezki[\s\S]*?\n}/.exec(await readFile(new URL('games/aluminijada/play/nagrade.js', root), 'utf8'))[0].matchAll(/^    '?([a-z-]+)'?: /gm)) codeAch.push({ game: 'aluminijada', key: m[1], file: 'games/aluminijada/play/nagrade.js' });
const aluNagrade = await import('../games/aluminijada/play/nagrade.js');
for (const key of [...Object.values(aluNagrade.DOSEZKI_KAMPANJE), aluNagrade.VSE_ZVEZDICE, 'domaci-teren', 'pet-od-petih', 'teden-v-hali', 'ena-in-konec']) codeAch.push({ game: 'aluminijada', key, file: 'games/aluminijada/play/nagrade.js' });

/* Napredek za Orodjarno: preostali čas iz trajanj prejšnjih zagonov. Kratkih testov ne zapisuje vsakega posebej. */
const N = opravilo('testi', 'Testi: ' + (only.length ? only.join(', ') : fast ? 'hitri' : 'vsi')), CASI = casi();
let ostane = null, znano = false, zapisano = 0;   // znano: trajanja vsaj 90 % testov, sicer bi bila ocena prenizka
const onStart = (name, i, list) => {
  if (ostane == null) { ostane = list.reduce((v, t) => v + (CASI[t.name] || 0), 0); znano = list.filter(t => CASI[t.name] != null).length >= list.length * 0.9; }
  if (i && Date.now() - zapisano < 250 && CASI[name] < 100) return;
  N.stanje({ n: i, od: list.length, zdaj: name, ostane: znano ? ostane : null });
  zapisano = Date.now();
};
const onTime = (name, ms) => { times.push([ms, name]); ostane -= CASI[name] || 0; CASI[name] = ms; };
const onFail = (name, e) => N.napaka(name + '\n' + e.message);

const t0 = Date.now();
const { fails, passed } = await runAll(console.log, { games, schema, schemaSql, kroglaLevels, kroglaCups, rusilecArenas, herodleFixture, herodleHeroesSql, herodleHintsSql, herodleOfflineV1, herodleOfflineV2, herodleOfflineV3, herodleFill, herodleStages, herodleGroups4, herodleGroupRules, herodleSql, frnikoleTracks, dirkaTracks, skokiHills, skokiParams, skokiSql, skokiRef, skokiBotRef, skokiCareerOld, gnecaLevels, aluLevels, aluCoop, advent, kazinoGolden, kazinoSql, arkanaGolden, arkanaSql, motoristTracks, motoristAll, motoristDaily, motoristCups, motoristSql, minigolf3dHoles, codeAch, planck, motoristExact: true, svetisceSeeds: 200, patruljaSeeds: 200, koloSeeds: 100, koloFull: true, koloSql, jamarLevels, jamarChunks, jamarSql, jamarSeeds: 42, jamarBots: 6 }, { pick, onTime, onStart, onFail });
shraniCase(CASI);
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
const top = times.filter(t => t[0] >= 3000).sort((a, b) => b[0] - a[0]).slice(0, 5);
if (top.length) console.log('Najdaljši: ' + top.map(([ms, n]) => `${(ms / 1000).toFixed(0)} s ${n.slice(0, 40)}`).join(' · '));
if (skipped.length) console.log(`Izpuščeno zaradi --hitro: ${skipped.length} dolgih simulacij.`);
const none = only.filter(a => !hit.has(a));
if (none.length) console.error(`Za »${none.join('«, »')}« ni nobenega testa.`);
N.stanje({ n: passed + fails, od: passed + fails, zdaj: '' });
N.konec(fails || none.length ? 'napaka' : 'ok', fails ? `neuspešnih: ${fails} od ${passed + fails}` : none.length ? `ni testov za: ${none.join(', ')}` : `uspešnih: ${passed}`);
process.exit(fails || none.length || !(passed + fails) ? 1 : 0);
