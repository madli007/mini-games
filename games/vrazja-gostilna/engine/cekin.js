/* VRAŽJA GOSTILNA — engine/cekin.js: fizika mini igre »Cekin na tarčo« (trije valovi, vsak zadrsa svoj cekin proti sredini okrogle mize), točke, boti in posnetki. Polmer mize = 1. */
import { rng } from '../../../shared/util.js';

export const DT = 1 / 120, WAVES = 3, R = 0.06, HOME = 0.88, RINGS = [[0.13, 5], [0.27, 3], [0.42, 1]];
/** Sekunde: čas za met, pribitek za poteg na poti po omrežju, najdaljše umirjanje, premor pred naslednjim valom. */
export const THROW = 5, GRACE = 0.3, SETTLE = 2.6, REST = 0.5, TIME = WAVES * (THROW + GRACE + SETTLE + REST);
/** Pojemek in najdaljši met (poln poteg): pot je sorazmerna s potegom. */
const DECEL = 1.7, FAR = 2, BOUNCE = 0.85;
/** st: 0 = čaka na met, 1 = na mizi, 2 = ni ga (padel, ni vržen ali igralca ni). */
const WAIT = 0, ON = 1, GONE = 2;

const turnOf = seed => rng(`${seed}:cekin`)() * Math.PI * 2;
/** Cekini so v seznamu po valovih: val · n + sedež. Mesto meta se z vsakim valom malo zavrti. */
function coinsOf(n, seed) {
  const turn = turnOf(seed);
  return Array.from({ length: WAVES * n }, (_, j) => { const id = j % n, k = Math.floor(j / n), a = turn + (id + k / 3) * 2 * Math.PI / n; return { id, k, x: Math.cos(a) * HOME, y: Math.sin(a) * HOME, vx: 0, vy: 0, st: WAIT, cool: 1, alive: true, think: 0 }; });
}
/** wave = val, at = kdaj se je odprl, open = ali se še meče. */
export function createCekin(n, seed, start = 0) {
  return { n, t: -start, wave: 0, at: 0, open: true, over: false, shutAt: 0, hitAt: -1, coins: coinsOf(n, seed).map(c => ({ ...c, cool: c.k ? 1 : 0 })), events: [] };
}
export const now = w => w.coins.slice(w.wave * w.n, (w.wave + 1) * w.n);
const launch = (c, dx, dy) => { const l = Math.hypot(dx, dy), p = Math.min(1, l), v = Math.sqrt(2 * DECEL * FAR * p); c.vx = dx / l * v; c.vy = dy / l * v; c.st = ON; c.cool = 1; };
/** true = vržen, false = ni dovoljeno, null = val se še ni odprl. */
export function toss(w, i, dx, dy) {
  const c = now(w)[i];
  if (!c.alive || w.over || w.t < 0 || Math.hypot(dx, dy) < 0.05) return false;
  if (!w.open) return null;
  if (c.st !== WAIT) return false;
  launch(c, dx, dy);
  return true;
}
/** Drsenje in trki; edge = false pri napovedi, ker o padcu odloča samo host. Vrne moč najmočnejšega trka. */
function slide(coins, dt, edge = true) {
  const on = coins.filter(c => c.st === ON);
  let hit = 0;
  for (const c of on) {
    const v = Math.hypot(c.vx, c.vy);
    if (!v) continue;
    const k = Math.max(0, v - DECEL * dt) / v;
    c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= k; c.vy *= k;
  }
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
    const a = on[i], b = on[j], dx = b.x - a.x, dy = b.y - a.y;
    if (dx * dx + dy * dy >= 4 * R * R) continue;
    const d = Math.hypot(dx, dy) || 1e-6, nx = dx / d, ny = dy / d, push = (R * 2 - d) / 2, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    if (rel <= 0) continue;
    const imp = rel * (1 + BOUNCE) / 2;
    a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    hit = Math.max(hit, rel);
  }
  if (edge) for (const c of on) if (Math.hypot(c.x, c.y) > 1) { c.st = GONE; c.vx = c.vy = 0; }
  return hit;
}
export function stepCekin(w, dt = DT) {
  w.t += dt;
  if (w.t < 0 || w.over) return;
  const hit = slide(w.coins, dt), mine = now(w);
  if (hit > 0.15 && w.t - w.hitAt > 0.1) { w.hitAt = w.t; w.events.push({ type: 'trk', power: hit }); }       // redko, da posnetek ostane majhen
  if (w.open) {
    if (w.t - w.at < THROW + GRACE && mine.some(c => c.st === WAIT)) return;
    for (const c of mine) { if (c.st === WAIT) c.st = GONE; c.cool = 1; }
    w.open = false; w.shutAt = w.t;
    return;
  }
  const e = w.t - w.shutAt;
  if (e >= SETTLE) w.coins.forEach(c => { c.vx = c.vy = 0; });
  if (w.coins.some(c => c.st === ON && (c.vx || c.vy))) { w.still = null; return; }
  w.still ??= w.t;
  if (w.t - w.still < REST) return;
  if (w.wave === WAVES - 1) { w.over = true; return; }
  w.wave++; w.at = w.t; w.open = true; w.still = null;
  for (const c of now(w)) if (c.alive) c.cool = 0;
}
export const cekinDone = w => w.over || w.t >= TIME;
export const coinPoints = c => (c.st === ON ? RINGS.find(([r]) => Math.hypot(c.x, c.y) <= r)?.[1] || 0 : 0);
/** Točke sedežev; decimalka je bližina najboljšega cekina, ki odloči ob izenačenju. */
export function cekinScores(w) {
  return Array.from({ length: w.n }, (_, i) => {
    const l = w.coins.filter(c => c.id === i && c.st === ON);
    return l.reduce((s, c) => s + coinPoints(c), 0) + (l.length ? Math.round(90 * Math.max(0, 1 - Math.min(...l.map(c => Math.hypot(c.x, c.y))))) / 100 : 0);
  });
}
/** Igralec je izpadel: cekinov ne meče več, že vrženi ostanejo na mizi. */
export function removeCoin(w, i) { for (const c of w.coins) if (c.id === i) { c.alive = false; c.cool = 1; if (c.st === WAIT) c.st = GONE; } }

/* --- boti --- */
export const cekinRands = (seed, n) => Array.from({ length: n }, (_, i) => rng(`${seed}:bot:${i}`));
export const cekinBots = (w, skills, rands) => skills.forEach((k, i) => { if (k != null) botCekin(w, i, k, rands[i]); });
/** Bot počaka in cilja sredino; skill 0–1 = natančnost smeri in moči; go(w, i, x, y) izvede met. */
export function botCekin(w, i, skill, rand, dt = DT, go = toss) {
  const c = now(w)[i];
  if (!c.alive || w.t < 0 || c.cool > 0) return;
  c.think ||= 0.6 + rand() * 2.6;
  c.think -= dt;
  if (c.think > 0) return;
  c.think = 0;
  const bell = () => rand() + rand() + rand() - 1.5, a = Math.atan2(-c.y, -c.x) + bell() * (1.15 - skill) * 0.32, p = HOME / FAR * (1 + bell() * (1.15 - skill) * 0.55);
  go(w, i, Math.cos(a) * p, Math.sin(a) * p);
}

/* --- omrežje: posnetek (3 B glave, 3 B na star cekin, 7 B na cekin tega vala, base64), vmesno stanje in napoved lastnega cekina --- */
const SPAN = 1.1, FAST = 3, Q = 4094, NONE = 4095, q = (v, m) => Math.max(0, Math.min(Q, Math.round((v + m) / (2 * m) * Q))), u = (v, m) => v / Q * 2 * m - m;
const put = (a, x, y) => a.push(x >> 4, (x & 15) << 4 | y >> 8, y & 255), get = (a, k) => [a[k] << 4 | a[k + 1] >> 4, (a[k + 1] & 15) << 8 | a[k + 2]];
export function packCekin(w) {
  const ms = Math.max(0, Math.min(65535, Math.round((w.t - w.at) * 1000))), a = [w.wave | (w.open ? 4 : 0) | (w.over ? 8 : 0), ms >> 8, ms & 255];
  w.coins.forEach(c => {
    if (c.k > w.wave) return;
    if (c.k < w.wave) { if (c.st === ON) put(a, q(c.x, SPAN), q(c.y, SPAN)); else put(a, NONE, NONE); return; }
    put(a, q(c.x, SPAN), q(c.y, SPAN)); put(a, q(c.vx, FAST), q(c.vy, FAST)); a.push(c.st | (c.alive ? 4 : 0) | (c.cool ? 8 : 0));
  });
  return btoa(String.fromCharCode(...a));
}
export function unpackCekin(d, t, { seed }) {
  const a = Uint8Array.from(atob(d), c => c.charCodeAt(0)), wave = a[0] & 3, n = (a.length - 3) / (wave * 3 + 7), coins = coinsOf(n, seed);
  let k = 3;
  for (const c of coins) {
    if (c.k > wave) continue;
    const [x, y] = get(a, k);
    k += 3;
    if (x === NONE) { c.st = GONE; continue; }
    c.st = ON;
    if (c.k < wave) { c.x = u(x, SPAN); c.y = u(y, SPAN); continue; }
    const [vx, vy] = get(a, k), f = a[k + 3];
    k += 4;
    c.st = f & 3; c.alive = !!(f & 4); c.cool = f & 8 ? 1 : 0;
    if (c.st !== WAIT) { c.x = u(x, SPAN); c.y = u(y, SPAN); }
    if (c.st === ON) { c.vx = calm(u(vx, FAST)); c.vy = calm(u(vy, FAST)); }
  }
  return { n, t, wave, at: t - (a[1] << 8 | a[2]) / 1000, open: !!(a[0] & 4), over: !!(a[0] & 8), coins, events: [] };
}
/** Zaokroževanje mirujočega cekina ne sme premikati. */
const calm = v => (Math.abs(v) < 0.002 ? 0 : v);
/** Stanje ob času t med posnetkoma a in b; za zadnjim (b = null) ostane, kjer je. */
export function mixCekin(a, b, t) {
  const f = b ? Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t))) : 0, to = b || a;
  return { ...to, t, events: [], coins: a.coins.map((c, j) => { const e = to.coins[j]; return c.st === GONE || e.st === WAIT ? { ...e } : { ...e, st: e.st === GONE && f < 1 ? c.st : e.st, x: c.x + (e.x - c.x) * f, y: c.y + (e.y - c.y) * f }; }) };
}
/** Moj cekin ob času t: od posnetka naprej z istimi pravili in še nepotrjenim metom [{ at, x, y }]. O padcu in valovih odloča samo host. */
export function aheadCekin(w, id, inputs, t) {
  const coins = w.coins.map(c => ({ ...c })), me = coins[w.wave * w.n + id], left = inputs.slice(), end = Math.min(t, w.t + 0.7);
  let at = w.t;
  const fire = () => { while (left.length && left[0].at <= at + 1e-6) { const s = left.shift(); if (me.st === WAIT && me.cool === 0) launch(me, s.x, s.y); } };
  for (fire(); end - at > 1e-6; fire()) { const dt = Math.min(DT, end - at); at += dt; slide(coins, dt, false); }
  return me;
}
