/* JAMAR — izris šefa Rilca (velik merjasec): telo, glava z okloma, noge; sličice: 0/1 hoja, 2 koplje, 3 omamljen. */
import { P, R } from '../palette.js';
import { addSprite, put } from '../sprites.js';

addSprite('sefRilec', [64, 46, 31, 45, (p, k) => {
  const st = k === 3, d = k === 2 ? 3 : 0, q = k === 1 ? 4 : 0;
  for (const [x, o] of [[14, q], [22, -q], [38, -q], [46, q]]) { p.limb(x, 32, x + o, 41, 4, 2.8, [P.ink, P.woodD, P.hair]); p.rect(x + o - 3, 42, 7, 3, P.ink); }
  p.ell(27, 24, 22, 14, R.boar);
  for (let i = 8; i < 44; i += 3) p.limb(i, 12 + Math.abs(i - 26) * 0.14, i - 3, 5 + Math.abs(i - 26) * 0.2, 2, 0.6, [P.ink, P.woodD, P.hair]);
  p.ell(20, 28, 9, 6, [P.woodD, P.hair, P.hairL]);
  p.line(5, 22, 1, 17, P.hair).line(1, 17, 3, 14, P.hair);
  p.ell(47, 25 + d, 11, 10, R.boar); p.limb(42, 16 + d, 39, 9 + d, 3.6, 1, R.boar); p.limb(49, 15 + d, 49, 9 + d, 2.6, 1, R.boar);
  p.ell(57, 30 + d, 5, 5, [P.redD, P.pink, P.skinL]); p.rect(58, 28 + d, 2, 3, P.redD).rect(61, 29 + d, 1, 2, P.redD);
  p.limb(52, 35 + d, 58, 24 + d, 2, 0.6, R.cream); p.limb(48, 35 + d, 51, 27 + d, 1.6, 0.5, R.cream);
  if (st) p.line(47, 19, 51, 23, P.ink).line(51, 19, 47, 23, P.ink).rect(50, 37, 5, 4, P.red);
  else p.rect(47, 20 + d, 5, 4, P.yellow).rect(50, 21 + d, 2, 3, P.red).line(45, 17 + d, 52, 20 + d, P.ink).line(45, 18 + d, 52, 21 + d, P.ink);
}]);
export function drawBoss(ctx, b, x, y, f) {
  const k = b.st === 'omamljen' ? 3 : b.st === 'koplje' ? 2 : b.st === 'zalet' || b.st === 'bezi' ? (f >> 2) & 1 : b.st === 'vstaja' ? (f >> 3) & 1 : 0;
  put(ctx, 'sefRilec', k, x + (b.st === 'koplje' ? ((f >> 2) & 1) * b.dir * 2 : 0), y + (b.st === 'caka' ? (f >> 4) & 1 : 0), { flip: b.dir < 0, white: b.flash > 12 });
  if (b.st === 'omamljen') for (let i = 0; i < 4; i++) { const a = f / 9 + i * 1.57; put(ctx, 'zvezda', 0, x + b.dir * 16 + Math.cos(a) * 16, y - 42 + Math.sin(a) * 4); }
}
