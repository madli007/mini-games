/* =====================================================================
   LETALSKA PATRULJA — napredek online (shared/progress.js → game_saves, slot »napredek«)
   patrulja:reach:<uid>    1..8                       najvišji dosežen nivo (odklepi vadbe, »Nadaljuj od nivoja«) → max
   patrulja:best:<uid>     točke                      najboljša kampanja                                       → max
   patrulja:levels:<uid>   { '1': { s, p }, … }       najboljši rezultat (s) in odstotek (p) po nivoju          → max po polju
   patrulja:bosses:<uid>   ['velikan', 'trdnjava']    premagani šefi                                           → unija
   patrulja:stats:<uid>    { runs, kills, levels, bosses }                                                     → max po ključu
   patrulja:daily:<uid>    { day, done, score, pct }  dnevni poskus (šteje prvi)                               → novejši dan
   patrulja:replay:<uid>   { day, score, rep }        posnetek najboljšega dnevnega teka (< 10 kB)             → več točk
   Lokalno (ne online): patrulja:opt (zvok, CRT, kaseta, občutljivost vlečenja).
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { validReplay } from './replay.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : undefined);

export const checkReach = v => (int(v, 8) >= 1 ? int(v, 8) : undefined);
export const checkBest = v => int(v, 1e8);
export function checkLevels(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (let n = 1; n <= 8; n++) {
    const x = v[n];
    if (isObj(x) && int(x.s, 1e8) != null) o[n] = { s: int(x.s, 1e8), p: int(x.p, 100) ?? 0 };
  }
  return o;
}
export function mergeLevels(a, b) {
  const o = { ...b };
  for (const k in a) o[k] = b[k] ? { s: Math.max(a[k].s, b[k].s), p: Math.max(a[k].p, b[k].p) } : a[k];
  return o;
}
export const checkBosses = v => (Array.isArray(v) ? [...new Set(v.filter(x => x === 'velikan' || x === 'trdnjava'))] : undefined);
const STAT_KEYS = ['runs', 'kills', 'levels', 'bosses'];
export function checkStats(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const k of STAT_KEYS) o[k] = int(v[k], 1e8) ?? 0;
  return o;
}
const maxBy = (a, b) => { const o = { ...b }; for (const k in a) o[k] = Math.max(a[k] | 0, b[k] | 0); return o; };
export function checkDaily(v) {
  if (!isObj(v) || !DAY.test(v.day)) return undefined;
  return { day: v.day, done: !!v.done, score: int(v.score, 1e8) ?? 0, pct: int(v.pct, 100) ?? 0 };
}
/** Dnevni poskus z dveh naprav: novejši dan; isti dan → končan pred nekončanim, nato več točk. */
export function mergeDaily(a, b) {
  if (a.day !== b.day) return a.day > b.day ? a : b;
  if (a.done !== b.done) return a.done ? a : b;
  return b.score > a.score ? b : a;
}
export function checkReplay(v) {
  if (!isObj(v) || !DAY.test(v.day) || !validReplay(v.rep)) return undefined;
  return { day: v.day, score: int(v.score, 1e8) ?? 0, rep: v.rep };
}
export const mergeReplay = (a, b) => (b.score > a.score ? b : a);

export const RULES = [
  { name: 'reach', key: u => `patrulja:reach:${u}`, check: checkReach, merge: M.max },
  { name: 'best', key: u => `patrulja:best:${u}`, check: checkBest, merge: M.max },
  { name: 'levels', key: u => `patrulja:levels:${u}`, check: checkLevels, merge: mergeLevels },
  { name: 'bosses', key: u => `patrulja:bosses:${u}`, check: checkBosses, merge: M.union(4) },
  { name: 'stats', key: u => `patrulja:stats:${u}`, check: checkStats, merge: maxBy },
  { name: 'daily', key: u => `patrulja:daily:${u}`, check: checkDaily, merge: mergeDaily },
  { name: 'replay', key: u => `patrulja:replay:${u}`, check: checkReplay, merge: mergeReplay },
];

/** Vklopi sinhronizacijo (po hub.init); razreši se po prvem prenosu (≤ ~4 s). */
export const startCloud = hub => cloudSync(hub, { slot: 'napredek', rules: RULES }).ready;
