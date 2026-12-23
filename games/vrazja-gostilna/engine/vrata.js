/* VRAŽJA GOSTILNA — engine/vrata.js: »Kdo je še notri?« (štetje): prihodi in odhodi iz semena, točkovanje in boti. Rezultat = [ms, število] ali [ms] brez odgovora. Brez DOM. */
import { rng } from '../../../shared/util.js';

/** Po krogih: koliko trenutkov, razmik med njimi in koliko traja hoja (ms). */
export const LEVELS = [{ ticks: 6, gap: 680, walk: 1050 }, { ticks: 8, gap: 570, walk: 950 }, { ticks: 9, gap: 520, walk: 850 }];
export const DOORS = LEVELS.length, MOST = 9, COUNT_TIME = 5000;
/** Drugi v paru zamuja toliko, da se gosta ne prekrijeta. */
const PAIR = 230;

/** Prizor kroga: gostje [{ t, d (1 = noter, −1 = ven), okno, look (0–2 pokrivalo), color (0–5) }] po času, končno število in dolžina. Ven gre samo, kdor je že notri. */
export function visitsOf(seed, i) {
  const { ticks, gap, walk } = LEVELS[i], r = rng(`${seed}:vrata:${i}`), list = [];
  const inside = t => list.reduce((n, g) => n + (g.d < 0 ? (g.t <= t ? -1 : 0) : g.t + walk <= t ? 1 : 0), 0), coming = () => list.reduce((n, g) => n + g.d, 0);
  const add = (t, d, okno = false) => list.push({ t, d, okno, look: Math.floor(r() * 3), color: Math.floor(r() * 6) });
  const flee = i === DOORS - 1 ? 5 + Math.floor(r() * (ticks - 5)) : -1;
  for (let k = 0; k < ticks; k++) {
    const t = 300 + k * gap, can = inside(t) > 0 && coming() > 1;
    if (k === flee && can) { add(t, -1, true); continue; }
    const d = can && r() < 0.36 ? -1 : 1;
    if (d < 0 || coming() < MOST) add(t, d);
    if (k && r() < 0.34) { const e = inside(t + PAIR) > 0 && coming() > 1 && r() < 0.5 ? -1 : 1; if (e < 0 || coming() < MOST) add(t + PAIR, e); }
  }
  if (flee >= 0 && !list.some(g => g.okno)) { const g = list.findLast(v => v.d < 0); if (g) g.okno = true; }
  return { list, walk, count: coming(), time: 300 + ticks * gap + walk + 150 };
}
/** Točno 20 in do 9 za hitrost, za ena mimo 10, za dva mimo 4. */
export function countPoints(all, seed, i) {
  const { count } = visitsOf(seed, i);
  return all.map(([ms, n]) => { const off = n == null ? 9 : Math.abs(n - count); return off ? [0, 10, 4][off] || 0 : 20 + Math.round(9 * Math.max(0, 1 - ms / COUNT_TIME)); });
}
/** Bot s spretnostjo 0,5 zadene približno v polovici krogov. */
export function botCount(seed, i, id, skill) {
  const r = rng(`${seed}:bot:${id}:${i}`), { count } = visitsOf(seed, i), sure = r() < 0.15 + skill * 0.7 + (1 - i) * 0.1;
  const off = sure ? 0 : (r() < 0.75 ? 1 : 2) * (r() < 0.5 ? -1 : 1), n = count + off;
  return [Math.round(700 + (1 - skill) * 900 + r() * 900), n < 0 || n > MOST ? count - off : n];
}
