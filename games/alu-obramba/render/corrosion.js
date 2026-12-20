/* =====================================================================
   ALU OBRAMBA — render/corrosion.js: grafika zgradb korozije za versus (Canvas poti, okvir 100 × 100, tla pri 94).
   sod = rjasti sod (tarča branilca), kotel = rjasti kotel (prinaša rjo), lijak = lijak rje (pošilja rjavce).
   Zgradbe gledajo levo (proti tovarni).
   ===================================================================== */
import { INK, metal, box, circle, poly, line, rivets, eyes, glow } from './paint.js';

const RUST = '#b5572a', DARK = '#6e3218';

export const CORROSION = {
  sod(c) {
    c.fillStyle = 'rgba(8,12,28,.25)'; c.beginPath(); c.ellipse(50, 92, 30, 7, 0, 0, 7); c.fill();
    box(c, 24, 26, 52, 66, 12, metal(c, 26, 92, RUST), 3.5);
    for (const y of [40, 76]) line(c, [[24, y], [76, y]], INK, 5);
    for (const [x, y, r] of [[36, 54, 6], [62, 64, 4.5], [44, 82, 3.5], [66, 34, 3]]) circle(c, x, y, r, '#7a3a1a', 0);
    poly(c, [[38, 52], [62, 52], [58, 66], [42, 66]], '#f2b632', 2.5);
    line(c, [[44, 56], [56, 62]], INK, 3); line(c, [[56, 56], [44, 62]], INK, 3);
    box(c, 30, 20, 40, 8, 4, metal(c, 20, 28, '#8b4a28'), 2.5);
    eyes(c, 50, 46, 4.5, 8, -1, { mood: 'huda' });
  },
  kotel(c) {
    c.fillStyle = 'rgba(8,12,28,.25)'; c.beginPath(); c.ellipse(50, 92, 32, 7, 0, 0, 7); c.fill();
    for (const x of [26, 74]) line(c, [[x, 70], [x - 4 * Math.sign(x - 50) * -1, 92]], INK, 5);
    glow(c, 50, 78, 26, '#ff7a2e', 0.55);
    c.beginPath(); c.ellipse(50, 56, 34, 28, 0, 0, Math.PI); c.lineTo(16, 48); c.closePath(); c.fillStyle = metal(c, 40, 84, '#7b4a32'); c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(50, 48, 36, 10, 0, 0, 7); c.fillStyle = '#4a2416'; c.fill(); c.lineWidth = 3.5; c.stroke();
    c.beginPath(); c.ellipse(50, 47, 30, 7, 0, 0, 7); c.fillStyle = '#c2622b'; c.fill();
    for (const [x, y, r] of [[38, 46, 4], [56, 45, 5], [66, 48, 3]]) circle(c, x, y, r, '#e88a3a', 1.5);
    for (const [x, h] of [[40, 16], [58, 22]]) { c.strokeStyle = 'rgba(200,120,80,.55)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 38); c.quadraticCurveTo(x - 6, 38 - h / 2, x + 2, 38 - h); c.stroke(); }
    rivets(c, [[24, 60], [76, 60], [36, 76], [64, 76]]);
    eyes(c, 50, 66, 5, 9, -1, { mood: 'huda' });
  },
  lijak(c) {
    c.fillStyle = 'rgba(8,12,28,.25)'; c.beginPath(); c.ellipse(50, 92, 26, 6, 0, 0, 7); c.fill();
    box(c, 36, 62, 28, 30, 6, metal(c, 62, 92, '#5a6474'), 3);
    poly(c, [[14, 14], [86, 14], [62, 62], [38, 62]], metal(c, 14, 62, RUST), 3.5);
    c.beginPath(); c.ellipse(50, 14, 36, 8, 0, 0, 7); c.fillStyle = DARK; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    for (const [x, y, r] of [[34, 30, 4], [60, 40, 5], [48, 52, 3]]) circle(c, x, y, r, '#7a3a1a', 0);
    box(c, 20, 78, 18, 12, 4, '#3a4657', 2.5);
    circle(c, 26, 84, 3, '#ff9a4a', 0);
    eyes(c, 50, 30, 5, 10, -1, { mood: 'huda' });
  },
};
