/* ALUMINIJADA — vozila.js: vozili, ki ju igralec vodi (Viličar po tleh, Dron po zraku) — gibanje iz maske tipk, trki, mine, zid in razstrelitev.
   Vožnja je trajno dejanje s.dej = { k: orožje, t: še toliko korakov, n: narejenih, v: vozilo, zk: zadnje tipke, brez: pilot je zadet, poci: tuj pok ga je sprožil };
   voziKorak je brez stanja tekme, zato ga boti uporabijo za preizkus poti. */
import { orozje } from '../data/weapons.js';
import { B } from '../data/balance.js';
import { at, ray } from './terrain.js';
import { moveUnit, free, LEVO, DESNO, SKOK, GOR, DOL, MID, BODY_H } from './unit.js';
import { bodyDist, explode } from './shots.js';
import { hitItem, itemDist } from './items.js';
import { prestrezi } from './zid.js';
import { afterFire, alive } from './turn.js';

const DT = 1 / 60, POSEVNO = 0.70710678;
/** Dron: polovica širine in višine; višina začetka nad glavo pilota. */
const RX = 6, RY = 3, NAD = 24;
/** Drugi pritisk šteje šele po toliko korakih, da en sam pritisk ne začne in raznese. */
export const ZAMIK_POKA = 12;

/** Novo vozilo ob kovinarju u ali null, če zanj ni prostora. */
export function novoVozilo(env, w, u) {
  const o = { vx: 0, vy: 0, dir: u.dir };
  if (w.voz.leti) {
    const h = ray(env.T, u.x, u.y - MID, u.x, u.y - BODY_H - NAD - RY), y = h ? h.y + RY + 1 : u.y - BODY_H - NAD;
    return u.y - BODY_H - y < 6 ? null : { x: u.x, y, ...o };
  }
  let x = u.x, y = u.y; for (const n of [0, 1, 2, 3, 4]) if (free(env.T, u.x + u.dir * 12, u.y - n)) { x = u.x + u.dir * 12; y = u.y - n; break; }
  return { id: -1, x, y, ...o, a: 0, dmg: 0, m: 'tla', from: y, j: 0, skok: 0, climb: 0, turn: 0, hooks: 0, rope: null, px: 0, py: 0, hod: w.voz.v, skv: w.voz.skok };
}
/** Točka, okoli katere vozilo poči in po kateri se merijo trki. */
export const sredina = v => (v.hod ? [v.x, v.y - 8] : [v.x, v.y]);

/** En korak vozila. env = { T, W, units, items, zidovi, water }. Vrne null ali { k: 'dotik' | 'voda' | 'zid', x, y }; skoci pove, ali je viličar odskočil. */
export function voziKorak(env, w, v, k, press) {
  const [x0, y0] = sredina(v);
  if (w.voz.leti) {
    let sx = (k & DESNO ? 1 : 0) - (k & LEVO ? 1 : 0), sy = (k & DOL ? 1 : 0) - (k & (GOR | SKOK) ? 1 : 0); if (sx && sy) { sx *= POSEVNO; sy *= POSEVNO; }
    if (sx) v.dir = sx > 0 ? 1 : -1;
    v.vx += (sx * w.voz.v - v.vx) * 0.2; v.vy += (sy * w.voz.v - v.vy) * 0.2;
    v.x = Math.max(8, Math.min(env.W - 8, v.x + v.vx * DT)); v.y = Math.max(-30, v.y + v.vy * DT);
  } else {
    const ev = []; if (press & GOR) press |= SKOK;
    moveUnit(env, v, k, press, ev); v.dmg = 0; if (ev.some(e => e.e === 'skok')) v.skoci = 1;
  }
  const [x, y] = sredina(v);
  if (env.zidovi?.length) { const z = prestrezi(env.zidovi, x0, y0, x, y); if (z) return { k: 'zid', x: z.x, y: z.y }; }
  if (v.y - (w.voz.leti ? 0 : 9) > env.water) return { k: 'voda', x, y: env.water };
  if (!w.voz.leti) return null;
  for (const [i, j] of [[0, 0], [RX, 0], [-RX, 0], [0, RY], [0, -RY], [RX, RY], [-RX, RY]]) if (at(env.T, x + i, y + j)) return { k: 'dotik', x, y };
  for (const u of env.units) if (u.m !== 'ven' && bodyDist(u, x, y) < 5) return { k: 'dotik', x, y };
  for (const i of env.items) if (itemDist(i, x, y) < 4) return { k: 'dotik', x, y };
  return null;
}

/** Začetek vožnje; vrne razlog zavrnitve ali ''. */
export function zacniVoznjo(s, u, w, ev) {
  const v = novoVozilo(s, w, u); if (!v) return 'nad glavo ni prostora';
  s.dej = { k: w.id, t: w.voz.t * 60, n: 0, v, zk: 0, brez: 0, poci: 0, ...(s.kava ? { sib: 1 } : {}) };
  ev.push({ e: 'uporaba', u: u.id, w: w.id, x: v.x, y: v.y });
  return '';
}
/** Vožnje je konec; poc = z eksplozijo. */
function konec(s, poc, ev) {
  const d = s.dej, w = orozje(d, d.k), [x, y] = sredina(d.v); s.dej = null;
  if (poc) explode(s, x, y, w, ev);
  ev.push({ e: 'dejanjekonec', u: s.active, w: w.id, x, y }); afterFire(s, w);
}
/** Ukaz med vožnjo: ogenj raznese; konec (preskok poteze, prevzem) raznese samo, če je pilot na varnem, sicer vozilo ugasne. */
export function ukazVozila(s, u, c, ev) {
  const d = s.dej; if (d.brez || !['ogenj', 'konec'].includes(c.k)) return;
  if (c.k === 'ogenj') { if (d.n >= ZAMIK_POKA) konec(s, true, ev); return; }
  const w = orozje(d, d.k), [x, y] = sredina(d.v); konec(s, !s.units.some(q => q.m !== 'ven' && s.teams[q.team].stran === s.teams[u.team].stran && bodyDist(q, x, y) < w.reach), ev);
}
/** En korak vožnje v tekmi. Zadet pilot izgubi krmilo: vozilo pelje z zadnjimi tipkami do konca časa. */
export function korakVozila(s, u, k, press, ev) {
  const d = s.dej, w = orozje(d, d.k), v = d.v;
  if (!alive(u) || u.dmg > 0) d.brez = 1;
  if (d.brez) { k = d.zk & ~SKOK; press = 0; } else d.zk = k;
  if (d.poci) { konec(s, true, ev); return; }
  d.n++; d.t--; v.skoci = 0;
  const r = voziKorak(s, w, v, k, press);
  if (v.skoci) ev.push({ e: 'vozskok', x: v.x, y: v.y });
  if (r?.k === 'voda') { ev.push({ e: 'pljusk', w: w.id, x: r.x, y: r.y }); konec(s, false, ev); return; }
  if (r?.k === 'zid') { ev.push({ e: 'zidzadet', w: w.id, x: r.x, y: r.y }); konec(s, false, ev); return; }
  if (!w.voz.leti) { const [x, y] = sredina(v); for (const i of s.items) if (i.k === 'mina' && i.t < 0 && itemDist(i, x, y) < B.mineNear) hitItem(s, i, ev); }
  if (r || d.t <= 0) konec(s, true, ev);
}
