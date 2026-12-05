/* =====================================================================
   LETALSKA PATRULJA — šef 8. nivoja: LETEČA TRDNJAVA (kos, ki ga vidiš v 1. delu).
   Dolga zračna ladja se pomika čez zaslon v treh fazah: 1) štirje stolpi, 2) hangar, ki izpušča Ose,
   3) jedro z vrtečimi se rafali. Ladja je nad igralcem (trup ne trči), zadeneš le aktivne dele.
   ===================================================================== */
import { BOSS, FPS, W } from '../balance.js';

export const id = 'trdnjava';
export const name = 'Leteča trdnjava';

export function init({ hpMul = 1 } = {}) {
  const T = BOSS.trdnjava, m = v => Math.max(4, Math.round(v * hpMul));
  const tower = (dx, dy, i) => ({ id: 'stolp' + i, x: dx, y: dy, w: 10, h: 10, hp: m(T.tower), max: m(T.tower), active: true });
  return {
    id, x: W / 2, y: -110, t: 0, limit: T.limit * FPS, phase: 1, ty: 20,
    parts: [tower(-34, 62, 1), tower(34, 62, 2), tower(-30, 34, 3), tower(30, 34, 4),
      { id: 'hangar', x: 0, y: 8, w: 26, h: 14, hp: m(T.hangar), max: m(T.hangar), active: false },
      { id: 'jedro', x: 0, y: -48, w: 16, h: 16, hp: m(T.core), max: m(T.core), active: false }],
    done: false, killed: false, leaving: false, dieT: 0, ft: 50, st: 90, spin: 0,
  };
}

const towers = B => B.parts.slice(0, 4).filter(p => p.hp > 0);

export function step(B, s, api) {
  B.t++;
  if (B.killed) { B.dieT++; B.y -= 0.3; if (B.dieT > 140) B.done = true; return; }
  if (B.leaving) { B.y -= 1.0; if (B.y < -140) B.done = true; return; }
  // faze: cilj ladje po navpičnici, da je aktivni del v zgornji polovici
  const hangar = B.parts[4], core = B.parts[5];
  if (B.phase === 1 && !towers(B).length) { B.phase = 2; hangar.active = true; B.ty = 58; B.st = 40; }
  if (B.phase === 2 && hangar.hp <= 0) { B.phase = 3; core.active = true; B.ty = 112; B.ft = 60; }
  if (B.y < B.ty) B.y = Math.min(B.ty, B.y + 0.45);
  B.x = W / 2 + 16 * Math.sin(B.t * 0.008);
  if (B.y < B.ty - 30) return;   // še prihaja
  const at = p => [B.x + p.x, B.y + p.y];
  if (B.phase === 1) {
    if (--B.ft <= 0) {
      const tw = towers(B);
      const p = tw[(B.t >> 5) % tw.length];
      const [x, y] = at(p); api.aim(x, y);
      B.ft = Math.max(26, 64 - 8 * (4 - tw.length));
    }
  } else if (B.phase === 2) {
    if (--B.st <= 0) {
      const [x, y] = at(hangar);
      api.spawn('osa', x - 8, y + 8); api.spawn('osa', x + 8, y + 8);
      B.st = 150;
    }
    if (--B.ft <= 0) { const [x, y] = at(hangar); api.fire(x - 12, y, 0, 1); api.fire(x + 12, y, 0, 1); B.ft = 70; }
  } else if (B.phase === 3) {
    if (--B.ft <= 0) {
      const [x, y] = at(core);
      B.spin += 0.33;
      for (let k = 0; k < 4; k++) api.fireAng(x, y, B.spin + k * Math.PI / 2);
      B.ft = 22;
    }
  }
}

export function hit(B, x, y, r = 2) {
  if (B.killed || B.leaving || B.y < B.ty - 30) return -1;
  for (let i = 0; i < B.parts.length; i++) {
    const p = B.parts[i];
    if (!p.active || p.hp <= 0) continue;
    if (Math.abs(x - (B.x + p.x)) <= p.w / 2 + r && Math.abs(y - (B.y + p.y)) <= p.h / 2 + r) return i;
  }
  return -1;
}
export function onPartDown(B, i) {
  if (B.parts[i].id === 'jedro') { B.killed = true; B.dieT = 0; }
}
export const totalHp = B => B.parts.reduce((a, p) => a + p.max, 0);
