/* =====================================================================
   LETALSKA PATRULJA — šef 12. nivoja: MORSKI OREL, velik hidroplan Škrlatne armade.
   Cikel: v zraku (ranljiva motorja, rafali) → spust na vodo → na vodi (motorja skrita, ranljiva le kabina
   na trupu, strelja počasne usmerjene krogle) → vzlet. Konec, ko je uničena kabina.
   Logika brez DOM-a; `api` da sim.js (fire/aim z mejo gostote in poštenostjo, rnd, px/py).
   ===================================================================== */
import { BOSS, FPS, W } from '../balance.js';

export const id = 'orel';
export const name = 'Morski orel';
const AIR_Y = 50, WATER_Y = 120;

export function init({ hpMul = 1 } = {}) {
  const O = BOSS.orel, m = v => Math.max(4, Math.round(v * hpMul));
  const eng = (dx, i) => ({ id: 'motor' + i, x: dx, y: -2, w: 10, h: 10, hp: m(O.engine), max: m(O.engine), active: true });
  return {
    id, x: W / 2, y: -40, t: 0, limit: O.limit * FPS, phase: 'enter', mt: 0, alt: 1,
    parts: [eng(-24, 1), eng(24, 2), { id: 'kabina', x: 0, y: 12, w: 12, h: 12, hp: m(O.hull), max: m(O.hull), active: false }],
    done: false, killed: false, leaving: false, dieT: 0, ft: 60, sway: 0,
  };
}

const engines = B => B.parts.slice(0, 2).filter(p => p.hp > 0);

export function step(B, s, api) {
  B.t++;
  if (B.killed) { B.dieT++; B.alt = Math.max(0, B.alt - 0.02); if (B.dieT > 120) B.done = true; return; }
  if (B.leaving) { B.alt = 1; B.y -= 1; if (B.y < -60) B.done = true; return; }
  const O = BOSS.orel;
  const cab = B.parts[2];
  B.mt++;
  if (B.phase === 'enter') {
    B.y += 0.6;
    if (B.y >= AIR_Y) { B.y = AIR_Y; B.phase = 'air'; B.mt = 0; }
    return;
  }
  if (B.phase === 'air') {
    B.sway++;
    B.x = W / 2 + 34 * Math.sin(B.sway * 0.014);
    const eng = engines(B);
    for (const p of B.parts.slice(0, 2)) p.active = p.hp > 0;
    cab.active = false;
    if (--B.ft <= 0) {
      const at = p => [B.x + p.x, B.y + p.y + 6];
      if (eng.length === 2) {
        const p = eng[(B.t >> 6) & 1], [x, y] = at(p);
        api.aim(x, y); B.ft = 34;
      } else if (eng.length === 1) {
        const [x, y] = at(eng[0]);
        const a = Math.atan2(api.py - y, api.px - x);
        for (let k = -1; k <= 1; k++) api.fireAng(x, y, a + k * 0.3);
        B.ft = 70;
      } else B.ft = 30;
    }
    // brez motorjev ostane na vodi dlje
    if (B.mt >= (eng.length ? O.air : 60)) { B.phase = 'down'; B.mt = 0; }
  } else if (B.phase === 'down') {
    const k = Math.min(1, B.mt / O.move);
    B.y = AIR_Y + (WATER_Y - AIR_Y) * k; B.alt = 1 - k;
    for (const p of B.parts.slice(0, 2)) p.active = false;
    if (k >= 1) { B.phase = 'water'; B.mt = 0; cab.active = true; B.ft = 40; }
  } else if (B.phase === 'water') {
    B.alt = 0;
    B.y = WATER_Y + B.mt * 0.05;   // rahlo drsi z morjem
    if (--B.ft <= 0) {
      const x = B.x + cab.x, y = B.y + cab.y - 10;
      api.aim(x, y);
      if (engines(B).length < 2) { api.fire(x - 14, y, -0.5, -0.9); api.fire(x + 14, y, 0.5, -0.9); }
      B.ft = 52;
    }
    if (B.mt >= O.water) { B.phase = 'up'; B.mt = 0; cab.active = false; B.y0 = B.y; }
  } else if (B.phase === 'up') {
    const k = Math.min(1, B.mt / O.move);
    B.y = B.y0 + (AIR_Y - B.y0) * k; B.alt = k;
    if (k >= 1) { B.phase = 'air'; B.mt = 0; B.ft = 40; }
  }
}

export function hit(B, x, y, r = 2) {
  if (B.phase === 'enter' || B.killed || B.leaving) return -1;
  for (let i = 0; i < B.parts.length; i++) {
    const p = B.parts[i];
    if (!p.active || p.hp <= 0) continue;
    if (Math.abs(x - (B.x + p.x)) <= p.w / 2 + r && Math.abs(y - (B.y + p.y)) <= p.h / 2 + r) return i;
  }
  return -1;
}
export function onPartDown(B, i) {
  if (B.parts[i].id === 'kabina') { B.killed = true; B.dieT = 0; }
}
export const totalHp = B => B.parts.reduce((a, p) => a + p.max, 0);
