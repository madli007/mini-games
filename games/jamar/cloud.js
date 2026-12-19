/* =====================================================================
   JAMAR — napredek online (shared/progress.js → game_saves; slot »napredek«, posnetki v »duhovi1« … »duhovi5«)
   jamar:reach:<uid>      1..N                              najvišji dosežen nivo po vrsti (odklepi, »Nadaljuj«)      → max
   jamar:best:<uid>       točke                             najboljša Pot                                              → max
   jamar:lv:<uid>         { '1-1': { m, t, s, x, l, f, b } } medalja 0–3, najkrajši čas (sličice), točke, maski najdenih
                                                            skrivnosti in črk, 100 %, šef premagan                    → po polju
   jamar:zaloga:<uid>     { in, out }                       hrana nad kvoto: nabrana in porabljena (menjalec.js)       → max po polju
   jamar:up:<uid>         0..63                             kupljene nadgradnje (bitna maska, balance.js)              → ali
   jamar:reach2:<uid>     0..N                              najvišji dosežen nivo 2. kroga (0 = še zaklenjen)          → max
   jamar:daily:<uid>      { day, done, won, score, frames } dnevni poskus (šteje prvi)                                 → novejši dan
   jamar:dayrep:<uid>     { day, score, rep }               posnetek dnevnega teka                                     → več točk
   jamar:beat:<uid>       { day, n }                        premagani ghosti prijateljev danes (XP največ 3)           → isti dan max
   jamar:stats:<uid>      { runs, kills, pieces, secrets }  števci                                                     → max po polju
   jamar:ghost:<id>:<uid> posnetek najhitrejšega teka       (replay.js)                                                → manj sličic
   Lokalno (ne online): jamar:opt (zvok, CRT, gumbi, »↑ je skok«, DOS zagon, ghosti in izbrani igralci), jamar:last (zadnji posnetek).
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { validReplay } from './replay.js';
import { mergeRecord } from './score.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : undefined);
const ID = /^\d-\d$/, DAY = /^\d{4}-\d{2}-\d{2}$/;

export const checkReach = v => (int(v, 60) >= 1 ? int(v, 60) : undefined);
export const checkBest = v => int(v, 1e8);
export function checkLevels(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const k of Object.keys(v).slice(0, 60)) {
    const r = v[k];
    if (!ID.test(k) || !isObj(r)) continue;
    o[k] = { m: int(r.m, 3) ?? 0, t: int(r.t, 1e6) ?? 0, s: int(r.s, 1e7) ?? 0, x: int(r.x, 15) ?? 0, l: int(r.l, 31) ?? 0, f: r.f ? 1 : 0, b: r.b ? 1 : 0 };
  }
  return o;
}
export function mergeLevels(a, b) {
  const o = { ...b };
  for (const k in a) o[k] = mergeRecord(a[k], b[k]);
  return o;
}
const counters = keys => v => { if (!isObj(v)) return undefined; const o = {}; for (const k of keys) o[k] = int(v[k], 1e9) ?? 0; return o; };
export const checkFood = counters(['in', 'out']);
export const checkStats = counters(['runs', 'kills', 'pieces', 'secrets']);
export const checkGhost = (v, id) => (validReplay(v) && v.mode === 'nivo' && (!id || v.id === id) ? v : undefined);
export const mergeGhost = (a, b) => (b.frames < a.frames ? b : a);

export const checkUp = v => int(v, 63);
export const mergeUp = (a, b) => a | b;
export const checkReach2 = v => int(v, 60);
export const checkDaily = v => (isObj(v) && DAY.test(v.day) ? { day: v.day, done: !!v.done, won: !!v.won, score: int(v.score, 1e8) ?? 0, frames: int(v.frames, 1e8) ?? 0 } : undefined);
/** Dve napravi: novejši dan; isti dan → končan poskus, nato več točk. */
export const mergeDaily = (a, b) => (a.day !== b.day ? (a.day > b.day ? a : b) : a.done !== b.done ? (a.done ? a : b) : b.score > a.score ? b : a);
export const checkDayRep = v => (isObj(v) && DAY.test(v.day) && validReplay(v.rep) && v.rep.mode === 'dnevni' ? { day: v.day, score: int(v.score, 1e8) ?? 0, rep: v.rep } : undefined);
export const mergeDayRep = (a, b) => (b.day > a.day || (b.day === a.day && b.score > a.score) ? b : a);
export const checkBeat = v => (isObj(v) && DAY.test(v.day) ? { day: v.day, n: int(v.n, 1e4) ?? 0 } : undefined);
export const mergeBeat = (a, b) => (a.day !== b.day ? (a.day > b.day ? a : b) : { day: a.day, n: Math.max(a.n, b.n) });

export const RULES = [
  { name: 'reach', key: u => `jamar:reach:${u}`, check: checkReach, merge: M.max },
  { name: 'best', key: u => `jamar:best:${u}`, check: checkBest, merge: M.max },
  { name: 'lv', key: u => `jamar:lv:${u}`, check: checkLevels, merge: mergeLevels },
  { name: 'zaloga', key: u => `jamar:zaloga:${u}`, check: checkFood, merge: M.maxBy },
  { name: 'up', key: u => `jamar:up:${u}`, check: checkUp, merge: mergeUp },
  { name: 'reach2', key: u => `jamar:reach2:${u}`, check: checkReach2, merge: M.max },
  { name: 'daily', key: u => `jamar:daily:${u}`, check: checkDaily, merge: mergeDaily },
  { name: 'dayrep', key: u => `jamar:dayrep:${u}`, check: checkDayRep, merge: mergeDayRep },
  { name: 'beat', key: u => `jamar:beat:${u}`, check: checkBeat, merge: mergeBeat },
  { name: 'stats', key: u => `jamar:stats:${u}`, check: checkStats, merge: M.maxBy },
];
/** Posnetki nivojev enega sklopa (3 × < 12 kB v enem zapisu < 60 kB). */
export const ghostRules = world => [1, 2, 3].map(n => ({ name: `g${n}`, key: u => `jamar:ghost:${world}-${n}:${u}`, check: v => checkGhost(v, `${world}-${n}`), merge: mergeGhost }));

export async function startCloud(hub) {
  const list = [cloudSync(hub, { slot: 'napredek', rules: RULES }), ...[1, 2, 3, 4, 5].map(w => cloudSync(hub, { slot: 'duhovi' + w, rules: ghostRules(w) }))];
  await Promise.all(list.map(c => c.ready));
  return list;
}
