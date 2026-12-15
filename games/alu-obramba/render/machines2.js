/* =====================================================================
   ALU OBRAMBA — render/machines2.js: rezervna grafika strojev svetov 3–5,
   nadgradenj in kolutov (Canvas poti, okvir 100 × 100). Stroji gledajo desno.
   ===================================================================== */
import { INK, metal, box, circle, poly, line, rivets, eyes, smile, glow } from './paint.js';

const bolt = (c, x, y, s = 1, col = '#ffe66b') => poly(c, [[x, y - 14 * s], [x + 8 * s, y - 14 * s], [x + 2 * s, y - 3 * s], [x + 9 * s, y - 3 * s], [x - 5 * s, y + 14 * s], [x - 1 * s, y + 2 * s], [x - 7 * s, y + 2 * s]], col, 2);
const foot = (c, x = 12, w = 64) => box(c, x, 84, w, 10, 4, metal(c, 84, 94, '#56657a'));
const barrel = (c, y, col = '#3d5f9e') => { box(c, 82, y - 5, 16, 10, 2, metal(c, y - 5, y + 5, '#dfe8f1'), 2.5); box(c, 62, y - 8, 26, 16, 4, metal(c, y - 8, y + 8, col)); };
/** Krmilna kabina metalca z očmi. */
const cab = (c, x, y, w, h, col) => { box(c, x, y, w, h, 7, metal(c, y, y + h, col)); eyes(c, x + w * 0.55, y + h * 0.4, 7, 8, 1); smile(c, x + w * 0.55, y + h * 0.68, 6); };
const fan = (c, x, y, r, n = 4) => { circle(c, x, y, r, '#24405c'); for (let i = 0; i < n; i++) { c.save(); c.translate(x, y); c.rotate(i * Math.PI * 2 / n + 0.4); c.beginPath(); c.ellipse(r * 0.46, 0, r * 0.46, r * 0.24, 0.4, 0, 7); c.fillStyle = '#d9f3ff'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.restore(); } circle(c, x, y, r * 0.2, '#f2b632', 2); };

export const MACHINES2 = {
  splav(c) {
    for (const x of [16, 50, 84]) { box(c, x - 13, 84, 26, 13, 6, metal(c, 84, 97, '#e07a3a'), 2.5); }
    for (let i = 0; i < 5; i++) box(c, 3 + i * 19, 74, 18, 11, 2, i % 2 ? '#b98350' : '#a8713f', 2.2);
    line(c, [[4, 79], [96, 79]], 'rgba(60,34,14,.35)', 2);
  },
  crpalka(c) {
    c.beginPath(); c.ellipse(50, 84, 42, 11, 0, 0, 7); c.fillStyle = '#1f5f92'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    for (const r of [30, 18]) { c.beginPath(); c.ellipse(50, 84, r, r * 0.27, 0, 0.4, 5.6); c.lineWidth = 2.5; c.strokeStyle = '#9fdcff'; c.stroke(); }
    line(c, [[50, 80], [50, 56]], INK, 17); line(c, [[50, 80], [50, 56]], '#c2cfdc', 11);
    circle(c, 50, 42, 24, metal(c, 18, 66, '#3f9ed0')); line(c, [[72, 36], [92, 36], [92, 52]], INK, 13); line(c, [[72, 36], [92, 36], [92, 51]], '#3f9ed0', 7);
    eyes(c, 52, 38, 8, 10, 1, { mood: 'huda' }); circle(c, 52, 53, 5, '#12324d', 2);
  },
  trojna(c) {
    foot(c); barrel(c, 34, '#7a5fc0'); barrel(c, 55, '#7a5fc0'); barrel(c, 76, '#7a5fc0');
    box(c, 12, 24, 56, 62, 10, metal(c, 24, 86, '#8a6fd0')); box(c, 22, 12, 14, 16, 4, metal(c, 12, 28, '#c9d5e2')); box(c, 44, 15, 12, 13, 4, metal(c, 15, 28, '#c9d5e2'));
    eyes(c, 42, 46, 8, 10, 1); smile(c, 42, 60, 8); rivets(c, [[17, 30], [63, 30], [17, 80], [63, 80]]);
  },
  stolp(c) {
    glow(c, 50, 40, 46, '#9fe8ff', 0.6);
    c.beginPath(); c.moveTo(22, 94); c.quadraticCurveTo(38, 50, 28, 14); c.lineTo(72, 14); c.quadraticCurveTo(62, 50, 78, 94); c.closePath(); c.fillStyle = metal(c, 14, 94, '#bfe3f2'); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(50, 14, 22, 6, 0, 0, 7); c.fillStyle = '#5f8fae'; c.fill(); c.stroke();
    for (const [x, h] of [[32, 14], [42, 20], [56, 16], [67, 12]]) poly(c, [[x - 4, 18], [x + 4, 18], [x, 18 + h]], '#f2fdff', 1.5);
    eyes(c, 50, 54, 8, 10, 1); smile(c, 50, 68, 7); line(c, [[28, 82], [72, 82]], '#6f95ad', 3);
  },
  odsesovalnik(c) {
    foot(c, 14, 60); box(c, 18, 50, 50, 36, 8, metal(c, 50, 86, '#58a06a'));
    line(c, [[42, 52], [42, 34], [62, 24]], INK, 18); line(c, [[42, 52], [42, 34], [62, 24]], '#8fb79a', 12);
    poly(c, [[58, 10], [96, 2], [96, 44], [62, 36]], metal(c, 4, 44, '#79c08a')); c.beginPath(); c.ellipse(95, 23, 5, 20, 0, 0, 7); c.fillStyle = '#173324'; c.fill(); c.lineWidth = 2.5; c.stroke();
    eyes(c, 44, 64, 8, 10, 1); circle(c, 45, 78, 4, '#173324', 2);
  },
  reflektor(c) {
    for (const x of [26, 50, 74]) line(c, [[50, 58], [x, 93]], INK, 7); for (const x of [26, 50, 74]) line(c, [[50, 58], [x, 93]], '#8ba0b5', 3);
    glow(c, 78, 34, 34, '#fff3b0', 0.9); box(c, 22, 16, 44, 40, 9, metal(c, 16, 56, '#f2b632')); poly(c, [[64, 14], [84, 6], [84, 66], [64, 58]], metal(c, 6, 66, '#56657a'));
    c.beginPath(); c.ellipse(84, 36, 7, 29, 0, 0, 7); c.fillStyle = '#fffbe0'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    eyes(c, 45, 33, 7, 9, 1); smile(c, 45, 45, 6);
  },
  iskrilnik(c) {
    foot(c, 20, 54); glow(c, 48, 16, 34, '#9fb8ff', 0.9);
    box(c, 26, 56, 44, 30, 7, metal(c, 56, 86, '#4a4f86'));
    for (let i = 0; i < 4; i++) box(c, 32 + i * 1.5, 46 - i * 8, 32 - i * 3, 9, 4, metal(c, 46 - i * 8, 55 - i * 8, '#d98a4e'), 2.5);
    circle(c, 48, 15, 12, metal(c, 3, 27, '#dfe8f1')); bolt(c, 78, 18, 0.9); bolt(c, 16, 22, 0.7);
    eyes(c, 49, 68, 8, 10, 1, { mood: 'huda' }); smile(c, 49, 79, 6);
  },
  valj(c) {
    box(c, 2, 76, 96, 18, 9, '#56433a');
    for (let x = 12; x < 94; x += 12) poly(c, [[x - 5, 78], [x + 5, 78], [x + 1, 60]], metal(c, 60, 78, '#dfe8f1'), 2);
    for (let x = 12; x < 92; x += 8) line(c, [[x, 79], [x + 5, 91]], '#8a6a4f', 2.4);
    circle(c, 12, 85, 8, metal(c, 77, 93, '#e0503f')); circle(c, 88, 85, 8, metal(c, 77, 93, '#e0503f'));
  },
  nosilec(c) {
    poly(c, [[6, 78], [94, 78], [94, 88], [6, 88]], metal(c, 78, 88, '#f2b632')); for (let x = 12; x < 90; x += 16) poly(c, [[x, 78], [x + 8, 78], [x + 2, 88], [x - 6, 88]], '#2b3550', 0);
    poly(c, [[6, 78], [94, 78], [94, 88], [6, 88]], 'rgba(0,0,0,0)'); for (const x of [16, 84]) { box(c, x - 5, 87, 10, 9, 2, metal(c, 87, 96, '#8ba0b5'), 2.5); circle(c, x, 83, 3.5, '#dfe8f1', 1.5); }
  },
  zerjav(c) {
    foot(c, 10, 60); cab(c, 14, 50, 44, 36, '#f08a2c');
    line(c, [[34, 52], [22, 14]], INK, 12); line(c, [[34, 52], [22, 14]], '#f2b632', 7); line(c, [[20, 16], [70, 24]], INK, 10); line(c, [[20, 16], [70, 24]], '#f2b632', 5);
    line(c, [[68, 24], [74, 42]], INK, 3); poly(c, [[62, 42], [88, 40], [90, 56], [64, 58]], metal(c, 40, 58, '#c5d2df'));
    box(c, 6, 8, 16, 16, 3, metal(c, 8, 24, '#7d8b9c'));
  },
  zajemalka(c) {
    foot(c, 10, 62); cab(c, 12, 54, 46, 32, '#b5573f'); glow(c, 72, 24, 28, '#ff9d2e', 0.9);
    line(c, [[34, 56], [56, 30]], INK, 12); line(c, [[34, 56], [56, 30]], '#8ba0b5', 6);
    poly(c, [[50, 18], [96, 18], [88, 46], [58, 46]], metal(c, 18, 46, '#6b7a8d'));
    c.beginPath(); c.ellipse(73, 18, 23, 7, 0, 0, 7); const g = c.createRadialGradient(73, 16, 1, 73, 18, 23); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffb02e'); g.addColorStop(1, '#e4511a'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  },
  kovicar(c) {
    foot(c, 14, 56); cab(c, 18, 46, 46, 40, '#4f9a8c');
    line(c, [[42, 48], [70, 18]], INK, 20); line(c, [[42, 48], [70, 18]], '#c9d5e2', 13); poly(c, [[62, 12], [78, 24], [86, 12], [72, 2]], metal(c, 2, 24, '#7d8b9c'));
    for (const [x, y] of [[20, 34], [10, 40], [28, 38]]) { circle(c, x, y, 6, metal(c, y - 6, y + 6, '#e8c15a'), 2); }
  },
  strelovod(c) {
    box(c, 28, 78, 44, 16, 5, metal(c, 78, 94, '#56657a')); line(c, [[50, 80], [50, 10]], INK, 10); line(c, [[50, 80], [50, 10]], '#d98a4e', 5);
    for (const y of [60, 46]) { c.beginPath(); c.ellipse(50, y, 15, 5, 0, 0, 7); c.fillStyle = '#e8eef5'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
    circle(c, 50, 22, 13, metal(c, 9, 35, '#f2c84a')); eyes(c, 51, 21, 5, 6, 1); poly(c, [[46, 10], [54, 10], [50, 0]], '#f2c84a', 2); bolt(c, 80, 22, 0.8); bolt(c, 20, 26, 0.7);
  },
  stirikratna(c) {
    foot(c, 8, 66); for (const y of [32, 47, 62, 77]) barrel(c, y, '#2f3f78');
    box(c, 10, 22, 58, 64, 10, metal(c, 22, 86, '#38508f')); box(c, 10, 30, 58, 6, 0, '#f2b632', 2); box(c, 22, 9, 14, 16, 4, metal(c, 9, 25, '#f2b632')); box(c, 44, 12, 12, 13, 4, metal(c, 12, 25, '#f2b632'));
    eyes(c, 41, 51, 9, 11, 1, { mood: 'huda' }); smile(c, 42, 67, 8);
  },
  velika(c) {
    glow(c, 50, 34, 50, '#ffcf3a', 0.7); for (const x of [26, 50, 74]) box(c, x - 4, 4, 8, 34, 3, metal(c, 4, 38, '#d98a4e')); box(c, 18, 2, 64, 8, 4, metal(c, 2, 10, '#f2b632'));
    poly(c, [[2, 36], [98, 36], [88, 92], [12, 92]], metal(c, 36, 92, '#b8a56a')); c.beginPath(); c.ellipse(50, 36, 48, 12, 0, 0, 7);
    const g = c.createRadialGradient(50, 34, 2, 50, 36, 48); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#ffe066'); g.addColorStop(1, '#f08a1e'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    eyes(c, 50, 60, 9, 15, 1); smile(c, 50, 74, 11); bolt(c, 14, 64, 0.7); bolt(c, 86, 64, 0.7);
  },
  ojacan(c) {
    for (let i = 0; i < 5; i++) box(c, 14, 14 + i * 16, 72, 17, 4, metal(c, 14 + i * 16, 31 + i * 16, i % 2 ? '#8d9cb0' : '#7b8ba1'));
    line(c, [[18, 20], [82, 90]], INK, 11); line(c, [[18, 20], [82, 90]], '#f2b632', 6); line(c, [[82, 20], [18, 90]], INK, 11); line(c, [[82, 20], [18, 90]], '#f2b632', 6);
    circle(c, 50, 54, 22, metal(c, 32, 76, '#c9d5e2')); eyes(c, 51, 50, 7, 9, 1, { mood: 'huda' }); line(c, [[43, 64], [60, 63]], INK, 3);
  },
  krozni(c) {
    foot(c, 30, 40); box(c, 45, 66, 10, 20, 2, metal(c, 66, 86, '#7d93aa'));
    for (const [x, y] of [[50, 14], [50, 66], [22, 40], [78, 40]]) fan(c, x, y, 19);
    circle(c, 50, 40, 14, metal(c, 26, 54, '#8fd0ea')); eyes(c, 51, 39, 5, 6, 1);
  },
  ekstruder(c) {
    foot(c, 6, 74); glow(c, 92, 58, 22, '#ff7a2e', 0.9); box(c, 62, 48, 30, 20, 4, metal(c, 48, 68, '#6b7a8d')); box(c, 86, 53, 14, 10, 2, '#ffb02e', 2.5);
    box(c, 8, 34, 58, 52, 8, metal(c, 34, 86, '#c9563a')); poly(c, [[14, 34], [24, 10], [48, 10], [56, 34]], metal(c, 10, 34, '#8ba0b5')); for (const x of [72, 80]) line(c, [[x, 49], [x, 67]], INK, 2);
    eyes(c, 38, 54, 9, 11, 1, { mood: 'huda' }); smile(c, 39, 70, 8);
  },
  avtokalup(c) {
    poly(c, [[4, 80], [20, 64], [80, 64], [96, 80], [86, 94], [14, 94]], metal(c, 64, 94, '#5f8f7a')); const g = c.createRadialGradient(50, 78, 1, 50, 80, 28); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffb02e'); g.addColorStop(1, '#e4511a');
    poly(c, [[26, 80], [34, 72], [66, 72], [74, 80], [66, 88], [34, 88]], g, 2.5);
    c.beginPath(); c.arc(50, 50, 12, 0.5, 5.6); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#5dffb4'; c.stroke(); poly(c, [[58, 34], [68, 44], [54, 46]], '#5dffb4', 2);
    eyes(c, 50, 63, 6, 10, 1);
  },
  kolut: c => wheel(c, '#b8c7d6', '#8ea3b8'),
  velkolut: c => wheel(c, '#7b8ba1', '#f2b632', 46),
  termkolut(c) { glow(c, 50, 54, 46, '#ff7a1e', 0.7); wheel(c, '#e0503f', '#ffb02e'); },
};
function wheel(c, col, rim, r = 38) {
  const y = 95 - r; circle(c, 50, y, r, metal(c, y - r, y + r, col)); circle(c, 50, y, r * 0.78, rim, 2); circle(c, 50, y, r * 0.66, metal(c, y - r, y + r, col), 2); circle(c, 50, y, r * 0.2, '#24304d', 2);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; circle(c, 50 + Math.cos(a) * r * 0.44, y + Math.sin(a) * r * 0.44, r * 0.07, '#24304d', 0); }
}
