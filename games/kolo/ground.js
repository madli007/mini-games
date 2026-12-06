/* =====================================================================
   KAMNITO KOLO — višinski profil tal odseka (čista logika).
   Odsek opiše posebnosti tal: ground: [{ x, w, t: 'gap'|'water'|'lava'|'slope', dy }] (piksli sveta).
   Vse ostalo so ravna tla. compile() iz tega naredi neprekinjen profil odsekov
   { x0, x1, t: 'flat'|'slope'|'gap'|'water'|'lava', h0, h1 } (piksli; višina navzgor, 0 = začetna tla).
   Poizvedbe delajo v podenotah (SUB) s celoštevilskim deljenjem → enako na vseh napravah.
   ===================================================================== */
import { SUB } from './balance.js';

export const TAIL = 6000;              // ravna tla za koncem odseka (arena šefa, izstop)
const cache = new WeakMap();

/** Profil odseka (predpomnjen na objektu odseka). */
export function profile(sec) {
  let P = cache.get(sec);
  if (P) return P;
  const feats = [...(sec.ground || [])].sort((a, b) => a.x - b.x);
  const segs = [];
  let x = 0, h = sec.h0 | 0;
  const flat = to => { if (to > x) { segs.push({ x0: x, x1: to, t: 'flat', h0: h, h1: h }); x = to; } };
  for (const f of feats) {
    if (f.x < x) throw new Error(`tla: prekrivanje pri x=${f.x} (${sec.id})`);
    flat(f.x);
    const w = Math.max(1, f.w | 0);
    if (f.t === 'slope') { segs.push({ x0: x, x1: x + w, t: 'slope', h0: h, h1: h + (f.dy | 0) }); h += f.dy | 0; }
    else segs.push({ x0: x, x1: x + w, t: f.t, h0: h, h1: h });
    x += w;
  }
  flat(sec.length + TAIL);
  P = {
    segs,
    x0: Int32Array.from(segs, g => g.x0 * SUB),
    x1: Int32Array.from(segs, g => g.x1 * SUB),
  };
  cache.set(sec, P);
  return P;
}

/** Indeks odseka tal za x (podenote). */
export function segIndex(P, x) {
  const a = P.x0;
  if (x < 0) return 0;
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (a[m] <= x) lo = m; else hi = m - 1;
  }
  return lo;
}

/** Višina tal (podenote) v odseku i pri x (podenote). Za luknje/vodo/lavo: višina robov. */
export function heightIn(P, i, x) {
  const g = P.segs[i];
  if (g.t !== 'slope') return g.h0 * SUB;
  const w = P.x1[i] - P.x0[i];
  return g.h0 * SUB + Math.floor((g.h1 - g.h0) * (x - P.x0[i]) / (w / SUB));
}

export const isSolid = t => t === 'flat' || t === 'slope';

/** Višina tal pri x v pikslih (za izris; ne za simulacijo). */
export function heightPx(sec, xPx) {
  const P = profile(sec);
  const x = Math.round(xPx * SUB);
  return heightIn(P, segIndex(P, x), x) / SUB;
}

/** Naklon odseka i: −1 dol, 0 ravno, 1 gor. */
export function slopeDir(P, i) {
  const g = P.segs[i];
  return g.t !== 'slope' ? 0 : g.h1 > g.h0 ? 1 : g.h1 < g.h0 ? -1 : 0;
}
