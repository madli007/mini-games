/* =====================================================================
   Skupna »želvica« za široke proge (Dirka frnikol, Hrčkova dirka) — brez npm odvisnosti.
   Uporabljata jo tools/frnikole-tracks.mjs in tools/dirka-tracks.mjs.
   Track: proga v lokalnem okviru (naprej / desno); sproti zapiše sredinsko črto (path), širine,
   kontrolne točke in razcepe. build: želvica → JSON proge. dump: izris proge v ASCII.
   Po spremembi poženi oba generatorja: JSON-i Frnikol morajo ostati enaki (git diff).
   ===================================================================== */
import { heightChar } from '../../games/krogla/level.js';
import { THEMES } from '../../games/krogla/themes.js';

/* ===================================================================== */
/*  Želvica                                                              */
/* ===================================================================== */

export const D4 = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export const RAMP_UP = { N: '^', S: 'v', E: '>', W: '<' };
export const RAMP_DOWN = { N: 'v', S: '^', E: '<', W: '>' };

export class Track {
  constructor({ w = 5, rail = true } = {}) {
    this.tiles = new Map();
    this.c = 0; this.r = 0; this.dir = 'E'; this.h = 0; this.w = w; this.rail = rail;
    this.path = []; this.widths = []; this.cps = []; this.splits = []; this.grid = [];
    this.finish = -1; this.obj = {};
  }
  get dc() { return D4[this.dir][0]; }
  get dr() { return D4[this.dir][1]; }
  /** Lokalno (naprej f, desno s) → ploščica. */
  loc(f, s) { return [this.c + this.dc * f - this.dr * s, this.r + this.dr * f + this.dc * s]; }
  /** Lokalno → svetovna točka (središče ploščice; s je lahko decimalen). */
  wpt(f, s) { return [this.c + 0.5 + this.dc * f - this.dr * s, this.r + 0.5 + this.dr * f + this.dc * s]; }
  key(c, r) { return c + ',' + r; }
  /** Tla povozijo zid, zid se postavi le na prazno. */
  set(c, r, ch, h = this.h) {
    const k = this.key(c, r), old = this.tiles.get(k);
    if (ch === '#' && old) return this;
    this.tiles.set(k, { c, r, ch, h });
    return this;
  }
  clear(c, r) { this.tiles.delete(this.key(c, r)); return this; }
  bounds(w) { const lo = -Math.floor((w - 1) / 2); return [lo, lo + w - 1]; }
  /** Vrstica na trenutnem mestu: lateralno [a, b], z zidovoma ob strani. */
  row(a, b, ch, h, rail) {
    for (let s = a; s <= b; s++) { const [c, r] = this.loc(0, s); this.set(c, r, typeof ch === 'function' ? ch(s) : ch, h); }
    if (rail) for (const s of [a - 1, b + 1]) { const [c, r] = this.loc(0, s); this.set(c, r, '#', h); }
  }
  pt(lat = 0, w = this.w) { this.path.push(this.wpt(0, lat)); this.widths.push(w); return this; }
  at(c, r, dir, h = 0) { this.c = c; this.r = r; this.dir = dir; this.h = h; return this; }
  /** Naprej n ploščic. o: { w, down (koliko prvih je klančin navzdol), up (… navzgor), ch, rail, cp } */
  go(n, o = {}) {
    const w = this.w = o.w ?? this.w;
    const rail = o.rail ?? this.rail;
    const [a, b] = this.bounds(w);
    for (let i = 1; i <= n; i++) {
      this.c += this.dc; this.r += this.dr;
      let ch = o.ch || '.', h = this.h;
      if (o.down && i <= o.down) { ch = RAMP_DOWN[this.dir]; this.h -= 0.5; h = this.h; }
      const climb = !!o.up && i <= o.up;
      if (climb) ch = RAMP_UP[this.dir];
      this.row(a, b, ch, h, rail);
      if (climb) this.h += 0.5;
      this.pt((a + b) / 2, w);
      if (o.cp && i === o.cp) this.cp();
    }
    return this;
  }
  /** Lijak: širina se linearno spremeni iz w0 v w1 (ozko mesto, gneča). */
  funnel(n, w0, w1, o = {}) {
    for (let i = 1; i <= n; i++) {
      const w = Math.round(w0 + (w1 - w0) * (i / n));
      this.go(1, { ...o, w, down: o.down && i <= o.down ? 1 : 0 });
    }
    return this;
  }
  /** Zavoj: zapolni kvadrat okoli trenutnega mesta, zid na zunanji strani. */
  turn(dir, o = {}) {
    const w = o.w ?? this.w, rail = o.rail ?? this.rail;
    const [a, b] = this.bounds(w);
    for (let f = a; f <= b; f++) for (let s = a; s <= b; s++) { const [c, r] = this.loc(f, s); this.set(c, r, '.', this.h); }
    if (rail) for (let f = a - 1; f <= b + 1; f++) for (let s = a - 1; s <= b + 1; s++) {
      if (f >= a && f <= b && s >= a && s <= b) continue;
      const [c, r] = this.loc(f, s); this.set(c, r, '#', this.h);
    }
    this.dir = dir;
    // zid na zunanji strani zavoja (v novi smeri nazaj) ostane, vstop v novo smer se odpre z go()
    return this;
  }
  /** Stopnica: naslednja vrstica je nižja za dh (frnikola pade in pristane). */
  drop(dh) { this.h -= dh; return this; }
  /** Skok: klančina gor, prepad gap ploščic, pristanek dh nižje od vrha klančine. */
  jump(gap, dh, o = {}) {
    const w = this.w = o.w ?? this.w;
    const [a, b] = this.bounds(w);
    this.c += this.dc; this.r += this.dr;
    this.row(a, b, RAMP_UP[this.dir], this.h, o.rail ?? this.rail);
    this.h += 0.5; this.pt((a + b) / 2, w);
    for (let i = 0; i < gap; i++) { this.c += this.dc; this.r += this.dr; this.pt((a + b) / 2, w); }
    this.h -= dh;
    return this;
  }
  /**
   * Razcep: glavna pot naravnost (ožja, brez ograje, tvegana), stranska pot zavije vstran (daljša, z ograjo).
   * o: { len, side (+1 desno / −1 levo), out (odmik stranske poti), wMain, wAlt, mainCh(f, s), bump, bias, name, onMain(T, f) }
   */
  split(o) {
    const { len, side = 1, out = 4, wMain = 1, wAlt = 3, bump = 1, bias = 0.5, name = '' } = o;
    const W0 = this.w;
    const [mA, mB] = this.bounds(wMain);
    const altC = side * out;
    const [x0, x1] = this.bounds(wAlt);
    const bumpAt = f => (f < 2 || f > len - 3 ? 0 : f < 3 || f > len - 4 ? Math.min(1, bump) : bump);
    const from = this.path.length - 1;
    const alt = [];
    const uni = (extra = 0) => [Math.min(mA, altC + x0 + (side < 0 ? -extra : 0)), Math.max(mB, altC + x1 + (side > 0 ? extra : 0))];
    // pred razcepom se frnikole zberejo proti sredini (ožja ciljna širina)
    for (let k = Math.max(0, from - 2); k <= from; k++) this.widths[k] = Math.min(this.widths[k], 1.6);
    // razširitev (3 vrstice)
    for (let i = 0; i < 3; i++) {
      this.c += this.dc; this.r += this.dr;
      const [a, b] = uni();
      this.row(Math.min(a, this.bounds(W0)[0]), Math.max(b, this.bounds(W0)[1]), '.', this.h, true);
      this.pt(0, wMain);
      alt.push(this.wpt(0, altC * (i + 1) / 3));
    }
    // ločeni poti
    for (let f = 0; f < len; f++) {
      this.c += this.dc; this.r += this.dr;
      const h = this.h;
      for (let s = mA; s <= mB; s++) { const ch = o.mainCh ? o.mainCh(f, s) : '.'; const [c, r] = this.loc(0, s); if (ch) this.set(c, r, ch, h); }
      const off = altC + side * bumpAt(f);
      for (let s = off + x0; s <= off + x1; s++) { const [c, r] = this.loc(0, s); this.set(c, r, o.altCh || '.', h); }
      // notranji zid stranske poti šele od 2. vrstice (vstop brez čelnega zidu)
      for (const s of [off + x0 - 1, off + x1 + 1]) { const inner = side > 0 ? s === off + x0 - 1 : s === off + x1 + 1; if (inner && (f === 0 || f === len - 1)) continue; const [c, r] = this.loc(0, s); this.set(c, r, '#', h); }
      // vmesni del med potema pri večjem odmiku: zid ob stranski poti (ne ob glavni)
      if (o.onMain) o.onMain(this, f);
      this.pt(0, wMain);
      alt.push(this.wpt(0, off + (x0 + x1) / 2));
    }
    // združitev (2 vrstici)
    for (let i = 0; i < 2; i++) {
      this.c += this.dc; this.r += this.dr;
      const [a, b] = uni();
      this.row(Math.min(a, this.bounds(W0)[0]), Math.max(b, this.bounds(W0)[1]), '.', this.h, true);
      this.pt(0, wMain);
      alt.push(this.wpt(0, i === 0 ? altC : altC * 0.45));
    }
    // ena navadna vrstica za konec razcepa
    this.w = W0;
    this.go(1, { w: W0 });
    const to = this.path.length - 1;
    // točke glavne poti med from in to: širina glavne poti (alt ima svojo)
    this.splits.push({ from, to, alt, w: wAlt, bias, name });
    return this;
  }
  /** Kontrolna točka na trenutnem mestu (zadnja točka poti). */
  cp() { this.cps.push(this.path.length - 1); return this; }
  /** Ciljna črta na trenutnem mestu. */
  goal() { this.finish = this.path.length - 1; return this; }
  /** Startna mesta: 2 vrsti po 4 na zadnjih dveh vrsticah. */
  startGrid() {
    const n = this.path.length;
    for (const k of [n - 1, n - 2]) {
      const [px, pz] = this.path[k];
      for (const s of [-1.5, -0.5, 0.5, 1.5]) this.grid.push([px - this.dr * s * 0.9, pz + this.dc * s * 0.9]);
    }
    return this;
  }
  /** Zid čez celo širino za trenutno vrstico (konec iztoka, hrbet starta). */
  wall(f = 1) { const [a, b] = this.bounds(this.w); for (let s = a - 1; s <= b + 1; s++) { const [c, r] = this.loc(f, s); this.set(c, r, '#', this.h); } return this; }
  /** Objekt v lokalnih koordinatah (naprej f, desno s) — x, z se izračunata. */
  addL(kind, f, s, o) { const [x, z] = this.wpt(f, s); (this.obj[kind] ||= []).push({ x, z, ...o }); return this; }
  /** Ploščice v lokalnem pravokotniku (f0..f1, s0..s1) zamenjaj z znakom ch (npr. led, trak). */
  paint(f0, f1, s0, s1, ch) {
    for (let f = f0; f <= f1; f++) for (let s = s0; s <= s1; s++) {
      const [c, r] = this.loc(f, s); const t = this.tiles.get(this.key(c, r));
      if (t && t.ch !== '#') t.ch = typeof ch === 'function' ? ch(f, s, t) : ch;
    }
    return this;
  }
  /** Smer (dx, dz) v lokalnem okviru (naprej, desno). */
  ldir(f, s) { return [this.dc * f - this.dr * s, this.dr * f + this.dc * s]; }
}

/** Želvica → JSON proge (obreže, premakne koordinate, višine ≥ 0). */
export function build(T, meta) {
  const ts = [...T.tiles.values()];
  const c0 = Math.min(...ts.map(t => t.c)) - 1, r0 = Math.min(...ts.map(t => t.r)) - 1;
  const c1 = Math.max(...ts.map(t => t.c)) + 1, r1 = Math.max(...ts.map(t => t.r)) + 1;
  const W = c1 - c0 + 1, D = r1 - r0 + 1;
  const minH = Math.min(...ts.map(t => t.h));
  const base = -minH;
  const map = Array.from({ length: D }, () => Array(W).fill(' '));
  const hm = Array.from({ length: D }, () => Array(W).fill('0'));
  for (const t of ts) { map[t.r - r0][t.c - c0] = t.ch; hm[t.r - r0][t.c - c0] = heightChar(t.h + base); }
  const sx = -c0, sz = -r0;
  const P = p => [+(p[0] + sx).toFixed(3), +(p[1] + sz).toFixed(3)];
  const shift = o => { const n = { ...o }; n.x = +(n.x + sx).toFixed(3); n.z = +(n.z + sz).toFixed(3); if (typeof n.y === 'number') n.y += base; return n; };
  const L = {
    id: meta.id, name: meta.name, desc: meta.desc, look: meta.look, kind: meta.kind,
    theme: { ...THEMES[meta.theme], ...(meta.themeOver || {}) },
    target: meta.target,
    size: [W, D],
    map: map.map(r => r.join('')),
    hmap: hm.map(r => r.join('')),
    path: T.path.map(P), widths: T.widths, finish: T.finish, cps: [0, ...T.cps.filter(i => i > 0)],
    splits: T.splits.map(s => ({ ...s, alt: s.alt.map(P) })),
    grid: T.grid.map(P),
  };
  for (const [k, list] of Object.entries(T.obj)) L[k] = list.map(shift);
  if (meta.camYaw) L.camYaw = meta.camYaw;
  return L;
}

/** Izriši progo v ASCII (map + pot: C kontrolna točka, F cilj, + stranska pot). */
export function dump(L) {
  const P = new Map(L.path.map((p, i) => [Math.floor(p[0]) + ',' + Math.floor(p[1]), i === L.finish ? 'F' : L.cps.includes(i) ? 'C' : '*']));
  for (const s of L.splits || []) for (const p of s.alt) P.set(Math.floor(p[0]) + ',' + Math.floor(p[1]), '+');
  L.map.forEach((row, r) => console.log([...row].map((ch, c) => P.get(c + ',' + r) || ch).join('') + '  ' + L.hmap[r]));
}
