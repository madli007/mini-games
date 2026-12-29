/* Izris: Slap z vrvmi. */
import { C } from '../../../shared/retro/palette.js';
import { rect, px, line, hashN } from '../../../shared/retro/gfx.js';
import { sky, ridge, bushes, mist } from '../scenery.js';
import { LEDGE, PIVOT, ROPE, EDGE, ROCK_W, ropeAt } from './slap.js';

function rock(ctx, x, w, seed) {
  rect(ctx, C.dgrey, x, LEDGE, w, 200 - LEDGE);
  rect(ctx, C.grey, x + 2, LEDGE + 2, w - 6, 200 - LEDGE);
  for (let i = 0; i < w * 0.6; i++) px(ctx, hashN(seed + i) < 0.5 ? C.lgrey : C.dgrey, x + 2 + hashN(seed + i * 3) * (w - 5), LEDGE + 5 + hashN(seed + i * 7) * 42);
  rect(ctx, C.green, x, LEDGE, w, 3); rect(ctx, C.lgreen, x, LEDGE, w, 1);
}

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan, t = s.t;
  sky(ctx);
  ridge(ctx, cam, 110, 44, C.purple, 0.1, 5);
  // stena slapa s curki (počasnejša od ospredja)
  const off = Math.floor(cam * 0.5);
  rect(ctx, C.blue, 0, 66, 320, 134);
  for (let x = -(off % 8); x < 320; x += 8) {
    const n = Math.floor((x + off) / 8), h = hashN(n);
    rect(ctx, h < 0.45 ? C.lblue : C.blue, x, 66, 5, 134);
    const y0 = o.reduced ? 0 : t * (1.4 + h);
    for (let k = 0; k < 3; k++) rect(ctx, h < 0.3 ? C.white : C.cyan, x + (k * 3) % 7, 66 + (y0 + k * 45 + h * 90) % 134, 1, 12 + h * 10);
  }
  rect(ctx, C.white, 0, 66, 320, 1); rect(ctx, C.cyan, 0, 67, 320, 2);
  mist(ctx, 176, 24, C.white, f); mist(ctx, 168, 10, C.cyan, f + 9);
  // bregova in skale
  rock(ctx, -cam, EDGE, 11); rock(ctx, P.end - cam, P.world - P.end, 77);
  for (const k of P.rocks) if (k.x - cam > -ROCK_W && k.x - cam < 320) rock(ctx, k.x - cam, ROCK_W, k.x);
  // veja, s katere visijo vrvi
  rect(ctx, C.brown, 0, PIVOT - 6, 320, 5); rect(ctx, C.orange, 0, PIVOT - 6, 320, 1);
  bushes(ctx, cam, PIVOT - 1, 1);
  for (let i = 0; i < P.ropes.length; i++) {
    const r = P.ropes[i], x = r.x - cam;
    if (x < -70 || x > 390) continue;
    rect(ctx, C.yellow, x - 2, PIVOT - 7, 5, 7);
    if (s.broken[i]) { line(ctx, C.yellow, x, PIVOT, x, PIVOT + 14); continue; }
    const e = ropeAt(P, i, t), mine = s.k === i, left = mine ? P.hold - s.held : 999;
    const fray = left <= P.warn;
    const c = fray && (t >> 2) & 1 ? C.pink : C.yellow;
    line(ctx, C.brown, x + 1, PIVOT, e.x - cam + 1, e.y); line(ctx, c, x, PIVOT, e.x - cam, e.y);
    for (let d = 14; d < ROPE; d += 14) { const q = ropeAt(P, i, t, d); px(ctx, C.orange, q.x - cam, q.y); }
    rect(ctx, C.orange, e.x - cam - 1, e.y - 2, 3, 4);
    if (fray) { const q = ropeAt(P, i, t, 20); for (const dx of [-2, 2, 3]) px(ctx, C.white, q.x - cam + dx, q.y + dx); }
  }
  o.drawHero();
  if (s.k >= 0) { const h = s.hero, x = h.x - cam; rect(ctx, C.pink, x - 1, h.y - 20, 4, 3); rect(ctx, C.pink, x - 1, h.y - 15, 4, 3); }
}
