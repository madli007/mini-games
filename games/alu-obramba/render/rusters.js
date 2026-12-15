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
};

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
