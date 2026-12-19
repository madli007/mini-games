/* =====================================================================
   JAMAR — šef GODRNJAČ (jamski medved), konec nivoja 2-3.
   Krog: hodi → meče skale v loku → udari v tla (s stropa padajo kapniki) → se postavi na zadnje noge in zarjovi
   (trebuh je ranljiv ~1 s, en zadetek na rjovenje). V drugi fazi je hitrejši in skale se enkrat odbijejo.
   ===================================================================== */
import { SUB, T, moveX, moveY, rnd } from '../engine/physics.js';
import { GODRNJAC as G, DROP_WARN } from '../balance.js';

export function make(A) {
  return { kind: 'godrnjac', x: A.x1 * T - 4 * T, y: A.y1 * T, hw: G.hw * SUB, h: G.h * SUB, hp: G.hp, max: G.hp, dir: -1, vx: 0, vy: 0, st: 'caka', t: 0, n: 0, turn: 0, flash: 0, aid: -1, food: 'pecenka', intro: 0 };
}
export const vulnerable = b => b.st === 'rjove';
export const touchHurts = b => b.st !== 'bezi' && b.st !== 'zadet' && b.st !== 'rjove' && b.st !== 'vzravna';

export function step(s, b, A) {
  const p = s.p, rage = b.hp <= b.max / 2, idle = rage ? G.idle2 : G.idle;
  b.t++;
  if (b.flash) b.flash--;
  if (b.st === 'bezi') { b.dir = 1; b.x += 150; b.y = A.y1 * T - (b.t < 24 ? (24 - b.t) * b.t * 8 : 0); return; }
  b.vy = Math.min(320, b.vy + 14);
  if (moveY(s.grid, b, b.vy) > 0) b.vy = 0;
  switch (b.st) {
    case 'caka':
      b.dir = p.x < b.x ? -1 : 1;
      if (Math.abs(p.x - b.x) > 60 * SUB) moveX(s.grid, b, b.dir * G.v);
      if (b.t > idle) { b.t = 0; b.turn = (b.turn + 1) % 3; b.st = b.turn === 1 ? 'mece' : b.turn === 2 ? 'dviguje' : 'vzravna'; b.n = rage ? 3 : 2; s.events.push({ t: 'bossWarn' }); }
      break;
    case 'mece':
      b.dir = p.x < b.x ? -1 : 1;
      if (b.t === G.warn) {
        const D = 52, dx = Math.max(-15 * T, Math.min(15 * T, p.x - b.x));   // lok do igralca: ~52 sličic leta
        s.sh.push({ k: 'skala', x: b.x + b.dir * 10 * SUB, y: b.y - 34 * SUB, vx: Math.trunc(dx / D), vy: -240, g: 12, hw: 6 * SUB, h: 11 * SUB, t: 300, b: rage ? 1 : 0 });
        s.events.push({ t: 'bossThrow' });
      }
      if (b.t > G.warn + 22) { b.t = 0; if (--b.n <= 0) b.st = 'caka'; }
      break;
    case 'dviguje':
      if (b.t > G.warn + 8) {
        b.st = 'udari'; b.t = 0; s.events.push({ t: 'quake', x: b.x, y: b.y });
        const n = rage ? 6 : 4;
        for (let i = 0; i < n; i++) {
          const x = i === 0 ? p.x : A.x0 * T + T + rnd(s, (A.x1 - A.x0 - 2) * T);
          s.sh.push({ k: 'kapnik', x, y: A.y0 * T + 13 * SUB, vx: 0, vy: 0, g: 13, hw: 4 * SUB, h: 13 * SUB, t: 400, w: DROP_WARN + i * 10 });
        }
      }
      break;
    case 'udari': if (b.t > 24) { b.st = 'caka'; b.t = idle - 16; } break;
    case 'vzravna': b.dir = p.x < b.x ? -1 : 1; if (b.t > G.roarWarn) { b.st = 'rjove'; b.t = 0; s.events.push({ t: 'roar' }); } break;
    case 'rjove': if (b.t > G.roar) { b.st = 'caka'; b.t = 0; } break;
    case 'zadet': if (b.t < 16) moveX(s.grid, b, -b.dir * 70); if (b.t > 34) { b.st = 'caka'; b.t = 0; } break;
  }
}
export function hit(s, b, how, dmg = 1) {
  if (b.st !== 'rjove') return 0;
  b.hp -= dmg; b.flash = 20; b.st = 'zadet'; b.t = 0;
  return 1;
}
