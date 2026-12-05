/* =====================================================================
   LETALSKA PATRULJA — šef 16. nivoja: LETEČA TRDNJAVA — FINALE (cela trdnjava, ki je v 8. nivoju pobegnila).
   Tri faze: 1) zunanji stolpi in dva hangarja (izpuščata Ose), 2) odprt pokrov s topom, ki meri (rafali po tri),
   3) jedro, ki se vrti in strelja spirale. Po zmagi trdnjava pade v morje (dieT), nato zaključna sekvenca v sim.js.
   ===================================================================== */
import { BOSS, FPS, W } from '../balance.js';

export const id = 'finale';
export const name = 'Leteča trdnjava';

export function init({ hpMul = 1 } = {}) {
  const T = BOSS.finale, m = v => Math.max(4, Math.round(v * hpMul));
  const tower = (dx, dy, i) => ({ id: 'stolp' + i, x: dx, y: dy, w: 10, h: 10, hp: m(T.tower), max: m(T.tower), active: true });
  const hangar = (dx, i) => ({ id: 'hangar' + i, x: dx, y: 18, w: 16, h: 12, hp: m(T.hangar), max: m(T.hangar), active: true });
  return {
    id, x: W / 2, y: -120, t: 0, limit: T.limit * FPS, phase: 1, ty: 28,
    parts: [tower(-40, 64, 1), tower(40, 64, 2), tower(-36, 38, 3), tower(36, 38, 4), hangar(-22, 1), hangar(22, 2),
      { id: 'top', x: 0, y: -8, w: 14, h: 14, hp: m(T.cannon), max: m(T.cannon), active: false },
      { id: 'jedro', x: 0, y: -52, w: 16, h: 16, hp: m(T.core), max: m(T.core), active: false }],
    done: false, killed: false, leaving: false, dieT: 0, ft: 50, st: 80, spin: 0, aim: Math.PI / 2, open: 0, sink: 0,
  };
}

const outer = B => B.parts.slice(0, 6).filter(p => p.hp > 0);

export function step(B, s, api) {
  B.t++;
  // padec v morje: trdnjava se nagne in potone (izris bere B.sink)
  if (B.killed) { B.dieT++; B.sink = Math.min(1, B.dieT / 200); B.y += 0.35; if (B.dieT > 220) B.done = true; return; }
  if (B.leaving) { B.y -= 1.0; if (B.y < -150) B.done = true; return; }
  const top = B.parts[6], core = B.parts[7];
  if (B.phase === 1 && !outer(B).length) { B.phase = 2; top.active = true; B.ty = 62; B.ft = 60; }
  if (B.phase === 2 && top.hp <= 0) { B.phase = 3; core.active = true; B.ty = 118; B.ft = 70; }
  if (B.phase >= 2) B.open = Math.min(1, B.open + 0.02);
  if (B.y < B.ty) B.y = Math.min(B.ty, B.y + 0.45);
  B.x = W / 2 + 18 * Math.sin(B.t * 0.007);
  if (B.y < B.ty - 30) return;
  const at = p => [B.x + p.x, B.y + p.y];
  if (B.phase === 1) {
    if (--B.ft <= 0) {
      const tw = B.parts.slice(0, 4).filter(p => p.hp > 0);
      if (tw.length) { const p = tw[(B.t >> 5) % tw.length], [x, y] = at(p); api.aim(x, y); }
      B.ft = Math.max(28, 60 - 6 * (4 - tw.length));
    }
    if (--B.st <= 0) {
      for (const h of B.parts.slice(4, 6)) if (h.hp > 0) { const [x, y] = at(h); api.spawn('osa', x, y + 10); }
      B.st = 170;
    }
  } else if (B.phase === 2) {
    const [x, y] = at(top);
    const want = Math.atan2(api.py - y, api.px - x);
    let d = want - B.aim;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    B.aim += Math.max(-0.025, Math.min(0.025, d));   // top se obrača počasi — izmikaj se ob strani
    if (--B.ft <= 0) {
      const k = (B.t >> 3) % 3;
      api.fireAng(x + Math.cos(B.aim) * 8, y + Math.sin(B.aim) * 8, B.aim);
      B.ft = k === 2 ? 64 : 10;
    }
  } else if (B.phase === 3) {
    if (--B.ft <= 0) {
      const [x, y] = at(core);
      B.spin += 0.29;
      api.fireAng(x, y, B.spin); api.fireAng(x, y, B.spin + Math.PI);
      if (core.hp < core.max / 2) api.fireAng(x, y, B.spin + Math.PI / 2);
      B.ft = 16;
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
