/* =====================================================================
   GNEČA — elements.js: ritem elementov sklopov Tovarna in Zima kot čiste
   funkcije časa (trak, stiskalnica, snežna kepa, vrata z urnikom in
   menjavo). Uporabljajo jih sim.js, autopilot.js in izris.
   ===================================================================== */

const mod = (a, b) => ((a % b) + b) % b;

/** Bočna hitrost traku ob času t (flip > 0: smer se obrne na toliko sekund). */
export function beltPush(o, t) {
  return o.flip > 0 && Math.floor((t + o.phase) / o.flip) % 2 ? -o.push : o.push;
}

/** Stiskalnica: pritisnjena je zadnji del vsakega cikla (duty). Vrne { down, h }: h = višina bata 0–1. */
export function pressAt(o, t) {
  const u = mod(t + o.phase, o.every) / o.every, up = 1 - o.duty;
  if (u >= up) return { down: true, h: 0 };
  // hiter dvig, čakanje, tresenje tik pred udarcem je v izrisu
  return { down: false, h: Math.min(1, u / 0.18, (up - u) / 0.05) };
}

/** Snežna kepa: kotali se od z proti topu do `to` in raste od r do rMax. Vrne { n: cikel, on, z, r }. */
export function ballAt(o, t) {
  const s = t + o.phase, n = Math.floor(s / o.every), u = s - n * o.every, z = o.z - o.speed * u;
  const f = Math.min(1, Math.max(0, (o.z - z) / Math.max(0.1, o.z - o.to)));
  return { n, on: s >= 0 && z >= o.to, z, r: o.r + (o.rMax - o.r) * f };
}

/** Ali so vrata z urnikom odprta. */
export function gateOpen(g, t) {
  const c = g.cycle;
  return !c || mod(t + c.phase, c.open + c.closed) < c.open;
}

/** Kateri par { op, v } iz menjave velja ob času t (indeks). */
export function swapIndex(g, t) {
  return Math.floor(t / g.swap.every) % g.swap.list.length;
}
