/* ALUMINIJADA — kamni.js: ponovljiva tekstura kamnov v zemlji 1024 × 1024 iz kode (RG normala, B odtenek kamna, A pokritost). Čista logika brez Three.js. */
const N = 1024, TAU = Math.PI * 2;
/** Koliko enot sveta pokrije ena ponovitev. */
export const KAMNI = 460;
const rnd = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function kamni() {
  const r = rnd(77), d = new Uint8Array(N * N * 4), vsi = [];
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 2] = 128; }
  const prosto = (x, y, q) => vsi.every(k => { const a = Math.abs(k[0] - x), b = Math.abs(k[1] - y); return Math.hypot(Math.min(a, N - a), Math.min(b, N - b)) > k[2] + q + 3; });
  /** Izbočen mnogokotnik: rob se lomi v ploskve, vrh je raven in rahlo nagnjen. */
  const kamen = (cx, cy, R) => {
    const n = 5 + (r() * 3 | 0), od = r() * TAU, sp = 0.62 + r() * 0.3, nag = r() * Math.PI, ton = 70 + r() * 150, mx = (r() - 0.5) * 0.5, my = (r() - 0.7) * 0.5;
    const rob = Array.from({ length: n }, (_, i) => { const a = od + (i + (r() - 0.5) * 0.6) / n * TAU; return [Math.cos(a), Math.sin(a), R * (0.72 + r() * 0.28), 0.22 + r() * 0.3]; }), c = Math.cos(nag), s = Math.sin(nag), M = Math.ceil(R / sp) + 2;
    for (let y = -M; y <= M; y++) for (let x = -M; x <= M; x++) {
      const u = x * c + y * s, v = (y * c - x * s) / sp; let m = 1e9, e = rob[0];
      for (const q of rob) { const h = q[2] - u * q[0] - v * q[1]; if (h < m) { m = h; e = q; } }
      if (m < -1) continue;
      const o = (((cy + y + N) % N | 0) * N + ((cx + x + N) % N | 0)) * 4, a = Math.min(1, m + 1) * 255; if (a < d[o + 3]) continue;
      const b = m < R * e[3] ? 0.85 : 0, ex = e[0] * c - e[1] * s * sp, ey = e[0] * s + e[1] * c * sp;
      d[o] = 128 + (b ? ex * b : mx) * 120; d[o + 1] = 128 + (b ? ey * b : my) * 120; d[o + 2] = ton + (b ? -14 : 10); d[o + 3] = a;
    }
  };
  for (const [stevilo, od, raz] of [[26, 19, 15], [70, 8, 8], [330, 2.6, 3.4]]) for (let i = 0; i < stevilo; i++) for (let p = 0; p < 12; p++) {
    const x = r() * N | 0, y = r() * N | 0, q = od + r() * raz; if (!prosto(x, y, q)) continue;
    vsi.push([x, y, q]); kamen(x, y, q); break;
  }
  return { N, d };
}
