/* JAMAR — izris Požeruha: 0/1 hoja, 2 dvignjen (topot), 3 zeha (pred ugrizom), 4 gobec v tleh, 5 pobesnel tek, 6 zadet. Isti sprite lovi Jamarja (drawChase). */
import { P } from '../palette.js';
import { addSprite, put } from '../sprites.js';

const SKIN = [P.purpleD, P.purple, '#a870c0'], BELLY = [P.woodL, P.cream, P.white], DRK = [P.ink, P.purpleD, P.purple];
addSprite('sefPozeruh', [112, 80, 46, 79, (p, k) => {
  const run = k === 1 || k === 5 ? 5 : 0, up = k === 2 ? -10 : 0, stuck = k === 4, gape = k === 3;
  p.limb(26, 50, 3, 62 + (run ? -4 : 0), 8, 1.6, SKIN);
  for (const [x, o, u, c] of [[36, run, 0, DRK], [52, -run, up, SKIN]]) { p.limb(x, 54, x + o, 70 + u, 9, 6, c); p.rect(x + o - 8, 74 + u, 19, 5, P.ink); for (let i = 0; i < 3; i++) p.rect(x + o + i * 4, 76 + u, 2, 3, P.white); }
  p.ell(42, 42, 22, 21, SKIN); p.ell(48, 47, 14, 15, BELLY); for (let y = 38; y < 60; y += 5) p.line(38, y, 58, y, P.woodL);
  for (let i = 0; i < 6; i++) p.poly([[18 + i * 6, 30 - i * 2.4 + Math.abs(i - 2)], [22 + i * 6, 18 - i * 2.2 + Math.abs(i - 2)], [26 + i * 6, 28 - i * 2.4 + Math.abs(i - 2)]], P.orange);
  const hx = stuck ? 78 : gape ? 60 : 68, hy = stuck ? 56 : gape ? 16 : 22 + (k === 1 ? 1 : 0);
  p.limb(52, 30, hx - 4, hy + 2, 10, 9, SKIN);
  p.ell(hx, hy, 13, 10, SKIN); p.ell(hx + 14, hy + 1, 13, 7, SKIN);
  const open = gape ? 12 : k === 5 || k === 2 ? 6 : stuck ? 0 : 3;
  if (!stuck) { p.ell(hx + 12, hy + 8 + open, 12, 4, DRK); p.rect(hx + 2, hy + 6, 22, open + 2, P.redD); for (let i = 0; i < 5; i++) { p.poly([[hx + 3 + i * 5, hy + 5], [hx + 7 + i * 5, hy + 5], [hx + 5 + i * 5, hy + 10]], P.white); p.poly([[hx + 3 + i * 5, hy + 8 + open], [hx + 7 + i * 5, hy + 8 + open], [hx + 5 + i * 5, hy + 4 + open]], P.white); } }
  p.rect(hx + 22, hy - 3, 3, 2, P.ink); p.limb(64, 42, 72, 46 + (gape ? -6 : 0), 3, 2, SKIN); p.rect(72, 46 + (gape ? -6 : 0), 4, 2, P.white);
  if (k === 6 || stuck) p.line(hx + 1, hy - 6, hx + 6, hy - 1, P.ink).line(hx + 6, hy - 6, hx + 1, hy - 1, P.ink); else p.rect(hx + 1, hy - 7, 6, 5, k === 5 ? P.red : P.yellow).rect(hx + 4, hy - 7, 2, 5, P.ink).line(hx - 2, hy - 10, hx + 8, hy - 7, P.ink);
  if (stuck) for (const x of [hx + 18, hx + 24, hx + 29]) p.ell(x, 77, 4, 3, [P.stoneD, P.stone, P.stoneL]);
}]);
export function drawBoss(ctx, b, x, y, f) {
  const k = b.st === 'zataknjen' ? 4 : b.st === 'sunek' ? 4 : b.st === 'zine' ? 3 : b.st === 'dviga' || b.st === 'topot' || b.st === 'besni' ? 2 : b.st === 'zadet' ? 6 : b.st === 'teka' || b.st === 'bezi' ? ((f >> 2) & 1 ? 5 : 0) : (f >> 4) & 1;
  put(ctx, 'sefPozeruh', k, x + (b.st === 'zine' || b.st === 'besni' ? ((f >> 2) & 1) * 2 : 0), y, { flip: b.dir < 0, white: b.flash > 12 });
  if (b.st === 'zataknjen' || b.st === 'zadet') for (let i = 0; i < 4; i++) { const a = f / 9 + i * 1.57; put(ctx, 'zvezda', 0, x + b.dir * (b.st === 'zadet' ? 22 : 34) + Math.cos(a) * 16, y - (b.st === 'zadet' ? 72 : 40) + Math.sin(a) * 4); }
}
/** Lov (nivo 5-1): x = črta ugriza, y = tla pod Jamarjem. */
export const drawChase = (ctx, x, y, f, wait) => put(ctx, 'sefPozeruh', wait ? 3 : (f >> 2) & 1 ? 5 : 0, x - 46, y + ((f >> 2) & 1));
