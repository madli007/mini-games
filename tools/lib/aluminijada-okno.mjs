/* ALUMINIJADA — iskanje strelov za dnevni izziv: za eno tarčo poišče strel z oknom ±6 kota in ±4 moči. Let je isti kot v igri (flyShot), zadetek pa se izračuna brez celega motorja, zato je iskanje hitro. */
import { WEAPON } from '../../games/aluminijada/data/weapons.js';
import { bodyDist, damageOf, flyShot, launch } from '../../games/aluminijada/engine/shots.js';
import { activeUnit } from '../../games/aluminijada/engine/turn.js';
import { MID } from '../../games/aluminijada/engine/unit.js';
import { stevec } from '../../games/aluminijada/engine/dnevni.js';
import { step } from '../../games/aluminijada/engine/step.js';

export const KOT = 6, MOC = 4;
/** Zadene ta strel trenutno tarčo? Vrne { da, d } (d = razdalja poka do sredine tarče). */
export function preizkus(s, a, p) {
  const u = activeUnit(s), t = s.teams[u.team], w = WEAPON[t.w], c = s.units.find(v => v.vr === 'tarca' && v.m !== 'ven'), smer = a > 256 && a < 768 ? -1 : 1;
  if (!c) return { da: false, d: null }; const q = launch(s.T, w, { ...u, dir: smer }, a & 1023, p, t.fuse); let r = null;
  for (let i = 0; i < 1300 && !r; i++) r = flyShot(q, s);
  if (!r || r.k === 'ven' || r.k === 'voda') return { da: false, d: null };
  if (w.vrta) { const dno = Math.min(s.water, r.y + w.vrta.g - w.vrta.r), x = Math.round(r.x); let d = 1e9, da = false; for (let y = Math.round(r.y); y <= dno; y += 2) { d = Math.min(d, Math.hypot(c.x - x, c.y - MID - y)); if (bodyDist(c, x, y) <= w.reach) da = true; } return { da, d }; }
  const b = bodyDist(c, r.x, r.y); return { da: b < w.reach && Math.round(damageOf(w, q) * (b <= 6 ? 1 : 1 - b / w.reach)) > 0, d: Math.hypot(c.x - r.x, c.y - MID - r.y) };
}
const OBSEG = { a: [-90, 210], p: [16, 100] };
/** Prvi strel (od sredine proti robu) z zahtevanim oknom, ali null. */
export function najdi(s, { da = KOT, dp = MOC } = {}) {
  const M = new Map(), je = (a, p) => { if (p > 100 || p < 5) return false; const k = a + '/' + p; let v = M.get(k); if (v === undefined) M.set(k, v = preizkus(s, a, p).da); return v; };
  const ka = Math.max(1, da / 2), kp = Math.max(1, dp / 2), I = [0, -da, da, -ka, ka].filter((v, i, t) => t.indexOf(v) === i), J = [0, -dp, dp, -kp, kp].filter((v, i, t) => t.indexOf(v) === i);
  for (const [sp, sa] of [[kp, ka], [1, 1]]) for (let p = OBSEG.p[0]; p <= OBSEG.p[1]; p += sp) for (let a = OBSEG.a[0]; a <= OBSEG.a[1]; a += sa) {      // najprej groba, nato polna mreža
    if (I.every(i => J.every(j => je(a + i, p + j)))) return { a: a & 1023, p };
  }
  return null;
}
/** Vsi zadetki na mreži (za meritve). */
export function zadetki(s, da = 6, dp = 4) { const o = []; for (let a = OBSEG.a[0]; a <= OBSEG.a[1]; a += da) for (let p = OBSEG.p[0]; p <= OBSEG.p[1]; p += dp) { const q = preizkus(s, a, p); if (q.da) o.push({ a, p, d: q.d }); } return o; }
/** Do igralčeve poteze ali konca. */
export function doPoteze(s, st) { for (let i = 0; i < 4000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) { const ev = step(s, null); st?.korak(s, ev); } return s; }
/** Ustreli z motorjem in počaka do naslednje poteze. */
export function ustreli(s, a, p, st) { doPoteze(s, st); const ev = step(s, { m: 0, c: { k: 'ogenj', a: a & 1023, p } }); st?.korak(s, ev); return doPoteze(s, st); }
export { stevec };
