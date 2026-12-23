/* ALUMINIJADA — polje.js: iz maske terena izračuna glajen rob, globino, travo, ožganost in deleže snovi za senčilnik; po posegu samo v zadetem delu.
   Čista logika brez Three.js. Masko samo bere in ima svojo kopijo, da ve, katera snov je odletela. */
export const KOS = 256, ROB = 12, KP = KOS + 2 * ROB, GLOB = 24;
const HW = 6;              // doseg glajenja (tri škatle širine 5)
const TRAVA = 9;           // debelina trave

/** Tri škatle širine 5 po vrsticah in stolpcih (σ ≈ 2,4); a je w × h, vrne isto polje. */
function glajenje(a, w, h, tmp) {
  for (let p = 0; p < 3; p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let s = a[o] * 3 + a[o + 1] + a[o + 2];
      for (let x = 0; x < w; x++) { tmp[o + x] = s / 5; s += a[o + Math.min(w - 1, x + 3)] - a[o + Math.max(0, x - 2)]; }
    }
    const s = new Float32Array(w);
    for (let x = 0; x < w; x++) s[x] = tmp[x] * 3 + tmp[w + x] + tmp[2 * w + x];
    for (let y = 0; y < h; y++) {
      const o = y * w, i = Math.min(h - 1, y + 3) * w, j = Math.max(0, y - 2) * w;
      for (let x = 0; x < w; x++) { a[o + x] = s[x] / 5; s[x] += tmp[i + x] - tmp[j + x]; }
    }
  }
  return a;
}
/** Razdalja do zraka znotraj snovi (0 v zraku), omejena na GLOB. */
function globina(sol, w, h) {
  const d = new Float32Array(w * h), R = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = sol[i] ? GLOB : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let v = d[i]; if (!v) continue;
    if (x) v = Math.min(v, d[i - 1] + 1);
    if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + R); if (x < w - 1) v = Math.min(v, d[i - w + 1] + R); }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; let v = d[i]; if (!v) continue;
    if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
    if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + R); if (x) v = Math.min(v, d[i + w - 1] + R); }
    d[i] = v;
  }
  return d;
}

export class Polje {
  /** T = maska tekme, prvotna = maska karte brez posegov (trava in ožganost). */
  constructor(T, prvotna = T.m) {
    this.W = T.W; this.H = T.H; this.m = T.m.slice(); this.m0 = prvotna;
    const N = T.W * T.H;
    this.a = new Uint8Array(N * 4);      // rob, globina, trava, ožganost
    this.b = new Uint8Array(N * 4);      // deleži: kovina, jeklo, led
    this.d0 = new Uint8Array(N);         // globina v prvotni karti
    this.trava();
    this.cols = Math.ceil(T.W / KOS); this.rows = Math.ceil(T.H / KOS);
    this.kosi = [];
    for (let j = 0; j < this.rows; j++) for (let i = 0; i < this.cols; i++) this.kosi.push({ i, j, a: new Uint8Array(KP * KP * 4), b: new Uint8Array(KP * KP * 4), nov: true });
    const g = globina(this.m0, T.W, T.H);
    for (let i = 0; i < N; i++) this.d0[i] = g[i];
    this.racun(0, 0, T.W, T.H);
  }
  trava() {
    const { W, H, m0 } = this, g = this.g = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) {
      let up = -1, roof = 0;                    // −1: nad stolpcem še ni bilo zraka
      for (let y = 0; y < H; y++) {
        const k = m0[y * W + x];
        if (!k) { if (up > 0) roof = 1; up = 0; continue; }
        if (up < 0) continue;
        if (k === 1 && up < TRAVA) {
          const v = (1 - up / TRAVA) * (roof ? 0.72 : 1) * 255;
          g[y * W + x] = v;
          if (!up) for (let q = 1; q < 5 && y >= q; q++) g[(y - q) * W + x] = v;    // bilke segajo malo nad tla
        }
        up++;
      }
    }
  }
  /** Snov v točki, kot je bila ob zadnjem izračunu. */
  snov(x, y) { x |= 0; y |= 0; return x < 0 || y < 0 || x >= this.W || y >= this.H ? 0 : this.m[y * this.W + x]; }

  /** Prevzame spremenjene pravokotnike [x0, y0, x1, y1] iz maske m. */
  osvezi(m, boxes) {
    for (const [x0, y0, x1, y1] of boxes) {
      if (x1 <= x0 || y1 <= y0) continue;
      for (let y = y0; y < y1; y++) this.m.set(m.subarray(y * this.W + x0, y * this.W + x1), y * this.W + x0);
      this.racun(x0 - GLOB - 4, y0 - GLOB - 4, x1 + GLOB + 4, y1 + GLOB + 4);
    }
  }
  /** Prevzame drugo masko iste karte (ponovitev): izračuna samo kose, ki se razlikujejo. */
  zamenjaj(m) {
    const box = [];
    for (const k of this.kosi) {
      const x0 = k.i * KOS, y0 = k.j * KOS, x1 = Math.min(this.W, x0 + KOS), y1 = Math.min(this.H, y0 + KOS);
      let a = x1, b = y1, c = 0, d = 0;
      for (let y = y0; y < y1; y++) for (let x = x0, i = y * this.W + x0; x < x1; x++, i++) if (m[i] !== this.m[i]) { if (x < a) a = x; if (x >= c) c = x + 1; if (y < b) b = y; d = y + 1; }
      if (c > a) box.push([a, b, c, d]);
    }
    this.osvezi(m, box);
    return box.length;
  }

  racun(x0, y0, x1, y1) {
    const { W, H, m, d0, g } = this;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    // okno z robom, da so vrednosti ob meji enake kot pri celotnem izračunu
    const M = GLOB + HW, ax = Math.max(0, x0 - M), ay = Math.max(0, y0 - M), bx = Math.min(W, x1 + M), by = Math.min(H, y1 + M), w = bx - ax, h = by - ay;
    const sol = new Uint8Array(w * h), tmp = new Float32Array(w * h), f = [1, 2, 3, 4].map(() => new Float32Array(w * h)), has = [0, 0, 0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w, k = (y + ay) * W + ax; x < w; x++, i++, k++) {
      const v = m[k]; if (!v) continue;
      sol[i] = 1; f[0][i] = 255; has[v] = 1;
      if (v > 1) f[v - 1][i] = 255;
    }
    const d = globina(sol, w, h), ds = Float32Array.from(d);
    f.forEach((q, i) => { if (!i || has[i + 1]) glajenje(q, w, h, tmp); });
    glajenje(ds, w, h, tmp);
    const { a, b } = this;
    for (let y = y0; y < y1; y++) for (let x = x0, i = (y - ay) * w + x0 - ax, k = y * W + x0; x < x1; x++, i++, k++) {
      const q = k * 4;
      a[q] = f[0][i] + 0.5; a[q + 1] = ds[i] * 255 / GLOB; a[q + 2] = g[k];
      a[q + 3] = d[i] && d0[k] > d[i] + 1.5 ? Math.max(0, 1 - d[i] / 15) * 255 : 0;
      b[q] = f[1][i] + 0.5; b[q + 1] = f[2][i] + 0.5; b[q + 2] = f[3][i] + 0.5;
    }
    for (const k of this.kosi) {
      const kx = k.i * KOS - ROB, ky = k.j * KOS - ROB;
      if (kx < x1 && kx + KP > x0 && ky < y1 && ky + KP > y0) { this.vkos(k); k.nov = true; }
    }
  }
  vkos(k) {
    const { W, H } = this, kx = k.i * KOS - ROB, ky = k.j * KOS - ROB, s = Math.max(0, kx), e = Math.min(W, kx + KP);
    for (let y = 0; y < KP; y++) {
      const wy = Math.min(H - 1, ky + y);
      if (wy < 0) continue;                       // nad svetom je zrak
      const o = (y * KP + s - kx) * 4, from = (wy * W + s) * 4, to = (wy * W + e) * 4;
      k.a.set(this.a.subarray(from, to), o); k.b.set(this.b.subarray(from, to), o);
    }
  }
}
