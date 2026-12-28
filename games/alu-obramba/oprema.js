/* =====================================================================
   ALU OBRAMBA — oprema.js: kozmetika iz trgovine (barva viličarja, sloj strojev, sled izstrelkov, plošče tal,
   zastava ob vhodu) in predogled za trgovino. Samo prikaz: simulacija opreme ne pozna.
   Vrednosti (shared/cosmetics.js): vilicar { color } · stroji { tint, a, op, lift } · izstrelki { trail, colors } · tla { plates } · zastava { colors, sign }
   ===================================================================== */
import { gameItemOf } from '../../shared/cosmetics.js';

const GAME = 'alu-obramba', SLOTS = ['vilicar', 'stroji', 'izstrelki', 'tla', 'zastava'], TAU = Math.PI * 2;
/** Opremljeni predmeti igralca → { vilicar?, stroji?, … } (vrednosti predmetov). */
export function gearOf(equipped) {
  const o = {};
  for (const s of SLOTS) { const v = gameItemOf(equipped, GAME, s)?.value; if (v) o[s] = v; }
  return o;
}
/** Barvni sloj čez že narisan stroj; prosojnost risbe ostane. */
export function tint(cv, v) {
  const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height;
  const c = t.getContext('2d'), full = () => c.fillRect(0, 0, t.width, t.height);
  c.drawImage(cv, 0, 0);
  c.globalCompositeOperation = v.op || 'color'; c.globalAlpha = v.a ?? 0.75; c.fillStyle = v.tint; full();
  if (v.lift) { c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.6; c.fillStyle = v.lift; full(); }
  c.globalCompositeOperation = 'destination-in'; c.globalAlpha = 1; c.drawImage(cv, 0, 0);
  const o = cv.getContext('2d'); o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'copy'; o.drawImage(t, 0, 0); o.restore();
}
function star(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
/** Sled za izstrelkom; (dx, dy) je smer leta, s velikost polja, t čas v s. */
export function trail(c, v, x, y, dx, dy, s, t, id = 0) {
  c.save();
  for (let i = 1; i <= 5; i++) {
    const w = Math.sin(t * 9 + i * 2.1 + id), d = s * (0.12 + i * 0.13), r = s * 0.085 * (1.25 - i * 0.16);
    c.save(); c.translate(x - dx * d - dy * w * s * 0.05, y - dy * d + dx * w * s * 0.05);
    c.globalAlpha = 1 - i * 0.15; c.fillStyle = v.colors[(i + id) % v.colors.length];
    if (v.trail === 'zvezdice') { c.rotate(t * 5 + i); star(c, r * 1.3); c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(12,18,38,.6)'; c.stroke(); }
    else if (v.trail === 'iskre') { c.rotate(Math.atan2(dy, dx) + w * 0.5); c.fillRect(-r * 1.8, -r * 0.3, r * 3.6, r * 0.6); }
    else if (v.trail === 'krone') { c.beginPath(); c.moveTo(-r, r * 0.8); for (const [a, b] of [[-1, -0.7], [-0.45, 0.1], [0, -1], [0.45, 0.1], [1, -0.7], [1, 0.8]]) c.lineTo(a * r, b * r); c.closePath(); c.fill(); c.lineWidth = 1; c.strokeStyle = '#7a4a10'; c.stroke(); }
    else { const k = r * (0.7 + 0.5 * Math.abs(Math.sin(t * 14 + i * 1.7))); c.beginPath(); c.moveTo(0, -k * 1.5); c.lineTo(k * 0.4, -k * 0.4); c.lineTo(k * 1.5, 0); c.lineTo(k * 0.4, k * 0.4); c.lineTo(0, k * 1.5); c.lineTo(-k * 0.4, k * 0.4); c.lineTo(-k * 1.5, 0); c.lineTo(-k * 0.4, -k * 0.4); c.closePath(); c.fill(); }
    c.restore();
  }
  c.restore();
}
/** Zastava: (x, y) je vznožje droga, h višina. */
export function flag(c, v, x, y, h, t) {
  const w = h * 0.62, fh = h * 0.42, n = 10, wave = i => Math.sin(t * 4 - i * 0.75) * h * 0.035 * (i / n);
  c.save(); c.translate(x, y);
  c.strokeStyle = '#1b2433'; c.lineWidth = h * 0.075; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke();
  c.strokeStyle = '#d8e2ec'; c.lineWidth = h * 0.035; c.stroke();
  const k = v.colors.length;
  for (let j = 0; j < k; j++) {
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(i / n * w, -h + fh * j / k + wave(i));
    for (let i = n; i >= 0; i--) c.lineTo(i / n * w, -h + fh * (j + 1) / k + wave(i) + 0.6);
    c.closePath(); c.fillStyle = v.colors[j]; c.fill();
  }
  c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(i / n * w, -h + wave(i)); for (let i = n; i >= 0; i--) c.lineTo(i / n * w, -h + fh + wave(i)); c.closePath(); c.lineWidth = Math.max(1, h * 0.022); c.strokeStyle = '#1b2433'; c.stroke();
  if (v.sign) { c.font = `${Math.round(fh * 0.68)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b2433'; c.fillText(v.sign, w / 2, -h + fh * 0.54 + wave(5)); }
  c.restore();
}

/** Predogled za trgovino: košček hale s tem predmetom. ms = čas animacije. */
export async function predogled(cv, it, ms = 0) {
  const { sprite, paintSprite } = await import('./art.js');
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, v = it.value, t = ms / 1000, s = h * 0.62;
  const buf = document.createElement('canvas'); buf.width = buf.height = Math.round(s);
  const put = (id, x, y, skin) => { const b = buf.getContext('2d'); b.clearRect(0, 0, buf.width, buf.height); paintSprite(b, sprite(id, skin), 0, 0, buf.width); if (it.slot === 'stroji') tint(buf, v); c.drawImage(buf, x - s / 2, y - s); };
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#8fa2b6'; c.fillRect(0, 0, w, h);
  const n = 5, q = w / n, [a, b] = it.slot === 'tla' ? v.plates : ['#b4c3d2', '#a5b6c7'], y0 = h * 0.42;
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { c.fillStyle = (r + i) % 2 ? a : b; c.beginPath(); c.roundRect(i * q + 1.5, y0 + r * h * 0.3, q - 3, h * 0.3 - 3, 4); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); }
  const y = h * 0.9;
  if (it.slot === 'vilicar') put('vilicar', w / 2, y, v.color);
  else if (it.slot === 'stroji') { put('stiskalnica', w * 0.3, y); put('celica', w * 0.7, y); }
  else if (it.slot === 'izstrelki') { put('stiskalnica', w * 0.18, y); const x = w * (0.62 + 0.24 * ((t * 0.6) % 1)), yy = h * 0.58; trail(c, v, x - s * 0.1, yy, 1, 0, s, t); c.fillStyle = '#1b2433'; c.fillRect(x - s * 0.15, yy - s * 0.06, s * 0.3, s * 0.12); c.fillStyle = '#e6eef6'; c.fillRect(x - s * 0.13, yy - s * 0.04, s * 0.26, s * 0.08); }
  else if (it.slot === 'zastava') flag(c, v, w * 0.36, y, h * 0.8, t);
  else put('stiskalnica', w / 2, y);
}
