/* =====================================================================
   MOTOR PLOŠČIC (splošen) — celoštevilska fizika: AABB proti mreži, ločeno po oseh.
   Podenote: SUB = 64 na piksel, ploščica 16 px = T = 1024 podenot. Telo a: { x: sredina, y: stopala, hw, h }.
   Največji premik na korak je manjši od ploščice (|d| < T). Brez DOM-a, brez naključja.
   ===================================================================== */
import { SOLID, ONEWAY, SLOPE, SLOPES, flagsAt, codeAt } from './tiles.js';

export const SUB = 64, TILE = 16, T = SUB * TILE, SH = 10;   // 1 << SH = T

/* ---------- klanci (le v mrežah, ki jih imajo: g.ex & SLOPE) — tla so pod SREDINO telesa */
const slope = (g, tx, ty) => SLOPES[codeAt(g, tx, ty)];
/** Trdna ploščica, v katero se klanec izteče na vrhu: od strani ni stena. */
const joined = (g, tx, ty) => slope(g, tx - 1, ty)?.hi === 1 || slope(g, tx + 1, ty)?.hi === -1;
/** Površje klanca v stolpcu x v vrstici ty ali null. */
function slopeTop(g, x, ty) { const s = slope(g, x >> SH, ty); return s ? ((ty + 1) << SH) - s.at(x & (T - 1)) : null; }
/** Telo, ki je s sredino zlezlo pod površje klanca (ali v iztek klanca), vrne površje; sicer null. */
function popOut(g, a) {
  const ty = (a.y - 1) >> SH, s = slopeTop(g, a.x, ty);
  if (s !== null) return a.y > s ? s : null;
  const tx = a.x >> SH, top = ty << SH;
  return (flagsAt(g, tx, ty) & SOLID) && joined(g, tx, ty) && a.y - top < T / 2 && !(flagsAt(g, tx, ty - 1) & SOLID) ? top : null;
}
/** Strmina pod stopali (0, ±1, ±2). */
export function slopeUnder(g, a) {
  if (!(g.ex & SLOPE)) return 0;
  for (const ty of [(a.y - 1) >> SH, a.y >> SH]) { const s = slope(g, a.x >> SH, ty); if (s && Math.abs(slopeTop(g, a.x, ty) - a.y) < 3 * SUB) return s.dir; }
  return 0;
}
/** Na tleh: po vodoravnem premiku prilepi stopala na površje v razdalji tol (hoja po klancu gor in dol). */
export function snapGround(g, a, tol) {
  let best = null;
  for (let ty = (a.y - tol) >> SH; ty <= (a.y + tol) >> SH; ty++) {
    let y = slopeTop(g, a.x, ty);
    if (y === null && (flagsAt(g, a.x >> SH, ty) & (SOLID | ONEWAY)) && !(flagsAt(g, a.x >> SH, ty - 1) & SOLID)) y = ty << SH;
    if (y !== null && Math.abs(y - a.y) <= tol && (best === null || y < best)) best = y;
  }
  if (best !== null) a.y = best;
}

/** Vodoravni premik; vrne true ob trku s steno. */
export function moveX(g, a, dx) {
  if (!dx) return false;
  a.x += dx;
  const t0 = (a.y - a.h) >> SH, t1 = (a.y - 1) >> SH;
  if (dx > 0) {
    const tx = (a.x + a.hw - 1) >> SH;
    for (let ty = t0; ty <= t1; ty++) if ((flagsAt(g, tx, ty) & SOLID) && !((g.ex & SLOPE) && joined(g, tx, ty))) { a.x = (tx << SH) - a.hw; return true; }
  } else {
    const tx = (a.x - a.hw) >> SH;
    for (let ty = t0; ty <= t1; ty++) if ((flagsAt(g, tx, ty) & SOLID) && !((g.ex & SLOPE) && joined(g, tx, ty))) { a.x = ((tx + 1) << SH) + a.hw; return true; }
  }
  return false;
}

/**
 * Navpični premik. plats: [{ x, y, py, w, on }] premične enosmerne ploščadi (x levo, y vrh, py vrh v prejšnjem koraku).
 * Vrne 0 (v zraku), -1 (strop), 1 (tla), 2 + i (stoji na plats[i]). pass = pada skozi enosmerne.
 */
export function moveY(g, a, dy, plats = null, pass = false) {
  const x0 = (a.x - a.hw) >> SH, x1 = (a.x + a.hw - 1) >> SH, sl = g.ex & SLOPE;
  if (sl) { const s = popOut(g, a); if (s !== null) { a.y = s; if (dy >= 0) return 1; } }
  if (dy < 0) {
    a.y += dy;
    const ty = (a.y - a.h) >> SH;
    for (let tx = x0; tx <= x1; tx++) if ((flagsAt(g, tx, ty) & SOLID) && !(sl && joined(g, tx, ty))) { a.y = ((ty + 1) << SH) + a.h; return -1; }
    return 0;
  }
  const y0 = a.y, y1 = y0 + dy;
  const ty = y1 >> SH, top = ty << SH;
  let best = 0, land = 0;
  if (y0 <= top) for (let tx = x0; tx <= x1; tx++) {
    const f = flagsAt(g, tx, ty);
    if (sl && tx !== a.x >> SH && joined(g, tx, ty) && slope(g, a.x >> SH, ty)) continue;      // na klancu drži sredina, ne rob telesa
    if ((f & SOLID) || ((f & ONEWAY) && !pass)) { best = top; land = 1; break; }
  }
  if (sl) for (let q = y0 >> SH; q <= ty; q++) { const s = slopeTop(g, a.x, q); if (s !== null && y1 >= s && (!land || s < best)) { best = s; land = 1; } }
  if (plats && !pass) for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p.on || a.x + a.hw <= p.x || a.x - a.hw >= p.x + p.w) continue;
    const pt = p.py > p.y ? p.py : p.y;
    if (y0 <= pt && y1 >= p.y && (!land || p.y < best)) { best = p.y; land = 2 + i; }
  }
  if (land) { a.y = best; return land; }
  a.y = y1;
  return 0;
}

/** Ali telo (x, y, hw, h) zadene trdno ploščico. */
export function hitsSolid(g, x, y, hw, h) {
  for (let ty = (y - h) >> SH; ty <= (y - 1) >> SH; ty++) for (let tx = (x - hw) >> SH; tx <= (x + hw - 1) >> SH; tx++) if ((flagsAt(g, tx, ty) & SOLID) && !((g.ex & SLOPE) && joined(g, tx, ty))) return true;
  return false;
}
/** Zastavice v točki (podenote). */
export const at = (g, x, y) => flagsAt(g, x >> SH, y >> SH);
/** Ali je v točki (tik pod stopali) opora: trdna ali enosmerna ploščica ali klanec. */
export const floorAt = (g, x, y) => !!(at(g, x, y) & (SOLID | ONEWAY | SLOPE));

/** Prekrivanje dveh teles { x sredina, y stopala, hw, h }. */
export const overlap = (a, b) => a.x - a.hw < b.x + b.hw && a.x + a.hw > b.x - b.hw && a.y - a.h < b.y && a.y > b.y - b.h;

/** Gladko nihanje 0..1024..0 s periodo (celoštevilsko, smoothstep) — za premične ploščadi. */
export function wave(t, period) {
  const m = ((t % period) + period) % period, half = period >> 1;
  const u = Math.floor(((m < half ? m : period - m) * 1024) / half);
  return Math.min(1024, Math.floor((u * u * (3072 - 2 * u)) / 1048576));
}

/** Deterministično »naključje« 0..n-1 iz stanja { rng } (xorshift32). */
export function rnd(s, n) {
  let x = s.rng | 0 || 1;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  s.rng = x;
  return (x >>> 0) % n;
}
