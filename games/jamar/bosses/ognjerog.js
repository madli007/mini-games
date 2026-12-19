/* =====================================================================
   JAMAR — šef OGNJEROG (ognjeni trirožec), konec nivoja 4-3.
   1. faza: koplje (opozorilo) → zalet čez areno → rogovi se zataknejo v steno: ranljiv je REP (zadetek od zadaj ali od zgoraj).
   2. faza (≤ 5 energije): med zaleti se vzpne in udari ob tla → po tleh stečeta dva vala lave (skoči čeznje).
   3. faza (≤ 2): pljuva ognjene krogle v loku.
   ===================================================================== */
import { SUB, T, moveX, rnd } from '../engine/physics.js';
import { OGNJEROG as O, DROP_WARN } from '../balance.js';

export function make(A) {
  return { kind: 'ognjerog', x: A.x1 * T - 3 * T, y: A.y1 * T, hw: O.hw * SUB, h: O.h * SUB, hp: O.hp, max: O.hp, dir: -1, vx: 0, vy: 0, st: 'caka', t: 0, n: 0, hits: 0, flash: 0, aid: -1, food: 'pecenka', intro: 0 };
}
const phase = b => (b.hp <= Math.ceil(b.max / 4) ? 3 : b.hp <= Math.ceil((b.max * 5) / 8) ? 2 : 1);
export const vulnerable = b => b.st === 'zataknjen';
export const touchHurts = b => b.st !== 'zataknjen' && b.st !== 'izpuli' && b.st !== 'bezi';

export function step(s, b, A) {
  const p = s.p, f = phase(b);
  b.t++;
  if (b.flash) b.flash--;
  if (b.st === 'bezi') { b.dir = 1; b.x += 170; b.y = A.y1 * T - (b.t < 24 ? (24 - b.t) * b.t * 8 : 0); return; }
  switch (b.st) {
    case 'caka':
      b.dir = p.x < b.x ? -1 : 1;
      if (b.t > O.idle - f * 4) {
        // zaporedje: (2. faza) topot, zalet; (3. faza) pljuvanje, topot, zalet
        const seq = f === 1 ? ['koplje'] : f === 2 ? ['vzpne', 'koplje'] : ['bruha', 'vzpne', 'koplje'];
        b.st = seq[b.n % seq.length]; b.n = (b.n + 1) % seq.length; b.t = 0; s.events.push({ t: 'bossWarn' });
      }
      break;
    case 'koplje': if (b.t > O.warn) { b.st = 'zalet'; b.t = 0; s.events.push({ t: 'charge' }); } break;
    case 'zalet':
      if (moveX(s.grid, b, b.dir * Math.min(f > 1 ? O.v2 : O.v, 40 + b.t * 9))) { b.st = 'zataknjen'; b.t = 0; b.hits = 0; s.events.push({ t: 'quake', x: b.x, y: b.y }); }
      break;
    case 'zataknjen': if (b.t > O.stun || b.hits >= O.hitsPerStun) { b.st = 'izpuli'; b.t = 0; } break;
    case 'izpuli':
      if (b.t < 22) moveX(s.grid, b, -b.dir * 50);
      if (b.t > 34) { b.st = 'caka'; b.t = 0; }
      break;
    case 'vzpne':
      if (b.t === O.warn - 6) {
        s.events.push({ t: 'quake', x: b.x, y: b.y });
        for (const d of [-1, 1]) s.sh.push({ k: 'val', x: b.x + d * 20 * SUB, y: A.y1 * T, vx: d * O.wave, vy: 0, g: 0, hw: 6 * SUB, h: 13 * SUB, t: 300 });
      }
      if (b.t > O.warn + 26) { b.st = 'caka'; b.t = 8; }
      break;
    case 'bruha':
      if (b.t >= DROP_WARN && (b.t - DROP_WARN) % 16 === 0 && b.t < DROP_WARN + 48) {
        const D = 54, tx = p.x + (((b.t - DROP_WARN) / 16) - 1) * 3 * T + rnd(s, T), y = b.y - 30 * SUB;
        s.sh.push({ k: 'zar', x: b.x + b.dir * 18 * SUB, y, vx: Math.max(-200, Math.min(200, Math.trunc((tx - b.x) / D))), vy: Math.trunc((30 * SUB) / D) - 5 * D, g: 10, hw: 4 * SUB, h: 8 * SUB, t: 300 });
        s.events.push({ t: 'spit', x: b.x, y: b.y });
      }
      if (b.t > DROP_WARN + 64) { b.st = 'caka'; b.t = 8; }
      break;
  }
}
/** Ranljiv je rep: kij mora priti od zadaj (udarec navzdol velja povsod). */
export function hit(s, b, how, dmg = 1) {
  if (b.st !== 'zataknjen' || (how !== 'dol' && (s.p.x - b.x) * b.dir > 0)) return 0;
  b.hp -= dmg; b.hits++; b.flash = 20;
  return 1;
}
