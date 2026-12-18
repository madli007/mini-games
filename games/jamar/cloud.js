/* =====================================================================
   JAMAR — napredek online (shared/progress.js → game_saves; slot »napredek«, posnetki v »duhovi1« in »duhovi2«)
   jamar:reach:<uid>      1..N                              najvišji dosežen nivo po vrsti (odklepi, »Nadaljuj«)      → max
   jamar:best:<uid>       točke                             najboljša Pot                                              → max
   jamar:lv:<uid>         { '1-1': { m, t, s, x, l, f, b } } medalja 0–3, najkrajši čas (sličice), točke, maski najdenih
                                                            skrivnosti in črk, 100 %, šef premagan                    → po polju
   jamar:zaloga:<uid>     { in, out }                       hrana nad kvoto: nabrana in porabljena (menjalec, 2. del)  → max po polju
   jamar:stats:<uid>      { runs, kills, pieces, secrets }  števci                                                     → max po polju
   jamar:ghost:<id>:<uid> posnetek najhitrejšega teka       (replay.js)                                                → manj sličic
   Lokalno (ne online): jamar:opt (zvok, CRT, gumbi, »↑ je skok«, DOS zagon), jamar:last (zadnji posnetek).
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { validReplay } from './replay.js';
import { mergeRecord } from './score.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : undefined);
const ID = /^\d-\d$/;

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

export const RULES = [
  { name: 'reach', key: u => `jamar:reach:${u}`, check: checkReach, merge: M.max },
  { name: 'best', key: u => `jamar:best:${u}`, check: checkBest, merge: M.max },
  { name: 'lv', key: u => `jamar:lv:${u}`, check: checkLevels, merge: mergeLevels },
  { name: 'zaloga', key: u => `jamar:zaloga:${u}`, check: checkFood, merge: M.maxBy },
  { name: 'stats', key: u => `jamar:stats:${u}`, check: checkStats, merge: M.maxBy },
];
/** Posnetki nivojev enega sklopa (3 × < 12 kB v enem zapisu < 60 kB). */
export const ghostRules = world => [1, 2, 3].map(n => ({ name: `g${n}`, key: u => `jamar:ghost:${world}-${n}:${u}`, check: v => checkGhost(v, `${world}-${n}`), merge: mergeGhost }));

export async function startCloud(hub) {
  const list = [cloudSync(hub, { slot: 'napredek', rules: RULES }), ...[1, 2].map(w => cloudSync(hub, { slot: 'duhovi' + w, rules: ghostRules(w) }))];
  await Promise.all(list.map(c => c.ready));
  return list;
}
