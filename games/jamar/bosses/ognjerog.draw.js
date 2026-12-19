/* JAMAR — izris šefa Ognjeroga (ognjeni trirožec): 0/1 tek, 2 koplje, 3 zataknjen (utripa rep), 4 vzpet, 5 pljuva. */
import { P } from '../palette.js';
import { addSprite, put } from '../sprites.js';

const SKIN = [P.shade, P.redD, P.red], FIRE = [P.red, P.orange, P.yellow], HORN = [P.stoneL, P.cream, P.white];
addSprite('sefOgnjerog', [86, 58, 40, 57, (p, k) => {
  const q = k === 1 ? 4 : 0, d = k === 2 ? 4 : 0, up = k === 4 ? -9 : 0;
  p.limb(16, 34, 4, 42, 5, 1.4, SKIN); p.ell(3, 43, 3, 3, FIRE);
  for (const [x, o, u] of [[20, q, 0], [30, -q, 0], [46, -q, up], [56, q, up]]) { p.limb(x, 40 + u * 0.4, x + o, 51 + u, 6, 4.4, [P.ink, P.shade, P.redD]); p.rect(x + o - 5, 53 + u, 11, 4, P.ink).rect(x + o - 4, 55 + u, 2, 2, P.cream).rect(x + o + 1, 55 + u, 2, 2, P.cream); }
  p.ell(34, 32 + up * 0.3, 24, 15, SKIN); for (let i = 0; i < 6; i++) p.limb(16 + i * 7, 20 + Math.abs(i - 2.5) * 1.6 + up * 0.4, 13 + i * 7, 12 + Math.abs(i - 2.5) * 2 + up * 0.4, 2.6, 0.6, FIRE);
  p.line(20, 34, 28, 38, P.orange).line(28, 38, 36, 34, P.yellow).line(36, 34, 46, 39, P.orange);
  const hx = 62, hy = 28 + d + up;
  p.ell(hx - 7, hy - 5, 6, 14, [P.redD, P.orange, P.yellow]); for (let i = -2; i <= 2; i++) p.ell(hx - 9, hy - 5 + i * 6, 2, 2, P.cream);
  p.ell(hx, hy + 2, 10, 9, SKIN); p.limb(hx + 6, hy + 6, hx + 12, hy + 8, 4, 2.4, SKIN);
  p.limb(hx + 2, hy - 6, hx + 14, hy - 15, 2.6, 0.7, HORN); p.limb(hx - 2, hy - 7, hx + 7, hy - 19, 2.6, 0.7, HORN); p.limb(hx + 11, hy + 3, hx + 18, hy - 3, 2, 0.6, HORN);
  if (k === 5) { p.ell(hx + 10, hy + 9, 5, 4, FIRE); p.ell(hx + 11, hy + 9, 2, 2, P.white); } else p.line(hx + 4, hy + 10, hx + 13, hy + 9, P.ink);
  if (k === 3) p.line(hx, hy - 3, hx + 4, hy + 1, P.ink).line(hx + 4, hy - 3, hx, hy + 1, P.ink); else p.rect(hx + 1, hy - 2, 4, 3, P.yellow).rect(hx + 3, hy - 2, 2, 3, P.ink);
}]);
export function drawBoss(ctx, b, x, y, f) {
  const k = b.st === 'zataknjen' ? 3 : b.st === 'koplje' ? 2 : b.st === 'vzpne' ? 4 : b.st === 'bruha' ? 5 : b.st === 'zalet' || b.st === 'bezi' ? (f >> 2) & 1 : b.st === 'izpuli' ? (f >> 3) & 1 : 0;
  put(ctx, 'sefOgnjerog', k, x + (b.st === 'koplje' || b.st === 'zataknjen' ? ((f >> 2) & 1) * b.dir : 0), y, { flip: b.dir < 0, white: b.flash > 12 });
  if (b.st === 'zataknjen' && (f >> 3) & 1) { ctx.fillStyle = P.yellow; const tx = Math.round(x - b.dir * 38); for (let i = 0; i < 4; i++) ctx.fillRect(tx - 3 + i, y - 36 + i, 7 - 2 * i, 1); }      // puščica: rep
}
