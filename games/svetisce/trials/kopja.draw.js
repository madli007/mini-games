/* Izris: Dolina kopij. */
import { C } from '../../../shared/retro/palette.js';
import { rect, sprite, ellipse } from '../../../shared/retro/gfx.js';
import { sky, ridge, palms, bushes, ground, mist } from '../scenery.js';
import { GROUND, SPEAR_LEN, FALL_T, throwers } from './kopja.js';
import { HERO_FRAMES, THROWER_MAP } from '../sprites.js';
import { drawText } from '../../../shared/retro/font.js';

export function spear(ctx, x, y, dir) {
  rect(ctx, C.orange, x, y - 1, SPEAR_LEN, 1);
  rect(ctx, C.brown, x, y, SPEAR_LEN, 1);
  const tip = dir < 0 ? x - 3 : x + SPEAR_LEN;
  rect(ctx, C.lgrey, tip, y - 1, 3, 2);
  rect(ctx, C.white, dir < 0 ? tip : tip + 2, y - 1, 1, 1);
  rect(ctx, C.red, dir < 0 ? x + SPEAR_LEN - 2 : x, y - 2, 2, 4);   // pero
}

export function draw(ctx, s, f, o) {
  const cam = s.cam;
  sky(ctx);
  ridge(ctx, cam, 118, 46, C.purple, 0.12, 1);
  mist(ctx, 96, 20, C.lblue, f);
  ridge(ctx, cam, 150, 40, C.blue, 0.3, 4);
  palms(ctx, cam, GROUND - 4, 0.6);
  bushes(ctx, cam, GROUND, 0.85);
  ground(ctx, cam, GROUND);
  // vrata na koncu doline
  const gx = s.plan.goal - cam + 6;
  if (gx > -30 && gx < 340) {
    rect(ctx, C.grey, gx, GROUND - 40, 6, 40); rect(ctx, C.grey, gx + 22, GROUND - 40, 6, 40);
    rect(ctx, C.lgrey, gx - 2, GROUND - 46, 32, 6); rect(ctx, C.dgrey, gx + 6, GROUND - 40, 16, 40);
  }
  // metalci na robu zaslona (opozorilo)
  for (const th of throwers(s)) {
    const x = th.side > 0 ? 302 : 2;
    ctx.drawImage(sprite('thrower', HERO_FRAMES.throw, THROWER_MAP, th.side > 0), x - 4, GROUND - 21);
    if (!o.reduced ? (f >> 2) & 1 : true) drawText(ctx, '!', x, GROUND - 32 - (th.hi ? 6 : 0), C.yellow, { shadow: C.black });
  }
  // padajoča kopja: senca na tleh, nato padec
  for (const k of s.falls) {
    const left = k.at - s.t, sx = k.x - cam;
    if (left > 0) {
      const g = 1 - left / (s.plan.warn + 1);
      ellipse(ctx, C.black, sx, GROUND + 1, 2 + Math.round(g * 5), 1);
    }
    if (left <= FALL_T) {
      const tip = left >= 0 ? GROUND - left * ((GROUND - 20) / FALL_T) : GROUND + 3;
      rect(ctx, C.orange, sx - 1, tip - 18, 1, 15); rect(ctx, C.brown, sx, tip - 18, 1, 15);
      rect(ctx, C.lgrey, sx - 1, tip - 3, 2, 3); rect(ctx, C.red, sx - 2, tip - 20, 4, 2);
    }
  }
  o.drawHero();
  for (const k of s.spears) spear(ctx, k.x - cam, k.y, Math.sign(k.vx));
}
