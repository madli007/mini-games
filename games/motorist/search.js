/* =====================================================================
   MOTORIST — search.js: iskanje namigov za bota (plezanje po parametrih namigov). Brez DOM-a in brez Node.
   Uporabljata ga tools/motorist-tracks.mjs (uradne in dnevne proge) in generator naključnih prog (gen-verify.js).
   Naključje je vbrizgano (rnd), zato orodje z istim zaporedjem števil dobi iste vožnje kot prej.
   ===================================================================== */
import { runPilot } from './autopilot.js';

/** Park-Miller (isti kot v orodju): rnd(a, c) → število med a in c. */
export function lcg(seed = 12345) {
  let s = seed % 2147483647 || 1;
  const f = (a, c) => { s = (s * 16807) % 2147483647; return a + (c - a) * s / 2147483647; };
  f.reseed = v => { s = v % 2147483647 || 1; };
  return f;
}

const q = (v, s = 100) => Math.round(v * s) / s;
/** Naključni parametri namiga. */
export function randomP(h, rnd) {
  if (h.kind === 'step') return { vx: q(rnd(2.5, 9)), bk: q(rnd(1, 7)), fw: q(rnd(0, 3)), a: q(rnd(0.3, 1)), th: rnd(0, 1) > 0.4 ? 1 : 0, hold: q(rnd(0.15, 1.1)) };
  if (h.kind === 'lift') return { v: q(rnd(2.5, 5)) };
  return { v: q(rnd(2.5, 12)) };
}

/**
 * Plezanje: ob padcu pri x spreminjaj namige pred tem mestom, dokler ni cilja; nato pospešuj.
 * Generator: po vsaki vožnji bota vrne { tries } (za izvajanje v kosih); na koncu { best, tries, hints }.
 */
export function* searchSteps(T, hints0, pl, { cfg = null, max = 3000, polish = 160, rnd, soft = true, maxT = 150, watch = null } = {}) {
  let hints = hints0.map(h => ({ ...h })), tries = 0;
  // vsak prazen odsek dobi še svoj namig hitrosti, da ima iskanje kaj spreminjati
  if (soft) for (let x = T.start.x; x < T.finish.x; x += 12) hints.push({ x0: x, x1: x + 12, soft: 1 });
  // watch: tovarna (() => (run, m) => bool) za vsako vožnjo, npr. »ostani na poti B razcepa«
  const start = hints, run = h => runPilot(T, pl, h, { cfg, maxT, watch: watch?.() });
  let best = run(hints), idle = 0;
  while (!best.finished && tries < max) {
    tries++;
    if (++idle > 220) { hints = start; best = run(hints); idle = 0; }   // slepa ulica (npr. skok v prepad, ki seže dlje)
    const near = hints.filter(h => h.x0 < best.x + 1 && h.x1 > best.x - 16);
    const k = rnd(0, 1) < 0.65 ? 1 : 2;
    const next = hints.slice();
    for (let i = 0; i < k; i++) {
      const h = near[Math.min(near.length - 1, Math.floor(rnd(0, near.length)))];
      next[next.indexOf(h) >= 0 ? next.indexOf(h) : hints.indexOf(h)] = { ...h, p: rnd(0, 1) < 0.15 ? undefined : randomP(h, rnd) };
    }
    const r = run(next);
    yield { tries };
    if (r.finished || r.x > best.x + 0.05) { best = r; hints = next; idle = 0; }
  }
  if (!best.finished) return { best, tries, hints };
  // izboljšanje časa
  for (let i = 0; i < polish; i++) {
    const j = Math.floor(rnd(0, hints.length)), next = hints.slice();
    next[j] = { ...hints[j], p: randomP(hints[j], rnd) };
    const r = run(next);
    yield { tries };
    if (r.finished && r.t < best.t - 0.02) { best = r; hints = next; }
  }
  return { best, tries, hints };
}

/** Iskanje v enem kosu. @returns {{ best, tries, hints }} best = rezultat runPilot, hints = namigi najboljše vožnje */
export function search(T, hints0, pl, o) {
  const it = searchSteps(T, hints0, pl, o);
  for (;;) { const s = it.next(); if (s.done) return s.value; }
}
