/* ALUMINIJADA — ucinki.js: delci s skupno mejo, luči (najmočnejše štiri), žarki, udarni valovi; vse nastane iz dogodkov motorja, stanja ne spreminja. */
const TAU = Math.PI * 2, R = Math.random, med = (a, b) => a + R() * (b - a), mix = (a, b, k) => a + (b - a) * k;
/** Barve drobcev po snovi: zemlja, kovina, jeklo, led. */
const DROBCI = { 1: [[0.52, 0.33, 0.2], [0.36, 0.22, 0.15], [0.62, 0.5, 0.36], [0.3, 0.5, 0.2]], 2: [[0.85, 0.9, 0.97], [0.62, 0.68, 0.78]], 3: [[0.4, 0.45, 0.55], [0.95, 0.72, 0.2]], 4: [[0.8, 0.95, 1], [0.55, 0.8, 0.95]] };
const PRAH = [0.78, 0.66, 0.52];

export class Ucinki {
  constructor() { this.max = 900; this.gost = 1; this.mirno = false; this.pocisti(); }
  pocisti() { this.d = []; this.luci = []; this.crte = []; this.val = []; this.nakljucje = 0; }
  /** Delec: k del, x, y, v (vx, vy), g težnost, u upor, s0 → s1 merilo, c0 → c1 barva, a prosojnost, add, zivi s, trk ob tla, veter delež. */
  dodaj(p) { if (this.d.length >= this.max) return; this.d.push({ t: 0, vx: 0, vy: 0, g: 0, u: 0, s0: 1, s1: 1, c0: [1, 1, 1], a: 1, add: 0, lit: 0, zivi: 1, trk: 0, veter: 0, rot: 0, vr: 0, ...p }); }
  n(k) { return Math.max(1, Math.round(k * this.gost)); }
  luc(x, y, r, c, zivi) { this.luci.push({ x, y, r, c, zivi, t: 0 }); }

  dim(x, y, r, n, c = [0.62, 0.6, 0.62], a = 0.75) { for (let i = 0; i < this.n(n); i++) { const q = R() * TAU, d = R() * r * 0.6; this.dodaj({ k: i % 2 ? 'dim1' : 'dim2', x: x + Math.cos(q) * d, y: y + Math.sin(q) * d, vx: Math.cos(q) * r * 0.7, vy: Math.sin(q) * r * 0.5 - med(8, 24), u: 1.6, s0: r * 0.55 / 16, s1: r * med(1, 1.5) / 16, c0: c, c1: c.map(v => v * 0.75), a: a * med(0.6, 1), zivi: med(1.1, 2.3), rot: R() * TAU, vr: med(-0.5, 0.5), veter: 1, lit: 1 }); } }
  iskre(x, y, n, v, c = [2.4, 1.3, 0.4], zivi = 0.6, kot = null, sir = 0.6) { for (let i = 0; i < this.n(n); i++) { const a = kot == null ? R() * TAU : kot + (R() - 0.5) * sir * 2, q = v * med(0.25, 1); this.dodaj({ k: 'iskra', crta: 1, x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 300, u: 0.7, s0: med(0.5, 1), s1: 0.2, c0: c, c1: [c[0], c[1] * 0.4, c[2] * 0.2], add: 1, zivi: zivi * med(0.5, 1.2), trk: 0.4 }); } }
  drobci(x, y, n, v, snovi) { for (let i = 0; i < this.n(n); i++) { const m = snovi[i % snovi.length] || 1, c = DROBCI[m], a = -Math.PI / 2 + (R() - 0.5) * 2.9, q = v * med(0.25, 1); this.dodaj({ k: m === 2 ? (R() < 0.7 ? 'ostruzek' : 'drobec') : 'drobec', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 420, s0: med(0.5, 1.5), s1: 0.5, c0: c[R() * c.length | 0], lit: 1, zivi: med(0.9, 1.9), rot: R() * TAU, vr: med(-14, 14), trk: 0.38 }); } }
  prah(x, y, n, v) { for (let i = 0; i < this.n(n); i++) { const s = R() < 0.5 ? -1 : 1; this.dodaj({ k: 'dim1', x: x + med(-3, 3), y: y - 1, vx: s * v * med(0.3, 1), vy: -med(4, 16), u: 3, s0: 0.12, s1: med(0.3, 0.5), c0: PRAH, a: 0.5, zivi: med(0.35, 0.7), rot: R() * TAU, veter: 0.4, lit: 1 }); } }
  /** Pljusk; talina brizgne žareče kaplje in temen dim. */
  voda(x, y, moc) { const t = this.talina; if (t) this.luc(x, y - 6, 90 + 120 * moc, [2.6, 1.1, 0.3], 0.5); for (let i = 0; i < this.n(16 + moc * 34); i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.5, q = (70 + 190 * moc) * med(0.3, 1); this.dodaj({ k: 'kapljica', x: x + med(-6, 6), y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 420, s0: med(0.5, 1.4), s1: 0.4, c0: t ? [3, 1.3, 0.3] : [0.8, 0.95, 1], a: t ? 1 : 0.85, zivi: med(0.6, 1.2) }); } this.dim(x, y - 4, 10 + 14 * moc, 3, t ? [0.32, 0.27, 0.27] : [0.85, 0.95, 1], 0.5); }

  pok(x, y, r, snovi) {
    const m = r / 28;
    this.luc(x, y, 90 + r * 6.5, [3.4, 1.9, 0.8], 0.55);
    this.dodaj({ k: 'krogla', x, y, s0: r * 2.3 / 16, s1: r * 1.6 / 16, c0: [1.6, 1.25, 0.75], c1: [0.6, 0.22, 0.05], add: 1, zivi: 0.12 });
    for (let i = 0; i < this.n(18); i++) { const a = R() * TAU, q = r * med(0.6, 3.4); this.dodaj({ k: 'plamen', x: x + Math.cos(a) * r * 0.2, y: y + Math.sin(a) * r * 0.2, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 14, u: 5, s0: r * med(0.4, 0.7) / 16, s1: r * med(0.7, 1.1) / 16, c0: [2.3, 1.5, 0.62], c1: [0.62, 0.11, 0.03], c2: 1, add: 0.3, zivi: med(0.32, 0.8), rot: R() * TAU, vr: med(-2, 2) }); }
    this.dim(x, y, r * 1.05, 15, [0.62, 0.55, 0.54], 0.9);
    this.iskre(x, y, 30 * m, 330, [2.8, 1.5, 0.45], 0.8); this.drobci(x, y, 30 * m, 290, snovi);
    for (let i = 0; i < this.n(12); i++) this.dodaj({ k: 'krogla', x: x + med(-r, r), y: y + med(-r, r) * 0.6, vx: med(-26, 26), vy: med(-60, -14), u: 0.6, g: -6, s0: 0.11, s1: 0.03, c0: [3, 1.1, 0.25], c1: [1.2, 0.2, 0.02], add: 1, zivi: med(1, 2.6), veter: 1.2 });
    this.crte.push({ v: 'obroc', x, y, r: r * 0.8, r1: r * 2.7, t: 0, zivi: 0.32 });
    if (!this.mirno) this.val.push({ x, y, r, t: 0 });
  }
  zarek(x0, y0, x1, y1, zadeto) { this.crte.push({ v: 'zarek', x: x0, y: y0, x1, y1, t: 0, zivi: 0.13 }); this.luc(x0, y0, 90, [2.2, 1.7, 0.8], 0.1); this.ustje(x0, y0, Math.atan2(y1 - y0, x1 - x0), 0.7); this.luc(x1, y1, 70, [2, 1.4, 0.6], 0.14); this.iskre(x1, y1, zadeto ? 10 : 18, 200, [2.6, 1.9, 0.8], 0.4, Math.atan2(y0 - y1, x0 - x1), 1.1); }
  ustje(x, y, a, m = 1) { for (let i = 0; i < 4; i++) this.dodaj({ k: 'plamen', x: x + Math.cos(a) * i * 3 * m, y: y + Math.sin(a) * i * 3 * m, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, u: 6, s0: (0.42 - i * 0.07) * m, s1: 0.1, c0: [3, 2, 0.8], c1: [1.4, 0.3, 0.05], add: 0.9, zivi: 0.11, rot: R() * TAU }); this.dim(x, y, 9 * m, 4, [0.7, 0.7, 0.72], 0.5); }
  konfeti(x, y, w, barva) { for (let i = 0; i < this.n(5); i++) this.dodaj({ k: 'drobec', x: x + med(-w, w), y: y + med(-20, 20), vx: med(-20, 20), vy: med(20, 60), g: 26, u: 0.7, s0: med(0.8, 1.5), s1: 0.8, c0: [barva, [1, 0.85, 0.3], [0.9, 0.95, 1]][i % 3], zivi: med(2.4, 4), rot: R() * TAU, vr: med(-9, 9), veter: 1 }); }

  /** trdno(x, y) pove, ali je v točki teren; veter −10 … 10. */
  korak(dt, trdno, veter) {
    const D = this.d; let n = 0;
    for (let i = 0; i < D.length; i++) {
      const p = D[i]; p.t += dt;
      if (p.t >= p.zivi) continue;
      p.vy += p.g * dt;
      if (p.u) { const k = Math.exp(-p.u * dt); p.vx *= k; p.vy *= k; }
      if (p.veter) p.vx += veter * 5 * p.veter * dt;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if (p.trk && trdno(nx, ny)) {
        if (trdno(p.x, p.y)) { p.x = nx; p.y = ny; }                 // začel je v tleh: naj izleti
        else { if (trdno(p.x, ny)) p.vy *= -p.trk; if (trdno(nx, p.y)) p.vx *= -p.trk; p.vx *= 0.7; p.vr *= 0.5; }
      } else { p.x = nx; p.y = ny; }
      p.rot += p.vr * dt; D[n++] = p;
    }
    D.length = n;
    for (const l of this.luci) l.t += dt; this.luci = this.luci.filter(l => l.t < l.zivi);
    for (const c of this.crte) c.t += dt; this.crte = this.crte.filter(c => c.t < c.zivi);
    for (const v of this.val) v.t += dt; this.val = this.val.filter(v => v.t < 0.55);
  }
  /** Najmočnejše štiri luči: [x, y, doseg, moč, barva]. stalne = luči izstrelkov tega izrisa. */
  najmocnejse(stalne = []) {
    const a = this.luci.map(l => { const k = 1 - l.t / l.zivi; return { x: l.x, y: l.y, r: l.r, k: k * k, c: l.c }; }).concat(stalne);
    return a.sort((p, q) => q.k * q.c[0] * q.r - p.k * p.c[0] * p.r).slice(0, 4);
  }
  risi(S, v) {
    const c = [0, 0, 0, 0];
    for (const sij of [false, true]) for (const p of this.d) {        // ogenj in iskre čez dim
      if (p.add > 0 !== sij || p.x < v.x0 - 60 || p.x > v.x1 + 60 || p.y < v.y0 - 60 || p.y > v.y1 + 60) continue;
      const q = p.t / p.zivi, s = mix(p.s0, p.s1, p.k[0] === 'd' && p.k[1] === 'i' ? Math.sqrt(q) : q), b = p.c1 || p.c0, h = p.c2 ? Math.min(1, q * 1.4) : q;
      for (let i = 0; i < 3; i++) c[i] = mix(p.c0[i], b[i], h);
      c[3] = p.a * (q > 0.45 ? (1 - q) / 0.55 : Math.min(1, q * 18 + 0.35));
      if (p.crta) { const V = Math.hypot(p.vx, p.vy); S.kos(p.k, p.x, p.y, Math.atan2(p.vy, p.vx), Math.max(0.25, V / 210) * p.s0, s * 0.55, c, 0, p.add); } else S.kos(p.k, p.x, p.y, p.rot, s, s, c, p.lit, p.add);
    }
    for (const e of this.crte) {
      const q = e.t / e.zivi;
      if (e.v === 'zarek') { S.trak('iskra', e.x, e.y, e.x1, e.y1, 9 * (1 - q), [2.2, 1.7, 0.8, 1 - q], 0, 1); S.trak('poln', e.x, e.y, e.x1, e.y1, 1.3 * (1 - q), [2.6, 2.3, 1.7, 1 - q], 0, 1); }
      else if (e.v === 'obroc') { const r = mix(e.r, e.r1, 1 - (1 - q) ** 2) / 16; S.kos('obroc', e.x, e.y, 0, r, r, [1.3, 1.1, 0.85, (1 - q) * 0.32], 0, 1); }
      else if (e.v === 'zamah') { const r = mix(7, 17, q) / 16; S.kos('obroc', e.x, e.y, 0, r, r, [1.7, 1.6, 1.3, 1 - q], 0, 1); }
      else if (e.v === 'profil') { const k = Math.min(1, q * 5) * Math.min(1, (1 - q) * 3.4), x = mix(e.x, e.x1, k), y = mix(e.y, e.y1, k); S.trak('poln', e.x, e.y, x, y, 11.5, [0.08, 0.09, 0.15, 1]); S.trak('poln', e.x, e.y, x, y, 10, [0.72, 0.78, 0.88, 1], 1); S.trak('poln', e.x, e.y, x, y, 3.4, [0.5, 0.56, 0.68, 1], 1); }
      else if (e.v === 'val') { const r = mix(e.r, e.r1, q) / 16; S.kos('obroc', e.x, e.y, 0, r, r, [...e.c, 1 - q], 0, 1); }
      else if (e.v === 'vrv') S.trak('vrv', e.x, e.y, mix(e.x, e.x1, Math.min(1, q * 2.5)), mix(e.y, e.y1, Math.min(1, q * 2.5)), 1.7, [1, 0.8, 0.8, 1 - q]);
    }
  }
}
