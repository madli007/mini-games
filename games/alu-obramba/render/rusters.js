/* =====================================================================
   ALU OBRAMBA — render/rusters.js: rezervna grafika rjavcev, njihove opreme
   in mojstra Jožeta (Canvas poti, okvir 100 × 100). Rjavci gledajo levo.
   ===================================================================== */
import { INK, metal, box, circle, poly, line, eyes, glow, mix } from './paint.js';

/** Grudasto telo iz rje. */
function blob(c, x, y, rx, ry, col, n = 13) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + ((i * 7) % 5 - 2) * 0.045; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  c.beginPath();
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) c.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2); c.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
  c.closePath();
  const g = c.createRadialGradient(x - rx * 0.4, y - ry * 0.5, 2, x, y, Math.max(rx, ry) * 1.2);
  g.addColorStop(0, mix(col, '#ffd9a0', 0.45)); g.addColorStop(0.5, col); g.addColorStop(1, mix(col, '#2a0f05', 0.5));
  c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  // luske rje
  for (const [dx, dy, r] of [[-0.35, 0.45, 5], [0.45, -0.3, 6], [0.5, 0.35, 4], [0.1, 0.62, 4], [-0.1, -0.65, 4]]) { c.beginPath(); c.ellipse(x + dx * rx, y + dy * ry, r, r * 0.6, 0.5, 0, 7); c.fillStyle = mix(col, dx > 0.2 ? '#ffb347' : '#3a1508', 0.45); c.fill(); }
}
function legs(c, x, y, col, gap = 12) { for (const s of [-1, 1]) { line(c, [[x + s * gap, y - 12], [x + s * gap - 1, y - 2]], INK, 11); line(c, [[x + s * gap, y - 12], [x + s * gap - 1, y - 3]], mix(col, '#2a0f05', 0.3), 6); c.beginPath(); c.ellipse(x + s * gap - 4, y - 2, 9, 5, 0, 0, 7); c.fillStyle = mix(col, '#2a0f05', 0.35); c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); } }
function arm(c, pts, col) { line(c, pts, INK, 10); line(c, pts, mix(col, '#2a0f05', 0.15), 5.5); }
function mouth(c, x, y, w = 10) {
  c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 0.9, x + w, y - 2); c.closePath(); c.fillStyle = '#3a1508'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
  box(c, x - w * 0.5, y, 5, 5, 1, '#fff6d8', 1.5); box(c, x + w * 0.15, y, 4, 4, 1, '#fff6d8', 1.5);
}
const RUST = '#b5572a';
/** Osnovni rjavec. */
function ruster(c, { col = RUST, x = 52, y = 58, rx = 28, ry = 30, armPts = [[30, 62], [16, 70]], eye = '#fff3b8' } = {}) {
  legs(c, x, 94, col);
  blob(c, x, y, rx, ry, col);
  eyes(c, x - 7, y - 8, 9, 10, -1, { col: eye });
  mouth(c, x - 7, y + 10);
  if (armPts) arm(c, armPts, col);
}

export const GEAR = {
  celada(c) { c.beginPath(); c.arc(50, 60, 30, Math.PI, 0); c.closePath(); c.fillStyle = metal(c, 30, 60, '#f2c832'); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); box(c, 14, 56, 66, 8, 4, metal(c, 56, 64, '#f2c832')); box(c, 45, 28, 10, 30, 4, metal(c, 28, 58, '#ffe07a'), 2); },
  vedro(c) { poly(c, [[30, 20], [72, 20], [80, 72], [20, 72]], metal(c, 20, 72, '#8c9cad')); box(c, 16, 66, 68, 9, 3, metal(c, 66, 75, '#aebdcc')); line(c, [[38, 32], [48, 44]], '#5c6b7c', 3); c.beginPath(); c.arc(50, 68, 34, 0.3, 2.84); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); },
  scit(c) { box(c, 30, 12, 36, 78, 4, metal(c, 12, 90, '#93a5b8')); for (const x of [39, 48, 57]) line(c, [[x, 17], [x, 85]], '#5f7084', 2.5); },
  lestev(c) { for (const x of [36, 62]) { line(c, [[x, 8], [x, 94]], INK, 8); line(c, [[x, 8], [x, 94]], '#c2cfdc', 4); } for (let y = 18; y < 90; y += 14) { line(c, [[36, y], [62, y]], INK, 7); line(c, [[38, y], [60, y]], '#c2cfdc', 3); } },
  kramp(c) { line(c, [[50, 24], [50, 90]], INK, 9); line(c, [[50, 24], [50, 90]], '#a9733f', 5); c.beginPath(); c.moveTo(16, 36); c.quadraticCurveTo(50, 8, 84, 36); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#b9c7d6'; c.stroke(); },
  deznik(c) { line(c, [[50, 30], [50, 92]], INK, 8); line(c, [[50, 30], [50, 92]], '#a9733f', 4); c.beginPath(); c.arc(50, 48, 40, Math.PI, 0); for (const x of [77, 50, 23]) c.quadraticCurveTo(x, 34, x - 13, 48); c.closePath(); c.fillStyle = metal(c, 8, 48, '#7d93aa'); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); for (const x of [37, 63]) line(c, [[50, 9], [x, 46]], '#4d6178', 2); },
  balon(c) { line(c, [[50, 60], [46, 92]], INK, 2.5); c.beginPath(); c.ellipse(50, 36, 25, 29, 0, 0, 7); c.fillStyle = '#e23b5a'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); poly(c, [[45, 70], [55, 70], [50, 62]], '#e23b5a', 2); c.beginPath(); c.ellipse(41, 26, 6, 10, 0.5, 0, 7); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); },
  odpad(c) { poly(c, [[20, 70], [44, 30], [78, 46], [70, 78]], metal(c, 30, 78, '#8c7a6b')); line(c, [[34, 60], [64, 52]], '#b5572a', 5); },
};
/** Oprema, vrisana na lik: (x, y) središče, s = velikost. */
const worn = (c, g, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); c.translate(-50, -50); GEAR[g](c); c.restore(); };

export const RUSTERS = {
  rjavec: c => ruster(c),
  vodja(c) {
    line(c, [[22, 92], [22, 6]], INK, 6); line(c, [[22, 92], [22, 6]], '#c9a06a', 3);
    c.beginPath(); c.moveTo(24, 7); c.quadraticCurveTo(44, 0, 62, 9); c.quadraticCurveTo(46, 16, 60, 28); c.quadraticCurveTo(42, 24, 24, 31); c.closePath(); c.fillStyle = '#e23b3b'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    ruster(c, { y: 62, ry: 27, armPts: [[36, 66], [22, 60]] });
  },
  celada(c) { ruster(c, { y: 62, ry: 28 }); worn(c, 'celada', 49, 35, 0.9); },
  vedro(c) { ruster(c, { y: 64, ry: 26 }); worn(c, 'vedro', 50, 28, 0.78); },
  vrtinec(c) {
    for (let i = 0; i < 6; i++) { const y = 88 - i * 14, w = 10 + i * 6.5; c.beginPath(); c.ellipse(50 + (i % 2 ? 4 : -4), y, w, 8, 0, 0, 7); c.fillStyle = i % 2 ? '#c79a68' : '#a97746'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
    eyes(c, 46, 34, 10, 12, -1, { col: '#fff3b8' }); mouth(c, 46, 50, 10);
    for (const [x, y] of [[12, 30], [90, 24], [86, 60], [16, 62]]) circle(c, x, y, 3, '#c79a68', 1.5);
  },
  scit(c) { ruster(c, { x: 58, armPts: null }); worn(c, 'scit', 24, 60, 0.78); arm(c, [[46, 66], [28, 66]], RUST); },
  lestvicar(c) { ruster(c, { x: 58, armPts: null }); worn(c, 'lestev', 26, 50, 0.98); arm(c, [[46, 62], [26, 58]], RUST); },
  skakac(c) {
    ruster(c, { rx: 22, ry: 30, armPts: null });
    box(c, 30, 34, 44, 7, 3, '#ff9d2e', 2.5); poly(c, [[72, 36], [86, 30], [82, 42]], '#ff9d2e', 2);
    line(c, [[2, 72], [98, 66]], INK, 7); line(c, [[3, 72], [97, 66]], '#c2cfdc', 3.5); arm(c, [[40, 62], [34, 70]], RUST);
  },
  kislina(c) {
    box(c, 66, 36, 20, 42, 8, metal(c, 36, 78, '#7fbf4a')); line(c, [[76, 36], [60, 26], [20, 40], [14, 58]], INK, 6); line(c, [[76, 36], [60, 26], [20, 40], [14, 58]], '#5a8f35', 3);
    ruster(c, { col: '#8c8a3a', armPts: [[34, 60], [17, 58]] });
    poly(c, [[8, 56], [20, 56], [14, 66]], '#c2cfdc', 2.5); circle(c, 12, 74, 4, '#a8ff3e', 1.5);
  },
  kopac(c) {
    worn(c, 'kramp', 22, 50, 0.72);
    ruster(c, { col: '#7a4a30', armPts: [[36, 62], [22, 58]] });
    box(c, 28, 30, 48, 8, 4, '#4b3a2c', 2.5); circle(c, 38, 32, 7, '#ffe98a'); glow(c, 34, 32, 20, '#ffe98a', 0.8);
  },
  velikan(c) {
    legs(c, 52, 94, '#8f4522', 18);
    blob(c, 54, 52, 41, 40, '#a34d24', 17);
    for (const [x, y, r] of [[78, 40, 9], [70, 68, 7], [40, 76, 6]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0.3, 0, 7); c.fillStyle = '#cfe6d8'; c.fill(); }
    eyes(c, 38, 36, 8, 11, -1, { col: '#fff3b8', mood: 'huda' }); mouth(c, 38, 54, 13);
    line(c, [[6, 20], [26, 78]], INK, 13); line(c, [[6, 20], [26, 78]], '#8ba0b5', 8); arm(c, [[44, 70], [24, 72]], '#a34d24');
    blob(c, 76, 12, 9, 9, RUST, 9); eyes(c, 73, 10, 3, 3.5, -1, { col: '#fff3b8' });
  },
  mali: c => ruster(c, { ry: 28 }),
  plavalec(c) {
    ruster(c, { col: '#9a6a3a', y: 60, armPts: [[32, 56], [12, 44]] });
    box(c, 26, 72, 54, 14, 7, '#ff8a3a', 3); for (const x of [36, 52, 68]) box(c, x, 72, 8, 14, 1, '#fff6d8', 1.5);
    c.beginPath(); c.arc(50, 34, 19, Math.PI, 0); c.closePath(); c.fillStyle = '#3fa0d8'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  },
  potapljac(c) {
    box(c, 66, 38, 18, 42, 8, metal(c, 38, 80, '#f2b632')); ruster(c, { col: '#7f5a3a', armPts: [[34, 64], [18, 74]] });
    box(c, 24, 38, 44, 21, 9, '#24304d', 3); box(c, 28, 42, 36, 13, 6, '#9fe8ff', 2); circle(c, 39, 48, 3.5, INK, 0); circle(c, 52, 48, 3.5, INK, 0);
    line(c, [[66, 46], [78, 42], [78, 14]], INK, 9); line(c, [[66, 46], [78, 42], [78, 14]], '#ff8a3a', 5);
  },
  vreca(c) {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(50 + s * 24, 44); c.quadraticCurveTo(50 + s * 52, 10, 50 + s * 47, 48); c.quadraticCurveTo(50 + s * 40, 40, 50 + s * 34, 56); c.closePath(); c.fillStyle = '#c98a5a'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
    c.beginPath(); c.moveTo(38, 26); c.quadraticCurveTo(12, 50, 22, 80); c.quadraticCurveTo(50, 96, 78, 80); c.quadraticCurveTo(88, 50, 62, 26); c.closePath(); c.fillStyle = metal(c, 26, 90, '#4a5470'); c.fill(); c.lineWidth = 3; c.stroke();
    poly(c, [[38, 28], [30, 10], [50, 18], [68, 8], [62, 28]], '#5d6a8a', 3); line(c, [[37, 28], [63, 28]], '#f2b632', 5);
    eyes(c, 42, 50, 8, 10, -1, { col: '#fff3b8', mood: 'huda' }); mouth(c, 42, 66, 10);
  },
  valjar(c) {
    box(c, 52, 12, 38, 8, 3, '#8f4522'); for (const x of [56, 84]) line(c, [[x, 20], [x, 50]], INK, 4);
    box(c, 40, 44, 54, 34, 7, metal(c, 44, 78, '#c9863a')); ruster2(c, 72, 34); circle(c, 78, 80, 15, '#3a4657'); circle(c, 78, 80, 6, '#c9d5e2', 2);
    line(c, [[26, 70], [52, 60]], INK, 9); line(c, [[26, 70], [52, 60]], '#8ba0b5', 5); circle(c, 26, 70, 25, metal(c, 45, 95, '#a1583a')); circle(c, 26, 70, 17, '#7f4226', 2); circle(c, 26, 70, 5, '#f2b632', 2);
    for (const a of [0.4, 2, 3.6, 5.2]) circle(c, 26 + Math.cos(a) * 12, 70 + Math.sin(a) * 12, 2.4, '#e08a4f', 0);
  },
  skrivac(c) {
    for (const [x, y, r] of [[26, 82, 17], [50, 86, 20], [76, 82, 17]]) circle(c, x, y, r, '#8794ad', 0);
    ruster(c, { col: '#6f5a66', y: 54, armPts: null, eye: '#ffe066' });
    c.beginPath(); c.moveTo(20, 70); c.quadraticCurveTo(22, 14, 54, 14); c.quadraticCurveTo(86, 16, 84, 70); c.quadraticCurveTo(70, 34, 50, 34); c.quadraticCurveTo(32, 36, 20, 70); c.closePath(); c.fillStyle = '#4a5470'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    for (const [x, y, r] of [[18, 88, 10], [42, 91, 11], [66, 90, 12], [88, 88, 9]]) circle(c, x, y, r, '#aab5ca', 0);
  },
  balon(c) { worn(c, 'balon', 62, 26, 0.62); c.save(); c.translate(6, 24); c.scale(0.8, 0.8); ruster(c, { armPts: [[58, 52], [66, 30]] }); c.restore(); },
  delovodja(c) {
    ruster(c, { y: 62, ry: 28, armPts: [[36, 72], [24, 70]] }); poly(c, [[30, 70], [74, 70], [78, 88], [26, 88]], '#f2b632', 2.5); line(c, [[40, 70], [40, 88]], '#fff6d8', 3); line(c, [[64, 70], [64, 88]], '#fff6d8', 3);
    worn(c, 'celada', 49, 34, 0.86); box(c, 12, 66, 18, 10, 4, metal(c, 66, 76, '#c9d5e2'), 2.5); for (const y of [56, 64, 74]) line(c, [[2, y], [9, 68 + (y - 64) * 0.3]], '#ffe66b', 2.5);
  },
  deznik(c) { ruster(c, { y: 66, ry: 25, rx: 25, armPts: null }); worn(c, 'deznik', 40, 44, 0.92); arm(c, [[46, 72], [37, 74]], RUST); },
  plezalec(c) {
    c.beginPath(); c.arc(62, 60, 26, 0, 7); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#d8b46a'; c.stroke();
    ruster(c, { x: 48, rx: 24, armPts: [[30, 58], [14, 40]] }); box(c, 24, 32, 44, 8, 3, '#e0503f', 2.5); c.beginPath(); c.moveTo(14, 42); c.quadraticCurveTo(2, 26, 18, 18); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#c9d5e2'; c.stroke();
  },
  vzmetnik(c) {
    const z = []; for (let i = 0; i < 7; i++) z.push([i % 2 ? 72 : 32, 94 - i * 5.5]); line(c, z, INK, 8); line(c, z, '#c9d5e2', 4);
    blob(c, 52, 38, 26, 27, '#b5572a'); eyes(c, 45, 30, 9, 10, -1, { col: '#fff3b8', mood: 'huda' }); mouth(c, 45, 47); arm(c, [[30, 42], [14, 34]], RUST); arm(c, [[74, 42], [88, 34]], RUST);
  },
  /** Rjasti kolos: okvir je 100 × 100, izriše se velik (render.js: boss). */
  kolos(c) {
    for (const x of [26, 60]) { box(c, x, 70, 18, 22, 3, metal(c, 70, 92, '#7a4a30')); box(c, x - 6, 88, 28, 8, 3, metal(c, 88, 96, '#56433a')); }
    line(c, [[24, 40], [8, 56], [10, 76]], INK, 12); line(c, [[24, 40], [8, 56], [10, 76]], '#a3532c', 7.5); poly(c, [[2, 74], [18, 74], [20, 86], [12, 80], [2, 88]], metal(c, 74, 88, '#8ba0b5'));
    line(c, [[80, 40], [94, 56], [90, 74]], INK, 12); line(c, [[80, 40], [94, 56], [90, 74]], '#a3532c', 7.5); circle(c, 90, 78, 8, metal(c, 70, 86, '#6b7a8d'));
    box(c, 20, 32, 62, 42, 8, metal(c, 32, 74, '#b5602f')); for (const [x, y, w, h, col] of [[24, 36, 16, 12, '#8ba0b5'], [62, 58, 16, 12, '#6f8f7a'], [26, 60, 12, 10, '#c9863a']]) box(c, x, y, w, h, 2, metal(c, y, y + h, col), 2);
    circle(c, 51, 53, 12, '#2a1208'); circle(c, 51, 53, 8, '#ff7a1e', 2); glow(c, 51, 53, 18, '#ffb02e', 0.8);
    for (const x of [68, 77]) { box(c, x, 16, 7, 18, 2, metal(c, 16, 34, '#56657a'), 2.5); circle(c, x + 4, 11, 5, '#8794ad', 0); }
    box(c, 28, 8, 36, 24, 6, metal(c, 8, 32, '#9a4a24')); box(c, 32, 12, 28, 13, 4, '#9fe8ff', 2.5); circle(c, 43, 19, 5, '#e8c9a0', 1.5); poly(c, [[37, 16], [49, 16], [46, 11], [40, 11]], '#4b2f63', 1.5);
    for (const x of [33, 41, 49, 57]) poly(c, [[x - 4, 28], [x + 4, 28], [x, 34]], '#e8eef5', 1.5);
  },
};
const ruster2 = (c, x, y) => { blob(c, x, y, 12, 13, RUST, 9); eyes(c, x - 4, y - 2, 4.5, 5, -1, { col: '#fff3b8' }); };

/** Mojster Oksid (doprsje; rezerva za AI portret). */
export function oksid(c) {
  c.beginPath(); c.moveTo(8, 100); c.quadraticCurveTo(12, 70, 50, 66); c.quadraticCurveTo(88, 70, 92, 100); c.closePath(); c.fillStyle = metal(c, 66, 100, '#6a4580'); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  poly(c, [[36, 70], [50, 88], [64, 70], [58, 64], [42, 64]], '#b5572a', 2.5);
  c.beginPath(); c.ellipse(50, 42, 22, 28, 0, 0, 7); c.fillStyle = '#e2c39a'; c.fill(); c.lineWidth = 3; c.stroke();
  poly(c, [[26, 32], [30, 10], [44, 4], [66, 6], [76, 30], [62, 20], [44, 22]], '#c9653a', 3);
  eyes(c, 48, 38, 7, 10, -1, { mood: 'huda' }); poly(c, [[46, 44], [54, 44], [48, 54]], '#d4ae82', 2);
  line(c, [[36, 60], [48, 56], [50, 58], [52, 56], [66, 61]], '#7a3a1c', 5); line(c, [[42, 66], [56, 66]], INK, 2.6);
}

/** Mojster Jože (doprsje, rezerva za AI portret). */
export function joze(c) {
  c.beginPath(); c.moveTo(8, 100); c.quadraticCurveTo(12, 68, 50, 66); c.quadraticCurveTo(88, 68, 92, 100); c.closePath(); c.fillStyle = metal(c, 66, 100, '#3f6fb5'); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  poly(c, [[38, 68], [50, 82], [62, 68]], '#e8eef5', 2.5);
  box(c, 66, 80, 13, 14, 2, '#335a96', 2); line(c, [[72, 74], [72, 84]], '#f2b632', 4);
  circle(c, 50, 40, 27, '#f0c9a0'); circle(c, 23, 42, 6, '#f0c9a0'); circle(c, 77, 42, 6, '#f0c9a0');
  c.beginPath(); c.arc(50, 34, 27, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fillStyle = '#c9ced6'; c.fill(); c.lineWidth = 3; c.stroke();
  for (const x of [38, 62]) { circle(c, x, 40, 9, 'rgba(255,255,255,.75)', 2.6); circle(c, x, 41, 3, INK, 0); }
  line(c, [[47, 40], [53, 40]], INK, 2.6);
  c.beginPath(); c.moveTo(32, 56); c.quadraticCurveTo(50, 46, 68, 56); c.quadraticCurveTo(50, 64, 32, 56); c.fillStyle = '#aab1bb'; c.fill(); c.lineWidth = 2.6; c.stroke();
}
