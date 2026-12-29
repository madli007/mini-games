/* Izris: Drseča tla. */
import { C } from '../../../shared/retro/palette.js';
import { rect, px, sprite, hashN } from '../../../shared/retro/gfx.js';
import { MASK } from '../sprites.js';
import { DECK, EDGE, HALF, plateX, plateState } from './plosce.js';

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan, t = s.t;
  // dvorana: opeke, stebri in maske v ozadju
  rect(ctx, C.blue, 0, 16, 320, 184);
  const off = Math.floor(cam * 0.4);
  for (let y = 22; y < 128; y += 12) for (let x = -((off + (y % 24 ? 12 : 0)) % 24); x < 320; x += 24) rect(ctx, C.dgrey, x, y, 22, 10);
  for (let i = Math.floor(off / 96) - 1; i < off / 96 + 4; i++) {
    const x = i * 96 - off;
    rect(ctx, C.grey, x, 16, 14, 112); rect(ctx, C.lgrey, x, 16, 3, 112); rect(ctx, C.lgrey, x - 3, 16, 20, 5);
    ctx.drawImage(sprite('mask-hall', MASK, { k: C.black, m: C.grey, d: C.dgrey, y: C.orange }), x + 40, 50, 32, 32);
  }
  // jama: pasovi v temo
  [C.purple, C.blue, C.black].forEach((c, i) => rect(ctx, c, 0, 128 + i * 12, 320, i === 2 ? 60 : 12));
  for (let i = 0; i < 40; i++) if (hashN(i) < 0.6) px(ctx, C.purple, (i * 23 - cam * 0.7 % 320 + 640) % 320, 156 + hashN(i * 9) * 42);
  for (const [x0, x1] of [[0, EDGE], [P.end, P.world]]) {
    rect(ctx, C.orange, x0 - cam, DECK, x1 - x0, 50); rect(ctx, C.yellow, x0 - cam, DECK, x1 - x0, 2);
    for (let y = DECK + 8; y < 200; y += 10) rect(ctx, C.brown, x0 - cam, y, x1 - x0, 1);
  }
  for (let i = 0; i < P.plates.length; i++) {
    const k = P.plates[i], c = plateX(P, i, t) - cam;
    if (k.x - cam < -50 || k.x - cam > 370) continue;
    rect(ctx, C.dgrey, k.x - k.amp - HALF - cam, DECK + 10, (k.amp + HALF) * 2, 2);        // vodilo pokaže doseg
    const st = plateState(s, i), o2 = st === 2 ? t - s.load[i] - P.hold - P.warn : 0;
    const y = DECK + (st === 2 ? o2 * o2 * 0.15 : 0), j = st === 1 && !o.reduced ? ((t >> 1) & 1) * 2 - 1 : 0;
    if (y > 200) continue;
    rect(ctx, C.grey, c - HALF + j, y, HALF * 2, 9); rect(ctx, k.weak ? C.pink : C.lgrey, c - HALF + j, y, HALF * 2, 2);
    rect(ctx, C.dgrey, c - HALF + j, y + 8, HALF * 2, 1);
    if (k.weak) for (const [a, b] of [[-6, 3], [-5, 4], [-4, 5], [-4, 6], [3, 3], [4, 4], [4, 5], [5, 6], [6, 7]]) px(ctx, C.black, c + a + j, y + b);
    else rect(ctx, C.dgrey, c - 5 + j, y + 4, 10, 2);
    if (st === 1) { px(ctx, C.white, c - 9, y + 12 + (t & 7)); px(ctx, C.white, c + 7, y + 11 + ((t + 3) & 7)); }
  }
  o.drawHero();
}
