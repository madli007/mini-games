/* =====================================================================
   LETALSKA PATRULJA — šef 4. nivoja: VELIKAN, ogromen štirimotorni bombnik čez pol zaslona.
   Motorje uničuješ posamično; vsak uničen motor spremeni vzorec streljanja; na koncu kabina.
   Logika brez DOM-a; `api` da sim.js (fire/aim z mejo gostote in poštenostjo, rnd, px/py).
   ===================================================================== */
import { BOSS, FPS, W } from '../balance.js';

export const id = 'velikan';
export const name = 'Velikan';

/** Deli: rel. koordinate (središče), w/h hitboxa. Kabina je aktivna šele, ko so vsi motorji uničeni. */
export function init({ hpMul = 1 } = {}) {
  const e = Math.max(4, Math.round(BOSS.velikan.engine * hpMul)), c = Math.max(6, Math.round(BOSS.velikan.cockpit * hpMul));
  const eng = (dx, i) => ({ id: 'motor' + i, x: dx, y: 2, w: 10, h: 12, hp: e, max: e, active: true });
  return {
    id, x: W / 2, y: -40, t: 0, limit: BOSS.velikan.limit * FPS, phase: 'enter',
    parts: [eng(-36, 1), eng(-18, 2), eng(18, 3), eng(36, 4), { id: 'kabina', x: 0, y: 17, w: 12, h: 10, hp: c, max: c, active: false }],
    done: false, killed: false, leaving: false, dieT: 0, ft: 60,
  };
}

const alive = B => B.parts.filter(p => p.id !== 'kabina' && p.hp > 0);

export function step(B, s, api) {
  B.t++;
  if (B.killed) { B.dieT++; B.y += 0.25; if (B.dieT > 100) B.done = true; return; }
  if (B.leaving) { B.y -= 0.9; if (B.y < -60) B.done = true; return; }
  if (B.phase === 'enter') {
    B.y += 0.55;
    if (B.y >= 52) { B.y = 52; B.phase = 'fight'; B.t0 = B.t; }
    return;
  }
  const tt = B.t - B.t0;
  const eng = alive(B);
  const cock = B.parts[4];
  if (!eng.length && !cock.active) { cock.active = true; B.ft = 40; }
  const sway = cock.active ? 0.016 : 0.01;
  B.x = W / 2 + 32 * Math.sin(tt * sway);
  B.y = 52 + 6 * Math.sin(tt * 0.023);
  if (--B.ft > 0) return;
  const at = p => [B.x + p.x, B.y + p.y + 6];
  if (cock.active) {
    const [x, y] = at(cock);
    const base = Math.atan2(api.py - y, api.px - x);
    for (let k = -2; k <= 2; k++) api.fireAng(x, y, base + k * 0.28);
    B.ft = 80;
  } else if (eng.length === 4) {
    // vsi motorji: pari navzdol, izmenično notranji/zunanji
    const pair = (Math.floor(tt / 45) & 1) ? [eng[0], eng[3]] : [eng[1], eng[2]];
    for (const p of pair) { const [x, y] = at(p); api.fire(x, y, 0, 1); }
    B.ft = 45;
  } else if (eng.length === 3) {
    for (const p of eng) { const [x, y] = at(p); api.aim(x, y); }
    B.ft = 85;
  } else if (eng.length === 2) {
    for (const p of eng) { const [x, y] = at(p); api.aim(x, y); api.fire(x, y, -0.45, 0.9); api.fire(x, y, 0.45, 0.9); }
    B.ft = 90;
  } else {
    const [x, y] = at(eng[0]);
    api.aim(x, y);
    B.ft = (tt >> 4) % 3 === 0 ? 70 : 14;   // rafal treh strelov
  }
}

/** Ali (x, y) zadene aktiven del → indeks dela ali -1. */
export function hit(B, x, y, r = 2) {
  if (B.phase === 'enter' || B.killed || B.leaving) return -1;
  for (let i = 0; i < B.parts.length; i++) {
    const p = B.parts[i];
    if (!p.active || p.hp <= 0) continue;
    if (Math.abs(x - (B.x + p.x)) <= p.w / 2 + r && Math.abs(y - (B.y + p.y)) <= p.h / 2 + r) return i;
  }
  return -1;
}

/** Ko je del uničen: kabina = konec. */
export function onPartDown(B, i) {
  if (B.parts[i].id === 'kabina') { B.killed = true; B.dieT = 0; }
}
/** Skupno zdravje (za DPS izračun v testih). */
export const totalHp = B => B.parts.reduce((a, p) => a + p.max, 0);
