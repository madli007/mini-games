/* ALUMINIJADA — predogled.js: slika karte za meni, narisana iz zapisa karte (platno 2D). */
import { build } from '../engine/terrain.js';

const BARVE = [null, [110, 74, 48], [150, 164, 186], [84, 94, 116], [170, 220, 240]], shramba = new Map();
/** Nariše karto na platno; širina platna določi merilo, okvir se ujema z razmerjem karte. */
export function predogled(c, map) {
  const w = c.width, k = map.W / w, h = c.height = Math.round(map.H / k), key = map.id + w;
  let im = shramba.get(key);
  if (!im) {
    const T = build(map), g = c.getContext('2d'); im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = Math.floor((x + 0.5) * k), Y = Math.floor((y + 0.5) * k), m = T.m[Y * T.W + X], up = m === 1 && Y > 8 && !T.m[(Y - 8) * T.W + X], voda = !m && Y > map.voda, q = y / h;
      const b = up ? [112, 178, 72] : m ? BARVE[m] : voda ? [44, 112, 156] : [40 + 150 * q, 52 + 70 * q, 104 + 16 * q]; im.data.set([b[0], b[1], b[2], 255], (y * w + x) * 4);
    }
    shramba.set(key, im);
  }
  c.getContext('2d').putImageData(im, 0, 0);
}
