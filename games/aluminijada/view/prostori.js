/* ALUMINIJADA — prostori.js: rezervna ozadja prizorišč iz kode (daljna stena hale ali obzorje in srednja plast s stroji, mestom ali gozdom); slika z AI (art/ozadja) ju le nadgradi. */
const TLA = 470, DNO = 512;

const preliv = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((b, i) => q.addColorStop(i / (c.length - 1), b)); return q; };
const kos = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const krog = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const lik = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
/** Mehek sij okoli vročega ali svetlečega mesta. */
const sij = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + 'cc'); q.addColorStop(0.35, c + '55'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };

/** Stena hale: stebri, visoka okna in zobata streha; b = [zgoraj, spodaj, okna, steber]. */
function stena(g, w, r, [zg, sp, okno, steber], okna = true) {
  const polje = w / 8;
  for (let i = 0; i < 8; i++) {
    const x = i * polje; lik(g, preliv(g, 0, 60, 0, DNO, zg, sp), [x, DNO], [x, 96], [x + polje * 0.72, 44], [x + polje + 1, 96], [x + polje + 1, DNO]);
    lik(g, okno + '88', [x + polje * 0.76, 56], [x + polje * 0.96, 92], [x + polje * 0.96, 104], [x + polje * 0.76, 104]);
    if (okna) for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) kos(g, x + 34 + k * 38, 150 + j * 27, 33, 22, okno + (r() < 0.25 ? 'aa' : r() < 0.5 ? '66' : '3a'));
    kos(g, x - 9, 96, 18, DNO, steber); kos(g, x - 9, 96, 4, DNO, 'rgba(255,255,255,.10)');
  }
  // paličje pod streho
  g.strokeStyle = steber; g.lineWidth = 4; g.beginPath(); for (const y of [112, 136]) { g.moveTo(0, y); g.lineTo(w, y); } for (let x = 0; x < w; x += 32) { g.moveTo(x, 136); g.lineTo(x + 16, 112); g.lineTo(x + 32, 136); } g.stroke();
}
/** Meglica pri tleh samo čez narisano. */
const meglica = (g, w, y, c0, c1) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = preliv(g, 0, y, 0, DNO, c0, c1); g.fillRect(0, 0, w, DNO); g.globalCompositeOperation = 'source-over'; };
const svetilka = (g, x, y, c) => { kos(g, x - 1, 0, 2, y, 'rgba(10,12,28,.6)'); lik(g, '#20233f', [x - 6, y], [x + 6, y], [x + 15, y + 12], [x - 15, y + 12]); kos(g, x - 11, y + 12, 22, 3, '#fff6dc'); sij(g, x, y + 16, 70, c); };
/** Tabla z logotipom podjetja iz datoteke; brez datoteke ostane napis. */
const tabla = (g, x, y, logo) => { g.fillStyle = 'rgba(247,243,234,.86)'; g.beginPath(); g.roundRect(x, y, 176, 66, 5); g.fill(); if (logo) g.drawImage(logo, x + 8, y + 3, 160, 160 * logo.height / logo.width); else { g.fillStyle = '#004482'; g.font = 'italic 800 44px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Impol', x + 88, y + 48); } };

/* ---------- srednje plasti ---------- */
function livarna(g, w, r, logo) {
  const pec = (x, b, h) => { sij(g, x + b / 2, TLA - 60, 190, '#ff8a3a'); lik(g, preliv(g, x, 0, x + b, 0, '#7d5a62', '#4a3a55', '#2c2745'), [x, DNO], [x + 8, TLA - h], [x + b - 8, TLA - h], [x + b, DNO]); lik(g, '#352c4a', [x + b * 0.3, TLA - h], [x + b * 0.38, TLA - h - 90], [x + b * 0.62, TLA - h - 90], [x + b * 0.7, TLA - h]); for (let i = 0; i < 3; i++) kos(g, x + 6, TLA - h + 22 + i * 44, b - 12, 5, 'rgba(255,205,160,.22)'); g.fillStyle = '#ffb347'; g.beginPath(); g.roundRect(x + b * 0.26, TLA - 74, b * 0.48, 46, [22, 22, 3, 3]); g.fill(); kos(g, x + b * 0.32, TLA - 56, b * 0.36, 28, '#fff0b8'); };
  pec(60, 210, 220); pec(720, 230, 236); pec(1500, 210, 210);
  // livarski lonec na žerjavu, ki ga nagne v kokilo
  for (const [x, y] of [[470, 205], [1190, 190]]) {
    kos(g, x - 2, 0, 4, y - 40, '#1f1e3a'); g.strokeStyle = '#1f1e3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 46, y + 6); g.lineTo(x, y - 42); g.lineTo(x + 46, y + 6); g.stroke();
    lik(g, preliv(g, x - 50, 0, x + 50, 0, '#8c6a68', '#3d3352'), [x - 50, y], [x + 50, y - 8], [x + 36, y + 82], [x - 38, y + 82]); lik(g, '#ffd277', [x - 50, y], [x + 50, y - 8], [x + 46, y + 4], [x - 47, y + 11]);
    sij(g, x + 56, y + 90, 130, '#ff9a3c'); g.strokeStyle = '#ffdf8e'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 48, y - 3); g.quadraticCurveTo(x + 66, y + 20, x + 66, TLA - 40); g.stroke(); g.strokeStyle = '#fffbe0'; g.lineWidth = 3; g.stroke();
    kos(g, x + 24, TLA - 46, 86, 90, '#3a3050'); kos(g, x + 30, TLA - 46, 74, 7, '#ffcf70');
  }
  for (let i = 0; i < 6; i++) { const x = 1010 + i * 22; kos(g, x, TLA - 40 - i % 3 * 9, 17, 90, i % 2 ? '#70687f' : '#8d8596'); }
  for (let i = 0; i < 70; i++) krog(g, r() * w, 180 + r() * 280, 0.8 + r() * 1.6, r() < 0.5 ? '#ffd58a' : '#ff9a4a');
  tabla(g, 1770, 190, logo); meglica(g, w, TLA - 150, 'rgba(220,100,50,0)', 'rgba(220,104,56,.36)');
}
function stiskalnica(g, w, r, logo) {
  const stroj = (x, b) => { const y = TLA - 170; kos(g, x, y, 74, 230, preliv(g, x, 0, x + 74, 0, '#5d7fa6', '#2d4468')); kos(g, x + b - 86, y + 14, 86, 220, preliv(g, x + b - 86, 0, x + b, 0, '#567499', '#263b5e')); for (const j of [16, 66, 116]) { kos(g, x + 60, y + j, b - 130, 17, preliv(g, 0, y + j, 0, y + j + 17, '#d3e0ee', '#5b7291')); } kos(g, x + 74, y + 40, 90, 64, '#31496d'); kos(g, x + 164, y + 58, 60, 28, '#c9d6e4'); kos(g, x + 12, y + 22, 46, 26, '#1c2b49'); for (let i = 0; i < 4; i++) krog(g, x + 20 + i * 10, y + 35, 3, ['#7dffa8', '#ffd36b', '#7dffa8', '#ff7f6b'][i]); kos(g, x - 14, TLA - 6, b + 28, 60, '#22314f'); };
  /** Skladovnica profilov s čeli proti gledalcu. */
  const sklad = (x, n, v) => { for (let j = 0; j < v; j++) { for (let i = 0; i < n; i++) { const a = x + i * 21 + (j % 2) * 5, b = TLA - 16 - j * 21; kos(g, a, b, 18, 18, preliv(g, a, b, a + 18, b + 18, '#dfe8f2', '#7f93ad')); kos(g, a + 4, b + 4, 10, 10, '#2b3e60'); kos(g, a + 8, b + 4, 2, 10, '#a9b9cd'); } if (j % 3 === 2) kos(g, x - 4, TLA + 2 - j * 21 - 23, n * 21 + 12, 4, '#7b5a45'); } kos(g, x - 6, TLA + 2, n * 21 + 14, 60, '#2a3a58'); };
  stroj(40, 460); sklad(560, 9, 8); stroj(1010, 480); sklad(1560, 11, 6); sklad(820, 6, 5);
  // valjčnica z dolgim profilom
  for (let x = 1800; x < 2040; x += 30) { krog(g, x + 12, TLA - 28, 9, '#9fb1c7'); krog(g, x + 12, TLA - 28, 3, '#24344f'); } kos(g, 1796, TLA - 50, 250, 12, '#dbe6f1');
  for (let x = 128; x < w; x += 340) svetilka(g, x, 92, '#bfe4ff'); tabla(g, 1790, 220, logo); void r; meglica(g, w, TLA - 120, 'rgba(120,160,210,0)', 'rgba(150,178,214,.42)');
}
function valjarna(g, w, r, logo) {
  const zvitek = (x, y, q) => { krog(g, x, y, q, preliv(g, x - q, y - q, x + q, y + q, '#eef2f5', '#7d8c96')); g.strokeStyle = 'rgba(52,70,82,.42)'; g.lineWidth = 1.5; for (let a = q * 0.42; a < q; a += 5) { g.beginPath(); g.arc(x, y, a, 0, 7); g.stroke(); } krog(g, x, y, q * 0.3, '#22303c'); };
  const ogrodje = x => { kos(g, x, TLA - 230, 200, 290, preliv(g, x, 0, x + 200, 0, '#5f9a86', '#2c5a54')); kos(g, x + 40, TLA - 192, 120, 200, '#182a30'); for (const [y, q] of [[-160, 34], [-98, 24], [-52, 24], [6, 34]]) { krog(g, x + 100, TLA + y, q, preliv(g, x + 66, 0, x + 134, 0, '#dfe7ea', '#6d7f88')); krog(g, x + 100, TLA + y, 7, '#2b3b45'); } kos(g, x + 18, TLA - 262, 164, 34, '#3d7466'); kos(g, x + 74, TLA - 290, 52, 30, '#e0a640'); for (let i = 0; i < 5; i++) kos(g, x + 8 + i * 40, TLA - 226, 22, 8, '#e8b94c'); };
  ogrodje(180); ogrodje(520); ogrodje(1290);
  kos(g, 0, TLA - 78, w, 7, '#d9e2e6'); for (let x = 0; x < w; x += 44) { if ((x > 170 && x < 390) || (x > 510 && x < 730) || (x > 1280 && x < 1500)) continue; krog(g, x + 20, TLA - 60, 11, '#8a9aa3'); krog(g, x + 20, TLA - 60, 4, '#26343e'); } kos(g, 0, TLA - 48, w, 100, '#2d4246');
  zvitek(850, TLA - 46, 58); zvitek(976, TLA - 46, 58); zvitek(913, TLA - 148, 56); zvitek(1130, TLA - 34, 48); zvitek(1640, TLA - 52, 64); zvitek(1784, TLA - 42, 54); zvitek(1920, TLA - 52, 62);
  for (let x = 90; x < w; x += 410) svetilka(g, x, 84, '#fff0c8'); tabla(g, 1010, 196, logo); void r; meglica(g, w, TLA - 120, 'rgba(150,190,176,0)', 'rgba(160,190,176,.4)');
}
function kovacija(g, w, r, logo) {
  const kladivo = (x, k) => { const b = 150 * k, y = TLA - 330 * k; kos(g, x, y, 34 * k, 420, preliv(g, x, 0, x + 34 * k, 0, '#8d4a4a', '#3d2740')); kos(g, x + b, y, 34 * k, 420, preliv(g, x + b, 0, x + b + 34 * k, 0, '#7e4246', '#33213a')); kos(g, x - 12, y - 30 * k, b + 34 * k + 24, 42 * k, '#582f40'); kos(g, x + 60 * k, y - 80 * k, 64 * k, 60 * k, '#8f5049'); kos(g, x + 48 * k, y + 20 * k, 88 * k, 150 * k, preliv(g, x + 48 * k, 0, x + 136 * k, 0, '#b8a7ad', '#5a4a60')); kos(g, x + 40 * k, y + 160 * k, 104 * k, 24 * k, '#3b2c42'); kos(g, x + 30 * k, TLA - 46 * k, 124 * k, 110, '#3b2c42'); const z = TLA - 58 * k; sij(g, x + 92 * k, z, 120 * k, '#ff7a35'); kos(g, x + 58 * k, z - 6, 68 * k, 16 * k, '#ffc26a'); for (let i = 0; i < 16; i++) { const a = -Math.PI * r(), d = (30 + r() * 80) * k; krog(g, x + 92 * k + Math.cos(a) * d * 1.3, z + Math.sin(a) * d * 0.6, 1 + r() * 1.8, '#ffd48a'); } };
  kladivo(140, 1); kladivo(620, 0.82); kladivo(1180, 1.06); kladivo(1700, 0.86);
  for (const x of [430, 960, 1500]) { sij(g, x + 70, TLA - 46, 170, '#ff5a2a'); lik(g, '#4b2d3f', [x, DNO], [x, TLA - 110], [x + 30, TLA - 138], [x + 110, TLA - 138], [x + 140, TLA - 110], [x + 140, DNO]); g.fillStyle = '#ff8f3e'; g.beginPath(); g.roundRect(x + 32, TLA - 84, 76, 54, [28, 28, 3, 3]); g.fill(); kos(g, x + 46, TLA - 56, 48, 26, '#ffe0a0'); kos(g, x + 54, TLA - 270, 32, 134, '#3a2438'); }
  tabla(g, 384, 168, logo); meglica(g, w, TLA - 130, 'rgba(230,90,60,0)', 'rgba(214,90,66,.46)');
}
function skladisce(g, w, r, logo) {
  /** Regal: jeklena stojala s skladovnicami rondel. */
  const regal = (x, n, v) => { for (let j = 0; j < v; j++) { const y = TLA - 8 - j * 84; for (let i = 0; i < n; i++) { const a = x + 14 + i * 74, m = 4 + Math.floor(r() * 6); if (r() < 0.12) continue; for (let k = 0; k < m; k++) { const c = y - 7 - k * 7; kos(g, a, c, 54, 6, preliv(g, a, 0, a + 54, 0, '#a9a4bd', '#f0eef6', '#807a9b')); } g.fillStyle = '#d9d6e6'; g.beginPath(); g.ellipse(a + 27, y - 7 - (m - 1) * 7, 27, 4.5, 0, 0, 7); g.fill(); g.fillStyle = '#8f8aa8'; g.beginPath(); g.ellipse(a + 27, y - 7 - (m - 1) * 7, 9, 1.6, 0, 0, 7); g.fill(); } kos(g, x, y, n * 74 + 12, 7, '#e08a3c'); kos(g, x, y + 5, n * 74 + 12, 2, 'rgba(40,20,40,.4)'); } for (let i = 0; i <= n; i += 2) kos(g, x + i * 74 + 1, TLA - 14 - v * 84 + 40, 9, 500, '#4a4a86'); };
  regal(30, 6, 5); regal(560, 5, 4); regal(1010, 7, 5); regal(1620, 5, 4);
  // viličar v prehodu
  kos(g, 1556, TLA - 58, 44, 40, '#e8a33a'); kos(g, 1562, TLA - 92, 30, 36, 'rgba(160,190,220,.4)'); g.strokeStyle = '#2b2748'; g.lineWidth = 4; g.strokeRect(1560, TLA - 94, 34, 40); kos(g, 1602, TLA - 120, 5, 106, '#2b2748'); kos(g, 1604, TLA - 20, 22, 4, '#2b2748'); krog(g, 1566, TLA - 14, 9, '#1d1a36'); krog(g, 1592, TLA - 14, 9, '#1d1a36');
  for (let x = 290; x < w; x += 460) svetilka(g, x, 60, '#ffe7c0'); tabla(g, 1700, 74, logo); meglica(g, w, TLA - 140, 'rgba(150,130,200,0)', 'rgba(160,140,200,.4)');
}
function alcad(g, w, r) {
  const omara = (x, b) => { kos(g, x, 110, b, 420, preliv(g, x, 0, x + b, 0, '#26375a', '#141f3b')); kos(g, x + 5, 118, b - 10, 400, '#0c142b'); for (let y = 126; y < 500; y += 15) { kos(g, x + 9, y, b - 18, 11, r() < 0.2 ? '#1d2c4d' : '#16223f'); for (let k = 0; k < 6; k++) if (r() < 0.55) kos(g, x + 14 + k * 8, y + 4, 4, 3, r() < 0.62 ? '#7dffb0' : r() < 0.6 ? '#62c8ff' : '#ffc35c'); if (r() < 0.3) kos(g, x + b - 34, y + 3, 20, 4, '#3d6ea8'); } kos(g, x, 110, 3, 420, '#4a6fa5'); };
  for (let x = 0; x < w; x += 512) { for (let i = 0; i < 4; i++) omara(x + 12 + i * 92, 86); // hodnik v globino
    const a = x + 392; lik(g, preliv(g, 0, 110, 0, DNO, '#1e3355', '#0d1730'), [a, 110], [a + 112, 110], [a + 112, DNO], [a, DNO]); lik(g, '#3f7bb8', [a + 40, 190], [a + 72, 190], [a + 72, 330], [a + 40, 330]); sij(g, a + 56, 260, 90, '#5fb8ff'); for (let i = 0; i < 5; i++) kos(g, a + 8 + i * 20, 128 + i * 11, 14, 3, '#bfe6ff'); }
  // kabelske police in napis
  for (const y of [84, 96]) kos(g, 0, y, w, 5, '#31496f'); for (let i = 0; i < 5; i++) { g.strokeStyle = ['#4fb3ff', '#ffb84f', '#6df0a0', '#ff7f7f', '#b69cff'][i]; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 64) g[x ? 'lineTo' : 'moveTo'](x, 90 + i * 2 + Math.sin(x / w * Math.PI * 8 + i) * 4); g.stroke(); }
  for (const x of [900, 1924]) { g.fillStyle = '#10203c'; g.beginPath(); g.roundRect(x - 92, 150, 184, 56, 6); g.fill(); g.fillStyle = '#9dff8a'; g.font = '800 38px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('ALCAD', x, 192); }
}

/* ---------- mesta, razvoj, menza in Pohorje (faza 14a) ---------- */
/** Greben, ki se po širini platna natanko ponovi: d = [višina, koliko valov, zamik]. */
const greben = (g, w, y, d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, DNO); for (let x = 0; x <= w; x += 8) g.lineTo(x, y - d.reduce((a, [h, n, z]) => a + h * Math.sin(x / w * Math.PI * 2 * n + z), 0)); g.lineTo(w, DNO); g.closePath(); g.fill(); };
function sevojno(g, w, r) {
  const zvitek = (x, y, q) => { krog(g, x, y, q, preliv(g, x - q, y - q, x + q, y + q, '#e9ddd2', '#80695f')); g.strokeStyle = 'rgba(70,42,36,.4)'; g.lineWidth = 1.5; for (let a = q * 0.45; a < q; a += 5) { g.beginPath(); g.arc(x, y, a, 0, 7); g.stroke(); } krog(g, x, y, q * 0.3, '#33212a'); };
  /** Dolg trak na nogah z valji in zvitki. */
  const trak = (x, y, b, n) => { for (let i = 0; i <= b; i += 70) { kos(g, x + i, y, 8, DNO, '#4a2f38'); kos(g, x + i + 8, y, 2, DNO, 'rgba(255,200,160,.16)'); } kos(g, x - 8, y, b + 24, 16, preliv(g, 0, y, 0, y + 16, '#c98a4c', '#6b3f3a')); for (let i = 8; i < b; i += 22) krog(g, x + i, y + 8, 5, '#3a2530'); for (let i = 0; i < n; i++) zvitek(x + 60 + i * (b - 120) / Math.max(1, n - 1), y - 32, 34); };
  // peč za žarjenje in dvižna miza
  const pec = x => { kos(g, x, TLA - 196, 190, 260, preliv(g, x, 0, x + 190, 0, '#8d5444', '#472c38')); for (let i = 0; i < 4; i++) kos(g, x + 8, TLA - 182 + i * 46, 174, 4, 'rgba(255,190,140,.24)'); sij(g, x + 95, TLA - 34, 130, '#ff8a4a'); kos(g, x + 40, TLA - 62, 110, 54, '#ffb060'); kos(g, x + 52, TLA - 44, 86, 36, '#ffe2a6'); kos(g, x + 70, TLA - 270, 26, 76, '#5b3740'); };
  trak(40, TLA - 40, 460, 5); trak(150, TLA - 176, 400, 3); pec(600); trak(850, TLA - 120, 480, 4); pec(1390); trak(1620, TLA - 40, 400, 4); trak(1640, TLA - 190, 330, 2);
  for (let x = 120; x < w; x += 360) svetilka(g, x, 88, '#ffd6a0'); void r; pod(g, w, '#4a2f38', 30); meglica(g, w, 0, 'rgba(112,64,62,.5)', 'rgba(124,72,66,.62)');       // zabrisano, da trakovi v ozadju niso videti kot pravi
}
/** Enobarven pas na dnu platna: spodnja vrstica se v igri raztegne navzdol, zato v njej ne sme biti oken, nog ali odsevov. */
const pod = (g, w, c, h = 12) => kos(g, 0, DNO - h, w, h, c);
const morje = (g, w, y, c0, c1, r) => { kos(g, 0, y, w, DNO - y, preliv(g, 0, y, 0, DNO, c0, c1)); for (let i = 0; i < 90; i++) { const v = r(); kos(g, r() * w, y + 3 + v * v * (DNO - y - 14), 10 + v * 46, 1.5, 'rgba(255,226,190,.26)'); } };
const otoki = (g, w, r) => { greben(g, w, 402, [[18, 2, 1], [13, 5, 0.4], [6, 9, 2]], '#6d7899'); greben(g, w, 424, [[24, 3, 4], [9, 7, 1.4]], '#56688a'); morje(g, w, 420, '#5d86a3', '#2f5878', r); };
function sibenik(g, w, r) {
  // mesto na griču: kamnite hiše z opečnimi strehami v vrstah, zvonik in obzidje
  const hrib = x => TLA - 24 - 150 * Math.max(0, 1 - ((x - 620) / 560) ** 2);
  g.fillStyle = '#4d5f5c'; g.beginPath(); g.moveTo(40, DNO); for (let x = 40; x <= 1200; x += 10) g.lineTo(x, hrib(x)); g.lineTo(1200, DNO); g.fill();
  for (let v = 0; v < 6; v++) for (let x = 90 + v * 26; x < 1150 - v * 26; x += 40 + r() * 22) {
    const y = Math.min(TLA + 6, hrib(x) + 26 + v * 26); if (y > TLA + 4 && v > 1 && r() < 0.4) continue; const b = 34 + r() * 22, h = 34 + r() * 22, k = r();
    kos(g, x, y - h, b, h + 40, preliv(g, x, 0, x + b, 0, k < 0.5 ? '#b9a78f' : '#a99886', '#77706f')); lik(g, k < 0.7 ? '#9c5c48' : '#8a5146', [x - 3, y - h], [x + b * 0.5, y - h - 12], [x + b + 3, y - h]);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) if (r() < 0.75) kos(g, x + 6 + i * b * 0.3, y - h + 8 + j * 14, 5, 8, r() < 0.3 ? '#ffd28a' : '#4c5264');
  }
  const zy = hrib(600); kos(g, 590, zy - 92, 30, 110, preliv(g, 590, 0, 620, 0, '#c6b59b', '#857c78')); lik(g, '#8f5546', [586, zy - 92], [605, zy - 126], [624, zy - 92]); kos(g, 600, zy - 80, 10, 18, '#4c5264');
  kos(g, 700, hrib(700) - 34, 150, 60, '#a3947f'); for (let i = 0; i < 6; i++) kos(g, 700 + i * 27, hrib(700) - 44, 15, 12, '#a3947f');
  // žerjava v pristanišču in privezani čolni
  for (const x of [1370, 1640]) { g.strokeStyle = '#3d5068'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 34, DNO); g.lineTo(x - 8, 250); g.lineTo(x + 26, DNO); g.moveTo(x - 90, 262); g.lineTo(x + 170, 214); g.moveTo(x - 8, 250); g.lineTo(x + 4, 200); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, 200); g.lineTo(x + 165, 215); g.moveTo(x + 4, 200); g.lineTo(x - 88, 262); g.moveTo(x + 140, 220); g.lineTo(x + 140, 360); g.stroke(); kos(g, x - 30, 262, 38, 26, '#4d637c'); }
  morje(g, w, TLA - 16, '#3f6c8b', '#234a68', r);
  for (const [x, k, c] of [[1240, 1, '#c9c2b4'], [1500, 1.2, '#8c5a50'], [1790, 0.9, '#c9c2b4'], [1930, 1.1, '#54788c']]) { lik(g, c, [x - 34 * k, TLA - 18], [x + 38 * k, TLA - 20], [x + 26 * k, TLA + 2], [x - 26 * k, TLA + 2]); kos(g, x - 1, TLA - 92 * k, 3, 74 * k, '#53576a'); kos(g, x - 12 * k, TLA - 30, 22 * k, 11, '#ded6c6'); kos(g, x - 26 * k, TLA + 4, 52 * k, 3, 'rgba(255,240,215,.22)'); }
}
/** Vrsta anonimnih stolpnic; okna z verjetnostjo p gorijo. */
function stolpnice(g, w, r, { od, do: naj, sir, c, luc, p, stolpi }) {
  for (let x = 0; x < w - 20;) {
    const b = Math.min(sir + r() * sir, w - x), h = od + r() * (naj - od), y = TLA - h; kos(g, x, y, b + 1, h + 60, preliv(g, x, 0, x + b, 0, ...c));
    const k = r(); if (k < 0.35) kos(g, x + b * 0.2, y - 18, b * 0.6, 18, c[0]); else if (k < 0.5) { kos(g, x + b * 0.3, y - 30, b * 0.4, 30, c[0]); kos(g, x + b * 0.5 - 1, y - 62, 3, 34, c[1]); }
    if (stolpi && r() < 0.5) { const s = x + b * 0.68; for (const q of [-13, 0, 11]) kos(g, s + q, y - 24, 3, 24, '#2a2038'); kos(g, s - 16, y - 54, 33, 31, preliv(g, s - 16, 0, s + 17, 0, '#8a5b52', '#4a3343')); lik(g, '#3b2a3b', [s - 19, y - 54], [s, y - 70], [s + 20, y - 54]); }
    if (p) for (let j = y + 14; j < DNO; j += 17) for (let i = x + 9; i < x + b - 12; i += 14) kos(g, i, j, 8, Math.min(10, Math.max(0, DNO - 14 - j)), r() < p ? luc[Math.floor(r() * luc.length)] : 'rgba(22,18,44,.34)');
    x += b + (r() < 0.3 ? 14 : 0);
  }
}
const daljnoMesto = (g, w, r) => { stolpnice(g, w, r, { od: 120, do: 300, sir: 46, c: ['#94698a', '#855f86'], p: 0 }); stolpnice(g, w, r, { od: 60, do: 210, sir: 60, c: ['#6f5079', '#614873'], luc: ['#ffc98a'], p: 0.12 }); meglica(g, w, TLA - 170, 'rgba(255,170,130,0)', 'rgba(255,166,130,.5)'); };
function newyork(g, w, r) { stolpnice(g, w, r, { od: 70, do: 250, sir: 92, c: ['#5b3f5e', '#36294c'], luc: ['#ffcf87', '#ffb76a', '#ffe7bd'], p: 0.3, stolpi: 1 }); pod(g, w, '#36294c'); meglica(g, w, TLA - 120, 'rgba(210,110,110,0)', 'rgba(206,112,116,.5)'); }
function razvoj(g, w, r, logo) {
  /** Preskusni okvir: portal z batom, ki stiska vzorec. */
  const okvir = (x, h) => { for (const q of [0, 126]) kos(g, x + q, TLA - h, 24, h + 60, preliv(g, x + q, 0, x + q + 24, 0, '#8fb4b8', '#3c5a64')); kos(g, x - 10, TLA - h - 26, 170, 34, '#5b8088'); kos(g, x + 56, TLA - h + 8, 38, 70, '#2c4650'); kos(g, x + 66, TLA - h + 78, 18, h - 176, '#dff2f2'); kos(g, x + 44, TLA - 100, 62, 14, '#48666e'); kos(g, x + 58, TLA - 86, 34, 40, preliv(g, x + 58, 0, x + 92, 0, '#e8f4f4', '#8ba6aa')); kos(g, x - 4, TLA - 46, 158, 110, '#2a434c'); kos(g, x + 10, TLA - 34, 60, 5, '#5fe8d0'); };
  /** Merilnica za steklom. */
  const soba = (x, b) => { const y = TLA - 170; kos(g, x, y, b, 230, '#24404a'); kos(g, x + 8, y + 10, b - 16, 118, preliv(g, 0, y, 0, y + 128, '#5fb9b4', '#2f6b74')); sij(g, x + b / 2, y + 60, b * 0.42, '#8ffff0'); for (let i = 0; i < 4; i++) { const a = x + 24 + i * (b - 70) / 3.6; kos(g, a, y + 84, 40, 44, '#1f3a44'); kos(g, a + 6, y + 62, 26, 20, '#16313a'); kos(g, a + 9, y + 65, 20, 14, r() < 0.5 ? '#9ffbe6' : '#6fc9e8'); } for (let i = 1; i < 4; i++) kos(g, x + i * b / 4 - 2, y + 10, 4, 118, '#1b323b'); lik(g, 'rgba(255,255,255,.10)', [x + 20, y + 10], [x + 70, y + 10], [x + 30, y + 128], [x + 8, y + 128], [x + 8, y + 50]); kos(g, x - 6, y - 8, b + 12, 12, '#3f626b'); };
  okvir(70, 250); soba(290, 330); okvir(700, 210); okvir(900, 270); soba(1130, 380); okvir(1590, 240); soba(1790, 210);
  for (let x = 170; x < w; x += 300) { kos(g, x, 70, 120, 6, '#eafffb'); sij(g, x + 60, 76, 110, '#aefcf0'); }
  tabla(g, 700, 158, logo); pod(g, w, '#28424b', 22); meglica(g, w, TLA - 110, 'rgba(90,170,170,0)', 'rgba(104,168,170,.4)');
}
function menza(g, w, r, logo) {
  // pult z napami in paro
  const pult = (x, b) => { kos(g, x, 150, b, 200, 'rgba(255,214,150,.10)'); for (let i = 0; i + 130 <= b; i += 150) { lik(g, preliv(g, x + i, 0, x + i + 120, 0, '#b9aca0', '#6b5a58'), [x + i + 34, 150], [x + i + 90, 150], [x + i + 124, 214], [x + i, 214]); kos(g, x + i + 48, 0, 28, 152, '#6e5e5c'); kos(g, x + i, 212, 124, 8, '#d8cabb'); sij(g, x + i + 62, 262, 70, '#ffd58a'); kos(g, x + i + 26, TLA - 116, 72, 26, preliv(g, x + i + 26, 0, x + i + 98, 0, '#d3c8bd', '#7f706c')); for (let k = 0; k < 5; k++) krog(g, x + i + 44 + r() * 40, TLA - 134 - k * 15, 9 + k * 3, 'rgba(255,240,220,.07)'); } kos(g, x - 12, TLA - 92, b + 24, 12, '#d9b98c'); kos(g, x, TLA - 80, b, 140, preliv(g, 0, TLA - 80, 0, DNO, '#8b5f48', '#573b3a')); for (let i = 20; i < b; i += 60) kos(g, x + i, TLA - 68, 3, 100, 'rgba(255,220,170,.18)'); };
  const miza = x => { kos(g, x, TLA - 40, 150, 8, '#c79a6a'); kos(g, x + 14, TLA - 32, 6, 90, '#4b3438'); kos(g, x + 130, TLA - 32, 6, 90, '#4b3438'); for (const q of [-28, 154]) { kos(g, x + q, TLA - 20, 26, 5, '#a35b48'); kos(g, x + (q < 0 ? q : q + 21), TLA - 56, 5, 40, '#a35b48'); kos(g, x + q + 10, TLA - 16, 4, 60, '#4b3438'); } for (let i = 0; i < 3; i++) { kos(g, x + 24 + i * 42, TLA - 44, 24, 4, '#e8dccb'); if (r() < 0.6) kos(g, x + 30 + i * 42, TLA - 54, 9, 10, '#e07a54'); } };
  pult(60, 600); for (let i = 0; i < 4; i++) miza(730 + i * 226); pult(1650, 300);
  // okna v jedilnici in viseče luči
  for (let i = 0; i < 4; i++) { const x = 750 + i * 226; kos(g, x, 176, 140, 110, '#3b2b36'); kos(g, x + 6, 182, 128, 98, preliv(g, 0, 182, 0, 280, '#6d6f94', '#e0a27c')); kos(g, x + 68, 182, 4, 98, '#3b2b36'); }
  for (let x = 700; x < 1640; x += 113) svetilka(g, x, 118, '#ffdc98');
  tabla(g, 1440, 64, logo); pod(g, w, '#4f3638', 18); meglica(g, w, TLA - 90, 'rgba(200,130,90,0)', 'rgba(190,124,90,.4)');
}
const vrhovi = (g, w) => { greben(g, w, 300, [[46, 1, 0.6], [22, 3, 2], [7, 8, 1]], '#8fa3cc'); greben(g, w, 352, [[38, 2, 3.6], [14, 5, 0.5]], '#7489b8'); greben(g, w, 408, [[26, 3, 1.2], [9, 7, 4]], '#566c9c'); meglica(g, w, 330, 'rgba(190,210,245,0)', 'rgba(178,200,238,.62)'); };
function pohorje(g, w, r) {
  const tla = x => 436 - 26 * Math.sin(x / w * Math.PI * 4 + 0.8) - 10 * Math.sin(x / w * Math.PI * 10);
  /** Smreka v krošnjah s snegom na vejah. */
  const smreka = (x, y, h, c) => { const b = h * 0.2; kos(g, x - 2, y - 4, 4, 14, '#22283f'); for (let i = 0; i < 5; i++) { const t = y - h * (i * 0.19), q = b * (1 - i * 0.17); lik(g, c, [x - q, t], [x, t - h * 0.32], [x + q, t]); g.strokeStyle = 'rgba(206,224,250,.34)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - q, t); g.lineTo(x - q * 0.36, t - h * 0.2); g.stroke(); } };
  for (let i = 0; i < 120; i++) { const x = 12 + (i * 97.3) % (w - 24); smreka(x, tla(x) + 4, 58 + r() * 56, '#2b3d63'); }
  // žičnica
  g.strokeStyle = '#4a5c88'; const st = [140, 652, 1164, 1676], vr = x => tla(x) - 170; for (const x of st) { g.lineWidth = 5; g.beginPath(); g.moveTo(x, tla(x) + 20); g.lineTo(x, vr(x)); g.moveTo(x - 26, vr(x)); g.lineTo(x + 26, vr(x)); g.stroke(); }
  g.lineWidth = 2; st.forEach((x, i) => { const n = st[(i + 1) % 4] + (i === 3 ? w : 0), y1 = vr(st[(i + 1) % 4]); g.beginPath(); g.moveTo(x, vr(x)); g.quadraticCurveTo((x + n) / 2, (vr(x) + y1) / 2 + 40, n, y1); g.stroke(); const gx = (x + n) / 2, gy = (vr(x) + y1) / 2 + 20; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx, gy + 16); g.stroke(); g.fillStyle = '#b0554e'; g.beginPath(); g.roundRect(gx - 15, gy + 16, 30, 26, 6); g.fill(); kos(g, gx - 11, gy + 21, 22, 10, '#ffdf9c'); });
  g.fillStyle = preliv(g, 0, 420, 0, DNO, '#a9bce0', '#6f86b6'); g.beginPath(); g.moveTo(0, DNO); for (let x = 0; x <= w; x += 8) g.lineTo(x, tla(x) + 14); g.lineTo(w, DNO); g.fill();
  for (let i = 0; i < 26; i++) { const x = 20 + (i * 311.7) % (w - 40); smreka(x, tla(x) + 34, 96 + r() * 50, '#1f2d50'); }
  meglica(g, w, TLA - 110, 'rgba(150,176,226,0)', 'rgba(150,176,226,.62)');
}

/** Prostor → { daljna(g, w, r), srednja(g, w, r, logo) }; platno 2048 × 512, tla pri 470. nebo = odtenek neba (prostori na prostem), brez = brez bližnje jeklene konstrukcije. */
export const PROSTORI = {
  livarna: { srednja: livarna, daljna: (g, w, r) => stena(g, w, r, ['#4a3654', '#774244', '#ffc27a', '#3a2c4a']) },
  stiskalnica: { srednja: stiskalnica, daljna: (g, w, r) => stena(g, w, r, ['#42587c', '#7388a6', '#d8ecff', '#2b3c5c']) },
  valjarna: { srednja: valjarna, daljna: (g, w, r) => stena(g, w, r, ['#41605f', '#86988a', '#fff2cf', '#2a4448']) },
  kovacija: { srednja: kovacija, daljna: (g, w, r) => stena(g, w, r, ['#4a2c44', '#8c4540', '#ff9c66', '#2f2036']) },
  skladisce: { srednja: skladisce, daljna: (g, w, r) => stena(g, w, r, ['#4a4470', '#8a7898', '#ffe2b8', '#34305a']) },
  alcad: { srednja: alcad, daljna: (g, w, r) => stena(g, w, r, ['#16233f', '#1e3252', '#6fc6ff', '#0e1830'], false) },
  sevojno: { srednja: sevojno, daljna: (g, w, r) => stena(g, w, r, ['#5a3640', '#94604c', '#ffc890', '#3b2530']) },
  sibenik: { srednja: sibenik, daljna: otoki, nebo: [0.86, 1.02, 1.12], brez: 1 },
  newyork: { srednja: newyork, daljna: daljnoMesto, nebo: [1.02, 0.86, 1.06], brez: 1 },
  razvoj: { srednja: razvoj, daljna: (g, w, r) => stena(g, w, r, ['#2c4a56', '#587f86', '#c4fff2', '#1f3640']) },
  menza: { srednja: menza, daljna: (g, w, r) => stena(g, w, r, ['#5c4040', '#9a7052', '#ffdf9e', '#3d2c36'], false), brez: 1 },
  pohorje: { srednja: pohorje, daljna: vrhovi, nebo: [0.52, 0.74, 1.06], brez: 1 },
};
