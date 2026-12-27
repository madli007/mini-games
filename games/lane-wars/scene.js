// LANE WARS — scene.js: ozadja petih dob v plasteh s paralakso (nebo, daljava, bližina, tla), vnaprej narisana ob menjavi dobe ali velikosti.
import { createPen } from './sprites.js';
import { OZADJA_IMAGES } from './art/ozadja/img/index.js';
import { nalozi } from './lutke.js';

/* Ozadje je svetlo in bledo, da temno obrobljene enote ostanejo čitljive. sky = [zgoraj, obzorje], near = barva bližine, far = barva daljave. */
export const PALETTE = [
  { sky: ['#5f9fc4', '#fbe0a8'], far: '#c3a692', far2: '#ad8f80', near: '#a99a63', near2: '#8b7d4c', soil: '#7d5f3c', soil2: '#684d2f', edge: '#b3a354' },
  { sky: ['#5ea6dc', '#e6f2d6'], far: '#a9c6b0', far2: '#93b09c', near: '#86b06c', near2: '#6b9455', soil: '#6d5439', soil2: '#59432d', edge: '#74aa45' },
  { sky: ['#7683ad', '#f8cf98'], far: '#c5a397', far2: '#ab897f', near: '#a8955f', near2: '#8a784a', soil: '#6f573c', soil2: '#5a452f', edge: '#a3934e' },
  { sky: ['#6b8093', '#d9dac8'], far: '#a7afb2', far2: '#8f989d', near: '#8a917b', near2: '#727963', soil: '#57534a', soil2: '#46433c', edge: '#7d8262' },
  { sky: ['#17123f', '#c79ad8'], far: '#8d79b8', far2: '#7663a3', near: '#6f62a0', near2: '#5a4e88', soil: '#2f2b52', soil2: '#25213f', edge: '#8ea2ff' },
];

const INK2 = '#2b2118';
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** slike() = ali naj se namesto risanih plasti uporabijo naslikane (kadar za dobo obstajajo). */
export function createScene({ slike = () => false } = {}) {
  const naslikane = new Map();                        // doba → { daljava, blizina, tla } ali null, dokler se nalaga
  const t = { c: null }, { box, line, ball, oval, poly, arc } = createPen(t);
  let cur = null, old = null, since = -1e9, geo = null;

  function layer(w, h, scale, paint) {
    const cv = document.createElement('canvas'); cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
    t.c = cv.getContext('2d'); t.c.scale(scale, scale); paint(w, h); t.c = null;
    return { cv, w, h };
  }
  const hills = (w, h, col, amp, base, f, ph) => { const p = [0, h]; for (let x = 0; x <= w + 10; x += 10) p.push(x, h - base - amp * (0.5 + 0.32 * Math.sin(x / f + ph) + 0.18 * Math.sin(x / f * 2.7 + ph * 2))); p.push(w + 10, h); poly(p, col); };
  const every = (w, gap, r, f) => { for (let x = gap * 0.3; x < w; x += gap * (0.7 + r() * 0.7)) f(x, r()); };

  const FAR = [
    (w, h, k, p, r) => { // vulkan in gore
      hills(w, h, p.far, 70 * k, 24 * k, 120, 1);
      for (const x of [w * 0.34, w * 0.86]) { poly([x - 120 * k, h, x - 22 * k, h - 168 * k, x + 22 * k, h - 168 * k, x + 130 * k, h], p.far2); poly([x - 22 * k, h - 168 * k, x - 6 * k, h - 146 * k, x + 4 * k, h - 158 * k, x + 22 * k, h - 168 * k], '#ff9a5a'); for (let i = 0; i < 5; i++) ball(x + (i * 11 - 8) * k, h - (182 + i * 17) * k, (11 + i * 5) * k, '#ffffff3d'); }
    },
    (w, h, k, p, r) => { // gradovi na hribih
      hills(w, h, p.far, 84 * k, 34 * k, 130, 2);
      for (const x of [w * 0.22, w * 0.68]) { const y = h - 96 * k; for (const [a, b, q] of [[-34, 26, 46], [-8, 30, 80], [22, 24, 56]]) { box(x + a * k, y - q * k, b * k, (q + 60) * k, p.far2); poly([x + (a - 4) * k, y - q * k, x + (a + b / 2) * k, y - (q + 26) * k, x + (a + b + 4) * k, y - q * k], '#8c9fb0'); } }
    },
    (w, h, k, p, r) => { // mesto z zvoniki
      hills(w, h, p.far, 40 * k, 26 * k, 160, 0.4);
      every(w, 54 * k, r, (x, q) => { const b = (30 + 22 * q) * k, y = h - (62 + 46 * q) * k; box(x, y, b, h - y, p.far2); poly([x - 4, y, x + b / 2, y - 22 * k, x + b + 4, y], '#a56f60'); if (q > 0.72) { box(x + b * 0.3, y - 56 * k, 14 * k, 60 * k, p.far2); poly([x + b * 0.3 - 3, y - 56 * k, x + b * 0.3 + 7 * k, y - 92 * k, x + b * 0.3 + 14 * k + 3, y - 56 * k], '#a56f60'); } });
    },
    (w, h, k, p, r) => { // porušeno mesto
      every(w, 58 * k, r, (x, q) => { const b = (34 + 18 * q) * k, y = h - (70 + 120 * q) * k; poly([x, h, x, y + 14 * k, x + b * 0.3, y, x + b * 0.55, y + 20 * k, x + b, y + 8 * k, x + b, h], q > 0.5 ? p.far : p.far2); for (let a = 0; a < 6; a++) for (let e = 0; e < 3; e++) if ((a * 3 + e + Math.floor(q * 9)) % 4) box(x + (6 + e * 11) * k, y + (30 + a * 17) * k, 5 * k, 8 * k, '#6f797f'); });
      for (const x of [w * 0.3, w * 0.75]) for (let i = 0; i < 7; i++) ball(x + i * 9 * k, h - (110 + i * 24) * k, (12 + i * 5) * k, '#5d666b2e');
    },
    (w, h, k, p, r) => { // stolpnice tujega mesta
      hills(w, h, p.far, 40 * k, 14 * k, 110, 3);
      every(w, 62 * k, r, (x, q) => { const b = (18 + 12 * q) * k, y = h - (86 + 118 * q) * k; poly([x, h, x + 4 * k, y + 20 * k, x + b / 2, y, x + b - 4 * k, y + 20 * k, x + b, h], p.far2); for (let a = 0; a < 7; a++) box(x + b * 0.36, y + (30 + a * 18) * k, b * 0.28, 7 * k, a % 3 ? '#d9c8ff' : '#8ff3ff'); });
    },
  ];
  const NEAR = [
    (w, h, k, p, r) => { hills(w, h, p.near, 30 * k, 18 * k, 90, 0);
      every(w, 150 * k, r, (x, q) => { const y = h - 26 * k; if (q < 0.45) { box(x, y - 44 * k, 11 * k, 52 * k, p.near2); box(x + 30 * k, y - 44 * k, 11 * k, 52 * k, p.near2); box(x - 6 * k, y - 55 * k, 54 * k, 12 * k, p.near2); } else { line(x, y + 10 * k, x + 5 * k, y - 50 * k, 6 * k, p.near2); for (const a of [-2.7, -2.1, -1.2, -0.5, 0.1]) { const c = t.c; c.strokeStyle = '#7f9a55'; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(x + 5 * k, y - 50 * k); c.quadraticCurveTo(x + (5 + 24 * Math.cos(a)) * k, y + (-66 + 14 * Math.sin(a)) * k, x + (5 + 36 * Math.cos(a)) * k, y + (-42 + 12 * Math.sin(a)) * k); c.stroke(); } } }); },
    (w, h, k, p, r) => { hills(w, h, p.near, 30 * k, 20 * k, 100, 1);
      every(w, 84 * k, r, (x, q) => { const y = h - 22 * k, s = (0.8 + q * 0.6) * k; if (q > 0.88) { poly([x - 13 * k, y + 8, x - 8 * k, y - 62 * k, x + 8 * k, y - 62 * k, x + 13 * k, y + 8], '#d8cdb4'); poly([x - 11 * k, y - 60 * k, x, y - 76 * k, x + 11 * k, y - 60 * k], '#8c5a48'); for (const a of [0.5, 2.07, 3.64, 5.21]) line(x, y - 58 * k, x + 32 * k * Math.cos(a), y + (-58 + 32 * Math.sin(a)) * k, 5 * k, '#f3ead2'); } else for (let i = 0; i < 3; i++) poly([x - (19 - i * 4) * s, y + 6 - i * 17 * s, x, y - (30 + i * 17) * s, x + (19 - i * 4) * s, y + 6 - i * 17 * s], i % 2 ? '#6c9a5e' : p.near2); }); },
    (w, h, k, p, r) => { hills(w, h, p.near, 24 * k, 18 * k, 120, 2);
      every(w, 105 * k, r, (x, q) => { const y = h - 20 * k; if (q < 0.55) { oval(x, y - 30 * k, 9 * k, 36 * k, p.near2); } else if (q < 0.8) { for (let i = 0; i < 4; i++) box(x + i * 15 * k, y - 20 * k, 4 * k, 26 * k, '#8f7650'); box(x - 5 * k, y - 14 * k, 60 * k, 4 * k, '#8f7650'); } else { oval(x, y, 24 * k, 22 * k, '#d3b25d'); oval(x + 34 * k, y + 4 * k, 18 * k, 16 * k, '#c2a14e'); } }); },
    (w, h, k, p, r) => { hills(w, h, p.near, 18 * k, 16 * k, 100, 0.7);
      every(w, 170 * k, r, (x, q) => { const y = h - 18 * k; if (q < 0.5) { line(x, y + 8, x + 12 * k, y - 92 * k, 3 * k, p.near2); line(x + 24 * k, y + 8, x + 12 * k, y - 92 * k, 3 * k, p.near2); for (const a of [74, 56]) line(x - 10 * k, y - a * k, x + 34 * k, y - a * k, 3 * k, p.near2); } else { for (const a of [0, 26, 52]) { line(x + a * k, y + 6 * k, x + (a + 20) * k, y - 18 * k, 5 * k, p.near2); line(x + (a + 20) * k, y + 6 * k, x + a * k, y - 18 * k, 5 * k, p.near2); } } }); },
    (w, h, k, p, r) => { hills(w, h, p.near, 22 * k, 14 * k, 80, 2);
      every(w, 140 * k, r, (x, q) => { const y = h - 14 * k, c = t.c; if (q < 0.55) { c.fillStyle = p.near2; c.beginPath(); c.arc(x, y, 34 * k, Math.PI, 0); c.fill(); arc(x, y, 24 * k, 3.5, 4.6, 3 * k, '#cbb8f5'); box(x - 36 * k, y - 3 * k, 72 * k, 12 * k, p.near2); } else { line(x, y + 6, x, y - 56 * k, 5 * k, p.near2); ball(x, y - 60 * k, 8 * k, '#8ff3ff'); ball(x, y - 60 * k, 15 * k, '#8ff3ff40'); } }); },
  ];

  function sky(era, w, h, k) {
    const p = PALETTE[era], c = t.c, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p.sky[0]); g.addColorStop(0.85, p.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rnd(era * 77 + 11);
    if (era === 4) { for (let i = 0; i < 90; i++) box(r() * w, r() * h * 0.7, 1 + r() * 1.6, 1 + r() * 1.6, '#ffffffc0'); const x = w * 0.72, y = h * 0.26, q = Math.min(58 * k, h * 0.2); ball(x, y, q, '#e8a7c8'); ball(x - q * 0.25, y - q * 0.2, q * 0.7, '#f3c1d6'); c.strokeStyle = '#ffe3b0c0'; c.lineWidth = 5 * k; c.beginPath(); c.ellipse(x, y, q * 1.75, q * 0.42, -0.35, -0.25, 3.4); c.stroke(); ball(w * 0.2, h * 0.18, 13 * k, '#d8d0f5'); return; }
    if (era !== 3) { ball(w * 0.76, h * (era === 1 ? 0.2 : 0.34), 30 * k, '#fff6d6'); ball(w * 0.76, h * (era === 1 ? 0.2 : 0.34), 52 * k, '#fff6d640'); }
    for (let i = 0; i < 6; i++) { const x = r() * w, y = h * (0.08 + r() * 0.42), q = (12 + r() * 14) * k, col = era === 3 ? '#c4cbcb60' : '#ffffff70'; oval(x, y, q * 2.4, q * 0.7, col); oval(x + q, y - q * 0.5, q * 1.3, q * 0.75, col); }
  }
  function ground(era, w, h, k) {
    const p = PALETTE[era], r = rnd(era * 31 + 5); box(0, 0, w, h, p.soil); box(0, h * 0.55, w, h, p.soil2); box(0, 0, w, 7 * k, p.edge); box(0, 7 * k, w, 2.5, '#0003');
    for (let x = 6; x < w; x += 22 + r() * 40) { const y = 16 * k + r() * Math.max(4, h * 0.45); if (era === 4) { line(x, y, x + 20 * k, y, 2, '#8ea2ff66'); ball(x, y, 2.2, '#8ff3ff99'); } else if (era === 3) box(x, y, 18 * k, 4, '#0000002b'); else oval(x, y, (4 + r() * 7) * k, (2 + r() * 2) * k, r() > 0.5 ? '#00000026' : '#ffffff1f'); }
    if (era < 3) for (let x = 3; x < w; x += 13 + r() * 30) { line(x, 1, x - 3, -5 * k, 2, p.edge); line(x + 3, 1, x + 6, -6 * k, 2, p.edge); }
  }

  function nalaga(era) {
    if (naslikane.has(era)) return; naslikane.set(era, null);
    const url = (n) => { const id = `doba${era + 1}-${n}`, a = Object.hasOwn(OZADJA_IMAGES, id) && OZADJA_IMAGES[id]; return a ? new URL(`art/ozadja/img/${a.f}?v=${a.v}`, import.meta.url).href : ''; }, vse = ['daljava', 'blizina', 'tla'];
    if (vse.every(url)) Promise.all(vse.map((n) => nalozi(url(n)))).then((l) => { naslikane.set(era, Object.fromEntries(vse.map((n, i) => [n, l[i]]))); if (cur?.era === era && geo) cur = make(era); }, () => { /* ostane risano ozadje */ });
  }
  /** Naslikane plasti: ista mreža plasti kot pri risanih, nebo in daljava sta ena slika. */
  function naslikana(era, S) {
    const { W, WW, gy, k, scale } = geo, sir = (q) => W + Math.max(0, WW - W) * q, w1 = sir(0.25), pas = Math.min(gy, 190 * k);
    const cover = (im, w, h, dno) => { const m = Math.max(w / im.width, h / im.height), a = im.width * m, b = im.height * m; t.c.imageSmoothingQuality = 'high'; t.c.drawImage(im, (w - a) / 2, dno ? h - b : (h - b) / 2, a, b); };
    return { era, slike: true, far: layer(w1, gy, scale, (w, h) => cover(S.daljava, w, h, true)),
      near: layer(sir(0.55), pas, scale, (w, h) => { t.c.drawImage(S.blizina, 0, 0, w, h); }), ground: layer(WW, globina() + 8 * k, scale, (w, h) => { t.c.drawImage(S.tla, 0, 0, w, h); }),
      vmes: geo.steze.length > 1 && zivica(era, (w, h) => t.c.drawImage(S.blizina, 0, 0, w, h), sir(0.55)) };
  }
  /** Več stez: med stezama je svetla pokrajina dobe s pomanjšano bližino (vsaka druga ponovitev je zrcalna), da se liki ločijo od ozadja. */
  function zivica(era, risi, w0) {
    const { WW, visina, k, scale } = geo, h = visina - 30 * k, m = 0.62 * h / Math.min(geo.gy, 190 * k), tw = w0 * m, p = PALETTE[era];
    return layer(WW, h, scale, () => {
      hills(WW, h, INK2, 10 * k, h - 13 * k, 70, era); const g = t.c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p.sky[1]); g.addColorStop(0.55, p.near); g.addColorStop(1, p.near2);
      t.c.save(); t.c.translate(0, 2.5); hills(WW, h, g, 10 * k, h - 13 * k, 70, era); t.c.restore(); t.c.translate(0, h * 0.38);
      for (let i = 0; i * tw < WW; i++) { t.c.save(); t.c.translate((i + i % 2) * tw, 0); if (i % 2) t.c.scale(-1, 1); risi(tw, h * 0.62, k * m); t.c.restore(); }
    });
  }
  function make(era) {
    if (slike()) { nalaga(era); const S = naslikane.get(era); if (S) return naslikana(era, S); }
    const { W, WW, gy, k, scale } = geo, top = Math.min(gy, 280 * k), p = PALETTE[era];
    const wide = (q) => W + Math.max(0, WW - W) * q;
    return {
      era, sky: layer(W, gy, 1, (w, h) => sky(era, w, h, k)),
      far: layer(wide(0.25), top, scale, (w, h) => { FAR[era](w, h, k, p, rnd(era * 13 + 3)); const g = t.c.createLinearGradient(0, 0, 0, h); g.addColorStop(0.45, p.sky[1] + '00'); g.addColorStop(1, p.sky[1] + 'cc'); t.c.globalCompositeOperation = 'source-atop'; t.c.fillStyle = g; t.c.fillRect(0, 0, w, h); }),
      near: layer(wide(0.55), top, scale, (w, h) => NEAR[era](w, h, k, p, rnd(era * 19 + 7))),
      ground: layer(WW, globina() + 8 * k, scale, (w, h) => { t.c.translate(0, 8 * k); ground(era, w, h, k); }),
      vmes: geo.steze.length > 1 && zivica(era, (w, h, kk) => NEAR[era](w, h, kk, p, rnd(era * 19 + 7)), wide(0.55)),
    };
  }
  /** Globina tal pod stezo: na eni do dna, na več do naslednje steze (spodnja do dna). */
  const globina = () => Math.max(geo.visina, geo.H - geo.steze[geo.steze.length - 1]);
  function paint(c, s, cam) {
    const { gy, k } = geo, put = (l, x, y) => c.drawImage(l.cv, x, y, l.w, l.h);
    if (s.sky) put(s.sky, 0, 0); put(s.far, -cam * 0.25, gy - s.far.h + 1); put(s.near, -cam * 0.55, gy - s.near.h + 1); 
    geo.steze.forEach((y, i) => { if (i) put(s.vmes, -cam, y - s.vmes.h + 2); put(s.ground, -cam, y - 8 * k); });
  }
  return {
    /** Po spremembi nastavitve grafike. */
    /** Vnaprej naloži slike dobe, da ob prehodu ni klasičnega ozadja. */
    pripravi(era) { if (slike()) nalaga(era); },
    osvezi() { if (cur) cur = make(cur.era); old = null; },
    /** g: { W, WW, H (vsebine), k, scale, gy: tla zgornje steze, steze: [tla vseh], visina: razmik med njimi } */
    resize(g) { geo = g; if (cur) cur = make(cur.era); old = null; },
    draw(c, era, cam, now, camY = 0) {
      if (!cur || cur.era !== era) { old = cur; cur = make(era); since = now; }
      const q = old ? (now - since) / 1200 : 1; c.save(); c.translate(0, -camY);
      if (q < 1) { paint(c, old, cam); c.globalAlpha = q; paint(c, cur, cam); c.globalAlpha = 1; } else { old = null; paint(c, cur, cam); } c.restore();
    },
    reset() { cur = old = null; },
  };
}
