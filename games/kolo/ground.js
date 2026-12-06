/* =====================================================================
   KAMNITO KOLO — višinski profil tal odseka (čista logika).
   Odsek opiše posebnosti tal: ground: [{ x, w, t, dy, … }] (piksli sveta). Vse ostalo so ravna tla.
     t: 'gap' | 'water' | 'lava'           luknja, voda, lava (višina robov)
        'slope'                            klanec (dy)
        'snow' | 'ice' | 'mud'             trdna ravna površina: zamet, led, blato (2. del)
        'neck'                             vrat brontozavra: glava (levi rob) se dviga in spušča s časom,
                                           rama (desni rob) je dy nad začetkom; { amp, per, off } (2. del)
   compile() iz tega naredi neprekinjen profil odsekov
   { x0, x1, t: 'flat'|'slope'|…, h0, h1 } (piksli; višina navzgor, 0 = začetna tla).
   Poizvedbe delajo v podenotah (SUB) s celoštevilskim deljenjem → enako na vseh napravah.
   Čas t (sličice odseka) vpliva le na 'neck'; vse ostalo je od časa neodvisno.
   ===================================================================== */
import { SUB } from './balance.js';

export const TAIL = 6000;              // ravna tla za koncem odseka (arena šefa, izstop)
export const SURFACES = ['snow', 'ice', 'mud'];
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
    else if (f.t === 'neck') {
      segs.push({ x0: x, x1: x + w, t: 'neck', h0: h, h1: h + (f.dy | 0), amp: f.amp | 0, per: Math.max(8, f.per | 0), off: f.off | 0 });
      h += f.dy | 0;
    } else segs.push({ x0: x, x1: x + w, t: f.t, h0: h, h1: h });
    x += w;
  }
  flat(sec.length + TAIL);
  P = {
    segs,
    x0: Int32Array.from(segs, g => g.x0 * SUB),
    x1: Int32Array.from(segs, g => g.x1 * SUB),
    moving: segs.some(g => g.t === 'neck'),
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

const mod = (a, n) => ((a % n) + n) % n;
/**
 * Dvig glave vratu (podenote) v trenutku t: četrtina periode spodaj (pije), četrtina gor, četrtina zgoraj,
 * četrtina dol — vsi vedo, kdaj je glava nizko.
 */
export function neckLift(g, t) {
  const per = g.per, q = per >> 2, p = mod(t + g.off, per), A = g.amp * SUB;
  if (p < q) return 0;
  if (p < 2 * q) return Math.floor(A * (p - q) / q);
  if (p < 3 * q) return A;
  return Math.floor(A * Math.max(0, per - p) / (per - 3 * q));
}

/** Višina tal (podenote) v odseku i pri x (podenote) ob času t. Za luknje/vodo/lavo: višina robov. */
export function heightIn(P, i, x, t = 0) {
  const g = P.segs[i];
  if (g.t === 'slope') {
    const w = P.x1[i] - P.x0[i];
    return g.h0 * SUB + Math.floor((g.h1 - g.h0) * (x - P.x0[i]) / (w / SUB));
  }
  if (g.t === 'neck') {
    const a = g.h0 * SUB + neckLift(g, t), b = g.h1 * SUB, w = P.x1[i] - P.x0[i];
    return a + Math.floor((b - a) * (x - P.x0[i]) / w);
  }
  return g.h0 * SUB;
}

export const isSolid = t => t === 'flat' || t === 'slope' || t === 'snow' || t === 'ice' || t === 'mud' || t === 'neck';

/** Višina tal pri x v pikslih (za izris; ne za simulacijo). */
export function heightPx(sec, xPx, t = 0) {
  const P = profile(sec);
  const x = Math.round(xPx * SUB);
  return heightIn(P, segIndex(P, x), x, t) / SUB;
}

/** Naklon odseka i: −1 dol, 0 ravno, 1 gor (vrat: po trenutni legi glave). */
export function slopeDir(P, i, t = 0) {
  const g = P.segs[i];
  if (g.t === 'neck') { const a = g.h0 * SUB + neckLift(g, t), b = g.h1 * SUB; return b > a ? 1 : b < a ? -1 : 0; }
  return g.t !== 'slope' ? 0 : g.h1 > g.h0 ? 1 : g.h1 < g.h0 ? -1 : 0;
}
