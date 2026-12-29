/* =====================================================================
   GNEČA — oprema.js: videz topa in kostumi tekačev iz trgovine (samo
   videz; ključi = value.key v shared/cosmetics.js) in 2D predogled za
   trgovino. 3D oblike so v render/skins.js. Tekači ostanejo modri
   (kostum spremeni odtenek in dodatke), da se strani ločita.
   ===================================================================== */
import { gameItemOf } from '../../shared/cosmetics.js';

/** Top: body (cev in krogla), dark (podstavek), accent, shape (render/skins.js). */
export const TOPOVI = {
  sliva: { body: '#8d5be0', dark: '#2d1a55', accent: '#d9c2ff' },
  limeta: { body: '#9ed62b', dark: '#2c4414', accent: '#f0ffc0' },
  sod: { body: '#a86f3c', dark: '#4a2d16', accent: '#5f6672', shape: 'sod' },
  kornet: { body: '#e2a85c', dark: '#7a4a26', accent: '#ff9fcf', shape: 'kornet' },
  raketa: { body: '#eef2f8', dark: '#28324a', accent: '#ff8a1f', shape: 'raketa' },
  zlat: { body: '#f2bd35', dark: '#6b4508', accent: '#fff0b0', metal: 0.85 },
  parni: { body: '#6d7684', dark: '#2a2f3a', accent: '#d08a3c', shape: 'parni', metal: 0.6 },
  ledeni: { body: '#a8e6ff', dark: '#3f7fb0', accent: '#ffffff', shape: 'ledeni' },
};

/** Kostum: color/giant (odtenek modre), hat (oblika pokrivala), eyes ('ocala' | 'kiklop' | 'preveza' | 'smucar'). */
export const KOSTUMI = {
  slamnik: { color: '#58b0ff', giant: '#2a68d6', hat: 'slamnik' },
  cof: { color: '#4d9dff', giant: '#2456cc', hat: 'cof' },
  ocala: { color: '#2f8fff', giant: '#1a50c8', eyes: 'ocala' },
  celada: { color: '#4aa8f5', giant: '#2060cc', hat: 'celada' },
  kiklop: { color: '#5a8cff', giant: '#3450d8', eyes: 'kiklop' },
  cilinder: { color: '#3c86f0', giant: '#1c48b8', hat: 'cilinder' },
  gusar: { color: '#3a9ae8', giant: '#1c58b8', hat: 'gusar', eyes: 'preveza' },
  krona: { color: '#4f7dff', giant: '#2f46d8', hat: 'krona' },
  kavboj: { color: '#55a6f2', giant: '#2864c4', hat: 'kavboj' },
  mojster: { color: '#3f95ea', giant: '#1f58bd', hat: 'mojster', eyes: 'ocala' },
  snezak: { color: '#7cc4ff', giant: '#3f86e0', hat: 'usesniki', eyes: 'smucar' },
};

/** Opremljen videz iz equipped: { cannon, runner } ({ key, … } ali null). */
export function opremaIz(equipped) {
  const get = (slot, map) => { const k = gameItemOf(equipped, 'gneca', slot)?.value?.key; return k && Object.hasOwn(map, k) ? { key: k, ...map[k] } : null; };
  return { cannon: get('cannon', TOPOVI), runner: get('runner', KOSTUMI) };
}

/* ------------------------------------------------------------ 2D predogled (shop.js) */

const TAU = Math.PI * 2;
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const oval = (g, c, x, y, rx, ry = rx, a = 0, b = TAU) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, a, b); g.fill(); };
const box = (g, c, x, y, w, h, r = 2) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

/** Pokrivala: izhodišče je vrh glave, y navzgor negativen, glava ima polmer 13. */
const HATS = {
  slamnik: g => { oval(g, '#e8c25a', 0, 3, 22, 5); oval(g, '#f2d27a', 0, 2, 11, 10, Math.PI, TAU); box(g, '#d8433c', -11, -1, 22, 3, 0); },
  cof: g => { oval(g, '#f4f6fb', 0, -11, 5); oval(g, '#ffd23f', 0, 5, 13.5, 13, Math.PI, TAU); box(g, '#f4f6fb', -14, 2, 28, 5, 2.5); },
  celada: g => { oval(g, '#ffc928', 0, 5, 14, 13, Math.PI, TAU); box(g, '#e0a800', -17, 3, 34, 4); box(g, '#ffe27a', -2.5, -8, 5, 11); },
  mojster: g => { oval(g, '#f4f6fb', 0, 5, 14, 13, Math.PI, TAU); box(g, '#c4ccd8', -17, 3, 34, 4); box(g, '#ff8a1f', -14, -1, 28, 3, 0); },
  cilinder: g => { box(g, '#1b1d2a', -10, -17, 20, 20); box(g, '#1b1d2a', -17, 1, 34, 4); box(g, '#b98cff', -10, -4, 20, 4, 0); },
  gusar: g => { poly(g, '#23242e', [[-20, 5], [-14, -7], [0, -13], [14, -7], [20, 5], [0, 1]]); oval(g, '#ffffff', 0, -5, 3.4); },
  krona: g => { poly(g, '#ffd23f', [[-12, 4], [-14, -11], [-6, -3], [0, -14], [6, -3], [14, -11], [12, 4]]); oval(g, '#4de1ff', 0, -1, 2.4); },
  kavboj: g => { oval(g, '#8a5a32', 0, 3, 22, 5); box(g, '#a06a3c', -10, -11, 20, 14, 5); box(g, '#ffd23f', -10, -1, 20, 3, 0); },
  usesniki: g => { g.strokeStyle = '#f4f6fb'; g.lineWidth = 3; g.beginPath(); g.arc(0, 12, 14.5, Math.PI, TAU); g.stroke(); oval(g, '#ff9fcf', -14, 13, 4.5, 6); oval(g, '#ff9fcf', 14, 13, 4.5, 6); },
};

function risiOci(g, kind) {
  if (kind === 'ocala') { box(g, '#14182a', -11.5, -6, 10, 8, 3); box(g, '#14182a', 1.5, -6, 10, 8, 3); box(g, '#14182a', -3, -4, 6, 2, 0); box(g, '#5d6a95', -9, -4.5, 3, 2, 1); box(g, '#5d6a95', 4, -4.5, 3, 2, 1); return; }
  if (kind === 'smucar') { box(g, '#f4f6fb', -12.5, -7, 25, 10, 5); box(g, '#ff9f2e', -10.5, -5, 21, 6, 3); return; }
  if (kind === 'kiklop') { oval(g, '#ffffff', 0, -2, 7); oval(g, '#141420', 0, -1.5, 3.6); return; }
  for (const s of [-1, 1]) {
    if (s > 0 && kind === 'preveza') { oval(g, '#14141c', 5.5, -2, 5); g.strokeStyle = '#14141c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-12, -9); g.lineTo(13, 0); g.stroke(); continue; }
    oval(g, '#ffffff', s * 5.5, -2, 4.4); oval(g, '#141420', s * 5.5, -1.6, 2.3);
  }
}

function risiTekaca(g, o, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k);
  oval(g, 'rgba(0,0,0,.18)', 0, 27, 14, 4);
  box(g, o.color, -13, -17, 26, 44, 13); box(g, 'rgba(255,255,255,.22)', -9, -12, 5, 26, 2.5);
  risiOci(g, o.eyes);
  if (o.hat) { g.translate(0, -17); HATS[o.hat](g); }
  g.restore();
}

function risiTop(g, o, x, y) {
  g.save(); g.translate(x, y);
  oval(g, 'rgba(0,0,0,.18)', 0, 30, 34, 6);
  box(g, o.dark, -28, 12, 56, 17, 6); oval(g, o.body, 0, 6, 22);
  g.rotate(0.5);
  if (o.shape === 'kornet') { poly(g, o.body, [[-7, 0], [7, 0], [15, -42], [-15, -42]]); oval(g, o.accent, 0, -45, 16, 12); oval(g, '#fff6ea', -4, -53, 9, 7); }
  else if (o.shape === 'raketa') { poly(g, o.accent, [[-10, -4], [-20, 8], [-10, 6]]); poly(g, o.accent, [[10, -4], [20, 8], [10, 6]]); box(g, o.body, -10, -44, 20, 48, 6); box(g, o.accent, -10, -34, 20, 6, 0); oval(g, '#4de1ff', 0, -18, 4.5); }
  else { box(g, o.body, -10, -46, 20, 50, 4); box(g, o.dark, -13, -50, 26, 8, 4); }
  if (o.shape === 'sod') for (const q of [-34, -18]) box(g, o.accent, -11.5, q, 23, 4, 1);
  if (o.shape === 'parni') { box(g, o.accent, -11.5, -30, 23, 4, 1); g.rotate(-0.5); box(g, o.dark, -26, -34, 9, 30, 2); oval(g, 'rgba(255,255,255,.75)', -20, -42, 7); oval(g, 'rgba(255,255,255,.5)', -13, -50, 9); }
  if (o.shape === 'ledeni') { g.rotate(-0.5); for (const [q, h] of [[-26, 22], [-17, 30], [20, 24], [28, 16]]) poly(g, q < 0 ? '#e6f8ff' : '#d0f1ff', [[q - 5, 14], [q + 5, 14], [q, 14 - h]]); }
  if (o.metal > 0.8) { g.fillStyle = '#ffffffcc'; g.beginPath(); g.ellipse(-4, -28, 2, 12, 0, 0, TAU); g.fill(); }
  g.restore();
}

/** Nariši predmet na canvas (razmerje 5 : 3). */
export function predogled(canvas, it) {
  const g = canvas.getContext('2d'), k = canvas.width / 150;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 150, 90);
  const bg = g.createLinearGradient(0, 0, 0, 90); bg.addColorStop(0, '#8fc4f2'); bg.addColorStop(0.55, '#ffe3b8'); bg.addColorStop(0.56, '#f2d49a'); bg.addColorStop(1, '#dcae6c');
  box(g, bg, 0, 0, 150, 90, 10);
  if (it.slot === 'cannon') return risiTop(g, TOPOVI[it.value.key], 68, 54);
  const o = KOSTUMI[it.value.key];
  risiTekaca(g, o, 34, 50, 0.72); risiTekaca(g, o, 116, 50, 0.72); risiTekaca(g, o, 75, 52, 1.15);
}
