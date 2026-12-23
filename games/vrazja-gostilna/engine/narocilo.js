/* VRAŽJA GOSTILNA — engine/narocilo.js: »Naročilo!« (spomin): zaporedja iz semena, točkovanje in boti. Rezultat = [ms, …pritisnjeni]. Brez DOM. */
import { rng } from '../../../shared/util.js';

export const FOOD = [{ icon: '🍺', name: 'pivo' }, { icon: '🥨', name: 'presta' }, { icon: '🍗', name: 'krača' }, { icon: '🧀', name: 'sir' }, { icon: '🍲', name: 'obara' }, { icon: '🍷', name: 'vino' }];
/** Dolžine naročil in koliko ms je posamezna jed na zaslonu (skupaj s kratkim premorom). */
export const LENGTHS = [3, 4, 5, 6], EACH = [740, 680, 630, 580], BLANK = 130;
export const ORDERS = LENGTHS.length;
/** Rok za vnos (ms) in najkrajši čas med pritiskoma: hitreje človek ne tipka. */
export const typeTime = i => 1800 + LENGTHS[i] * 750;
export const TAP = 50;

/** Vsa naročila: ista jed nikoli ne pride dvakrat zapored. */
export const ordersOf = seed => {
  const r = rng(`${seed}:narocilo`);
  return LENGTHS.map(n => { const l = []; while (l.length < n) { const k = Math.floor(r() * FOOD.length); if (k !== l.at(-1)) l.push(k); } return l; });
};
/** Dolžina prizora in jed, ki je na vrsti ob času t (−1 = premor). */
export const sceneTime = i => LENGTHS[i] * EACH[i];
export const dishAt = (i, t) => (t >= 0 && t < sceneTime(i) && t % EACH[i] < EACH[i] - BLANK ? Math.floor(t / EACH[i]) : -1);
export const prefix = (order, typed) => { let k = 0; while (k < order.length && typed[k] === order[k]) k++; return k; };
/** 10 za vsako pravilno od začetka; celo naročilo še 5 in do 15 za hitrost. */
export function orderPoints(all, seed, i) {
  const order = ordersOf(seed)[i];
  return all.map(([ms, ...typed]) => { const k = prefix(order, typed); return k * 10 + (k === order.length ? 5 + Math.round(15 * Math.max(0, 1 - ms / typeTime(i))) : 0); });
}
/** Bot: vsaka naslednja jed je težja; pri prvi napaki konča. */
export function botOrder(seed, i, id, skill) {
  const r = rng(`${seed}:bot:${id}:${i}`), order = ordersOf(seed)[i], typed = [];
  for (const [k, v] of order.entries()) { if (r() < (0.015 + k * 0.028) * (1.9 - skill * 1.7)) { typed.push((v + 1 + Math.floor(r() * (FOOD.length - 1))) % FOOD.length); break; } typed.push(v); }
  return [Math.round(Math.min(typeTime(i), 450 + typed.length * (380 + (1 - skill) * 330) * (0.85 + r() * 0.3))), ...typed];
}
