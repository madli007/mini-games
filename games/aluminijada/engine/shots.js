/* ALUMINIJADA — shots.js: pot izstrelka (ista funkcija za igro, napoved in bote), žarek, udarec od blizu in eksplozija. */
import { B } from '../data/balance.js';
import { WEAPON } from '../data/weapons.js';
import { cos, sin } from './trig.js';
import { apply, at, normal, ray } from './terrain.js';
import { toAir, BODY_H, BODY_W, MID } from './unit.js';

const DT = 1 / 60, HALF = BODY_W / 2;
/** Razdalja od točke do najbližje točke kovinarja. */
export function bodyDist(u, x, y) {
  const dx = Math.max(u.x - HALF - x, 0, x - u.x - HALF), dy = Math.max(u.y - BODY_H - y, 0, y - u.y);
  return Math.sqrt(dx * dx + dy * dy);
}
const inside = (u, x, y) => x > u.x - HALF && x < u.x + HALF && y > u.y - BODY_H && y < u.y;

/** Nov izstrelek kovinarja u: začne se ob ustju cevi, ob steni pa pred njo. */
export function launch(T, w, u, a, p, fuse = 3) {
  const cx = u.x, cy = u.y - MID, c = cos(a), q = sin(a), h = ray(T, cx, cy, cx + c * 13, cy - q * 13), v = w.v * p;
  return { w: w.id, x: h ? h.x : cx + c * 13, y: h ? h.y : cy - q * 13, vx: c * v, vy: -q * v, t: 0, fuse: w.fuse ? Math.max(w.fuse[0], Math.min(w.fuse[1], fuse)) * 60 : -1, own: u.id, out: 0, mir: 0, hop: 0 };
}

/**
 * En korak izstrelka. Spremeni samo q; okolje env = { T, units, water, wind } (stanje igre ustreza).
 * Vrne null ali { k: 'tla' | 'enota' | 'cas' | 'voda' | 'ven', x, y, u }.
 */
export function flyShot(q, env) {
  const w = WEAPON[q.w], T = env.T;
  q.t++;
  if (q.mir && !at(T, q.x, q.y + 2) && !at(T, q.x, q.y + 3)) q.mir = 0;
  if (!q.mir) {
    q.vy += B.g * DT;
    if (w.wind) q.vx += env.wind * B.windA * DT;
    const dx = q.vx * DT, dy = q.vy * DT, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 2));
    for (let i = 0; i < n; i++) {
      const nx = q.x + dx / n, ny = q.y + dy / n;
      if (ny > env.water) { q.x = nx; q.y = env.water; return { k: 'voda', x: nx, y: env.water }; }
      if (nx < -600 || nx > T.W + 600) return { k: 'ven', x: nx, y: ny };
      let unit = null;
      for (const u of env.units) {
        if (u.m === 'ven') continue;
        const now = inside(u, nx, ny);
        if (u.id === q.own && !q.out) { if (bodyDist(u, nx, ny) > 5) q.out = 1; continue; }
        if (now) { unit = u; break; }
      }
      if (unit && w.impact) return { k: 'enota', x: nx, y: ny, u: unit.id };
      if (unit && !inside(unit, q.x, q.y)) {               // odboj od kovinarja
        if (q.x <= unit.x - HALF || q.x >= unit.x + HALF) q.vx *= -0.35; else q.vy *= -0.35;
        q.hop++;
        break;
      }
      if (at(T, nx, ny)) {
        if (w.impact) return { k: 'tla', x: q.x, y: q.y };
        let [a, b] = normal(T, nx, ny, 5);
        if (!a && !b) { q.vx = -q.vx; q.vy = -q.vy; break; }
        const vn = q.vx * a + q.vy * b, e = w.bounce;
        if (vn < 0) {
          const tx = q.vx - vn * a, ty = q.vy - vn * b;
          q.vx = tx * 0.86 - vn * e * a; q.vy = ty * 0.86 - vn * e * b;
          if (vn < -25) q.hop++;
        }
        if (b < -0.6 && q.vx * q.vx + q.vy * q.vy < 26 * 26) { q.mir = 1; q.vx = 0; q.vy = 0; }
        break;
      }
      q.x = nx; q.y = ny;
    }
  }
  if (q.fuse > 0 && --q.fuse === 0) return { k: 'cas', x: q.x, y: q.y };
  return q.t > B.shotMax ? { k: 'ven', x: q.x, y: q.y } : null;
}

/** Prvih steps korakov poti brez vetra (napoved pred strelom): [[x, y], …]. */
export function preview(s, u, w, a, p, steps = 22) {
  const env = { T: s.T, units: s.units, water: s.water, wind: 0 }, q = launch(s.T, w, u, a, p, 5), out = [];
  for (let i = 0; i < steps; i++) { if (flyShot(q, env)) break; out.push([q.x, q.y]); }
  return out;
}

function push(s, u, vx, vy) {
  u.rope = null;
  toAir(u, 'leti');
  u.hooks = 0; u.vx = vx; u.vy = vy;
}

/** Eksplozija: škoda in odriv po razdalji, nato krater. */
export function explode(s, x, y, w, ev) {
  const hits = [];
  for (const u of s.units) {
    if (u.m === 'ven') continue;
    const d = bodyDist(u, x, y);
    if (d >= w.reach) continue;
    const f = 1 - d / w.reach, n = d <= 6 ? w.dmg : Math.round(w.dmg * f);
    let dx = u.x - x, dy = u.y - MID - y;
    const L = Math.sqrt(dx * dx + dy * dy);
    if (L < 1) { dx = 0; dy = -1; } else { dx /= L; dy /= L; }
    const v = w.odriv * Math.max(0.35, d <= 6 ? 1 : f);
    push(s, u, dx * v, dy * v - v * 0.4);
    if (n > 0) { u.dmg += n; hits.push([u.id, n]); }
  }
  ev.push({ e: 'eksplozija', x, y, r: w.crater, w: w.id, hits });
  dig(s, { k: 'krog', x: Math.round(x), y: Math.round(y), r: w.crater });
}
/** Poseg v teren z oznako poteze. */
export function dig(s, op) { const o = { k: op.k, t: s.turn, ...op }; apply(s.T, o, s.karta, s.ops); s.ops.push(o); }

/** Raven strel: do prvega kovinarja ali tal. */
export function traceRay(s, u, w, a) {
  const cx = u.x, cy = u.y - MID, c = cos(a), q = sin(a);
  let x = cx, y = cy;
  for (let i = 1; i <= w.range; i++) {
    const nx = cx + c * i, ny = cy - q * i;
    if (ny > s.water) return { k: 'voda', x: nx, y: ny };
    for (const t of s.units) if (t.id !== u.id && t.m !== 'ven' && inside(t, nx, ny)) return { k: 'enota', x: nx, y: ny, u: t.id };
    if (at(s.T, nx, ny)) return { k: 'tla', x, y };
    x = nx; y = ny;
  }
  return { k: 'ven', x, y };
}
export function fireRay(s, u, w, a, ev) {
  const h = traceRay(s, u, w, a), c = cos(a), q = sin(a), hits = [];
  if (h.k === 'enota') {
    const t = s.units[h.u];
    t.dmg += w.dmg; hits.push([t.id, w.dmg]);
    push(s, t, c * w.odriv, -q * w.odriv - w.odriv * 0.5);
  }
  ev.push({ e: 'zarek', u: u.id, w: w.id, x0: u.x + c * 12, y0: u.y - MID - q * 12, x: h.x, y: h.y, k: h.k, hits });
  if (h.k === 'tla') dig(s, { k: 'krog', x: Math.round(h.x + c * 2), y: Math.round(h.y - q * 2), r: w.crater });
}

/** Udarec od blizu: zadene vse v dosegu pred kovinarjem in jih odbije v smeri namerjanja. */
export function fireMelee(s, u, w, a, ev) {
  const c = cos(a), q = sin(a), r = w.reach / 2 + 2, x = u.x + c * r, y = u.y - MID - q * r, hits = [];
  for (const t of s.units) {
    if (t.id === u.id || t.m === 'ven' || bodyDist(t, x, y) > r) continue;
    t.dmg += w.dmg; hits.push([t.id, w.dmg]);
    push(s, t, c * w.odriv, Math.min(-q * w.odriv, -w.odriv * 0.3));
  }
  ev.push({ e: 'zamah', u: u.id, w: w.id, x, y, a, hits });
}
