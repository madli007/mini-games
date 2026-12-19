/* =====================================================================
   JAMAR — hrana: pobiranje (točke, kvota, niz), hrana iz premaganih živali (parabola, izgine po 6 s).
   ===================================================================== */
import { SUB, moveX, moveY, overlap, at } from './engine/physics.js';
import { WATER, LAVA } from './engine/tiles.js';
import { FOOD, FOOD_LIFE, COMBO, LIFE_FIRST, LIFE_EVERY } from './balance.js';

export const FOOD_BOX = { hw: 7 * SUB, h: 13 * SUB };

export function addScore(s, n) {
  s.score += s.round === 2 ? n + (n >> 1) : n;        // 2. krog: točke ×1,5
  while (s.score >= s.nextLife) {
    s.nextLife = s.nextLife === LIFE_FIRST ? LIFE_EVERY : s.nextLife + LIFE_EVERY;
    if (!s.inf) { s.lives++; s.events.push({ t: 'life' }); }
  }
}

/** Poberi hrano vrste k na mestu x, y. */
export function collect(s, k, x, y) {
  const f = FOOD[k];
  s.combo = s.comboT > 0 ? Math.min(COMBO.max, s.combo + 1) : 1;
  s.comboT = COMBO.window;
  if (s.combo > s.bestCombo) s.bestCombo = s.combo;
  const pts = f.pts * s.combo, was = s.food;
  s.food += f.q; s.pieces++;
  addScore(s, pts);
  s.events.push({ t: 'food', k, x, y, pts, combo: s.combo });
  if (was < s.L.quota && s.food >= s.L.quota) s.events.push({ t: 'quota' });
}

/** Vrzi hrano iz (x, y); life: sličice do izginotja. */
export function spawnFood(s, k, x, y, vx = 40, vy = -210, life = FOOD_LIFE) {
  s.fo.push({ k, x, y, vx, vy, hw: FOOD_BOX.hw, h: FOOD_BOX.h, t: life, on: 0, wait: 10 });
}

export function stepFood(s) {
  if (s.comboT) s.comboT--;
  const p = s.p;
  // stalna hrana (tabela pobranega; copy-on-write)
  const list = s.L.food;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (s.taken[i] || f.x - p.x > 1200 || p.x - f.x > 1200) continue;
    if (overlap(p, f)) { s.taken = s.taken.slice(); s.taken[i] = 1; collect(s, f.k, f.x, f.y); }
  }
  // hrana iz živali
  let gone = false;
  for (const f of s.fo) {
    f.t--;
    if (f.wait) f.wait--;
    if (!f.on) {
      f.vy = Math.min(f.slow ? 92 : 300, f.vy + 12);
      if (moveX(s.grid, f, f.vx)) f.vx = -f.vx >> 1;
      const v = f.vy, hit = moveY(s.grid, f, v, s.pl);
      if (hit === -1) f.vy = 0;
      else if (hit === 1) { if (v > 120 && !f.slow) { f.vy = -(v >> 1) + 20; f.vx >>= 1; } else f.on = 1; } else if (hit >= 2) { f.vy = 0; f.vx = s.pl[hit - 2].vx || 0; }
      if (at(s.grid, f.x, f.y - 6 * SUB) & (WATER | LAVA)) { f.t = 0; s.events.push({ t: 'plop', x: f.x, y: f.y }); }
    }
    if (!f.wait && f.t > 0 && overlap(p, f)) { f.t = 0; if (f.bonus) s.give.push(f.k); else collect(s, f.k, f.x, f.y); }
    if (f.t <= 0) gone = true;
  }
  if (gone) s.fo = s.fo.filter(f => f.t > 0);
}
