// LANE WARS — gibi.js: gibi likov iz delov kot čista logika (hoja brez drsenja, mirovanje, napad z udarcem ob času 0, padec) in napoved udarca iz stanja simulacije.
// Drža je ploščat objekt števil v enotah lika (noge pri y = 0, gleda desno); narisi() v slike.js jo pretvori v sliko.

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (q) => q * q * (3 - 2 * q);

/** Vrednost po ključih [čas, vrednost, 'udar'?]; odsek z 'udar' do svojega ključa pospešuje, ostali so mehki. */
export function kljuci(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t <= list[i][0]) { const [a, x] = list[i - 1], [b, y, how] = list[i], q = (t - a) / (b - a); return x + (y - x) * (how === 'udar' ? q * q : smooth(q)); }
  return list[list.length - 1][1];
}
/** Prehod med držama; kota orožja se vrtita po krajši poti. */
export function zmes(a, b, q) {
  if (q <= 0) return a; if (q >= 1) return b;
  const o = {}; for (const k in b) { const x = a[k] ?? 0; let d = b[k] - x; if (k === 'pr') d -= TAU * Math.round(d / TAU); o[k] = x + d * q; } return o;
}

/** Noga iz dveh členov: od kolka H do gležnja A; vrne koleno, dejanski gleženj in ali doseže. */
export function noga(hx, hy, ax, ay, l1, l2) {
  const far = Math.hypot(ax - hx, ay - hy), d = clamp(far, Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.01), g = Math.atan2(ay - hy, ax - hx), k = g - Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { kx: hx + l1 * Math.cos(k), ky: hy + l1 * Math.sin(k), ax: hx + d * Math.cos(g), ay: hy + d * Math.sin(g), doseze: far <= l1 + l2 + 0.05 };
}

/* Hoja: S = pot stopala na tleh, takt = največ korakov (ciklov) na sekundo, opora = delež cikla na tleh, dvig = višina stopala, nizko = počep, bob = nihanje kolka. */
export const HOJA = {
  kijas: { S: 17, takt: 3, opora: 0.42, dvig: 6, nizko: 3.4, bob: 1.1, nag: 0.13, roka: 0.4, zadnja: 0.75 },
  pracar: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.9, nag: 0.08, roka: 0.35, zadnja: 0.6 },
  zelvar: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.05, roka: 0.12, zadnja: 0.15 },
  mamut: { S: 21, takt: 1.9, opora: 0.5, dvig: 6, nizko: 3, bob: 1.1, nag: 0.03, zver: true },
};
/** Dolžina cikla pri hitrosti v (enot lika na sekundo): hitrejši lik dela daljše korake, ne hitrejših. */
export const cikel = (u, v = 0) => { const h = HOJA[u]; return Math.max(h.S / h.opora, v / h.takt); };

/** Stopalo v fazi p (0 = postavi na tla) glede na kolk: x, dvig gležnja, kot stopala, ali je na tleh. */
export function stopalo(h, L, p, prst = 5) {
  p -= Math.floor(p); const opora = h.S / L;
  if (p < opora) { const u = p / opora, a = u > 0.72 ? 0.55 * (u - 0.72) / 0.28 : 0; return { x: h.S * (0.5 - u) + prst * (1 - Math.cos(a)), y: -prst * Math.sin(a), k: a, tla: true }; }
  const u = (p - opora) / (1 - opora), a0 = 0.55, y0 = -prst * Math.sin(a0), x0 = -h.S / 2 + prst * (1 - Math.cos(a0));
  return { x: x0 + (h.S / 2 - x0) * smooth(u), y: y0 * (1 - u) - h.dvig * Math.sin(Math.PI * u), k: u < 0.55 ? a0 + (-0.28 - a0) * smooth(u / 0.55) : -0.28 * (1 - smooth((u - 0.55) / 0.45)), tla: false };
}

/** Mirna drža lika; o = okostje iz art/liki.js. */
function mirna(u, o) {
  const h = o.kolk;
  if (HOJA[u].zver) return { hx: 0, hy: -h + 0.8, nag: 0, gl: 0, jx: 0, jy: 0, jz: 0, kr: 0, kx: 0, ax: 3, ay: 0, ak: 0, bx: -2, by: 0, bk: 0, cx: -2, cy: 0, ck: 0, dx: 3, dy: 0, dk: 0, rot: 0, dol: 0 };
  return { hx: 0, hy: -h + 1, nag: 0.03, ax: 5, ay: 0, ak: 0, bx: -5, by: 0, bk: 0, ra: o.ra, rb: o.rb, rbx: 0, pr: 1.75, kamen: 1, sx: 0, sy: 0, sk: 0, rot: 0, dol: 0 };
}

export function mirovanje(u, o, p) {
  const P = mirna(u, o), s = Math.sin(p * TAU), z = Math.sin(p * TAU - 0.9);
  if (HOJA[u].zver) return { ...P, hy: P.hy - 0.5 * s, gl: 0.045 * z, jz: 0.03 * z, jy: -0.4 * s, kr: 0.03 * s };
  return { ...P, hy: P.hy - 0.35 - 0.45 * s, nag: P.nag + 0.02 * s, ra: P.ra + 0.06 * z, rb: P.rb - 0.07 * z, pr: P.pr + 0.1 * z, sy: 0.5 * z, sk: 0.012 * s };
}

/** Hoja v fazi p (0–1); L iz cikel(). zalet = mamut s spuščeno glavo. */
export function hoja(u, o, p, L, zalet = false) {
  const h = HOJA[u], P = mirna(u, o), op = h.S / L, s = Math.sin(TAU * p), low = Math.cos(2 * TAU * (p - op / 2));
  if (h.zver) {
    const set = (k, ph) => { const f = stopalo(h, L, p + ph, 4); P[k + 'x'] = f.x; P[k + 'y'] = f.y; P[k + 'k'] = f.k; };
    set('a', 0); set('b', 0.5); set('c', 0.32); set('d', 0.82);                  // a, b = sprednji nogi (bližnja, daljna), c, d = zadnji
    const w = Math.sin(TAU * p + 0.6), g = zalet ? 1.7 : 1;
    return { ...P, hy: -o.kolk + h.nizko + h.bob * g * low, nag: h.nag * g * w + (zalet ? 0.03 : 0), gl: (zalet ? 0.24 : 0) + 0.07 * Math.sin(2 * TAU * p + 1), jz: (zalet ? 0.2 : 0.06) + 0.05 * low, jy: 0.9 * Math.sin(2 * TAU * p - 0.8), kr: (zalet ? -0.16 : -0.05) + 0.04 * low };
  }
  const f = stopalo(h, L, p), b = stopalo(h, L, p + 0.5);
  return { ...P, hy: -o.kolk + h.nizko + h.bob * low, nag: h.nag + 0.03 * Math.cos(2 * TAU * p), ax: f.x, ay: f.y, ak: f.k, bx: b.x, by: b.y, bk: b.k,
    ra: P.ra + h.roka * Math.cos(TAU * p), rb: P.rb - h.zadnja * Math.cos(TAU * p), pr: P.pr + 0.5 * s, sx: 0.7 * s, sy: 0.9 * low, sk: 0.035 * s };
}

/* Napad: čas v ms simulacije, 0 = udarec (pri strelcu prihod izstrelka). od–do = dolžina giba, let = koliko prej izstrelek zapusti orožje. */
export const NAPAD = {
  kijas: { od: -360, do: 380, let: 0 }, pracar: { od: -900, do: 160, let: 240 }, zelvar: { od: -460, do: 480, let: 0 }, mamut: { od: -480, do: 620, let: 0 },
};
/** Zamah likov iz kode: od 0 (mirno) čez pripravo do 1 (udarec). */
export const KLASIK = { od: -170, do: 260 };
export const zamah = (t) => kljuci(t, [[-170, 0], [-60, 0], [0, 1, 'udar'], [70, 0.85], [260, 0]]);

export function napad(u, o, t) {
  const P = mirna(u, o), K = (...l) => kljuci(t, l);
  if (u === 'kijas') return { ...P, hx: K([-360, 0], [-120, -3.5], [0, 5, 'udar'], [70, 5.5], [380, 0]), hy: P.hy + K([-360, 0], [-120, 1.2], [0, 2.6, 'udar'], [90, 2.8], [380, 0]), nag: K([-360, 0.03], [-120, -0.26], [0, 0.34, 'udar'], [70, 0.4], [380, 0.03]),
    ra: K([-360, o.ra], [-130, -1.75], [-90, -1.85], [0, 1.0, 'udar'], [70, 1.22], [160, 1.15], [380, o.ra]), rb: K([-360, o.rb], [-120, -0.9], [0, 0.7, 'udar'], [380, o.rb]),
    ax: K([-360, 5], [-150, 4], [-10, 10.5], [140, 10.5], [380, 5]), ay: K([-360, 0], [-170, 0], [-90, -3.5], [0, 0, 'udar'], [170, 0], [270, -1.5], [380, 0]) };
  if (u === 'pracar') { // vrtenje prače nad glavo, izmet ob −240, kamen prileti ob 0
    const q = clamp((t + 780) / 540, 0, 1), spin = 1.75 - TAU * 3 * q * q * (1.5 - 0.5 * q);
    return { ...P, hx: K([-900, 0], [-420, -2.5], [-240, 3.5, 'udar'], [-150, 3.5], [160, 0]), hy: P.hy + K([-900, 0], [-420, 1], [-240, 1.8, 'udar'], [160, 0]), nag: K([-900, 0.03], [-420, -0.2], [-240, 0.26, 'udar'], [-170, 0.3], [160, 0.03]),
      ra: K([-900, o.ra], [-700, -1.35], [-330, -1.7], [-240, -0.25, 'udar'], [-170, 0.35], [160, o.ra]), rb: K([-900, o.rb], [-500, -1.1], [-240, 0.8, 'udar'], [160, o.rb]),
      ax: K([-900, 5], [-420, 5], [-250, 9], [-110, 9], [160, 5]), ay: K([-420, 0], [-330, -2.5], [-245, 0, 'udar'], [-100, 0], [30, -1.2], [160, 0]),
      pr: t < -240 ? spin : K([-240, -0.55], [-130, 0.9], [160, 1.75]), kamen: t < -240 || t > 120 ? 1 : 0 };
  }
  if (u === 'zelvar') return { ...P, hx: K([-460, 0], [-150, -3], [0, 5.5, 'udar'], [110, 6], [480, 0]), hy: P.hy + K([-460, 0], [-150, 0.5], [0, 2.2, 'udar'], [130, 2.4], [480, 0]), nag: K([-460, 0.03], [-150, -0.2], [0, 0.24, 'udar'], [110, 0.27], [480, 0.03]),
    ra: P.ra, rb: K([-460, o.rb], [-170, -1.75], [-120, -1.8], [0, 0.55, 'udar'], [90, 0.72], [480, o.rb]), rbx: K([-460, 0], [-150, -2], [0, 7, 'udar'], [130, 7], [480, 0]), sx: K([-460, 0], [-150, -4], [0, -5, 'udar'], [130, -4], [480, 0]), sy: K([-460, 0], [-150, 2], [0, 6, 'udar'], [130, 6], [480, 0]), sk: K([-460, 0], [-150, -0.12], [0, 0.2, 'udar'], [130, 0.2], [480, 0]),
    ax: K([-460, 5], [-190, 4], [-20, 10], [200, 10], [480, 5]), ay: K([-220, 0], [-110, -3], [0, 0, 'udar'], [220, 0], [350, -1.2], [480, 0]) };
  return { ...P, hx: K([-480, 0], [-160, -5], [0, 8, 'udar'], [130, 8.5], [620, 0]), hy: P.hy + K([-480, 0], [-160, -0.2], [0, 1.6, 'udar'], [130, 2], [620, 0]), nag: K([-480, 0], [-160, -0.13], [0, 0.09, 'udar'], [130, 0.08], [620, 0]),
    gl: K([-480, 0], [-280, 0.22], [-130, 0.3], [0, -0.42, 'udar'], [120, -0.46], [620, 0]), jz: K([-480, 0], [-160, -0.2], [0, 0.26, 'udar'], [130, 0.26], [620, 0]), kr: K([-480, 0], [-160, -0.18], [0, 0.3, 'udar'], [620, 0]), kx: K([-480, 0], [-160, -8], [0, 9, 'udar'], [130, 9], [500, 0]),
    ax: K([-480, 3], [-260, 3], [-20, 10], [240, 10], [560, 3]), ay: K([-300, 0], [-150, -9], [0, 0, 'udar'], [260, 0], [400, -2.5], [560, 0]), bx: K([-480, -2], [-160, -5], [0, 3], [240, 3], [620, -2]), cx: K([-480, -2], [-160, 1], [0, -8], [130, -8], [620, -2]), dx: K([-480, 3], [-160, 6], [0, -3], [130, -3], [620, 3]) };
}

/** Padec: t v ms od smrti; vsak lik pade po svoje, na koncu obleži. */
export const PADEC = 1300;                             // zadnjih 350 ms izginja
export function padec(u, o, t) {
  const P = mirna(u, o), K = (...l) => kljuci(t, l);
  if (u === 'kijas') return { ...P, rot: K([0, 0], [90, -0.12], [430, -1.5, 'udar'], [520, -1.4], [620, -1.5]), dol: K([0, 0], [430, -6, 'udar'], [520, -7.5], [620, -6]), nag: K([0, -0.1], [200, -0.3], [430, 0.05], [620, 0]), ra: K([0, o.ra], [220, -1.2], [430, -0.9], [540, -0.3], [640, -0.45]), rb: K([0, o.rb], [220, -1.6], [430, -1.5], [640, -0.4]), ax: K([0, 5], [260, 10], [620, 4]), ay: K([0, 0], [260, -7], [620, -1]), bx: K([0, -5], [620, -3]), by: K([0, 0], [430, -3], [620, 0]) };
  if (u === 'pracar') return { ...P, kamen: 0, hy: P.hy + K([0, 0], [230, 9], [620, 9]), dol: K([230, 0], [620, -5]), nag: K([0, -0.15], [230, 0.1], [330, 0.15], [620, 1.45, 'udar'], [700, 1.36], [780, 1.42]), ra: K([0, o.ra], [230, 1.3], [620, -0.6], [780, -0.2]), rb: K([0, o.rb], [230, 0.4], [620, -1.2]), pr: K([0, 1.75], [620, 0.4]), ax: K([0, 5], [230, 4], [620, 2]), bx: K([0, -5], [230, -10], [620, -11]), bk: K([0, 0], [230, 0.9]), hx: K([0, 0], [230, -1], [620, 1]) };
  if (u === 'zelvar') return { ...P, rot: K([0, 0], [160, 0.05], [560, 1.42, 'udar'], [640, 1.35], [720, 1.42]), dol: K([0, 0], [560, -9, 'udar'], [720, -9]), hy: P.hy + K([0, 0], [260, 2]), nag: K([0, -0.12], [220, 0.12], [560, 0]), rb: K([0, o.rb], [300, -1.7], [560, -1.2]), sx: K([0, 0], [300, 2], [560, -2]), sy: K([0, 0], [560, 3]), sk: K([0, 0], [560, -0.05]), bx: K([0, -5], [560, -6]), by: K([0, 0], [300, 0], [560, -3], [720, 0]) };
  return { ...P, hy: P.hy + K([0, 0], [260, 6], [620, 15, 'udar'], [700, 14.2], [800, 15]), nag: K([0, -0.06], [260, 0.17], [620, 0.05], [800, 0.03]), gl: K([0, -0.3], [260, -0.05], [640, 0.38, 'udar'], [740, 0.3], [840, 0.35]), ax: K([0, 3], [260, -7], [620, 13]), ay: K([0, 0], [260, 0], [430, -3], [620, 0]), ak: K([0, 0], [260, 0.8], [620, 0]), bx: K([0, -2], [300, -9], [620, 9]), bk: K([0, 0], [300, 0.8], [620, 0]), cx: K([0, -2], [620, -15]), dx: K([0, 3], [620, -10]),
    jx: K([0, 0], [260, 3], [680, 27]), jy: K([0, 0], [200, -5], [680, 28, 'udar'], [760, 26], [840, 28]), jz: K([0, 0], [260, 0.3], [680, 1.5], [840, 1.42]), kr: K([0, 0], [260, -0.6], [680, -1.3]) };
}

/** Čez koliko korakov (1 = naslednji) enota udari; Infinity, če ji to zdaj ne kaže. Samo za prikaz, stanja ne spreminja.
 *  x0, y0 = položaj enote in nasprotnikovega čela pred zadnjim korakom, b = nasprotnikovo čelo ali null. */
export function doUdarca(d, a, len, b, x0 = a.x, y0 = b?.x) {
  const cd = Math.max(1, a.cd), gap = Math.min(b ? len - a.x - b.x : Infinity, len - a.x) - d.range;
  if (gap <= 0) return a.cd === 0 && len - x0 - (b ? y0 : 0) <= d.range ? Infinity : cd;      // v dosegu, pa ni udarila: dim ji zapira pogled
  const v = a.x - x0 + (b && len - a.x - b.x - d.range === gap ? Math.max(0, b.x - y0) : 0);
  return v > 0 ? Math.max(cd, Math.ceil(gap / v) + 1) : Infinity;
}
