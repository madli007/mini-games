/* ALUMINIJADA — rope.js: žerjavna kljuka — pripetje, nihanje, navijanje, ovijanje okoli vogalov in spust s hitrostjo.
   u.rope = { p: [[x, y, stran], …], len }: točke pripetja od kljuke do zadnjega vogala in dolžina prostega dela. */
import { B } from '../data/balance.js';
import { cos, sin } from './trig.js';
import { normal, ray, at } from './terrain.js';
import { free, toAir, LEVO, DESNO, SKOK, GOR, DOL, MID } from './unit.js';

const DT = 1 / 60;
const dist = (ax, ay, bx, by) => { const x = bx - ax, y = by - ay; return Math.sqrt(x * x + y * y); };

/** Kam bi se kljuka prijela pod kotom a (ali null). */
export function hookPoint(T, u, a) {
  const cx = u.x, cy = u.y - MID;
  const h = ray(T, cx, cy, cx + cos(a) * B.ropeMax, cy - sin(a) * B.ropeMax);
  return h && h.d >= B.ropeMin ? h : null;
}
/** Pripne kovinarja; vrne true, če se je kljuka prijela. */
export function attach(s, u, a, ev) {
  const h = hookPoint(s.T, u, a), cx = u.x, cy = u.y - MID;
  if (!h) { ev.push({ e: 'vrvmimo', u: u.id, a, x: cx, y: cy }); return false; }
  u.rope = { p: [[h.x, h.y, 0]], len: Math.max(B.ropeMin, dist(h.x, h.y, cx, cy)) };
  u.m = 'vrv'; u.skok = 0; u.j = 0;
  ev.push({ e: 'vrv', u: u.id, x: h.x, y: h.y });
  return true;
}
export function release(u, ev) { u.rope = null; toAir(u, 'zrak'); ev?.push({ e: 'spust', u: u.id }); }

const total = r => { let n = r.len; for (let i = 1; i < r.p.length; i++) n += dist(r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1]); return n; };

export function moveRope(s, u, k, press, ev) {
  const T = s.T, r = u.rope;
  if (press & SKOK) { release(u, ev); return; }
  const h = r.p[0];
  if (![[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2]].some(([i, j]) => at(T, h[0] + i, h[1] + j))) { release(u, ev); return; }   // tla okoli kljuke so izginila
  let [ax, ay] = r.p[r.p.length - 1];
  const ox = u.x, oy = u.y - MID, d0 = dist(ax, ay, ox, oy);
  if (k & GOR) r.len = Math.max(B.ropeMin, Math.min(r.len, d0 + 1) - B.ropeReel * DT);
  else if ((k & DOL) && total(r) < B.ropeMax) r.len += B.ropeReel * DT;
  const want = (k & DESNO ? 1 : 0) - (k & LEVO ? 1 : 0);
  if (want) { if (want !== u.dir) { u.dir = want; u.a = (512 - u.a) & 1023; } if (oy > ay - 4) u.vx += want * B.ropeSwing * DT; }
  u.vy += B.g * DT;
  u.vx *= B.ropeDamp; u.vy *= B.ropeDamp;
  const v = Math.sqrt(u.vx * u.vx + u.vy * u.vy);
  if (v > B.ropeV) { u.vx *= B.ropeV / v; u.vy *= B.ropeV / v; }
  let nx = ox + u.vx * DT, ny = oy + u.vy * DT;
  const d = dist(ax, ay, nx, ny);
  if (d > r.len) {
    const ux = (nx - ax) / d, uy = (ny - ay) / d, vr = u.vx * ux + u.vy * uy;
    nx = ax + ux * r.len; ny = ay + uy * r.len;
    if (vr > 0) { u.vx -= vr * ux; u.vy -= vr * uy; }
  }
  // premik po korakih; ob dotiku tal zdrsne vzdolž njih, hitrost pa se odbije
  const dx = nx - ox, dy = ny - oy, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  let hit = false;
  for (let i = 0; i < n; i++) {
    if (free(T, u.x + dx / n, u.y + dy / n)) { u.x += dx / n; u.y += dy / n; continue; }
    hit = true;
    if (free(T, u.x + dx / n, u.y)) u.x += dx / n;
    else if (free(T, u.x, u.y + dy / n)) u.y += dy / n;
    else break;
  }
  if (hit) {
    const [a, b] = normal(T, u.x + dx / n, u.y - MID + dy / n, 14), vn = u.vx * a + u.vy * b;
    if (vn < 0) {
      const e = vn < -60 ? 1 + B.ropeBounce : 1;
      if (vn < -90) ev.push({ e: 'udarec', u: u.id, x: u.x, y: u.y, v: -vn });
      u.vx -= e * vn * a; u.vy -= e * vn * b;
    }
  }
  const cx = u.x, cy = u.y - MID;
  r.len = Math.max(r.len, dist(ax, ay, cx, cy));
  // odvijanje: vrv je spet na drugi strani vogala in pot do prejšnje točke je prosta
  while (r.p.length > 1) {
    const [qx, qy] = r.p[r.p.length - 2], [bx, by, side] = r.p[r.p.length - 1];
    if (((bx - qx) * (cy - by) - (by - qy) * (cx - bx)) * side >= 0 || ray(T, qx, qy, cx, cy, 3)) break;
    r.p.pop();
    r.len = Math.max(r.len + dist(qx, qy, bx, by), dist(qx, qy, cx, cy));
    ax = qx; ay = qy;
  }
  // ovijanje okoli vogala
  for (let i = 0; i < 4; i++) {
    [ax, ay] = r.p[r.p.length - 1];
    const q = ray(T, ax, ay, cx, cy, 3);
    if (!q || q.d < 3.5) break;
    const c = (ox - ax) * (cy - ay) - (oy - ay) * (cx - ax), e = dist(q.x, q.y, cx, cy);
    r.len = Math.max(e, r.len - dist(ax, ay, q.x, q.y));
    r.p.push([q.x, q.y, c < 0 ? -1 : 1]);
  }
}
