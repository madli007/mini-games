/* Izris: Hodnik pasti. */
import { C } from '../../../shared/retro/palette.js';
import { rect, disc, line, sprite } from '../../../shared/retro/gfx.js';
import { FLOOR, CEIL, WORLD, SPIKE_W, BLADE_W, BLADE_Y0, HEAD_R, phase, hammer } from './hodnik.js';
import { MASK } from '../sprites.js';

const MASK_MAP = { k: C.black, m: C.brown, d: C.black, y: C.orange };

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan, t = s.t;
  rect(ctx, C.black, 0, 16, 320, 184);
  // stene (opeke) in strop
  const off = Math.floor(cam);
  rect(ctx, C.brown, 0, CEIL, 320, FLOOR - CEIL);
  for (let y = CEIL + 2; y < FLOOR; y += 7) for (let x = -(off % 20) + ((y / 7 | 0) % 2) * 10; x < 320; x += 20) rect(ctx, C.dgrey, x, y, 18, 5);
  rect(ctx, C.dgrey, 0, CEIL - 6, 320, 6); rect(ctx, C.grey, 0, CEIL - 1, 320, 1);
  // bakle in maske na steni
  for (let i = Math.floor(off / 90); i < Math.floor(off / 90) + 5; i++) {
    const x = i * 90 + 40 - off;
    rect(ctx, C.orange, x, CEIL + 30, 2, 10);
    const fl = o.reduced ? 0 : (t >> 3) & 1;
    rect(ctx, C.yellow, x - 1, CEIL + 25 - fl, 4, 5 + fl); rect(ctx, C.red, x, CEIL + 22 - fl, 2, 3);
    if (i % 2) ctx.drawImage(sprite('mask-dark', MASK, MASK_MAP), x + 30, CEIL + 18);
  }
  // tla
  rect(ctx, C.grey, 0, FLOOR, 320, 200 - FLOOR);
  rect(ctx, C.lgrey, 0, FLOOR, 320, 1);
  for (let x = -(off % 16); x < 320; x += 16) rect(ctx, C.dgrey, x, FLOOR + 1, 1, 200 - FLOOR);
  // izhod
  rect(ctx, C.yellow, WORLD - 14 - cam, FLOOR - 30, 12, 30);
  // pasti za Iskalcem: bodice, rezila
  for (const k of P.traps) {
    const x = k.x - cam;
    if (x < -70 || x > 390) continue;
    if (k.kind === 'spike') {
      const ph = phase(P, k, t);
      rect(ctx, C.dgrey, x - SPIKE_W, FLOOR, SPIKE_W * 2, 2);
      const h = ph === 2 ? 8 : ph === 1 ? 2 : 0;
      for (let i = -SPIKE_W + 1; i < SPIKE_W; i += 3) if (h) { rect(ctx, C.lgrey, x + i, FLOOR - h, 1, h); rect(ctx, C.white, x + i, FLOOR - h, 1, 1); }
    } else if (k.kind === 'blade') {
      const ph = phase(P, k, t);
      rect(ctx, C.dgrey, x - BLADE_W - 4, BLADE_Y0 - 4, 4, 12);   // reža v steni
      rect(ctx, C.black, x - BLADE_W - 3, BLADE_Y0 - 1, 2, 6);
      if (ph === 1 && (o.reduced || (t >> 1) & 1)) rect(ctx, C.white, x - BLADE_W - 2, BLADE_Y0 + 1, 1, 1);
    }
  }
  drawHammersBehind(ctx, s);
  o.drawHero();
  // pred Iskalcem: rezila (izvlečena) in kladiva
  for (const k of P.traps) {
    const x = k.x - cam;
    if (x < -70 || x > 390) continue;
    if (k.kind === 'blade' && phase(P, k, t) === 2) {
      rect(ctx, C.lgrey, x - BLADE_W, BLADE_Y0, BLADE_W * 2, 4);
      rect(ctx, C.white, x - BLADE_W, BLADE_Y0, BLADE_W * 2, 1);
      rect(ctx, C.dgrey, x + BLADE_W - 3, BLADE_Y0 + 1, 3, 3);
    } else if (k.kind === 'hammer' && hammer(k, t).z >= 0) drawHammer(ctx, k, t, cam);
  }
}

/** Kladivo: zadaj (z < 0) temnejše in za Iskalcem, spredaj svetlejše in večje. */
function drawHammer(ctx, k, t, cam) {
  const p = hammer(k, t), x = k.x - cam;
  const behind = p.z < -0.35, front = p.z > 0.35;
  const r = Math.max(4, Math.round(HEAD_R * (1 + 0.25 * p.z)));
  line(ctx, behind ? C.dgrey : C.grey, x, CEIL + 2, p.x - cam, p.y - r);
  disc(ctx, behind ? C.black : C.dgrey, p.x - cam, p.y, r);
  disc(ctx, behind ? C.dgrey : front ? C.lgrey : C.grey, p.x - cam - 1, p.y - 1, r - 2);
  rect(ctx, C.dgrey, x - 3, CEIL - 4, 7, 4);
}
export function drawHammersBehind(ctx, s) {
  for (const k of s.plan.traps) if (k.kind === 'hammer' && hammer(k, s.t).z < 0 && Math.abs(k.x - s.cam - 160) < 230) drawHammer(ctx, k, s.t, s.cam);
}
