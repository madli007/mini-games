/* ALUMINIJADA — rng.js: naključje s stanjem v navadnem številu (mulberry32), da je stanje tekme čist JSON. */
export function seedOf(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** Naslednje število [0, 1); stanje je v o.rng. */
export function next(o) {
  const a = (o.rng + 0x6D2B79F5) | 0;
  o.rng = a >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** Celo število od a do vključno b. */
export const int = (o, a, b) => a + Math.floor(next(o) * (b - a + 1));
/** Premešana kopija seznama. */
export function shuffle(o, list) {
  const x = [...list];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(next(o) * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
