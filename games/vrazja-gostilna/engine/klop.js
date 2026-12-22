/* VRAŽJA GOSTILNA — engine/klop.js: »Potegni klop!« (ekipi): udarci iz semena, moč potega po točnosti, povprečje ekipe in boti. Brez DOM. */
import { rng } from '../../../shared/util.js';

export const PULLS = 4, BEATS = 5, LEAD = 1100, FULL = 25;
const GAPS = [900, 780, 680, 590];
/** Trenutki udarcev v potegu i (ms od začetka); vsak poteg je hitrejši. */
export const beatsOf = (seed, i) => { const gap = Math.round(GAPS[i] * (0.95 + rng(`${seed}:klop:${i}`)() * 0.1)); return { gap, at: Array.from({ length: BEATS }, (_, k) => LEAD + k * gap) }; };
/** Moč enega udarca 0–100 pri odmiku d ms. */
export const hitPower = d => Math.max(0, Math.round(100 - Math.max(0, Math.abs(d) - FULL) * 0.6));
/** Kateremu udarcu pripada tap ob času t; −1 = nobenemu. */
export const beatAt = ({ gap, at }, t) => { const k = Math.round((t - at[0]) / gap); return k >= 0 && k < at.length && Math.abs(t - at[k]) <= gap / 2 ? k : -1; };
/** Moč potega 0–100: za vsak udarec šteje samo prvi tap v njegovem oknu, zato divje tapkanje ne pomaga. */
export function pullPower(beats, taps) {
  const got = Array(beats.at.length).fill(null);
  for (const t of taps) { const k = beatAt(beats, t); if (k >= 0) got[k] ??= hitPower(t - beats.at[k]); }
  return got.reduce((a, b) => a + (b || 0), 0) / got.length;
}
export const botPull = (seed, i, id, skill) => {
  const r = rng(`${seed}:bot:${id}:${i}`), b = beatsOf(seed, i), wide = 190 - skill * 110;
  return pullPower(b, b.at.map(t => t + (r() + r() + r() - 1.5) * wide));
};
/** Vsak član dobi povprečje svoje ekipe; gone(j) = izpadel, ne šteje v povprečje. Brez strani vsak vleče zase. */
export function pullPoints(all, sides, gone = () => false) {
  if (!sides) return all.slice();
  const avg = [0, 1].map(v => { const l = all.filter((_, j) => sides[j] === v && !gone(j)); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length * 10) / 10 : 0; });
  return sides.map(v => avg[v]);
}
/** Lega klopi −1 (stran 0) … 1 (stran 1) iz seštevka točk. */
export const benchAt = (sum, sides) => { const of = v => sum[sides.indexOf(v)] || 0; return Math.tanh((of(1) - of(0)) / 45); };
