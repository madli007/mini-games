/* =====================================================================
   JAMAR — sovražniki (deterministično, brez naključja). Vsak je raven objekt { k, x, y, vx, vy, dir, st, t, hp … }.
   Premikajo se le v bližini igralca (ACTIVE_X/Y); trk s kijem in dotik obdela sim.js prek hitEnemy / hurts.
   ===================================================================== */
import { SUB, T, moveX, moveY, floorAt, at, wave } from './engine/physics.js';
import { SOLID } from './engine/tiles.js';
import { EN, ACTIVE_X, ACTIVE_Y, DROP_WARN } from './balance.js';

export function makeEnemy(d, i) {
  const c = EN[d.type];
  return {
    k: d.type, i, x: d.px, y: d.py, hx: d.px, hy: d.py, hw: c.hw * SUB, h: c.h * SUB, hp: c.hp, dir: d.dir || -1, vx: 0, vy: 0,
    st: d.type === 'volk' ? 'skrit' : 'hodi', per: d.period || 0, t: d.phase || 0, aid: -1, flash: 0, rng: (d.range || 4) * T, len: (d.len || 5) * T, s0: 0, w: 0, cd: 0, tx: 0, ty: 0, ax: 0,
  };
}

/** Hodi po tleh, obrne se ob steni ali robu. Vrne 0, 1 (rob) ali 2 (stena). */
function walk(s, e, v) {
  const wall = moveX(s.grid, e, e.dir * v);
  if (wall) { e.dir = -e.dir; return 2; }
  if (!floorAt(s.grid, e.x + e.dir * (e.hw + 2 * SUB), e.y)) { e.dir = -e.dir; return 1; }
  return 0;
}
function gravity(s, e) {
  e.vy = Math.min(320, e.vy + 16);
  const hit = moveY(s.grid, e, e.vy);
  if (hit) e.vy = 0;
  return hit;
}
const sees = (p, e, px) => Math.abs(p.y - e.y) < 22 * SUB && (p.x - e.x) * e.dir > 0 && Math.abs(p.x - e.x) < px * SUB;

export function stepEnemy(s, e) {
  const p = s.p, c = EN[e.k];
  if (Math.abs(p.x - e.x) > ACTIVE_X || Math.abs(p.y - e.y) > ACTIVE_Y) return;
  if (e.flash) e.flash--;
  e.t++;
  switch (e.k) {
    case 'rilcek': {
      gravity(s, e);
      const run = sees(p, e, c.see);
      if (run && !e.s0) { e.s0 = 1; e.w = 18; s.events.push({ t: 'snort', x: e.x, y: e.y }); } else if (!run) e.s0 = 0;
      if (e.w) { e.w--; break; }
      walk(s, e, run ? c.run : c.v);
      break;
    }
    case 'skakavcek':
      if (e.st === 'skok') {
        if (moveX(s.grid, e, e.vx)) e.vx = 0;
        if (gravity(s, e) > 0) { e.st = 'hodi'; e.t = 0; }
      } else {
        gravity(s, e);
        if (e.t > c.wait) {
          const near = Math.abs(p.x - e.x) < 150 * SUB;
          e.dir = near ? (p.x < e.x ? -1 : 1) : (e.x > e.hx + e.rng ? -1 : e.x < e.hx - e.rng ? 1 : e.dir);
          // ne skoči v prepad: preveri pristanek ~1,7 ploščice naprej
          const land = e.x + e.dir * 30 * c.vx;
          let ok = false;
          for (let k = -1; k <= 3 && !ok; k++) ok = floorAt(s.grid, land, e.y + k * T) && !(at(s.grid, land, e.y + k * T - 8) & SOLID);
          e.vx = ok ? e.dir * c.vx : 0; e.vy = -c.vy; e.st = 'skok'; e.t = 0;
        }
      }
      break;
    case 'zaletavec':
      gravity(s, e);
      if (e.st === 'hodi') {
        walk(s, e, c.v);
        if (e.t > 0 && sees(p, e, c.see)) { e.st = 'meri'; e.t = 0; s.events.push({ t: 'warn', x: e.x, y: e.y }); }
      } else if (e.st === 'meri') { if (e.t > c.warn) { e.st = 'zalet'; e.t = 0; } } else if (e.st === 'zalet') {
        const r = walk(s, e, Math.min(c.run, 40 + e.t * 8));
        if (r === 2) { e.dir = -e.dir; e.st = 'omamljen'; e.t = 0; s.events.push({ t: 'thud', x: e.x, y: e.y }); } else if (r === 1 || e.t > 110) { e.st = 'hodi'; e.t = -40; }
      } else if (e.t > c.stun) { e.st = 'hodi'; e.t = -20; e.dir = -e.dir; }
      break;
    case 'pajek': {
      // čaka zgoraj, spusti se, počaka, spleza nazaj
      const u = e.t % 190, q = u < 50 ? 0 : u < 100 ? u - 50 : u < 130 ? 50 : u < 180 ? 180 - u : 0;
      e.y = e.hy + Math.floor((e.len * q) / 50);
      break;
    }
    case 'pticek':
      if (e.cd) e.cd--;
      if (e.st === 'meri') {
        if (--e.w <= 0) { e.st = 'hodi'; e.cd = 110; s.sh.push({ k: 'kamen', x: e.x, y: e.y + 4 * SUB, vx: 0, vy: 0, g: 10, hw: 3 * SUB, h: 6 * SUB, t: 300 }); s.events.push({ t: 'drop', x: e.x, y: e.y }); }
        break;
      }
      e.s0++;
      if (e.x > e.hx + e.rng) e.dir = -1; else if (e.x < e.hx - e.rng) e.dir = 1;
      if (moveX(s.grid, e, e.dir * c.v)) e.dir = -e.dir;
      e.y = e.hy - Math.floor((wave(e.s0, 120) * 14 * SUB) / 1024);
      if (!e.cd && Math.abs(p.x - e.x) < 26 * SUB && p.y > e.y + 16 * SUB && p.y - e.y < 11 * T) { e.st = 'meri'; e.w = DROP_WARN; s.events.push({ t: 'aim', x: e.x, y: e.y }); }
      break;
    case 'netopir':
      if (e.st === 'hodi') {            // visi
        if (Math.abs(p.x - e.x) < c.see * SUB && p.y > e.y - 8 * SUB && p.y - e.y < 9 * T) { e.st = 'prebuja'; e.t = 0; s.events.push({ t: 'squeak', x: e.x, y: e.y }); }
      } else if (e.st === 'prebuja') {
        if (e.t > 28) { e.st = 'napad'; e.t = 0; e.tx = p.x; e.ty = Math.max(e.hy + T, p.y - 8 * SUB); e.ax = e.x; }
      } else if (e.st === 'napad') {    // lok skozi cilj in nazaj gor
        const D = 84, d = e.t - D / 2;
        e.dir = e.tx < e.ax ? -1 : 1;
        e.x = e.ax + Math.floor(((e.tx - e.ax) * 2 * e.t) / D);
        e.y = e.ty - Math.floor(((e.ty - e.hy) * d * d * 4) / (D * D));
        if (e.t >= D) { e.st = 'nazaj'; e.t = 0; e.ax = e.x; }
      } else {                          // vrne se na svoje mesto
        const u = Math.min(60, e.t);
        e.dir = e.hx < e.ax ? -1 : 1;
        e.x = e.ax + Math.floor(((e.hx - e.ax) * u) / 60); e.y = e.hy + (u < 60 ? Math.floor((wave(e.t, 30) * 4 * SUB) / 1024) : 0);
        if (e.t > 120) { e.st = 'hodi'; e.t = 0; }
      }
      break;
    case 'oklepnik': gravity(s, e); walk(s, e, c.v); break;
    case 'sluzavec':
      gravity(s, e); walk(s, e, c.v);
      if (e.t % 36 === 0) { s.slime.push({ x: e.x, y: e.y, t: 420 }); if (s.slime.length > 40) s.slime.shift(); }
      break;

    /* ---- Ledena doba ---- */
    case 'kosmatincek': {           // meče snežene kepe v loku
      gravity(s, e);
      if (e.cd) e.cd--;
      const dx = p.x - e.x;
      if (e.st === 'meri') {
        e.dir = dx < 0 ? -1 : 1;
        if (--e.w <= 0) {
          const D = 46, y = e.y - 16 * SUB;
          s.sh.push({ k: 'kepa', x: e.x, y, vx: Math.max(-200, Math.min(200, Math.trunc(dx / D))), vy: Math.max(-340, Math.trunc((p.y - 6 * SUB - y) / D) - 6 * D), g: 12, hw: 4 * SUB, h: 8 * SUB, t: 200 });
          s.events.push({ t: 'throwSnow', x: e.x, y: e.y }); e.st = 'hodi'; e.cd = c.cd;
        }
        break;
      }
      walk(s, e, c.v);
      if (!e.cd && Math.abs(dx) < c.see * SUB && Math.abs(dx) > 26 * SUB && Math.abs(p.y - e.y) < 6 * T) { e.st = 'meri'; e.w = c.warn; s.events.push({ t: 'aim', x: e.x, y: e.y }); }
      break;
    }
    case 'kuscar':                  // pingvinski kuščar: na trebuhu zdrsi proti igralcu
      gravity(s, e);
      if (e.st === 'hodi') {
        walk(s, e, c.v);
        if (e.t > 0 && sees(p, e, c.see)) { e.st = 'meri'; e.t = 0; s.events.push({ t: 'squeak', x: e.x, y: e.y }); }
      } else if (e.st === 'meri') { if (e.t > c.warn) { e.st = 'drsi'; e.t = 0; } } else if (walk(s, e, Math.max(30, c.run - e.t)) || e.t > 100) { e.st = 'hodi'; e.t = -50; }
      break;
    case 'volk':                    // skrit v zametu: iz snega štrlijo ušesa; nato skoči
      if (e.st === 'skrit') {
        gravity(s, e);
        if (Math.abs(p.x - e.x) < c.see * SUB && Math.abs(p.y - e.y) < 3 * T) { e.st = 'meri'; e.t = 0; e.dir = p.x < e.x ? -1 : 1; s.events.push({ t: 'growl', x: e.x, y: e.y }); }
      } else if (e.st === 'meri') {
        gravity(s, e);
        if (e.t > c.warn) { e.st = 'skok'; e.t = 0; e.dir = p.x < e.x ? -1 : 1; e.vx = e.dir * c.vx; e.vy = -c.vy; }
      } else if (e.st === 'skok') {
        if (moveX(s.grid, e, e.vx)) e.vx = 0;
        if (gravity(s, e) > 0) { e.st = 'hodi'; e.t = 0; }
      } else {
        gravity(s, e); walk(s, e, c.v);
        if (e.t > 70 && sees(p, e, 100)) { e.st = 'meri'; e.t = 0; s.events.push({ t: 'growl', x: e.x, y: e.y }); }
      }
      break;
    case 'snetopir': {              // osmica
      const x = e.hx + Math.floor((wave(e.t, 220) * e.rng) / 1024);
      if (x !== e.x) e.dir = x > e.x ? 1 : -1;
      e.x = x; e.y = e.hy + Math.floor((wave(e.t, 110) * 22 * SUB) / 1024);
      break;
    }

    /* ---- Vulkan ---- */
    case 'zerjavcek':               // pljuva žareče kroglice naravnost: skoči čeznje ali počepni
      gravity(s, e);
      if (e.cd) e.cd--;
      if (e.st === 'meri') {
        if (--e.w <= 0) {
          s.sh.push({ k: 'kroglica', x: e.x + e.dir * 8 * SUB, y: e.y - 17 * SUB, vx: e.dir * c.ball, vy: 0, g: 0, hw: 3 * SUB, h: 6 * SUB, t: 150 });
          s.events.push({ t: 'spit', x: e.x, y: e.y }); e.st = 'hodi'; e.cd = c.cd;
        }
        break;
      }
      walk(s, e, c.v);
      if (!e.cd && Math.abs(p.y - e.y) < 2 * T && Math.abs(p.x - e.x) < c.see * SUB) { e.dir = p.x < e.x ? -1 : 1; e.st = 'meri'; e.w = c.warn; s.events.push({ t: 'warn', x: e.x, y: e.y }); }
      break;
    case 'kamenjak': gravity(s, e); if (e.st === 'omamljen') { if (e.t > c.stun) { e.st = 'hodi'; e.t = 0; } } else walk(s, e, c.v); break;
    case 'plamenjak': {             // kroži okoli svoje točke
      const r = e.rng >> 1, x = e.hx + Math.floor((wave(e.t, c.per) * r) / 1024);
      if (x !== e.x) e.dir = x > e.x ? 1 : -1;
      e.x = x; e.y = e.hy + Math.floor((wave(e.t + (c.per >> 2), c.per) * r) / 1024);
      break;
    }
    case 'lavoskok': {              // v loku skače iz lave; opozorijo mehurčki
      const per = e.per || 150, q = e.t % per;
      if (q === per - 26) s.events.push({ t: 'bubble', x: e.hx, y: e.hy });
      if (q < 64) { e.st = 'skok'; e.vy = q < 32 ? -1 : 1; e.y = e.hy + T - Math.floor(((e.len + T) * 4 * q * (64 - q)) / 4096); } else { e.st = 'hodi'; e.y = e.hy + 3 * T; }
      break;
    }
  }
}

/** Ali dotik boli (omamljen in skrit ne, speč netopir tudi ne). */
export const hurts = e => e.st !== 'omamljen' && e.st !== 'skrit' && !(e.k === 'netopir' && (e.st === 'hodi' || e.st === 'prebuja'));

/**
 * Zadetek: how 'kij' | 'dol' | 'kamen', from = x udarca. Vrne 0 odbito, 1 zadet, 2 premagan.
 * Oklepnik: kij odbije (le udarec navzdol ali kamenček). Zaletavec: spredaj neranljiv, razen omamljen.
 */
export function hitEnemy(s, e, how, from, dmg = 1) {
  if (e.k === 'oklepnik' && how === 'kij') { e.flash = 4; return 0; }
  if (e.k === 'kamenjak' && e.st !== 'omamljen') {                  // skala na nogah: le udarec navzdol jo omami
    e.flash = 4;
    if (how !== 'dol') return 0;
    e.st = 'omamljen'; e.t = 0; s.events.push({ t: 'thud', x: e.x, y: e.y });
    return 1;
  }
  if (e.k === 'zaletavec' && how !== 'dol' && e.st !== 'omamljen' && (from - e.x) * e.dir > 0) { e.flash = 4; return 0; }
  e.hp -= dmg; e.flash = 14;
  if (e.hp <= 0) return 2;
  if (e.k === 'zaletavec') { e.dir = from < e.x ? -1 : 1; e.st = 'hodi'; e.t = -30; } else if (e.st !== 'omamljen') e.dir = from < e.x ? 1 : -1;
  return 1;
}
