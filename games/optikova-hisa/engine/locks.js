/* OPTIKOVA HIŠA — locks.js: štiri vrste ključavnic (kolesca, stikala, vrstni red, mesta): vse vrednosti, premiki in začetna lega. */
import { rint } from './rng.js';

const ints = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
const isIdx = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
const mod = (v, m) => ((v % m) + m) % m;
const fall = (n, k) => ints(k).reduce((p, i) => p * (n - i), 1);
const choose = (n, k) => fall(n, k) / fall(k, k);
const sizesOf = l => l.sizes || ints(l.n, () => l.m);

/** Vse k-terice različnih števil 0…n−1 (vrstni red šteje). */
function tuples(n, k) {
  let out = [[]];
  for (let i = 0; i < k; i++) out = out.flatMap(t => ints(n).filter(x => !t.includes(x)).map(x => [...t, x]));
  return out;
}

/* Vsaka vrsta: size, all (vse končne vrednosti), start, full (vrednost je popolna), ok (veljavna, tudi delna),
   set (nova vrednost ali null, kadar premik nima učinka), moves (dejanja set od ene vrednosti do druge). */
const KIND = {
  /* { n, m } ali { sizes: [3, 6, 6] } → [lega, …] */
  wheels: {
    size: l => sizesOf(l).reduce((a, b) => a * b, 1),
    all: l => sizesOf(l).reduce((out, m) => out.flatMap(v => ints(m, x => [...v, x])), [[]]),
    start: (l, r) => sizesOf(l).map(m => rint(r, m)),
    full: () => true,
    ok: (l, v) => v.length === sizesOf(l).length && v.every((x, i) => isIdx(x, sizesOf(l)[i])),
    set(l, v, { i, d, value }) {
      const m = sizesOf(l)[i];
      if (!m || !isIdx(i, v.length) || !Number.isInteger(value ?? d)) return null;
      const next = mod(value ?? v[i] + d, m);
      return next === v[i] ? null : v.with(i, next);
    },
    moves: (l, a, b) => b.flatMap((x, i) => (x === a[i] ? [] : [{ i, value: x }])),
  },
  /* { n } ali { n, pick: 3 } (natanko toliko vklopljenih) → [0|1, …] */
  switches: {
    size: l => (l.pick ? choose(l.n, l.pick) : 2 ** l.n),
    all: l => ints(2 ** l.n, b => ints(l.n, i => (b >> i) & 1)).filter(v => KIND.switches.full(l, v)),
    start: l => ints(l.n, () => 0),
    full: (l, v) => !l.pick || v.reduce((a, b) => a + b, 0) === l.pick,
    ok: (l, v) => v.length === l.n && v.every(x => x === 0 || x === 1),
    set(l, v, { i, value }) {
      if (!isIdx(i, l.n)) return null;
      const next = value === undefined ? 1 - v[i] : +!!value;
      return next === v[i] ? null : v.with(i, next);
    },
    moves: (l, a, b) => b.flatMap((x, i) => (x === a[i] ? [] : [{ i, value: x }])),
  },
  /* { n, k } → [tipka, …] brez ponovitev; poskus se sproži sam ob zadnji tipki; set brez i pobriše vnos */
  order: {
    size: l => fall(l.n, l.k),
    all: l => tuples(l.n, l.k),
    start: () => [],
    full: (l, v) => v.length === l.k,
    ok: (l, v) => v.length <= l.k && v.every(x => isIdx(x, l.n)) && new Set(v).size === v.length,
    set(l, v, { i }) {
      if (i === undefined) return v.length ? [] : null;
      return !isIdx(i, l.n) || v.includes(i) || v.length >= l.k ? null : [...v, i];
    },
    moves: (l, a, b) => [...(a.length ? [{}] : []), ...b.map(i => ({ i }))],
  },
  /* { things, spots, free: true } → [mesto stvari ali −1, …]; brez free morajo biti postavljene vse stvari */
  place: {
    size: l => (l.free ? ints(Math.min(l.things, l.spots) + 1, k => choose(l.things, k) * fall(l.spots, k)).reduce((a, b) => a + b, 0) : fall(l.spots, l.things)),
    all: l => (l.free ? ints(l.things).reduce(out => out.flatMap(v => [[...v, -1], ...ints(l.spots).filter(s => !v.includes(s)).map(s => [...v, s])]), [[]]) : tuples(l.spots, l.things)),
    start: l => ints(l.things, () => -1),
    full: (l, v) => !!l.free || v.every(s => s >= 0),
    ok: (l, v) => v.length === l.things && v.every(s => s === -1 || isIdx(s, l.spots)) && new Set(v.filter(s => s >= 0)).size === v.filter(s => s >= 0).length,
    /** Na zasedeno mesto: stvari se zamenjata. value −1 ali null: nazaj na polico. */
    set(l, v, { i, value }) {
      const to = value ?? -1;
      if (!isIdx(i, l.things) || !(to === -1 || isIdx(to, l.spots)) || v[i] === to) return null;
      const other = to < 0 ? -1 : v.indexOf(to), next = v.with(i, to);
      return other < 0 ? next : next.with(other, v[i]);
    },
    moves: (l, a, b) => [...a.flatMap((s, i) => (s >= 0 && s !== b[i] ? [{ i, value: -1 }] : [])), ...b.flatMap((s, i) => (s >= 0 && s !== a[i] ? [{ i, value: s }] : []))],
  },
};

export const LOCK_TYPES = Object.keys(KIND);
export const lockSize = l => KIND[l.type].size(l);
const cache = new Map();
/** Vse vrednosti ključavnice; seznam je skupen, zato ga ne spreminjaj. */
export function lockValues(l) {
  const key = JSON.stringify(l);
  if (!cache.has(key)) cache.set(key, KIND[l.type].all(l));
  return cache.get(key);
}
export const lockStart = (l, r) => KIND[l.type].start(l, r);
export const lockFull = (l, v) => KIND[l.type].full(l, v);
export const lockOk = (l, v) => Array.isArray(v) && KIND[l.type].ok(l, v);
export const lockSet = (l, v, a) => KIND[l.type].set(l, v, a);
export const lockMoves = (l, a, b) => KIND[l.type].moves(l, a, b);
