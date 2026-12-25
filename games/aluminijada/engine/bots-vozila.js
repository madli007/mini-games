/* ALUMINIJADA — bots-vozila.js: kako bot načrtuje orožja faze 10 — vožnja viličarja, pot drona med ovirami, omara in izbris z neba ter vrednost virusa, posodobitve in kopije.
   Vožnjo preizkusi z istim korakom kot igra (voziKorak); rezultat je seznam mask tipk { v: vrednost, vozi: [maske] }. Vse funkcije dobijo bota (Mislec) kot b. */
import { B } from '../data/balance.js';
import { at, JEKLO } from './terrain.js';
import { bodyDist } from './shots.js';
import { itemDist } from './items.js';
import { sideOf, alive } from './turn.js';
import { naZaru } from './zar.js';
import { novoVozilo, sredina, voziKorak } from './vozila.js';
import { DESNO, DOL, GOR, LEVO, SKOK } from './unit.js';

const tuj = (b, q) => sideOf(b.s, q) !== b.my;
/** Koliko krogov bo okuženi še izgubljal točke: največ štiri, manj, če ima blizu malico. */
export function vrednostVirusa(b, q) {
  const n = Math.min(q.hp, 8 * (b.s.items.some(i => i.k === 'zaboj' && i.v === 'malica' && Math.abs(i.x - q.x) + Math.abs(i.y - q.y) < 160) ? 2 : 4));
  return n * 0.8 + (q.hp <= n ? 12 : 0);
}
/** Koliko škodi, če kovinar eno potezo ne more s svojega mesta. */
export function vrednostPosodobitve(b, q) { const r = b.rob.get(q.id) || [0, 0]; return 19 + (r[0] + r[1]) * 12 + (naZaru(b.s, q) ? 14 : 0) + (b.nevarno && b.s.water - q.y < 60 ? 25 : 0); }

/** DROP TABLE: kdo ostane brez tal in kaj je spodaj. */
export function izbris(b, env, w, x) {
  let v = 0;
  for (const q of env.units) {
    if (Math.abs(q.x - x) > w.pas / 2 - 5) continue;
    let y = Math.round(q.y); while (y < env.water && ![-4, 0, 4].some(i => at(env.T, q.x + i, y + 1) === JEKLO)) y += 3;
    const voda = y >= env.water, n = voda ? q.hp : Math.max(0, Math.min(45, (y - q.y - 90) * 0.25));
    v += tuj(b, q) ? n * b.z.skoda + (voda ? 40 : 0) : -n * (q === env.me ? b.z.jaz : 1.4) - (voda ? 90 : 0);
  }
  return v;
}
/** Mainframe: do tri eksplozije ena pod drugo, šteje največja škoda. */
export function omara(b, env, w, x) {
  const dobil = new Map(); let y = 0;
  for (let i = 0; i < w.prebija; i++) {
    while (y < env.water && !at(env.T, x, y) && !env.units.some(q => i === 0 && Math.abs(q.x - x) < 6 && y >= q.y - 22 && y < q.y)) y += 2;
    if (y >= env.water) break;
    for (const q of env.units) { const d = bodyDist(q, x, y); if (d < w.reach) dobil.set(q, Math.max(dobil.get(q) || 0, d <= 6 ? w.dmg : w.dmg * (1 - d / w.reach))); }
    if ([-4, 0, 4].some(j => at(env.T, x + j, y + 3) === JEKLO)) break;
    y += w.crater;
  }
  let v = 0; for (const [q, n0] of dobil) { const n = Math.min(q.hp, n0 * (q.fol ? 0.5 : 1)); v += tuj(b, q) ? n * b.z.skoda + (n >= q.hp ? 28 : 0) + (b.rob.get(q.id) || [0, 0])[q.x >= x ? 1 : 0] * 20 : -n * (q === env.me ? b.z.jaz : 1.4) - (n >= q.hp ? 70 : 0); }
  return v;
}

const okoljeVozila = (b, env) => ({ T: env.T, W: b.s.W, H: b.s.H, water: env.water, wind: 0, units: env.units, items: env.items, zidovi: env.zidovi });
/** Viličar: v vsako smer do konca časa, čez ovire in luknje skoči; na vsakih 20 korakov presodi, kaj bi naredil pok. */
export function* voznja(b, env, w) {
  const o = okoljeVozila(b, env), out = [];
  for (const d of [1, -1]) {
    const me = { ...env.me, dir: d }, v = novoVozilo(o, w, me); if (!v) continue;
    const kk = d > 0 ? DESNO : LEVO, vozi = []; let best = null, stoji = 0, prej = v.x, k0 = 0, r = voziKorak(o, w, v, 0, 0);
    for (let i = 1; i < w.voz.t * 60 - 2 && !r; i++) {
      let k = kk; const tla = v.m === 'tla';
      if (tla) { stoji = Math.abs(v.x - prej) < 0.6 ? stoji + 1 : 0; let y = v.y; const x = v.x + d * 16; if (stoji > 3) k |= SKOK; else { while (y < o.water && !at(o.T, x, y)) y += 4; if (y >= o.water - 2) k |= SKOK; } }
      if (stoji > 90) break;
      if (k0 & SKOK) k &= ~SKOK;
      prej = v.x; r = voziKorak(o, w, v, k, k & ~k0); k0 = k; vozi.push(k);
      if (r) break;
      const [x, y] = sredina(v), mina = o.items.some(q => q.k === 'mina' && itemDist(q, x, y) < B.mineNear);
      if (i % 10 === 0 || mina) { const n = b.pok(env, x, y, w); if (i > 12 && (!best || n > best.v)) best = { v: n, vozi: vozi.slice() }; }
      if (mina) break;
      if (i % 40 === 0) yield;
    }
    if (best) out.push({ ...best, a: d > 0 ? 0 : 512 });
  }
  return out;
}

const C = 16;
/** Dron: iskanje poti v širino po mreži 16 enot, nato kopija drona po njej do nasprotnika. Brez poti ni kandidata. */
export function* let_(b, env, w) {
  const o = okoljeVozila(b, env), v0 = novoVozilo(o, w, env.me); if (!v0) return [];
  const W = Math.ceil(o.W / C), vis = 4, H = Math.ceil(o.water / C) + vis, id = (i, j) => (j + vis) * W + i, od = new Int32Array(W * H).fill(-1), prosta = new Int8Array(W * H).fill(-1), naj = Math.floor(w.voz.v * (w.voz.t - 0.6) / C);
  const prost = (i, j) => {
    if (i < 1 || i >= W - 1 || j < -vis || j * C + 8 > o.water - 14) return false;
    const n = id(i, j); if (prosta[n] >= 0) return prosta[n] === 1;
    const x = i * C + 8, y = j * C + 8; let ok = true;
    for (const p of [-10, 0, 10]) for (const q of [-9, 0, 9]) if (ok && at(o.T, x + p, y + q)) ok = false;
    if (ok) for (const u of o.units) if (bodyDist(u, x, y) < 9) { ok = false; break; }
    if (ok) for (const q of o.items) if (itemDist(q, x, y) < 12) { ok = false; break; }
    prosta[n] = ok ? 1 : 0; return ok;
  };
  const i0 = Math.floor(v0.x / C), j0 = Math.floor(v0.y / C), vrsta = [[i0, j0, 0]]; od[id(i0, j0)] = id(i0, j0);
  let blizu = new Map();                                // nasprotnik → najbližja dosegljiva celica
  for (let n = 0; n < vrsta.length; n++) {
    const [i, j, d] = vrsta[n]; if (n % 60 === 59) yield;
    for (const q of b.sovr) { const r = bodyDist(q, i * C + 8, j * C + 8); if (r < 40) { const z = blizu.get(q.id); if (!z || r + d * 0.5 < z[2]) blizu.set(q.id, [i, j, r + d * 0.5]); } }
    if (d >= naj) continue;
    for (const [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (prost(i + p, j + r) && od[id(i + p, j + r)] < 0 && (!p || !r || (prost(i + p, j) && prost(i, j + r)))) { od[id(i + p, j + r)] = id(i, j); vrsta.push([i + p, j + r, d + 1]); }
  }
  const out = [], cilji = [...blizu].map(([u, z]) => [u, z, b.pok(env, b.s.units[u].x, b.s.units[u].y - 11, w)]).sort((p, q) => q[2] - p[2]).slice(0, 4);
  for (const [u, [i, j]] of cilji) {
    yield; const pot = []; for (let n = id(i, j); ; n = od[n]) { pot.push([(n % W) * C + 8, (Math.floor(n / W) - vis) * C + 8]); if (od[n] === n) break; } pot.reverse(); pot.shift();
    const t = b.s.units[u]; pot.push([t.x, t.y - 11]);
    const v = novoVozilo(o, w, env.me), vozi = []; let r = voziKorak(o, w, v, 0, 0), n = 0;
    for (let q = 1; q < w.voz.t * 60 - 2 && !r; q++) {
      while (n < pot.length - 1 && Math.abs(pot[n][0] - v.x) < 7 && Math.abs(pot[n][1] - v.y) < 7) n++;
      const dx = pot[n][0] - v.x, dy = pot[n][1] - v.y, ax = Math.abs(dx), ay = Math.abs(dy), k = (ax > 2 && ax > ay * 0.41 ? (dx > 0 ? DESNO : LEVO) : 0) | (ay > 2 && ay > ax * 0.41 ? (dy > 0 ? DOL : GOR) : 0);
      r = voziKorak(o, w, v, k, 0); vozi.push(k); if (q % 90 === 0) yield;
    }
    if (r?.k === 'dotik' && bodyDist(t, r.x, r.y) < w.reach * 0.6) out.push({ v: b.pok(env, r.x, r.y, w), vozi, a: env.me.dir > 0 ? 0 : 512, tarca: u });
  }
  return out;
}
/** Kje in ali sploh shraniti kopijo: v prvih treh krogih na varnem mestu ali ranjen; vrne { m, v } ali null. */
export function kopija(b, mesta) {
  const { s, u } = b; if (u.kop || !alive(u)) return null;
  const v = u.hp < 50 ? 16 + (50 - u.hp) * 0.3 : s.round <= 3 ? 10 : 0; if (!v) return null;
  const visina = m => { const r = b.robVoda(m); return Math.min(s.water - m.y, 300) * 0.05 - r * 6 - m.n * 0.004; }, m = mesta.filter(q => !q.vrv && !q.pad).reduce((p, q) => (visina(q) > visina(p) ? q : p));
  return s.water - m.y > 70 && b.robVoda(m) < 1 ? { m, v } : null;
}
