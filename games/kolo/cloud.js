/* =====================================================================
   KAMNITO KOLO — napredek online (shared/progress.js → game_saves, slot »napredek«)
   kolo:reach:<uid>     1..18                        najvišji dosežen odsek (odklepi vadbe, »Nadaljuj od odseka«) → max
   kolo:best:<uid>      točke                        najboljša Pot                                              → max
   kolo:secs:<uid>      { '1': { t, s, c }, … }      najkrajši čas brez napake (t, sličice), največ točk (s),
                                                     končan brez napake (c)                                     → po polju
   kolo:boss:<uid>      true                         Grabež premagan                                            → or
   kolo:far:<uid>       { r, n }                     najdlje prišel na Poti: krog r, odsek n (1–18)             → večji (r, n)
   kolo:fin:<uid>       { mraz, zar, rounds }        Mrazoklun pregnan, končni žar ujet, prevoženi krogi        → or / max
   kolo:beat:<uid>      { day, n }                   premagani ghosti prijateljev danes (XP največ 3/dan)       → isti dan max
   kolo:rivals:<uid>    [{ id, name }]               igralci, s katerimi si dirkal (»prijatelji« za ghoste)     → unija (30)
   kolo:modern:<uid>    { t, falls }                 najboljša moderna vožnja (najkrajši skupni čas)            → manjši t
   kolo:daily:<uid>     { day, done, score, frames } dnevni poskus (šteje prvi)                                 → novejši dan
   kolo:dayrep:<uid>    { day, score, rep }          posnetek dnevnega teka                                     → več točk
   kolo:ghost<n>:<uid>  { v, n, inputs, frames }     posnetek najboljšega teka odseka n (ghost)                  → manj sličic
                        odseki 1–6 v slotu »napredek«, 7–12 v »duhovi2«, 13–18 v »duhovi3« (vsak slot < 60 kB)
   kolo:stats:<uid>     { runs, meters, sections, bosses }   števci (100 km = dosežek »kolar«)               → max po ključu
   Lokalno (ne online): kolo:opt (zvok, CRT, kaseta, postavitev gumbov).
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { validReplay, validGhost } from './replay.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : undefined);
export const NSEC = 18;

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

export function checkFar(v) {
  if (!isObj(v)) return undefined;
  const r = int(v.r, 99), n = int(v.n, NSEC);
  return r >= 1 && n >= 1 ? { r, n } : undefined;
}
export const mergeFar = (a, b) => (b.r > a.r || (b.r === a.r && b.n > a.n) ? b : a);
export function checkFin(v) {
  if (!isObj(v)) return undefined;
  return { mraz: !!v.mraz, zar: !!v.zar, rounds: int(v.rounds, 999) ?? 0 };
}
export const mergeFin = (a, b) => ({ mraz: a.mraz || b.mraz, zar: a.zar || b.zar, rounds: Math.max(a.rounds, b.rounds) });
export function checkBeat(v) {
  if (!isObj(v) || !DAY.test(v.day)) return undefined;
  return { day: v.day, n: int(v.n, 99) ?? 0 };
}
export const mergeBeat = (a, b) => (a.day !== b.day ? (a.day > b.day ? a : b) : (b.n > a.n ? b : a));
export function checkRivals(v) {
  if (!Array.isArray(v)) return undefined;
  const out = [], seen = new Set();
  for (const x of v) {
    if (!isObj(x) || typeof x.id !== 'string' || x.id.length > 64 || seen.has(x.id)) continue;
    seen.add(x.id);
    out.push({ id: x.id, name: String(x.name || '').slice(0, 24) });
  }
  return out.slice(-30);
}
export const mergeRivals = (a, b) => checkRivals([...b, ...a]);

const ghostRule = n => ({ name: 'ghost' + n, key: u => `kolo:ghost${n}:${u}`, check: checkGhost(n), merge: mergeGhost });
export const RULES = [
  { name: 'reach', key: u => `kolo:reach:${u}`, check: checkReach, merge: M.max },
  { name: 'best', key: u => `kolo:best:${u}`, check: checkBest, merge: M.max },
  { name: 'secs', key: u => `kolo:secs:${u}`, check: checkSecs, merge: mergeSecs },
  { name: 'boss', key: u => `kolo:boss:${u}`, check: checkBoss, merge: M.or },
  { name: 'modern', key: u => `kolo:modern:${u}`, check: checkModern, merge: mergeModern },
  { name: 'daily', key: u => `kolo:daily:${u}`, check: checkDaily, merge: mergeDaily },
  { name: 'dayrep', key: u => `kolo:dayrep:${u}`, check: checkDayRep, merge: mergeDayRep },
  ...[1, 2, 3, 4, 5, 6].map(ghostRule),
  { name: 'stats', key: u => `kolo:stats:${u}`, check: checkStats, merge: M.maxBy },
  { name: 'far', key: u => `kolo:far:${u}`, check: checkFar, merge: mergeFar },
  { name: 'fin', key: u => `kolo:fin:${u}`, check: checkFin, merge: mergeFin },
  { name: 'beat', key: u => `kolo:beat:${u}`, check: checkBeat, merge: mergeBeat },
  { name: 'rivals', key: u => `kolo:rivals:${u}`, check: checkRivals, merge: mergeRivals },
];
/** Ghosti odsekov 7–12 in 13–18 v ločenih slotih (omejitev velikosti zapisa). */
export const RULES2 = [7, 8, 9, 10, 11, 12].map(ghostRule);
export const RULES3 = [13, 14, 15, 16, 17, 18].map(ghostRule);

/** Vklopi sinhronizacijo (po hub.init); razreši se po prvem prenosu (≤ ~4 s). */
export const startCloud = hub => Promise.all([
  cloudSync(hub, { slot: 'napredek', rules: RULES }).ready,
  cloudSync(hub, { slot: 'duhovi2', rules: RULES2 }).ready,
  cloudSync(hub, { slot: 'duhovi3', rules: RULES3 }).ready,
]);
