/* OPTIKOVA HIŠA — symbols.js: znaki na steklih in oblike okvirjev na 100 × 100 (recepti in poskusni okvir v Trgovini). */

const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
const DRAW = {
  zvezda(c) { poly(c, Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 18 : 45; return [50 + r * Math.cos(a), 53 + r * Math.sin(a)]; })); c.fill(); },
  luna(c) { c.beginPath(); c.arc(46, 50, 40, 0.75, Math.PI * 2 - 0.75); c.arc(70, 50, 30, Math.PI * 2 - 1.95, 1.95, true); c.closePath(); c.fill(); },
  kaplja(c) { c.beginPath(); c.moveTo(50, 6); c.bezierCurveTo(60, 34, 82, 44, 82, 64); c.arc(50, 64, 32, 0, Math.PI); c.bezierCurveTo(18, 44, 40, 34, 50, 6); c.fill(); },
  kriz(c) { c.fillRect(38, 8, 24, 84); c.fillRect(8, 38, 84, 24); },
  srce(c) { c.beginPath(); c.moveTo(50, 90); c.bezierCurveTo(-14, 46, 18, -4, 50, 28); c.bezierCurveTo(82, -4, 114, 46, 50, 90); c.fill(); },
  strela(c) { poly(c, [[60, 4], [20, 56], [46, 56], [36, 96], [80, 40], [54, 40]]); c.fill(); },
};
const FRAME = {
  krog(c) { c.beginPath(); c.arc(50, 50, 42, 0, 7); },
  kvadrat(c) { c.beginPath(); c.rect(12, 12, 76, 76); },
  trikotnik(c) { poly(c, [[4, 14], [96, 14], [50, 94]]); },
};
const at = (c, x, y, s, f) => { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 100, s / 100); f(c); c.restore(); };
export const drawSymbol = (c, name, x, y, s) => at(c, x, y, s, DRAW[name]);
/** Obris okvirja za eno oko; debelina črte je v enotah risbe. */
export const drawFrame = (c, name, x, y, s) => at(c, x, y, s, q => { FRAME[name](q); q.lineWidth = 7; q.lineJoin = 'round'; q.stroke(); });
