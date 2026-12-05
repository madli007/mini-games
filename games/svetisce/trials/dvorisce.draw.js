/* Izris: Dvorišče padajočih kamnov. */
import { C } from '../../../shared/retro/palette.js';
import { rect, disc, ellipse, px } from '../../../shared/retro/gfx.js';
import { sky, ridge } from '../scenery.js';
import { GROUND, WORLD, ROCK, ROLL_R, DROP_T, dropY } from './dvorisce.js';
import { drawText } from '../../../shared/retro/font.js';

export function draw(ctx, s, f, o) {
  const cam = s.cam, t = s.t;
  sky(ctx, 'dusk');
  ridge(ctx, cam, 90, 30, C.purple, 0.1, 5);
  // zadnji zid z zobmi (od tod padajo kamni)
  const off = Math.floor(cam * 0.9);
  rect(ctx, C.dgrey, 0, 60, 320, GROUND - 60);
  for (let x = -(off % 16); x < 320; x += 16) rect(ctx, C.dgrey, x, 50, 10, 10);
  for (let y = 64; y < GROUND; y += 8) for (let x = -(off % 24) + ((y >> 3) % 2) * 12; x < 320; x += 24) rect(ctx, C.grey, x, y, 22, 6);
  rect(ctx, C.lgrey, 0, 60, 320, 1);
  // vrata na koncu dvorišča
  const gx = WORLD - 22 - cam;
  rect(ctx, C.black, gx, GROUND - 34, 20, 34); rect(ctx, C.yellow, gx - 3, GROUND - 38, 26, 4);
  // tla (kamnite plošče)
  rect(ctx, C.lgrey, 0, GROUND, 320, 1);
  rect(ctx, C.grey, 0, GROUND + 1, 320, 200 - GROUND);
  for (let x = -(Math.floor(cam) % 20); x < 320; x += 20) rect(ctx, C.dgrey, x, GROUND + 1, 1, 200 - GROUND);
  rect(ctx, C.dgrey, 0, GROUND + 14, 320, 1);
  // sence padajočih kamnov (rastejo)
  for (const d of s.drops) {
    const left = d.at - t, x = d.x - cam;
    if (left > 0) {
      const g = 1 - left / (s.plan.warn + 1);
      ellipse(ctx, C.black, x, GROUND + 1, 1 + Math.round(g * ROCK), 1);
    } else if (left > -20) {
      // drobir
      for (let k = 0; k < 6; k++) px(ctx, C.lgrey, x - 8 + k * 3, GROUND - 1 - ((k * 5 - left) % 3));
    }
  }
  // kotaleči kamni: prah na robu (opozorilo)
  for (const r of s.rolls) if (t < r.at) {
    const x = r.side > 0 ? 312 : 4;
    if (o.reduced || (t >> 2) & 1) drawText(ctx, r.side > 0 ? '<' : '>', x - 3, GROUND - 14, C.yellow, { shadow: C.black });
    for (let k = 0; k < 4; k++) px(ctx, C.lgrey, x + ((t + k * 3) % 6) - 3, GROUND - 1 - k);
  }
  o.drawHero();
  for (const d of s.drops) {
    const y = dropY(d, t);
    if (y == null) continue;
    const x = d.x - cam;
    rect(ctx, C.grey, x - ROCK, y - 2 * ROCK, 2 * ROCK, 2 * ROCK);
    rect(ctx, C.lgrey, x - ROCK, y - 2 * ROCK, 2 * ROCK, 2);
    rect(ctx, C.dgrey, x + ROCK - 3, y - 2 * ROCK + 2, 3, 2 * ROCK - 2);
  }
  for (const r of s.rolls) if (t >= r.at) {
    const x = r.x - cam;
    disc(ctx, C.grey, x, GROUND - ROLL_R, ROLL_R);
    const a = (r.x * 0.4) % (Math.PI * 2);
    px(ctx, C.dgrey, x + Math.round(Math.cos(a) * 3), GROUND - ROLL_R + Math.round(Math.sin(a) * 3));
  }
  void DROP_T;
}
