/* ALUMINIJADA — unit.js: gibanje kovinarja — hoja po klancu, skoki, padec s škodo in odriv ob eksploziji.
   u.x, u.y sta sredina stopal; telo je kapsula 12 × 22. Stanja u.m: tla, zrak (skok ali padec), leti (odriv), vrv, pada (odprto padalo), ven. */
import { B } from '../data/balance.js';
import { at, normal, LED } from './terrain.js';

export const LEVO = 1, DESNO = 2, SKOK = 4, GOR = 8, DOL = 16;
export const BODY_W = 12, BODY_H = 22, MID = 11;
/** Na strelišču (misija.js) igralca nič ne poškoduje in ne premakne: vsak strel gre z istega mesta. */
export const nedotakljiv = (s, u) => !!s.misija?.str && u.team === 0;
const DT = 1 / 60;
/** Polovična širina telesa po vrsticah od stopal navzgor (zaobljeno spodaj in zgoraj). */
const HW = [2, 3, 4, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3];

/** Ali je telo na (x, y) v celoti v zraku? */
export function free(T, x, y) {
  const ix = Math.floor(x + 0.5), iy = Math.floor(y + 0.5), m = T.m, W = T.W;
  if (ix < -8 || ix > W + 8) return true;
  for (let r = 0; r < BODY_H; r++) {
    const j = iy - 1 - r;
    if (j < 0) break;
    if (j >= T.H) continue;
    const a = Math.max(0, ix - HW[r]), b = Math.min(W, ix + HW[r]);
    for (let k = j * W + a, e = j * W + b; k < e; k++) if (m[k]) return false;
  }
  return true;
}
/** Nov kovinar na mestu (x, y). Vrstni red polj je del odtisa tekme, zato ga ne spreminjaj. */
export const novaEnota = ({ id, team, n, name, x, y, dir, hp }) => ({ id, team, n, name, x, y, vx: 0, vy: 0, dir, a: dir > 0 ? 114 : 398, hp, dmg: 0, m: 'tla', from: y, j: 0, skok: 0, climb: 0, turn: 0, hooks: 0, rope: null, px: 0, py: 0, lx: null, out: null, fol: 0, vir: null, pos: 0, kop: null, krivec: null });
/** Največje zdravje enote; svoje ima samo v kampanji (u.hpm). */
export const najHp = (s, u) => u.hpm ?? s.cfg.hp;
export const grounded = (T, u) => !free(T, u.x, u.y + 1);

/** Kovinar brez opore ali ob odrivu; višina padca se šteje od from. */
export function toAir(u, mode, from = u.y) { u.m = mode; u.from = from; u.j = 0; u.skok = 0; u.climb = 0; }

export function land(u) { u.m = 'tla'; u.y = Math.floor(u.y + 0.5); u.vx = 0; u.vy = 0; u.skok = 0; u.hooks = 0; u.climb = 0; }

function hurtFall(u, ev) {
  const h = u.y - u.from;
  u.from = u.y;
  if (h <= B.fallFree) return false;
  const n = Math.min(B.fallMax, Math.round((h - B.fallFree) / B.fallPer));
  if (n <= 0) return false;
  u.dmg += n;
  ev.push({ e: 'padec', u: u.id, h, n, x: u.x, y: u.y });
  return true;
}

/** Kovinar in viličar (engine/vozila.js); vozilo ima svojo hitrost hod in skok skv. */
function onGround(s, u, k, press, ev) {
  const T = s.T;
  if (free(T, u.x, u.y + 1)) { toAir(u, 'zrak'); u.vx = 0; u.vy = 0; return; }
  const ice = at(T, u.x, u.y + 1) === LED;
  let want = (k & DESNO ? 1 : 0) - (k & LEVO ? 1 : 0);
  if (want && want !== u.dir) { u.dir = want; u.a = (512 - u.a) & 1023; u.turn = B.turnDelay; }
  if (press & SKOK) {
    u.m = 'zrak'; u.from = u.y; u.j = 0; u.skok = 1; u.climb = 0;
    u.vy = -B.jumpV; u.vx = u.dir * B.jumpVx;
    if (u.hod) { u.vy = -u.skv; u.vx = want ? u.dir * u.hod : 0; u.skok = 2; }
    ev.push({ e: 'skok', u: u.id });
    return;
  }
  if (u.turn > 0) { u.turn--; if (want) want = 0; }
  u.vx += (want * (u.hod || B.walk) - u.vx) * (ice ? B.iceGrip : 1);
  if (Math.abs(u.vx) < 0.5) { u.vx = 0; return; }
  let left = Math.abs(u.vx) * DT;
  const d = u.vx > 0 ? 1 : -1;
  while (left > 1e-9) {
    const q = Math.min(1, left), nx = u.x + d * q;
    left -= q;
    const climb = Math.max(0, u.climb - B.slope * q);         // koliko se je dvignil čez dovoljeni klanec
    if (free(T, nx, u.y)) {
      let n = 0;
      while (n <= B.snap && free(T, nx, u.y + n + 1)) n++;
      u.x = nx;
      if (n > B.snap) { const v = u.vx; toAir(u, 'zrak'); u.vx = v; u.vy = 0; return; }
      u.y += n; u.climb = Math.max(0, climb - n);
    } else {
      let n = 1;
      while (n <= B.step && !free(T, nx, u.y - n)) n++;
      if (n > B.step || climb + n > B.step + 1.5) { u.vx = 0; return; }
      u.x = nx; u.y -= n; u.climb = climb + n;
    }
  }
}

/** Stopalo je na robu samo z bokom: v katero stran zdrsne (0 = stoji). */
function slipDir(T, u) {
  const ix = Math.floor(u.x + 0.5), iy = Math.floor(u.y + 0.5);
  let l = 0, r = 0;
  for (let i = -6; i < 6; i++) for (let j = -5; j < 4; j++) {
    if (!at(T, ix + i, iy + j)) continue;
    if (i >= -3 && i < 3 && j >= 0) return 0;
    if (i < 0) l++; else r++;
  }
  return l === r ? 0 : l > r ? 1 : -1;
}

function inAir(s, u, k, press, ev) {
  const T = s.T;
  u.j++;
  if ((press & SKOK) && u.skok === 1 && u.j <= B.doubleT) {
    u.skok = 2; u.vy = -B.highV; u.vx = u.dir * B.highVx;
    ev.push({ e: 'skok', u: u.id, visok: 1 });
  }
  const want = (k & DESNO ? 1 : 0) - (k & LEVO ? 1 : 0);
  if (want) {
    const lim = Math.max(B.jumpVx, Math.abs(u.vx));
    u.vx = Math.max(-lim, Math.min(lim, u.vx + want * B.airA * DT));
  }
  u.vy += B.g * DT;
  const dx = u.vx * DT, dy = u.vy * DT, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let i = 0; i < n; i++) {
    const nx = u.x + dx / n;
    if (free(T, nx, u.y)) u.x = nx;
    else if (free(T, nx, u.y - 1)) { u.x = nx; u.y -= 1; }
    else if (free(T, nx, u.y - 2)) { u.x = nx; u.y -= 2; }     // ob steni hitrost ostane: ko pride čez rob, gre naprej
    const ny = u.y + dy / n;
    if (free(T, u.x, ny)) { u.y = ny; if (!u.skok && u.y < u.from) u.from = u.y; continue; }
    if (dy < 0) { u.vy = 0; return; }
    const side = slipDir(T, u);
    if (side && free(T, u.x + side, u.y)) { u.x += side; u.vy = Math.min(u.vy, 90); return; }
    const v = u.vx, hard = u.vy;
    if (hurtFall(u, ev)) { land(u); return; }
    if (Math.abs(v) > B.skid) { const h = u.hooks; toAir(u, 'leti'); u.hooks = h; u.vy = 0; return; }
    land(u);
    if (hard > 120) ev.push({ e: 'pristanek', u: u.id, x: u.x, y: u.y });
    return;
  }
}

function knocked(s, u, ev) {
  const T = s.T;
  u.j++;
  u.vy += B.g * DT;
  const dx = u.vx * DT, dy = u.vy * DT, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let i = 0; i < n; i++) {
    const nx = u.x + dx / n, ny = u.y + dy / n;
    if (free(T, nx, ny)) { u.x = nx; u.y = ny; if (u.y < u.from) u.from = u.y; continue; }
    // normala iz mesta dotika: tla pod nogami, strop nad glavo, sicer celo telo
    let [a, b] = normal(T, nx, ny - MID, 14);
    if (!a && !b) b = -1;
    const vn = u.vx * a + u.vy * b;
    if (vn < 0) {
      const e = vn < -70 ? B.knockBounce : 0, f = vn < -70 ? B.knockHit : B.knockSlide, tx = u.vx - vn * a, ty = u.vy - vn * b;
      if (vn < -110) ev.push({ e: 'udarec', u: u.id, x: u.x, y: u.y, v: -vn });
      u.vx = tx * f - vn * e * a; u.vy = ty * f - vn * e * b;
    } else { u.vx *= 0.9; u.vy *= 0.9; }
    if (b < -0.4) hurtFall(u, ev);
    break;
  }
  if (grounded(T, u)) {
    const v = Math.sqrt(u.vx * u.vx + u.vy * u.vy);
    if (v < B.knockStop || u.j > 420) land(u);
  } else if (u.j > 60 && u.x === u.px && u.y === u.py) { u.vx = -u.vx; u.vy = 0; }
  u.px = u.x; u.py = u.y;
}

/** Pod padalom: stalna hitrost, veter in ← →; skok ga odpne, pristanek je brez škode. */
function underChute(s, u, k, press, ev) {
  const T = s.T, want = (k & DESNO ? 1 : 0) - (k & LEVO ? 1 : 0);
  if (press & SKOK) { toAir(u, 'zrak'); ev.push({ e: 'odpeto', u: u.id }); return; }
  if (want && want !== u.dir) { u.dir = want; u.a = (512 - u.a) & 1023; }
  u.vx = s.wind * B.chuteWind + want * B.chuteSteer; u.vy = B.chuteV;
  const dx = u.vx * DT, dy = u.vy * DT, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let i = 0; i < n; i++) {
    if (free(T, u.x + dx / n, u.y)) u.x += dx / n;
    if (free(T, u.x, u.y + dy / n)) { u.y += dy / n; continue; }
    land(u); ev.push({ e: 'pristanek', u: u.id, x: u.x, y: u.y });
    return;
  }
}

/** Trden predmet je nastal v telesu (nosilec): dvigni ga na prosto. */
export function unstick(T, u) { let n = 0; while (n < 80 && !free(T, u.x, u.y)) { u.y--; n++; } }

/** En korak brez vrvi; k = držane tipke, press = na novo pritisnjene. */
export function moveUnit(s, u, k, press, ev) {
  if (u.pos === 2) {                                   // posodobitev sistema: obrne se, premakne pa ne
    const want = (k & DESNO ? 1 : 0) - (k & LEVO ? 1 : 0); if (u.m === 'tla' && want && want !== u.dir) { u.dir = want; u.a = (512 - u.a) & 1023; }
    k = press = 0;
  }
  if (u.m === 'tla') onGround(s, u, k, press, ev);
  else if (u.m === 'zrak') inAir(s, u, k, press, ev);
  else if (u.m === 'leti') knocked(s, u, ev);
  else if (u.m === 'pada') underChute(s, u, k, press, ev);
}
