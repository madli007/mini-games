/* OPTIKOVA HIŠA — rooms/shards.js: osem drobcev pete leče: po ena majhna izbira v vsaki od sob 1–8, vidna samo ob obisku rešene sobe.
   Pravilna je izbira i (0 … n − 1), ki ustreza vsem namigom, kot pri ključavnicah; leče v namigu so nujne vse. Prikaz je v view/shards.js. */
import { HINTS, LENSES, MAX_FAILS, PAUSE_MS } from '../engine/room.js';
import { rngFrom, rint, shuffle } from '../engine/rng.js';

const range = n => Array.from({ length: n }, (_, i) => i);
/** »2. vrsta od zgoraj, 3. z leve« za mrežo s toliko stolpci. */
const place = (i, cols) => `${Math.floor(i / cols) + 1}. vrsta od zgoraj, ${i % cols + 1}. z leve`;
export const SIGNS = ['zvezda', 'luna', 'kaplja', 'kriz', 'srce', 'strela', 'obroc', 'trikotnik', 'valovi'];
/** Predmeti na fotografijah (risbe v view/symbols.js). */
export const PICTURES = ['hisa', 'drevo', 'kljuc', 'sidro', 'krona', 'ptica', 'deznik', 'zvonovi', 'sveca'];
export const SKY = 5;                                      // zvezd v vrsti
export const HOOKS = 7;                                    // mest na polici vitrine
export const PLATES = 4;                                   // plošč v vrsti
export const RACK = 4;                                     // steklenic v vrsti
export const CHEST = 4;                                    // predalčkov v vrsti

const SHARDS = [
  {
    id: 'trgovina', name: 'Vitrina', line: 'Tega okvirja nisem nikoli prodal.', spot: 'vitrina', n: 9, uses: ['rentgen', 'preteklost'], seed: 'drobec-1a',
    data(r) { const signs = shuffle(r, [...SIGNS]); return { signs, sign: signs[rint(r, 9)] }; },
    clues: [{ lenses: ['rentgen', 'preteklost'], ok: (i, d) => d.signs[i] === d.sign }],
    hints: (d, at) => ['Vid je okvirje hranil v vitrini z očali.', 'Leta 1974 je bil na vitrini kartonček z znakom. Rentgen pokaže znak, vtisnjen v kovino vsakega okvirja.', `Pravi okvir: ${place(at, 3)}.`],
  },
  {
    id: 'delavnica', name: 'Polica s šaro', line: 'Nekdo mi je premešal kozarce.', spot: 'polica', n: 8, uses: ['preteklost', 'toplota'], seed: 'drobec-2b',
    /** was[mesto] = kateri kozarec je tam stal leta 1974; warm = topli kozarci danes. */
    data(r) {
      const order = shuffle(r, range(8)), moved = order.slice(0, 3), was = range(8);
      moved.forEach((m, k) => { was[m] = moved[(k + 1) % 3]; });
      return { was, warm: [moved[rint(r, 3)], order[3], order[4]].sort((a, b) => a - b) };
    },
    clues: [{ lenses: ['preteklost'], ok: (i, d) => d.was[i] !== i }, { lenses: ['toplota'], ok: (i, d) => d.warm.includes(i) }],
    hints: (d, at) => ['Kozarci stojijo na polici s šaro.', 'Trije kozarci danes ne stojijo tam, kjer so stali leta 1974. Trije so še topli od roke. Samo eden je oboje.', `Pravi kozarec: ${place(at, 4)}.`],
  },
  {
    id: 'otroska', name: 'Nebo nad posteljo', line: 'Od lune do zaklada ni daleč.', spot: 'nebo', n: 20, uses: ['uv', 'preteklost'], seed: 'drobec-3',
    data(r) {
      const dx = [-3, -2, -1, 1, 2, 3][rint(r, 6)], dy = [-2, -1, 1, 2][rint(r, 4)], at = range(20).filter(i => step(i, dx, dy) !== null);
      return { moon: at[rint(r, at.length)], dx, dy };
    },
    clues: [{ lenses: ['uv'], ok: (i, d) => step(i, -d.dx, -d.dy) !== null }, { lenses: ['uv', 'preteklost'], ok: (i, d) => i === step(d.moon, d.dx, d.dy) }],
    hints: (d, at) => ['Zvezde so nalepljene na steno nad posteljo.', 'Leta 1974 je bila med zvezdami luna. UV pokaže otroški napis, ki pove, koliko zvezd naprej je zaklad.', `Prava zvezda: ${place(at, SKY)}.`],
  },
  {
    id: 'jedilnica', name: 'Vitrina s posodo', line: 'Vsega je za šest. Skoraj.', spot: 'vitrina', n: 19, uses: ['rentgen', 'uv'], seed: 'drobec-4',
    /** gaps[polica] = prazno mesto (−1: polica je polna), blank[polica] = mesto brez monograma; kosi so po vrsti od zgoraj levo. */
    data(r) {
      const full = rint(r, 3), gaps = range(3).map(s => (s === full ? -1 : rint(r, HOOKS)));
      return { gaps, blank: gaps.map(g => shuffle(r, range(HOOKS).filter(c => c !== g))[0]) };
    },
    clues: [{ lenses: ['rentgen'], ok: (i, d) => d.gaps[pieces(d)[i][0]] < 0 }, { lenses: ['uv'], ok: (i, d) => { const [s, c] = pieces(d)[i]; return d.blank[s] === c; } }],
    hints: (d, at) => { const [s, c] = pieces(d)[at]; return ['Posoda je za zaveso v vitrini.', 'Rentgen pokaže posodo za zaveso: na eni polici je kosov sedem. UV pokaže izvezene monograme in na vsaki polici eden manjka.', `Pravi kos: ${s + 1}. polica od zgoraj, ${c + 1}. z leve.`]; },
  },
  {
    id: 'temnica', name: 'Fotografije na steni', line: 'Ena od njih laže.', spot: 'fotografije', n: 6, uses: ['uv', 'preteklost'], seed: 'drobec-5',
    data(r) { const all = shuffle(r, [...PICTURES]), pics = all.slice(0, 6), negs = [...pics]; negs[rint(r, 6)] = all[6]; return { pics, negs }; },
    clues: [{ lenses: ['uv', 'preteklost'], ok: (i, d) => d.pics[i] !== d.negs[i] }],
    hints: (d, at) => ['Šest obledelih fotografij visi nad vrvjo.', 'Preteklost pokaže sliko, UV pa njen negativ. Pri eni fotografiji se ne ujemata.', `Prava fotografija: ${at + 1}. z leve.`],
  },
  {
    id: 'kurilnica', name: 'Plošče nad klopjo', line: 'Toplo je tudi tam, kjer ni razloga.', spot: 'plosce', n: 12, uses: ['toplota', 'rentgen'], seed: 'drobec-6',
    /** pipe = plošče po poti cevi; štiri od njih so tople, peta topla je brez nje. */
    data(r) {
      let pipe;
      do { pipe = [rint(r, 12)]; while (pipe.length < 7) { const next = shuffle(r, near(pipe.at(-1)).filter(i => !pipe.includes(i)))[0]; if (next === undefined) break; pipe.push(next); } } while (pipe.length < 7);
      return { pipe, hot: [...shuffle(r, [...pipe]).slice(0, 4), shuffle(r, range(12).filter(i => !pipe.includes(i)))[0]].sort((a, b) => a - b) };
    },
    clues: [{ lenses: ['toplota'], ok: (i, d) => d.hot.includes(i) }, { lenses: ['rentgen'], ok: (i, d) => !d.pipe.includes(i) }],
    hints: (d, at) => ['Na steni nad klopjo je dvanajst plošč.', 'Pet plošč je toplih. Rentgen pokaže cev v steni: za štirimi toplimi teče, za eno ne.', `Prava plošča: ${place(at, PLATES)}.`],
  },
  {
    id: 'klet', name: 'Stojalo s steklenicami', line: 'Najstarejšega nisem nikoli spil.', spot: 'stojalo', n: 12, uses: ['uv', 'rentgen'], seed: 'drobec-7',
    data(r) {
      const set = new Set(); while (set.size < 12) set.add(1921 + rint(r, 52));
      const years = shuffle(r, [...set]), old = [...years].sort((a, b) => a - b), rest = shuffle(r, old.slice(3));
      return { years, full: years.map(y => y === old[2] || rest.slice(0, 5).includes(y)) };           // dve najstarejši sta prazni, šest jih je polnih
    },
    clues: [{ lenses: ['rentgen'], ok: (i, d) => d.full[i] }, { lenses: ['uv', 'rentgen'], ok: (i, d) => d.years[i] === Math.min(...d.years.filter((_, k) => d.full[k])) }],
    hints: (d, at) => ['V kleti je stojalo z dvanajstimi steklenicami.', 'UV pokaže letnike, rentgen pa, katere steklenice so še polne. Išči najstarejšo med polnimi.', `Prava steklenica: letnik ${d.years[at]}, ${place(at, RACK)}.`],
  },
  {
    id: 'arhiv', name: 'Predalnik', line: 'Ostane tisto, česar ne prečrta nobeno steklo.', spot: 'predalnik', n: 16, uses: [...LENSES], seed: 'drobec-8',
    data(r) { const o = shuffle(r, range(16)), three = rint(r, 4); let k = 0; return { cross: Object.fromEntries(LENSES.map((l, i) => [l, o.slice(k, k += i === three ? 3 : 4).sort((a, b) => a - b)])) }; },
    clues: LENSES.map(l => ({ lenses: [l], ok: (i, d) => !d.cross[l].includes(i) })),
    hints: (d, at) => ['V arhivu je predalnik s šestnajstimi predalčki.', 'Vsako od štirih stekel prečrta nekaj predalčkov. Samo eden ostane neprečrtan skozi vsa.', `Pravi predalček: ${place(at, CHEST)}.`],
  },
];
/** Zvezda, ki je dx desno in dy nižje, ali null, če je zunaj neba. */
export function step(i, dx, dy) { const x = i % SKY + dx, y = Math.floor(i / SKY) + dy; return x < 0 || x >= SKY || y < 0 || y >= 20 / SKY ? null : y * SKY + x; }
/** Kosi v vitrini: [polica, mesto]. */
export const pieces = d => range(3).flatMap(s => range(HOOKS).filter(c => c !== d.gaps[s]).map(c => [s, c]));
const near = i => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, y]) => [i % PLATES + x, Math.floor(i / PLATES) + y]).filter(([x, y]) => x >= 0 && x < PLATES && y >= 0 && y < 12 / PLATES).map(([x, y]) => y * PLATES + x);

export { SHARDS };
export const shardOf = id => SHARDS.find(s => s.id === id) || null;
export const dataOf = (shard, seed = shard.seed) => shard.data(rngFrom(`${shard.id}:${seed}`));
/** Izbire, ki ustrezajo vsem namigom, vidnim s temi lečami. */
export const options = (shard, d, lenses = LENSES) => range(shard.n).filter(i => shard.clues.every(c => !c.lenses.every(l => lenses.includes(l)) || c.ok(i, d)));
export const hintsOf = (shard, d) => shard.hints(d, options(shard, d)[0]);
/** Koliko drobcev je pobranih (ids = progress.shards) in ali je leča cela. */
export const countShards = ids => SHARDS.filter(s => ids.includes(s.id)).length;
export const isWhole = ids => countShards(ids) === SHARDS.length;

/* ---------- potek enega obiska ---------- */
export const startSearch = found => ({ found, fails: 0, until: 0, hints: 0 });
/** Dotik izbire i ob času at (ms); vrne { s, event: 'found' | 'empty' | 'pause' | 'paused' | null }. Po treh napačnih je premor kot pri ključavnicah. */
export function pick(shard, d, s, i, at) {
  if (s.found || !Number.isInteger(i) || i < 0 || i >= shard.n || !Number.isFinite(at)) return { s, event: null };
  if (at < s.until) return { s, event: 'paused' };
  if (shard.clues.every(c => c.ok(i, d))) return { s: { ...s, found: true, fails: 0 }, event: 'found' };
  return s.fails + 1 >= MAX_FAILS ? { s: { ...s, fails: 0, until: at + PAUSE_MS }, event: 'pause' } : { s: { ...s, fails: s.fails + 1 }, event: 'empty' };
}
export const nextHint = s => (s.found || s.hints >= HINTS ? s : { ...s, hints: s.hints + 1 });
