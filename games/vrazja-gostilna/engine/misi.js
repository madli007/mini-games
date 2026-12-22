/* VRAŽJA GOSTILNA — engine/misi.js: fizika mini igre »Mačka v kleti« (ena mačka, 2–7 miši, sir, sodi, luknje), boti in posnetki. Klet je kvadrat od −1 do 1. */
import { rng } from '../../../shared/util.js';

export const DT = 1 / 120, TIME = 35, DRAG = 2.1, CAT = 1, MOUSE = 0, WAKE = 1.5;
export const RAD = [0.062, 0.095], COOLS = [0.5, 0.65], HOLE = 0.17, BITE = 0.03, PIECES = 6;
export const CORNERS = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]];
const MOUSE_V = 0.95, LOADED = 0.7;
/** Po številu miši: hitrost mačke in koliko sirov morajo odnesti (tools/vrazja-gostilna-sim.mjs --macka). */
export const LEVELS = { 2: { v: 0.7, need: 8 }, 3: { v: 0.78, need: 11 }, 4: { v: 0.82, need: 14 }, 5: { v: 0.88, need: 16 }, 6: { v: 0.92, need: 18 }, 7: { v: 0.97, need: 19 } };

/** Sodi, siri in luknji (v nasprotnih kotih) so odvisni samo od semena; isti razpored si vsaka naprava izračuna sama. */
let memo = { key: null };
export function cellar(seed, mice) {
  const key = `${seed}|${mice}`;
  if (memo.key === key) return memo.v;
  const r = rng(`${seed}:klet`), side = r() < 0.5 ? 0 : 1, holes = [CORNERS[side], CORNERS[side + 2]], { need } = LEVELS[mice], barrels = [], cheese = [];
  const free = (x, y, d) => Math.hypot(x, y) > d + 0.16 && CORNERS.every(h => Math.hypot(h[0] - x, h[1] - y) > d + 0.24) && barrels.every(b => Math.hypot(b.x - x, b.y - y) > d + b.r + 0.1);
  for (let k = 0; barrels.length < 5 && k < 400; k++) { const b = { x: r() * 1.5 - 0.75, y: r() * 1.5 - 0.75, r: 0.12 + r() * 0.05 }; if (free(b.x, b.y, b.r + 0.12)) barrels.push(b); }
  for (let k = 0; cheese.length < PIECES && k < 4000; k++) { const c = { x: r() * 1.7 - 0.85, y: r() * 1.7 - 0.85 }; if (free(c.x, c.y, 0.05) && cheese.every(o => Math.hypot(o.x - c.x, o.y - c.y) > 0.3)) cheese.push(c); }
  memo = { key, v: { barrels, cheese, holes, need, v: LEVELS[mice].v } };
  return memo.v;
}
const world = (seed, sides, t) => ({ ...cellar(seed, sides.length - 1), t, cat: sides.indexOf(CAT), stolen: 0, events: [] });

export function createMisi(n, seed, start = 0, sides = null) {
  sides ??= Array.from({ length: n }, (_, i) => (i ? MOUSE : CAT));
  const w = world(seed, sides, -start), r = rng(`${seed}:misi`), turn = Math.floor(r() * 4);
  w.left = w.cheese.map(() => true);
  let k = 0;
  w.figs = sides.map((side, id) => {
    const b = { id, side, x: 0, y: 0, vx: 0, vy: 0, cool: side === CAT ? WAKE : 0, alive: true, has: -1, think: r() * 0.4 };
    if (side === MOUSE) { const h = CORNERS[(turn + k) % 4], in4 = Math.floor(k / 4); b.x = h[0] * (0.93 - in4 * 0.17); b.y = h[1] * 0.93; k++; }
    return b;
  });
  return w;
}
const speedOf = (w, b) => (b.side === CAT ? w.v : MOUSE_V * (b.has >= 0 ? LOADED : 1));
/** Zalet lika b v smer (dx, dy) z dolžino 0–1 = moč. */
function dash(w, b, dx, dy) {
  const l = Math.hypot(dx, dy), k = speedOf(w, b) * Math.min(1, l) / l;
  b.vx = b.vx * 0.25 + dx * k; b.vy = b.vy * 0.25 + dy * k; b.cool = COOLS[b.side];
}
/** true = zalet, false = ni dovoljen, null = še ne more. */
export function pounce(w, i, dx, dy) {
  const b = w.figs[i];
  if (!b.alive || w.t < 0 || Math.hypot(dx, dy) < 0.05) return false;
  if (b.cool > 0) return null;
  dash(w, b, dx, dy);
  w.events.push({ type: 'skok', id: i });
  return true;
}
/** Premik enega lika: trenje, stene, sodi. Isti za simulacijo in napoved. */
function move(w, b, dt) {
  const f = Math.exp(-DRAG * dt), r = RAD[b.side], lim = 1 - r;
  b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= f; b.vy *= f; b.cool = Math.max(0, b.cool - dt);
  for (const s of w.barrels) {
    const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) || 1e-6, min = r + s.r;
    if (d >= min) continue;
    const nx = dx / d, ny = dy / d, into = b.vx * nx + b.vy * ny;
    b.x = s.x + nx * min; b.y = s.y + ny * min;
    if (into < 0) { b.vx -= 1.5 * into * nx; b.vy -= 1.5 * into * ny; }
  }
  for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) if (Math.abs(b[p]) > lim) { b[p] = Math.sign(b[p]) * lim; if (b[v] * b[p] > 0) b[v] *= -0.5; }
}
const drop = (w, b) => { if (b.has >= 0) { w.left[b.has] = true; b.has = -1; } };
export function stepMisi(w, dt = DT) {
  w.t += dt;
  if (w.t < 0) return;
  for (const b of w.figs) if (b.alive) move(w, b, dt);
  const cat = w.figs[w.cat];
  for (const b of w.figs) {
    if (!b.alive || b.side === CAT) continue;
    if (cat.alive && Math.hypot(b.x - cat.x, b.y - cat.y) < RAD[0] + RAD[1]) { b.alive = false; drop(w, b); w.events.push({ type: 'ujet', id: b.id, x: b.x, y: b.y }); continue; }
    if (b.has < 0) { const k = w.cheese.findIndex((c, j) => w.left[j] && Math.hypot(b.x - c.x, b.y - c.y) < RAD[0] + BITE); if (k >= 0) { w.left[k] = false; b.has = k; w.events.push({ type: 'sir', id: b.id, x: b.x, y: b.y }); } }
    else if (w.holes.some(h => Math.hypot(b.x - h[0], b.y - h[1]) < HOLE)) { w.left[b.has] = true; b.has = -1; w.stolen++; w.events.push({ type: 'odnesen', id: b.id, x: b.x, y: b.y }); }
  }
}
const mice = w => w.figs.filter(b => b.side === MOUSE), living = w => mice(w).filter(b => b.alive).length;
export const misiDone = w => !w.figs[w.cat].alive || !living(w) || w.stolen >= w.need || w.t >= TIME;
/** Zmagovalna stran. Nedokončano igro (dvakratni odhod hosta) dobi, kdor je bližje cilju. */
export function misiWinner(w) {
  if (!w.figs[w.cat].alive) return MOUSE;
  if (!living(w)) return CAT;
  if (misiDone(w)) return MOUSE;
  return 1 - living(w) / mice(w).length > w.stolen / w.need ? CAT : MOUSE;
}
export const misiScores = w => { const s = misiWinner(w); return w.figs.map(b => (b.side === s ? 1 : 0)); };
/** Igralec je izpadel: lik izgine, sir se vrne na svoje mesto. */
export function removeFig(w, i) { const b = w.figs[i]; if (b.alive) { b.alive = false; drop(w, b); w.events.push({ type: 'ujet', id: i, x: b.x, y: b.y }); } }

/* --- boti --- */
export const misiRands = (seed, n) => Array.from({ length: n }, (_, i) => rng(`${seed}:bot:${i}`));
export const misiBots = (w, skills, rands) => skills.forEach((k, i) => { if (k != null) botMisi(w, i, k, rands[i]); });
/** Najbližja razdalja točke p do daljice a–b. */
function gap(p, a, b) { const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * k - p.x, a.y + dy * k - p.y); }
/** Bot pretehta 12 smeri in naravnost k cilju; miš se izogiba mački, mačka preži na najbližjo miš. skill 0–1 = natančnost in odzivnost; go(w, i, x, y) izvede zalet. */
export function botMisi(w, i, skill, rand, dt = DT, go = pounce) {
  const b = w.figs[i], cat = w.figs[w.cat];
  if (!b.alive || w.t < 0) return;
  b.think -= dt;
  if (b.think > 0 || b.cool > 0) return;
  b.think = 0.1 + rand() * (0.9 - skill * 0.6);
  const reach = speedOf(w, b) / DRAG * 0.8, near = (list, f) => list.map(o => ({ o, d: Math.hypot(o.x - b.x, o.y - b.y) + f(o) })).sort((p, q) => p.d - q.d)[0]?.o;
  let goal;
  if (b.side === CAT) { const m = near(mice(w).filter(o => o.alive), o => (o.has >= 0 ? -0.25 : 0) + rand() * 0.2); goal = m && { x: m.x + m.vx * 0.22, y: m.y + m.vy * 0.22 }; }
  else {
    const fear = o => Math.max(0, 0.7 - Math.hypot(o.x - cat.x, o.y - cat.y)) * 2;
    goal = b.has >= 0 ? near(w.holes.map(h => ({ x: h[0], y: h[1] })), fear) : near(w.cheese.filter((_, k) => w.left[k]), o => fear(o) + rand() * 0.15);
  }
  goal ??= { x: 0, y: 0 };
  const far = Math.hypot(goal.x - b.x, goal.y - b.y) || 1e-6, foe = { x: cat.x + cat.vx * 0.25, y: cat.y + cat.vy * 0.25 };
  let top = -Infinity, best = null;
  for (let k = -1; k < 12; k++) {
    const a = k < 0 ? Math.atan2(goal.y - b.y, goal.x - b.x) : (k + rand()) * Math.PI / 6, p = k < 0 ? Math.min(1, Math.max(0.3, far / reach)) : 1;
    const end = { x: Math.max(-0.92, Math.min(0.92, b.x + Math.cos(a) * p * reach)), y: Math.max(-0.92, Math.min(0.92, b.y + Math.sin(a) * p * reach)) };
    let v = -Math.hypot(goal.x - end.x, goal.y - end.y) + (rand() - 0.5) * (1 - skill) * 0.3;
    if (w.barrels.some(s => gap(s, b, end) < s.r + RAD[b.side] * 0.8)) v -= 0.45;
    if (b.side === MOUSE) v -= Math.max(0, 0.5 - gap(foe, b, end)) * 2.2 + Math.max(0, 0.6 - Math.hypot(foe.x - end.x, foe.y - end.y)) * 1.2;
    if (v > top) { top = v; best = { a, p }; }
  }
  const a = best.a + (rand() - 0.5) * (1.2 - skill) * 0.5;
  go(w, i, Math.cos(a) * best.p, Math.sin(a) * best.p);
}

/* --- omrežje: posnetek (10 B na lik + 3 B, base64), vmesno stanje in napoved lastnega lika --- */
const POS = 20000, VEL = 8000, i16 = v => Math.max(-32768, Math.min(32767, Math.round(v))), PER = 10;
export function packMisi(w) {
  const d = new DataView(new ArrayBuffer(w.figs.length * PER + 3)), end = w.figs.length * PER;
  w.figs.forEach((b, i) => {
    [b.x * POS, b.y * POS, b.vx * VEL, b.vy * VEL].forEach((v, k) => d.setInt16(i * PER + k * 2, i16(v)));
    d.setUint8(i * PER + 8, Math.min(255, Math.ceil(b.cool * 100))); d.setUint8(i * PER + 9, (b.alive ? 1 : 0) | b.has + 1 << 1);
  });
  d.setUint8(end, w.stolen); d.setUint16(end + 1, w.left.reduce((m, v, k) => m | (v ? 1 << k : 0), 0));
  return btoa(String.fromCharCode(...new Uint8Array(d.buffer)));
}
export function unpackMisi(data, t, { seed, sides }) {
  const d = new DataView(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer), end = sides.length * PER, w = world(seed, sides, t), mask = d.getUint16(end + 1);
  w.stolen = d.getUint8(end); w.left = w.cheese.map((_, k) => !!(mask >> k & 1));
  w.figs = sides.map((side, id) => {
    const [x, y, vx, vy] = [0, 2, 4, 6].map(k => d.getInt16(id * PER + k)), f = d.getUint8(id * PER + 9);
    return { id, side, x: x / POS, y: y / POS, vx: vx / VEL, vy: vy / VEL, cool: d.getUint8(id * PER + 8) / 100, alive: !!(f & 1), has: (f >> 1) - 1, think: 0 };
  });
  return w;
}
/** Stanje ob času t med posnetkoma a in b; za zadnjim (b = null) liki drsijo naprej največ 0,15 s. */
export function mixMisi(a, b, t) {
  const f = b ? Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t))) : 0, d = b ? 0 : (1 - Math.exp(-DRAG * Math.max(0, Math.min(0.15, t - a.t)))) / DRAG;
  const figs = a.figs.map((m, i) => { const n = b?.figs[i]; return !m.alive ? { ...m } : n ? { ...m, vx: n.vx, vy: n.vy, cool: n.cool, x: m.x + (n.x - m.x) * f, y: m.y + (n.y - m.y) * f } : { ...m, x: m.x + m.vx * d, y: m.y + m.vy * d }; });
  return { ...a, t, events: [], figs };
}
/** Moj lik ob času t: od posnetka naprej z istimi pravili in še nepotrjenimi zaleti [{ at, x, y }]. O ulovu in siru odloča samo host. */
export function aheadMisi(w, id, inputs, t) {
  const b = { ...w.figs[id] }, left = inputs.slice(), end = Math.min(t, w.t + 0.7);
  let at = w.t;
  const fire = () => { while (left.length && left[0].at <= at + 1e-6) { const s = left.shift(); dash(w, b, s.x, s.y); } };
  for (fire(); end - at > 1e-6; fire()) { const dt = Math.min(DT, end - at); at += dt; if (at >= 0) move(w, b, dt); }
  return b;
}
