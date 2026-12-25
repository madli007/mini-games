/* ALUMINIJADA — predogled.js: slika karte za meni, narisana iz zapisa karte (platno 2D). */
import { build } from '../engine/terrain.js';

const BARVE = [null, [110, 74, 48], [150, 164, 186], [84, 94, 116], [170, 220, 240]], NAJ = 24, shramba = new Map();
/** Ali je slika te karte pri širini w že narisana (izris je takrat takojšen)? */
export const vSpominu = (map, w) => shramba.has(map.id + w);
/** Nariše karto na platno; širina platna določi merilo, okvir se ujema z razmerjem karte. */
export function predogled(c, map) {
  const w = c.width, k = map.W / w, h = c.height = Math.round(map.H / k), key = map.id + w;
  let im = shramba.get(key);
  if (!im) {
    const T = build(map), talina = map.tekocina === 'talina', trava = map.sneg ? [236, 243, 250] : map.tla ? null : [112, 178, 72], tla = BARVE[1].map((c, i) => c * (map.tla?.barva[i] ?? 1)), [r0, g0, b0] = map.izgled || [1, 1, 1], g = c.getContext('2d'); im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = Math.floor((x + 0.5) * k), Y = Math.floor((y + 0.5) * k), m = T.m[Y * T.W + X], up = m === 1 && Y > 8 && !T.m[(Y - 8) * T.W + X], voda = !m && Y > map.voda, q = y / h;
      const b = up && trava ? trava : m === 1 ? (up ? tla.map(c => c * 1.45) : tla) : m ? BARVE[m] : voda ? (talina ? [255, 122, 34] : [44, 112, 156]) : [(40 + 150 * q) * r0, (52 + 70 * q) * g0, (104 + 16 * q) * b0]; im.data.set([b[0], b[1], b[2], 255], (y * w + x) * 4);
    }
    // trakovi: rumena črta s puščicami v smeri teka
    for (const t of map.trakovi || []) { const d = Math.sign(t.v), pika = (x, y, b) => { const X = Math.round(x), Y = Math.round(y); if (X >= 0 && X < w && Y >= 0 && Y < h) im.data.set([...b, 255], (Y * w + X) * 4); }; for (let x = t.x / k; x < (t.x + t.w) / k; x++) for (let y = 0; y < Math.max(3, 12 / k); y++) pika(x, t.y / k + y, [226, 168, 44]); for (let x = t.x + 40; x < t.x + t.w - 20; x += 62) for (let j = -3; j <= 3; j++) for (let e = 0; e < 3; e++) pika(x / k - d * (Math.abs(j) - e), (t.y - 16) / k + j, [255, 226, 130]); }
    shramba.set(key, im); if (shramba.size > NAJ) shramba.delete(shramba.keys().next().value);
  }
  c.getContext('2d').putImageData(im, 0, 0);
}
