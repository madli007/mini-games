/* =====================================================================
   JAMAR — zadnji šef POŽERUH (nivo 5-1). 1. faza je lov pred areno (območje »lov« v nature.js).
   2. faza: topot (z opozorilom, s stropa padajo skale s senco) in ugriz (nagne se nazaj, sune z gobcem; gobec se zatakne → ranljiv).
   3. faza (≤ rage energije): pobesnel teka po areni in kij se odbija; s trt visijo skale (predmeti »visi«), ki jih zbiješ
   nanj s polic 3 ploščice nad tlemi. Vsaka zbita skala, ki ga zadene, vzame eno energijo.
   Po porazu dežuje hrana.
   ===================================================================== */
import { SUB, T, moveX, overlap, rnd } from '../engine/physics.js';
import { POZERUH as Z, DROP_WARN } from '../balance.js';
import { spawnFood } from '../food.js';

export function make(A) {
  return { kind: 'pozeruh', x: A.x1 * T - 4 * T, y: A.y1 * T, hw: Z.hw * SUB, h: Z.h * SUB, hp: Z.hp, max: Z.hp, dir: -1, vx: 0, vy: 0, st: 'caka', t: 0, n: 0, hits: 0, flash: 0, aid: -1, food: 'pecenka', intro: 0, rage: 0, q: 0 };
}
export const vulnerable = b => b.st === 'zataknjen';
export const touchHurts = b => b.st !== 'zataknjen' && b.st !== 'zadet' && b.st !== 'bezi';

function quake(s, b, A, n) {
  s.events.push({ t: 'quake', x: b.x, y: b.y });
  for (let i = 0; i < n; i++) {
    const x = i === 0 ? s.p.x : A.x0 * T + T + rnd(s, (A.x1 - A.x0 - 2) * T);
    s.sh.push({ k: 'skala', x, y: A.y0 * T + 12 * SUB, vx: 0, vy: 0, g: 12, hw: 6 * SUB, h: 11 * SUB, t: 400, w: DROP_WARN + 6 + i * 10, b: 0 });
  }
}
/** Skale na trtah (v fazi 3): padanje, zadetek, nova skala po premoru. */
function rocks(s, b) {
  for (const o of s.ob) {
    if (o.k !== 'visi') continue;
    if (o.st === 1) {
      o.vy = Math.min(340, o.vy + 16); o.y += o.vy;
      const hit = b.st !== 'zadet' && overlap(o, b);
      if (hit) { b.hp--; b.flash = 20; b.st = 'zadet'; b.t = 0; s.events.push({ t: 'bossHit', x: b.x, y: b.y, hp: b.hp }); }
      if (hit || o.y >= b.y) { s.events.push({ t: 'break', k: 'skala', x: o.x, y: Math.min(o.y, b.y) }); o.st = 2; o.c = 200; o.y = o.y0; o.vy = 0; }
    } else if (o.st === 2 && --o.c <= 0) o.st = 0;
  }
}

export function step(s, b, A) {
  const p = s.p;
  b.t++;
  if (b.flash) b.flash--;
  if (b.st === 'bezi') {
    b.dir = 1;
    if (b.t < 40) { if (b.t % 3 === 0) spawnFood(s, ['jabolko', 'stegno', 'riba', 'jajce', 'klobasa', 'satovje'][rnd(s, 6)], A.x0 * T + T + rnd(s, (A.x1 - A.x0 - 2) * T), A.y0 * T + 2 * T, 0, rnd(s, 60), 1e9); } else { b.x += 150; b.y = A.y1 * T - (b.t < 64 ? (64 - b.t) * (b.t - 40) * 8 : 0); }
    return;
  }
  if (!b.rage && b.hp <= Z.rage) { b.rage = 1; b.st = 'besni'; b.t = 0; for (const o of s.ob) if (o.k === 'visi') o.st = 0; s.events.push({ t: 'rage' }, { t: 'roar' }); }
  rocks(s, b);
  switch (b.st) {
    case 'caka':
      b.dir = p.x < b.x ? -1 : 1;
      if (Math.abs(p.x - b.x) > 56 * SUB) moveX(s.grid, b, b.dir * Z.v);
      if (b.t > Z.idle) { b.t = 0; b.n = (b.n + 1) % 2; b.st = b.n ? 'dviga' : 'zine'; s.events.push({ t: 'bossWarn' }); }
      break;
    case 'dviga': if (b.t > Z.warn) { b.st = 'udari'; b.t = 0; quake(s, b, A, b.hp <= b.max - 3 ? 6 : 4); } break;
    case 'udari': if (b.t > 26) { b.st = 'caka'; b.t = Z.idle - 22; } break;
    case 'zine': if (b.t < Z.warn - 12) b.dir = p.x < b.x ? -1 : 1; if (b.t > Z.warn) { b.st = 'sunek'; b.t = 0; s.events.push({ t: 'bite', x: b.x, y: b.y }); } break;
    case 'sunek': moveX(s.grid, b, b.dir * Math.max(40, Z.lunge - b.t * 4)); if (b.t > 26) { b.st = 'zataknjen'; b.t = 0; b.hits = 0; s.events.push({ t: 'thud', x: b.x, y: b.y }); } break;
    case 'zataknjen': if (b.t > Z.stun || b.hits >= Z.hitsPerStun) { b.st = 'caka'; b.t = 0; } break;
    case 'besni': if (b.t > 50) { b.st = 'teka'; b.t = 0; b.q = 0; } break;
    case 'teka':
      if (moveX(s.grid, b, b.dir * Z.run)) { b.dir = -b.dir; s.events.push({ t: 'thud', x: b.x, y: b.y }); }
      if (++b.q >= 230) { b.q = 0; b.st = 'topot'; b.t = 0; s.events.push({ t: 'bossWarn' }); }
      break;
    case 'topot': if (b.t === Z.warn) quake(s, b, A, 4); if (b.t > Z.warn + 20) { b.st = 'teka'; b.t = 0; } break;
    case 'zadet': if (b.t > 56) { b.st = 'teka'; b.t = 0; } break;
  }
}
export function hit(s, b, how, dmg = 1) {
  if (b.st !== 'zataknjen') return 0;
  b.hp -= dmg; b.hits++; b.flash = 20;
  return 1;
}
