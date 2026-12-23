/* ALUMINIJADA — sum.js: ponovljiva tekstura šuma 512 × 512 iz kode (R oblaki, G ščetkane črte, B celice, A drobno zrno). */
const N = 512;
const rnd = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const fade = t => t * t * (3 - 2 * t);
/** Doda mrežni šum gx × gy, ki se na robovih ponovi. */
function dodaj(out, gx, gy, amp, r) {
  const g = Float32Array.from({ length: gx * gy }, r), sx = N / gx, sy = N / gy;
  for (let y = 0; y < N; y++) {
    const fy = y / sy, j = fy | 0, v = fade(fy - j), a = j * gx, b = (j + 1) % gy * gx;
    for (let x = 0; x < N; x++) {
      const fx = x / sx, i = fx | 0, u = fade(fx - i), k = (i + 1) % gx;
      out[y * N + x] += amp * ((g[a + i] * (1 - u) + g[a + k] * u) * (1 - v) + (g[b + i] * (1 - u) + g[b + k] * u) * v);
    }
  }
}
export function sum() {
  const r = rnd(2026), A = new Float32Array(N * N), S = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (const [g, a] of [[4, 0.4], [8, 0.27], [16, 0.17], [32, 0.1], [64, 0.06]]) dodaj(A, g, g, a, r);
  for (const [x, y, a] of [[2, 128, 0.4], [4, 256, 0.4], [8, 512, 0.2]]) dodaj(S, x, y, a, r);
  const C = 32, q = N / C, px = Float32Array.from({ length: C * C }, r), py = Float32Array.from({ length: C * C }, r);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = x / q | 0, j = y / q | 0, fx = x / q, fy = y / q; let m = 9;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const k = ((j + b + C) % C) * C + (i + a + C) % C, ex = i + a + px[k] - fx, ey = j + b + py[k] - fy;
      m = Math.min(m, ex * ex + ey * ey);
    }
    const o = (y * N + x) * 4, n = y * N + x;
    d[o] = Math.max(0, Math.min(255, (A[n] - 0.5) * 420 + 128)); d[o + 1] = S[n] * 255; d[o + 2] = Math.min(255, Math.sqrt(m) * 230); d[o + 3] = r() * 255;
  }
  return { N, d };
}
