/* VRAŽJA GOSTILNA — engine/board.js: plošča kot graf (20 polj, razcepa, premični most, sod), izhodi in razdalje. Brez DOM. */

/** Vrste polj: pult (začetek, +3 mimo), plus, minus, stava (vragova ponudba), dvoboj, pivo (naslednji met +3). */
export const NODES = [
  { x: 11, y: 74, t: 'pult' }, { x: 7, y: 58, t: 'plus' }, { x: 8, y: 41, t: 'stava' }, { x: 14, y: 25, t: 'plus' },
  { x: 27, y: 13, t: 'minus' }, { x: 42, y: 9, t: 'plus' }, { x: 57, y: 9, t: 'dvoboj' }, { x: 72, y: 14, t: 'pivo' },
  { x: 86, y: 24, t: 'plus' }, { x: 93, y: 40, t: 'minus' }, { x: 92, y: 57, t: 'plus' }, { x: 84, y: 72, t: 'stava' },
  { x: 67, y: 79, t: 'plus' }, { x: 48, y: 80, t: 'pivo' }, { x: 29, y: 79, t: 'minus' },
  { x: 32, y: 31, t: 'stava' }, { x: 60, y: 29, t: 'plus' },
  { x: 74, y: 47, t: 'dvoboj' }, { x: 54, y: 53, t: 'stava' }, { x: 34, y: 59, t: 'plus' },
];
const EDGES = [
  ...Array.from({ length: 14 }, (_, i) => [i, i + 1]), [14, 0],
  [15, 16], [16, 8],                          // bližnjica pod mostom
  [9, 17], [17, 18], [18, 19], [19, 14],      // klet
];
/** Kam lahko poraženec postavi most. Tretja lega pelje iz kleti nazaj gor. */
export const BRIDGES = [[3, 15], [5, 16], [18, 16]];
/** Polja, na katerih je lahko ključ (15 je brez mostu nedosegljivo). */
export const KEY_NODES = NODES.map((_, i) => i).filter(i => i !== 0 && i !== 15);

export const edges = b => [...EDGES, BRIDGES[b.bridge]];
const same = (a, b) => !!b && a[0] === b[0] && a[1] === b[1];
const raw = (b, n, back) => edges(b).filter(e => e[back ? 1 : 0] === n);

/** Izhodi s polja n. b = { bridge, barrel }; back = pravilo Rikverc. Nikoli prazno. */
export function exits(b, n, back = false) {
  let out = raw(b, n, back);
  if (back) {                                 // slepo polje 15 brez mostu: vanj ne gremo, iz njega obrnemo naprej
    const live = out.filter(e => raw(b, e[0], true).length);
    if (live.length) out = live;
    if (!out.length) return exits(b, n, false);
  }
  const free = out.filter(e => !same(e, b.barrel));
  return (free.length ? free : out).map(e => e[back ? 0 : 1]);
}
/** Poti na razcepih, ki jih lahko zapre sod. */
export function barrelSpots(b) {
  return edges(b).filter(e => raw(b, e[0], false).length > 1 && !same(e, b.barrel));
}
/** Najmanjše število korakov od a do cilja (Infinity, če ne gre). */
export function dist(b, a, goal, back = false) {
  const seen = new Map([[a, 0]]), q = [a];
  while (q.length) {
    const n = q.shift();
    if (n === goal) return seen.get(n);
    for (const m of exits(b, n, back)) if (!seen.has(m)) { seen.set(m, seen.get(n) + 1); q.push(m); }
  }
  return Infinity;
}
