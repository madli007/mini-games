/* =====================================================================
   ALU OBRAMBA — render/paint.js: skupni čopiči za rezervno grafiko (Canvas 2D).
   Vse risbe so v okvirju 100 × 100, tla so pri y = 94.
   ===================================================================== */
export const INK = '#1b2433';

/** Kovinski navpični preliv iz ene barve. */
export function metal(c, y0, y1, col = '#9fb4c7') {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, mix(col, '#ffffff', 0.55)); g.addColorStop(0.35, col); g.addColorStop(0.55, mix(col, '#ffffff', 0.25)); g.addColorStop(1, mix(col, '#0b1020', 0.45));
  return g;
}
export function mix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
/** Zaobljen pravokotnik z obrobo. */
export function box(c, x, y, w, h, r, fill, lw = 3) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
export function circle(c, x, y, r, fill, lw = 3) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
export function poly(c, pts, fill, lw = 3) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); }
}
export function line(c, pts, col = INK, lw = 3) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
}
export function rivets(c, pts) { for (const [x, y] of pts) { circle(c, x, y, 1.8, '#e8eef5', 1); } }
/** Oči: dve beli z zenico; dir = kam gledajo (-1 levo, 1 desno). */
export function eyes(c, x, y, r, gap, dir, { col = '#ffffff', mood = '' } = {}) {
  for (const s of [-1, 1]) {
    const ex = x + s * gap, er = s * dir > 0 ? r : r * 0.86;
    circle(c, ex, y, er, col, 2);
    circle(c, ex + dir * er * 0.35, y + er * 0.1, er * 0.42, INK, 0);
    if (mood === 'huda') line(c, [[ex - er, y - er * (s > 0 ? 0.5 : 1.1)], [ex + er, y - er * (s > 0 ? 1.1 : 0.5)]], INK, 2.5);
    if (mood === 'zaspana') { c.beginPath(); c.arc(ex, y, er, Math.PI, 0); c.fillStyle = '#7d8fa3'; c.fill(); c.lineWidth = 2; c.stroke(); }
  }
}
export function smile(c, x, y, w, up = 1) {
  c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 0.9 * up, x + w, y);
  c.lineWidth = 2.6; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke();
}
/** Mehek sij. */
export function glow(c, x, y, r, col, a = 0.6) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
}
