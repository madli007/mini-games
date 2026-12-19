/* =====================================================================
   JAMAR — šef SABLOZOB (sabljezobi tiger), konec nivoja 3-3.
   Krog: čaka → skok na ledeno polico → senca na tleh (cilj skoka, opozorilo) → skok v loku → dolg zdrs po ledu → omamljen
   in ranljiv. Po polovici energije ob pristanku s stropa v vrsti popadajo ledene sveče.
   Arena mora imeti polici 4 ploščice nad tlemi ob obeh straneh (»ledge« spodaj).
   ===================================================================== */
import { SUB, T, moveX } from '../engine/physics.js';
import { SABLOZOB as S, DROP_WARN } from '../balance.js';

const mid = A => ((A.x0 + A.x1) * T) / 2;
const ledge = (A, side) => ({ x: side < 0 ? (A.x0 + 3) * T : (A.x1 - 3) * T, y: (A.y1 - 4) * T });

export function make(A) {
  return { kind: 'sablozob', x: ledge(A, 1).x, y: A.y1 * T, hw: S.hw * SUB, h: S.h * SUB, hp: S.hp, max: S.hp, dir: -1, vx: 0, vy: 0, st: 'caka', t: 0, hits: 0, flash: 0, aid: -1, food: 'pecenka', intro: 0, up: 0, ax: 0, ay: 0, tx: 0, ty: 0, D: 1, side: 1 };
}
export const vulnerable = b => b.st === 'omamljen';
export const touchHurts = b => b.st !== 'omamljen' && b.st !== 'bezi' && b.st !== 'gor';

const leap = (b, st, x, y, D) => { b.st = st; b.t = 0; b.ax = b.x; b.ay = b.y; b.tx = x; b.ty = y; b.D = D; b.dir = x < b.x ? -1 : 1; };
function fly(b, H) {
  const t = Math.min(b.t, b.D);
  b.x = b.ax + Math.trunc(((b.tx - b.ax) * t) / b.D);
  b.y = b.ay + Math.trunc(((b.ty - b.ay) * t) / b.D) - Math.floor((H * 4 * t * (b.D - t)) / (b.D * b.D));
  return b.t >= b.D;
}

export function step(s, b, A) {
  const p = s.p, rage = b.hp <= b.max / 2;
  b.t++;
  if (b.flash) b.flash--;
  if (b.st === 'bezi') { b.dir = 1; b.x += 170; b.y = A.y1 * T - (b.t < 24 ? (24 - b.t) * b.t * 8 : 0); return; }
  switch (b.st) {
    case 'caka':
      b.dir = p.x < b.x ? -1 : 1;
      if (b.t > (rage ? S.idle - 14 : S.idle)) { const q = ledge(A, b.x < mid(A) ? -1 : 1); leap(b, 'gor', q.x, q.y, S.jump); s.events.push({ t: 'bossHop' }); }
      break;
    case 'gor': if (fly(b, 2 * T)) { b.st = 'meri'; b.t = 0; b.up = 1; s.events.push({ t: 'bossWarn' }); } break;
    case 'meri': {
      // senca sledi igralcu do zadnje četrtine sekunde, nato obstane
      if (b.t < S.warn - 14) { b.tx = Math.max((A.x0 + 1) * T + b.hw, Math.min((A.x1 - 1) * T - b.hw, p.x)); b.dir = b.tx < b.x ? -1 : 1; }
      if (b.t > S.warn) { leap(b, 'skok', b.tx, A.y1 * T, S.jump); s.events.push({ t: 'charge' }); }
      break;
    }
    case 'skok':
      if (fly(b, T + (T >> 1))) {
        b.st = 'drsi'; b.t = 0; b.up = 0; b.vx = b.dir * 190;
        s.events.push({ t: 'quake', x: b.x, y: b.y });
        if (rage) for (let i = 0, x = b.dir > 0 ? A.x0 * T + T : A.x1 * T - T; x > A.x0 * T && x < A.x1 * T; x += b.dir * 3 * T, i++) s.sh.push({ k: 'sveca', x, y: A.y0 * T + 18 * SUB, vx: 0, vy: 0, g: 13, hw: 4 * SUB, h: 15 * SUB, t: 400, w: DROP_WARN + 12 + i * 12 });
      }
      break;
    case 'drsi':
      b.vx -= Math.sign(b.vx) * 4;
      if (moveX(s.grid, b, b.vx)) { s.events.push({ t: 'thud', x: b.x, y: b.y }); b.vx = 0; }
      if (b.t > S.slide || !b.vx) { b.st = 'omamljen'; b.t = 0; b.hits = 0; b.vx = 0; }
      break;
    case 'omamljen': if (b.t > S.stun || b.hits >= S.hitsPerStun) { b.st = 'caka'; b.t = S.idle - 24; b.side = -b.side; const q = ledge(A, b.side); leap(b, 'gor', q.x, q.y, S.jump); } break;
  }
}
export function hit(s, b, how, dmg = 1) {
  if (b.st !== 'omamljen') return 0;
  b.hp -= dmg; b.hits++; b.flash = 20;
  return 1;
}
