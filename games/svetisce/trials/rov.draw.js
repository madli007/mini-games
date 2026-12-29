/* Izris: Rov z netopirji (tema povsod razen okoli bakle; v temi se vidijo oči jate). */
import { C } from '../../../shared/retro/palette.js';
import { rect, px, sprite, hashN } from '../../../shared/retro/gfx.js';
import { BAT } from '../sprites.js';
import { FLOOR, CEIL, WORLD, GOAL, LIGHT, batX } from './rov.js';

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan, h = s.hero, t = s.t;
  rect(ctx, C.brown, 0, 16, 320, 184);
  // stena: neenakomerni kamni
  for (let y = 16; y < FLOOR; y += 12) for (let i = Math.floor(cam / 20) - 1; i < cam / 20 + 17; i++) {
    const q = hashN(i * 31 + y), x = i * 20 - cam + (y % 24 ? 10 : 0);
    rect(ctx, q < 0.4 ? C.dgrey : q < 0.8 ? C.orange : C.grey, x, y, 18, 10);
    rect(ctx, C.brown, x + 1, y + 7, 17, 3);
  }
  // strop s kapniki
  rect(ctx, C.dgrey, 0, 16, 320, CEIL - 16);
  for (let i = Math.floor(cam / 14) - 1; i < cam / 14 + 24; i++) {
    const n = 6 + hashN(i * 5) * 22, x = i * 14 - cam;
    for (let r = 0; r < n; r++) rect(ctx, r < 2 ? C.dgrey : C.grey, x + r * 5 / n, CEIL + r, Math.max(1, 10 - r * 10 / n), 1);
  }
  // tla in jame
  rect(ctx, C.grey, 0, FLOOR, 320, 200 - FLOOR); rect(ctx, C.lgrey, 0, FLOOR, 320, 1);
  for (let i = Math.floor(cam / 9); i < cam / 9 + 37; i++) px(ctx, C.dgrey, i * 9 - cam, FLOOR + 4 + hashN(i) * 20);
  for (const k of P.pits) { rect(ctx, C.black, k.x - cam, FLOOR, k.w, 28); rect(ctx, C.orange, k.x - cam - 1, FLOOR, 1, 6); rect(ctx, C.orange, k.x + k.w - cam, FLOOR, 1, 6); }
  const wing = o.reduced ? 0 : (t >> 2) & 1;
  const bats = [];
  for (const b of s.flocks) for (let j = 0; j < b.n; j++) bats.push({ x: Math.round(batX(b, j) - cam), y: Math.round(b.y + (o.reduced ? 0 : Math.sin((t + j * 9) * 0.25))) });
  for (const b of bats) ctx.drawImage(sprite('bat' + wing, BAT[wing], { '#': C.purple, o: C.yellow }), b.x - 5, b.y - 3);
  o.drawHero();
  const tx = h.x - cam + h.face * 7, ty = h.y - (h.duck ? 9 : 15);
  if (o.deadT == null) {
    rect(ctx, C.orange, tx, ty, 1, 7);
    rect(ctx, C.yellow, tx - 1, ty - 3, 3, 3); px(ctx, C.white, tx, ty - 2); px(ctx, C.red, tx, ty - 4 - ((f >> 2) & 1));
  }
  // tema: krog svetlobe okoli bakle, rob iz točk
  const R = LIGHT + (o.reduced ? 0 : (f >> 3) & 1), cx = Math.round(h.x - cam), cy = Math.round(Math.min(h.y, FLOOR) - 12);
  for (let y = 16; y < 200; y++) {
    const dy = y - cy, w = Math.abs(dy) < R ? Math.floor(Math.sqrt(R * R - dy * dy)) : 0;
    if (!w) { rect(ctx, C.black, 0, y, 320, 1); continue; }
    rect(ctx, C.black, 0, y, cx - w, 1); rect(ctx, C.black, cx + w, y, 320 - cx - w + 1, 1);
    for (let e = 0; e < 9; e++) if ((e + y) & 1 && w > e) { px(ctx, C.black, cx - w + e, y); px(ctx, C.black, cx + w - e, y); }
  }
  // svetloba na koncu rova
  const gx = GOAL - cam;
  if (gx < 320) { rect(ctx, C.lblue, gx + 6, FLOOR - 34, WORLD - GOAL, 34); rect(ctx, C.cyan, gx + 10, FLOOR - 30, WORLD - GOAL, 30); if (h.x > GOAL - 14) o.drawHero(); }
  // oči v temi
  for (const b of bats) if (Math.abs(b.x - cx) > R - 12) { rect(ctx, C.yellow, b.x - 2, b.y - 1, 2, 2); rect(ctx, C.yellow, b.x + 2, b.y - 1, 2, 2); }
}
