/* OPTIKOVA HIŠA — cloud.js: napredek in soba v teku na strežniku (shared/progress.js → game_saves).
   Sloti: napredek (rešene sobe, zvezdice, premešane sobe, drobci, konci), soba (ena soba v teku ali njen nagrobnik) in dnevna (daily/attempt.js). Čiste funkcije: tests/optikova-hisa.js. */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { checkDaily, mergeDaily } from './daily/attempt.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const ID = /^[a-z0-9-]{1,24}$/;
const num = (v, lo, hi) => (Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const ids = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && ID.test(x)))].sort().slice(0, 40) : []);

export const progressKey = uid => `optikova-hisa:napredek:${uid}`;
export const roomKey = uid => `optikova-hisa:soba:${uid}`;
export const dailyKey = uid => `optikova-hisa:dnevna:${uid}`;
export const EMPTY = { v: 1, rooms: {}, mixed: {}, shards: [], ends: [] };

/** Napredek: { rooms: { id: { stars, hints, ms } }, mixed: { id: { n, ms, stars } }, shards, ends }. V rooms je samo stalno seme sobe. */
export function checkProgress(p) {
  if (!isObj(p) || !isObj(p.rooms)) return undefined;
  const rooms = {}, mixed = {};
  for (const [id, r] of Object.entries(p.rooms).slice(0, 60)) {
    if (!ID.test(id) || !isObj(r)) continue;
    const stars = num(r.stars, 1, 3), hints = num(r.hints, 0, 99), ms = num(r.ms, 0, 1e10);
    if (stars !== null && hints !== null && ms !== null) rooms[id] = { stars, hints, ms };
  }
  for (const [id, r] of Object.entries(isObj(p.mixed) ? p.mixed : {}).slice(0, 60)) {
    if (!ID.test(id) || !isObj(r)) continue;
    const n = num(r.n, 1, 1e6), ms = num(r.ms, 0, 1e10), stars = num(r.stars, 1, 3);
    if (n !== null && ms !== null && stars !== null) mixed[id] = { n, ms, stars };
  }
  return { v: 1, rooms, mixed, shards: ids(p.shards), ends: ids(p.ends) };
}
const best = (a, b) => ({ stars: Math.max(a.stars, b.stars), hints: Math.min(a.hints, b.hints), ms: Math.min(a.ms, b.ms) });
const bestMixed = (a, b) => ({ n: Math.max(a.n, b.n), ms: Math.min(a.ms, b.ms), stars: Math.max(a.stars, b.stars) });
const join = (a, b, f) => { const out = { ...b }; for (const [id, r] of Object.entries(a)) out[id] = out[id] ? f(r, out[id]) : r; return out; };
/** Dve napravi: po sobah ostane boljši rezultat, drobci in konci se združijo. */
export function mergeProgress(a, b) {
  return { v: 1, rooms: join(a.rooms, b.rooms, best), mixed: join(a.mixed, b.mixed, bestMixed), shards: M.union(40)(a.shards, b.shards), ends: M.union(40)(a.ends, b.ends) };
}
export const withEnd = (p, end) => mergeProgress({ ...EMPTY, ends: [end] }, p);
export const withShard = (p, id) => mergeProgress({ ...EMPTY, shards: [id] }, p);
export const withResult = (p, id, result) => mergeProgress({ ...EMPTY, rooms: { [id]: result } }, p);
/** Premešana soba: še enkrat rešena, ostaneta najboljši čas in največ zvezdic. */
export const withMixed = (p, id, { ms, stars }) => mergeProgress({ ...EMPTY, mixed: { [id]: { n: (p.mixed[id]?.n || 0) + 1, ms, stars } } }, p);

/** Soba v teku { rev, room, state, ms, pins } ali nagrobnik { rev, gone: true }. Stanje samo preveri motor (restoreState). */
export function checkRun(v) {
  if (!isObj(v) || !Number.isInteger(v.rev) || v.rev < 1 || v.rev > 1e9) return undefined;
  if (v.gone === true) return { rev: v.rev, gone: true };
  if (typeof v.room !== 'string' || !ID.test(v.room) || !isObj(v.state) || num(v.ms, 0, 1e10) === null || JSON.stringify(v.state).length > 20000) return undefined;
  return { rev: v.rev, room: v.room, state: v.state, ms: v.ms, pins: num(v.pins, 0, 8) || 0 };
}
export const mergeRun = M.newer(v => (v?.gone ? 1e12 : v?.ms || 0));

export const SLOTS = {
  napredek: [{ name: 'napredek', key: progressKey, check: checkProgress, merge: mergeProgress }],
  soba: [{ name: 'soba', key: roomKey, check: checkRun, merge: mergeRun }],
  dnevna: [{ name: 'dnevna', key: dailyKey, check: checkDaily, merge: mergeDaily }],
};

/** Vklopi vse slote (po hub.init). onRemote(imena): druga naprava je med igro spremenila zapis. */
export function startCloud(hub, onRemote) {
  const syncs = Object.entries(SLOTS).map(([slot, rules]) => cloudSync(hub, { slot, rules, onRemote }));
  return { ready: Promise.all(syncs.map(s => s.ready)), flush() { for (const s of syncs) s.flush(); } };
}
