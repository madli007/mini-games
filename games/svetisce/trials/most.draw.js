/* Izris: Viseči most. */
import { C } from '../../../shared/retro/palette.js';
import { rect, sprite, line } from '../../../shared/retro/gfx.js';
import { sky, ridge, mist } from '../scenery.js';
import { DECK, B0, B1, PW, NP, WORLD, BIRD_Y, plankState, incoming } from './most.js';
import { BIRD } from '../sprites.js';
import { drawText } from '../../../shared/retro/font.js';

function cliff(ctx, x0, x1) {
  rect(ctx, C.dgrey, x0, DECK, x1 - x0, 200 - DECK);
  rect(ctx, C.grey, x0, DECK, x1 - x0, 3);
  rect(ctx, C.lgreen, x0, DECK - 1, x1 - x0, 1);
  for (let y = DECK + 8; y < 200; y += 9) rect(ctx, C.black, x0 + ((y * 7) % Math.max(1, x1 - x0 - 6)), y, 4, 1);
}

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan;
  sky(ctx);
  ridge(ctx, cam, 110, 40, C.purple, 0.1, 6);
  mist(ctx, 90, 24, C.lblue, f);
  // propad
  rect(ctx, C.blue, 0, 150, 320, 50);
  ridge(ctx, cam, 200, 40, C.dgrey, 0.5, 9);
  mist(ctx, 176, 24, C.cyan, f);
  cliff(ctx, -cam, B0 - cam);
  cliff(ctx, B1 - cam, WORLD - cam);
  // vrvi (ograja)
  const rail = x => DECK - 14 + Math.round(5 * Math.sin(Math.PI * (x - B0) / (B1 - B0)));
  rect(ctx, C.orange, B0 - cam - 2, DECK - 18, 3, 18); rect(ctx, C.orange, B1 - cam - 1, DECK - 18, 3, 18);
  for (let x = Math.max(B0, Math.floor(cam)); x < Math.min(B1, cam + 320); x++) rect(ctx, C.yellow, x - cam, rail(x), 1, 1);
  // deske
  for (let i = 0; i < NP; i++) {
    const x = B0 + i * PW - cam;
    if (x < -PW || x > 320) continue;
    const st = plankState(P, i, s.t);
    if (i % 2 === 0) line(ctx, C.orange, x, rail(B0 + i * PW), x, DECK);
    if (st === 2) continue;
    const j = st === 1 && !o.reduced ? ((s.t >> 1) & 1) : 0;
    rect(ctx, st === 1 ? C.orange : C.brown, x + 1, DECK + j, PW - 1, 3);
    rect(ctx, C.orange, x + 1, DECK + j, PW - 1, 1);
    if (st === 1) rect(ctx, C.black, x + 5, DECK + j, 1, 3);   // razpoka
  }
  o.drawHero();
  // ptice
  for (const b of s.flock) {
    const spr = sprite('bird' + ((s.t >> 3) & 1), BIRD[(s.t >> 3) & 1], { '#': C.white }, b.vx > 0);
    ctx.drawImage(spr, Math.round(b.x - cam - 5), BIRD_Y - 3);
  }
  for (const b of incoming(s)) {
    if (o.reduced || (s.t >> 2) & 1) drawText(ctx, b.side > 0 ? '<' : '>', b.side > 0 ? 310 : 2, BIRD_Y - 4, C.yellow, { shadow: C.black });
  }
}
