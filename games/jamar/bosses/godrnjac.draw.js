/* JAMAR — izris šefa Godrnjača (jamski medved): 0/1 hoja, 2 dviguje (met, udarec), 3 vzravnan, 4 rjove (svetel trebuh = ranljiv), 5 zadet. */
import { P, R } from '../palette.js';
import { addSprite, put } from '../sprites.js';

const FUR = [P.purpleD, P.stoneD, P.stone], DRK = [P.ink, P.purpleD, P.stoneD];
addSprite('sefGodrnjac', [64, 62, 32, 61, (p, k) => {
  if (k <= 1) {
    const q = k ? 4 : 0;
    for (const [x, o] of [[17, q], [27, -q], [39, -q], [47, q]]) { p.limb(x, 44, x + o, 57, 4.6, 3.8, DRK); p.rect(x + o - 3, 58, 8, 3, P.ink); }
    p.ell(28, 37, 21, 14, FUR); p.ell(22, 29, 10, 7, FUR); head(p, 48, 33, 0);
    return;
  }
  const up = k >= 3, roar = k === 4, hy = roar ? 14 : up ? 13 : 17;
  for (const x of [23, 40]) { p.limb(x, 47, x + (x < 30 ? -2 : 2), 57, 6, 4.4, DRK); p.rect(x - 6, 58, 14, 3, P.ink); }
  p.ell(32, 38, 15, 18, FUR);
  p.ell(35, 40, 9.5, 12.5, roar ? [P.orange, P.yellow, P.white] : k === 5 ? [P.redD, P.red, P.pink] : [P.hair, P.woodL, P.cream]);
  if (k === 2) { p.limb(22, 29, 16, 8, 5, 4, FUR); p.limb(44, 29, 50, 8, 5, 4, FUR); } else if (roar) { p.limb(20, 30, 7, 22, 5, 4, FUR); p.limb(45, 30, 58, 22, 5, 4, FUR); for (const [x, y] of [[4, 18], [6, 17], [8, 17], [56, 17], [58, 17], [60, 18]]) p.rect(x, y, 1, 4, P.white); } else { p.limb(20, 30, 14, 43, 5, 4, FUR); p.limb(45, 30, 51, 43, 5, 4, FUR); }
  head(p, 35, hy, roar ? 2 : k === 5 ? 3 : 1);
}]);
function head(p, x, y, m) {
  p.ell(x - 7, y - 8, 3.6, 3.6, FUR); p.ell(x + 4, y - 9, 3.4, 3.4, FUR); p.ell(x, y, 10.5, 9.5, FUR);
  p.ell(x + 7, y + 4, 6, 4.6, [P.hair, P.woodL, P.cream]); p.ell(x + 11, y + 1, 2.2, 1.8, P.ink);
  if (m === 2) { p.ell(x + 6, y + 7, 5, 4.4, P.redD); p.rect(x + 2, y + 4, 2, 3, P.white).rect(x + 9, y + 4, 2, 3, P.white).rect(x + 5, y + 10, 2, 2, P.white); } else p.line(x + 3, y + 7, x + 11, y + 6, P.ink);
  if (m === 3) p.line(x, y - 5, x + 4, y - 1, P.ink).line(x + 4, y - 5, x, y - 1, P.ink);
  else p.rect(x, y - 4, 4, 3, P.yellow).rect(x + 2, y - 4, 2, 3, P.red).line(x - 2, y - 7, x + 5, y - 4, P.ink);
}
export function drawBoss(ctx, b, x, y, f) {
  const k = b.st === 'rjove' ? 4 : b.st === 'vzravna' ? 3 : b.st === 'mece' || b.st === 'dviguje' ? 2 : b.st === 'zadet' ? 5 : (f >> 3) & 1;
  put(ctx, 'sefGodrnjac', k, x + (b.st === 'rjove' ? (f & 2) - 1 : 0), y, { flip: b.dir < 0, white: b.flash > 12 });
  if (b.st === 'mece' && b.t < 28) put(ctx, 'skala', 0, x + b.dir * 10, y - 46);
}
