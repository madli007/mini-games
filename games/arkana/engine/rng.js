/* Arkana — PRNG s stanjem v objektu (stanje dvoboja je navaden JSON, zato je dvoboj ponovljiv iz semena). */
import { hashString } from '../../../shared/util.js';

/** Novo stanje PRNG iz niza ali števila. */
export const rngFrom = seed => ({ s: (typeof seed === 'number' ? seed : hashString(String(seed))) >>> 0 });

/** mulberry32: naslednje število v [0, 1); spremeni r.s. */
export function rnd(r) {
  let t = (r.s = (r.s + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Celo število v [0, n). */
export const rint = (r, n) => Math.floor(rnd(r) * n);

/** Premešaj polje na mestu (Fisher–Yates). */
export function shuffle(r, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rint(r, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
