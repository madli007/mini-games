/* Izris: Kipi, ki gledajo. */
import { C } from '../../../shared/retro/palette.js';
import { rect, px, sprite, line } from '../../../shared/retro/gfx.js';
import { MASK } from '../sprites.js';
import { FLOOR, SHADE, gaze, inShade } from './kipi.js';

const MY = 62;      // vrh maske (32×32)

export function draw(ctx, s, f, o) {
  const cam = s.cam, P = s.plan, t = s.t;
  rect(ctx, C.brown, 0, 16, 320, 184);
  for (let y = 18; y < FLOOR; y += 11) for (let x = -((cam + (y % 2 ? 13 : 0)) % 26); x < 320; x += 26) rect(ctx, C.orange, x, y, 24, 9);
  rect(ctx, C.dgrey, 0, 16, 320, 16); rect(ctx, C.black, 0, 32, 320, 2);
  rect(ctx, C.grey, 0, FLOOR, 320, 28); rect(ctx, C.lgrey, 0, FLOOR, 320, 1);
  for (const k of P.pits) rect(ctx, C.black, k.x - cam, FLOOR, k.w, 28);
  // stebri s senco na tleh
  for (const k of P.pillars) {
    const x = k.x - cam;
    rect(ctx, C.blue, x - SHADE, 34, SHADE * 2, FLOOR - 34); rect(ctx, C.dgrey, x - SHADE + 3, 34, SHADE * 2 - 6, FLOOR - 34);
    rect(ctx, C.lblue, x - SHADE, 34, 1, FLOOR - 34);
    rect(ctx, C.grey, x - SHADE - 2, 34, SHADE * 2 + 4, 5); rect(ctx, C.black, x - SHADE, FLOOR, SHADE * 2, 3);
  }
  for (let i = 0; i < P.masks.length; i++) {
    const k = P.masks[i], mx = (k.x0 + k.x1) / 2 - cam;
    if (k.x1 - cam < 0 || k.x0 - cam > 320) continue;
    const g = gaze(P, k, t);
    rect(ctx, C.black, k.x0 - cam, FLOOR + 1, 1, 6);
    rect(ctx, C.black, mx - 19, MY - 3, 38, 38); rect(ctx, C.dgrey, mx - 18, MY - 2, 36, 36);
    const blink = o.reduced || (t >> 2) & 1;
    if (g.st === 0) {
      // zatilje: maska je obrnjena v zid
      rect(ctx, C.grey, mx - 12, MY + 2, 24, 28); rect(ctx, C.brown, mx - 12, MY + 13, 24, 3); rect(ctx, C.brown, mx - 2, MY + 13, 4, 12);
    } else {
      const w = g.st === 1 ? Math.max(6, Math.round(32 * Math.min(1, (g.o + 4) / P.warn))) : 32;
      const eye = g.st === 2 ? 'r' : blink ? 'y' : 'n';
      ctx.drawImage(sprite('mask-kip-' + eye, MASK, { k: C.black, m: g.st === 2 ? C.yellow : C.lgrey, d: C.orange, y: eye === 'r' ? C.red : eye === 'y' ? C.yellow : C.black }), Math.round(mx - w / 2), MY, w, 32);
      if (g.st === 1 && blink) for (const [a, b, c, d] of [[-19, -3, 38, 1], [-19, 34, 38, 1], [-19, -3, 1, 38], [18, -3, 1, 38]]) rect(ctx, C.yellow, mx + a, MY + b, c, d);
      // pogled: pike do tal, rob odseka; pred pogledom utripa samo črta na tleh
      if (g.st === 2) {
        const y0 = MY + 34;
        for (let y = y0; y < FLOOR; y += 3) {
          const u = (y - y0) / (FLOOR - y0), a = mx + (k.x0 - cam - mx) * u, b = mx + (k.x1 - cam - mx) * u;
          for (let x = Math.ceil(a) + (y % 2) * 3; x < b; x += 6) if (!inShade(P, x + cam)) px(ctx, C.yellow, x, y);
        }
      }
      if (g.st === 2 || blink) for (let x = k.x0; x < k.x1; x += 2) if (!inShade(P, x)) px(ctx, g.st === 2 ? C.red : C.yellow, x - cam, FLOOR + 1);
    }
  }
  o.drawHero();
  if (s.reason === 'zarek' && s.by >= 0 && (o.deadT ?? 0) < 24) {
    const k = P.masks[s.by], mx = (k.x0 + k.x1) / 2 - cam;
    for (const dx of [-7, 6]) { line(ctx, C.red, mx + dx, MY + 12, s.hero.x - cam, s.hero.y - 11); line(ctx, C.white, mx + dx + 1, MY + 12, s.hero.x - cam + 1, s.hero.y - 11); }
  }
}
