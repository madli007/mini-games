/* ALUMINIJADA — zid.js: Požarni zid — pregrada v zraku, ki ustavi izstrelke in žarke obeh strani; ni teren.
   Zid v stanju: { x, y (središče), a (kot), w, h, ek (ekipa, ki ga je postavila) }; stoji do naslednje poteze te ekipe (engine/turn.js). */
import { cos, sin } from './trig.js';

/** Točka v sistemu zidu: vzdolž in prečno. */
const vzdolz = (z, x, y) => { const c = cos(z.a), q = sin(z.a), i = x - z.x, j = y - z.y; return [i * c - j * q, i * q + j * c]; };
export const vZidu = (zidovi, x, y) => zidovi.some(z => { const [m, n] = vzdolz(z, x, y); return (m < 0 ? -m : m) <= z.w / 2 && (n < 0 ? -n : n) <= z.h / 2; });

/** Prva točka daljice, ki je v katerem od zidov, ali null. */
export function prestrezi(zidovi, x0, y0, x1, y1) {
  let naj = 2;
  for (const z of zidovi) {
    const [a, b] = vzdolz(z, x0, y0), [c, d] = vzdolz(z, x1, y1); let od = 0, do_ = 1;
    for (const [p, q, m] of [[a, c - a, z.w / 2], [b, d - b, z.h / 2]]) {
      if (Math.abs(q) < 1e-9) { if (Math.abs(p) > m) od = 2; continue; }
      const t0 = (-m - p) / q, t1 = (m - p) / q; od = Math.max(od, Math.min(t0, t1)); do_ = Math.min(do_, Math.max(t0, t1));
    }
    if (od <= do_ && od < naj) naj = od;
  }
  return naj > 1 ? null : { x: x0 + (x1 - x0) * naj, y: y0 + (y1 - y0) * naj };
}
