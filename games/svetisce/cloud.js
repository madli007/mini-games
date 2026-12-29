/* =====================================================================
   POT V SVETIŠČE — napredek online (shared/progress.js → game_saves, slot »napredek«)
   svetisce:reach:<uid>     0..6                 najdlje dosežena na klasični poti (odklepi vadbe)   → max
   svetisce:seen:<uid>      ['slap', …]          videne preizkušnje (odklepi vadbe, tudi nove)      → unija
   svetisce:done:<uid>      ['slap', …]          opravljene preizkušnje (dosežek vse-11)            → unija
   svetisce:round:<uid>     1..99                najvišji dosežen krog                           → max
   svetisce:best:<uid>      točke                najboljši rezultat                              → max
   svetisce:fails:<uid>     { kopja: n, … }      napake po preizkušnjah                          → max po ključu
   svetisce:stats:<uid>     { runs, trials, rounds, clean }                                     → max po ključu
   svetisce:practice:<uid>  ['kopja:2', …]       XP za prvo opravljeno preizkušnjo na hitrosti   → unija
   svetisce:daily:<uid>     { day, done, score, frames, clean }  dnevni poskus (šteje prvi)      → novejši dan
   svetisce:replay:<uid>    { day, score, rep }  posnetek najboljšega dnevnega teka (< 10 kB)    → več točk
   Lokalno (ne online): svetisce:opt (zvok, CRT, lik).
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { TRIALS, CLASSIC } from './trials/index.js';
import { validReplay } from './replay.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : undefined);
const IDS = TRIALS.map(m => m.id);

export const checkReach = v => int(v, CLASSIC.length - 1);
export const checkIds = v => (Array.isArray(v) ? IDS.filter(id => v.includes(id)) : undefined);
export const checkRound = v => (int(v, 99) >= 1 ? int(v, 99) : undefined);
export const checkBest = v => int(v, 1e8);
export function checkFails(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const id of IDS) if (int(v[id], 1e6) != null) o[id] = int(v[id], 1e6);
  return o;
}
const STAT_KEYS = ['runs', 'trials', 'rounds', 'clean'];
export function checkStats(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const k of STAT_KEYS) o[k] = int(v[k], 1e7) ?? 0;
  return o;
}
export const checkPractice = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^[a-z]{2,12}:\d{1,2}$/.test(x)).slice(-100) : undefined);
export function checkDaily(v) {
  if (!isObj(v) || !DAY.test(v.day)) return undefined;
  return { day: v.day, done: !!v.done, score: int(v.score, 1e8) ?? 0, frames: int(v.frames, 1e7) ?? 0, clean: !!v.clean };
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
const maxBy = (a, b) => { const o = { ...b }; for (const k in a) o[k] = Math.max(a[k] | 0, b[k] | 0); return o; };

export const RULES = [
  { name: 'reach', key: u => `svetisce:reach:${u}`, check: checkReach, merge: M.max },
  { name: 'seen', key: u => `svetisce:seen:${u}`, check: checkIds, merge: M.union(100) },
  { name: 'done', key: u => `svetisce:done:${u}`, check: checkIds, merge: M.union(100) },
  { name: 'round', key: u => `svetisce:round:${u}`, check: checkRound, merge: M.max },
  { name: 'best', key: u => `svetisce:best:${u}`, check: checkBest, merge: M.max },
  { name: 'fails', key: u => `svetisce:fails:${u}`, check: checkFails, merge: maxBy },
  { name: 'stats', key: u => `svetisce:stats:${u}`, check: checkStats, merge: maxBy },
  { name: 'practice', key: u => `svetisce:practice:${u}`, check: checkPractice, merge: M.union(100) },
  { name: 'daily', key: u => `svetisce:daily:${u}`, check: checkDaily, merge: mergeDaily },
  { name: 'replay', key: u => `svetisce:replay:${u}`, check: checkReplay, merge: mergeReplay },
];

/** Id-ji preizkušenj, odklenjenih za vadbo: dosežene na klasični poti in vse že videne. */
export const unlockedIds = (reach, seen) => IDS.filter((id, i) => (i < CLASSIC.length && i <= reach) || seen.includes(id));
/** Opravljene preizkušnje, tudi iz napredka 1. dela (doseženo n = opravljene vse pred n; vadba 'id:krog').
    rounds (končani krogi) podaj samo pri prenosu zapisa iz 1. dela, ko je bil vsak krog klasična pot. */
export function doneIds({ reach = 0, rounds = 0, practice = [], done = [] }) {
  return IDS.filter((id, i) => done.includes(id) || (i < CLASSIC.length && (rounds > 0 || i < reach)) || practice.some(p => p.startsWith(id + ':')));
}

/** Vklopi sinhronizacijo (po hub.init); razreši se po prvem prenosu (≤ ~4 s). */
export const startCloud = hub => cloudSync(hub, { slot: 'napredek', rules: RULES }).ready;
