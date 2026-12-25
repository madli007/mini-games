/* ALUMINIJADA — shots.js: pot izstrelka (ista funkcija za igro, napoved in bote; tudi odboji, kotaljenje in plazenje), žarek, udarec od blizu in eksplozija. Požarni zid ustavi vsako gibanje na enem mestu (flyShot) in žarek (traceRay). */
import { B } from '../data/balance.js';
import { WEAPON } from '../data/weapons.js';
import { cos, sin } from './trig.js';
import { apply, at, normal, prejsnja, ray, KOVINA, JEKLO } from './terrain.js';
import { prestrezi, vZidu } from './zid.js';
import { hitItem, inItem, itemDist } from './items.js';
import { delezOdriva } from '../data/kampanja/enote.js';
import { nedotakljiv, toAir, BODY_H, BODY_W, MID } from './unit.js';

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
  return { w: w.id, x: h ? h.x : cx + c * 13, y: h ? h.y : cy - q * 13, vx: c * v, vy: -q * v, t: 0, fuse: w.fuse ? Math.max(w.fuse[0], Math.min(w.fuse[1], fuse)) * 60 : w.zivi ? w.zivi * 60 : -1, own: u.id, out: 0, mir: 0, hop: 0 };
}
/** Orožje, ki ga kovinar pusti pri nogah (malica, hrošč). */
export function drop(T, w, u) {
  const x = u.x + u.dir * 9, y = u.y - 8, ok = !ray(T, u.x, u.y - MID, x, y);
  return { w: w.id, x: ok ? x : u.x, y, vx: u.dir * w.v, vy: -30, t: 0, fuse: w.zivi * 60, own: u.id, out: 0, mir: 0, hop: 0, smer: u.dir };
}
/** Izstrelek dobi številko in gre v igro. */
export function spawn(s, q) { q.id = s.nid++; s.shots.push(q); return q; }

/* ---------- kotaljenje: q.kot = 1, x in y sta dotikališče ---------- */
/** Višina tal pri x v bližini y. */
function ground(T, x, y) { let h = Math.floor(y), n = 0; if (at(T, x, h)) { while (n++ < 9 && at(T, x, h)) h--; } else { while (n++ < 9 && !at(T, x, h + 1)) h++; } return h; }
const slopeAt = (T, q) => (ground(T, q.x + 5, q.y) - ground(T, q.x - 5, q.y)) / 10;
const speedOf = q => Math.sqrt(q.vx * q.vx + q.vy * q.vy);
function roll(q, env) {
  const T = env.T, k = slopeAt(T, q);
  q.vx = (q.vx + B.g * k / (1 + k * k) * DT) * 0.996; q.vy = q.vx * k;
  let left = Math.abs(q.vx) * DT;
  const d = q.vx > 0 ? 1 : -1;
  while (left > 1e-9) {
    const p = Math.min(1, left), nx = q.x + d * p; left -= p;
    if (at(T, nx, q.y)) {
      let n = 1; while (n < 5 && at(T, nx, q.y - n)) n++;
      if (n > 4) { q.vx *= -0.4; q.vy = 0; q.hop++; break; }
      q.x = nx; q.y -= n;
    } else {
      let n = 0; while (n < 5 && !at(T, nx, q.y + n + 1)) n++;
      q.x = nx;
      if (n > 4) { q.kot = 0; return null; }
      q.y += n;
    }
    const u = env.units.find(v => v.m !== 'ven' && (v.id !== q.own || q.out) && bodyDist(v, q.x, q.y - 4) < 4);
    if (u) return { k: 'enota', x: q.x, y: q.y - 4, u: u.id };
    if (q.y > env.water) return { k: 'voda', x: q.x, y: env.water };
  }
  q.st = Math.abs(q.vx) < 9 && Math.abs(k) < 0.12 ? (q.st || 0) + 1 : 0;
  return q.st > 40 ? { k: 'cas', x: q.x, y: q.y - 4 } : null;
}

/* ---------- plazenje po robu tal: q.lez = stran, na kateri so tla (1 desno od smeri, −1 levo), q.sx, q.sy smer ---------- */
const turn = (x, y, h) => (h > 0 ? [-y, x] : [y, -x]);
function grip(T, q) {
  q.x = Math.floor(q.x); q.y = Math.floor(q.y);
  for (const [x, y] of [[0, 1], [q.smer, 0], [-q.smer, 0], [0, -1]]) if (at(T, q.x + x, q.y + y)) { [q.sx, q.sy] = turn(x, y, -q.smer); q.lez = q.smer; q.f = 0; q.vx = q.vy = 0; return true; }
  return false;
}
function crawl(q, env, w) {
  const T = env.T;
  q.f += w.leze * DT;
  while (q.f >= 1) {
    q.f--;
    let near = false;
    for (let i = -1; i < 2 && !near; i++) for (let j = -1; j < 2; j++) if (at(T, q.x + i, q.y + j)) { near = true; break; }
    if (!near || at(T, q.x, q.y)) { q.lez = 0; return null; }       // tla so izginila: pade
    let [a, b] = turn(q.sx, q.sy, q.lez);
    if (at(T, q.x + a, q.y + b)) { a = q.sx; b = q.sy; for (let n = 0; n < 3 && at(T, q.x + a, q.y + b); n++) [a, b] = turn(a, b, -q.lez); if (at(T, q.x + a, q.y + b)) return null; }
    q.sx = a; q.sy = b; q.x += a; q.y += b;
    if (q.y > env.water) return { k: 'voda', x: q.x, y: env.water };
  }
  return null;
}

/** Termit v rovu: gori navzdol do q.do. */
function burn(q, env) {
  q.t++; q.y = Math.max(q.y, Math.min(q.do, q.y + WEAPON[q.w].vrta.v * DT));
  return q.y >= env.water ? { k: 'voda', x: q.x, y: env.water } : q.y >= q.do && q.t >= 20 ? { k: 'dogorel', x: q.x, y: q.y } : null;
}
/**
 * En korak izstrelka. Spremeni samo q; okolje env = { T, units, items?, zidovi?, water, wind } (stanje igre ustreza).
 * Vrne null ali { k: 'tla' | 'enota' | 'predmet' | 'cas' | 'voda' | 'zid' | 'dogorel' | 'ven', x, y, u }.
 */
export function flyShot(q, env) {
  if (q.cak > 0) { q.cak--; return null; }              // paket še čaka na nebu
  if (WEAPON[q.w].pas) { let y = 0; while (y < env.water && !at(env.T, q.x, y)) y++; return { k: 'pas', x: q.x, y }; }      // DROP TABLE se ne premika
  let x = q.x, y = q.y; const nov = !q.t && !q.out, r = q.gori ? burn(q, env) : premakni(q, env);
  if (!env.zidovi?.length) return r;
  if (nov) { const u = env.units.find(v => v.id === q.own); if (u) { x = u.x; y = u.y - MID; } }      // zid med kovinarjem in ustjem cevi
  const z = prestrezi(env.zidovi, x, y, r ? r.x : q.x, r ? r.y : q.y);
  if (!z) return r;
  q.x = z.x; q.y = z.y;
  return { k: 'zid', x: z.x, y: z.y };
}
const NIKOGAR = [];
function premakni(q, env) {
  const w = WEAPON[q.w], T = env.T;
  q.t++;
  if (q.mir && !at(T, q.x, q.y + 2) && !at(T, q.x, q.y + 3)) q.mir = 0;
  if (w.bliz && q.t > 24) {
    let near = null;
    for (const u of env.units) { if (u.m === 'ven') continue; const d = bodyDist(u, q.x, q.y); if (u.id === q.own && !q.out) { if (d > 34) q.out = 1; } else if (d < w.bliz) { near = u; break; } }
    if (near) return { k: 'enota', x: q.x, y: q.y, u: near.id };
  }
  if (q.kot || q.lez) {
    if (q.kot && !q.out) { const u = env.units.find(v => v.id === q.own); if (!u || bodyDist(u, q.x, q.y - 4) > 12) q.out = 1; }
    const r = q.kot ? roll(q, env) : crawl(q, env, w);
    if (r) return r;
  } else if (!q.mir) {
    q.vy += B.g * DT;
    if (w.wind) q.vx += env.wind * B.windA * DT;
    const dx = q.vx * DT, dy = q.vy * DT, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 2));
    // ob poti tega koraka mora kdo sploh biti; prazen seznam prihrani večino računanja botov
    const x0 = Math.min(q.x, q.x + dx) - 40, x1 = Math.max(q.x, q.x + dx) + 40, y0 = Math.min(q.y, q.y + dy) - 40, y1 = Math.max(q.y, q.y + dy) + 40, ob = v => v.x > x0 && v.x < x1 && v.y > y0 && v.y < y1;
    let enote = NIKOGAR, stvari = NIKOGAR;
    for (const u of env.units) if (u.m !== 'ven' && (ob(u) || (u.id === q.own && !q.out))) { if (enote === NIKOGAR) enote = []; enote.push(u); }
    if (w.impact && env.items) for (const v of env.items) if (v.k !== 'mina' && ob(v)) { if (stvari === NIKOGAR) stvari = []; stvari.push(v); }
    const kx = dx / n, ky = dy / n; let i = 0;
    // prazen zrak brez kovinarjev in predmetov: isti koraki brez drugih preverjanj (večina računanja botov); ob oviri nadaljuje polna zanka
    if (enote === NIKOGAR && stvari === NIKOGAR) {
      const { m, W, H } = T, vode = env.water; let x = q.x, y = q.y;
      for (; i < n; i++) { const nx = x + kx, ny = y + ky; if (ny > vode || nx < -600 || nx > W + 600 || (nx >= 0 && nx < W && ny >= 0 && ny < H && m[(ny | 0) * W + (nx | 0)])) break; x = nx; y = ny; }
      q.x = x; q.y = y;
    }
    for (; i < n; i++) {
      const nx = q.x + kx, ny = q.y + ky;
      if (ny > env.water) { q.x = nx; q.y = env.water; return { k: 'voda', x: nx, y: env.water }; }
      if (nx < -600 || nx > T.W + 600) return { k: 'ven', x: nx, y: ny };
      let unit = null;
      if (!(ny < q.mimo)) for (const u of enote) {              // mimo = do te višine omara ne zadene nikogar znova
        const now = inside(u, nx, ny);
        if (u.id === q.own && !q.out) { if (bodyDist(u, nx, ny) > 5) q.out = 1; continue; }
        if (now) { unit = u; break; }
      }
      if (unit && w.impact) return { k: 'enota', x: nx, y: ny, u: unit.id };
      if (stvari.length && !(ny < q.mimo)) { const i = stvari.find(v => inItem(v, nx, ny)); if (i) return { k: 'predmet', x: nx, y: ny, i: i.id }; }
      if (unit && !w.bliz && !inside(unit, q.x, q.y)) {               // odboj od kovinarja
        if (q.x <= unit.x - HALF || q.x >= unit.x + HALF) q.vx *= -0.35; else q.vy *= -0.35;
        q.hop++;
        break;
      }
      if (at(T, nx, ny)) {
        if (w.kotali) { const [a, b] = normal(T, nx, ny, 5), vn = q.vx * a + q.vy * b; q.x = nx; q.y = Math.floor(q.y); q.vx = b < -0.35 ? q.vx - vn * a : a * Math.max(30, -vn * 0.35); q.vy = b < -0.35 ? 0 : 0; q.hop++; if (b < -0.35) { q.kot = 1; q.y = ground(T, nx, ny); } break; }
        if (w.leze) { if (!grip(T, q)) { q.vx = 0; q.vy = 30; q.y += 1; } break; }
        const hard = at(T, nx, ny);
        if (w.impact && !(w.odboji && q.hop < w.odboji && (hard === KOVINA || hard === JEKLO))) return { k: 'tla', x: q.x, y: q.y };
        let [a, b] = normal(T, nx, ny, 5);
        if (!a && !b) { q.vx = -q.vx; q.vy = -q.vy; break; }
        const vn = q.vx * a + q.vy * b, e = w.bounce;
        if (vn < 0) {
          const tx = q.vx - vn * a, ty = q.vy - vn * b, f = w.odboji ? 0.97 : 0.86;
          q.vx = tx * f - vn * e * a; q.vy = ty * f - vn * e * b;
          if (vn < -25 || w.odboji) q.hop++;
        }
        if (!w.impact && b < -0.6 && q.vx * q.vx + q.vy * q.vy < 26 * 26) { q.mir = 1; q.vx = 0; q.vy = 0; }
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
  const env = { T: s.T, units: s.units, zidovi: s.zidovi, water: s.water, wind: 0 }, q = launch(s.T, w, u, a, p, 5), out = [];
  for (let i = 0; i < steps; i++) { if (flyShot(q, env)) break; out.push([q.x, q.y]); }
  return out;
}

/** Odriv kovinarja z začetno hitrostjo. */
export function push(s, u, vx, vy) {
  if (u.vr) { const f = delezOdriva(u); if (!f) return; vx *= f; vy *= f; }      // stroji in šefi v kampanji
  u.rope = null;
  if (u.lx == null) u.lx = u.x;            // začetek leta za »najdaljši let«
  toAir(u, 'leti');
  u.hooks = 0; u.vx = vx; u.vy = vy;
}

/** Škoda orožja: pri kolutu raste s hitrostjo. */
export const damageOf = (w, q) => (w.dmgMin ? Math.round(w.dmgMin + (w.dmg - w.dmgMin) * Math.min(1, speedOf(q) / w.polna)) : w.dmg);
/** Eksplozija: škoda in odriv po razdalji, nato krater. dobil = { enota: škoda } prejšnjih pokov iste uporabe: šteje samo največja. */
export function explode(s, x, y, w, ev, dmg = w.dmg, dobil = null) {
  const hits = [];
  for (const u of s.units) {
    if (u.m === 'ven' || nedotakljiv(s, u)) continue;
    const d = bodyDist(u, x, y);
    if (d >= w.reach) continue;
    const f = 1 - d / w.reach; let n = d <= 6 ? dmg : Math.round(dmg * f);
    if (dobil) { const prej = dobil[u.id] || 0; dobil[u.id] = Math.max(prej, n); n = Math.max(0, n - prej); }
    let dx = u.x - x, dy = u.y - MID - y;
    const L = Math.sqrt(dx * dx + dy * dy);
    if (L < 1) { dx = 0; dy = -1; } else { dx /= L; dy /= L; }
    const v = w.odriv * Math.max(0.35, d <= 6 ? 1 : f);
    push(s, u, dx * v, dy * v - v * 0.4);
    if (n > 0) { u.dmg += n; hits.push([u.id, n]); if (w.posodobi) u.pos = 1; }
  }
  if (s.dej?.v && bodyDist(s.dej.v, x, y) < w.reach) s.dej.poci = 1;      // vozilo raznese tuj pok
  for (const i of s.items) {
    const d = itemDist(i, x, y);
    if (d >= w.reach) continue;
    hitItem(s, i, ev);
    if (i.k === 'mina') { const dx = i.x - x, dy = i.y - 6 - y, L = Math.sqrt(dx * dx + dy * dy) || 1, v = w.odriv * 0.8 * (1 - d / w.reach); i.vx += dx / L * v; i.vy += dy / L * v - v * 0.5; i.mir = 0; }
  }
  ev.push({ e: w.crater ? 'eksplozija' : 'zadetek', x, y, r: w.crater, w: w.id, hits });
  if (w.crater) dig(s, { k: 'krog', x: Math.round(x), y: Math.round(y), r: w.crater });
}
/** Virus: okuži vse v dosegu; kdor je že okužen, ostane pri prvem. */
export function okuzi(s, x, y, w, ek, ev) {
  const kdo = [];
  for (const u of s.units) if (u.m !== 'ven' && !u.vir && bodyDist(u, x, y) <= w.okuzi) { u.vir = { ek, n: w.dmg }; kdo.push(u.id); }
  ev.push({ e: 'okuzba', x, y, w: w.id, r: w.okuzi, kdo });
}
/** Omara (Mainframe) se je dotaknila: poči, prebije tla in pade naprej, največ w.prebija-krat; jeklo jo ustavi. */
export function prebij(s, r, q, w, ev) {
  const jeklo = r.k === 'tla' && [-4, 0, 4].some(i => [1, 2, 3, 4].some(j => at(s.T, r.x + i, r.y + j) === JEKLO));
  explode(s, r.x, r.y, w, ev, w.dmg, q.z);
  if (--q.n > 0 && !jeklo) s.shots.push({ ...q, x: r.x, y: r.y, vx: 0, vy: 220, t: 1, mimo: r.y + 24 });
}
/** Poseg v teren z oznako poteze. */
export function dig(s, op) { const o = { k: op.k, t: s.turn, ...op }; apply(s.T, o, s.karta, s.ops, o.k === 'vrni' ? prejsnja(s) : null); s.ops.push(o); }

/** Raven strel: do prvega kovinarja ali tal. */
export function traceRay(s, u, w, a) {
  const cx = u.x, cy = u.y - MID, c = cos(a), q = sin(a);
  let x = cx, y = cy;
  for (let i = 1; i <= w.range; i++) {
    const nx = cx + c * i, ny = cy - q * i;
    if (ny > s.water) return { k: 'voda', x: nx, y: ny };
    if (s.zidovi?.length && vZidu(s.zidovi, nx, ny)) return { k: 'zid', x: nx, y: ny };
    for (const t of s.units) if (t.id !== u.id && t.m !== 'ven' && inside(t, nx, ny)) return { k: 'enota', x: nx, y: ny, u: t.id };
    if (s.items) for (const t of s.items) if (inItem(t, nx, ny, 5)) return { k: 'predmet', x: nx, y: ny, i: t.id };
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
  if (h.k === 'predmet') hitItem(s, s.items.find(i => i.id === h.i), ev);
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
  for (const i of s.items) if (itemDist(i, x, y) <= r) hitItem(s, i, ev);
  ev.push({ e: 'zamah', u: u.id, w: w.id, x, y, a, hits });
}
