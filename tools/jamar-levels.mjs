/* =====================================================================
   JAMAR — orodje za nivoje (Node):
   node tools/jamar-levels.mjs --check [id …]    format, entitete v steni, dosegljivost, 1,4 × kvota, obtičala mesta, rešitve
   node tools/jamar-levels.mjs --stats           hrana, kvota, razmerje, skrivnosti, čas rešitve, cilji
   node tools/jamar-levels.mjs --ascii <id>      nivo v terminal (entitete s črkami)
   node tools/jamar-levels.mjs --solve [id …]    poišči rešitve → games/jamar/solutions/<id>.js (poženi po vsaki spremembi nivoja ali balance.js)
        --round2: rešitev 2. kroga → solutions/r2-<id>.js · --par: izmeri še hitro rešitev in zapiši cilja medalj (par) v JSON · --verbose: potek
   node tools/jamar-levels.mjs --daily 300 [--bot 100] [--od 2026-12-01]   dnevni nivoji iz kosov: poštenost in bot (glej jamar-daily.mjs)
   ===================================================================== */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { validateLevel, prepLevel } from '../games/jamar/levels.js';
import { fairness } from '../games/jamar/nav.js';
import { FOOD, EN } from '../games/jamar/balance.js';
import { solve, toCmd, compileCmd } from '../games/jamar/bot.js';
import { simInit, simStep, stateHash } from '../games/jamar/sim.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Jamar: nivoji');   // napredek v Orodjarni

const DIR = new URL('../games/jamar/levels/', import.meta.url), SOL = new URL('../games/jamar/solutions/', import.meta.url);
const argv = process.argv.slice(2), flag = f => argv.includes('--' + f), ids = argv.filter(a => !a.startsWith('--'));
const index = JSON.parse(readFileSync(new URL('index.json', DIR), 'utf8'));
const load = id => JSON.parse(readFileSync(new URL(id + '.json', DIR), 'utf8'));
const list = flag('daily') ? [] : (ids.length ? ids : index.levels).map(load);
const sol = async id => { const f = new URL(id + '.js', SOL); return existsSync(f) ? (await import(pathToFileURL(f.pathname.replace(/^\/(\w:)/, '$1')).href + '?t=' + Date.now())).default : null; };

function replay(j, masks, round = 1) {
  const s = simInit({ level: j, mode: 'nivo', round });
  for (const m of masks) { if (s.over) break; simStep(s, m); }
  return s;
}

if (flag('daily')) {
  const num = (f, d) => { const v = argv[argv.indexOf('--' + f) + 1]; return argv.includes('--' + f) && v ? v : d; };
  const { dailyReport } = await import('./jamar-daily.mjs');
  process.exitCode = (await dailyReport(+num('daily', 300), +num('bot', 100), num('od', '2026-12-01'))) ? 1 : 0;
} else if (flag('ascii')) {
  const G = { start: 'S', izhod: 'E', kt: 'K', hrana: 'o', bonus: '$', crka: 'J', skrivnost: '', splav: '_', padajoca: '_', skrita: ':', skala: '@', sef: 'B', napis: 'i', kristal: '*', kapnik: 'v', ribe: 'r', panj: 'P', kremen: 'k' };
  for (const j of list) {
    const g = j.tiles.map(r => [...r]);
    for (const e of j.entities) { const c = G[e.type] ?? e.type[0]; if (c) g[e.y][e.x] = c; }
    console.log(`${j.id} ${j.name} (${j.w} × ${j.h})\n` + g.map((r, y) => String(y).padStart(2) + ' ' + r.join('')).join('\n'));
  }
} else if (flag('solve')) {
  for (const j of list) {
    const t0 = Date.now(), log = flag('verbose') ? m => console.log('  ' + m) : undefined;
    try {
      if (flag('round2')) { const r = solve(j, { round: 2, want: Math.round(j.quota * 1.1), log }); console.log(`${j.id} 2. krog: ${(r.s.frames / 60).toFixed(1)} s, hrana ${r.s.food}/${j.quota}, smrti ${r.s.deaths}, točke ${r.s.score}`); writeSol(j, r.masks, 2); continue; }
      if (j.bonus) { writeSol(j, bonusRun(j)); console.log(`${j.id}: bonus soba`); continue; }
      // človeški tempo: trajanje mora biti v oknu 2–4 min
      let s, masks;
      for (let i = 0, pace = 30; i < 9; i++) {
        ({ s, masks } = solve(j, { all: true, want: Infinity, pace, log }));
        if (s.frames < 7400) pace += 25; else if (s.frames > 14200) pace = Math.max(0, pace - 18); else break;
      }
      console.log(`${j.id}: ${(s.frames / 60).toFixed(1)} s, hrana ${s.food}/${j.quota}, skrivnosti ${s.sec.toString(2)}, srčki ${s.p.hp}, smrti ${s.deaths}, točke ${s.score} (${((Date.now() - t0) / 1000).toFixed(0)} s računanja)`);
      writeSol(j, masks);
      if (flag('par')) {
        let f; try { f = solve(j, {}).s.frames / 60; } catch { f = (s.frames / 60) * 0.62; }      // hitra rešitev ni uspela: ocena
        const par = { silver: Math.ceil((f * 1.55) / 5) * 5, gold: Math.ceil((f * 1.2) / 5) * 5 };
        const file = new URL(j.id + '.json', DIR);
        writeFileSync(file, readFileSync(file, 'utf8').replace(/"par": \{[^}]*\}/, () => `"par": ${JSON.stringify(par)}`));
        console.log(`   hitra rešitev ${f.toFixed(1)} s → srebro ${par.silver} s, zlato ${par.gold} s`);
      }
    } catch (e) { console.log(`${j.id}: ✘ ${e.message} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exitCode = 1; }
  }
} else {
  let bad = 0;
  for (const j of list) {
    const err = validateLevel(j);
    if (!err.length) {
      const L = prepLevel(j), r = fairness(L, { FOOD, EN }), x = await sol(j.id);
      err.push(...r.errors);
      if (!j.bonus) err.push(...fairness(prepLevel(j, 2), { FOOD, EN }).errors.map(m => '2. krog: ' + m));
      const y = await sol('r2-' + j.id);
      if (y) { const s = replay(j, compileCmd(y.cmd), 2); if (!s.won || y.hash !== L.hash) err.push('rešitev 2. kroga ne uspe'); }
      let t = '—';
      if (!x) err.push('ni skriptne rešitve'); else {
        const s = replay(j, compileCmd(x.cmd));
        t = (s.frames / 60).toFixed(0) + ' s';
        if (x.hash !== L.hash) err.push('rešitev je za drugo različico nivoja (poženi --solve)');
        if (!s.won || s.deaths) err.push(`rešitev ne uspe (${s.phase}, smrti ${s.deaths})`);
        else if (!j.bonus && (s.frames < 7200 || s.frames > 14400)) err.push(`rešitev traja ${t} (želeno 2–4 min)`);
      }
      if (flag('stats') || flag('check')) console.log(`${err.length ? '✘' : '✔'} ${j.id.padEnd(8)} ${j.name.padEnd(18)} ${j.w}×${j.h}  hrana ${r.food} (s skrito ${r.all}) / kvota ${j.quota} = ${r.ratio.toFixed(2)}  skrivnosti ${L.secrets.length}  sovražniki ${L.enemies.length}  rešitev ${t}  par ${j.par ? `${j.par.silver}/${j.par.gold} s` : '—'}  vozlišč ${r.nodes}`);
    }
    if (err.length) { bad++; for (const e of err) console.log(`    ${j.id}: ${e}`); }
  }
  console.log(bad ? `${bad} nivojev z napakami` : 'vse v redu');
  if (bad) process.exitCode = 1;
}

/** Bonus soba: preprost lovec — teče proti najbližji hrani. */
function bonusRun(j) {
  const s = simInit({ level: j, mode: 'nivo' }), masks = [];
  while (!s.over) {
    let m = 0;
    if (s.phase === 'play') {
      const f = s.fo.filter(x => !x.on || x.t > 60).sort((a, b) => Math.abs(a.x - s.p.x) + (s.p.y - a.y) * 0.8 - Math.abs(b.x - s.p.x) - (s.p.y - b.y) * 0.8)[0];
      if (f && Math.abs(f.x - s.p.x) > 400) m = f.x > s.p.x ? 2 : 1;
    }
    simStep(s, m); masks.push(m);
  }
  return masks;
}
function writeSol(j, masks, round = 1) {
  const s = replay(j, masks, round), L = prepLevel(j), file = (round === 2 ? 'r2-' : '') + j.id;
  const words = toCmd(masks).split(' '), lines = [];
  for (let i = 0; i < words.length; i += 24) lines.push(words.slice(i, i + 24).join(' '));
  writeFileSync(new URL(file + '.js', SOL), `/* JAMAR — skriptna rešitev nivoja ${j.id}${round === 2 ? ' v 2. krogu' : ''} (ustvari: node tools/jamar-levels.mjs --solve ${round === 2 ? '--round2 ' : ''}${j.id}).\n   Ukazi: tipke (L R U D J A, pika = nič) + število sličic, npr. RJ18 = desno in skok 18 sličic. Glej bot.js (compileCmd). */\nexport default {\n  id: '${j.id}', hash: '${L.hash}', frames: ${s.frames}, score: ${s.score}, state: '${stateHash(s)}',\n  cmd: \`\n${lines.map(l => '    ' + l).join('\n')}\`,\n};\n`);
}
