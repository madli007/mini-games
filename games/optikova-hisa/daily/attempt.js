/* OPTIKOVA HIŠA — daily/attempt.js: dnevni poskus: šteje prvi, traja čez osvežitev, drugo napravo in polnoč; zadnjih 60 dni in niz. Čiste funkcije.
   Zapis (slot »dnevna«): { rev, day, state, ms, done, last: { dan: { ms, hints, at } } }; ms v last je čas z dodatkom za namige, at trenutek konca. */
import { hintCount } from '../engine/room.js';
import { dayNumber } from './index.js';

export const HINT_MS = 60000, KEEP = 60;
export const NONE = { rev: 0, day: '', state: null, ms: 0, done: false, last: {} };
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v), num = (v, hi) => Number.isFinite(v) && v >= 0 && v <= hi;

const trim = last => Object.fromEntries(Object.entries(last).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEEP));
/** Tuj ali star zapis; undefined, če je neuporaben. Stanje sobe preveri motor (restoreState). */
export function checkDaily(v) {
  if (!isObj(v) || !Number.isInteger(v.rev) || v.rev < 1 || v.rev > 1e9 || !isDay(v.day) || !isObj(v.last)) return undefined;
  const last = {}, done = v.done === true, state = !done && isObj(v.state) && num(v.ms, 1e10) && JSON.stringify(v.state).length <= 20000 ? v.state : null;
  for (const [day, r] of Object.entries(v.last)) if (isDay(day) && isObj(r) && num(r.ms, 1e10) && num(r.hints, 99) && num(r.at, 1e14)) last[day] = { ms: r.ms, hints: r.hints, at: r.at };
  return { rev: v.rev, day: v.day, state, ms: state ? v.ms : 0, done: done || !!last[v.day], last: trim(last) };
}
/** Dve napravi: poskus novejšega dne, istega dne končan pred nedokončanim, sicer novejši; v last za isti dan prej končan. */
export function mergeDaily(a, b) {
  const last = { ...b.last };
  for (const [day, r] of Object.entries(a.last)) if (!last[day] || r.at <= last[day].at) last[day] = r;
  const rank = x => [x.day, +x.done, x.rev, x.ms], [ra, rb] = [rank(a), rank(b)], i = ra.findIndex((x, k) => x !== rb[k]), run = i < 0 || ra[i] > rb[i] ? a : b, done = run.done || !!last[run.day];
  return { rev: Math.max(a.rev, b.rev), day: run.day, state: done ? null : run.state, ms: done ? 0 : run.ms, done, last: trim(last) };
}
/** Nedokončan poskus tega dne ali null (včerajšnji se umakne novemu). */
export const attemptOf = (v, day) => (v.day === day && !v.done && v.state ? { state: v.state, ms: v.ms } : null);
export const resultOf = (v, day) => v.last[day] || null;
/** Zapiše poskus v teku. Null, če ta ne šteje več: dan je že končan ali pa je druga naprava začela novejšega. */
export const keepAttempt = (v, day, state, ms) => (v.last[day] || v.day > day ? null : { rev: v.rev + 1, day, state, ms, done: false, last: v.last });
/** Končan poskus šteje za dan, na katerega se je začel. Null, če je bil ta dan že končan (drugi poskus je brez zapisa). */
export function finishAttempt(v, day, state, ms, at) {
  if (v.last[day]) return null;
  const last = trim({ ...v.last, [day]: { ...score(state, ms), at } }), other = v.day > day;                       // medtem začet novejši poskus ostane
  return { rev: v.rev + 1, day: other ? v.day : day, state: other ? v.state : null, ms: other ? v.ms : 0, done: other ? v.done : true, last };
}
/** Rezultat: čas z minuto za vsak namig. */
export const score = (state, ms) => { const hints = hintCount(state); return { ms: ms + hints * HINT_MS, hints }; };
/** Zaporedni dnevi do danes; dokler današnji ni rešen, šteje niz do včeraj. */
export function streakOf(v, today) {
  const days = new Set(Object.keys(v.last).map(dayNumber));
  let n = dayNumber(today), out = 0;
  if (!days.has(n)) n--;
  for (; days.has(n); n--) out++;
  return out;
}
