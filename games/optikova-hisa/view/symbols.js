/* OPTIKOVA HIŠA — symbols.js: znaki in oblike na 100 × 100: stekla in okvirji (Trgovina), predmeti otrok in tovori vlakca (Otroška soba), posode (Temnica), znaki kotla (Kurilnica). */

const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
const el = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const path = (c, d) => c.fill(new Path2D(d));
const line = (c, w, d) => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const cut = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.shadowBlur = 0; f(); c.restore(); };
const DRAW = {
  zvezda(c) { poly(c, Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 18 : 45; return [50 + r * Math.cos(a), 53 + r * Math.sin(a)]; })); c.fill(); },
  luna(c) { c.beginPath(); c.arc(46, 50, 40, 0.75, Math.PI * 2 - 0.75); c.arc(70, 50, 30, Math.PI * 2 - 1.95, 1.95, true); c.closePath(); c.fill(); },
  kaplja(c) { c.beginPath(); c.moveTo(50, 6); c.bezierCurveTo(60, 34, 82, 44, 82, 64); c.arc(50, 64, 32, 0, Math.PI); c.bezierCurveTo(18, 44, 40, 34, 50, 6); c.fill(); },
  kriz(c) { c.fillRect(38, 8, 24, 84); c.fillRect(8, 38, 84, 24); },
  srce(c) { c.beginPath(); c.moveTo(50, 90); c.bezierCurveTo(-14, 46, 18, -4, 50, 28); c.bezierCurveTo(82, -4, 114, 46, 50, 90); c.fill(); },
  strela(c) { poly(c, [[60, 4], [20, 56], [46, 56], [36, 96], [80, 40], [54, 40]]); c.fill(); },
  obroc(c) { c.lineWidth = 17; c.beginPath(); c.arc(50, 50, 36, 0, 7); c.stroke(); },
  trikotnik(c) { poly(c, [[50, 8], [94, 86], [6, 86]]); c.fill(); },
  valovi(c) { line(c, 13, 'M8 30 Q22 12 36 30 T64 30 T92 30 M8 54 Q22 36 36 54 T64 54 T92 54 M8 78 Q22 60 36 78 T64 78 T92 78'); },
  /* posode ob kadeh */
  bucka(c) { c.fillRect(40, 6, 20, 40); c.fillRect(33, 4, 34, 9); el(c, 50, 64, 33, 31); },
  kozarec(c) { path(c, 'M22 6 L78 6 L72 96 L28 96 Z'); cut(c, () => line(c, 5, 'M34 30 L56 30 M35 48 L52 48 M36 66 L56 66')); },
  lijak(c) { poly(c, [[6, 10], [94, 10], [58, 58], [58, 96], [42, 96], [42, 58]]); c.fill(); },
  /* predmeti otrok ob merilu */
  kapa(c) { path(c, 'M14 62 C14 24 34 14 50 14 C68 14 82 28 82 62 Z'); path(c, 'M60 62 L82 56 C92 58 98 64 98 72 L60 72 Z'); el(c, 50, 13, 6, 5); cut(c, () => line(c, 4, 'M50 18 C42 34 40 48 40 62 M14 62 L82 62')); },
  pentlja(c) { path(c, 'M46 50 C32 22 12 14 6 24 C0 40 0 62 6 76 C12 86 32 78 46 50 Z'); path(c, 'M54 50 C68 22 88 14 94 24 C100 40 100 62 94 76 C88 86 68 78 54 50 Z'); cut(c, () => { el(c, 50, 50, 15, 17); line(c, 4, 'M14 40 L30 47 M14 62 L30 54 M86 40 L70 47 M86 62 L70 54'); }); el(c, 50, 50, 10, 12); },
  zoga(c) { el(c, 50, 50, 44, 44); cut(c, () => { line(c, 6, 'M50 6 C24 30 24 70 50 94 M50 6 C76 30 76 70 50 94 M6 50 L94 50'); }); },
  /* tovori */
  jabolka(c) { path(c, 'M50 32 C38 20 10 22 10 52 C10 80 32 96 50 88 C68 96 90 80 90 52 C90 22 62 20 50 32 Z'); line(c, 6, 'M50 30 C50 20 54 12 60 8'); path(c, 'M56 20 C64 6 80 6 88 10 C82 24 68 26 56 20 Z'); },
  ribe(c) { path(c, 'M6 50 C22 20 58 20 74 50 C58 80 22 80 6 50 Z'); poly(c, [[66, 50], [95, 26], [88, 50], [95, 74]]); c.fill(); cut(c, () => { el(c, 24, 45, 5, 5); line(c, 4, 'M38 34 C45 45 45 56 38 66'); }); },
  mleko(c) { path(c, 'M38 6 L62 6 L62 26 C62 36 76 40 76 54 L76 94 L24 94 L24 54 C24 40 38 36 38 26 Z'); cut(c, () => { line(c, 5, 'M36 17 L64 17'); c.fillRect(34, 60, 32, 20); }); },
  les(c) { for (const [x, y] of [[28, 72], [72, 72], [50, 34]]) el(c, x, y, 22, 22); cut(c, () => { for (const [x, y] of [[28, 72], [72, 72], [50, 34]]) { c.lineWidth = 4; for (const r of [7, 14]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } } }); },
  posta(c) { c.fillRect(6, 20, 88, 60); cut(c, () => line(c, 6, 'M8 24 L50 56 L92 24 M8 78 L38 48 M92 78 L62 48')); },
  sir(c) { poly(c, [[4, 58], [82, 20], [96, 46], [96, 82], [4, 82]]); c.fill(); cut(c, () => { line(c, 5, 'M4 58 L96 50'); el(c, 28, 70, 7, 6); el(c, 58, 68, 9, 8); el(c, 82, 74, 5, 5); el(c, 72, 38, 6, 5); }); },
  zvonovi(c) { path(c, 'M50 8 C28 10 26 34 24 52 C22 66 14 72 8 78 L92 78 C86 72 78 66 76 52 C74 34 72 10 50 8 Z'); el(c, 50, 86, 11, 9); el(c, 50, 8, 6, 6); cut(c, () => line(c, 4, 'M22 64 L78 64')); },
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
