/* VRAŽJA GOSTILNA — engine/zamasek.js: fizika mini igre »Zamašek v gol« (ekipi vrčkov zbijata velik zamašek v gol na drugi strani mize), boti in posnetki. Miza: x −1…1, y −H…H; stran 0 brani levi gol. */
import { rng } from '../../../shared/util.js';
import { COOL, DRAG, DT, R, bump, shove } from './tray.js';

export { COOL, DT, R };
export const H = 0.76, GOAL = 0.3, CORK = 0.15, TIME = 40, NEED = 3, PAUSE = 1.2, SPREAD = 0.34;
const MASS = 1.3, ROLL = 0.75, CORNER = 0.3;
/** Najmanj toliko sekund med zvokoma trka, da stiskanje ob zamašku ne napolni posnetka. */
const RING = 0.15;
/** Koliko močneje in pogosteje suva stran, ki ima enega manj (na manjkajočega in člana); drži tudi, ko kdo izpade. */
export const HELP = 0.9;

const foe = side => 1 - side, dirOf = side => (side ? -1 : 1);
const homes = sides => { const of = [0, 0], all = [0, 1].map(v => sides.filter(s => s === v).length); return sides.map(s => { const k = of[s]++; return { x: -dirOf(s) * 0.55, y: (k - (all[s] - 1) / 2) * SPREAD }; }); };
/** goals = zadetki strani, last = kdo je zadel zadnji (−1 nihče), pause = sekunde do novega začetka po zadetku. */
export function createZamasek(n, seed, start = 0, sides = null) {
  sides ??= Array.from({ length: n }, (_, i) => i % 2);
  const r = rng(`${seed}:zamasek`), at = homes(sides);
  return { t: -start, sides, goals: [0, 0], last: -1, pause: 0, rung: -1, events: [], cork: { x: 0, y: 0, vx: 0, vy: 0 }, mugs: sides.map((side, id) => ({ id, side, ...at[id], vx: 0, vy: 0, cool: 0, alive: true, think: 0.2 + r() * 0.5 })) };
}
const living = (w, side) => w.mugs.filter(m => m.alive && m.side === side).length;
/** Moč sunka: 1, pri manjši strani več. */
export const powerOf = (w, side) => { const a = living(w, side), b = living(w, foe(side)); return a && b > a ? 1 + HELP * Math.min(0.6, (b - a) / a) ** 2 : 1; };
/** true = sunek, false = ni dovoljen, null = še ne more. */
export function kick(w, i, dx, dy) {
  const m = w.mugs[i];
  if (!m.alive || w.t < 0 || Math.hypot(dx, dy) < 0.05) return false;
  if (m.cool > 0 || w.pause > 0) return null;
  const p = powerOf(w, m.side);
  if (!shove(w, i, dx, dy, p)) return false;
  m.cool = COOL / p;
  return true;
}
const wall = (b, p, v, lim) => { if (Math.abs(b[p]) > lim) { b[p] = Math.sign(b[p]) * lim; if (b[v] * b[p] > 0) b[v] *= -0.7; } };
/** Drsenje, trki in stene; isto za simulacijo in napoved. Vrne najmočnejši trk { x, y, power } ali null. */
function slide(w, dt) {
  const f = Math.exp(-DRAG * dt), g = Math.exp(-ROLL * dt), c = w.cork, live = w.mugs.filter(m => m.alive);
  let hit = null;
  const note = (a, b, power) => { if (power > (hit?.power || 0)) hit = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power }; };
  for (const m of live) { m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= f; m.vy *= f; m.cool = Math.max(0, m.cool - dt); }
  if (!w.pause) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= g; c.vy *= g; }
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) note(live[i], live[j], bump(live[i], live[j]));
    if (!w.pause) note(live[i], c, bump(live[i], c, R + CORK, 1, MASS));
  }
  for (const m of live) { wall(m, 'x', 'vx', 1 - R); wall(m, 'y', 'vy', H - R); }
  if (w.pause) return hit;
  wall(c, 'y', 'vy', H - CORK);
  if (Math.abs(c.y) > GOAL) wall(c, 'x', 'vx', 1 - CORK);
  else for (const x of [-1, 1]) for (const y of [-GOAL, GOAL]) {           // vratnici
    const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy) || 1e-6;
    if (d >= CORK) continue;
    const nx = dx / d, ny = dy / d, into = c.vx * nx + c.vy * ny;
    c.x = x + nx * CORK; c.y = y + ny * CORK;
    if (into < 0) { c.vx -= 1.7 * into * nx; c.vy -= 1.7 * into * ny; }
  }
  // poševni vogali, da se zamašek v njih ne zagozdi
  const over = Math.abs(c.x) + Math.abs(c.y) - (1 + H - CORNER - CORK * Math.SQRT2);
  if (over > 0 && Math.abs(c.y) > GOAL) {
    const nx = -Math.sign(c.x) * Math.SQRT1_2, ny = -Math.sign(c.y) * Math.SQRT1_2, into = c.vx * nx + c.vy * ny;
    c.x += nx * over * Math.SQRT1_2; c.y += ny * over * Math.SQRT1_2;
    if (into < 0) { c.vx -= 1.7 * into * nx; c.vy -= 1.7 * into * ny; }
  }
  return hit;
}
export function stepZamasek(w, dt = DT) {
  w.t += dt;
  if (w.t < 0) return;
  const hit = slide(w, dt), c = w.cork;
  if (hit?.power > 0.45 && w.t - w.rung > RING) { w.rung = w.t; w.events.push({ type: 'trk', ...hit }); }
  if (w.pause) {
    w.pause = Math.max(0, w.pause - dt);
    if (w.pause) return;
    Object.assign(c, { x: 0, y: 0, vx: 0, vy: 0 });
    homes(w.sides).forEach((h, i) => Object.assign(w.mugs[i], h, { vx: 0, vy: 0, cool: 0 }));
    return;
  }
  if (Math.abs(c.x) < 1 || Math.abs(c.y) > GOAL) return;
  const side = c.x > 0 ? 0 : 1;
  w.goals[side]++; w.last = side; w.pause = PAUSE;
  w.events.push({ type: 'gol', side });
  for (const m of w.mugs) m.cool = PAUSE;
}
export const zamasekDone = w => w.goals.some(g => g >= NEED) || w.t >= TIME || !living(w, 0) || !living(w, 1);
/** Zmagovalna stran: prazna stran izgubi, nato zadetki, zadnji zadetek, sicer stran, na kateri zamaška ni; −1 = zamaška se ni nihče dotaknil. */
export function zamasekWinner(w) {
  for (const v of [0, 1]) if (!living(w, v)) return foe(v);
  if (w.goals[0] !== w.goals[1]) return w.goals[0] > w.goals[1] ? 0 : 1;
  return w.last >= 0 ? w.last : w.cork.x > 0 ? 0 : w.cork.x < 0 ? 1 : -1;
}
export const zamasekScores = w => { const s = zamasekWinner(w); return w.mugs.map(m => (s < 0 || m.side === s ? 1 : 0)); };
export const removeKicker = (w, i) => { w.mugs[i].alive = false; };

/* --- boti --- */
export const zamasekRands = (seed, n) => Array.from({ length: n }, (_, i) => rng(`${seed}:bot:${i}`));
export const zamasekBots = (w, skills, rands) => skills.forEach((k, i) => { if (k != null) botZamasek(w, i, k, rands[i]); });
/** Boljši bot obide zamašek in ga zbije proti golu, slabši se večkrat zaleti kar naravnost vanj, tudi proti svojemu golu. skill 0–1 = premislek, natančnost in odzivnost; go(w, i, x, y) izvede sunek. */
export function botZamasek(w, i, skill, rand, dt = DT, go = kick) {
  const m = w.mugs[i], c = w.cork, d = dirOf(m.side), reach = R + CORK;
  if (!m.alive || w.t < 0 || w.pause) return;
  m.think -= dt;
  if (m.think > 0 || m.cool > 0) return;
  m.think = 0.05 + rand() * (0.75 - skill * 0.5);
  const cx = c.x + c.vx * 0.2, cy = Math.max(CORK - H, Math.min(H - CORK, c.y + c.vy * 0.2)), gl = Math.hypot(d - cx, cy * 0.8) || 1e-6, ux = (d - cx) / gl, uy = -cy * 0.8 / gl;
  let tx = cx, ty = cy;
  if (rand() < 0.1 + skill) {
    if ((cx - m.x) * ux + (cy - m.y) * uy > 0.3 * Math.hypot(cx - m.x, cy - m.y)) { tx = cx - ux * reach * 0.8; ty = cy - uy * reach * 0.8; }
    else { const near = Math.abs(m.y - cy) < reach * 1.1 && (m.x - cx) * d > -reach; tx = cx - d * (near ? 0.1 : 0.35); ty = cy + (m.y >= cy ? 1 : -1) * (near ? reach * 1.5 : 0.1); }
  }
  const a = Math.atan2(ty - m.y, tx - m.x) + (rand() - 0.5) * (1.2 - skill) * 0.7;
  go(w, i, Math.cos(a), Math.sin(a));
}

/* --- omrežje: posnetek (9 B na vrček, 8 B zamašek, 2 B izid; base64), vmesno stanje in napoved lastnega vrčka --- */
const POS = 20000, VEL = 7000, i16 = v => Math.max(-32768, Math.min(32767, Math.round(v))), PER = 9;
export function packZamasek(w) {
  const n = w.mugs.length, d = new DataView(new ArrayBuffer(n * PER + 10)), put = (o, b) => [b.x * POS, b.y * POS, b.vx * VEL, b.vy * VEL].forEach((v, k) => d.setInt16(o + k * 2, i16(v)));
  w.mugs.forEach((m, i) => { put(i * PER, m); d.setUint8(i * PER + 8, Math.min(127, Math.ceil(m.cool * 100)) << 1 | (m.alive ? 1 : 0)); });
  put(n * PER, w.cork);
  d.setUint8(n * PER + 8, w.goals[0] | w.goals[1] << 2 | w.last + 1 << 4); d.setUint8(n * PER + 9, Math.ceil(w.pause * 100));
  return btoa(String.fromCharCode(...new Uint8Array(d.buffer)));
}
export function unpackZamasek(data, t, { sides }) {
  const d = new DataView(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer), end = sides.length * PER, f = d.getUint8(end + 8);
  const get = o => { const [x, y, vx, vy] = [0, 2, 4, 6].map(k => d.getInt16(o + k)); return { x: x / POS, y: y / POS, vx: vx / VEL, vy: vy / VEL }; };
  return {
    t, sides, goals: [f & 3, f >> 2 & 3], last: (f >> 4) - 1, pause: d.getUint8(end + 9) / 100, events: [], cork: get(end),
    mugs: sides.map((side, id) => { const b = d.getUint8(id * PER + 8); return { id, side, ...get(id * PER), cool: (b >> 1) / 100, alive: !!(b & 1), think: 0 }; }),
  };
}
/** Stanje ob času t med posnetkoma a in b; za zadnjim (b = null) vse drsi naprej največ 0,15 s. */
export function mixZamasek(a, b, t) {
  const f = b ? Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t))) : 0, late = Math.max(0, Math.min(0.15, t - a.t));
  const mix = (m, n, drag) => { if (n) return { ...n, x: m.x + (n.x - m.x) * f, y: m.y + (n.y - m.y) * f }; const k = (1 - Math.exp(-drag * late)) / drag; return { ...m, x: m.x + m.vx * k, y: m.y + m.vy * k }; };
  const to = b || a;
  if (b && a.pause && !b.pause) return { ...b, t, events: [] };             // nov začetek: brez drsenja čez mizo
  return { ...to, t, events: [], cork: mix(a.cork, b?.cork, ROLL), mugs: a.mugs.map((m, i) => ({ ...mix(m, b?.mugs[i], DRAG), alive: m.alive && (!b || b.mugs[i].alive || f < 1) })) };
}
/** Moj vrček ob času t: od posnetka naprej z istimi pravili in še nepotrjenimi sunki [{ at, x, y }]. O golu odloča samo host. */
export function aheadZamasek(w, id, inputs, t) {
  const c = { ...w, cork: { ...w.cork }, mugs: w.mugs.map(m => ({ ...m })), events: [] }, left = inputs.slice(), end = Math.min(t, w.t + 0.7);
  const fire = () => { while (left.length && left[0].at <= c.t + 1e-6) { const s = left.shift(); if (c.pause) continue; const m = c.mugs[id]; m.cool = 0; kick({ ...c, t: 0 }, id, s.x, s.y); } };
  for (fire(); end - c.t > 1e-6; fire()) { const dt = Math.min(DT, end - c.t); c.t += dt; if (c.t >= 0) slide(c, dt); c.events.length = 0; }
  return c.mugs[id];
}
