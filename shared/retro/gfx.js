/* =====================================================================
   RETRO (shared/retro) — risarske pomožne funkcije (brskalnik): predpomnjeni sprite-i, pravokotniki, krogi.
   Vse koordinate se zaokrožijo na cele piksle. Uporabljata Pot v svetišče in Letalska patrulja.
   ===================================================================== */
import { PAL } from './palette.js';

const cache = new Map();

/** Sprite iz nizov → platno (predpomnjeno). map: znak → indeks barve; flip: zrcaljeno vodoravno. */
export function sprite(key, rows, map, flip = false, flipV = false) {
  const k = key + (flip ? ':f' : '') + (flipV ? ':v' : '');
  let cv = cache.get(k);
  if (cv) return cv;
  const h = rows.length, w = rows[0].length;
  cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][x];
    const c = ch === '#' ? map['#'] : map[ch];
    if (ch === '.' || c == null) continue;
    g.fillStyle = PAL[c];
    g.fillRect(flip ? w - 1 - x : x, flipV ? h - 1 - y : y, 1, 1);
  }
  cache.set(k, cv);
  return cv;
}

export function rect(ctx, c, x, y, w, h) {
  ctx.fillStyle = PAL[c];
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function px(ctx, c, x, y) { rect(ctx, c, x, y, 1, 1); }

/** Pikselni krog (poln). */
export function disc(ctx, c, cx, cy, r) {
  ctx.fillStyle = PAL[c];
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.6));
    ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}
/** Pikselna elipsa (polna) za sence. */
export function ellipse(ctx, c, cx, cy, rx, ry) {
  ctx.fillStyle = PAL[c];
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5)))));
    ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}
export function line(ctx, c, x0, y0, x1, y1) {
  ctx.fillStyle = PAL[c];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1);
  }
}

/** Vodoravni pasovi neba (C64 »raster« prelivi): [[barva, višina], …] od y naprej. */
export function bands(ctx, y, list, w = 320) {
  for (const [c, h] of list) { rect(ctx, c, 0, y, w, h); y += h; }
  return y;
}

/** Deterministično »naključje« za okras (iz celega števila). */
export const hashN = n => {
  let x = (n | 0) * 374761393 + 668265263;
  x = (x ^ (x >>> 13)) * 1274126177;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
