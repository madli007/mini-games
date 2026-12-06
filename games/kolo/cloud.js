/* =====================================================================
   KAMNITO KOLO — napredek online (shared/progress.js → game_saves, slot »napredek«)
   kolo:reach:<uid>     1..6                         najvišji dosežen odsek (odklepi vadbe, »Nadaljuj od odseka«) → max
   kolo:best:<uid>      točke                        najboljša Pot                                              → max
   kolo:secs:<uid>      { '1': { t, s, c }, … }      najkrajši čas brez napake (t, sličice), največ točk (s),
                                                     končan brez napake (c)                                     → po polju
   kolo:boss:<uid>      true                         Grabež premagan                                            → or
   kolo:modern:<uid>    { t, falls }                 najboljša moderna vožnja (najkrajši skupni čas)            → manjši t
   kolo:daily:<uid>     { day, done, score, frames } dnevni poskus (šteje prvi)                                 → novejši dan
   kolo:dayrep:<uid>    { day, score, rep }          posnetek dnevnega teka                                     → več točk
   kolo:ghost<n>:<uid>  { v, n, inputs, frames }     posnetek najboljšega teka odseka n (ghost)                  → manj sličic
   kolo:stats:<uid>     { runs, meters, sections, bosses }   števci (100 km = dosežek »kolar«)               → max po ključu
   Lokalno (ne online): kolo:opt (zvok, CRT, kaseta, postavitev gumbov).
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { validReplay, validGhost } from './replay.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : undefined);
export const NSEC = 6;

export const checkReach = v => (int(v, NSEC) >= 1 ? int(v, NSEC) : undefined);
export const checkBest = v => int(v, 1e8);
export function checkSecs(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (let n = 1; n <= NSEC; n++) {
    const x = v[n];
    if (!isObj(x)) continue;
    const t = int(x.t, 1e7), s = int(x.s, 1e8);
    if (t == null && s == null) continue;
    o[n] = { t: t || 0, s: s || 0, c: !!x.c };
  }
  return o;
}
/** Po odsekih: najkrajši čas (0 = ni čistega teka), največ točk, »brez napake« je trajen. */
export function mergeSecs(a, b) {
  const o = { ...b };
  for (const k in a) {
    const x = a[k], y = b[k];
    if (!y) { o[k] = x; continue; }
    const t = x.t && y.t ? Math.min(x.t, y.t) : x.t || y.t;
    o[k] = { t, s: Math.max(x.s, y.s), c: x.c || y.c };
  }
  return o;
}
export const checkBoss = v => (v === true ? true : undefined);
export function checkModern(v) {
  if (!isObj(v)) return undefined;
  const t = int(v.t, 1e8), falls = int(v.falls, 1e6);
  return t > 0 ? { t, falls: falls ?? 0 } : undefined;
}
export const mergeModern = (a, b) => (b.t < a.t || (b.t === a.t && b.falls < a.falls) ? b : a);
export function checkDaily(v) {
  if (!isObj(v) || !DAY.test(v.day)) return undefined;
  return { day: v.day, done: !!v.done, score: int(v.score, 1e8) ?? 0, frames: int(v.frames, 1e8) ?? 0 };
}
/** Dnevni poskus z dveh naprav: novejši dan; isti dan → končan pred nekončanim, nato več točk. */
export function mergeDaily(a, b) {
  if (a.day !== b.day) return a.day > b.day ? a : b;
  if (a.done !== b.done) return a.done ? a : b;
  return b.score > a.score ? b : a;
}
export function checkDayRep(v) {
  if (!isObj(v) || !DAY.test(v.day) || !validReplay(v.rep) || JSON.stringify(v.rep).length > 9000) return undefined;
  return { day: v.day, score: int(v.score, 1e8) ?? 0, rep: v.rep };
}
export const mergeDayRep = (a, b) => (b.day > a.day || (b.day === a.day && b.score > a.score) ? b : a);
export const checkGhost = n => v => (validGhost(v) && v.n === n ? v : undefined);
export const mergeGhost = (a, b) => (b.frames < a.frames ? b : a);
const STAT_KEYS = ['runs', 'meters', 'sections', 'bosses'];
export function checkStats(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const k of STAT_KEYS) o[k] = int(v[k], 1e9) ?? 0;
  return o;
}

export const RULES = [
  { name: 'reach', key: u => `kolo:reach:${u}`, check: checkReach, merge: M.max },
  { name: 'best', key: u => `kolo:best:${u}`, check: checkBest, merge: M.max },
  { name: 'secs', key: u => `kolo:secs:${u}`, check: checkSecs, merge: mergeSecs },
  { name: 'boss', key: u => `kolo:boss:${u}`, check: checkBoss, merge: M.or },
  { name: 'modern', key: u => `kolo:modern:${u}`, check: checkModern, merge: mergeModern },
  { name: 'daily', key: u => `kolo:daily:${u}`, check: checkDaily, merge: mergeDaily },
  { name: 'dayrep', key: u => `kolo:dayrep:${u}`, check: checkDayRep, merge: mergeDayRep },
  ...Array.from({ length: NSEC }, (_, i) => ({ name: 'ghost' + (i + 1), key: u => `kolo:ghost${i + 1}:${u}`, check: checkGhost(i + 1), merge: mergeGhost })),
  { name: 'stats', key: u => `kolo:stats:${u}`, check: checkStats, merge: M.maxBy },
];

/** Vklopi sinhronizacijo (po hub.init); razreši se po prvem prenosu (≤ ~4 s). */
export const startCloud = hub => cloudSync(hub, { slot: 'napredek', rules: RULES }).ready;
