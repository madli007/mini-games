/* =====================================================================
   MOTORIST — daily.js: dnevna proga iz semena in proga tedna. Čista logika, brez DOM-a.
   Proga nastane iz istih odsekov kot uradne (builder.js). Fizika se med brskalniki malo razlikuje, zato prevoznosti ne
   preverjamo pri igralcu: tools/motorist-tracks.mjs --daily vnaprej preveri nabor semen (z botom, tudi pri slabši fiziki)
   in zapiše tracks/daily.json. Igra izbere seme dneva iz nabora; če se proga ne ujema z vsoto, vzame uradno progo.
   ===================================================================== */
import { rng, hashString } from '../../shared/util.js';
import { isoWeek } from '../../shared/quests.js';
import { Builder } from './builder.js';
import { THEMES, validateTrack } from './track.js';
import { medalsFromDev } from './rules.js';

const h1 = v => Math.round(v * 10) / 10;

/** Odseki: zmerne mere, da je proga prevozna z rezervo. */
const PARTS = [
  { id: 'hribi', fn: (b, r) => b.hill(h1(r.range(12, 16)), h1(r.range(1.2, 2))).flat(6) },
  { id: 'valovi', fn: (b, r) => b.waves(r.int(3, 4), r.int(6, 7), h1(r.range(0.5, 0.7))).flat(6) },
  { id: 'stopnica', fn: (b, r) => { b.step(h1(r.range(0.4, 0.6))).flat(10); if (r() < 0.6) b.step(h1(r.range(0.4, 0.6))).flat(10); } },
  { id: 'doskok', fn: (b, r) => b.ease(10, h1(r.range(1.4, 2.2))).flat(7).step(-h1(r.range(0.7, 1.1))).flat(12) },
  { id: 'skok', fn: (b, r) => b.flat(4).jump(6, h1(r.range(1.2, 1.5)), h1(r.range(3.5, 5)), h1(r.range(0, 0.3)), 10).flat(14) },
  { id: 'hlodi', fn: (b, r) => { b.log(h1(r.range(0.2, 0.3)), true).flat(9); if (r() < 0.6) b.log(h1(r.range(0.2, 0.3)), true).flat(10); } },
  { id: 'gugalnica', fn: (b, r) => b.flat(4).seesaw(r.int(6, 7), h1(r.range(0.8, 0.9))).flat(12) },
  { id: 'most', fn: (b, r) => b.flat(4).bridge(r.int(6, 8)).flat(10) },
  { id: 'klanec', fn: (b, r) => b.ramp(8, r.int(16, 25)).flat(7).ease(10, -h1(r.range(1, 2))).flat(8) },
  { id: 'podest', fn: (b, r) => b.block(h1(r.range(2.4, 3)), h1(r.range(0.3, 0.5))).flat(12) },
  { id: 'otoka', fn: (b, r) => b.flat(4).leap(1.5).island(9, 0.8).leap(1.5, 0.1).flat(12) },
  { id: 'trak', themes: ['tovarna', 'neon'], fn: (b, r) => b.belt(r.int(10, 14), r() < 0.5 ? 3 : -3).flat(8) },
  { id: 'led', themes: ['zima'], fn: (b, r) => b.ice(r.int(8, 14)).flat(8) },
  { id: 'dvigalo', themes: ['gradbisce', 'tovarna', 'neon'], fn: (b, r) => b.lift(5, h1(r.range(2, 2.8)), 9).flat(12) },
  { id: 'zaboj', themes: ['gradbisce', 'tovarna'], fn: b => b.crate(0.6, 0.35, 15).flat(10) },
];

/** Gradnja proge iz semena (za orodje: vrne Builder z namigi). */
export function buildFromSeed(seed) {
  const r = rng('motorist:proga:' + seed), theme = r.pick(THEMES);
  const b = new Builder({ id: 'dnevna', name: 'Dnevna proga', set: 0, theme, desc: 'Nova proga vsak dan. Šteje prvi poskus.' });
  const pool = PARTS.filter(p => !p.themes || p.themes.includes(theme));
  let bag = [];
  b.flat(12);
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < 2 + (s < 2 ? 1 : 0); i++) {
      if (!bag.length) bag = r.shuffle(pool);
      bag.pop().fn(b, r);
    }
    if (s < 3) b.cp();
  }
  b.finish();
  return b;
}
export const trackSum = T => hashString(JSON.stringify([T.terrain, T.objects, T.start, T.checkpoints, T.finish])).toString(16).padStart(8, '0');

/** Dan (YYYY-MM-DD) → zaporedna številka. */
const dayNo = d => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);

/**
 * Dnevna proga. @param {string} day 'YYYY-MM-DD'
 * @param {{n:number, dev:number, sum:string}[]} pool tracks/daily.json  @param {Object[]} official uradne proge (rezerva)
 */
export function dailyTrack(day, pool, official) {
  if (pool?.length) {
    const no = dayNo(day), round = Math.floor(no / pool.length);
    const p = rng('motorist:krog:' + round).shuffle(pool)[no % pool.length];
    try {
      const T = buildFromSeed(p.n).T;
      if (trackSum(T) === p.sum && !validateTrack(T).length) return { ...T, dev: p.dev, medals: medalsFromDev(p.dev) };
    } catch { /* rezerva spodaj */ }
  }
  const t = rng('motorist:dnevna:' + day).pick(official);
  return { ...t, base: t.id };
}
export const dailySeedOf = day => 'daily:' + day;

/* ------------------------------------------------------------ niz dni */

/** Stanje dneva: { '2026-12-03': 0 (začeto) | ms }. @returns dni zapored do danes (ali včeraj, če danes še ni) */
export function dailyStreak(days, today) {
  let n = dayNo(today), k = 0;
  const done = new Set(Object.entries(days || {}).filter(e => e[1] > 0).map(e => dayNo(e[0])));
  if (!done.has(n)) n--;
  while (done.has(n)) { k++; n--; }
  return k;
}
/** Obdrži zadnjih 60 dni. */
export const trimDays = days => Object.fromEntries(Object.entries(days || {}).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 60));

/* ------------------------------------------------------------ proga tedna */

export const WEEK_MIN_PLAYS = 3;
export const weekOf = day => isoWeek(day);                 // '2026-W49'
export const weekSeed = week => 'week:' + week.replace('-W', '-');
/**
 * Izbor proge tedna med progami skupnosti (vsaj 3 igralci, veljaven dev). Vrstni red seznama ni pomemben. Strežnik izbor
 * tedna shrani (RPC motorist_weekly), da se sredi tedna ne spremeni. @returns vrstica ali null
 */
export function pickWeekly(week, rows) {
  const ok = (rows || []).filter(r => r.plays >= WEEK_MIN_PLAYS && r.dev_ms > 0 && r.dev_ms < 600000);
  if (!ok.length) return null;
  const key = r => hashString(`motorist:teden:${week}:${r.id}`);
  return ok.sort((a, b) => key(a) - key(b) || (a.id < b.id ? -1 : 1))[0];
}
/** Rezerva brez strežnika: uradna proga sklopov 2–4. */
export const weeklyOfficial = (week, tracks) => rng('motorist:teden:' + week).pick(tracks.filter(t => t.set >= 2 && t.set <= 4));
