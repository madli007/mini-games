/* Izris: Stopnice mask. */
import { C } from '../../../shared/retro/palette.js';
import { rect, disc, sprite, px } from '../../../shared/retro/gfx.js';
import { sky, ridge, palms, mist } from '../scenery.js';
import { BASE, X0, SW, SH, N, TOP_X, TOP_Y, START_X, NICHES, stonePos, wobbling } from './stopnice.js';
import { MASK } from '../sprites.js';

const MASK_MAP = { k: C.dgrey, m: C.grey, d: C.dgrey, y: C.black };
const MASK_HOT = { k: C.dgrey, m: C.grey, d: C.dgrey, y: C.yellow };

function stone(ctx, x, y, e) {
  disc(ctx, e.big ? C.dgrey : C.grey, x, y, e.r);
  disc(ctx, e.big ? C.grey : C.lgrey, x - (e.r > 4 ? 2 : 1), y - (e.r > 4 ? 2 : 1), e.r > 4 ? 3 : 1);
  if (e.big) { px(ctx, C.black, x + 2, y + 1); px(ctx, C.black, x - 1, y + 3); }
}

export function draw(ctx, s, f, o) {
  sky(ctx, 'dusk');
  ridge(ctx, 0, 140, 50, C.purple, 0, 2);
  mist(ctx, 110, 30, C.lblue, f);
  palms(ctx, 0, 192, 0);
  // stopnišče
  for (let i = 0; i < N; i++) {
    const x = X0 + i * SW, top = BASE - (i + 1) * SH;
    rect(ctx, C.grey, x, top, SW, 200 - top);
    rect(ctx, C.lgrey, x, top, SW, 1);
    rect(ctx, C.dgrey, x, top + 1, 1, SH - 1);
    for (let yy = top + 4; yy < 200; yy += 6) rect(ctx, C.dgrey, x + ((yy >> 1) % 2 ? 4 : 11), yy, 1, 3);
  }
  rect(ctx, C.grey, TOP_X, TOP_Y, 320 - TOP_X, 200 - TOP_Y);
  rect(ctx, C.lgrey, TOP_X, TOP_Y, 320 - TOP_X, 1);
  rect(ctx, C.brown, 0, BASE, X0, 10); rect(ctx, C.green, 0, BASE, X0, 2);
  // svetišče na vrhu (od tod se kotalijo kamni)
  rect(ctx, C.dgrey, 296, TOP_Y - 34, 24, 34);
  rect(ctx, C.black, 302, TOP_Y - 22, 18, 22);
  rect(ctx, C.lgrey, 292, TOP_Y - 38, 28, 4);
  const hot = wobbling(s).some(e => e.big);
  ctx.drawImage(sprite(hot ? 'mask-hot' : 'mask', MASK, hot ? MASK_HOT : MASK_MAP), 300, TOP_Y - 56);
  // niše (vdolbine ob stopnišču)
  for (const n of NICHES) {
    const x = X0 + n * SW, top = BASE - (n + 1) * SH;
    rect(ctx, C.dgrey, x + 1, top - 17, SW - 2, 17);
    rect(ctx, C.black, x + 3, top - 15, SW - 6, 15);
    rect(ctx, C.lgrey, x, top - 18, SW, 1);
  }
  // kamni, ki se tresejo na vrhu (opozorilo)
  for (const e of wobbling(s)) {
    const j = o.reduced ? 0 : ((s.t >> 1) & 1) * 2 - 1;
    stone(ctx, START_X + j, TOP_Y - e.r, e);
  }
  o.drawHero();
  for (const e of s.plan.sched) {
    if (e.at > s.t) break;
    const p = stonePos(e, s.t);
    if (p) stone(ctx, p.x, p.y, e);
  }
}
