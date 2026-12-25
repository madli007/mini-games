/* ALUMINIJADA — items.js: predmeti na karti — zaboji (padalo, pobiranje), mine (bližina, 3 s) in sodi; padanje in odziv na zadetek.
   Predmet: { id, k: 'zaboj' | 'mina' | 'sod', x, y (spodnji rob), vx, vy, mir, pad: padalo, t: korakov do poka ali −1, v?: vrsta zaboja, w?, n? }. */
import { B } from '../data/balance.js';
import { VRSTE_ZABOJEV, WEAPON, ZABOJI } from '../data/weapons.js';
import { at, normal } from './terrain.js';
import { int } from './rng.js';
import { najHp } from './unit.js';
import { smePobrati, vrniZaboj } from './misija.js';

const DT = 1 / 60;
export const VIS = 12;                 // višina predmeta
/** Je točka v predmetu? */
export const inItem = (i, x, y, r = 6) => x > i.x - r && x < i.x + r && y > i.y - VIS && y < i.y + 1;
/** Razdalja od točke do najbližje točke predmeta. */
export function itemDist(i, x, y) { const dx = Math.max(Math.abs(x - i.x) - 5, 0), dy = Math.max(i.y - VIS - y, 0, y - i.y); return Math.sqrt(dx * dx + dy * dy); }
export function addItem(s, k, x, y, o = {}) { const i = { id: s.nid++, k, x, y, vx: 0, vy: 0, mir: 0, pad: 0, t: -1, ...o }; s.items.push(i); return i; }

const pick = (s, list, w) => { let n = int(s, 1, list.reduce((a, q) => a + q[w], 0)); for (const q of list) if ((n -= q[w]) <= 0) return q; return list[0]; };
/** Vsa tla v stolpcu x od zgoraj navzdol: [spodnji rob stropa ali 0, vrh tal]. */
function etaze(T, x) { const out = []; let y = 0; for (;;) { while (y < T.H && at(T, x, y)) y++; const nad = y; while (y < T.H && !at(T, x, y)) y++; if (y >= T.H) return out; out.push([nad, y]); } }
/** Nov zaboj s padalom nad naključnimi tlemi; vrne false, če ni primernega mesta. */
export function dropCrate(s, ev) {
  for (let q = 0; q < 24; q++) {
    const x = int(s, 40, s.W - 40);
    // v jami se tla iščejo pod stropom
    const strop = v => { let y = 0; while (y < s.H && at(s.T, v, y)) y++; return y; }, top = v => { let y = strop(v); while (y < s.H && !at(s.T, v, y)) y++; return y; }, izb = s.karta?.nadstropja ? etaze(s.T, x) : null;
    if (izb && !izb.length) continue;
    // na karti z nadstropji je etaža naključna, drugje so to prva tla pod nebom ali stropom
    const [nad, y] = izb ? izb[int(s, 0, izb.length - 1)] : [strop(x), top(x)], ravno = v => (izb ? etaze(s.T, v).some(q => Math.abs(q[1] - y) <= 9) : Math.abs(top(v) - y) <= 9);
    if ((nad && y - nad < 50) || !ravno(x - 9) || !ravno(x + 9) || y < 30 || y > s.water - 30 || s.items.some(i => Math.abs(i.x - x) < 30 && !(izb && Math.abs(i.y - y) > 40)) || s.units.some(u => u.m !== 'ven' && Math.abs(u.x - x) < 26 && !(izb && Math.abs(u.y - y) > 40))) continue;
    const v = pick(s, VRSTE_ZABOJEV, 1)[0], c = ZABOJI[v] ? pick(s, ZABOJI[v], 2) : null;
    const i = addItem(s, 'zaboj', x, Math.max(nad ? nad + 16 : -10, y - 130), { pad: 1, v, ...(c ? { w: c[0], n: c[1] } : {}) });
    ev.push({ e: 'zaboj', i: i.id, x, y: i.y, v });
    return true;
  }
  return false;
}

/** Zadetek z orožjem ali eksplozijo: sod poči, mina se sproži, zaboj se uniči. */
export function hitItem(s, i, ev) {
  if (i.cilj) return;                                    // posebnega zaboja misije se ne da uničiti
  if (i.k === 'sod') { if (i.t < 0) i.t = 5; }
  else if (i.k === 'mina') { if (i.t < 0) { i.t = Math.round(B.mineT * 60); ev.push({ e: 'mina', i: i.id, x: i.x, y: i.y }); } }
  else if (!i.off) { i.off = 1; ev.push({ e: 'razbit', x: i.x, y: i.y, v: i.v }); }
}

function move(s, i) {
  const T = s.T;
  if (i.mir) {
    if (at(T, i.x, i.y + 1) || at(T, i.x - 3, i.y + 1) || at(T, i.x + 3, i.y + 1)) return;
    i.mir = 0;
  }
  i.vy += B.g * DT;
  if (i.pad) { i.vy = Math.min(i.vy, B.crateV); i.vx = 0; }
  const dx = i.vx * DT, dy = i.vy * DT, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let q = 0; q < n; q++) {
    const nx = i.x + dx / n, ny = i.y + dy / n;
    if (!at(T, nx, ny)) { i.x = nx; i.y = ny; continue; }
    i.pad = 0;
    let [a, b] = normal(T, nx, ny, 5); if (!a && !b) b = -1;
    const vn = i.vx * a + i.vy * b;
    if (vn < 0) { const e = vn < -60 ? 0.3 : 0, f = b < -0.5 ? 0.7 : 0.98, tx = i.vx - vn * a, ty = i.vy - vn * b; i.vx = tx * f - vn * e * a; i.vy = ty * f - vn * e * b; }
    if (b < -0.5 && i.vx * i.vx + i.vy * i.vy < 24 * 24) { i.mir = 1; i.vx = i.vy = 0; }
    break;
  }
}
function collect(s, u, i, ev) {
  const t = s.teams[u.team], e = { e: 'poberi', u: u.id, v: i.v, x: i.x, y: i.y };
  i.off = 1;
  if (i.cilj) { s.misija.st.pob++; ev.push(e); return; }
  if (i.v === 'malica') { const n = Math.max(0, Math.min(B.crateHp, najHp(s, u) - u.hp)); u.hp += n; e.n = n; if (u.vir) { u.vir = null; e.zdrav = 1; } }
  else { if (t.ammo[i.w] >= 0) t.ammo[i.w] += i.n; e.w = i.w; e.n = i.n; }
  t.st.zab++;
  ev.push(e);
}
/** En korak vseh predmetov. dist(u, x, y) je razdalja do kovinarja. Vrne predmete, ki so počili. */
export function stepItems(s, dist, ev) {
  const boom = [];
  for (const i of s.items) {
    if (i.off) continue;
    move(s, i);
    if (i.cilj && (i.y > s.water + 5 || i.x < -300 || i.x > s.W + 300)) { vrniZaboj(s, i, ev); continue; }
    if (i.y > s.water + 5) { i.off = 1; ev.push({ e: 'pljusk', w: i.k, x: i.x, y: s.water }); continue; }
    if (i.x < -300 || i.x > s.W + 300) { i.off = 1; continue; }
    if (i.k === 'zaboj') { const u = s.units.find(q => q.m !== 'ven' && (!s.misija || smePobrati(s, q, i)) && dist(q, i.x, i.y - 6) <= B.crateTouch); if (u) collect(s, u, i, ev); }
    else if (i.k === 'mina' && i.t < 0 && s.units.some(q => q.m !== 'ven' && dist(q, i.x, i.y - 3) < B.mineNear)) hitItem(s, i, ev);
    if (i.t > 0 && --i.t === 0) { i.off = 1; boom.push([i.x, i.y - 4, WEAPON[i.k]]); }
  }
  if (s.items.some(i => i.off)) s.items = s.items.filter(i => !i.off);
  return boom;
}
export const itemsCalm = s => s.items.every(i => i.mir && i.t < 0);
