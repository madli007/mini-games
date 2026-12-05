/* =====================================================================
   POT V SVETIŠČE — skupna pokrajina: nebo v pasovih, megla, gore, tropsko rastlinje (paralaksa).
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { rect, bands, hashN, px } from '../../shared/retro/gfx.js';

export const TOP = 16;   // pod vrstico HUD

export function sky(ctx, kind = 'day') {
  if (kind === 'dusk') return bands(ctx, TOP, [[C.blue, 14], [C.purple, 12], [C.lblue, 10], [C.pink, 6], [C.lblue, 30], [C.cyan, 112]]);
  return bands(ctx, TOP, [[C.blue, 10], [C.lblue, 16], [C.cyan, 4], [C.lblue, 4], [C.cyan, 150]]);
}

/** Gorski greben (silhueta) s paralakso. */
export function ridge(ctx, cam, base, height, c, par, seed) {
  const off = Math.floor(cam * par);
  for (let x = 0; x < 320; x++) {
    const wx = x + off;
    const a = Math.sin(wx * 0.021 + seed) * 0.5 + Math.sin(wx * 0.053 + seed * 2) * 0.3 + Math.sin(wx * 0.11 + seed * 3) * 0.2;
    const h = Math.round(height * (0.55 + 0.45 * a));
    rect(ctx, c, x, base - h, 1, h);
  }
}

/** Megla: vodoravne črtkane črte (dither). */
export function mist(ctx, y, h, c, f = 0) {
  for (let yy = y; yy < y + h; yy += 2) for (let x = ((yy >> 1) + (f >> 3)) & 3; x < 320; x += 4) px(ctx, c, x, yy);
}

/** Palma / tropska rastlina na x (zaslon), dno na y. */
export function palm(ctx, x, y, h, seed) {
  const lean = hashN(seed) < 0.5 ? -1 : 1;
  for (let i = 0; i < h; i++) rect(ctx, i % 4 === 0 ? C.brown : C.orange, x + Math.round(lean * i * i / (h * 6)), y - i, 2, 1);
  const tx = x + Math.round(lean * h / 6), ty = y - h;
  for (let k = 0; k < 5; k++) {
    const dir = [-3, -1.6, 0, 1.6, 3][k];
    for (let j = 0; j < 9; j++) rect(ctx, j < 5 ? C.green : C.lgreen, tx + Math.round(dir * j * 0.9), ty + Math.round(Math.abs(dir) * j * j * 0.06) - (k === 2 ? j : 0), 2, 1);
  }
}

/** Grmovje ob tleh (paralaksa par), na y. */
export function bushes(ctx, cam, y, par, c1 = C.green, c2 = C.lgreen) {
  const off = Math.floor(cam * par);
  for (let i = Math.floor(off / 24) - 1; i < Math.floor(off / 24) + 15; i++) {
    const x = i * 24 - off + Math.round(hashN(i) * 10), w = 10 + Math.round(hashN(i + 99) * 14), h = 4 + Math.round(hashN(i + 7) * 6);
    for (let r = 0; r < h; r++) {
      const ww = Math.round(w * Math.sqrt(1 - (r / h) * (r / h)));
      rect(ctx, r < 2 ? c2 : c1, x - ww / 2, y - r, ww, 1);
    }
  }
}

/** Palme s paralakso (vsakih ~70 px sveta). */
export function palms(ctx, cam, y, par) {
  const off = Math.floor(cam * par);
  for (let i = Math.floor(off / 70) - 1; i < Math.floor(off / 70) + 7; i++) {
    if (hashN(i * 3) < 0.35) continue;
    palm(ctx, i * 70 - off + Math.round(hashN(i) * 30), y, 28 + Math.round(hashN(i + 5) * 22), i);
  }
}

/** Tla: travnat rob in prst z vzorcem. */
export function ground(ctx, cam, y, h = 200 - y) {
  rect(ctx, C.lgreen, 0, y, 320, 1);
  rect(ctx, C.green, 0, y + 1, 320, 2);
  rect(ctx, C.brown, 0, y + 3, 320, h - 3);
  for (let i = 0; i < 40; i++) {
    const wx = Math.floor(cam) + i * 8;
    const sx = i * 8 - (Math.floor(cam) % 8);
    if (hashN(Math.floor(wx / 8)) < 0.5) px(ctx, C.orange, sx + 3, y + 6 + Math.round(hashN(wx) * (h - 10)));
  }
}
