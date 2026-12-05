/* Izris: Reka kamnov. */
import { C } from '../../../shared/retro/palette.js';
import { rect, sprite, px } from '../../../shared/retro/gfx.js';
import { sky, ridge, palms, bushes, mist } from '../scenery.js';
import { BANK, WATER, STONE, LOG_Y, BANK_L, BANK_R, WORLD, SW2, LOG_LEN, stoneState, logX, fishPos } from './reka.js';
import { FISH } from '../sprites.js';

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan, t = s.t;
  sky(ctx);
  ridge(ctx, cam, 120, 36, C.purple, 0.1, 3);
  mist(ctx, 100, 20, C.lblue, f);
  palms(ctx, cam, 150, 0.4);
  bushes(ctx, cam, 152, 0.6);
  // voda
  rect(ctx, C.blue, 0, WATER, 320, 200 - WATER);
  rect(ctx, C.lblue, 0, WATER, 320, 1);
  for (let y = WATER + 4; y < 200; y += 5) {
    const sh = Math.floor((t * 0.5 + y * 3) % 32);
    for (let x = -32 + sh - (Math.floor(cam) % 32); x < 320; x += 32) rect(ctx, C.lblue, x, y, 6 + (y % 3), 1);
  }
  // bregova
  for (const [x0, x1] of [[0, BANK_L], [BANK_R, WORLD]]) {
    rect(ctx, C.brown, x0 - cam, BANK, x1 - x0, 200 - BANK);
    rect(ctx, C.green, x0 - cam, BANK, x1 - x0, 3);
    rect(ctx, C.lgreen, x0 - cam, BANK, x1 - x0, 1);
  }
  // hlodi
  for (let j = 0; j < P.logs.length; j++) {
    const lx = logX(P, j, t);
    if (lx == null || lx - cam > 320 || lx - cam < -LOG_LEN) continue;
    const x = lx - cam;
    rect(ctx, C.brown, x, LOG_Y, LOG_LEN, 5); rect(ctx, C.orange, x, LOG_Y, LOG_LEN, 1);
    rect(ctx, C.orange, x, LOG_Y + 1, 2, 3); rect(ctx, C.yellow, x + LOG_LEN - 2, LOG_Y + 1, 2, 3);
  }
  // kamni
  for (let i = 0; i < P.stones.length; i++) {
    const k = P.stones[i], x = k.x - cam;
    if (x < -20 || x > 340) continue;
    const st = stoneState(P, i, t);
    let top = STONE, j = 0;
    if (st === 1) j = o.reduced ? 0 : ((t >> 1) & 1) * 2 - 1;
    if (st === 2) top = WATER + 3;
    if (st === 3) { const o2 = (t + k.ph) % k.p; top = WATER + 3 - Math.round((WATER + 3 - STONE) * (1 - (k.p - o2) / 20)); }
    rect(ctx, st >= 2 ? C.dgrey : C.grey, x - SW2 + j, top, SW2 * 2, WATER + 6 - top);
    if (st < 2) { rect(ctx, C.lgrey, x - SW2 + j, top, SW2 * 2, 1); if (k.p) rect(ctx, C.lgreen, x - SW2 + 2 + j, top + 1, 4, 1); }
    if (st === 1 && (t >> 2) & 1) { px(ctx, C.white, x - 9, WATER - 1 - ((t >> 2) & 3)); px(ctx, C.white, x + 8, WATER - 2 - ((t >> 3) & 3)); }
  }
  // ribe: krogi na vodi (opozorilo) in skok
  for (const fsh of s.jumps) {
    const x = fsh.x - cam;
    if (t < fsh.at) {
      const r = 2 + ((t >> 2) % 4);
      rect(ctx, C.white, x - r, WATER, r * 2 + 1, 1);
      rect(ctx, C.lblue, x - r - 2, WATER + 1, r * 2 + 5, 1);
    }
    const p = fishPos(fsh, t);
    if (p) {
      const up = t < fsh.at + fsh.dur / 2;
      ctx.drawImage(sprite('fish' + (up ? 'u' : 'd'), FISH, { '#': C.orange }, fsh.dir > 0), Math.round(p.x - cam - 4), Math.round(p.y - 2));
    }
  }
  o.drawHero();
}
