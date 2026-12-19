/* =====================================================================
   JAMAR — preverjanje dnevnih nivojev (kliče ga jamar-levels.mjs --daily N [--bot M] [--od YYYY-MM-DD]).
   Vsak od N dni: gradnja, format, stiki, dosegljivost hrane in izhoda, hrana ≥ 1,4 × kvota (--daily).
   Bot (privzeto prvih 100 dni): igra brez neranljivosti, kot igralec — izidi po temah. Teče v delovnih nitih.
   ===================================================================== */
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { buildDaily, dailyTheme, THEMES, THEME_NAMES } from '../games/jamar/daily.js';
import { validateLevel, prepLevel } from '../games/jamar/levels.js';
import { fairness } from '../games/jamar/nav.js';
import { FOOD, EN } from '../games/jamar/balance.js';
import { solve } from '../games/jamar/bot.js';

const lib = Object.fromEntries(THEMES.map(t => [t, JSON.parse(readFileSync(new URL(`../games/jamar/chunks/${t}.json`, import.meta.url), 'utf8'))]));
export const dayOf = (from, i) => new Date(Date.parse(from + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
export function checkDay(day) {
  const j = buildDaily(day, lib[dailyTheme(day)]), errors = validateLevel(j);
  if (errors.length) return { j, errors, ratio: 0 };
  const r = fairness(prepLevel(j), { FOOD, EN });
  return { j, errors: r.errors, ratio: r.ratio };
}
export function botDay(day) {
  const j = buildDaily(day, lib[dailyTheme(day)]);
  let why = '';
  for (const o of [{}, { want: Math.round(j.quota * 1.15) }, { max: 6000 }, { max: 6000, pace: 12 }]) {
    try { const { s } = solve(j, { ...o, mode: 'dnevni' }); if (s.won) return { ok: true, sec: s.frames / 60, deaths: s.deaths, score: s.score }; why = `${s.phase} pri x=${s.p.x >> 10}`; } catch (e) { why = e.message; }
  }
  return { ok: false, why };
}
export async function dailyReport(n, bots, from) {
  const days = Array.from({ length: n }, (_, i) => dayOf(from, i)), stat = Object.fromEntries(THEMES.map(t => [t, { n: 0, bad: 0, bot: 0, ok: 0, sec: 0 }]));
  let bad = 0, lo = 9;
  for (const d of days) { const r = checkDay(d), s = stat[r.j.theme]; s.n++; lo = Math.min(lo, r.ratio); if (r.errors.length) { bad++; s.bad++; console.log(`✘ ${d} (${r.j.theme}): ${r.errors.slice(0, 3).join(' · ')}\n    ${r.j.parts.join(' ')}`); } }
  console.log(`${n - bad}/${n} dnevnih nivojev je poštenih (najmanj hrane: ${lo.toFixed(2)} × kvota)`);
  if (bots) {
    const queue = days.slice(0, bots), t0 = Date.now();
    await Promise.all(Array.from({ length: Math.min(bots, Math.max(1, availableParallelism() - 2)) }, () => new Promise((res, rej) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { bot: true } });
      const next = () => { const d = queue.shift(); if (d) w.postMessage(d); else { w.terminate(); res(); } };
      w.on('message', r => { const s = stat[dailyTheme(r.day)]; s.bot++; if (r.ok) { s.ok++; s.sec += r.sec; } else console.log(`  bot ✘ ${r.day} (${dailyTheme(r.day)}): ${r.why}\n    ${buildDaily(r.day, lib[dailyTheme(r.day)]).parts.join(' ')}`); next(); });
      w.on('error', rej); next();
    })));
    const ok = THEMES.reduce((a, t) => a + stat[t].ok, 0);
    console.log(`bot konča ${ok}/${bots} (${((Date.now() - t0) / 1000).toFixed(0)} s računanja)`);
    if (ok < bots * 0.9) bad++;
  }
  for (const t of THEMES) { const s = stat[t]; console.log(`  ${THEME_NAMES[t].padEnd(12)} dni ${s.n}, napak ${s.bad}${bots ? `, bot ${s.ok}/${s.bot}, povprečno ${(s.sec / Math.max(1, s.ok)).toFixed(0)} s` : ''}`); }
  return bad;
}
if (!isMainThread && workerData?.bot) parentPort.on('message', day => parentPort.postMessage({ day, ...botDay(day) }));
