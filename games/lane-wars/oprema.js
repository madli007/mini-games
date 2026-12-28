// LANE WARS — oprema.js: kozmetika iz trgovine: risbe praporjev na bazi, učinki nove dobe in predogled za trgovino. Samo prikaz: simulacija opreme ne pozna.
import { createPen, createSprites, SIDES, INK } from './sprites.js';
import { gameItemOf } from '../../shared/cosmetics.js';

const ZLATO = '#ffd45e', KOST = '#f1e6cd', t = { c: null }, { box, line, ball, poly } = createPen(t);
export const PRIVZETO = { prapor: 'zastavica', doba: 'steber' };

/** Izbrana predmeta igralca iz njegove opreme (equipped); neznano ali prazno = privzeto. */
export const opremaIz = (equipped) => Object.fromEntries(Object.keys(PRIVZETO).map((slot) => { const k = gameItemOf(equipped, 'lane-wars', slot)?.value?.key; return [slot, Object.hasOwn(slot === 'prapor' ? PRAPORI : DOBE, k || '') ? k : PRIVZETO[slot]]; }));

/* ---------- praporji ---------- */
const obris = (w = 2) => { const c = t.c; c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = INK; c.stroke(); };
const drog = (vrh) => { line(-8, -142, -8, vrh, 5, INK); line(-8, -142, -8, vrh, 2.4, '#c9a35a'); };
/** Blago ob drogu: zgornji in spodnji rob valovita, konec = točke od zgoraj navzdol { x, y } glede na sredino. */
function blago(vrh, h, L, v, konec, barva) {
  const c = t.c, y = (x) => v(x) * x / L; c.beginPath(); c.moveTo(-8, vrh);
  for (let x = 4; x <= L; x += 4) c.lineTo(-8 + x, vrh + y(x));
  for (const [x, dy] of konec) c.lineTo(-8 + x, vrh + dy + y(Math.min(x, L)));
  for (let x = L; x >= 0; x -= 4) c.lineTo(-8 + x, vrh + h + y(x));
  c.closePath(); c.fillStyle = barva; c.fill();
}
/* Vsaka risba: (barve strani, čas v ms ali 0 pri umirjenem gibanju). Polje je vedno v barvi strani; prostor pod y = −168 je za znak ljudstva. */
export const PRAPORI = {
  zastavica: (s, ms) => {
    const c = t.c, wv = ms ? Math.sin(ms / 260) * 3 : 0; line(-8, -176, -8, -206, 3, INK); c.fillStyle = s.main; c.beginPath(); c.moveTo(-8, -206); c.quadraticCurveTo(10, -206 + wv, 26, -199 - wv); c.quadraticCurveTo(10, -192 + wv, -8, -190); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  },
  lastovka: (s, ms) => {
    const v = (x) => (ms ? Math.sin(ms / 230 - x / 11) * 4 : Math.sin(x / 11) * 2), rep = [[50, 0], [36, 14], [50, 28]];
    drog(-222); blago(-219, 28, 36, v, rep, s.main); obris(2.5); blago(-209, 8, 34, v, [[36, 4]], s.light); ball(-8, -224, 4.6, INK); ball(-8, -224, 3, ZLATO);
  },
  rese: (s, ms) => {
    const w = ms ? Math.sin(ms / 420) * 2 : 0; drog(-226); line(-26, -221, 26, -221, 5.5, INK); line(-26, -221, 26, -221, 2.6, '#c9a35a'); ball(-27, -221, 3.4, INK); ball(27, -221, 3.4, INK); ball(-27, -221, 2, ZLATO); ball(27, -221, 2, ZLATO);
    for (let q = 0; q < 7; q++) { const x = -18 + q * 6 + w; line(x, -190, x + w * 0.6, -181, 5, INK); } for (let q = 0; q < 7; q++) { const x = -18 + q * 6 + w; line(x, -190, x + w * 0.6, -181, 2.6, ZLATO); }
    poly([-21, -219, 21, -219, 21 + w, -188, -21 + w, -188], s.main); obris(2.5); box(-20 + w, -193, 40, 3, ZLATO); poly([0, -216, 9, -205, w, -195, -9, -205], s.light); poly([0, -211, 5, -205, 0, -199, -5, -205], s.dark);
  },
  zmaj: (s, ms) => {
    const c = t.c, y = (x) => -212 + Math.sin(x / 9 - (ms ? ms / 200 : 0)) * 5 * x / 60, r = (x) => 9 * (1 - x / 78); drog(-218);
    for (const x of [16, 28, 40, 52]) { poly([x - 13, y(x) - r(x) + 1, x - 4, y(x) - r(x) - 8, x - 3, y(x) - r(x) + 1], ZLATO); obris(1.6); }
    c.beginPath(); for (let x = 0; x <= 68; x += 4) c.lineTo(-8 + x, y(x) - r(x)); for (let x = 68; x >= 0; x -= 4) c.lineTo(-8 + x, y(x) + r(x)); c.closePath(); c.fillStyle = s.main; c.fill(); obris(2.5);
    for (const x of [14, 24, 34, 44]) line(-8 + x, y(x) + r(x) * 0.1, -8 + x - 2, y(x) + r(x) - 1.5, 3, s.light);
    poly([-25, -208, -18, -221, -2, -222, 2, -203, -14, -201], s.main); obris(2.5); poly([-24, -207, -14, -209, -13, -203, -20, -202], KOST); obris(1.4); ball(-12, -215, 3, '#fff'); ball(-13, -215, 1.5, INK); for (const x of [-8, -1]) { poly([x, -221, x + 8, -230, x + 6, -219], ZLATO); obris(1.6); }
  },
  plamen: (s, ms) => {
    const v = (x) => (ms ? Math.sin(ms / 210 - x / 10) * 3.5 : Math.sin(x / 10) * 2), g = (q) => (ms ? Math.sin(ms / 95 + q * 2.1) : Math.sin(q * 2.1)); drog(-222);
    for (const [col, d, o] of [['#e8481d', 0, 1], ['#ffb03a', 7, 0]]) for (let q = 0; q < 5; q++) { const y = -216 + q * 6 + v(36); poly([24 - d, y - 4, 48 - d * 1.6 + g(q) * 5, y - 5 + g(q + 3) * 2, 24 - d, y + 6], col); if (o) obris(2); }
    blago(-219, 29, 32, v, [[36, 6], [30, 11], [38, 17], [31, 23]], s.main); obris(2.5);
    const c = t.c; c.beginPath(); c.moveTo(6, -193); c.bezierCurveTo(-6, -199, 4, -205, 4, -214); c.bezierCurveTo(14, -207, 17, -198, 6, -193); c.fillStyle = s.light; c.fill(); ball(-8, -225, 5.4, INK); ball(-8, -225, 3.8, '#ff8a2a'); ball(-8, -226 + g(1), 2, '#ffe28a');
  },
  okla: (s, ms) => {
    const v = (x) => (ms ? Math.sin(ms / 300 - x / 12) * 3 : 0), c = t.c; drog(-214); blago(-206, 26, 28, v, [[44, 13]], s.main); obris(2.5);
    for (const d of [-1, 1]) for (const [w, col] of [[8, INK], [4.6, KOST]]) { c.beginPath(); c.moveTo(-8 + d * 3, -209); c.bezierCurveTo(-8 + d * 22, -207, -8 + d * 24, -224, -8 + d * 13, -231); c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
    ball(-8, -210, 8, INK); ball(-8, -210, 6, '#7c5640'); for (const x of [-11, -8, -5]) line(x, -207, x, -202, 2.4, '#5a3c2c'); c.beginPath(); c.arc(8, -198, 8, 0.2, 2.6); c.lineWidth = 3.4; c.strokeStyle = s.light; c.stroke();
  },
};
/* Rob bojišča je pri x = 0, zato kupljeni praporji stojijo bliže stezi (ZAMIK), da se vidijo celi; brezplačna zastavica ostane, kjer je bila. */
const ZAMIK = 24;
/** Nariše prapor v koordinatah baze (izhodišče spodaj ob robu steze); barve strani, ms = 0 brez gibanja. */
export function narisiPrapor(c, kljuc, side, ms) { t.c = c; c.save(); if (kljuc !== PRIVZETO.prapor && PRAPORI[kljuc]) c.translate(ZAMIK, 0); (PRAPORI[kljuc] || PRAPORI.zastavica)(SIDES[side], ms); c.restore(); t.c = null; }

/* ---------- učinki nove dobe ---------- */
const nak = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };      // stalno »naključje« po številki delčka
/* Vsak učinek: (delež časa 0–1, barve strani, umirjeno) v enotah baze, izhodišče na tleh. Svetlobni steber v barvi strani se vidi pri vseh, null = nič dodatnega. */
export const DOBE = {
  steber: null,
  konfeti: (q, s, calm) => {
    const c = t.c, p = calm ? 0.45 : q; c.globalAlpha = Math.min(1, (1 - q) * 3);
    for (let n = 0; n < 46; n++) { const pada = 60 + nak(n) * 250 * p * 1.2, x = -60 + nak(n + 50) * 270 + Math.sin(p * 9 + n) * 9, y = -270 + pada + nak(n + 99) * 60, r = p * 11 * (0.5 + nak(n + 7)) + n; if (y > 0) continue; c.save(); c.translate(x, y); c.rotate(r); c.scale(1, Math.abs(Math.cos(r * 1.7)) * 0.8 + 0.2); box(-4.5, -3, 9, 6, [s.main, ZLATO, '#ffffff', s.light, '#f07ab0'][n % 5]); c.restore(); }
  },
  ognjemet: (q, s, calm) => {
    const c = t.c; [[20, -215, 0, s.main], [110, -170, 0.16, ZLATO], [-30, -160, 0.3, '#ffffff'], [70, -240, 0.42, s.light], [150, -225, 0.52, '#ff8a5e']].forEach(([x, y, od, col], n) => {
      const p = calm ? 0.55 : (q - od) / 0.46; if (p < 0 || p > 1) return; c.globalAlpha = calm ? 1 - q : 1 - p * p; const R = (34 + n % 2 * 14) * Math.sqrt(p), g = 16 * p * p;
      for (let a = 0; a < 14; a++) { const w = a * Math.PI / 7 + n, r = R * (a % 2 ? 1 : 0.7), X = x + Math.cos(w) * r, Y = y + Math.sin(w) * r + g; line(x + Math.cos(w) * r * 0.55, y + Math.sin(w) * r * 0.55 + g * 0.5, X, Y, 2.6, col); ball(X, Y, 3, '#fff'); }
    });
  },
  ura: (q, s, calm) => {
    const c = t.c, r = 74 * (calm ? 1 : Math.min(1, q * 5)), w = calm ? 1 : (1 - (1 - q) ** 3) * Math.PI * 2, x = 34, y = -118; c.globalAlpha = Math.min(1, (1 - q) * 2.4) * 0.92;
    for (const [d, col] of [[11, INK], [7, ZLATO]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = d; c.strokeStyle = col; c.stroke(); }
    for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6, z = n % 3 ? 0.86 : 0.76; for (const [d, col] of [[6, INK], [3, n % 3 ? '#fff' : s.light]]) line(x + Math.cos(a) * r * z, y + Math.sin(a) * r * z, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, d, col); }
    for (const [a, z, d] of [[w * 5 - 1.57, 0.7, 5], [w - 1.57, 0.46, 7]]) for (const [e, col] of [[d + 4, INK], [d - 1, '#fff']]) line(x, y, x + Math.cos(a) * r * z, y + Math.sin(a) * r * z, e, col);
    ball(x, y, 7, INK); ball(x, y, 4.5, ZLATO);
  },
};
export const TRAJANJE = 1900;                          // ms učinka nove dobe
/** Nariše učinek; c je že postavljen v koordinate baze. */
export function narisiDobo(c, kljuc, q, side, calm) { if (!DOBE[kljuc]) return; t.c = c; c.save(); DOBE[kljuc](q, SIDES[side], calm); c.restore(); t.c = null; }

/* ---------- trgovina ---------- */
let sp = null;
/** Predogled predmeta na platnu: moja baza s praporjem ali z učinkom; ms = čas od začetka (0 = mirna slika). */
export function predogled(cv, it, ms = 0) {
  const c = cv.getContext('2d'), kljuc = it.value?.key, k = cv.height / (it.slot === 'prapor' ? 118 : 272); if (!sp) { sp = createSprites(); sp.setScale(2); }
  c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#4d7fb4'); g.addColorStop(1, '#b9d3e6'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
  c.setTransform(k, 0, 0, k, cv.width / 2 - (it.slot === 'prapor' ? 14 : 40) * k, it.slot === 'prapor' ? 236 * k : 264 * k);
  const b = sp.base(1, 0); c.drawImage(b.img, b.x, b.y, b.w, b.h); const p = it.slot === 'prapor' ? kljuc : PRIVZETO.prapor;
  c.save(); if (p !== PRIVZETO.prapor) c.translate(-ZAMIK, 0); narisiPrapor(c, p, 0, ms); c.restore();
  if (it.slot !== 'doba') return;
  const q = ms ? (ms % (TRAJANJE + 900)) / TRAJANJE : 0.4; if (q >= 1) return;
  const s = c.createLinearGradient(-70, 0, 110, 0); s.addColorStop(0, '#8fd0ff00'); s.addColorStop(0.5, '#fffbe0'); s.addColorStop(1, '#8fd0ff00'); c.globalAlpha = (1 - q) * 0.75; c.fillStyle = s; c.fillRect(-70, -272, 180, 272); c.globalAlpha = 1;
  narisiDobo(c, kljuc, q, 0, !ms);
}
