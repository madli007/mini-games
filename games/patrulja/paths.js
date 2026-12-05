/* =====================================================================
   LETALSKA PATRULJA — poti sovražnikov: verige kubičnih Bezierjevih krivulj v koordinatah polja (160×224),
   parametrizirane po dolžini loka (enakomerna hitrost). Formacija = ista pot z zamikom.
   Zapis poti: [x0,y0, c1x,c1y, c2x,c2y, x1,y1, c1x,c1y, c2x,c2y, x2,y2, …] (3n+1 točk).
   ===================================================================== */
import { W } from './balance.js';

const SAMPLES = 64;   // vzorcev na segment za tabelo dolžin

/** Zgradi pot: tabela (dolžina → t) za enakomerno hitrost. */
export function makePath(pts) {
  const n = (pts.length / 2 - 1) / 3;
  if (!Number.isInteger(n) || n < 1) throw new Error('bad_path');
  const total = n * SAMPLES;
  const lens = new Float64Array(total + 1), xs = new Float64Array(total + 1), ys = new Float64Array(total + 1);
  let k = 0, acc = 0;
  for (let s = 0; s < n; s++) {
    const o = s * 6;
    for (let i = s === 0 ? 0 : 1; i <= SAMPLES; i++) {
      const [x, y] = bez(pts, o, i / SAMPLES);
      if (k > 0) acc += Math.hypot(x - xs[k - 1], y - ys[k - 1]);
      xs[k] = x; ys[k] = y; lens[k] = acc; k++;
    }
  }
  return { pts, n, len: acc, lens, xs, ys, count: k };
}

function bez(p, o, t) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[o] + b * p[o + 2] + c * p[o + 4] + d * p[o + 6], a * p[o + 1] + b * p[o + 3] + c * p[o + 5] + d * p[o + 7]];
}

/**
 * Točka na razdalji `dist` od začetka. Zapiše v `out` ({x, y}) — brez alokacij.
 * mirror: zrcaljeno vodoravno, dx/dy: zamik.
 */
export function pointAt(path, dist, out, mirror = false, dx = 0, dy = 0) {
  const L = path.lens, m = path.count - 1;
  let x, y;
  if (dist <= 0) { x = path.xs[0]; y = path.ys[0]; }
  else if (dist >= path.len) { x = path.xs[m]; y = path.ys[m]; }
  else {
    let lo = 0, hi = m;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid] <= dist) lo = mid; else hi = mid; }
    const f = (dist - L[lo]) / (L[hi] - L[lo] || 1);
    x = path.xs[lo] + (path.xs[hi] - path.xs[lo]) * f;
    y = path.ys[lo] + (path.ys[hi] - path.ys[lo]) * f;
  }
  out.x = (mirror ? W - x : x) + dx;
  out.y = y + dy;
  return out;
}

/* ------------------------------------------------------------ knjižnica poti (lastne) */
const P = {
  // od zgoraj levo, zavije čez sredino in odide levo
  swoop: [30, -16, 30, 70, 130, 40, 130, 110, 130, 180, 20, 175, -24, 120],
  // navpično navzdol z rahlim S
  dive: [40, -16, 40, 70, 120, 100, 120, 246],
  // vstop od zgoraj, krog na sredini, izhod zgoraj
  loop: [24, -16, 24, 70, 50, 110, 80, 110, 110, 110, 120, 60, 90, 45, 60, 30, 50, 80, 80, 95, 120, 110, 150, 40, 176, -20],
  // od leve proti desni čez zgornjo polovico (s strani → opozorilo)
  cross: [-18, 56, 40, 80, 120, 20, 178, 62],
  // cikcak navzdol
  zig: [80, -16, 0, 40, 160, 80, 80, 120, 0, 160, 160, 200, 80, 246],
  // od zadaj (spodaj) navzgor, prehiti igralca (Galeb)
  back: [40, 242, 40, 160, 120, 130, 120, 50, 120, 10, 90, -10, 90, -22],
  // od zadaj navzgor, nato zavije nazaj čez polje (Čmrlj od zadaj)
  backSlow: [130, 242, 130, 170, 120, 120, 110, 70, 100, 20, 30, 40, -24, 30],
  // počasen spust od zgoraj, lebdenje, izhod spodaj (Čmrlj od zgoraj)
  bomber: [110, -20, 110, 50, 60, 70, 60, 90, 60, 140, 100, 180, 100, 250],
  // kratek vstop od zgoraj (Sršen nato sledi igralcu)
  enter: [60, -16, 60, 10, 60, 30, 60, 40],
  // s strani nizko: od leve, čez spodnjo tretjino navzgor (s strani → opozorilo)
  sideLow: [-18, 150, 50, 140, 110, 90, 178, 70],
  // široka pahljača od zgoraj na sredino in nazaj gor
  hook: [70, -16, 70, 90, 20, 120, 20, 70, 20, 30, 80, 20, 100, -20],
  // 2. del — Albatros: počasno jadranje od zgoraj levo, zavoj desno in izhod spodaj
  glide: [24, -20, 30, 60, 130, 50, 136, 110, 142, 170, 90, 210, 84, 250],
  // 2. del — Jastreb: od zadaj ob levem robu navzgor, luping na sredini, izhod zgoraj desno
  loopBack: [30, 242, 30, 150, 40, 90, 80, 70, 120, 50, 140, 100, 100, 115, 60, 130, 40, 80, 80, 40, 110, 10, 120, -10, 120, -30],
};

export const PATHS = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, makePath(v)]));
export const PATH_IDS = Object.keys(P);
/** Ali se pot začne izven zgornjega roba (sicer s strani/od zadaj → opozorilo). */
export function entrySide(id, mirror = false) {
  const p = PATHS[id];
  const x = p.xs[0], y = p.ys[0];
  if (y > 224) return 'back';
  if (x < 0) return mirror ? 'right' : 'left';
  if (x > W) return mirror ? 'left' : 'right';
  return 'top';
}
