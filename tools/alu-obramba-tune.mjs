/* =====================================================================
   Alu obramba — uglaševanje: avtopilot odigra vse nivoje kampanje (s stroji, ki so
   takrat odklenjeni, 6 rež) in N dnevnih izzivov.
     node tools/alu-obramba-tune.mjs [--daily 200] [--only 2-10] [--seeds 5] [--free]
   ===================================================================== */
import { readFile } from 'node:fs/promises';
import { createState, step, progressOf, survived, nextRound } from '../games/alu-obramba/sim.js';
import { createAutopilot } from '../games/alu-obramba/autopilot.js';
import { allowedUnits, validateLevel } from '../games/alu-obramba/level.js';
import { dailyLevel, freeLevel } from '../games/alu-obramba/daily.js';
import { SKIP, overtimeLevel, survivalLevel, SURV_WORLDS, MINIS, miniLevel } from '../games/alu-obramba/modes.js';
import { resultOf } from '../games/alu-obramba/score.js';
import { ENEMY_IDS } from '../games/alu-obramba/enemies.js';
import { UNIT_IDS, CAMP_IDS } from '../games/alu-obramba/units.js';

import { CRATES, REVERSE, solveCrates, solveReverse, crateEndless, reverseEndless } from '../games/alu-obramba/puzzles.js';
import { B } from '../games/alu-obramba/balance.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Alu obramba: ravnovesje');   // napredek v Orodjarni

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const base = new URL('../games/alu-obramba/levels/', import.meta.url);
const read = async f => JSON.parse(await readFile(new URL(f, base), 'utf8'));
const idx = await read('index.json');
const levels = await Promise.all(idx.worlds.flatMap(w => w.levels).map(read));

function play(level, o = {}) {
  const st = createState(level, o), ap = createAutopilot();
  let peak = 0;
  while (!st.over && st.step < 30 * 60 * 20) { step(st, ap(st)); if (st.enemies.length > peak) peak = st.enemies.length; }
  return { st, peak };
}
const line = (id, { st, peak }) => {
  const r = resultOf(st);
  const t = Math.round(st.step / 30);
  return `${r.won ? '✔' : '✘'} ${id.padEnd(5)} ${'★'.repeat(r.stars).padEnd(3)} ${String(r.score).padStart(5)} t ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} viličarji ${st.stats.mowersUsed} izgube ${st.stats.lost} ingoti ${st.ingots} največ ${peak}${r.won ? '' : ` ${st.over?.reason} ${Math.round(progressOf(st) * 100)} %`}  ${Object.entries(st.stats.placed).map(([k, n]) => k + ' ' + n).join(', ')}`;
};

const only = arg('only', ''), seeds = +arg('seeds', 1);
const unlocked = ['stiskalnica'];
for (const L of levels) {
  const err = validateLevel(L);
  if (err.length) console.log('NAPAKA', err.join('; '));
  if (!only || only === L.id) for (let s = 0; s < seeds; s++) console.log(line(L.id, play(L, { seed: s ? L.id + '#' + s : L.id, allowed: allowedUnits(L, unlocked), slots: 6 })));
  for (const u of [].concat(L.reward?.unit || [])) unlocked.push(u);
}
const on = n => process.argv.includes('--' + n) || process.argv.includes('--vse') && n !== 'zreb';
if (on('nadure')) for (const L of levels) { const O = overtimeLevel(L); if (!only || only === L.id) console.log(line(O.id, play(O, { seed: O.id, allowed: allowedUnits(O, CAMP_IDS), slots: 8 })), O.locked ? '[' + O.locked.join(' ') + ']' : ''); }
if (on('zreb')) for (const L of levels) { let i = 0; for (; i < 40; i++) { SKIP[L.id] = i; const O = overtimeLevel(L); if (resultOf(play(O, { seed: O.id, allowed: allowedUnits(O, CAMP_IDS), slots: 8 }).st).won) break; } if (i) console.log(`'${L.id}': ${i},`); if (!i) delete SKIP[L.id]; }
if (on('uganke')) {
  for (const L of CRATES) console.log(L.id, solveCrates(L) ? '✔' : '✘', validateLevel(L).join(';'));
  for (const L of REVERSE) { const t0 = Date.now(), s = solveReverse(L); console.log(`'${L.id}': ${s ? Math.ceil(s.cost * B.reverse.slack / 25) * 25 : '✘'},`, s ? s.plan.map(q => q.p.join('+')).join(' | ') : '', Date.now() - t0 + ' ms', validateLevel(L).join(';')); }
  let t0 = Date.now();
  for (let i = 0; i < 100; i++) crateEndless(1 + i % 20, 's' + i);
  console.log('zaboji', (Date.now() - t0) / 100, 'ms'); t0 = Date.now();
  for (let i = 0; i < 100; i++) reverseEndless(1 + i % 20, 's' + i);
  console.log('obrat', (Date.now() - t0) / 100, 'ms');
}
if (on('mini')) for (const m of MINIS) { const L = miniLevel(m.id), err = validateLevel(L); if (err.length) console.log('NAPAKA', err.join('; ')); console.log(line(m.id, play(L, { seed: L.id, allowed: allowedUnits(L, CAMP_IDS), slots: 8 }))); }
if (on('prezivetje')) for (const w of SURV_WORLDS) for (let s = 0; s < 3; s++) {
  const L = survivalLevel(w, 0, s), st = createState(L, { seed: L.id + s, allowed: allowedUnits(L, CAMP_IDS), slots: 8 }), ap = createAutopilot();
  while (!st.over && st.round < 14) { if (st.phase === 'premor') nextRound(st, survivalLevel(w, st.round, s), L.id + s + ':' + st.round); step(st, ap(st)); }
  console.log(L.id, 'valovi', survived(st), st.over?.reason || '(ustavljeno)', Math.round(st.step / 30) + ' s', st.units.length);
}
const nd = +arg('daily', only ? 0 : 200);
if (nd) {
  let won = 0, stars = 0;
  const t0 = Date.now(), lost = [];
  for (let i = 0; i < nd; i++) {
    const day = new Date(Date.UTC(2026, 11, 15 + i)).toISOString().slice(0, 10);
    const p = play(dailyLevel(day), { seed: day });
    const r = resultOf(p.st);
    if (r.won) { won++; stars += r.stars; } else lost.push(day + ' ' + dailyLevel(day).special + (p.st.L.night ? ' (noč)' : '') + ' ' + (p.st.L.mod || '') + ' ' + Math.round(progressOf(p.st) * 100) + ' % ' + p.st.L.given.join(' '));
  }
  console.log(`dnevni: ${won}/${nd} (${(won / nd * 100).toFixed(1)} %), povprečno ${(stars / Math.max(1, won)).toFixed(2)} zvezdice, ${((Date.now() - t0) / nd).toFixed(0)} ms na izziv`);
  if (process.argv.includes('--lost')) for (const l of lost) console.log('  ✘ ' + l);
  else { const by = {}; for (const l of lost) { const k = l.slice(11).split(/ \d+ %/)[0]; by[k] = (by[k] || 0) + 1; } console.log('  porazi:', Object.entries(by).map(([k, n]) => k + ' ' + n).join(', ') || '—'); }
}
if (process.argv.includes('--free')) for (const diff of ['lahka', 'normalna', 'tezka', 'peklenska']) for (const waves of [10, 20, 40]) {
  const L = freeLevel({ world: 1, waves, diff, pool: ENEMY_IDS.filter(k => k !== 'velikan'), start: 100, seed: 'test' });
  console.log(diff, waves, line('', play(L, { seed: 'test', allowed: allowedUnits(L, UNIT_IDS), slots: 8 })));
}
