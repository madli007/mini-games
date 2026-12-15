/* ALU OBRAMBA — rng.js: naključje s stanjem v navadnem številu (da je stanje simulacije čist JSON). */
/** Niz → 32-bitno seme (FNV-1a). */
export function seedOf(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** Naslednje število [0, 1); stanje je v o[key] (mulberry32). */
export function next(o, key = 'rng') {
  const a = (o[key] + 0x6D2B79F5) | 0;
  o[key] = a >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = (o, arr) => arr[Math.floor(next(o) * arr.length)];
/** Samostojen generator: r(), r.int(a, b), r.pick(arr), r.shuffle(arr). */
export function make(seed) {
  const o = { rng: seedOf(seed) };
  const r = () => next(o);
  r.int = (a, b) => a + Math.floor(next(o) * (b - a + 1));
  r.pick = a => a[Math.floor(next(o) * a.length)];
  r.shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(next(o) * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return r;
}
