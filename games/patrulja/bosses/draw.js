/* =====================================================================
   LETALSKA PATRULJA — izris šefov (Velikan, Leteča trdnjava) in mini šefa Kragulja. Samo bere stanje.
   Sestavljeni iz pravokotnikov in elips v 16 barvah; zadet del za trenutek pobeli.
   ===================================================================== */
import { C } from '../../../shared/retro/palette.js';
import { rect, ellipse, disc, px } from '../../../shared/retro/gfx.js';

const R = Math.round;
const flash = (p, c) => (p.hitT > 0 ? C.white : c);

/** Okrogla oznaka armade: bel krog, črn stiliziran krokar (lastna oznaka). */
export function roundel(ctx, x, y, big = false) {
  const r = big ? 4 : 3;
  disc(ctx, C.white, x, y, r);
  disc(ctx, C.red, x, y, r - 1);
  rect(ctx, C.black, x - 1, y - (big ? 2 : 1), 2, big ? 3 : 2);
  px(ctx, C.black, x - 2, y); px(ctx, C.black, x + 1, y);
  px(ctx, C.black, x, y + (big ? 2 : 1));
}

export function drawVelikan(ctx, B, f, reduced) {
  const x = R(B.x), y = R(B.y);
  const dying = B.killed;
  // krila in trup (nos navzdol)
  rect(ctx, C.dgrey, x - 48, y - 5, 96, 12);
  rect(ctx, C.red, x - 46, y - 4, 92, 10);
  rect(ctx, C.pink, x - 46, y - 4, 92, 2);
  rect(ctx, C.purple, x - 48, y + 5, 96, 2);
  rect(ctx, C.dgrey, x - 8, y - 24, 16, 46);
  rect(ctx, C.red, x - 7, y - 23, 14, 44);
  rect(ctx, C.pink, x - 7, y - 23, 3, 44);
  // rep zgoraj
  rect(ctx, C.red, x - 18, y - 24, 36, 6);
  rect(ctx, C.pink, x - 18, y - 24, 36, 1);
  roundel(ctx, x - 30, y + 1, true); roundel(ctx, x + 30, y + 1, true);
  // motorji
  for (let i = 0; i < 4; i++) {
    const p = B.parts[i];
    const ex = x + p.x, ey = y + p.y;
    if (p.hp > 0) {
      rect(ctx, flash(p, C.dgrey), ex - 5, ey - 6, 10, 13);
      rect(ctx, flash(p, C.grey), ex - 3, ey - 4, 6, 9);
      const spin = reduced ? 0 : (f >> 1) & 1;
      rect(ctx, C.lgrey, spin ? ex - 6 : ex - 1, ey + 7, spin ? 12 : 2, 1);
    } else {
      rect(ctx, C.black, ex - 5, ey - 6, 10, 13);
      if (!reduced && (f >> 2) & 1) { px(ctx, C.orange, ex - 1, ey + 2); px(ctx, C.yellow, ex + 1, ey); }
      rect(ctx, C.dgrey, ex - 1, ey + 7 + ((f >> 3) & 3), 3, 2);
    }
  }
  // kabina (nos)
  const k = B.parts[4];
  rect(ctx, k.active ? flash(k, C.lblue) : C.blue, x - 5, y + 13, 10, 9);
  rect(ctx, C.white, x - 3, y + 14, 2, 2);
  if (k.active && !reduced && (f >> 4) & 1) rect(ctx, C.yellow, x - 1, y + 22, 2, 2);
  if (dying && !reduced) for (let i = 0; i < 4; i++) {
    const a = (f * 7 + i * 41) % 90, b = (f * 13 + i * 29) % 40;
    disc(ctx, i & 1 ? C.orange : C.yellow, x - 45 + a, y - 20 + b, 2 + (i & 1));
  }
}

export function drawTrdnjava(ctx, B, f, reduced) {
  const x = R(B.x), y = R(B.y);
  // trup zračne ladje (dolga elipsa), oplata v pasovih
  ellipse(ctx, C.dgrey, x, y, 38, 98);
  ellipse(ctx, C.grey, x, y, 35, 95);
  for (let yy = -88; yy < 92; yy += 12) rect(ctx, C.dgrey, x - 30, y + yy, 60, 1);
  rect(ctx, C.lgrey, x - 22, y - 92, 3, 184);
  // škrlatni pas in oznaka
  rect(ctx, C.red, x - 35, y - 72, 70, 6);
  rect(ctx, C.red, x - 35, y + 78, 70, 4);
  roundel(ctx, x - 20, y - 20, true); roundel(ctx, x + 20, y - 20, true);
  // stranski motorji s propelerji
  for (const sx of [-1, 1]) for (const yy of [-60, -10, 40]) {
    rect(ctx, C.dgrey, x + sx * 40 - 3, y + yy - 6, 6, 12);
    const spin = reduced ? 0 : (f >> 1) & 1;
    rect(ctx, C.lgrey, x + sx * 40 - (spin ? 6 : 1), y + yy - 8, spin ? 12 : 2, 1);
  }
  // deli
  for (let i = 0; i < B.parts.length; i++) {
    const p = B.parts[i], px0 = x + p.x, py0 = y + p.y;
    if (p.id.startsWith('stolp')) {
      if (p.hp > 0) { disc(ctx, flash(p, C.dgrey), px0, py0, 5); disc(ctx, flash(p, C.red), px0, py0, 3); rect(ctx, C.black, px0 - 1, py0, 2, 6); }
      else { disc(ctx, C.black, px0, py0, 5); if (!reduced && (f >> 2) & 1) px(ctx, C.orange, px0, py0 - 1); }
    } else if (p.id === 'hangar') {
      rect(ctx, C.dgrey, px0 - 14, py0 - 8, 28, 16);
      if (p.hp > 0) {
        rect(ctx, flash(p, p.active ? C.purple : C.blue), px0 - 12, py0 - 6, 24, 12);
        for (let k = -10; k < 12; k += 4) rect(ctx, C.black, px0 + k, py0 - 6, 1, 12);
      } else rect(ctx, C.black, px0 - 12, py0 - 6, 24, 12);
    } else if (p.id === 'jedro') {
      disc(ctx, C.dgrey, px0, py0, 9);
      if (p.hp > 0) {
        const glow = p.active && !reduced ? [C.yellow, C.orange, C.red, C.orange][(f >> 3) & 3] : (p.active ? C.yellow : C.purple);
        disc(ctx, flash(p, glow), px0, py0, 6);
        disc(ctx, C.white, px0, py0, 2);
      } else disc(ctx, C.black, px0, py0, 6);
    }
  }
  if (B.killed && !reduced) for (let i = 0; i < 5; i++) {
    const a = (f * 5 + i * 37) % 70, b = (f * 11 + i * 53) % 180;
    disc(ctx, i & 1 ? C.orange : C.yellow, x - 35 + a, y - 90 + b, 2 + (i % 3));
  }
}

/** Kragulj (40×28): velik bombnik, dva stolpa s strelci (e = sovražnik iz bazena). */
export function drawKragulj(ctx, e, f, reduced) {
  const x = R(e.x), y = R(e.y), hit = e.hitT > 0;
  rect(ctx, C.dgrey, x - 20, y - 3, 40, 9);
  rect(ctx, hit ? C.white : C.red, x - 19, y - 2, 38, 7);
  rect(ctx, C.pink, x - 19, y - 2, 38, 1);
  rect(ctx, hit ? C.white : C.red, x - 4, y - 14, 8, 28);
  rect(ctx, C.pink, x - 4, y - 14, 2, 28);
  rect(ctx, C.red, x - 11, y - 14, 22, 4);
  rect(ctx, C.lblue, x - 2, y + 10, 4, 3);
  roundel(ctx, x - 13, y + 1); roundel(ctx, x + 13, y + 1);
  for (const sx of [-1, 1]) {
    disc(ctx, C.dgrey, x + sx * 12, y + 4, 3);
    rect(ctx, C.black, x + sx * 12, y + 4, 1, 4);
    const spin = reduced ? 0 : (f >> 1) & 1;
    rect(ctx, C.lgrey, x + sx * 7 - (spin ? 4 : 0), y + 7, spin ? 8 : 1, 1);
  }
}
