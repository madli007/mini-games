/* VRAŽJA GOSTILNA — engine/sodi.js: fizika mini igre »Kotaljenje sodov« (vodilni z vrha hodnika kotali sode, 2–7 gostov se umika), boti in posnetki. Hodnik: x −W…W, y −1 (vrh) … 1 (dno). */
import { rng } from '../../../shared/util.js';
import { DRAG, DT, bump } from './tray.js';

export { DT };
export const W = 0.8, TIME = 30, AFTER = 20, ROLLER = 1, GUEST = 0, RUN = 0.075, REST = 0.5, WAKE = 1, TOP = -0.42, STAND = -0.9, MOST = 6;
/** Najbolj poševen met (vodoravno na navpično) in hitrost gosta. */
export const TILT = 1.1;
const DASH = 1.3;
/** Po številu gostov: polmer soda, premor med meti (s), navpična hitrost od–do (tools/vrazja-gostilna-sim.mjs --mini). */
export const LEVELS = {
  2: { r: 0.14, cool: 0.75, v: [0.8, 1.6] }, 3: { r: 0.14, cool: 0.69, v: [0.8, 1.6] }, 4: { r: 0.14, cool: 0.67, v: [0.8, 1.6] },
  5: { r: 0.135, cool: 0.625, v: [0.8, 1.6] }, 6: { r: 0.135, cool: 0.6, v: [0.8, 1.6] }, 7: { r: 0.13, cool: 0.575, v: [0.8, 1.6] },
};
const world = (sides, t) => ({ t, sides, boss: sides.indexOf(ROLLER), lv: LEVELS[sides.length - 1], barrels: [], first: null, next: 0, events: [] });
/** first = čas prvega zadetka (od takrat ima vodilni še AFTER sekund), next = številka naslednjega soda. */
export function createSodi(n, seed, start = 0, sides = null) {
  sides ??= Array.from({ length: n }, (_, i) => (i ? GUEST : ROLLER));
  const w = world(sides, -start), r = rng(`${seed}:sodi`), places = r.shuffle(Array.from({ length: n - 1 }, (_, k) => k));
  let k = 0;
  w.figs = sides.map((side, id) => {
    if (side === ROLLER) return { id, side, x: 0, y: STAND, vx: 0, vy: 0, cool: WAKE, alive: true, think: r() * 0.3 };
    const p = places[k++];
    return { id, side, x: (p + 0.5) / (n - 1) * 1.3 - 0.65, y: 0.45 + (p % 2) * 0.25, vx: 0, vy: 0, cool: 0, alive: true, think: r() * 0.3 };
  });
  return w;
}
export const endOf = w => Math.min(TIME, w.first == null ? TIME : w.first + AFTER);
/** Zalet gosta. */
function dash(b, dx, dy) { const k = DASH * Math.min(1, 1 / Math.hypot(dx, dy)); b.vx = b.vx * 0.25 + dx * k; b.vy = b.vy * 0.25 + dy * k; b.cool = REST; }
/** Smer in hitrost soda iz potega: vedno navzdol, največ TILT v stran, daljši poteg je hitrejši. */
export function aimOf(lv, dx, dy) {
  const p = Math.min(1, Math.hypot(dx, dy)), vy = lv.v[0] + (lv.v[1] - lv.v[0]) * p, k = Math.max(-TILT, Math.min(TILT, dx / Math.max(0.05, dy)));
  return { vx: k * vy, vy };
}
/** Poteg igralca i: vodilni zakotali sod, gost skoči. true = uspelo, false = ni dovoljeno, null = še ne more. */
export function pull(w, i, dx, dy) {
  const b = w.figs[i];
  if (!b.alive || w.t < 0 || Math.hypot(dx, dy) < 0.05) return false;
  if (b.cool > 0) return null;
  if (b.side === GUEST) { dash(b, dx, dy); return true; }
  if (w.barrels.length >= MOST) return null;
  w.barrels.push({ id: w.next, x: b.x, y: b.y + 0.04, ...aimOf(w.lv, dx, dy) });
  w.next = (w.next + 1) % 256; b.cool = w.lv.cool;
  w.events.push({ type: 'sod', id: i, x: b.x, y: b.y });
  return true;
}
/** Sod čez dt sekund: enakomerno navzdol, od sten se odbije. */
export function rolled(s, dt, r) {
  const lim = W - r, span = lim * 4;
  let x = (((s.x + s.vx * dt + lim) % span) + span) % span, vx = s.vx;
  if (x > lim * 2) { x = span - x; vx = -vx; }
  return { ...s, x: x - lim, y: s.y + s.vy * dt, vx };
}
function slide(figs, dt) {
  const f = Math.exp(-DRAG * dt), live = figs.filter(b => b.alive && b.side === GUEST);
  for (const b of figs) if (b.alive) b.cool = Math.max(0, b.cool - dt);
  for (const b of live) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= f; b.vy *= f; }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) bump(live[i], live[j], RUN * 2);
  for (const b of live) {
    if (Math.abs(b.x) > W - RUN) { b.x = Math.sign(b.x) * (W - RUN); if (b.vx * b.x > 0) b.vx *= -0.4; }
    const y = Math.max(TOP, Math.min(1 - RUN, b.y));
    if (y !== b.y) { b.y = y; b.vy *= -0.4; }
  }
}
export function stepSodi(w, dt = DT) {
  w.t += dt;
  if (w.t < 0) return;
  slide(w.figs, dt);
  w.barrels = w.barrels.map(s => rolled(s, dt, w.lv.r)).filter(s => s.y < 1 + w.lv.r);
  for (const b of w.figs) if (b.alive && b.side === GUEST && w.barrels.some(s => Math.hypot(s.x - b.x, s.y - b.y) < w.lv.r + RUN)) {
    b.alive = false; w.first ??= w.t;
    w.events.push({ type: 'zadet', id: b.id, x: b.x, y: b.y });
  }
}
const guests = w => w.figs.filter(b => b.side === GUEST), living = w => guests(w).filter(b => b.alive).length;
export const sodiDone = w => !w.figs[w.boss].alive || !living(w) || w.t >= endOf(w);
/** Zmagovalna stran. Nedokončano igro (dvakratni odhod hosta) dobi, kdor je bližje cilju. */
export function sodiWinner(w) {
  if (!w.figs[w.boss].alive) return GUEST;
  if (!living(w)) return ROLLER;
  if (sodiDone(w)) return GUEST;
  return 1 - living(w) / guests(w).length > w.t / endOf(w) ? ROLLER : GUEST;
}
export const sodiScores = w => { const s = sodiWinner(w); return w.figs.map(b => (b.side === s ? 1 : 0)); };
/** Igralec je izpadel iz sobe: lik izgine, ura prvega zadetka se zaradi tega ne sproži. */
export function removeSodi(w, i) { const b = w.figs[i]; if (b.alive) { b.alive = false; w.events.push({ type: 'zadet', id: i, x: b.x, y: b.y }); } }

/* --- boti --- */
export const sodiRands = (seed, n) => Array.from({ length: n }, (_, i) => rng(`${seed}:bot:${i}`));
export const sodiBots = (w, skills, rands) => skills.forEach((k, i) => { if (k != null) botSodi(w, i, k, rands[i]); });
/** Vodilni meri v enega od gostov (tudi z odbojem), gost pretehta 10 smeri in mirovanje ter gre tja, kjer mu sodi najmanj grozijo. skill 0–1 = natančnost in odzivnost; go(w, i, x, y) izvede poteg. */
export function botSodi(w, i, skill, rand, dt = DT, go = pull) {
  const b = w.figs[i];
  if (!b.alive || w.t < 0) return;
  b.think -= dt;
  if (b.think > 0 || b.cool > 0) return;
  if (b.side === ROLLER) {
    b.think = 0.05 + rand() * (0.7 - skill * 0.5);
    const l = guests(w).filter(o => o.alive), o = l[Math.floor(rand() * l.length)];
    if (!o) return;
    const p = 0.35 + rand() * 0.65, vy = w.lv.v[0] + (w.lv.v[1] - w.lv.v[0]) * p, t = (o.y - b.y) / vy, lim = W - w.lv.r, x = o.x + o.vx * Math.min(0.4, t) * 0.6, bank = rand() < 0.25 ? Math.sign(rand() - 0.5) * lim * 2 - x : x;
    const k = Math.max(-TILT, Math.min(TILT, (bank - b.x) / t / vy + (rand() - 0.5) * (1.1 - skill) * 0.5)), n = Math.hypot(k, 1);
    go(w, i, k / n * p, p / n);
    return;
  }
  b.think = 0.08 + rand() * (0.5 - skill * 0.34);
  const reach = DASH / DRAG, blur = (1.1 - skill) * 0.09;
  /** Najmanjša razdalja do sodov v naslednji sekundi, če skočim v smer a (null = ostanem). */
  const risk = a => {
    let v = 9, end = b;
    for (let k = 1; k <= 8; k++) {
      const t = k * 0.12, s = 1 - Math.exp(-DRAG * t), q = { x: b.x + (a == null ? b.vx / DRAG : Math.cos(a) * reach) * s, y: b.y + (a == null ? b.vy / DRAG : Math.sin(a) * reach) * s };
      end = { x: Math.max(RUN - W, Math.min(W - RUN, q.x)), y: Math.max(TOP, Math.min(1 - RUN, q.y)) };
      for (const o of w.barrels) { const z = rolled(o, t, w.lv.r); v = Math.min(v, Math.hypot(z.x - end.x, z.y - end.y) - w.lv.r - RUN); }
    }
    return Math.min(0.22, v + (rand() - 0.5) * blur) * 3 - Math.abs(end.x) * 0.1 - Math.abs(end.y - 0.55) * 0.12;
  };
  let best = risk(null) + 0.06, turn = null;
  for (let k = 0; k < 10; k++) { const a = (k + rand()) * Math.PI / 5, v = risk(a); if (v > best) { best = v; turn = a; } }
  if (turn != null) go(w, i, Math.cos(turn), Math.sin(turn));
}

/* --- omrežje: posnetek (2 B glave, 7 B na lik, 7 B na sod, base64), vmesno stanje in napoved lastnega lika --- */
const Q = 4095, q = (v, m) => Math.max(0, Math.min(Q, Math.round((v + m) / (2 * m) * Q))), u = (v, m) => v / Q * 2 * m - m, SPAN = 1.2, FAST = 3;
const put = (a, x, y) => a.push(x >> 4, (x & 15) << 4 | y >> 8, y & 255), get = (a, k) => [a[k] << 4 | a[k + 1] >> 4, (a[k + 1] & 15) << 8 | a[k + 2]];
export function packSodi(w) {
  const a = [w.first == null ? 255 : Math.min(254, Math.round(w.first * 8)), w.next];
  for (const b of w.figs) { put(a, q(b.x, SPAN), q(b.y, SPAN)); put(a, q(b.vx, FAST), q(b.vy, FAST)); a.push(Math.min(127, Math.ceil(b.cool * 100)) << 1 | (b.alive ? 1 : 0)); }
  for (const s of w.barrels) { put(a, q(s.x, SPAN), q(s.y, SPAN)); put(a, q(s.vx, FAST), q(s.vy, FAST)); a.push(s.id); }
  return btoa(String.fromCharCode(...a));
}
export function unpackSodi(d, t, { sides }) {
  const a = Uint8Array.from(atob(d), c => c.charCodeAt(0)), w = world(sides, t);
  const body = k => { const [x, y] = get(a, k), [vx, vy] = get(a, k + 3); return { x: u(x, SPAN), y: u(y, SPAN), vx: u(vx, FAST), vy: u(vy, FAST) }; };
  w.first = a[0] === 255 ? null : a[0] / 8; w.next = a[1];
  w.figs = sides.map((side, id) => { const f = a[2 + id * 7 + 6]; return { id, side, ...body(2 + id * 7), cool: (f >> 1) / 100, alive: !!(f & 1), think: 0 }; });
  for (let k = 2 + sides.length * 7; k < a.length; k += 7) w.barrels.push({ id: a[k + 6], ...body(k) });
  return w;
}
/** Stanje ob času t med posnetkoma a in b. Sodi se kotalijo enakomerno, zato jih natančno prestavim iz novejšega posnetka. */
export function mixSodi(a, b, t) {
  const f = b ? Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t))) : 0, k = b ? 0 : (1 - Math.exp(-DRAG * Math.max(0, Math.min(0.15, t - a.t)))) / DRAG, to = b || a;
  const figs = a.figs.map((m, i) => { const n = b?.figs[i]; return !m.alive ? { ...m } : n ? { ...n, alive: n.alive || f < 1, x: m.x + (n.x - m.x) * f, y: m.y + (n.y - m.y) * f } : { ...m, x: m.x + m.vx * k, y: m.y + m.vy * k }; });
  return { ...to, t, events: [], figs, barrels: to.barrels.map(s => rolled(s, Math.max(-0.2, Math.min(0.5, t - to.t)), to.lv.r)).filter(s => s.y > STAND) };
}
/** Moj lik ob času t: od posnetka naprej z istimi pravili in še nepotrjenimi potegi [{ at, x, y }]. O zadetkih odloča samo host. */
export function aheadSodi(w, id, inputs, t) {
  const figs = w.figs.map(b => ({ ...b })), me = figs[id], left = inputs.slice(), end = Math.min(t, w.t + 0.7);
  let at = w.t;
  const fire = () => { while (left.length && left[0].at <= at + 1e-6) { const s = left.shift(); if (me.side === ROLLER) me.cool = w.lv.cool; else dash(me, s.x, s.y); } };
  for (fire(); end - at > 1e-6; fire()) { const dt = Math.min(DT, end - at); at += dt; if (at >= 0) slide(figs, dt); }
  return me;
}
