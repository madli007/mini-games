/* JAMAR — izris šefa Sabloza (sabljezobi tiger): 0/1 stoji in hodi, 2 prežanje, 3 skok, 4 zdrs, 5 omamljen. */
import { P, R } from '../palette.js';
import { addSprite, put } from '../sprites.js';

const FUR = [P.stone, P.skyL, P.white], DRK = [P.stoneD, P.stone, P.stoneL];
addSprite('sefSablozob', [72, 44, 35, 43, (p, k) => {
  const low = k === 2 || k === 4 ? 5 : 0, air = k === 3, q = k === 1 ? 3 : 0;
  const legs = air ? [[16, 6, 37], [24, 12, 38], [44, 56, 33], [50, 62, 35]] : k === 4 ? [[16, 6, 40], [24, 14, 41], [44, 56, 40], [50, 62, 41]] : [[16, 15 + q, 41], [24, 25 - q, 41], [43, 43 - q, 41], [50, 51 + q, 41]];
  for (const [x, x1, y1] of legs) { p.limb(x, 27 + low, x1, y1 - 2, 4, 3, x === 24 || x === 43 ? DRK : FUR); p.rect(x1 - 3, y1, 8, 3, P.white).set(x1 + 4, y1 + 2, P.ink).set(x1 + 2, y1 + 2, P.ink); }
  p.limb(10, 22 + low, 2, 14 + low + q, 2.4, 1.4, FUR);
  p.ell(32, 23 + low, 22, 10, FUR); p.ell(46, 21 + low, 11, 10, FUR);
  for (let i = 0; i < 6; i++) p.line(16 + i * 6, 14 + low + Math.abs(i - 3), 14 + i * 6, 23 + low, P.blue).line(17 + i * 6, 14 + low + Math.abs(i - 3), 15 + i * 6, 21 + low, P.blue);
  const hx = 57, hy = 17 + low + (air ? -2 : 0);
  p.ell(hx - 5, hy - 8, 3, 3, FUR); p.ell(hx + 3, hy - 9, 3, 3, FUR); p.ell(hx, hy, 9, 8, FUR); p.ell(hx + 6, hy + 3, 5.4, 4, [P.stoneL, P.white, P.white]); p.rect(hx + 10, hy, 3, 2, P.pink);
  p.rect(hx + 1, hy + 6, 9, 3, P.redD); for (const x of [hx + 2, hx + 8]) p.poly([[x - 1, hy + 5], [x + 3, hy + 5], [x + 1, hy + 16]], P.cream);
  if (k === 5) p.line(hx, hy - 4, hx + 4, hy, P.ink).line(hx + 4, hy - 4, hx, hy, P.ink); else p.rect(hx + 1, hy - 4, 4, 3, P.yellow).rect(hx + 3, hy - 4, 2, 3, P.ink).line(hx - 1, hy - 7, hx + 6, hy - 4, P.blueD);
  void R;
}]);
export function drawBoss(ctx, b, x, y, f, env) {
  // senca cilja: kam bo skočil
  if (b.st === 'meri' || b.st === 'skok') { const tx = env.X(b.tx), w = b.st === 'meri' ? 16 + b.t / 2 : 34; ctx.globalAlpha = 0.55; ctx.fillStyle = P.ink; ctx.fillRect(Math.round(tx - w / 2), env.floor - 3, Math.round(w), 3); ctx.globalAlpha = 1; if ((f >> 2) & 1) { ctx.fillStyle = P.red; ctx.fillRect(Math.round(tx - 1), env.floor - 14, 3, 6); ctx.fillRect(Math.round(tx - 1), env.floor - 6, 3, 2); } }
  const k = b.st === 'omamljen' ? 5 : b.st === 'meri' ? 2 : b.st === 'skok' || b.st === 'gor' ? 3 : b.st === 'drsi' ? 4 : b.st === 'bezi' ? ((f >> 2) & 1 ? 3 : 1) : (f >> 4) & 1;
  put(ctx, 'sefSablozob', k, x + (b.st === 'meri' ? ((f >> 2) & 1) : 0), y, { flip: b.dir < 0, white: b.flash > 12 });
  if (b.st === 'omamljen') for (let i = 0; i < 4; i++) { const a = f / 9 + i * 1.57; put(ctx, 'zvezda', 0, x + b.dir * 20 + Math.cos(a) * 15, y - 40 + Math.sin(a) * 4); }
}
