/* ALUMINIJADA — ozemlja.js: naključna ozemlja iz semena (šest vrst, tri velikosti), izbira začetnih mest in preverjanje karte. Vrne isti zapis kot ročne karte.
   Oznaka karte je niz o:<vrsta>:<velikost>:<seme>; ista oznaka da na vsaki napravi isto karto. Zavrnjena karta → naslednji poskus iz istega semena. */
import { B } from '../data/balance.js';
import { at, build, JEKLO, KOVINA, LED, TLA, ZRAK } from './terrain.js';
import { int, next, seedOf, shuffle } from './rng.js';
import { cos, sin } from './trig.js';
import { surfaces } from './spots.js';
import { hoja } from './pot.js';

/** izgled = odtenek okolja (množilnik barve), sneg = trava je bela; polno = dovoljen delež zapolnjenega sveta nad vodo. */
export const VRSTE = [
  { id: 'grici', ime: 'Griči', opis: 'Valovita tla in kakšna jama.', izgled: [1, 1, 1], polno: [0.25, 0.6] },
  { id: 'otoki', ime: 'Otoki', opis: 'Ločeni otoki, mostovi in veliko vode.', izgled: [0.9, 1.04, 1.1], polno: [0.2, 0.55] },
  { id: 'jama', ime: 'Jama', opis: 'Strop nad glavo, stebri in prehodi.', izgled: [0.58, 0.56, 0.74], polno: [0.3, 0.68] },
  { id: 'stolpi', ime: 'Stolpi', opis: 'Visoki stolpi z nadstropji.', izgled: [1.06, 0.93, 1.02], polno: [0.2, 0.55] },
  { id: 'hala', ime: 'Hala', opis: 'Ravna tla, police in jeklo.', izgled: [1.08, 0.97, 0.82], polno: [0.2, 0.55] },
  { id: 'zima', ime: 'Zima', opis: 'Zasneženi griči z ledenimi klanci.', izgled: [0.84, 1, 1.22], sneg: 1, polno: [0.25, 0.6] },
];
export const VRSTA = Object.fromEntries(VRSTE.map(v => [v.id, v]));
/** W = širina, naj = največ kovinarjev, mine in sodi kot pri ročnih kartah. */
export const VELIKOSTI = { s: { W: 1200, naj: 10, mine: 3, sodi: 2, ekipe: [2, 4] }, m: { W: 1600, naj: 16, mine: 4, sodi: 3, ekipe: [2, 6] }, l: { W: 2400, naj: 20, mine: 7, sodi: 5, ekipe: [5, 10] } };
const VISINA = 720, VODA = 676, DNO = 760, POSKUSOV = 12;

export const oznaka = (vrsta, vel, seme) => `o:${vrsta}:${vel}:${seme}`;
/** Deli oznake { vrsta, vel, seme } ali null, če ni veljavna. */
export function beri(id) {
  const m = typeof id === 'string' && id.match(/^o:([a-z]+):([sml]):([a-z0-9]{1,10})$/);
  return m && Object.hasOwn(VRSTA, m[1]) ? { vrsta: m[1], vel: m[2], seme: m[3] } : null;
}

/* ---------- gradniki ---------- */
const R = (r, a, b) => a + next(r) * (b - a), da = (r, p) => next(r) < p, zao = Math.round;
const prav = (m, x, y, w, h) => ({ k: 'prav', m, x: zao(x), y: zao(y), w: zao(w), h: zao(h) });
const krog = (m, x, y, rr) => ({ k: 'krog', m, x: zao(x), y: zao(y), r: zao(rr) });
const poli = (m, p, g = 0) => ({ k: 'poli', g, m, p: p.map(([x, y]) => [zao(x), zao(y)]) });
/** Mehka črta skozi točke [x, y] (urejene po x). */
const crta = p => x => {
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (x < p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i], t = (x - a) / (c - a); return b + (d - b) * t * t * (3 - 2 * t); }
  return p[p.length - 1][1];
};
/** Drobna neravnost ±moc. */
function drobno(r, x0, x1, moc, korak = 46) { const p = []; for (let x = x0; x < x1 + korak; x += korak) p.push([x, R(r, -moc, moc)]); return crta(p); }
/** Višina tal s spuščenima bregovoma. */
const breg = (f, x0, x1, sir = 44) => x => { const k = Math.max(0, 1 - Math.min(x - x0, x1 - x) / sir); return f(x) + k * k * 130; };
/** Obris vrha od a do b na vsakih 12 enot. */
function obris(f, a, b, dy = 0) { const p = []; for (let x = a; x < b; x += 12) p.push([x, f(x) + dy]); p.push([b, f(b) + dy]); return p; }
const kopno = (f, x0, x1) => poli(TLA, [[x0, DNO], ...obris(f, x0, x1), [x1, DNO]]);
/** Griči: izmenično vrh in dolina; klanec ostane prehoden. */
function valovi(r, x0, x1, vrhov, vrh = [290, 390], dol = [480, 560]) {
  const n = vrhov * 2, d = (x1 - x0) / n, p = [], zac = int(r, 0, 1);
  for (let i = 0; i <= n; i++) {
    let y = (i + zac) % 2 ? R(r, ...vrh) : R(r, ...dol);
    const x = x0 + d * i + (i && i < n ? R(r, -0.16, 0.16) * d : 0);
    if (i) { const q = p[i - 1], naj = (x - q[0] - 60) * 0.58; y = Math.max(q[1] - naj, Math.min(q[1] + naj, y)); }
    p.push([x, y]);
  }
  const g = crta(p.flatMap(([x, y]) => [[x - 30, y], [x + 30, y]])), h = drobno(r, x0, x1, 7);      // vrhovi in doline so malo ravni
  return { f: breg(x => g(x) + h(x), x0, x1), p };
}
/** Rov v pobočje: od sredine griča do mesta, kjer tla padejo na višino rova. */
function rov(r, f, x, x0, x1) {
  const y = f(x) + R(r, 54, 76), dno = y + 46; if (dno > 610) return [];
  const smer = da(r, 0.5) ? 1 : -1; let k = x;
  while (k > x0 + 20 && k < x1 - 20 && f(k) < dno - 2) k += smer * 6;
  if (Math.abs(k - x) > 400 || k <= x0 + 20 || k >= x1 - 20) return [];
  const a = Math.min(x - smer * 40, k), b = Math.max(x - smer * 40, k);
  return [prav(ZRAK, a, y, b - a, 46), krog(ZRAK, x - smer * 40, y + 16, 30)];
}
const jedro = (r, f, x) => { const rr = R(r, 30, 48); return krog(KOVINA, x, Math.min(640, f(x) + rr + R(r, 46, 84)), rr); };
const polica = (r, x, y, w = R(r, 86, 130), m = da(r, 0.3) ? JEKLO : KOVINA) => prav(m, x - w / 2, y, w, 12);
/** Leteč otoček iz zemlje. */
const otocek = (r, x, y, w = R(r, 104, 150)) => { const a = w / 2; return poli(TLA, [[x - a, y + 8], [x - a * 0.5, y - 3], [x + a * 0.4, y - 4], [x + a, y + 6], [x + a * 0.55, y + R(r, 24, 34)], [x - a * 0.1, y + R(r, 34, 46)], [x - a * 0.6, y + R(r, 22, 30)]], 1); };
/** Most med dvema bregovoma, tudi rahlo poševen. */
function most(f, a, b, g) { const xa = a - 42, xb = b + 42, ya = f(xa), yb = g(xb); return Math.abs(ya - yb) > (xb - xa) * 0.8 ? null : poli(KOVINA, [[xa, ya], [xb, yb], [xb, yb + 10], [xa, ya + 10]]); }

/* ---------- vrste ---------- */
function gricevje(r, W, vel, led) {
  const o = [], kosov = vel === 'l' ? int(r, 2, 3) : vel === 'm' ? int(r, 1, 2) : 1, razmik = R(r, 90, 130), x0 = 80, sir = (W - 160 - razmik * (kosov - 1)) / kosov, kosi = [];
  const vseh = vel === 'l' ? 5 : vel === 'm' ? 3 : 2;
  for (let i = 0; i < kosov; i++) {
    const a = x0 + i * (sir + razmik), b = a + sir, v = valovi(r, a, b, Math.max(1, Math.round(vseh / kosov)));
    kosi.push({ a, b, ...v }); o.push(kopno(v.f, a, b));
  }
  if (led) {
    // led na pobočjih: pas tik pod površjem med vrhom in dolino, vrhovi in dna ostanejo navadna tla; vsaj dva klanca sta ledena
    const klanci = kosi.flatMap(k => k.p.slice(1).map(([xb], i) => { const xa = k.p[i][0], d = xb - xa; return [k, Math.max(k.a + 50, xa + d * R(r, 0.2, 0.3)), Math.min(k.b - 50, xa + d * R(r, 0.66, 0.8))]; })).filter(q => q[2] - q[1] > 40);
    shuffle(r, klanci).forEach(([k, a, b], i) => { if (i < 2 || da(r, 0.4)) o.push(poli(LED, [...obris(k.f, a, b), ...obris(k.f, a, b, 11).reverse()])); });
  }
  for (const k of kosi) {
    const vrhovi = k.p.filter((q, i) => q[0] > k.a + 100 && q[0] < k.b - 100 && q[1] < (k.p[i - 1]?.[1] ?? 999) && q[1] < (k.p[i + 1]?.[1] ?? 999));
    let rovov = 0;
    for (const [x] of shuffle(r, vrhovi)) { if (rovov < (vel === 'l' ? 1 : 2) && da(r, 0.75)) { const q = rov(r, k.f, x, k.a, k.b); if (q.length) { o.push(...q); rovov++; continue; } } o.push(jedro(r, k.f, x)); }
  }
  for (let i = 1; i < kosi.length; i++) { const m = da(r, 0.8) && most(kosi[i - 1].f, kosi[i - 1].b, kosi[i].a, kosi[i].f); if (m) { if (led) m.m = da(r, 0.4) ? LED : KOVINA; o.push(m); } }
  const n = (vel === 'l' ? 7 : vel === 'm' ? 4 : 3) + (led ? 1 : 0), d = (W - 260) / n, tla = x => { const k = kosi.find(q => x >= q.a && x <= q.b); return k ? k.f(x) : 520; };
  for (let i = 0; i < n; i++) { const x = 130 + d * (i + R(r, 0.25, 0.75)), y = Math.max(150, tla(x) - R(r, 120, 190)); if (da(r, led ? 0.95 : 0.85)) o.push(da(r, 0.45) ? otocek(r, x, y) : polica(r, x, y, undefined, led && da(r, 0.4) ? LED : undefined)); }
  return o;
}
const DELAJ = {
  grici: (r, W, vel) => gricevje(r, W, vel, false),
  zima: (r, W, vel) => gricevje(r, W, vel, true),
  otoki(r, W, vel) {
    const n = { s: 3, m: int(r, 3, 4), l: int(r, 5, 6) }[vel], o = [], vrzeli = Array.from({ length: n - 1 }, () => R(r, 64, 104)), tez = Array.from({ length: n }, () => R(r, 0.8, 1.25));
    const prostor = W - 140 - vrzeli.reduce((a, b) => a + b, 0), vsota = tez.reduce((a, b) => a + b, 0), kosi = [];
    let x = 70;
    for (let i = 0; i < n; i++) {
      const w = prostor * tez[i] / vsota, a = x, b = x + w, y = R(r, 390, 520), c = a + w * R(r, 0.35, 0.65), g = crta([[a, y + 40], [c - 44, y - Math.min(80, w * 0.2)], [c + 44, y - Math.min(80, w * 0.2)], [b, y + R(r, 20, 60)]]), h = drobno(r, a, b, 9), f = breg(q => g(q) + h(q), a, b);
      kosi.push({ a, b, f, c }); o.push(kopno(f, a, b)); x = b + (vrzeli[i] || 0);
    }
    for (const k of kosi) { const q = da(r, 0.4) ? rov(r, k.f, k.c, k.a, k.b) : []; if (q.length) o.push(...q); else if (da(r, 0.7)) o.push(jedro(r, k.f, k.c)); }
    for (const x of [100, W - 100]) if (da(r, 0.6)) o.push(polica(r, x, R(r, 270, 340), 90, KOVINA));
    for (let i = 1; i < n; i++) {
      const m = da(r, 0.65) && most(kosi[i - 1].f, kosi[i - 1].b, kosi[i].a, kosi[i].f), s = (kosi[i - 1].b + kosi[i].a) / 2;
      if (m) o.push(m);
      if (!m || da(r, 0.6)) o.push(da(r, 0.6) ? otocek(r, s, R(r, 230, 310)) : polica(r, s, R(r, 240, 320), 110));
    }
    return o;
  },
  jama(r, W, vel) {
    const o = [], n = { s: 1, m: 2, l: 3 }[vel], a = 60, b = W - 60, tocke = (x0, x1, d, lo, hi) => { const p = []; for (let x = x0; x < x1 + d; x += d) p.push([x, R(r, lo, hi)]); return p; };
    const t = crta(tocke(a, b, 130, 505, 585)), h = drobno(r, a, b, 6), f = breg(x => t(x) + h(x), a, b), s = crta(tocke(0, W, 105, 74, 158)), k = drobno(r, 0, W, 10, 34), strop = x => s(x) + k(x);
    o.push(kopno(f, a, b), poli(TLA, [[-10, -40], [W + 10, -40], ...obris(strop, -10, W + 10).reverse()]));
    const d = (W - 120) / (n + 1), stebri = [];
    for (let i = 1; i <= n; i++) {
      const x = 60 + d * i + R(r, -0.1, 0.1) * d, w = R(r, 48, 66), tl = f(x), v = R(r, 296, 350);
      stebri.push(x);
      o.push(poli(TLA, [[x - w - 26, 60], [x - w, 210], [x - w + 6, 380], [x - w - 22, 600], [x + w + 22, 600], [x + w - 6, 380], [x + w, 210], [x + w + 26, 60]], 1));
      // spodnji in zgornji prehod; tla spodnjega so kovinska, zgornji ima balkona
      o.push(prav(ZRAK, x - w - 60, tl - 52, w * 2 + 120, 50), prav(KOVINA, x - w - 6, tl - 2, w * 2 + 12, 10));
      o.push(prav(ZRAK, x - w - 40, v - 50, w * 2 + 80, 50), prav(KOVINA, x - w - R(r, 34, 60), v, w * 2 + R(r, 70, 110), 10));
    }
    // police med stebri
    const meje = [80, ...stebri, W - 80];
    for (let i = 1; i < meje.length; i++) {
      const c = (meje[i - 1] + meje[i]) / 2, w = meje[i] - meje[i - 1];
      if (w > 250) o.push(da(r, 0.6) ? otocek(r, c + R(r, -40, 40), R(r, 380, 430), R(r, 130, 180)) : polica(r, c + R(r, -40, 40), R(r, 380, 430), 130));
      if (w > 330) o.push(polica(r, c + (da(r, 0.5) ? 1 : -1) * R(r, 70, 100), R(r, 268, 310), 96, KOVINA));
      if (da(r, 0.7)) o.push(krog(KOVINA, c, 636, R(r, 24, 34)));
    }
    return o;
  },
  stolpi(r, W, vel) {
    const n = { s: 2, m: 3, l: int(r, 4, 5) }[vel], o = [], d = (W - 120) / n, sredine = [];
    for (let i = 0; i < n; i++) {
      const razmik = R(r, 40, 66), a = 60 + d * i + (i ? razmik : 0), b = 60 + d * (i + 1) - (i < n - 1 ? razmik : 0), y = R(r, 548, 588), h = drobno(r, a, b, 7), f = breg(x => y + h(x), a, b);
      const x = (a + b) / 2 + R(r, -0.07, 0.07) * d, w = R(r, 88, 116), vrh = R(r, 226, 340); sredine.push({ x, w, vrh });
      o.push(kopno(f, a, b), poli(TLA, [[x - w + 4, y + 30], [x - w - 3, y - 130], [x - w + 2, vrh + 60], [x - w + 18, vrh + 14], [x, vrh], [x + w - 18, vrh + 14], [x + w - 2, vrh + 60], [x + w + 3, y - 130], [x + w - 4, y + 30]], 1));
      let smer = da(r, 0.5) ? 1 : -1;
      for (let v = vrh + R(r, 100, 118); v < y - 38; v += R(r, 96, 112)) {
        const skozi = da(r, 0.35), xa = skozi || smer < 0 ? x - w - 24 : x - w + 38, xb = skozi || smer > 0 ? x + w + 24 : x + w - 38;
        o.push(prav(ZRAK, xa, v - 46, xb - xa, 46));
        const balkon = da(r, 0.55) ? R(r, 44, 74) : 0, pa = skozi || smer < 0 ? x - w - balkon : xa, pb = skozi || smer > 0 ? x + w + balkon : xb;
        o.push(prav(KOVINA, pa, v, pb - pa, 9)); smer = -smer;
      }
      if (da(r, 0.6)) o.push(prav(JEKLO, x - 16, y - 12, 32, 60));
      for (const [xa, s] of [[a, 1], [b, -1]]) if (da(r, 0.45)) o.push(krog(TLA, xa + s * R(r, 62, 84), y + 14, R(r, 30, 42)));
    }
    for (let i = 1; i < n; i++) { const x = (sredine[i - 1].x + sredine[i - 1].w + sredine[i].x - sredine[i].w) / 2; o.push(polica(r, x, R(r, 400, 450), R(r, 84, 110)), polica(r, x, R(r, 226, 300), R(r, 74, 96), KOVINA)); }
    for (const x of [96, W - 96]) if (da(r, 0.6)) o.push(polica(r, x, R(r, 350, 420), 78, KOVINA));
    return o;
  },
  hala(r, W, vel) {
    const kosov = { s: 1, m: int(r, 1, 2), l: int(r, 2, 3) }[vel], o = [], vrzel = R(r, 84, 112), sir = (W - 140 - vrzel * (kosov - 1)) / kosov, kosi = [], y = R(r, 492, 520);
    for (let i = 0; i < kosov; i++) {
      const a = 70 + i * (sir + vrzel), b = a + sir, p = []; let v = y;
      for (let x = a; x < b; x += 190) { p.push([x, v], [Math.min(b, x + 130), v]); v = y + int(r, -1, 1) * R(r, 18, 40); }
      const f = breg(crta(p), a, b, 26); kosi.push({ a, b, f }); o.push(kopno(f, a, b));
      if (i) { const m = most(kosi[i - 1].f, kosi[i - 1].b, a, f); if (m) o.push(m); }
    }
    for (const k of kosi) {
      const n = Math.max(1, Math.round((k.b - k.a - 60) / 265)), d = (k.b - k.a - 60) / n, vrsta = shuffle(r, ['regal', 'zaboji', 'kanal', 'regal', 'klanec', 'zaboji']);
      for (let i = 0; i < n; i++) {
        const x = k.a + 30 + d * (i + 0.5), t = k.f(x), kaj = vrsta[i % vrsta.length];
        if (kaj === 'regal') {
          const w = R(r, 86, 108), v = R(r, 92, 108), dva = da(r, 0.7);
          o.push(prav(KOVINA, x - w, t - v, w * 2, 10)); if (dva) o.push(prav(KOVINA, x - w * R(r, 0.6, 1), t - v * 2, w * 1.6, 10));
          for (const s of [-w, w - 10]) o.push(prav(JEKLO, x + s, t - v * (dva ? 1.5 : 1.2), 10, v * (dva ? 0.5 : 0.2)));
          o.push(prav(JEKLO, x - 6, t - 8, 12, 60));
        } else if (kaj === 'zaboji') {
          const s = R(r, 58, 70), v = 40, z = da(r, 0.5) ? 1 : -1;
          o.push(prav(KOVINA, x - s, t - v, s * 2, v + 8), prav(KOVINA, z > 0 ? x - s : x, t - v * 2, s, v)); if (da(r, 0.6)) o.push(prav(TLA, z > 0 ? x - s + 8 : x + 8, t - v * 2 - 34, s - 16, 34));
        } else if (kaj === 'kanal') {
          o.push(prav(ZRAK, x - 76, t - 6, 152, 60), prav(JEKLO, x - 84, t + 54, 168, 12), prav(KOVINA, x - 88, t - 2, 58, 8), prav(KOVINA, x + 30, t - 2, 58, 8));
        } else o.push(poli(TLA, [[x - 120, t + 10], [x - 60, t - 24], [x - 14, t - 74], [x + 30, t - 80], [x + 76, t - 30], [x + 120, t + 10], [x, t + 40]], 1), krog(KOVINA, x + 4, t + 4, R(r, 26, 36)));
      }
    }
    // žerjavni progi pod stropom
    const n = { s: 1, m: 2, l: 3 }[vel], d = (W - 200) / n;
    for (let i = 0; i < n; i++) o.push(prav(JEKLO, 100 + d * i + R(r, 0.05, 0.3) * d, R(r, 196, 246), R(r, 150, 210), 12));
    return o;
  },
};

/* ---------- mesta in preverjanje ---------- */
const kovinar = (x, y) => ({ id: 0, x, y, vx: 0, vy: 0, dir: 1, a: 114, m: 'tla', from: y, j: 0, skok: 0, climb: 0, turn: 0, hooks: 0, rope: null, px: 0, py: 0, lx: null, dmg: 0 });
const KOTI = Array.from({ length: 14 }, (_, i) => 48 + i * 32);
/** Koliko od 14 kotov ima prvih 60 enot leta prostih. */
function prostihKotov(T, x, y) {
  return KOTI.filter(a => { const c = cos(a), s = sin(a); for (let d = 12; d <= 60; d += 4) for (const q of [-4, 4]) if (at(T, x + c * d + s * q, y - 13 - s * d + c * q)) return false; return true; }).length;
}
/** Kako daleč se da priti peš v obe smeri. */
function sprehod(T, voda, x, y) { const o = { T, W: T.W, voda, mine: [], zaboji: [] }; let n = 0; for (const d of [1, -1]) { const p = hoja(o, kovinar(x, y), d, 110).tocke; if (p.length) n = Math.max(n, Math.abs(p[p.length - 1].x - x)); } return n; }
const CEL = 10;
/** Zrak, dosegljiv z roba sveta ali z neba (mreža po 10 enot): votlina brez vhoda ni v njem. od = mesto v zaprti stavbi, iz katerega se prav tako širi. */
function odprto(T, od = null) {
  const w = Math.floor(T.W / CEL), h = Math.floor(T.H / CEL), z = new Uint8Array(w * h), q = [];
  const prost = (i, j) => { for (let b = 1; b < CEL; b += 4) for (let a = 1; a < CEL; a += 4) if (T.m[(j * CEL + b) * T.W + i * CEL + a]) return false; return true; };
  const dodaj = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h || z[j * w + i] || !prost(i, j)) return; z[j * w + i] = 1; q.push(i, j); };
  for (let i = 0; i < w; i++) dodaj(i, 0);
  for (let j = 0; j < h; j++) { dodaj(0, j); dodaj(w - 1, j); }
  if (od) dodaj(Math.floor(od[0] / CEL), Math.floor((od[1] - 12) / CEL));
  while (q.length) { const j = q.pop(), i = q.pop(); dodaj(i + 1, j); dodaj(i - 1, j); dodaj(i, j + 1); dodaj(i, j - 1); }
  return (x, y) => { const i = Math.floor(x / CEL), j = Math.floor((y - 12) / CEL); return !!z[j * w + i] || !!z[(j - 1) * w + i]; };
}
/** Zakaj mesto ni primerno: 'led', 'zaprto' (votlina brez izhoda), 'tesno' (ni kam streljati), 'hoja' (ni se kam premakniti) ali null. */
const slabost = (T, voda, x, y, odp) => (at(T, x, y + 1) === LED ? 'led' : !odp(x, y) ? 'zaprto' : prostihKotov(T, x, y) < 3 ? 'tesno' : sprehod(T, voda, x, y) < 40 ? 'hoja' : null);
const dobroMesto = (...q) => !slabost(...q);
const dalec = (l, x, y) => l.every(([a, b]) => (a - x) * (a - x) + (b - y) * (b - y) >= B.apart * B.apart);
const tretjina = (W, x) => Math.min(2, Math.floor(x * 3 / W));

/** Začetna mesta: gosto pobrana primerna tla, razmaknjena vsaj B.apart, nato naključen izbor, enakomeren po tretjinah karte. od = mesto v zaprti stavbi (glej odprto). */
export function izberiMesta(map, T, r, naj, od = null) {
  const odp = odprto(T, od), vsa = [], tla = surfaces(T, map), zac = int(r, 0, 3);
  for (let i = zac; i < tla.length + zac; i++) { const [x, y] = tla[i % tla.length]; if (y >= 80 && dalec(vsa, x, y) && dobroMesto(T, map.voda, x, y, odp)) vsa.push([x, y]); }
  const po = [[], [], []], out = []; for (const p of shuffle(r, vsa)) po[tretjina(map.W, p[0])].push(p);
  for (let k = 0; out.length < Math.min(naj + 8, vsa.length); k = (k + 1) % 3) if (po[k].length) out.push(po[k].pop());
  // nobena tretjina nima več kot polovice mest
  for (;;) { const n = [0, 0, 0]; for (const [x] of out) n[tretjina(map.W, x)]++; const k = n.indexOf(Math.max(...n)); if (n[k] * 2 <= out.length || out.length <= naj) return out; let i = out.length - 1; while (tretjina(map.W, out[i][0]) !== k) i--; out.splice(i, 1); }
}

/** Kaj je na karti narobe: [{ k: vrsta, x, y, … }]; prazen seznam = v redu. Besedila za igralca so v engine/lastna.js. */
export function pregled(map, { naj = 20, polno = [0.2, 0.7], jeklo: najJekla = 0.15, T = build(map) } = {}) {
  const e = [], W = T.W, odp = odprto(T, map.nadstropja ? map.mesta[0] : null); let trdno = 0, jeklo = 0;
  for (let i = 0, n = W * map.voda; i < n; i++) if (T.m[i]) { trdno++; if (T.m[i] === JEKLO) jeklo++; }
  const delez = trdno / (W * map.voda);
  if (delez < polno[0] || delez > polno[1]) e.push({ k: 'polno', delez, malo: delez < polno[0] });
  if (jeklo > trdno * najJekla) e.push({ k: 'jeklo', delez: jeklo / trdno });
  if (map.mesta.length < naj) e.push({ k: 'premalo', n: map.mesta.length, naj });
  const po = [0, 0, 0];
  map.mesta.forEach(([x, y], i) => {
    po[tretjina(W, x)]++;
    if (!dalec(map.mesta.slice(0, i), x, y)) e.push({ k: 'blizu', i, x, y });
    if (y > map.voda - B.shore) e.push({ k: 'voda', i, x, y });
    if (y < 80) e.push({ k: 'visoko', i, x, y });
    const zakaj = slabost(T, map.voda, x, y, odp); if (zakaj) e.push({ k: 'slabo', zakaj, i, x, y });
  });
  if (Math.max(...po) > map.mesta.length / 2) e.push({ k: 'neenako', po });
  return e;
}
const NAPAKA = { polno: q => `zapolnjeno ${Math.round(q.delez * 100)} %`, jeklo: q => `jekla ${Math.round(q.delez * 100)} %`, premalo: q => `mest ${q.n}/${q.naj}`, blizu: q => `mesti preblizu pri ${q.x}`, voda: q => `mesto ob vodi pri ${q.x}`, visoko: q => `mesto previsoko pri ${q.x}`, slabo: q => `slabo mesto pri ${q.x}, ${q.y}`, neenako: q => `neenakomerna mesta ${q.po.join('/')}` };
/** Isto kot kratki tehnični nizi (generator, testi); prazen seznam = v redu. Deluje tudi za ročne karte (naj = največ kovinarjev). */
export const preveri = (map, o) => pregled(map, o).map(q => NAPAKA[q.k](q));

function poskus(q, seme, k) {
  const v = VELIKOSTI[q.vel], vr = VRSTA[q.vrsta], r = { rng: seedOf(`${q.vrsta}/${q.vel}/${seme}/${k}`) };
  const map = { id: oznaka(q.vrsta, q.vel, q.seme), ime: vr.ime, vel: q.vel.toUpperCase(), opis: vr.opis, W: v.W, H: VISINA, voda: VODA, mine: v.mine, sodi: v.sodi, ekipe: v.ekipe, izgled: vr.izgled, sneg: vr.sneg || 0, vrsta: q.vrsta, seme: q.seme, oblike: DELAJ[q.vrsta](r, v.W, q.vel), mesta: [], poskus: k };
  const T = build(map); map.mesta = izberiMesta(map, T, r, v.naj);
  return { map, napake: preveri(map, { naj: v.naj, polno: vr.polno, T }) };
}
/** Karta iz { vrsta, vel, seme }. Če noben poskus ni primeren, je tu vgrajena varna oblika te vrste (poskus = −1); napake igralec ne vidi. */
export function ozemlje(q) {
  for (let k = 0; k < POSKUSOV; k++) { const { map, napake } = poskus(q, q.seme, k); if (!napake.length) return map; }
  return varna(q);
}
export function varna(q) {
  let zadnja = null;
  for (let k = 0; k < 40; k++) { const { map, napake } = poskus(q, 'varna', k); zadnja = map; if (!napake.length) break; }
  zadnja.poskus = -1; return zadnja;
}
/** Samo za meritve: napake posameznih poskusov. */
export const napakePoskusa = (q, k) => poskus(q, q.seme, k).napake;
