/* VRAŽJA GOSTILNA — engine/tray.js: fizika mini igre »S pladnja!« za 2–8 vrčkov (drsijo po krčečem se pladnju) in boti. Polmer pladnja = 1. */
import { rng } from '../../../shared/util.js';
export const DT = 1 / 120, R = 0.115, TIME = 40, COOL = 0.75, VMAX = 2.0, DRAG = 1.75, BOUNCE = 1;

/** Začetni položaji so odvisni samo od semena. */
export function createTray(n, seed, start = 0) {
  const rand = rng(`${seed}:pladenj`), far = n > 5 ? 0.62 : 0.5;
  const turn = rand() * Math.PI * 2;
  return {
    t: -start, radius: 1, events: [], out: [],
    mugs: Array.from({ length: n }, (_, i) => { const a = turn + i * 2 * Math.PI / n; return { id: i, x: Math.cos(a) * far, y: Math.sin(a) * far, vx: 0, vy: 0, cool: 0, alive: true, think: 0.5 + rand() * 0.8 }; }),
  };
}
/** Trk dveh okroglih teles (min = vsota polmerov, ma in mb = masi): razmakne ju in odbije; vrne hitrost trka ali 0. Rabita ga tudi »Zamašek v gol« in »Kotaljenje sodov«. */
export function bump(a, b, min = R * 2, ma = 1, mb = 1) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
  if (d >= min) return 0;
  const nx = dx / d, ny = dy / d, ka = mb / (ma + mb), kb = ma / (ma + mb), push = min - d;
  a.x -= nx * push * ka; a.y -= ny * push * ka; b.x += nx * push * kb; b.y += ny * push * kb;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const imp = rel * (1 + BOUNCE);
  a.vx -= imp * ka * nx; a.vy -= imp * ka * ny; b.vx += imp * kb * nx; b.vy += imp * kb * ny;
  return rel;
}
/** Sunek: (dx, dy) z dolžino 0–1 = moč, power = množitelj hitrosti. Vrne true, če je bil dovoljen. */
export function shove(w, id, dx, dy, power = 1) {
  const m = w.mugs[id], l = Math.hypot(dx, dy);
  if (!m.alive || m.cool > 0 || w.t < 0 || l < 0.05) return false;
  const k = VMAX * power * Math.min(1, l) / l;
  m.vx = m.vx * 0.3 + dx * k; m.vy = m.vy * 0.3 + dy * k; m.cool = COOL;
  w.events.push({ type: 'shove', id });
  return true;
}
export const radiusAt = t => (t < 6 ? 1 : Math.max(0.42, 1 - (t - 6) * 0.0205));
export function stepTray(w, dt = DT, radius = null) {
  w.t += dt;
  if (w.t < 0) return;
  w.radius = radius ?? radiusAt(w.t);
  const live = w.mugs.filter(m => m.alive), f = Math.exp(-DRAG * dt);
  for (const m of live) { m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= f; m.vy *= f; m.cool = Math.max(0, m.cool - dt); }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j], rel = bump(a, b);
    if (rel > 0) w.events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
  }
  const fell = live.filter(m => Math.hypot(m.x, m.y) > w.radius + R * 0.25);
  for (const m of fell) { m.alive = false; w.events.push({ type: 'fall', id: m.id }); }
  if (fell.length) w.out.push(fell.map(m => m.id));
}
export const trayDone = w => w.mugs.filter(m => m.alive).length <= 1 || w.t >= TIME;
/** Točke za placesOf: kdor pade kasneje, ima več; ob izteku časa zmaga bližji sredini. */
export function trayScores(w) {
  const s = w.mugs.map(() => 0);
  w.out.forEach((ids, k) => ids.forEach(id => { s[id] = k + 1; }));
  const live = w.mugs.filter(m => m.alive).sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
  live.forEach((m, k) => { s[m.id] = 100 + k; });
  return s;
}
/** Naključje botov: vsak sedež ima svoje, zato vnos človeka drugih ne premakne iz zaporedja. */
export const trayRands = (seed, n) => Array.from({ length: n }, (_, i) => rng(`${seed}:bot:${i}`));
/** Poteze vseh botov v enem koraku; sedež me in sedeže s spretnostjo null vodijo ljudje. */
export const trayBots = (w, skills, rands, me = -1) => skills.forEach((k, i) => { if (i !== me && k != null) botTray(w, i, k, rands[i]); });
/** Bot: na robu se reši proti sredini, sicer sune najbližjega ali tistega ob robu; skill 0–1 = natančnost. */
export function botTray(w, id, skill, rand, dt = DT) {
  const m = w.mugs[id];
  if (!m.alive || w.t < 0) return;
  m.think -= dt;
  if (m.think > 0 || m.cool > 0) return;
  m.think = 0.35 + rand() * (1.7 - skill);
  const sx = m.x + m.vx / DRAG, sy = m.y + m.vy / DRAG, stop = Math.hypot(sx, sy);     // kje bi se ustavil
  const err = (rand() - 0.5) * (1.3 - skill) * 0.9;
  const turned = (x, y, p) => { const a = Math.atan2(y, x) + err; shove(w, id, Math.cos(a) * p, Math.sin(a) * p); };
  if (stop > w.radius * 0.72) { turned(-sx, -sy, Math.min(1, 0.35 + stop * 0.5)); return; }
  const foes = w.mugs.filter(f => f.alive && f.id !== id);
  if (!foes.length) return;
  const f = foes.map(q => ({ q, v: Math.hypot(q.x - m.x, q.y - m.y) - Math.hypot(q.x, q.y) * 0.6 + rand() * 0.4 })).sort((a, b) => a.v - b.v)[0].q;
  const dx = f.x + f.vx * 0.2 - m.x, dy = f.y + f.vy * 0.2 - m.y;
  turned(dx, dy, Math.min(1, 0.4 + Math.hypot(dx, dy) * 0.55));
}

/* --- omrežje: posnetek (6 × int16 na vrček, base64), vmesno stanje in napoved lastnega vrčka --- */
const i16 = v => Math.max(-32768, Math.min(32767, Math.round(v))), PER = 6, POS = 10000, VEL = 5000;
export function packTray(w) {
  const a = new Int16Array(w.mugs.length * PER);
  w.mugs.forEach((m, i) => {
    const rank = w.out.findIndex(ids => ids.includes(m.id)) + 1;                    // kateri po vrsti je padel; 0 = ni padel
    a.set([i16(m.x * POS), i16(m.y * POS), i16(m.vx * VEL), i16(m.vy * VEL), i16(m.cool * 1000), (m.alive ? 1 : 0) | rank << 1], i * PER);
  });
  return btoa(String.fromCharCode(...new Uint8Array(a.buffer)));
}
export function unpackTray(d, t) {
  const a = new Int16Array(Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer), out = [];
  const mugs = Array.from({ length: a.length / PER }, (_, i) => {
    const [x, y, vx, vy, cool, f] = a.subarray(i * PER, i * PER + PER);
    if (f >> 1) (out[(f >> 1) - 1] ??= []).push(i);
    return { id: i, x: x / POS, y: y / POS, vx: vx / VEL, vy: vy / VEL, cool: cool / 1000, alive: !!(f & 1), think: 0 };
  });
  return { t, radius: radiusAt(t), events: [], out: Array.from(out, ids => ids || []), mugs };
}
/** Stanje ob času t med posnetkoma a in b; za zadnjim (b = null) vrčki drsijo naprej največ 0,15 s. */
export function mixTray(a, b, t) {
  const f = b ? Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t))) : 0, d = b ? 0 : (1 - Math.exp(-DRAG * Math.max(0, Math.min(0.15, t - a.t)))) / DRAG;
  const mugs = a.mugs.map((m, i) => { const n = b?.mugs[i]; return !m.alive ? { ...m } : n ? { ...n, alive: n.alive || f < 1, x: m.x + (n.x - m.x) * f, y: m.y + (n.y - m.y) * f } : { ...m, x: m.x + m.vx * d, y: m.y + m.vy * d }; });
  return { t, radius: radiusAt(t), events: [], out: a.out, mugs };
}
/** Moj vrček ob času t: od posnetka naprej z istimi pravili in še nepotrjenimi sunki [{ at, x, y }]. O padcu odloča samo host. */
export function aheadTray(w, id, inputs, t) {
  const c = { t: w.t, radius: 9, events: [], out: [], mugs: w.mugs.map(m => ({ ...m })) }, left = inputs.slice(), end = Math.min(t, w.t + 0.7);
  const fire = () => { while (left.length && left[0].at <= c.t + 1e-6) { const s = left.shift(); c.mugs[id].cool = 0; shove(c, id, s.x, s.y); } };
  for (fire(); end - c.t > 1e-6; fire()) { stepTray(c, Math.min(DT, end - c.t), 9); c.events.length = 0; }
  return c.mugs[id];
}
/** Igralec je izpadel: vrček izgine brez mesta med padlimi. */
export function removeMug(w, id) { const m = w.mugs[id]; if (m.alive) { m.alive = false; w.events.push({ type: 'fall', id }); } }
