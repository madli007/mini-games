/* VRAŽJA GOSTILNA — engine/sides.js: strani v mini igrah z ekipami ali enim proti vsem: kdo je s kom in koliko dobi vsaka stran. Brez DOM. */

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const members = (sides, side) => sides.flatMap((v, i) => (v === side ? [i] : []));

/**
 * kind = 'ekipi' (čim bolj izenačeni po premoženju; pri lihem številu ima ena stran enega manj) | 'sam' (stran 1 = trenutno vodilni) | drugo → null.
 * worth = premoženje po sedežih, rand = naključje iz semena (odloči med enako dobrimi možnostmi).
 */
export function pickSides(kind, worth, rand) {
  const n = worth.length, pick = list => list[Math.floor(rand() * list.length)];
  if (kind === 'sam') { const top = Math.max(...worth), solo = pick(worth.flatMap((v, i) => (v === top ? [i] : []))); return worth.map((_, i) => (i === solo ? 1 : 0)); }
  if (kind !== 'ekipi') return null;
  let best = Infinity, list = [];
  for (let m = 1; m < 2 ** n - 1; m++) {
    const s = worth.map((_, i) => m >> i & 1), k = members(s, 1).length;
    if (Math.abs(n - 2 * k) > 1) continue;
    const d = Math.abs(mean(worth.filter((_, i) => s[i])) - mean(worth.filter((_, i) => !s[i])));
    if (d < best - 1e-9) { best = d; list = []; }
    if (d < best + 1e-9) list.push(s);
  }
  return pick(list);
}
/** Kdo je v tej igri sam proti vsem; −1, če sta ekipi ali strani ni. */
export function soloOf(sides) { if (!sides) return -1; for (const v of [0, 1]) { const l = members(sides, v); if (l.length === 1 && sides.length > 2) return l[0]; } return -1; }
/** Mesta, če zmaga stran win. */
export const sidePlaces = (sides, win) => sides.map(v => (v === win ? 1 : 1 + members(sides, win).length));
/** Cekini po sedežih: brez strani nagrada mesta; s stranmi si izenačeni razdelijo nagrade mest, ki jih zasedejo (navzdol, da igra ne prinese več kot običajna). */
export const payouts = (prize, places, sides = null) => places.map(p => {
  if (!sides) return prize[p - 1];
  const k = places.filter(v => v === p).length;
  return Math.floor(prize.slice(p - 1, p - 1 + k).reduce((a, b) => a + b, 0) / k);
});
