/* =====================================================================
   ALU OBRAMBA — render/machines.js: rezervna grafika strojev (in viličarja),
   narisana s Canvas potmi v okvirju 100 × 100. Stroji gledajo desno.
   ===================================================================== */
import { INK, metal, box, circle, poly, line, rivets, eyes, smile, glow, mix } from './paint.js';

const molten = (c, x, y, r) => {
  const g = c.createRadialGradient(x, y - r * 0.2, 1, x, y, r);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ffb02e'); g.addColorStop(1, '#e4511a');
  return g;
};
function wheels(c, xs, y = 88, r = 7) { for (const x of xs) { circle(c, x, y, r, '#3a4657'); circle(c, x, y, r * 0.4, '#c9d5e2', 1); } }
/** Telo stiskalnice; šobe = višine cevi. */
function press(c, col, nozzles, s = 1) {
  c.save(); c.translate(50, 94); c.scale(s, s); c.translate(-50, -94);
  box(c, 10, 84, 64, 10, 4, metal(c, 84, 94, '#56657a'));
  for (const y of nozzles) {
    box(c, 82, y - 5, 16, 10, 2, metal(c, y - 5, y + 5, '#dfe8f1'), 2.5);       // profil
    box(c, 62, y - 9, 26, 18, 4, metal(c, y - 9, y + 9, mix(col, '#0b1020', 0.2)));
  }
  box(c, 12, 40, 56, 46, 9, metal(c, 40, 86, col));
  box(c, 20, 26, 14, 18, 4, metal(c, 26, 44, '#c9d5e2')); box(c, 42, 30, 12, 14, 4, metal(c, 30, 44, '#c9d5e2'));
  eyes(c, 41, 57, 8, 10, 1); smile(c, 42, 70, 8);
  rivets(c, [[17, 46], [63, 46], [17, 80], [63, 80]]);
  c.restore();
}

export const MACHINES = {
  celica(c) {
    glow(c, 50, 40, 46, '#ff9d2e', 0.5);
    for (const x of [35, 65]) { box(c, x - 4, 10, 8, 34, 3, metal(c, 10, 44, '#d98a4e')); }
    box(c, 28, 8, 44, 8, 4, metal(c, 8, 16, '#d98a4e'));
    poly(c, [[10, 42], [90, 42], [80, 90], [20, 90]], metal(c, 42, 90, '#9fb4c7'));
    c.beginPath(); c.ellipse(50, 42, 40, 11, 0, 0, 7); c.fillStyle = molten(c, 50, 42, 40); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    eyes(c, 50, 64, 8, 13, 1); smile(c, 50, 76, 9);
    line(c, [[46, 20], [52, 26], [47, 30], [54, 37]], '#ffe66b', 3);
  },
  stiskalnica: c => press(c, '#5c86b8', [58]),
  dvojna: c => press(c, '#3d5f9e', [44, 66]),
  mala(c) {
    press(c, '#39a0a0', [58], 0.72);
    box(c, 10, 62, 12, 24, 3, metal(c, 62, 86, '#8a6bd1')); line(c, [[16, 68], [13, 75], [19, 75], [16, 82]], '#ffe66b', 2.5);
  },
  blok(c) {
    for (let i = 0; i < 5; i++) box(c, 18 + (i % 2) * 3, 18 + i * 15, 62, 16, 4, metal(c, 18 + i * 15, 34 + i * 15, i % 2 ? '#b8c7d6' : '#a3b5c7'));
    for (const x of [28, 66]) box(c, x, 15, 7, 80, 2, metal(c, 15, 95, '#6b7a8d'), 2);
    rivets(c, [[31.5, 22], [69.5, 22], [31.5, 88], [69.5, 88]]);
    eyes(c, 52, 46, 9, 12, 1, { mood: 'huda' }); line(c, [[42, 64], [62, 62]], INK, 3);
  },
  paleta(c) {
    box(c, 14, 86, 72, 8, 2, '#b07b45'); box(c, 20, 80, 12, 8, 1, '#8f6035', 2); box(c, 68, 80, 12, 8, 1, '#8f6035', 2);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 3; i++) poly(c, [[18 + i * 22, 78 - r * 14], [22 + i * 22, 65 - r * 14], [36 + i * 22, 65 - r * 14], [40 + i * 22, 78 - r * 14]], metal(c, 65 - r * 14, 78 - r * 14, r % 2 ? '#c5d2df' : '#adbfd0'), 2.4);
    box(c, 16, 6, 70, 6, 2, '#b07b45');
    eyes(c, 52, 38, 8, 12, 1); smile(c, 52, 52, 8);
  },
  ventilator(c) {
    box(c, 32, 82, 40, 12, 5, metal(c, 82, 94, '#56657a')); box(c, 46, 66, 12, 20, 3, metal(c, 66, 86, '#7d93aa'));
    circle(c, 52, 44, 36, metal(c, 8, 80, '#8fd0ea'));
    circle(c, 56, 44, 28, '#24405c');
    for (let i = 0; i < 4; i++) { c.save(); c.translate(56, 44); c.rotate(i * Math.PI / 2 + 0.4); c.beginPath(); c.ellipse(13, 0, 13, 7, 0.4, 0, 7); c.fillStyle = '#d9f3ff'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.restore(); }
    circle(c, 56, 44, 6, '#f2b632', 2);
    eyes(c, 40, 14, 7, 8, 1);
    for (const [x, h] of [[26, 10], [36, 14], [48, 9]]) poly(c, [[x - 3, 76], [x + 3, 76], [x, 76 + h]], '#e8fbff', 1.5);
  },
  termit(c) {
    glow(c, 50, 38, 44, '#ff7a1e', 0.6);
    line(c, [[62, 24], [70, 12], [80, 12]], '#6b4a2b', 4); circle(c, 81, 11, 5, '#ffe66b', 0); glow(c, 81, 11, 14, '#ffd23f', 1);
    circle(c, 50, 60, 33, metal(c, 27, 93, '#4b5568'));
    c.beginPath(); c.ellipse(50, 34, 24, 8, 0, 0, 7); c.fillStyle = molten(c, 50, 34, 24); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    eyes(c, 52, 58, 9, 12, 1, { mood: 'huda' }); circle(c, 53, 76, 5, '#ff9d2e', 2.5);
  },
  kalup(c) {
    poly(c, [[6, 80], [22, 66], [78, 66], [94, 80], [84, 94], [16, 94]], metal(c, 66, 94, '#7d8b9c'));
    poly(c, [[24, 80], [32, 72], [68, 72], [76, 80], [68, 88], [32, 88]], molten(c, 50, 80, 28), 2.5);
    eyes(c, 50, 64, 7, 10, 1, { mood: 'zaspana' });
  },
  trak(c) {
    box(c, 2, 74, 96, 20, 10, '#8a5a34');
    for (let x = 12; x < 92; x += 8) line(c, [[x, 77], [x + 5, 91]], '#b98350', 2.4);
    circle(c, 12, 84, 7, metal(c, 77, 91, '#c9d5e2')); circle(c, 88, 84, 7, metal(c, 77, 91, '#c9d5e2'));
  },
  skarje(c) {
    box(c, 12, 62, 46, 32, 8, metal(c, 62, 94, '#f2b632'));
    c.save(); c.translate(44, 56);
    for (const s of [-1, 1]) { c.save(); c.rotate(s * 0.42); poly(c, [[-6, s * -6], [46, s * 1], [50, s * 5], [40, s * 8], [-6, s * 8]], metal(c, -10, 10, '#dfe8f1')); c.restore(); }
    c.restore();
    circle(c, 44, 56, 9, metal(c, 47, 65, '#7d93aa'));
    eyes(c, 34, 40, 8, 9, 1, { mood: 'huda' });
    line(c, [[18, 70], [26, 62]], INK, 3); line(c, [[30, 94], [46, 78]], INK, 3); smile(c, 34, 78, 8);
  },
  robot(c) {
    box(c, 16, 80, 46, 14, 6, metal(c, 80, 94, '#56657a'));
    line(c, [[38, 80], [30, 50], [56, 28]], INK, 19); line(c, [[38, 80], [30, 50], [56, 28]], '#f08a2c', 13);
    for (const [x, y] of [[38, 80], [30, 50], [56, 28]]) circle(c, x, y, 8, metal(c, y - 8, y + 8, '#c9d5e2'));
    poly(c, [[58, 18], [82, 30], [78, 40], [54, 36]], metal(c, 18, 40, '#7d93aa'));
    poly(c, [[80, 31], [99, 38], [77, 39]], '#9fe8ff', 1.5); glow(c, 88, 37, 16, '#59c8ff', 0.9);
    circle(c, 56, 26, 9, '#ffffff', 2.5); circle(c, 59, 27, 4, INK, 0);
  },
  magnet(c) {
    box(c, 10, 82, 44, 12, 5, metal(c, 82, 94, '#56657a')); box(c, 22, 28, 16, 56, 4, metal(c, 28, 84, '#f2b632'));
    line(c, [[30, 28], [66, 18]], INK, 13); line(c, [[30, 28], [66, 18]], '#f2b632', 8); line(c, [[68, 20], [68, 34]], INK, 4);
    c.beginPath(); c.arc(68, 52, 20, Math.PI, 0); c.lineTo(88, 70); c.lineTo(76, 70); c.lineTo(76, 53); c.arc(68, 53, 8, 0, Math.PI, true); c.lineTo(60, 70); c.lineTo(48, 70); c.closePath();
    c.fillStyle = '#e0503f'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    box(c, 48, 62, 12, 10, 1, '#e8eef5', 2.5); box(c, 76, 62, 12, 10, 1, '#e8eef5', 2.5);
    eyes(c, 30, 46, 7, 7, 1); smile(c, 30, 60, 5);
  },
  kondenzator(c) {
    glow(c, 50, 60, 40, '#4dffb0', 0.35);
    for (const x of [38, 62]) box(c, x - 4, 20, 8, 16, 2, metal(c, 20, 36, '#e8c15a'), 2.5);
    box(c, 24, 32, 52, 60, 14, metal(c, 32, 92, '#2f9c93'));
    box(c, 32, 70, 36, 14, 4, '#12352f', 2.5); box(c, 35, 73, 22, 8, 2, '#5dffb4', 0);
    eyes(c, 50, 50, 8, 11, 1, { mood: 'zaspana' }); smile(c, 50, 62, 6);
  },
  vilicar: c => forklift(c, '#f2b632'),
};

/** Viličar v izbrani barvi (videz iz skladišča). */
export function forklift(c, col) {
  line(c, [[70, 30], [70, 88]], INK, 7); line(c, [[70, 30], [70, 88]], '#8ba0b5', 3);
  poly(c, [[70, 82], [98, 82], [98, 87], [70, 87]], metal(c, 82, 87, '#dfe8f1'), 2.5);
  line(c, [[22, 50], [26, 22], [54, 22], [58, 54]], INK, 5);
  box(c, 8, 52, 58, 30, 8, metal(c, 52, 82, col));
  box(c, 30, 40, 12, 16, 4, '#3a4657', 2.5);
  eyes(c, 50, 64, 7, 8, 1, { mood: 'huda' });
  line(c, [[12, 76], [40, 76]], INK, 3);
  wheels(c, [20, 54], 86, 8);
}
