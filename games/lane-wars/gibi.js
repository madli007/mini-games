// LANE WARS — gibi.js: gibi likov iz delov kot čista logika (hoja brez drsenja, mirovanje, napad z udarcem ob času 0, padec) in napoved udarca iz stanja simulacije.
// Drža je ploščat objekt števil v enotah lika (noge pri y = 0, gleda desno); narisi() v lutke.js jo pretvori v sliko.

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
  const o = {}; for (const k in b) { const x = a[k] ?? 0; let d = b[k] - x; const m = k === 'pr' ? TAU : k === 'kot' ? TAU / 12 : 0; if (m) d -= m * Math.round(d / m); o[k] = x + d * q; } return o;
}

/** Kolk noge v enotah lika pri drži P; jezdec topa (L.peski) hodi ob vozilu. */
export const kolk = (L, P, [jx, jy]) => [P.hx + jx * Math.cos(P.nag) - jy * Math.sin(P.nag) + (L.peski ? P.jx : 0), P.hy + jx * Math.sin(P.nag) + jy * Math.cos(P.nag) + (L.peski ? P.jy : 0)];

/** Noga iz dveh členov: od kolka H do gležnja A; vrne koleno, dejanski gleženj in ali doseže. */
export function noga(hx, hy, ax, ay, l1, l2) {
  const far = Math.hypot(ax - hx, ay - hy), d = clamp(far, Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.01), g = Math.atan2(ay - hy, ax - hx), k = g - Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { kx: hx + l1 * Math.cos(k), ky: hy + l1 * Math.sin(k), ax: hx + d * Math.cos(g), ay: hy + d * Math.sin(g), doseze: far <= l1 + l2 + 0.05 };
}

/** Tip giba vsake enote; enote istega tipa se gibljejo enako, le z drugačnimi merami. */
export const TIP = {
  kijas: 'sekac', pracar: 'praca', zelvar: 'scit', mamut: 'jezdec', mecevalec: 'sekac', lokostrelec: 'lok', scitonosa: 'scit', vitez: 'jezdec', sabljac: 'sekac', musketir: 'puska', grenadir: 'met', top: 'top',
  pesak: 'puska', ostrostrelec: 'puska', vozilo: 'vozilo', tank: 'vozilo', droid: 'sekac', laser: 'puska', plazma: 'scit', mech: 'mech',
  jezar: 'scit', oven: 'jezdec', rudar: 'sekac', plug: 'vozilo', golem: 'scit', ribic: 'met', harpunar: 'puska', ladijski: 'top', potapljac: 'puska', ionar: 'puska',
  lovec: 'sekac', stepar: 'jezdec', konjenik: 'jezdec', motorist: 'vozilo', kiborg: 'sekac',
};

/* Hoja: S = pot stopala na tleh, takt = največ korakov (ciklov) na sekundo, opora = delež cikla na tleh, dvig = višina stopala, nizko = počep, bob = nihanje kolka.
   Kolesa: r = polmer, naper = simetrija kolesa (cikel je mnogokratnik razmika, da se kolo ob ponovitvi ne zatakne). */
export const HOJA = {
  kijas: { S: 17, takt: 3, opora: 0.42, dvig: 6, nizko: 3.4, bob: 1.1, nag: 0.13, roka: 0.4, zadnja: 0.75 },
  pracar: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.9, nag: 0.08, roka: 0.35, zadnja: 0.6 },
  zelvar: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.05, roka: 0.12, zadnja: 0.15 },
  mamut: { S: 21, takt: 1.9, opora: 0.5, dvig: 6, nizko: 3, bob: 1.1, nag: 0.03, zver: true },
  mecevalec: { S: 15.5, takt: 3, opora: 0.42, dvig: 6, nizko: 4.2, bob: 1, nag: 0.12, roka: 0.35, zadnja: 0.7 },
  lokostrelec: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.9, nag: 0.08, roka: 0.12, zadnja: 0.12 },
  scitonosa: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.05, roka: 0.1, zadnja: 0.12 },
  vitez: { S: 23, takt: 2.1, opora: 0.42, dvig: 8, nizko: 4, bob: 1.6, nag: 0.05, zver: true },
  sabljac: { S: 17, takt: 3, opora: 0.42, dvig: 6, nizko: 3.6, bob: 1, nag: 0.12, roka: 0.35, zadnja: 0.7 },
  musketir: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.9, nag: 0.06, roka: 0.05, zadnja: 0 },
  grenadir: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.06, roka: 0.25, zadnja: 0.4 },
  top: { S: 14, takt: 2.8, opora: 0.5, dvig: 4, nizko: 3.6, bob: 0.7, nag: 0, r: 17, naper: 12 },
  pesak: { S: 16, takt: 3, opora: 0.42, dvig: 5.5, nizko: 3.6, bob: 1, nag: 0.13, roka: 0.06, zadnja: 0 },
  ostrostrelec: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.8, nag: 0.1, roka: 0.04, zadnja: 0 },
  vozilo: { r: 7.5, naper: 1, pot: 45, bob: 0.35 },
  tank: { r: 6, naper: 6, pot: 50, bob: 0.3 },
  droid: { S: 17, takt: 3, opora: 0.42, dvig: 6, nizko: 3.4, bob: 0.7, nag: 0.1, roka: 0.35, zadnja: 0.7 },
  laser: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.8, nag: 0.06, roka: 0.04, zadnja: 0 },
  plazma: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.05, roka: 0.1, zadnja: 0.12 },
  mech: { S: 29, takt: 1.7, opora: 0.52, dvig: 9, nizko: 5, bob: 1.6, nag: 0.03, roka: 0.05, zadnja: 0, peta: 0.3 },
  jezar: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.05, roka: 0.12, zadnja: 0.15 },
  oven: { S: 19, takt: 2.3, opora: 0.46, dvig: 6, nizko: 3.5, bob: 1.4, nag: 0.04, zver: true },
  rudar: { S: 12.5, takt: 3, opora: 0.48, dvig: 4, nizko: 4.2, bob: 1.1, nag: 0.08, roka: 0.25, zadnja: 0.4 },
  plug: { r: 7, naper: 1, pot: 45, bob: 0.35 },
  golem: { S: 11.5, takt: 3, opora: 0.5, dvig: 3.6, nizko: 4.4, bob: 1.2, nag: 0.05, roka: 0.1, zadnja: 0.12 },
  ribic: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.9, nag: 0.08, roka: 0.3, zadnja: 0.5 },
  harpunar: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.9, nag: 0.06, roka: 0.05, zadnja: 0 },
  ladijski: { S: 14, takt: 2.8, opora: 0.5, dvig: 4, nizko: 3.6, bob: 0.7, nag: 0, r: 17, naper: 12 },
  potapljac: { S: 14.5, takt: 3, opora: 0.45, dvig: 5, nizko: 3.8, bob: 0.8, nag: 0.07, roka: 0.04, zadnja: 0 },
  ionar: { S: 15, takt: 3, opora: 0.44, dvig: 5, nizko: 3.8, bob: 0.8, nag: 0.06, roka: 0.04, zadnja: 0 },
  lovec: { S: 17, takt: 3, opora: 0.42, dvig: 6, nizko: 3.4, bob: 1.1, nag: 0.15, roka: 0.4, zadnja: 0.75 },
  stepar: { S: 24, takt: 2.2, opora: 0.42, dvig: 8, nizko: 4, bob: 1.8, nag: 0.06, zver: true },
  konjenik: { S: 17, takt: 2.7, opora: 0.42, dvig: 6, nizko: 3, bob: 1.3, nag: 0.05, zver: true },
  motorist: { r: 8, naper: 1, pot: 50, bob: 0.5 },
  kiborg: { S: 17, takt: 3, opora: 0.42, dvig: 6, nizko: 3.4, bob: 0.8, nag: 0.12, roka: 0.35, zadnja: 0.7 },
};
/** Dolžina cikla pri hitrosti v (enot lika na sekundo): hitrejši lik dela daljše korake, ne hitrejših. */
export const cikel = (u, v = 0) => {
  const h = HOJA[u], L = Math.max(h.S ? h.S / h.opora : h.pot, h.takt ? v / h.takt : 0), k = h.r && h.r * TAU / h.naper;
  return k ? Math.ceil(L / k - 1e-9) * k : Math.round(L);
};

/** Stopalo v fazi p (0 = postavi na tla) glede na kolk: x, dvig gležnja, kot stopala, ali je na tleh. */
export function stopalo(h, L, p, prst = 5) {
  p -= Math.floor(p); const opora = h.S / L, a0 = h.peta || 0.55;
  if (p < opora) { const u = p / opora, a = u > 0.72 ? a0 * (u - 0.72) / 0.28 : 0; return { x: h.S * (0.5 - u) + prst * (1 - Math.cos(a)), y: -prst * Math.sin(a), k: a, tla: true }; }
  const u = (p - opora) / (1 - opora), y0 = -prst * Math.sin(a0), x0 = -h.S / 2 + prst * (1 - Math.cos(a0));
  return { x: x0 + (h.S / 2 - x0) * smooth(u), y: y0 * (1 - u) - h.dvig * Math.sin(Math.PI * u), k: u < 0.55 ? a0 + (-0.28 - a0) * smooth(u / 0.55) : -0.28 * (1 - smooth((u - 0.55) / 0.45)), tla: false };
}

/** Mirna drža lika; o = okostje iz art/liki.js. */
function mirna(u, o) {
  const h = o.kolk, tip = TIP[u];
  if (tip === 'vozilo') return { hx: 0, hy: -h, nag: 0, kot: 0, cx: 0, kz: 0, ky: 0, zar: 0, rot: 0, dol: 0, tema: 0 };
  if (tip === 'top') return { hx: 0, hy: -h, nag: 0, kot: 0, cx: 0, kz: o.kz, jx: 0, jy: 0, jz: 0, ax: 5, ay: 0, ak: 0, bx: -5, by: 0, bk: 0, rot: 0, dol: 0, tema: 0 };
  if (HOJA[u].zver) return { hx: 0, hy: -h + 0.8, nag: 0, gl: 0, jx: 0, jy: 0, jz: 0, kr: o.kr || 0, kx: 0, ax: 3, ay: 0, ak: 0, bx: -2, by: 0, bk: 0, cx: -2, cy: 0, ck: 0, dx: 3, dy: 0, dk: 0, rot: 0, dol: 0 };
  return { hx: 0, hy: -h + 1, nag: 0.03, ax: 5, ay: 0, ak: 0, bx: -5, by: 0, bk: 0, ra: o.ra, rb: o.rb, rax: 0, rbx: 0, nateg: 0, zar: 0, pr: 1.75, kamen: 1, sx: 0, sy: 0, sk: 0, rot: 0, dol: 0 };
}

export function mirovanje(u, o, p) {
  const P = mirna(u, o), s = Math.sin(p * TAU), z = Math.sin(p * TAU - 0.9);
  if (TIP[u] === 'vozilo') return { ...P, hy: P.hy - 0.2 * s, kz: 0.012 * z };                  // motor teče
  if (TIP[u] === 'top') return { ...P, jy: -0.4 * s, jz: 0.03 * z };
  if (HOJA[u].zver) return { ...P, hy: P.hy - 0.5 * s, gl: 0.045 * z, jz: 0.03 * z, jy: -0.4 * s, kr: P.kr + 0.03 * s };
  return { ...P, hy: P.hy - 0.35 - 0.45 * s, nag: P.nag + 0.02 * s, ra: P.ra + 0.06 * z, rb: P.rb - 0.07 * z, pr: P.pr + 0.1 * z, sy: 0.5 * z, sk: 0.012 * s };
}

/** Hoja v fazi p (0–1); L iz cikel(). zalet = mamut s spuščeno glavo. */
export function hoja(u, o, p, L, zalet = false) {
  const h = HOJA[u], P = mirna(u, o), op = h.S / L, s = Math.sin(TAU * p), low = Math.cos(2 * TAU * (p - op / 2));
  if (TIP[u] === 'vozilo') return { ...P, kot: p * L / h.r, hy: P.hy + h.bob * Math.sin(3 * TAU * p), nag: 0.006 * Math.sin(2 * TAU * p), kz: 0.015 * low, cx: 0.3 * s };
  if (h.zver) {
    const set = (k, ph) => { const f = stopalo(h, L, p + ph, 4); P[k + 'x'] = f.x; P[k + 'y'] = f.y; P[k + 'k'] = f.k; };
    set('a', 0); set('b', 0.5); set('c', 0.32); set('d', 0.82);                  // a, b = sprednji nogi (bližnja, daljna), c, d = zadnji
    const w = Math.sin(TAU * p + 0.6), g = zalet ? 1.7 : 1;
    return { ...P, hy: -o.kolk + h.nizko + h.bob * g * low, nag: h.nag * g * w + (zalet ? 0.03 : 0), gl: (zalet ? 0.24 : 0) + 0.07 * Math.sin(2 * TAU * p + 1), jz: (zalet ? 0.2 : 0.06) + 0.05 * low, jy: 0.9 * Math.sin(2 * TAU * p - 0.8), kr: (zalet ? (o.kr ? 0 : -0.16) : P.kr - 0.05) + 0.04 * low };
  }
  const f = stopalo(h, L, p), b = stopalo(h, L, p + 0.5);
  if (TIP[u] === 'top') return { ...P, kot: p * L / h.r, jy: h.nizko + h.bob * low, jz: 0.1 + 0.03 * low, kz: P.kz + 0.012 * s, ax: f.x, ay: f.y, ak: f.k, bx: b.x, by: b.y, bk: b.k };
  return { ...P, hy: -o.kolk + h.nizko + h.bob * low, nag: h.nag + 0.03 * Math.cos(2 * TAU * p), ax: f.x, ay: f.y, ak: f.k, bx: b.x, by: b.y, bk: b.k,
    ra: P.ra + h.roka * Math.cos(TAU * p), rb: P.rb - h.zadnja * Math.cos(TAU * p), pr: P.pr + 0.5 * s, sx: 0.7 * s, sy: 0.9 * low, sk: 0.035 * s };
}

/* Napad: čas v ms simulacije, 0 = udarec (pri strelcu prihod izstrelka). od–do = dolžina giba, let = koliko prej izstrelek zapusti orožje. */
const SEK = { od: -360, do: 380, let: 0 }, SCIT = { od: -460, do: 480, let: 0 }, JEZ = { od: -480, do: 620, let: 0 }, strel = (let_, prej = 420, potem = 420) => ({ od: -let_ - prej, do: potem - let_, let: let_ });
export const NAPAD = {
  kijas: SEK, pracar: { od: -900, do: 160, let: 240 }, zelvar: SCIT, mamut: JEZ, mecevalec: SEK, lokostrelec: { od: -960, do: 180, let: 240 }, scitonosa: SCIT, vitez: JEZ,
  sabljac: SEK, musketir: strel(120), grenadir: { od: -800, do: 160, let: 260 }, top: strel(190, 600, 620), pesak: strel(90), ostrostrelec: strel(90, 560), vozilo: strel(90, 200), tank: strel(190, 300, 560),
  droid: SEK, laser: strel(0), plazma: SCIT, mech: strel(0, 560, 520),
  jezar: SCIT, oven: JEZ, rudar: SEK, plug: strel(90, 200), golem: SCIT, ribic: { od: -800, do: 160, let: 260 }, harpunar: strel(160), ladijski: strel(190, 600, 620), potapljac: strel(200, 520), ionar: strel(0),
  lovec: SEK, stepar: JEZ, konjenik: JEZ, motorist: strel(90, 200), kiborg: SEK,
};
/** Zamah likov iz kode: od 0 (mirno) čez pripravo do 1 (udarec). */
export const KLASIK = { od: -170, do: 260 };
export const zamah = (t) => kljuci(t, [[-170, 0], [-60, 0], [0, 1, 'udar'], [70, 0.85], [260, 0]]);

export function napad(u, o, t) {
  const P = mirna(u, o), tip = TIP[u], K = (...l) => kljuci(t, l), S = (...l) => kljuci(t + NAPAD[u].let, l);        // S: ključi glede na strel
  if (tip === 'sekac') return { ...P, hx: K([-360, 0], [-120, -3.5], [0, 5, 'udar'], [70, 5.5], [380, 0]), hy: P.hy + K([-360, 0], [-120, 1.2], [0, 2.6, 'udar'], [90, 2.8], [380, 0]), nag: K([-360, 0.03], [-120, -0.26], [0, 0.34, 'udar'], [70, 0.4], [380, 0.03]),
    ra: K([-360, o.ra], [-130, -1.75], [-90, -1.85], [0, 1.0, 'udar'], [70, 1.22], [160, 1.15], [380, o.ra]), rb: K([-360, o.rb], [-120, -0.9], [0, 0.7, 'udar'], [380, o.rb]),
    ax: K([-360, 5], [-150, 4], [-10, 10.5], [140, 10.5], [380, 5]), ay: K([-360, 0], [-170, 0], [-90, -3.5], [0, 0, 'udar'], [170, 0], [270, -1.5], [380, 0]) };
  if (tip === 'puska') return { ...P, ra: S([-420, o.ra], [-190, 0], [0, 0], [35, -0.13, 'udar'], [170, -0.02], [230, 0], [420, o.ra]), rax: S([0, 0], [35, -5], [190, 0]), hx: S([-420, 0], [-190, 1], [0, 1], [45, -2.5], [320, 0]), hy: P.hy + S([-420, 0], [-190, 1.6], [230, 1.6], [420, 0]),
    nag: S([-420, 0.03], [-190, 0.07], [0, 0.07], [45, -0.09], [300, 0.03]), ax: S([-420, 5], [-190, 8], [230, 8], [420, 5]), bx: S([-420, -5], [-190, -7], [230, -7], [420, -5]), zar: o.ustje ? S([-300, 0], [-20, 1], [60, 0]) : 0 };
  if (tip === 'lok') return { ...P, ra: S([-720, o.ra], [-500, -0.06], [60, -0.06], [420, o.ra]), rb: S([-720, o.rb], [-500, 0], [60, 0], [420, o.rb]), rbx: S([-720, 0], [-520, o.seze], [-130, 0], [0, 0], [45, -2.5], [420, 0]), nateg: S([-540, 0], [-519, 1], [0, 1], [14, 0]), kamen: t < -240 || t > 120 ? 1 : 0,
    hx: S([-720, 0], [-300, -1.5], [0, -1.5], [60, 0.8], [420, 0]), nag: S([-720, 0.03], [-200, -0.07], [0, -0.07], [60, 0.05], [420, 0.03]), ax: S([-720, 5], [-480, 8], [100, 8], [420, 5]) };
  if (tip === 'met') return { ...P, ra: S([-540, o.ra], [-190, -2.35], [-120, -2.4], [0, -0.75, 'udar'], [90, 0.6], [420, o.ra]), rb: S([-540, o.rb], [-160, -1.3], [0, 0.6, 'udar'], [420, o.rb]), kamen: t < -260 || t > 120 ? 1 : 0, hx: S([-540, 0], [-150, -3], [0, 4, 'udar'], [90, 4.5], [420, 0]), hy: P.hy + S([-540, 0], [-150, 1], [0, 1.6], [420, 0]),
    nag: S([-540, 0.03], [-150, -0.22], [0, 0.18, 'udar'], [90, 0.24], [420, 0.03]), ax: S([-540, 5], [-160, 4], [-10, 9], [120, 9], [420, 5]), ay: S([-220, 0], [-110, -3], [0, 0, 'udar'], [180, 0], [300, -1.2], [420, 0]) };
  if (tip === 'top') return { ...P, cx: S([0, 0], [35, -9], [420, 0]), hx: S([0, 0], [70, -5], [180, -5], [600, 0]), kot: S([0, 0], [70, -5], [180, -5], [600, 0]) / HOJA[u].r, kz: P.kz + S([0, 0], [40, -0.07], [260, 0]), jz: S([-600, 0], [-300, 0.14], [-60, 0.14], [50, -0.24], [260, -0.12], [600, 0]), jx: S([-600, 0], [-300, 2], [-40, 2], [60, 0], [600, 0]), jy: S([-600, 0], [-300, 1.5], [0, 1.5], [60, 2.5], [600, 0]) };
  if (tip === 'vozilo') { const m = o.sunek; return { ...P, cx: S([0, 0], [30, -m], [m * 32, 0]), hx: S([0, 0], [55, -m * 0.32], [m * 40, 0]), nag: S([0, 0], [55, -m * 0.0065], [170, m * 0.0025], [330, 0]), hy: P.hy + S([-200, 0], [-40, 0.4], [50, -0.5], [300, 0]), kz: S([-200, 0], [-60, -0.03], [0, -0.03], [300, 0]) }; }
  if (tip === 'mech') return { ...P, ra: S([-560, o.ra], [-260, 0], [0, 0], [45, -0.16], [240, 0], [520, o.ra]), rax: S([0, 0], [40, -7], [300, 0]), hx: S([-560, 0], [-240, 2], [0, 2], [60, -4], [420, 0]), hy: P.hy + S([-560, 0], [-240, 2.4], [240, 2.8], [520, 0]), nag: S([-560, 0.03], [-240, 0.07], [0, 0.07], [60, -0.1], [420, 0.03]), zar: S([-480, 0], [-20, 1], [70, 0]) };
  if (u === 'pracar') { // vrtenje prače nad glavo, izmet ob −240, kamen prileti ob 0
    const q = clamp((t + 780) / 540, 0, 1), spin = 1.75 - TAU * 3 * q * q * (1.5 - 0.5 * q);
    return { ...P, hx: K([-900, 0], [-420, -2.5], [-240, 3.5, 'udar'], [-150, 3.5], [160, 0]), hy: P.hy + K([-900, 0], [-420, 1], [-240, 1.8, 'udar'], [160, 0]), nag: K([-900, 0.03], [-420, -0.2], [-240, 0.26, 'udar'], [-170, 0.3], [160, 0.03]),
      ra: K([-900, o.ra], [-700, -1.35], [-330, -1.7], [-240, -0.25, 'udar'], [-170, 0.35], [160, o.ra]), rb: K([-900, o.rb], [-500, -1.1], [-240, 0.8, 'udar'], [160, o.rb]),
      ax: K([-900, 5], [-420, 5], [-250, 9], [-110, 9], [160, 5]), ay: K([-420, 0], [-330, -2.5], [-245, 0, 'udar'], [-100, 0], [30, -1.2], [160, 0]),
      pr: t < -240 ? spin : K([-240, -0.55], [-130, 0.9], [160, 1.75]), kamen: t < -240 || t > 120 ? 1 : 0 };
  }
  if (tip === 'scit') return { ...P, hx: K([-460, 0], [-150, -3], [0, 5.5, 'udar'], [110, 6], [480, 0]), hy: P.hy + K([-460, 0], [-150, 0.5], [0, 2.2, 'udar'], [130, 2.4], [480, 0]), nag: K([-460, 0.03], [-150, -0.2], [0, 0.24, 'udar'], [110, 0.27], [480, 0.03]),
    ra: P.ra, rb: K([-460, o.rb], [-170, -1.75], [-120, -1.8], [0, 0.55, 'udar'], [90, 0.72], [480, o.rb]), rbx: K([-460, 0], [-150, -2], [0, 7, 'udar'], [130, 7], [480, 0]), sx: K([-460, 0], [-150, -4], [0, -5, 'udar'], [130, -4], [480, 0]), sy: K([-460, 0], [-150, 2], [0, 6, 'udar'], [130, 6], [480, 0]), sk: K([-460, 0], [-150, -0.12], [0, 0.2, 'udar'], [130, 0.2], [480, 0]),
    ax: K([-460, 5], [-190, 4], [-20, 10], [200, 10], [480, 5]), ay: K([-220, 0], [-110, -3], [0, 0, 'udar'], [220, 0], [350, -1.2], [480, 0]) };
  return { ...P, hx: K([-480, 0], [-160, -5], [0, 8, 'udar'], [130, 8.5], [620, 0]), hy: P.hy + K([-480, 0], [-160, -0.2], [0, 1.6, 'udar'], [130, 2], [620, 0]), nag: K([-480, 0], [-160, -0.13], [0, 0.09, 'udar'], [130, 0.08], [620, 0]),
    gl: (o.glava || 1) * K([-480, 0], [-280, 0.22], [-130, 0.3], [0, -0.42, 'udar'], [120, -0.46], [620, 0]), jz: K([-480, 0], [-160, -0.2], [0, 0.26, 'udar'], [130, 0.26], [620, 0]), kr: K([-480, P.kr], [-160, o.kr ? -0.02 : -0.18], [0, o.kr ? -0.08 : 0.3, 'udar'], [130, o.kr ? -0.08 : 0.28], [620, P.kr]), kx: K([-480, 0], [-160, -8], [0, 9, 'udar'], [130, 9], [500, 0]),
    ax: K([-480, 3], [-260, 3], [-20, 10], [240, 10], [560, 3]), ay: K([-300, 0], [-150, -9], [0, 0, 'udar'], [260, 0], [400, -2.5], [560, 0]), bx: K([-480, -2], [-160, -5], [0, 3], [240, 3], [620, -2]), cx: K([-480, -2], [-160, 1], [0, -8], [130, -8], [620, -2]), dx: K([-480, 3], [-160, 6], [0, -3], [130, -3], [620, 3]) };
}

/** Padec: t v ms od smrti; vsak lik pade po svoje, na koncu obleži. */
export const PADEC = 1300;                             // zadnjih 350 ms izginja
export function padec(u, o, t) {
  const P = mirna(u, o), tip = TIP[u], K = (...l) => kljuci(t, l);
  if (tip === 'vozilo') return { ...P, dol: K([0, 0], [110, -5], [260, 0, 'udar'], [330, -1], [400, 0]), hy: P.hy + K([200, 0], [420, 2.6]), nag: K([0, 0], [110, -0.07], [300, 0.05], [420, 0.035]), kz: K([60, 0], [420, 0.24]), ky: K([0, 0], [130, -9], [330, 1, 'udar'], [420, 0]), cx: K([0, 0], [420, -3]), tema: K([0, 0.2], [400, 0.75]) };
  if (tip === 'top') return { ...P, kz: K([0, P.kz], [120, -0.25], [420, 0.3, 'udar'], [520, 0.26]), hy: P.hy + K([0, 0], [420, 3]), cx: K([0, 0], [400, 3]), tema: K([0, 0.1], [420, 0.45]), jz: K([0, -0.1], [450, -1.45, 'udar'], [540, -1.35], [620, -1.42]), jx: K([0, 0], [450, -4]), jy: K([0, 0], [160, -2], [450, 14, 'udar'], [620, 13]), ax: K([0, 5], [450, 16]), bx: K([0, -5], [450, 12]), ay: K([0, 0], [250, -5], [450, -1]), ak: K([0, 0], [450, -0.9]), bk: K([0, 0], [450, -0.9]) };
  if (tip === 'mech') return { ...P, hy: P.hy + K([0, 0], [180, 4], [560, 27, 'udar'], [640, 25.5], [720, 27]), nag: K([0, -0.12], [220, 0.08], [620, 0.62, 'udar'], [700, 0.56], [780, 0.6]), ra: K([0, o.ra], [200, -0.5], [640, 0.3, 'udar'], [760, 0.25]), ax: K([0, 5], [560, 15]), bx: K([0, -5], [560, -20]), by: K([0, 0], [560, -7]), bk: K([0, 0], [560, 0.8]), tema: K([0, 0.1], [600, 0.55]) };
  if (tip === 'sekac' || u === 'pesak') return { ...P, rot: K([0, 0], [90, -0.12], [430, -1.5, 'udar'], [520, -1.4], [620, -1.5]), dol: K([0, 0], [430, -6, 'udar'], [520, -7.5], [620, -6]), nag: K([0, -0.1], [200, -0.3], [430, 0.05], [620, 0]), ra: tip === 'puska' ? K([0, o.ra], [220, -0.4], [430, 0.5], [640, 1.35]) : K([0, o.ra], [220, -1.2], [430, -0.9], [540, -0.3], [640, -0.45]), rb: K([0, o.rb], [220, -1.6], [430, -1.5], [640, -0.4]), ax: K([0, 5], [260, 10], [620, 4]), ay: K([0, 0], [260, -7], [620, -1]), bx: K([0, -5], [620, -3]), by: K([0, 0], [430, -3], [620, 0]) };
  if (tip === 'praca' || tip === 'puska' || tip === 'lok') return { ...P, kamen: 0, hy: P.hy + K([0, 0], [230, 9], [620, 9]), dol: K([230, 0], [620, -5]), nag: K([0, -0.15], [230, 0.1], [330, 0.15], [620, 1.45, 'udar'], [700, 1.36], [780, 1.42]), ra: tip === 'puska' ? K([0, o.ra], [230, 0.4], [620, -1.25], [780, -1.32]) : K([0, o.ra], [230, 1.3], [620, -0.6], [780, -0.2]), rb: K([0, o.rb], [230, 0.4], [620, -1.2]), pr: K([0, 1.75], [620, 0.4]), ax: K([0, 5], [230, 4], [620, 2]), bx: K([0, -5], [230, -10], [620, -11]), bk: K([0, 0], [230, 0.9]), hx: K([0, 0], [230, -1], [620, 1]) };
  if (tip === 'scit' || tip === 'met') return { ...P, kamen: 0, rot: K([0, 0], [160, 0.05], [560, 1.42, 'udar'], [640, 1.35], [720, 1.42]), dol: K([0, 0], [560, -9, 'udar'], [720, -9]), hy: P.hy + K([0, 0], [260, 2]), nag: K([0, -0.12], [220, 0.12], [560, 0]), rb: K([0, o.rb], [300, -1.7], [560, -1.2]), sx: K([0, 0], [300, 2], [560, o.scit ? 30.5 - 2.5 * o.scit[0] : 0]), sy: K([0, 0], [560, 3]), sk: K([0, 0], [560, -0.05]), bx: K([0, -5], [560, -6]), by: K([0, 0], [300, 0], [560, -3], [720, 0]) };
  return { ...P, hy: P.hy + K([0, 0], [260, 6], [620, 15, 'udar'], [700, 14.2], [800, 15]), nag: K([0, -0.06], [260, 0.17], [620, 0.05], [800, 0.03]), gl: K([0, -0.3], [260, -0.05], [640, 0.38, 'udar'], [740, 0.3], [840, 0.35]), ax: K([0, 3], [260, -7], [620, 13]), ay: K([0, 0], [260, 0], [430, -3], [620, 0]), ak: K([0, 0], [260, 0.8], [620, 0]), bx: K([0, -2], [300, -9], [620, 9]), bk: K([0, 0], [300, 0.8], [620, 0]), cx: K([0, -2], [620, -15]), dx: K([0, 3], [620, -10]),
    jx: K([0, 0], [260, 3], [680, 27]), jy: K([0, 0], [200, -5], [680, 28, 'udar'], [760, 26], [840, 28]), jz: K([0, 0], [260, 0.3], [680, 1.5], [840, 1.42]), kr: K([0, P.kr], [260, -0.6], [680, o.kr ? -0.5 : -1.3]) };
}

/** Orožje stolpa t ms po strelu: k = kot, x = premik po osi, kamen = ali je naboj v košari. */
export const STRELJA = 900;
export function stolpGib(S, t) {
  const K = (...l) => kljuci(t, l);
  if (S.tip === 'rocica') return { k: K([0, -2.5], [70, -0.85, 'udar'], [150, -1.05], [230, -0.95], [330, -0.95], [860, -2.5]), x: 0, kamen: t < 50 || t > 820 ? 1 : 0 };
  const m = S.sunek ?? 4; return { k: S.kot + K([0, 0], [35, S.kot < -0.3 ? 0.06 : -0.05], [260, 0]), x: K([0, 0], [35, -m], [90 + m * 40, 0]), kamen: 1 };
}

/** Čez koliko korakov (1 = naslednji) enota udari; Infinity, če ji to zdaj ne kaže. Samo za prikaz, stanja ne spreminja.
 *  x0, y0 = položaj enote in nasprotnikovega čela pred zadnjim korakom, b = nasprotnikovo čelo ali null. */
export function doUdarca(d, a, len, b, x0 = a.x, y0 = b?.x) {
  const cd = Math.max(1, a.cd), gap = Math.min(b ? len - a.x - b.x : Infinity, len - a.x) - d.range;
  if (gap <= 0) return a.cd === 0 && len - x0 - (b ? y0 : 0) <= d.range ? Infinity : cd;      // v dosegu, pa ni udarila: dim ji zapira pogled
  const v = a.x - x0 + (b && len - a.x - b.x - d.range === gap ? Math.max(0, b.x - y0) : 0);
  return v > 0 ? Math.max(cd, Math.ceil(gap / v) + 1) : Infinity;
}
