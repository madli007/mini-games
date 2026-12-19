/* =====================================================================
   JAMAR — pikselni sprite-i, narisani v kodi (brskalnik). Px = majhna mreža pikslov s senčenjem (svetlo zgoraj levo)
   in samodejnim temnim robom; vsaka sličica se nariše enkrat in shrani kot platno.
   spr(ime, sličica, { flip, white }) → { cv, ox, oy } (ox, oy = sidro: sredina stopal / sredina predmeta).
   ===================================================================== */
import { P, R } from './palette.js';

export class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = Array(w * h).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  /** Osenčena elipsa; r = [temno, srednje, svetlo] ali barva. */
  ell(cx, cy, rx, ry, r) {
    const a = Array.isArray(r) ? r : null;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / (rx + 0.35), v = (y - cy) / (ry + 0.35);
      if (u * u + v * v > 1) continue;
      const l = -u * 0.55 - v * 0.85;
      this.set(x, y, a ? (l > 0.42 ? a[2] : l < -0.38 ? a[0] : a[1]) : r);
    }
    return this;
  }
  /** Ud: debela črta od (x0, y0) do (x1, y1), debelina r0 → r1. */
  limb(x0, y0, x1, y1, r0, r1, r) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    const a = Array.isArray(r) ? r : [r, r, r], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const x = Math.min(x0, x1) - 6, X = Math.max(x0, x1) + 6, y = Math.min(y0, y1) - 6, Y = Math.max(y0, y1) + 6;
    void n;
    for (let j = Math.floor(y); j <= Y; j++) for (let i = Math.floor(x); i <= X; i++) {
      const t = Math.max(0, Math.min(1, ((i - x0) * dx + (j - y0) * dy) / (len * len))), px = x0 + dx * t, py = y0 + dy * t, q = r0 + (r1 - r0) * t;
      const ex = i - px, ey = j - py;
      if (ex * ex + ey * ey > q * q + 0.2) continue;
      const l = (-ex * 0.5 - ey * 0.85) / (q || 1);
      this.set(i, j, l > 0.5 ? a[2] : l < -0.4 ? a[0] : a[1]);
    }
    return this;
  }
  line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); return this; }
  poly(pts, c) {
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= xs[i + 1]; x++) this.set(x, y, c);
    }
    return this;
  }
  /** Temen rob okrog vsega narisanega. */
  outline(c = P.ink) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push(y * this.w + x);
    for (const k of add) this.d[k] = c;
    return this;
  }
  canvas({ flip = false, white = false } = {}) {
    const cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    const g = cv.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.d[y * this.w + x]; if (c) { g.fillStyle = white && c !== P.ink ? P.white : c; g.fillRect(flip ? this.w - 1 - x : x, y, 1, 1); } }
    return cv;
  }
}

/* ------------------------------------------------------------ Jamar (76 × 64, stopala 38, 52) */
const JX = 38, JY = 52;
/**
 * Poza: b = spust trupa, lean = nagib, f1/f2 = sprednje in zadnje stopalo [dx, dy], h1/h2 = roki [dx, dy] od ramen,
 * club = kot kija (stopinje, 0 = naprej, 90 = gor) ali null, look: 'boli' | 'veselo'. skin = { fur, club, up } (kozmetika in nadgradnje menjalca, glej lookOf).
 */
function jamar({ b = 0, lean = 0, f1 = [3, 0], f2 = [-3, 0], h1 = [5, 5], h2 = [-4, 6], club = 60, look = '', duck = 0, back = false, axe = false, hair = R.hair, skin = {} }) {
  const F = FURS[skin.fur] || FURS[''], C = CLUBS[skin.club] || CLUBS[''], up = skin.up || 0, kremen = hair !== R.hair;
  const p = new Px(76, 64), hx = JX - lean * 0.3, hipY = JY - 10 + b + duck * 0.4, sx = JX + lean * 0.6, sy = JY - 18 + b + duck;
  // zadnja roka in noga
  p.limb(sx - 2, sy + 1, sx + h2[0], sy + h2[1], 2, 1.8, [P.skinD, P.skinD, P.skin]);
  p.limb(hx - 2, hipY, JX + f2[0], JY - 2 + f2[1], 2.6, 2, [P.skinD, P.skinD, P.skin]);
  p.rect(JX + f2[0] - 2, JY - 1 + f2[1], 6, 2, P.skinD);
  if (up & 4 && !kremen) { p.ell(sx - 6, sy + 6, 4.6, 5.4, [P.woodD, P.wood, P.woodL]); p.line(sx - 9, sy + 3, sx - 4, sy + 9, P.hair).line(sx - 9, sy + 8, sx - 4, sy + 3, P.hair); }   // večja malha na hrbtu
  // kožuh
  p.limb(sx, sy + 2, hx, hipY - 1, 5.4, 5.8, F.r);
  for (const [x, y] of [[-3, 3], [2, 5], [-1, 8], [4, 2], [-4, 7], [3, 9]]) { p.set(sx + x, sy + y, F.spot).set(sx + x + 1, sy + y, F.spot); if (F.big) p.set(sx + x, sy + y + 1, F.spot); }
  for (let i = -6; i <= 5; i++) p.set(hx + i, hipY + 4 + ((i + 6) % 3 === 0 ? 1 : 0), F.r[1]).set(hx + i, hipY + 3, F.hem || F.r[1]);
  p.line(sx - 4, sy - 1, hx + 4, hipY - 4, F.sash || P.skinL);
  if (up & 32 && !kremen) p.ell(hx + 4, hipY + 1, 2.4, 2.4, [P.woodD, P.wood, P.cream]);                  // vrečka kamenčkov
  // sprednja noga
  p.limb(hx + 2, hipY + 1, JX + f1[0], JY - 2 + f1[1], 2.8, 2.2, R.skin);
  p.rect(JX + f1[0] - 2, JY - 1 + f1[1], 7, 2, P.skin); p.set(JX + f1[0] + 4, JY + f1[1], P.skinL);
  // glava: lasje, obraz, brada
  const gx = sx + 1 + lean * 0.5, gy = sy - 8 + duck * 0.2;
  if (back) {
    p.ell(gx - 1, gy, 8, 8, R.hair); p.ell(gx, gy + 6, 6, 4, R.hair);
    p.line(gx - 4, gy - 3, gx - 4, gy + 5, P.hairL).line(gx + 1, gy - 5, gx + 1, gy + 4, P.hairL);
  } else {
    p.ell(gx - 2, gy - 1, 8, 7.6, hair);
    for (const [x, y] of [[-9, -5], [-7, -8], [-2, -9], [3, -8], [-10, 1], [-9, 5]]) p.limb(gx + x * 0.6, gy + y * 0.6, gx + x, gy + y, 1.6, 0.8, hair);
    p.ell(gx + 3, gy + 1, 4.6, 5, R.skin);
    if (hair === R.hair) { p.ell(gx + 2.5, gy + 6, 5, 3.4, R.hair); p.set(gx + 6, gy + 4, P.hair).set(gx + 1, gy + 3, P.hair); }
    p.limb(gx + 7, gy + 1.5, gx + 8, gy + 2, 1.4, 1.2, [P.skinD, P.skin, P.skinL]);                        // nos
    p.line(gx + 1, gy - 4, gx + 7, gy - 4, P.hair).line(gx + 2, gy - 3, gx + 7, gy - 3, P.hair);               // obrvi
    if (look === 'boli') { p.line(gx + 3, gy - 2, gx + 5, gy, P.ink).line(gx + 5, gy - 2, gx + 3, gy, P.ink); p.rect(gx + 3, gy + 5, 3, 2, P.redD); }
    else {
      p.rect(gx + 3, gy - 2, 3, 3, P.white).set(gx + 5, gy - 1, P.ink).set(gx + 5, gy, P.ink);
      if (look === 'veselo') p.rect(gx + 2, gy + 4, 5, 2, P.white).line(gx + 2, gy + 6, gx + 6, gy + 6, P.redD); else p.line(gx + 3, gy + 5, gx + 6, gy + 5, P.redD);
    }
    p.ell(gx - 3, gy + 1.5, 1.4, 1.6, [P.skinD, P.skin, P.skin]);
    if (up & 1 && !kremen) p.ell(sx + 3, sy + 2, 1.6, 1.6, [P.redD, P.red, P.pink]);                        // srček na vratu
    if (up & 16 && !kremen) p.limb(gx - 6, gy + 2, gx - 8, gy - 12, 0.8, 0.8, [P.greenD, P.green, P.greenL]);   // trstika za sapo
  }
  // kij in sprednja roka
  const ax = sx + 2 + h1[0], ay = sy + 1 + h1[1];
  const weapon = () => {
    if (club == null) return;
    const a = (club * Math.PI) / 180, ux = Math.cos(a), uy = -Math.sin(a);
    const len = up & 8 ? 18 : 15, th = (up & 2 ? 4.2 : 3.3) * (C.thin || 1);
    p.limb(ax - ux * 2, ay - uy * 2, ax + ux * len, ay + uy * len, 1.1, axe ? 1.1 : th, axe ? R.wood : C.r);
    if (!axe && C.head) p.ell(ax + ux * (len - 2), ay + uy * (len - 2), th + 1.4, th + 1, C.head);
    if (!axe && C.knob) for (const o of [-2.4, 2.4]) p.ell(ax + ux * len - uy * o, ay + uy * len + ux * o, 2.4, 2.4, C.r);
    if (axe) { const bx = ax + ux * 13, by = ay + uy * 13; p.ell(bx, by, 4.4, 4.4, R.stone); p.set(bx - 1, by, P.stoneD).set(bx + 1, by + 1, P.stoneD); }
    else if (C.dot) for (const [t, o] of [[8, 2], [11, -3], [14, 2], [15, -1]]) p.set(ax + ux * t - uy * o, ay + uy * t + ux * o, C.dot);
  };
  if (hair !== R.hair) { p.ell(JX, JY - 10, 10, 10, R.stone); p.ell(JX, JY - 10, 3, 3, P.shade); for (const [x, y] of [[-5, -3], [4, 4], [3, -6], [-4, 5]]) p.set(JX + x, JY - 10 + y, P.stoneD).set(JX + x + 1, JY - 10 + y, P.stoneD); }
  weapon();
  p.limb(sx + 1, sy + 1, ax, ay, 2.4, 2, R.skin);
  p.ell(ax, ay, 1.8, 1.8, R.skin);
  return p.outline();
}
/* ------------------------------------------------------------ kozmetika (shared/cosmetics.js → ključi) */
export const FURS = {
  '': { r: R.fur, spot: P.hair },
  rjavo: { r: [P.woodD, P.hairL, P.wood], spot: P.woodD, sash: P.cream },
  leopardje: { r: [P.gold, P.yellow, P.cream], spot: P.ink, big: true, hem: P.gold },
  snezno: { r: [P.stoneL, P.white, P.white], spot: P.skyL, hem: P.stoneL, sash: P.sky },
  mamutovo: { r: [P.ink, P.redD, P.hairL], spot: P.woodD, big: true, hem: P.hair, sash: P.white },
  ognjeno: { r: [P.redD, P.red, P.orange], spot: P.yellow, hem: P.yellow, sash: P.ink },
  zlato: { r: [P.gold, P.yellow, P.white], spot: P.white, hem: P.gold, sash: P.red },
};
export const CLUBS = {
  '': { r: R.wood, dot: P.cream },
  grcasti: { r: [P.woodD, P.hair, P.hairL], dot: P.green, knob: true },
  kost: { r: [P.stoneL, P.cream, P.white], thin: 0.6, knob: true },
  bat: { r: R.wood, head: R.stone },
  ledeni: { r: [P.blue, P.sky, P.white], dot: P.white },
  obsidian: { r: [P.ink, P.purpleD, P.purple], dot: P.pink, head: [P.ink, P.shade, P.purple] },
};
/** Videz → pripona sprita: '@krzno.kij.nadgradnje'. */
export const lookOf = (c = {}, up = 0) => { const a = FURS[c.fur] ? c.fur : '', b = CLUBS[c.club] ? c.club : ''; return a || b || up ? `@${a}.${b}.${up}` : ''; };
const skinOf = s => { const [fur, club, up] = (s || '..0').split('.'); return { fur, club, up: +up }; };
const run = k => {                              // 6 sličic teka
  const a = (k / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  return { b: -Math.abs(s) * 1.6, lean: 3, f1: [c * 8, -Math.max(0, -s) * 6], f2: [-c * 8, -Math.max(0, s) * 6], h1: [4 - c * 4, 5 - Math.abs(c)], h2: [-2 + c * 5, 5], club: 62 + s * 8 };
};
const POSES = {
  stoji: [{}, { b: 0.6, h1: [5, 5.6] }, { b: 1, h1: [5, 6] }, { b: 0.6, h1: [5, 5.6] }],
  tek: [0, 1, 2, 3, 4, 5].map(run),
  skok: [{ f1: [5, -5], f2: [-4, -1], h1: [5, 0], h2: [-6, 0], club: 75, lean: 1 }],
  pada: [{ f1: [4, -3], f2: [-5, -5], h1: [4, -4], h2: [-6, -4], club: 100 }],
  zamah: [{ lean: -3, h1: [-5, -6], h2: [4, 3], club: 140, f1: [5, 0], f2: [-5, 0] }, { lean: 4, h1: [7, 0], h2: [-3, 4], club: 18, f1: [7, 0], f2: [-5, 0] }, { lean: 5, h1: [6, 6], h2: [-4, 4], club: -32, f1: [7, 0], f2: [-6, 0] }],
  dol: [{ f1: [4, -8], f2: [-4, -9], h1: [2, 9], h2: [1, 7], club: -90, lean: 1 }, { f1: [4, -8], f2: [-4, -9], h1: [2, 10], h2: [1, 8], club: -84, lean: 1, look: 'veselo' }],
  pocep: [{ duck: 8, b: 1, f1: [6, 0], f2: [-5, 0], h1: [6, 3], h2: [-3, 5], club: 24 }, { duck: 8, b: 1.6, f1: [3, 0], f2: [-7, 0], h1: [7, 4], h2: [-3, 5], club: 20 }],
  pleza: [{ back: true, h1: [3, -7], h2: [-4, -1], f1: [3, -2], f2: [-3, -6], club: null }, { back: true, h1: [3, -1], h2: [-4, -7], f1: [3, -6], f2: [-3, -2], club: null }],
  boli: [{ look: 'boli', lean: -4, h1: [6, -5], h2: [-7, -3], f1: [7, -3], f2: [-1, 0], club: 120 }],
  zmaga: [{ look: 'veselo', h1: [4, -8], h2: [-5, -7], club: 88 }, { look: 'veselo', h1: [5, -9], h2: [-6, -8], club: 70, b: -3, f1: [4, -4], f2: [-4, -3] }],
  kolo: [{ look: 'veselo', hair: R.red, b: -22, club: null, f1: [2, -22], f2: [-2, -23], h1: [7, -2], h2: [-6, -1] }, { look: 'veselo', hair: R.red, b: -22, club: null, f1: [-2, -23], f2: [2, -22], h1: [7, -5], h2: [-6, 1] }],   // Kremen na enokolesu
  plava: [{ lean: 6, f1: [-4, -3], f2: [-9, -6], h1: [9, -1], h2: [4, 6], club: 30 }, { lean: 6, f1: [-8, -6], f2: [-4, -2], h1: [4, 6], h2: [8, 0], club: -20 }],
  leti: [{ lean: 3, b: -2, f1: [7, -5], f2: [4, -4], h1: [7, 2], h2: [4, 4], club: 100 }, { lean: 4, b: -2, f1: [7, -5], f2: [4, -4], h1: [8, 0], h2: [4, 4], club: 12 }],
  mece: [{ lean: 3, h1: [8, -2], h2: [-5, 2], club: null, f1: [6, 0], f2: [-5, 0] }],
};

/* ------------------------------------------------------------ živali (pogled v desno) */
const EYE = (p, x, y, dead) => (dead ? p.set(x - 1, y - 1, P.ink).set(x + 1, y - 1, P.ink).set(x, y, P.ink).set(x - 1, y + 1, P.ink).set(x + 1, y + 1, P.ink) : p.rect(x - 1, y - 1, 2, 3, P.white).set(x, y, P.ink));
const legs4 = (p, k, xs, y, len, r, r0 = 1.8) => xs.forEach((x, i) => { const q = Math.sin((k / 4 + (i % 2 ? 0.5 : 0)) * Math.PI * 2); p.limb(x, y, x + q * 2.6, y + len - Math.max(0, -q) * 1.6, r0, r0 - 0.3, r); });
const MOBS = {
  rilcek: [30, 24, (p, k, d) => {
    legs4(p, k, [9, 13, 18, 22], 17, 4, [P.ink, P.woodD, P.hair], 1.6);
    p.ell(14, 13, 9, 6, R.boar); for (let i = 5; i < 22; i += 2) p.limb(i, 8, i - 1, 5 + (i % 4 ? 0 : 1), 1, 0.5, P.woodD);
    p.ell(22, 14, 5, 4.4, R.boar); p.limb(25, 16, 27, 16, 2, 1.8, [P.redD, P.pink, P.skinL]); p.set(28, 15, P.redD); p.line(23, 19, 25, 17, P.white).set(22, 18, P.white);
    p.limb(18, 9, 17, 6, 1.6, 0.6, P.hair); EYE(p, 22, 12, d); p.line(5, 11, 3, 8 + (k % 2), P.hair);
  }],
  skakavcek: [28, 30, (p, k, d) => {
    const air = k === 1;
    p.limb(10, 17, 3, air ? 13 : 19, 3, 0.8, R.green);
    p.limb(13, 20, air ? 10 : 12, air ? 25 : 26, 2.4, 1.6, [P.greenD, P.greenD, P.green]); p.limb(16, 20, air ? 20 : 17, air ? 24 : 26, 2.6, 1.6, R.green); p.rect(air ? 19 : 16, air ? 25 : 27, 5, 1, P.yellow); p.rect(air ? 9 : 11, air ? 26 : 27, 4, 1, P.gold);
    p.ell(14, 17, 5.6, 5.6, R.green); p.ell(16, 18, 3, 4, [P.gold, P.cream, P.white]);
    p.limb(16, 13, 18, 9, 3, 2.8, R.green); p.ell(20, 8, 5, 4, R.green); p.limb(22, 10, 25, 10, 1.8, 1.6, R.green); p.line(21, 12, 26, 12, P.redD);
    for (let i = 0; i < 4; i++) p.limb(15 - i * 2.6, 8 + i * 3, 12 - i * 2.8, 6 + i * 3.4, 1.2, 0.4, P.orange);
    p.limb(19, 16, 22, 17, 1.2, 1, P.greenD); EYE(p, 21, 7, d);
  }],
  zaletavec: [36, 28, (p, k, d) => {
    legs4(p, k, [8, 12, 19, 23], 20, 5, [P.blueD, P.blueD, P.blue], 2.3);
    p.limb(7, 15, 1, 19, 3, 0.8, R.blue); p.ell(14, 15, 9.5, 7, R.blue); for (const [x, y] of [[8, 12], [13, 10], [17, 14], [11, 16]]) p.ell(x, y, 1.2, 1, P.teal);
    p.ell(23, 12, 4, 8, [P.redD, P.orange, P.yellow]); for (let i = -2; i <= 2; i++) p.set(22, 12 + i * 3, P.redD);
    p.ell(27, 16, 5, 4.6, R.blue); p.limb(30, 17, 32, 18, 2, 1.5, R.blue);
    p.limb(26, 12, 31, 6, 1.3, 0.5, R.cream); p.limb(28, 12, 34, 8, 1.3, 0.5, R.cream); p.limb(31, 15, 34, 13, 1.1, 0.5, R.cream); EYE(p, 28, 15, d);
  }],
  pajek: [26, 18, (p, k, d) => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 6 + i * 2, o = (k ? 1 : 0) * (i % 2 ? 1 : -1); p.line(13 + s * 4, y, 13 + s * 9, y - 4 + o + i, P.shade).line(13 + s * 9, y - 4 + o + i, 13 + s * 11, y + 2 + i, P.shade); }
    p.ell(13, 8, 6, 5.4, R.purple); p.rect(11, 4, 4, 2, P.yellow).rect(12, 6, 2, 1, P.yellow); p.ell(13, 13, 3.6, 2.8, R.purple); EYE(p, 11, 13, d); EYE(p, 15, 13, d); p.set(12, 16, P.white).set(14, 16, P.white);
  }],
  pticek: [34, 24, (p, k, d) => {
    const up = k === 0;
    p.poly(up ? [[8, 12], [3, 1], [15, 6], [18, 12]] : [[8, 12], [2, 21], [14, 17], [18, 12]], P.gold);
    p.poly(up ? [[10, 12], [8, 1], [19, 7], [21, 12]] : [[10, 12], [8, 22], [19, 17], [21, 12]], P.orange); p.line(10, 12, 8, up ? 2 : 21, P.redD);
    p.ell(15, 12, 6, 3.4, [P.redD, P.orange, P.yellow]); p.limb(9, 12, 4, 12, 1.6, 0.5, P.orange);
    p.ell(23, 10, 3.4, 3, [P.redD, P.orange, P.yellow]); p.limb(21, 8, 17, 5, 1.4, 0.5, P.red); p.limb(26, 11, 31, 12, 1.4, 0.4, R.cream); EYE(p, 24, 9, d);
  }],
  netopir: [34, 22, (p, k, d) => {
    if (k === 2) {                // visi
      p.line(16, 0, 16, 3, P.shade).line(18, 0, 18, 3, P.shade); p.ell(17, 8, 4.6, 6, R.purple); p.poly([[13, 3], [9, 12], [15, 14]], P.purpleD); p.poly([[21, 3], [25, 12], [19, 14]], P.purpleD); p.ell(17, 14, 3.4, 3, R.purple); p.limb(15, 16, 14, 19, 1, 0.5, P.purple); p.limb(19, 16, 20, 19, 1, 0.5, P.purple);
      p.line(15, 14, 16, 14, P.ink).line(18, 14, 19, 14, P.ink); return;
    }
    const y = k ? 15 : 2;
    p.poly([[14, 8], [6, y], [1, y + 5], [5, 11], [8, 13], [14, 13]], P.purpleD); p.poly([[20, 8], [28, y], [33, y + 5], [29, 11], [26, 13], [20, 13]], P.purpleD); p.line(14, 8, 6, y, P.purple).line(20, 8, 28, y, P.purple);
    p.ell(17, 11, 4, 5, R.purple); p.limb(15, 6, 13, 3, 1.2, 0.5, P.purple); p.limb(19, 6, 21, 3, 1.2, 0.5, P.purple); EYE(p, 15, 9, d); EYE(p, 19, 9, d); p.set(16, 13, P.white).set(18, 13, P.white);
  }],
  oklepnik: [28, 22, (p, k, d) => {
    legs4(p, k, [8, 13, 18], 15, 4, [P.ink, P.woodD, P.hair], 1.3);
    p.ell(22, 14, 4, 3.4, [P.woodD, P.hairL, P.woodL]); p.limb(24, 12, 27, 8, 0.8, 0.5, P.hairL); EYE(p, 23, 13, d);
    p.ell(13, 11, 9, 7, R.stone); p.rect(4, 15, 18, 2, P.stoneD); p.line(13, 4, 13, 14, P.stoneD).line(8, 6, 7, 14, P.stoneD).line(18, 6, 19, 14, P.stoneD);
    for (const x of [6, 11, 16]) p.limb(x + 1, 5 + Math.abs(x - 11) * 0.4, x + 1, 2 + Math.abs(x - 11) * 0.4, 1.2, 0.4, R.cream);
  }],
  sluzavec: [28, 20, (p, k, d) => {
    const s = k ? 1 : 0;
    p.ell(14, 16, 10 + s, 2.6, R.teal); p.limb(21, 15, 23, 10, 2.4, 2, R.teal); p.line(23, 9, 22 + s, 4, P.teal).line(25, 9, 26 + s, 5, P.teal); p.rect(21 + s, 3, 2, 2, P.white).rect(25 + s, 4, 2, 2, P.white); if (!d) p.set(22 + s, 3, P.ink).set(26 + s, 4, P.ink);
    p.ell(12, 10, 7, 6.4, [P.redD, P.pink, P.white]); p.ell(12, 10, 4, 3.6, P.redD); p.ell(12, 10, 2.6, 2.2, P.pink); p.set(12, 10, P.redD);
  }],
};

/* ------------------------------------------------------------ hrana in predmeti (16 × 16, sidro 8, 15) */
const ITEMS = {
  jagoda: p => { p.ell(8, 10, 4, 4.6, R.red); p.poly([[3, 5], [13, 5], [8, 9]], P.green); for (const [x, y] of [[6, 10], [9, 11], [8, 13], [10, 9]]) p.set(x, y, P.yellow); },
  goba: p => { p.limb(8, 9, 8, 13, 2.2, 2.6, R.cream); p.ell(8, 7, 6, 4, R.red); p.rect(3, 9, 11, 1, P.redD); p.ell(6, 6, 1.2, 1, P.white); p.ell(10, 7, 1, 1, P.white); p.set(8, 4, P.white); },
  oreh: p => { p.ell(8, 10, 4.6, 4.6, R.wood); p.ell(8, 7, 4.8, 2.4, R.hair); p.limb(8, 5, 9, 3, 0.8, 0.8, P.hair); },
  jabolko: p => { p.ell(8, 10, 5, 4.6, R.red); p.set(8, 5, P.redD).line(8, 5, 9, 2, P.hair); p.ell(11, 4, 1.8, 1.2, P.green); p.set(6, 8, P.white); },
  jajce: p => { p.ell(8, 9, 4.4, 5.6, R.cream); for (const [x, y] of [[6, 10], [9, 7], [10, 11], [7, 13]]) p.set(x, y, P.teal); },
  riba: p => { p.ell(7, 9, 5, 3.2, R.sky); p.poly([[11, 9], [15, 5], [15, 13]], P.blue); p.set(4, 8, P.ink); p.line(7, 6, 9, 4, P.blue); },
  satovje: p => { p.poly([[4, 4], [12, 4], [15, 9], [12, 14], [4, 14], [1, 9]], P.yellow); for (const [x, y] of [[5, 6], [9, 6], [3, 9], [7, 9], [11, 9], [5, 12], [9, 12]]) p.rect(x, y, 2, 2, P.gold); p.rect(6, 4, 2, 1, P.white); p.rect(10, 14, 1, 1, P.orange); },
  stegno: p => { p.limb(11, 12, 14, 15, 1.2, 1.2, P.white); p.ell(14, 14, 1.4, 1.2, P.white); p.ell(7, 8, 5.4, 5, [P.woodD, P.wood, P.woodL]); p.set(5, 5, P.skinL); },
  klobasa: p => { for (const [y, q] of [[6, 0], [11, 2]]) { p.limb(3 + q, y, 11 + q, y, 2.2, 2.2, [P.redD, P.red, P.pink]); for (const i of [4, 7, 10]) p.line(i + q, y - 1, i + q - 1, y + 1, P.redD); } p.set(1, 7, P.woodD); },
  rebra: p => { p.ell(8, 9, 6, 4.4, [P.woodD, P.redD, P.red]); for (let i = 0; i < 4; i++) p.limb(3 + i * 3, 12, 4 + i * 3, 3, 0.9, 0.9, P.white); },
  krilo: p => { p.ell(6, 8, 4.4, 4, [P.hair, P.woodL, P.yellow]); p.limb(9, 10, 13, 6, 2, 1.4, [P.hair, P.woodL, P.yellow]); p.set(14, 5, P.white).set(14, 6, P.white); },
  polz: p => { p.ell(7, 8, 5, 5, [P.hair, P.wood, P.woodL]); p.ell(7, 8, 2.4, 2.4, P.hair); p.limb(9, 13, 14, 12, 1.6, 1.2, [P.hair, P.woodL, P.cream]); },
  pecenka: p => { p.ell(7, 9, 6.4, 5, [P.woodD, P.wood, P.woodL]); p.limb(11, 12, 14, 14, 1.4, 1.4, P.white); p.limb(2, 6, 0, 3, 1.2, 1.2, P.white); p.line(4, 6, 8, 5, P.skinL); p.set(6, 11, P.redD).set(9, 8, P.redD); },
  sekira: p => { p.limb(4, 14, 9, 5, 1.2, 1.2, R.wood); p.ell(10, 5, 4.4, 3.6, R.stone); p.line(7, 7, 11, 8, P.cream); },
  vreca: p => { p.ell(8, 10, 5.4, 5, R.wood); p.rect(5, 4, 6, 2, P.hair); p.ell(6, 3, 1.6, 1.4, R.stone); p.ell(10, 3, 1.6, 1.4, R.stone); p.line(5, 8, 11, 8, P.woodD); },
  oklep: p => { p.ell(8, 10, 6.4, 5, R.green); p.line(8, 5, 8, 14, P.greenD).line(3, 10, 13, 10, P.greenD).rect(2, 13, 13, 2, P.cream); },
  srcek: p => { p.ell(5, 7, 3.4, 3.4, R.red); p.ell(11, 7, 3.4, 3.4, R.red); p.poly([[2, 8], [14, 8], [8, 15]], P.red); p.set(4, 5, P.white).set(5, 5, P.white); },
  ura: p => { p.rect(3, 2, 10, 2, P.woodL).rect(3, 13, 10, 2, P.woodL); p.poly([[4, 4], [12, 4], [8, 9]], P.skyL); p.poly([[8, 8], [12, 13], [4, 13]], P.skyL); p.rect(6, 11, 5, 2, P.yellow).set(8, 8, P.yellow); },
  zob: p => { p.limb(8, 3, 8, 12, 4, 1, R.gold); p.limb(8, 4, 5, 2, 2, 2, R.gold); p.limb(8, 4, 11, 2, 2, 2, R.gold); p.set(6, 4, P.white).set(6, 5, P.white); },
};

/* ------------------------------------------------------------ svet */
const THINGS = {
  // ime: [w, h, ox, oy, riši(p, k)]
  kt0: [20, 44, 10, 43, p => { p.rect(5, 36, 10, 7, P.stoneD); totem(p, false); }],
  kt1: [20, 44, 10, 43, p => { p.rect(5, 36, 10, 7, P.stoneD); totem(p, true); }],
  izhodG: [46, 40, 23, 39, p => {      // vaški voziček
    p.limb(40, 26, 45, 18, 1.2, 1.2, R.wood); p.rect(4, 16, 34, 13, P.wood); for (let i = 0; i < 4; i++) p.rect(4, 19 + i * 3, 34, 1, P.hair); p.rect(4, 15, 34, 2, P.woodL); for (const x of [8, 20, 33]) p.rect(x, 12, 2, 17, P.hairL);
    for (const x of [11, 32]) { p.ell(x, 32, 6.6, 6.6, R.stone); p.ell(x, 32, 2, 2, P.hair); }
  }],
  izhodJ: [46, 48, 23, 47, p => {      // jamska vrata
    p.ell(23, 22, 21, 21, R.stone); p.rect(2, 22, 43, 26, P.stoneD); p.ell(23, 24, 14, 15, P.ink); p.rect(9, 24, 29, 24, P.ink);
    for (const [x, y] of [[5, 20], [10, 8], [22, 3], [34, 7], [40, 18], [4, 34], [41, 34]]) p.ell(x, y, 3.4, 3, R.stone);
    p.rect(17, 30, 12, 18, P.shade); p.rect(20, 34, 6, 14, P.gold);
  }],
  kapnik: [10, 15, 5, 14, p => { p.poly([[0, 0], [9, 0], [5, 15]], P.stone); p.line(2, 0, 4, 9, P.stoneL).line(7, 1, 5, 12, P.stoneD); }],
  kristal0: [20, 26, 10, 25, p => crystal(p, [P.purpleD, P.purple, P.pink])],
  kristal1: [20, 26, 10, 25, p => crystal(p, [P.teal, P.skyL, P.white])],
  panj: [20, 20, 10, 19, p => { p.ell(10, 11, 7, 7.4, R.gold); for (const y of [6, 10, 14]) p.line(4, y, 16, y, P.gold); p.ell(10, 13, 2, 2, P.ink); p.rect(8, 2, 4, 2, P.hair); }],
  panj1: [20, 20, 10, 19, p => { p.ell(10, 14, 7, 4.4, R.gold); p.poly([[3, 12], [6, 7], [9, 11], [12, 6], [17, 12]], P.gold); p.ell(10, 14, 4, 2, P.ink); }],
  cebele: [16, 14, 8, 7, (p, k) => { for (const [x, y] of k ? [[3, 4], [9, 2], [12, 8], [5, 10]] : [[5, 3], [11, 5], [8, 10], [2, 8]]) p.rect(x, y, 3, 2, P.yellow).set(x + 1, y, P.ink).set(x + 1, y + 1, P.ink).set(x + 1, y - 1, P.white); }],
  kamen: [8, 8, 4, 7, p => p.ell(4, 4, 2.8, 2.6, R.stone)],
  moj: [8, 8, 4, 7, p => p.ell(4, 4, 2.4, 2.4, R.stone)],
  storz: [12, 14, 6, 13, p => { p.ell(6, 7, 3.8, 5, R.hair); for (const y of [4, 7, 10]) p.line(3, y, 9, y, P.woodL); p.rect(5, 0, 2, 2, P.hair); }],
  skala: [16, 16, 8, 15, (p, k) => { p.ell(8, 8, 6.4, 6, R.stone); (k ? [[5, 6], [10, 10]] : [[10, 5], [6, 11]]).forEach(([x, y]) => p.ell(x, y, 1.4, 1.2, P.stoneD)); }],
  splav: [48, 14, 0, 0, p => { for (let i = 0; i < 4; i++) p.limb(2 + i * 0.1, 3 + i * 0, 45, 3, 2.6, 2.6, R.wood); p.limb(3, 8, 44, 8, 2.6, 2.6, R.wood); for (const x of [10, 24, 38]) p.rect(x, 0, 3, 11, P.cream); }],
  veja: [48, 14, 0, 0, p => { p.limb(3, 4, 44, 4, 3.4, 3, R.hair); for (const x of [4, 12, 22, 33, 42]) p.ell(x, 6, 4.6, 3, R.green); }],
  roka: [10, 16, 5, 8, p => { p.rect(3, 1, 4, 12, P.yellow); p.poly([[0, 9], [10, 9], [5, 15]], P.yellow); }],
  zvezda: [8, 8, 4, 4, p => p.rect(3, 0, 2, 8, P.yellow).rect(0, 3, 8, 2, P.yellow).rect(3, 3, 2, 2, P.white)],
};
function totem(p, on) {
  p.limb(10, 8, 10, 34, 6, 6.4, R.stone);
  const e = on ? P.yellow : P.shade;
  p.rect(5, 12, 4, 3, e).rect(12, 12, 4, 3, e); p.line(4, 10, 9, 11, P.stoneD).line(16, 10, 12, 11, P.stoneD); p.rect(9, 15, 3, 6, P.stoneL); p.rect(6, 25, 9, 3, on ? P.orange : P.shade); for (const x of [7, 10, 13]) p.set(x, 25, P.white);
  if (on) { p.ell(10, 3, 4, 3, R.fur); p.limb(10, 3, 10, 0, 2, 0.6, P.yellow); } else p.ell(10, 2, 3, 1.4, P.shade);
}
function crystal(p, r) {
  for (const [x, y, w, h] of [[5, 25, 3, 12], [15, 25, 3, 10], [10, 25, 4, 22]]) { p.poly([[x - w, y], [x - w, y - h + 4], [x, y - h], [x + w, y - h + 4], [x + w, y + 1]], r[1]); p.line(x - w + 1, y, x - w + 1, y - h + 5, r[2]).line(x, y, x, y - h + 1, r[2]).line(x + w, y, x + w, y - h + 5, r[0]); }
}

/* ------------------------------------------------------------ predpomnilnik */
const cache = new Map();
function build(full, k) {
  const [name, sk] = full.split('@');
  if (sk) { const axe = name.endsWith('+'), list = POSES[axe ? name.slice(0, -1) : name]; return { p: jamar({ ...list[k % list.length], axe, skin: skinOf(sk) }), ox: JX, oy: JY + 1 }; }
  if (POSES[name]) return { p: jamar(POSES[name][k % POSES[name].length]), ox: JX, oy: JY + 1 };
  if (name.endsWith('+') && POSES[name.slice(0, -1)]) return { p: jamar({ ...POSES[name.slice(0, -1)][k % POSES[name.slice(0, -1)].length], axe: true }), ox: JX, oy: JY + 1 };
  if (MOBS[name]) { const [w, h, f] = MOBS[name], p = new Px(w, h + 1), d = k >= 10; f(p, d ? k - 10 : k, d); return { p: p.outline(), ox: w >> 1, oy: h }; }
  if (ITEMS[name]) { const p = new Px(16, 16); ITEMS[name](p); return { p: p.outline(), ox: 8, oy: 15 }; }
  if (THINGS[name]) { const [w, h, ox, oy, f] = THINGS[name], p = new Px(w, h); f(p, k); return { p: p.outline(), ox, oy }; }
  throw new Error('sprite ' + name);
}
/** Registracija sprita (šefa iz bosses/*.draw.js): [w, h, ox, oy, riši(p, k)]. */
export function addSprite(name, def) { THINGS[name] = def; }
/** Registracija živali (sprites2.js): [w, h, riši(p, k, omamljen)], sidro spodaj na sredini. */
export const addMob = (name, def) => { MOBS[name] = def; };
export { EYE, legs4 };
export function spr(name, k = 0, { flip = false, white = false } = {}) {
  const id = `${name}|${k}|${flip ? 1 : 0}${white ? 1 : 0}`;
  let s = cache.get(id);
  if (!s) { const b = build(name, k); s = { cv: b.p.canvas({ flip, white }), ox: flip ? b.p.w - b.ox : b.ox, oy: b.oy }; cache.set(id, s); }
  return s;
}
/** Nariši sprite s sidrom na (x, y). */
export function put(ctx, name, k, x, y, o) { const s = spr(name, k, o); ctx.drawImage(s.cv, Math.round(x - s.ox), Math.round(y - s.oy)); }
export const frames = name => POSES[name]?.length || 1;
export const NAMES = { jamar: Object.keys(POSES), mobs: Object.keys(MOBS), items: Object.keys(ITEMS), things: Object.keys(THINGS) };
