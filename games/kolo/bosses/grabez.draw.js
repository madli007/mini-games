/* =====================================================================
   KAMNITO KOLO — izris Grabeža (sestavljen iz več delov: rep, telo, krila, noge, vrat, glava, kljun, žar).
   Grabež je izmišljen pernati dinozaver (mešanica ptiča in kuščarja) — vijolično perje, rumen kljun, rdeč greben.
   ===================================================================== */
import { C } from '../../../shared/retro/palette.js';
import { rect, disc, ellipse, line, px } from '../../../shared/retro/gfx.js';
import { BOSS } from '../balance.js';

/**
 * sx = levi rob hitboxa na zaslonu, gy = zaslonska višina tal. dir: 1 desno (beži), −1 levo (napad).
 * pose: 'run' | 'turn' | 'charge' | 'fly' | 'down'; f = sličica; zar = ali nosi žar.
 */
export function drawGrabez(ctx, sx, gy, { dir = 1, pose = 'run', f = 0, zar = true, reduced = false, flyY = 0 } = {}) {
  const w = BOSS.w;
  const cx = Math.round(sx + w / 2);
  const low = pose === 'charge';
  const by = gy - (pose === 'fly' || pose === 'down' ? 28 + flyY : 0);
  const step = reduced ? 0 : (f >> 3) & 1;
  const X = dx => cx + dx * dir;               // zrcaljenje okrog središča
  // senca
  if (pose !== 'fly' && pose !== 'down') ellipse(ctx, C.black, cx, gy, 16, 1);
  // noge
  if (pose === 'fly' || pose === 'down') {
    line(ctx, C.orange, X(-3), by - 10, X(-6), by - 4); line(ctx, C.orange, X(3), by - 10, X(1), by - 4);
  } else {
    const a = step ? 3 : -3;
    line(ctx, C.orange, X(-2), by - 10, X(-2 + a), by - 1); line(ctx, C.orange, X(4), by - 10, X(4 - a), by - 1);
    rect(ctx, C.orange, Math.min(X(-2 + a), X(-2 + a) + 3 * dir), by - 1, 4, 1);
    rect(ctx, C.orange, Math.min(X(4 - a), X(4 - a) + 3 * dir), by - 1, 4, 1);
  }
  // rep (za telesom)
  for (let i = 0; i < 4; i++) {
    const c = i & 1 ? C.lblue : C.purple;
    line(ctx, c, X(-10), by - 14 + (low ? 2 : 0), X(-20 - i), by - 20 - i * 2 + (low ? 6 : 0));
  }
  // telo
  ellipse(ctx, C.purple, X(0), by - 15 + (low ? 3 : 0), 12, 7);
  for (let i = -8; i <= 8; i += 4) rect(ctx, C.lblue, X(i), by - 18 + (low ? 3 : 0), 2, 1);
  ellipse(ctx, C.lblue, X(2), by - 12 + (low ? 3 : 0), 6, 3);
  // krilo
  const flap = pose === 'fly' || pose === 'down' ? (reduced ? 0 : ((f >> 2) & 1) * 8 - 4) : 0;
  line(ctx, C.purple, X(-2), by - 17, X(-12), by - 22 - flap);
  line(ctx, C.lblue, X(-1), by - 16, X(-11), by - 20 - flap);
  line(ctx, C.purple, X(0), by - 16, X(-9), by - 18 - flap);
  // vrat in glava
  const hx = low ? 13 : 9, hy = low ? -14 : -27;
  line(ctx, C.purple, X(7), by - 18, X(hx), by + hy + 4);
  line(ctx, C.purple, X(8), by - 18, X(hx + 1), by + hy + 4);
  ellipse(ctx, C.purple, X(hx + 2), by + hy + 2, 4, 3);
  // greben
  for (let i = 0; i < 3; i++) rect(ctx, C.red, X(hx - 1 + i * 2) - (dir < 0 ? 1 : 0), by + hy - 2 - (i === 1 ? 2 : 1), 1, 2 + (i === 1 ? 1 : 0));
  // oko
  px(ctx, C.white, X(hx + 3), by + hy + 1); px(ctx, C.black, X(hx + 3) + (dir > 0 ? 1 : -1) * 0, by + hy + 2);
  // kljun
  for (let i = 0; i < 5; i++) rect(ctx, C.yellow, Math.min(X(hx + 5 + i), X(hx + 5 + i)), by + hy + 2 + (i > 2 ? 1 : 0), 1, i < 3 ? 2 : 1);
  // žar v kljunu
  if (zar) {
    const glow = reduced ? C.yellow : (f >> 2) & 1 ? C.yellow : C.orange;
    disc(ctx, C.red, X(hx + 9), by + hy + 4, 2);
    px(ctx, glow, X(hx + 9), by + hy + 3); px(ctx, glow, X(hx + 8), by + hy + 4);
  }
  // opozorilo pred napadom
  if (pose === 'turn' && (reduced || (f >> 3) & 1)) {
    rect(ctx, C.yellow, cx - 1, by - 46, 3, 7); rect(ctx, C.yellow, cx - 1, by - 37, 3, 2);
  }
}
