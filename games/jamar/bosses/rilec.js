/* =====================================================================
   JAMAR — šef RILEC (velik merjasec), konec nivoja 1-3.
   čaka → koplje s parkljem (opozorilo) → zalet čez areno → trk v drevo: omamljen in ranljiv, s krošnje padejo storži.
   Po polovici energije se prvič le odbije in se takoj zaleti še enkrat (med drugim zaletom poskoči).
   ===================================================================== */
import { SUB, T, moveX, moveY, rnd } from '../engine/physics.js';
import { RILEC as R, DROP_WARN } from '../balance.js';

export function make(A) {
  return { kind: 'rilec', x: A.x1 * T - 3 * T, y: A.y1 * T, hw: R.hw * SUB, h: R.h * SUB, hp: R.hp, max: R.hp, dir: -1, vx: 0, vy: 0, st: 'caka', t: 0, n: 0, hits: 0, hop: 0, flash: 0, aid: -1, food: 'pecenka', gnd: 1, intro: 0 };
}
export const vulnerable = b => b.st === 'omamljen';
export const touchHurts = b => b.st !== 'omamljen' && b.st !== 'vstaja' && b.st !== 'bezi';

export function step(s, b, A) {
  const p = s.p, rage = b.hp <= b.max / 2;
  b.t++;
  if (b.flash) b.flash--;
  if (b.st === 'bezi') { b.dir = 1; b.x += 170; b.y = A.y1 * T - (b.t < 24 ? (24 - b.t) * b.t * 8 : 0); return; }
  b.vy = Math.min(320, b.vy + 14);
  b.gnd = moveY(s.grid, b, b.vy) > 0 ? 1 : 0;
  if (b.gnd) b.vy = 0;
  switch (b.st) {
    case 'caka':
      b.dir = p.x < b.x ? -1 : 1;
      if (b.t > (rage ? R.idle - 14 : R.idle)) { b.st = 'koplje'; b.t = 0; b.n = rage ? 2 : 1; s.events.push({ t: 'bossWarn' }); }
      break;
    case 'koplje': if (b.t > R.warn) { b.st = 'zalet'; b.t = 0; b.hop = rage && b.n === 1 ? 1 : 0; s.events.push({ t: 'charge' }); } break;
    case 'zalet':
      if (b.hop && b.gnd && Math.abs(p.x - b.x) < 92 * SUB && (p.x - b.x) * b.dir > 0) { b.vy = -230; b.hop = 0; s.events.push({ t: 'bossHop' }); }
      if (moveX(s.grid, b, b.dir * Math.min(rage ? R.v2 : R.v, 40 + b.t * 9))) {
        s.events.push({ t: 'quake', x: b.x, y: b.y });
        // storži s krošnje: prvi nad igralcem, ostali naključno po areni (senca vsaj 0,5 s + padec)
        const n = R.cones - (b.n > 1 ? 2 : 0);
        for (let i = 0; i < n; i++) {
          const x = i === 0 ? p.x : A.x0 * T + T + rnd(s, (A.x1 - A.x0 - 2) * T);
          s.sh.push({ k: 'storz', x, y: A.y0 * T + 8 * SUB, vx: 0, vy: 0, g: 11, hw: 4 * SUB, h: 9 * SUB, t: 400, w: DROP_WARN + i * 9 });
        }
        if (--b.n > 0) { b.st = 'koplje'; b.t = R.warn - 26; b.dir = -b.dir; } else { b.st = 'omamljen'; b.t = 0; b.hits = 0; }
      }
      break;
    case 'omamljen': if (b.t > R.stun || b.hits >= R.hitsPerStun) { b.st = 'vstaja'; b.t = 0; } break;
    case 'vstaja':
      if (b.t < 26) moveX(s.grid, b, (b.x < ((A.x0 + A.x1) * T) / 2 ? 1 : -1) * 40);
      if (b.t > 40) { b.st = 'caka'; b.t = 0; }
      break;
  }
}
export function hit(s, b, how, dmg = 1) {
  if (b.st !== 'omamljen') return 0;
  b.hp -= dmg; b.hits++; b.flash = 20;
  return 1;
}
