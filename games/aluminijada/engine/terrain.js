/* ALUMINIJADA — terrain.js: maska terena, oblike karte, posegi (krog, rov, pravokotnik, pas, vrni), žarek in normala tal.
   1 celica = 1 enota, y raste navzdol. Teren se med tekmo spreminja samo s posegi: build(karta, posegi) da povsod isto masko. */
import { sin, cos } from './trig.js';

export const ZRAK = 0, TLA = 1, KOVINA = 2, JEKLO = 3, LED = 4;

const blank = (W, H) => ({ W, H, m: new Uint8Array(W * H), dirty: [] });
const clampBox = (T, x0, y0, x1, y1) => [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0)), Math.min(T.W, Math.ceil(x1)), Math.min(T.H, Math.ceil(y1))];

/** Snov v točki (zunaj sveta je zrak). */
export function at(T, x, y) {
  x = Math.floor(x); y = Math.floor(y);
  return x < 0 || y < 0 || x >= T.W || y >= T.H ? 0 : T.m[y * T.W + x];
}

/* ---------- oblike karte: { k: 'poli' | 'krog' | 'prav', m: snov, … }; m = 0 izreže luknjo ---------- */

/** Zaprta krivulja skozi točke (Catmull-Rom) kot mnogokotnik. */
export function smooth(p, n = 8) {
  const out = [], L = p.length;
  for (let i = 0; i < L; i++) {
    const a = p[(i + L - 1) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  return out;
}
function fillPoly(T, pts, m) {
  let y0 = Infinity, y1 = -Infinity;
  for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(T.H, Math.ceil(y1)); y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= yc) !== (by <= yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.max(0, Math.ceil(xs[i] - 0.5)), b = Math.min(T.W, Math.ceil(xs[i + 1] - 0.5));
      if (b > a) T.m.fill(m, y * T.W + a, y * T.W + b);
    }
  }
}
/** Celice v krogu: f(indeks, kvadrat razdalje). */
export function eachInCircle(T, x, y, r, f) {
  const [x0, y0, x1, y1] = clampBox(T, x - r, y - r, x + r, y + r), rr = r * r;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const dx = i + 0.5 - x, dy = j + 0.5 - y, d = dx * dx + dy * dy;
    if (d <= rr) f(j * T.W + i, d);
  }
}
function drawShape(T, o) {
  const m = o.m ?? TLA;
  if (o.k === 'poli') fillPoly(T, o.g ? smooth(o.p) : o.p, m);
  else if (o.k === 'krog') eachInCircle(T, o.x, o.y, o.r, i => { T.m[i] = m; });
  else if (o.k === 'prav') fillPoly(T, [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]], m);
  else throw new Error('Neznana oblika karte: ' + o.k);
}

/* ---------- posegi: { k, t: poteza, … }; p: 1 = polni premer tudi v kovini ---------- */

function cut(T, i, d, r, p) {
  const m = T.m[i];
  if (!m || m === JEKLO) return;
  if (m === KOVINA && !p && d > r * r * 4 / 9) return;          // v kovini je krater za tretjino manjši
  T.m[i] = ZRAK;
}
const OPS = {
  krog(T, o) { eachInCircle(T, o.x, o.y, o.r, (i, d) => cut(T, i, d, o.r, o.p)); return [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r]; },
  rov(T, o) {
    const { x, y, x2, y2, r } = o, dx = x2 - x, dy = y2 - y, L = dx * dx + dy * dy || 1;
    const box = [Math.min(x, x2) - r, Math.min(y, y2) - r, Math.max(x, x2) + r, Math.max(y, y2) + r], [x0, y0, x1, y1] = clampBox(T, ...box);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const px = i + 0.5 - x, py = j + 0.5 - y, q = Math.max(0, Math.min(1, (px * dx + py * dy) / L)), ex = px - q * dx, ey = py - q * dy, d = ex * ex + ey * ey;
      if (d <= r * r) cut(T, j * T.W + i, d, r, o.p);
    }
    return box;
  },
  /** Nosilec: središče x, y, dolžina w, debelina h, kot a, snov m; zapolni samo zrak. */
  pravokotnik(T, o) {
    const c = cos(o.a || 0), s = sin(o.a || 0), w = o.w / 2, h = o.h / 2, ex = Math.abs(c) * w + Math.abs(s) * h, ey = Math.abs(s) * w + Math.abs(c) * h;
    const box = [o.x - ex, o.y - ey, o.x + ex, o.y + ey], [x0, y0, x1, y1] = clampBox(T, ...box);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const px = i + 0.5 - o.x, py = j + 0.5 - o.y, k = j * T.W + i;
      if (!T.m[k] && Math.abs(px * c - py * s) <= w && Math.abs(px * s + py * c) <= h) T.m[k] = o.m;
    }
    return box;
  },
  pas(T, o) {
    const [x0, , x1] = clampBox(T, o.x - o.w / 2, 0, o.x + o.w / 2, T.H);
    for (let j = 0; j < T.H; j++) for (let i = x0; i < x1; i++) cut(T, j * T.W + i, 0, 1);
    return [x0, 0, x1, T.H];
  },
  /** Ctrl+Z: v krogu so tla spet taka kot pred potezo o.od. Prejšnjo masko da klicatelj, sicer se sestavi iz karte in starejših posegov. */
  vrni(T, o, map, ops, prej) {
    const old = prej || build(map, ops.filter(q => q.t < o.od)).m;
    eachInCircle(T, o.x, o.y, o.r, i => { T.m[i] = old[i]; });
    return [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r];
  },
};
/** Izvede poseg na maski; ops so posegi pred njim, prej maska izpred poteze op.od (oboje rabi samo »vrni«). */
export function apply(T, op, map, ops = [], prej = null) {
  T.dirty.push(clampBox(T, ...OPS[op.k](T, op, map, ops, prej)));
}
/** Maske kart brez posegov: risanje oblik je najdražji del, zato ga vsaka karta plača enkrat. */
const osnove = new WeakMap();
/** Maska iz karte in seznama posegov, urejenega po potezah. En prehod: maske, na katere se sklicuje »vrni«, si zapomni sproti. */
export function build(map, ops = []) {
  const T = blank(map.W, map.H), od = [...new Set(ops.filter(o => o.k === 'vrni').map(o => o.od))].sort((a, b) => a - b), prej = new Map();
  const osnova = osnove.get(map.oblike);
  if (osnova?.length === T.m.length) T.m.set(osnova); else { for (const o of map.oblike) drawShape(T, o); osnove.set(map.oblike, T.m.slice()); }
  for (const o of ops) {
    while (od.length && o.t >= od[0]) prej.set(od.shift(), T.m.slice());
    apply(T, o, map, ops, prej.get(o.od));
  }
  T.dirty = [];
  return T;
}
/** Maska izpred prejšnje poteze (za Ctrl+Z). Sestavi se ob prvem vprašanju v potezi in ostane skrita lastnost stanja, zato v posnetek in odtis ne gre. */
export function prejsnja(s) {
  if (s.prej?.t !== s.turn) skrij(s, 'prej', { t: s.turn, m: build(s.karta, s.ops.filter(o => o.t < s.turn - 1)).m });
  return s.prej.m;
}
/** Lastnost stanja, ki je JSON ne vidi. */
export function skrij(s, ime, value) { Object.defineProperty(s, ime, { value, enumerable: false, writable: true, configurable: true }); }

/* ---------- poizvedbe ---------- */

/** Normala tal okoli točke: enotski vektor iz tal v zrak ali [0, 0], če je vse enako. */
export function normal(T, x, y, r = 5) {
  let nx = 0, ny = 0;
  const step = r > 8 ? 2 : 1;
  for (let j = -r; j <= r; j += step) for (let i = -r; i <= r; i += step) {
    if (i * i + j * j <= r * r && at(T, x + i, y + j)) { nx -= i; ny -= j; }
  }
  const n = Math.sqrt(nx * nx + ny * ny);
  return n < 1e-9 ? [0, 0] : [nx / n, ny / n];
}
/** Prva trdna točka na daljici: { x, y } je zadnja prosta točka, { hx, hy } zadeta, d razdalja; ali null. */
export function ray(T, x0, y0, x1, y1, skip = 0) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), n = Math.ceil(L * 2);
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const q = i / n, x = x0 + dx * q, y = y0 + dy * q;
    if (q * L > skip && at(T, x, y)) return { x: px, y: py, hx: x, hy: y, d: q * L };
    px = x; py = y;
  }
  return null;
}
