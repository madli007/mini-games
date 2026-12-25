/* ALUMINIJADA — rjavci.js: risbe rjavcev, šefov 3.–5. poglavja in predmetov, ki jih varuješ (deli za atlas, platno 2D), ter njihova animacija. Izhodišče je na tleh, lik gleda desno. */
import { nagib } from './gib.js';

const TAU = Math.PI * 2, INK = '#141829';
const kos = (g, fill, path, w = 0.75) => { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } };
const box = (x, y, w, h, r) => g => g.roundRect(x, y, w, h, r), krog = (x, y, r) => g => g.arc(x, y, r, 0, TAU), elipsa = (x, y, a, b, r = 0) => g => g.ellipse(x, y, a, b, r, 0, TAU);
const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
const RJA = ['#e8955a', '#b8562a', '#6b2a12'], TEMNA = ['#b8632f', '#7f3517', '#421707'], jeklo = (g, x0, x1) => lin(g, x0, 0, x1, 0, '#dfe7f2', '#9aa9bf', '#5d6a82');
/** Pege in luske rje; vzorec je stalen (brez naključja), da je risba vedno enaka. */
function luske(g, x, y, w, h, n) { for (let i = 0; i < n; i++) { const a = (i * 0.618) % 1, b = (i * 0.377 + 0.2) % 1, r = 0.5 + (i * 7 % 5) * 0.22; g.fillStyle = i % 3 ? 'rgba(74,26,8,.42)' : 'rgba(255,178,110,.5)'; g.beginPath(); g.ellipse(x + a * w, y + b * h, r, r * 0.7, a * 3, 0, TAU); g.fill(); } }
/** Oči in usta: jezen = nagnjene obrvi. */
function obraz(g, x, y, k = 1, jezen = true) {
  for (const d of [0, 3.1]) { kos(g, '#fff6df', elipsa(x + d * k, y, 1.35 * k, 1.55 * k), 0.45 * k); g.fillStyle = '#1c1210'; g.beginPath(); g.arc(x + (d + 0.45) * k, y + 0.1 * k, 0.65 * k, 0, TAU); g.fill(); }
  g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 0.75 * k; g.beginPath(); const e = jezen ? 0.7 : -0.5; g.moveTo(x - 1.4 * k, y - (1.9 + e) * k); g.lineTo(x + 1.1 * k, y - (1.9 - e) * k); g.moveTo(x + 4.5 * k, y - (1.9 + e) * k); g.lineTo(x + 2.1 * k, y - (1.9 - e) * k); g.stroke();
}
const usta = (g, x, y, k = 1) => { kos(g, '#2a0f08', p => { p.moveTo(x - 2 * k, y); p.quadraticCurveTo(x + 0.6 * k, y + 0.7 * k, x + 3.2 * k, y - 0.4 * k); p.quadraticCurveTo(x + 1.8 * k, y + 2.4 * k, x - 0.3 * k, y + 1.9 * k); p.closePath(); }, 0.45 * k); g.fillStyle = '#fff2d0'; g.fillRect(x - 0.6 * k, y + 0.3 * k, 0.9 * k, 0.8 * k); g.fillRect(x + 1.3 * k, y + 0.2 * k, 0.9 * k, 0.8 * k); };
const noge = (g, a, r = 2) => { for (const x of a) kos(g, TEMNA[1], elipsa(x + 0.5, -1.4, r + 0.6, 1.5), 0.6); };
/** Grudast obris okoli sredine. */
const gruda = (cx, cy, a, b, n = 11, m = 0.09) => p => { for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4) * TAU, r = 1 + Math.sin(t * n + 1) * m * 0.6 + Math.sin(t * 5) * m * 0.5; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * a * r, cy + Math.sin(t) * b * r); } p.closePath(); };
const telo = (g, cx, cy, a, b, n, m) => { kos(g, lin(g, cx - a, cy - b, cx + a, cy + b, ...RJA), gruda(cx, cy, a, b, n, m), 0.9); g.save(); g.beginPath(); gruda(cx, cy, a, b, n, m)(g); g.clip(); luske(g, cx - a, cy - b, a * 2, b * 2, Math.round(a * 3)); g.restore(); };

const mali = g => { noge(g, [-2.6, 2.4], 1.6); telo(g, 0, -7.4, 5.6, 5.8, 9); obraz(g, 0.3, -8.8, 0.95); usta(g, 1.2, -5.8, 0.8); kos(g, '#9aa9bf', box(-3.6, -14.8, 3.4, 2.2, 0.5), 0.5); };
const rjavec = g => { noge(g, [-3.2, 2.8]); telo(g, 0, -10.6, 6.4, 8.6, 11); obraz(g, 0.4, -14, 1.05); usta(g, 1.4, -10.4); kos(g, jeklo(g, -5, 0), box(-4.6, -20.6, 4.6, 2.6, 0.6), 0.55); kos(g, '#7d8ba3', krog(-2.3, -20.8, 1), 0.45); };
const celada = g => { rjavec(g); kos(g, lin(g, -7, 0, 7, 0, '#f4f7fc', '#a9b6c9', '#5d6a82'), p => { p.moveTo(-6.8, -15.6); p.bezierCurveTo(-7, -25, 6.8, -25, 6.9, -15.6); p.quadraticCurveTo(0, -17.2, -6.8, -15.6); }, 0.9); kos(g, '#76849c', box(-7.8, -16.8, 16, 1.7, 0.8), 0.6); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-2.6, -20.4, 2, 0.8, -0.5, 0, TAU); g.fill(); };
const kislina = g => {
  kos(g, lin(g, -10, 0, -4, 0, '#d8f58a', '#86c21d', '#3c6408'), box(-10.4, -17.4, 6, 12.4, 2.4), 0.8); kos(g, '#39445e', box(-9, -19.4, 3.2, 2.2, 0.6), 0.5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-9.4, -15.4, 1.1, 7);
  rjavec(g); g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-6, -6.4); g.quadraticCurveTo(0, -2.4, 5.4, -6); g.stroke(); g.strokeStyle = '#86c21d'; g.lineWidth = 0.8; g.stroke();
  for (const [x, y] of [[-3.6, -7], [4.2, -11.2]]) kos(g, '#b6ea3c', krog(x, y, 0.9), 0.4);
};
const plavalec = g => { rjavec(g); kos(g, '#f7f1e3', p => { p.ellipse(0, -6, 8.4, 3.4, 0, 0, TAU); p.ellipse(0, -6.4, 5.6, 1.5, 0, 0, TAU, true); }, 0.8); for (const [a, b] of [[-7.4, -5.2], [-2, -3.4], [4.4, -3.8]]) kos(g, '#e2452f', elipsa(a + 1, b, 1.6, 1.1), 0.3); for (const x of [0.4, 3.7]) kos(g, 'rgba(120,215,255,.55)', krog(x, -14, 2), 0.7); g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1.6, -14.4); g.lineTo(-6, -15.4); g.stroke(); };
const gnezdo = g => {
  kos(g, lin(g, -10, -12, 10, 0, ...RJA), p => { p.moveTo(-11, 0); p.bezierCurveTo(-12, -9, -6, -15, 0, -14.6); p.bezierCurveTo(7, -15, 12, -8, 11, 0); p.closePath(); }, 0.95); luske(g, -9, -12, 18, 11, 26);
  for (const [x, y, r] of [[-4.6, -5.4, 2.6], [1.6, -8.6, 3], [5.8, -3.8, 2.1]]) { kos(g, TEMNA[2], elipsa(x, y, r, r * 0.86), 0.6); g.fillStyle = '#ffb347'; for (const d of [-0.8, 0.8]) { g.beginPath(); g.arc(x + d, y - 0.1, 0.45, 0, TAU); g.fill(); } }
};
const streznik = g => {
  kos(g, '#2a344c', box(-10.5, -2.6, 21, 2.6, 0.8)); kos(g, lin(g, -10, 0, 10, 0, '#4c5d80', '#2b3853', '#161e33'), box(-9.6, -34, 19.2, 31.8, 1.8), 1);
  for (let i = 0; i < 6; i++) { const y = -31.8 + i * 4.8; kos(g, '#0e1528', box(-7.8, y, 15.6, 3.8, 0.7), 0.45); g.fillStyle = '#3d4d70'; for (let k = 0; k < 5; k++) g.fillRect(-6.8 + k * 1.7, y + 1, 1, 1.8); g.fillStyle = i % 3 === 1 ? '#6fe3ff' : '#6dff9d'; g.beginPath(); g.arc(4, y + 1.9, 0.7, 0, TAU); g.arc(6, y + 1.9, 0.7, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-8.6, -33, 1.4, 29);
};
const pokal = g => {
  kos(g, lin(g, -8, 0, 8, 0, '#6b4a2c', '#4a2f18', '#2b1a0b'), box(-8, -6, 16, 6, 1), 0.9); kos(g, '#e9d9a4', box(-4.4, -4.6, 8.8, 2.8, 0.5), 0.45); const z = lin(g, -9, 0, 9, 0, '#fff6d6', '#e9bd45', '#8f6410');
  g.lineWidth = 3; g.strokeStyle = INK; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 8.4, -23, 3.6, 4.6, 0, 0, TAU); g.stroke(); } g.lineWidth = 1.6; g.strokeStyle = '#d9a52f'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 8.4, -23, 3.6, 4.6, 0, 0, TAU); g.stroke(); }
  kos(g, z, p => { p.moveTo(-4.4, -6); p.quadraticCurveTo(-1, -9, -1.2, -14); p.lineTo(1.2, -14); p.quadraticCurveTo(1, -9, 4.4, -6); p.closePath(); }, 0.8); kos(g, z, p => { p.moveTo(-9, -31); p.lineTo(9, -31); p.bezierCurveTo(9, -19, 4, -14, 0, -13.6); p.bezierCurveTo(-4, -14, -9, -19, -9, -31); }, 1); kos(g, '#fff3c4', elipsa(0, -31, 9, 1.7), 0.7);
  g.fillStyle = '#7a520c'; g.font = '800 7px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Al', 0, -21); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-5, -25, 1, 3.6, 0.15, 0, TAU); g.fill();
};
const dvigalo = g => {
  kos(g, '#39445e', box(-13, -3, 26, 3, 1)); for (const x of [-10.5, 7.5]) kos(g, lin(g, x, 0, x + 3, 0, '#ffd569', '#eda52a', '#a8640e'), box(x, -44, 3, 41.5, 0.6), 0.8); kos(g, '#39445e', box(-12.4, -47, 24.8, 4, 1)); kos(g, jeklo(g, -3, 3), krog(0, -45, 3.2), 0.8);
  g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1.6, -44); g.lineTo(-1.6, -24); g.moveTo(1.6, -44); g.lineTo(1.6, -24); g.stroke(); kos(g, lin(g, -7, 0, 7, 0, '#d8e2f0', '#93a3ba', '#55637c'), box(-7, -24, 14, 20.6, 1.2), 0.9);
  kos(g, 'rgba(120,205,255,.55)', box(-5, -21, 10, 9, 0.8), 0.5); g.fillStyle = INK; for (let x = -6; x < 6; x += 3.2) { g.beginPath(); g.moveTo(x, -4.4); g.lineTo(x + 1.6, -4.4); g.lineTo(x + 3, -7.4); g.lineTo(x + 1.4, -7.4); g.fill(); }
};
/* ---------- šefi ---------- */
const delovodja = g => {
  noge(g, [-4.4, 4], 2.6); telo(g, 0, -13.4, 8.8, 11, 11, 0.07); kos(g, '#ff8a2f', p => { p.moveTo(-7.6, -14.6); p.lineTo(7.8, -14.6); p.lineTo(8, -5.4); p.lineTo(-7.9, -5.4); p.closePath(); }, 0.7); g.fillStyle = '#f4f7df'; g.fillRect(-7.4, -11.2, 15, 1.6); g.fillStyle = '#2a1a12'; g.fillRect(-0.4, -14.4, 0.8, 9);
  obraz(g, 0.4, -19, 1.25); usta(g, 1.6, -15.6, 0.9); kos(g, lin(g, -8, 0, 8, 0, '#fff3c4', '#ffd23f', '#b07a10'), p => { p.moveTo(-7.4, -21.6); p.bezierCurveTo(-7.6, -31, 7.6, -31, 7.6, -21.6); p.quadraticCurveTo(0, -23, -7.4, -21.6); }, 0.95); kos(g, '#e0a91e', box(-8.4, -22.8, 18, 1.8, 0.9), 0.6); luske(g, -6, -28, 11, 5, 9);
  g.strokeStyle = INK; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-3, -14.6); g.quadraticCurveTo(0, -8, 3.4, -11); g.stroke(); kos(g, jeklo(g, 2, 6), p => { p.arc(4, -10, 1.7, 0, TAU); p.rect(4, -11.6, 3.4, 1.6); }, 0.5);
};
const velikan = g => {
  for (const x of [-6.4, 5.4]) kos(g, lin(g, x - 4, 0, x + 4, 0, ...TEMNA), box(x - 3.8, -8, 8, 8, 2.4), 0.9); telo(g, 0, -20, 13, 14.6, 13, 0.07); for (const [x, y, w] of [[-9.6, -19, 9], [0.4, -24.6, 10], [-3, -12.6, 8]]) { kos(g, jeklo(g, x, x + w), box(x, y, w, 4.6, 0.8), 0.6); g.fillStyle = '#39445e'; for (const d of [1.2, w - 1.2]) { g.beginPath(); g.arc(x + d, y + 2.3, 0.6, 0, TAU); g.fill(); } }
  telo(g, 1.6, -36, 8.4, 7, 9, 0.08); obraz(g, 0.8, -37, 1.5); usta(g, 2.6, -32.6, 1.2); kos(g, jeklo(g, -5, 0), p => { p.moveTo(-6, -41); p.lineTo(-9.4, -47.6); p.lineTo(-2.4, -42.8); p.closePath(); }, 0.7); kos(g, jeklo(g, 4, 9), p => { p.moveTo(5.6, -42); p.lineTo(10.4, -47.6); p.lineTo(8.8, -39.6); p.closePath(); }, 0.7);
};
/** Roka velikana s kladivom; izhodišče je rama. */
const pest = g => { kos(g, lin(g, 0, -3, 0, 3, ...RJA), box(-2.6, -3, 15, 6, 2.8), 0.8); kos(g, lin(g, 0, -1, 0, 1, '#c58a55', '#7d4c28'), box(8, -1.3, 14, 2.6, 0.9), 0.6); kos(g, lin(g, 18, 0, 27, 0, '#dfe7f2', '#93a1b8', '#4f5b73'), box(18.6, -8, 8, 16, 1.6), 0.9); kos(g, RJA[1], krog(11.4, 0, 3.7), 0.8); };
const kolos = g => {
  kos(g, '#39445e', box(-17, -6, 34, 6, 1.6), 1); for (const x of [-12, -4, 4, 12]) kos(g, '#8f9db4', krog(x, -3, 2), 0.6); kos(g, lin(g, -15, 0, 15, 0, ...RJA), p => { p.moveTo(-13.6, -5.6); p.lineTo(-16, -36); p.quadraticCurveTo(0, -43, 16, -36); p.lineTo(13.6, -5.6); p.closePath(); }, 1.1); luske(g, -13, -36, 26, 30, 46);
  kos(g, jeklo(g, -9, 9), box(-9.6, -24, 19.2, 13, 1.6), 0.9); kos(g, '#1a0d08', box(-7.6, -22.4, 15.2, 9.8, 1), 0.5); kos(g, lin(g, 0, -22, 0, -13, '#ffef9a', '#ff8a24', '#b83708'), box(-6.6, -20.6, 13.2, 7.4, 0.8), 0); g.strokeStyle = '#2a1108'; g.lineWidth = 1.1; for (const x of [-3.8, 0, 3.8]) { g.beginPath(); g.moveTo(x, -22); g.lineTo(x, -13); g.stroke(); }
  for (const x of [-15.4, 9.4]) kos(g, jeklo(g, x, x + 6), box(x, -52, 6, 15, 1), 0.9); telo(g, 0, -44, 9.4, 7.4, 9, 0.06); obraz(g, -0.8, -45, 1.7); usta(g, 1.2, -40, 1.4); g.fillStyle = '#39445e'; for (const [x, y] of [[-12.6, -32], [12.4, -32], [-11.4, -10], [11.4, -10], [0, -34]]) { g.beginPath(); g.arc(x, y, 1, 0, TAU); g.fill(); }
};
/** Mojster Oksid: tanek gospod iz lusk rje, temno zelen plašč, visok klobuk iz cevi, zaviti žični brki. */
const oksid = g => {
  noge(g, [-2.4, 2.4], 2); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-1.8, -9); g.lineTo(-2.2, -2.4); g.moveTo(1.8, -9); g.lineTo(2.4, -2.4); g.stroke(); g.strokeStyle = TEMNA[1]; g.lineWidth = 1.7; g.stroke();
  kos(g, lin(g, -6, 0, 6, 0, '#5d8a63', '#2f5a3e', '#16301f'), p => { p.moveTo(-3.6, -20); p.lineTo(3.8, -20); p.quadraticCurveTo(6, -12, 6.6, -4.4); p.lineTo(3.4, -5.6); p.lineTo(0.6, -4); p.lineTo(-2.6, -5.6); p.lineTo(-7, -4); p.quadraticCurveTo(-5.4, -13, -3.6, -20); }, 0.85);
  kos(g, '#f1e3c4', p => { p.moveTo(-0.6, -20); p.lineTo(3.4, -20); p.lineTo(1.6, -14.6); p.closePath(); }, 0.45); g.fillStyle = '#e9bd45'; for (const y of [-12.4, -9.6]) { g.beginPath(); g.arc(1.8, y, 0.6, 0, TAU); g.fill(); } g.fillStyle = '#7a5a34'; g.fillRect(-4.6, -11, 2.6, 2.4);
  kos(g, lin(g, -4, -28, 5, -20, ...RJA), gruda(0.6, -23.6, 4.3, 4.6, 9, 0.05), 0.8); luske(g, -2.6, -27, 6, 6, 9); obraz(g, 0.9, -24.6, 0.85, false); kos(g, RJA[0], elipsa(3.7, -22.6, 1.3, 0.9), 0.45);
  g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(3, -21); g.quadraticCurveTo(6.6, -20, 7.4, -22.4); g.quadraticCurveTo(7, -24, 6, -22.8); g.moveTo(3, -21); g.quadraticCurveTo(-0.8, -19.6, -1.6, -21.6); g.quadraticCurveTo(-1.4, -23, -0.4, -22); g.stroke();
  g.save(); g.translate(0.2, -27.4); g.rotate(-0.13); kos(g, lin(g, -4, 0, 4, 0, '#d98a4e', '#8d4720', '#4b1e0b'), box(-3.2, -11.4, 6.4, 11.6, 0.6), 0.85); kos(g, '#6b2f12', box(-5.4, -1, 10.8, 1.8, 0.8), 0.6); kos(g, '#a35a2c', box(-3.9, -12.8, 7.8, 2.2, 0.6), 0.6); kos(g, '#2f5a3e', box(-3.2, -3.6, 6.4, 1.8, 0.1), 0.35); luske(g, -2.6, -10, 5, 6, 8); g.restore();
};
/** Metla Mojstra Oksida; izhodišče je roka. */
const metla = g => { kos(g, lin(g, 0, -1, 0, 1, '#c58a55', '#7d4c28'), box(-6, -0.8, 18, 1.6, 0.7), 0.5); kos(g, lin(g, 11, 0, 20, 0, '#ffe08a', '#d9a52f', '#8a5a14'), p => { p.moveTo(11, -1.8); p.lineTo(20, -4.6); p.lineTo(20.6, 4.6); p.lineTo(11, 1.8); p.closePath(); }, 0.7); g.strokeStyle = 'rgba(80,46,8,.7)'; g.lineWidth = 0.4; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(11.6, i * 0.7); g.lineTo(20, i * 1.8); g.stroke(); } kos(g, '#b3402a', box(10, -2.2, 2.2, 4.4, 0.5), 0.4); };
const kupcek = g => { kos(g, lin(g, -9, -7, 9, 0, ...RJA), p => { p.moveTo(-10, 0); p.quadraticCurveTo(-7, -3.4, -4, -3.6); p.quadraticCurveTo(-1, -8, 2.4, -5.4); p.quadraticCurveTo(6, -4, 10, 0); p.closePath(); }, 0.8); luske(g, -7, -4, 14, 4, 14); obraz(g, -1.6, -3.6, 0.6, false); };
/** Bela zastavica (ročica gre od izhodišča navzgor). */
const zastavica = g => { kos(g, '#a8713f', box(-0.5, -13, 1, 13, 0.4), 0.4); kos(g, '#fbfbf4', p => { p.moveTo(0.5, -12.8); p.quadraticCurveTo(4, -14.4, 8.4, -12.4); p.lineTo(8, -7.4); p.quadraticCurveTo(4, -9.2, 0.5, -7.6); p.closePath(); }, 0.55); };
const stikalo = g => { kos(g, jeklo(g, -5, 5), box(-5, -9, 10, 14, 1.6), 0.8); kos(g, '#10162a', box(-2.6, -6.6, 5.2, 9, 1), 0.5); };

/** Deli za atlas; velike enote imajo manj točk na enoto, da ostane platno majhno. */
export const RJAVCI = {
  mali: [[-8, -16, 9, 1], mali], rjavec: [[-9, -23, 10, 1], rjavec], celada: [[-10, -25, 11, 1], celada], kislina: [[-12, -23, 10, 1], kislina], plavalec: [[-10, -23, 11, 1], plavalec], gnezdo: [[-13, -17, 13, 1], gnezdo, 10],
  streznik: [[-12, -36, 12, 1], streznik, 10], pokal: [[-14, -34, 14, 1], pokal, 11], dvigalo: [[-14, -49, 14, 1], dvigalo, 10], delovodja: [[-12, -31, 13, 1], delovodja, 12], velikan: [[-16, -49, 16, 1], velikan, 10], pest: [[-4, -10, 28, 10], pest, 10],
  kolos: [[-19, -54, 19, 1], kolos, 10], oksid: [[-9, -43, 10, 1], oksid, 13], metla: [[-8, -6, 22, 6], metla, 11], kupcek: [[-11, -9, 11, 1], kupcek], zastavica: [[-2, -15, 10, 1], zastavica], stikalo: [[-6, -10, 6, 6], stikalo, 10],
};
const VISINA = { mali: -7, celada: 2, gnezdo: -6, streznik: 14, pokal: 13, delovodja: 9, velikan: 26, kolos: 32, oksid: 21, dvigalo: 27 };
const VELIKOST = { delovodja: 1.05, velikan: 1, kolos: 1 }, STOJI = new Set(['gnezdo', 'streznik', 'pokal', 'dvigalo', 'kolos']);
export const vrstaRisbe = u => (u.vr === 'stroj' && u.name === 'Dvigalo' ? 'dvigalo' : VISINA[u.vr] != null || u.vr === 'rjavec' || u.vr === 'kislina' || u.vr === 'plavalec' ? u.vr : null);
export const visinaRjavca = u => VISINA[vrstaRisbe(u)] ?? 0;

/** Nariše rjavca, šefa ali varovani predmet; ime = vrstaRisbe(u), v = spomin animacije. */
export function rjavecNarisi(P, s, u, ime, v, x, y, dt, orozje, luci) {
  const S = P.S, t = P.t + u.id * 1.7, ven = u.m === 'ven', stoji = STOJI.has(ime), d = stoji ? 1 : u.dir;
  if (ven) {
    v.out += dt; if (u.out === 'resen') return; const T = 2.4, a = Math.min(1, Math.max(0, (T - v.out) / 0.5)), c = [a, a, a, a]; if (v.out > T) return;
    if (u.out === 'voda') { S.kos(ime, x, y, Math.sin(v.out * 3) * 0.3, d, 1, c, 1); return; }
    if (ime === 'streznik' || ime === 'pokal' || ime === 'dvigalo') { S.kos(ime, x, y, Math.min(1.4, v.out * 2.6) * -0.9, 1, 1, c, 1); if (dt) P.fx.iskre(x, y - 14, 1, 110, [2.4, 1.8, 0.8], 0.4); return; }
    // rjavec se sesede v kupček rje in pomaha z zastavico
    const k = Math.min(1, v.out / 0.35), W = ime === 'kolos' || ime === 'velikan' ? 2 : ime === 'mali' ? 0.75 : 1.05;
    if (k < 1) S.kos(ime, x, y, 0, d * (1 + k * 0.5), 1 - k * 0.85, [1, 1, 1, 1 - k * 0.6], 1); if (dt && k < 1) { P.fx.dim(x, y - 5, 8 * W, 1, [0.62, 0.34, 0.2], 0.5); P.fx.drobci(x, y - 6, 1, 90, [1]); }
    if (k > 0.5 && ime !== 'gnezdo') S.kos('zastavica', x + 4.5 * W, y - 3 * W, Math.sin(v.out * 11) * 0.32, 1, 1, c, 1); S.kos('kupcek', x, y + 0.5, 0, d * W * k, W * k, c, 1); return;
  }
  const b = 1 + (v.zadet > 0.75 ? (v.zadet - 0.75) * 6 : 0), c = [b, b, b, 1], mirno = P.fx.mirno, hodi = Math.abs(u.vx) > 8 && u.m === 'tla' && !stoji, trese = (v.zadet || 0) * Math.sin(P.t * 40) * 0.06;
  const dih = stoji && ime !== 'gnezdo' && ime !== 'kolos' ? 0 : Math.sin(t * 2.4) * (mirno ? 0.008 : 0.024), rot = trese + (hodi ? Math.sin(P.t * 18) * 0.09 : 0) + (u.m === 'leti' ? Math.sin(P.t * 9) * 0.25 : 0), skok = hodi ? Math.abs(Math.sin(P.t * 18)) * 1.4 : 0, k = VELIKOST[ime] || 1, Y = y + 0.4 - skok;
  const roka = (del, rx, ry, e) => { const q = Math.cos(e), w = Math.sin(e); S.del(del, [q * d, w, -w * d, q, x + d * rx, Y - ry], c); };
  const kot = orozje ? nagib(u) : 0.5 + Math.sin(t * 1.7) * 0.08, zamah = v.zamah > 0 ? v.zamah * 1.2 : 0;
  if (ime === 'oksid') { if (!orozje) roka('metla', -3, 11, -1.25 + Math.sin(t * 1.4) * 0.05); }
  S.kos(ime, x, Y, rot, d * k * (1 - dih * 0.6), k * (1 + dih), c, 1);
  if (ime === 'velikan') roka('pest', 7, 25, kot - zamah); else if (orozje && ime !== 'kolos') roka('o_' + orozje, ime === 'mali' ? 3 : 2, ime === 'mali' ? 7 : 11, kot - zamah);
  if (ime === 'kolos') {
    const p = 0.7 + 0.3 * Math.sin(P.t * 5); S.kos('krogla', x, y - 17, 0, 1.5, 0.9, [2.4 * p, 1 * p, 0.25, 0.7], 0, 1); luci.push({ x, y: y - 18, r: 170, k: 0.75 * p, c: [2, 0.9, 0.3] }); if (orozje) roka('o_' + orozje, 10, 30, kot);
    if (dt && Math.random() < dt * 6) P.fx.dodaj({ k: 'dim1', x: x + (Math.random() < 0.5 ? -12.4 : 12.4), y: y - 53, vy: -34, u: 0.5, s0: 0.2, s1: 1, c0: [0.5, 0.42, 0.4], a: 0.55, zivi: 1.8, rot: x, veter: 1, lit: 1 });
  }
  if (ime === 'streznik') { for (let i = 0; i < 6; i++) if (Math.sin(P.t * (3 + i) + i * 2) > 0.2) S.kos('krogla', x + (i & 1 ? 4 : 6), y - 29.9 + i * 4.8, 0, 0.22, 0.22, i % 3 === 1 ? [0.6, 2, 2.6, 1] : [0.7, 2.6, 1.2, 1], 0, 1); luci.push({ x, y: y - 18, r: 110, k: 0.4, c: [0.4, 1.4, 1.8] }); }
  if (ime === 'pokal') { luci.push({ x, y: y - 22, r: 120, k: 0.45, c: [1.8, 1.4, 0.5] }); if (!mirno) { const q = (P.t * 0.45) % 1; S.kos('iskra', x - 6 + q * 12, y - 28 + q * 5, -1, 0.5, 0.6, [2.6, 2.4, 1.6, Math.sin(q * Math.PI)], 0, 1); } }
  if (ime === 'kislina' && dt && Math.random() < dt * 2.5) P.fx.dodaj({ k: 'krogla', x: x + d * 4, y: y - 9, vy: 14, g: 120, s0: 0.14, s1: 0.05, c0: [0.6, 1.5, 0.2], zivi: 0.5 });
  if ((ime === 'streznik' || ime === 'dvigalo') && dt && u.hp < (u.hpm || 100) * 0.5 && Math.random() < dt * 6) P.fx.iskre(x, y - 16, 3, 90, [2.4, 1.8, 0.8], 0.35);
}
