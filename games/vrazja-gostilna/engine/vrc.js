/* VRAŽJA GOSTILNA — engine/vrc.js: »Grabi vrč!« (blef): vsak na skrivaj izbere vrč, kdor je edini, dobi njegovo vrednost. Točkovanje in boti. Brez DOM. */
import { rng } from '../../../shared/util.js';

export const GRABS = 5, GRAB_MS = 8000, GRAB_REVEAL = 2800;
/** Vrči na mizi: 1–6, pri 6–8 igralcih 1–8. */
export const mugsFor = n => (n > 5 ? 8 : 6);
/** Zadnji krog šteje dvojno. */
export const grabTimes = i => (i === GRABS - 1 ? 2 : 1);
/**
 * Točke kroga (0 = ni izbral). Enaka izbira se polije. Pri dveh igralcih bi najvišji vrč nikoli ne izgubil,
 * zato ima manjši prednost: kdor izbere natanko enega manj, izpije oba.
 */
export function grabPoints(all, i) {
  const k = grabTimes(i);
  return all.map((v, j) => {
    if (!v || all.some((o, q) => q !== j && o === v)) return 0;
    if (all.length === 2) { const o = all[1 - j]; if (o === v + 1) return (v + o) * k; if (o && o === v - 1) return 0; }
    return v * k;
  });
}
/** Uravnotežena izbira za dva (rešitev igre z ničelno vsoto): nobena stalna izbira je ne premaga. */
const DUO = [0, 0.202, 0.281, 0.237, 0.193, 0.087];
/** Zmaga le najboljši, zato je tvegan visok vrč vreden več od povprečja: boti ga izbirajo toliko pogosteje (izmerjeno, da nobena stalna izbira ne izstopa). */
const TILT = { 3: 1.2, 4: 0.75 };
/** Verjetnosti vrčev: vsi, ki se jih splača vzeti, imajo približno enako vrednost. */
export const grabMix = n => (mixes[n] ??= solveMix(n));
const mixes = { 2: DUO };
function solveMix(n) {
  const V = mugsFor(n), mix = c => Array.from({ length: V }, (_, j) => Math.max(0, 1 - (c / (j + 1)) ** (1 / (n - 1))));
  let lo = 0, hi = V;
  for (let k = 0; k < 40; k++) { const c = (lo + hi) / 2; if (mix(c).reduce((a, b) => a + b, 0) > 1) lo = c; else hi = c; }
  const w = mix(lo).map((p, j) => p * (j + 1) ** (TILT[n] ?? 0.5)), sum = w.reduce((a, b) => a + b, 0);
  return w.map(p => p / sum);
}
/** Bot: boljši se drži uravnotežene izbire, slabši včasih pograbi kar po občutku (raje večje). */
export function botGrab(seed, i, id, skill, n) {
  const r = rng(`${seed}:bot:${id}:${i}`), V = mugsFor(n);
  if (r() > 0.45 + skill * 0.55) return Math.min(V, 1 + Math.floor(Math.sqrt(r()) * V));
  let x = r();
  const mix = grabMix(n);
  for (let j = 0; j < V; j++) { x -= mix[j]; if (x < 0) return j + 1; }
  return V - 1;
}
