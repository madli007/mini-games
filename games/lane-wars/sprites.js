// LANE WARS — sprites.js: proceduralni liki enot, baz in stolpov petih dob (Canvas 2D, preprosta grafika faze 02) ter znaki razredov.
import { UNITS, TOWERS } from './balance.js';

export const COLORS = ['#4da3ff', '#ff6b5e'];
const SKIN = '#e8bd94', WOOD = '#8a5a33', STONE = '#aeb4bd', IRON = '#59616f', DARK = '#20242c', OLIVE = '#69744a', GLOW = '#8ff3ff';
/** Znak razreda kot SVG: krog = pehota, trikotnik = strelec, kvadrat = oklep. */
export const sign = (cls, color = '#eef1f6') => `<svg class="s" viewBox="0 0 20 20" aria-hidden="true"><path fill="${color}" d="${{ pehota: 'M10 2a8 8 0 1 0 .01 0z', strelec: 'M10 1l9 17H1z', oklep: 'M2 2h16v16H2z' }[cls]}"/></svg>`;

/** Risar nad danim kontekstom; liki gledajo v desno, noge so v (0,0), swing 0–1 je zamah ali odsun. */
export function createSprites(c) {
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const line = (a, b, d, e, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
  const ball = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const round = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const wheel = (x, r, spin) => { ball(x, -r, r, DARK); ball(x, -r, r * 0.45, STONE); line(x, -r, x + r * 0.8 * Math.cos(spin), -r + r * 0.8 * Math.sin(spin), 1.5, STONE); };
  const at = (x, y, rot, f) => { c.save(); c.translate(x, y); c.rotate(rot); f(); c.restore(); };

  function hat(era) {
    if (era === 0) box(-5, -41, 10, 4, WOOD);
    else if (era === 1) { c.fillStyle = STONE; c.beginPath(); c.arc(1, -35, 6.5, Math.PI, 0); c.fill(); }
    else if (era === 2) { c.fillStyle = DARK; c.beginPath(); c.moveTo(-9, -38); c.lineTo(11, -38); c.lineTo(1, -46); c.fill(); }
    else if (era === 3) { c.fillStyle = OLIVE; c.beginPath(); c.arc(1, -35, 7.5, Math.PI, 0); c.fill(); box(-7, -36, 17, 2.5, OLIVE); }
  }
  function man(col, walk, era) {
    line(0, -14, -5 * walk, 0, 4, DARK); line(0, -14, 5 * walk, 0, 4, DARK);
    round(-6, -29, 12, 17, 4, col);
    if (era === 4) { round(-6, -42, 14, 12, 4, STONE); box(1, -38, 7, 3, GLOW); return; }
    ball(1, -34, 6, SKIN); hat(era);
  }

  const elite = {
    mamut(col, walk, swing) {
      c.fillStyle = '#6d4a35'; c.beginPath(); c.ellipse(-2, -26, 24, 16, 0, 0, 7); c.fill(); ball(20, -30, 11, '#6d4a35'); line(27, -26, 31, -8, 5, '#6d4a35'); line(24, -20, 38, -16 - 8 * swing, 3, '#f4ecd6');
      legs(walk, '#573a29'); rider(col, 0, 10); line(-2, -50, 26 + 14 * swing, -46 + 12 * swing, 3, WOOD);
    },
    vitez(col, walk, swing) {
      box(-20, -26, 36, 14, '#7a5136'); line(14, -24, 22, -36, 8, '#7a5136'); ball(25, -38, 5, '#7a5136'); box(-14, -27, 22, 10, col);
      legs(walk, '#5c3b26'); rider(col, 1, 0); line(-2, -44, 26 + 14 * swing, -46 + 12 * swing, 3, WOOD);
    },
    top(col, walk, swing) {
      line(-6, -14, -32, -2, 5, WOOD); at(0, -20, -0.18, () => { round(-14 - 8 * swing, -7, 44, 14, 5, IRON); box(26 - 8 * swing, -8, 5, 16, DARK); }); wheel(0, 14, walk * 2); c.save(); c.translate(-28, 0); man(col, walk, 2); c.restore();
    },
    tank(col, walk, swing) {
      round(-30, -16, 60, 16, 8, DARK); for (let i = -22; i <= 22; i += 11) ball(i, -8, 5, STONE); round(-26, -30, 52, 15, 4, OLIVE); round(-14, -43, 28, 15, 6, OLIVE); box(-10, -38, 12, 6, col); line(14 - 6 * swing, -36, 42 - 8 * swing, -38, 5, IRON);
    },
    mech(col, walk, swing) {
      for (const q of [1, -1]) { line(q * 4, -26, q * 7 + 7 * walk * q, -14, 7, IRON); line(q * 7 + 7 * walk * q, -14, q * 6 + 4 * walk * q, -1, 6, STONE); }
      round(-16, -58, 32, 34, 8, STONE); round(-10, -52, 22, 12, 4, col); box(3, -49, 10, 4, GLOW); line(-2, -36, 26 - 7 * swing, -34, 8, IRON); ball(29 - 7 * swing, -34, 3 + 4 * swing, GLOW);
    },
  };
  function legs(walk, col) { for (const [x, s] of [[-14, 1], [-6, -1], [4, 1], [11, -1]]) line(x, -14, x + 4 * walk * s, 0, 5, col); }
  function rider(col, era, up) { c.save(); c.translate(-4, -26 - up); man(col, 0.3, era); c.restore(); }

  const pehota = [
    (s) => at(4, -23, -1 + 1.9 * s, () => { line(0, 0, 11, 0, 3, WOOD); line(11, 0, 18, 0, 7, WOOD); }),
    (s) => at(4, -23, -1 + 1.9 * s, () => { line(0, 0, 20, 0, 3, '#e6ebf2'); line(5, -4, 5, 4, 2, WOOD); }),
    (s) => at(4, -23, -1.2 + 1.8 * s, () => { c.strokeStyle = '#e6ebf2'; c.lineWidth = 3; c.beginPath(); c.arc(4, 14, 19, -1.4, -0.3); c.stroke(); }),
    (s) => { line(-2, -22, 17 - 3 * s, -24, 3.5, DARK); line(5, -22, 5, -16, 3, DARK); },
    (s) => at(4, -23, -1 + 1.9 * s, () => { line(0, 0, 4, 0, 4, DARK); line(5, 0, 23, 0, 3.5, GLOW); }),
  ];
  const strelec = [
    (s) => at(4, -25, -2.2 + 2.6 * s, () => { line(0, 0, 13, 0, 1.5, '#d8c29a'); ball(14, 0, 3, STONE); }),
    (s) => { c.strokeStyle = WOOD; c.lineWidth = 2.5; c.beginPath(); c.arc(6, -23, 11, -1.3, 1.3); c.stroke(); line(9, -33.5, 9 - 6 * (1 - s), -23, 1, '#eee'); line(9 - 6 * (1 - s), -23, 9, -12.5, 1, '#eee'); },
    (s) => { line(-5 - 4 * s, -22, 6 - 4 * s, -25, 4, WOOD); line(6 - 4 * s, -25, 25 - 4 * s, -28, 2.5, IRON); },
    (s) => { line(-6 - 4 * s, -23, 30 - 4 * s, -26, 2.5, DARK); line(4 - 4 * s, -29, 13 - 4 * s, -30, 3, DARK); },
    (s) => { line(-4 - 3 * s, -23, 14 - 3 * s, -24, 5, STONE); line(14 - 3 * s, -24, 22 - 3 * s, -24.5, 2.5, GLOW); },
  ];
  const oklep = {
    zelvar(col, walk, s) { man(col, walk, 0); c.fillStyle = '#6f8a45'; c.strokeStyle = '#3f5226'; c.lineWidth = 2; c.beginPath(); c.ellipse(9 + 5 * s, -20, 7, 14, 0, 0, 7); c.fill(); c.stroke(); line(4 + 5 * s, -20, 14 + 5 * s, -20, 1.5, '#3f5226'); },
    scitonosa(col, walk, s) { man(col, walk, 1); round(5 + 5 * s, -34, 9, 30, 3, STONE); box(8 + 5 * s, -29, 3, 20, col); },
    grenadir(col, walk, s) { man(col, walk, 2); round(-8, -28, 16, 14, 3, IRON); box(-3, -27, 6, 12, col); at(4, -25, -2 + 2.6 * s, () => { line(0, 0, 11, 0, 4, SKIN); ball(14, 0, 4.5, DARK); ball(16, -5, 1.8, '#ffb03a'); }); },
    vozilo(col, walk, s) { round(-22, -24, 44, 16, 4, OLIVE); round(-10, -34, 22, 12, 4, OLIVE); box(-16, -20, 10, 6, col); line(10, -29, 27 - 4 * s, -29, 3.5, DARK); for (const x of [-14, 2, 15]) wheel(x, 6.5, walk * 3); },
    plazma(col, walk, s) { man(col, walk, 4); c.globalAlpha *= 0.75; round(8 + 5 * s, -38, 6, 36, 3, GLOW); c.globalAlpha /= 0.75; box(3 + 5 * s, -24, 6, 5, IRON); },
  };

  function figure(u, col, walk, swing) {
    const d = UNITS[u];
    if (elite[u]) elite[u](col, walk, swing);
    else if (oklep[u]) oklep[u](col, walk, swing);
    else { man(col, walk, d.era); (d.cls === 'strelec' ? strelec : pehota)[d.era](swing); }
  }

  /** Baza v enotah lika, izhodišče spodaj ob robu steze, gleda v desno. */
  function base(era, col) {
    if (era === 0) { c.fillStyle = '#7b6a55'; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, -96); c.quadraticCurveTo(30, -112, 62, -70); c.quadraticCurveTo(84, -40, 86, 0); c.fill(); }
    else if (era === 1) { box(-20, -92, 100, 92, '#8b8f99'); for (let n = 0; n < 5; n++) box(-20 + n * 22, -102, 13, 12, '#8b8f99'); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) box(-18 + x * 25 + (y % 2) * 8, -88 + y * 17, 14, 1.5, '#0003'); }
    else if (era === 2) { box(-20, -84, 98, 84, '#a5654a'); c.fillStyle = '#54392f'; c.beginPath(); c.moveTo(-26, -84); c.lineTo(84, -84); c.lineTo(66, -106); c.lineTo(-20, -106); c.fill(); for (const x of [0, 30]) box(x, -72, 14, 18, '#ffe7a8'); }
    else if (era === 3) { round(-20, -80, 104, 80, 8, '#7d8272'); box(-20, -88, 74, 10, '#666b5c'); box(4, -66, 60, 9, DARK); for (let x = -16; x < 84; x += 14) round(x, -9, 13, 9, 4, '#a89a70'); }
    else { c.fillStyle = '#4a5270'; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, -100); c.lineTo(48, -100); c.lineTo(86, -30); c.lineTo(86, 0); c.fill(); for (let y = -88; y < -34; y += 16) box(-20, y, 62 - (y + 88) * -0.2, 3, GLOW); }
    c.fillStyle = '#1c1712'; c.beginPath(); c.arc(56, -16, 16, Math.PI, 0); c.lineTo(72, 0); c.lineTo(40, 0); c.fill();
    line(10, -98, 10, -132, 2.5, DARK); c.fillStyle = col; c.beginPath(); c.moveTo(10, -132); c.lineTo(34, -124); c.lineTo(10, -116); c.fill();
  }
  /** Stolp na polici baze; w = { k, cd } ali null (prazno mesto). */
  function tower(w) {
    box(-26, 8, 40, 5, WOOD);
    if (!w) { c.strokeStyle = '#fff8'; c.setLineDash([3, 3]); c.lineWidth = 1.5; c.strokeRect(-12, -12, 22, 19); c.setLineDash([]); return; }
    const d = TOWERS[w.k], kick = w.cd > d.cd * 0.7 ? 1 : 0;
    if (d.era === 0 || w.k === 'katapult') { const a = kick ? 0.7 : -0.7, L = d.area ? 20 : 16; line(-10, 8, 0, -4, 4, WOOD); line(10, 8, 0, -4, 4, WOOD); line(0, -4, L * Math.sin(a), -4 - L * Math.cos(a), 4, WOOD); ball(L * Math.sin(a), -4 - L * Math.cos(a), d.area ? 7 : 5, STONE); return; }
    if (d.area) { round(-13, 0, 24, 9, 3, IRON); at(0, 0, d.era === 2 ? -0.9 : -0.5, () => { round(-6 - 4 * kick, -6, 28, 12, 4, d.era === 4 ? '#4a5270' : DARK); if (d.era === 4) ball(24, 0, 5, GLOW); }); return; }
    box(-12, -12, 22, 20, d.era === 4 ? '#4a5270' : d.era === 3 ? OLIVE : '#6b7280');
    if (d.era === 1) { line(-6, -4, 22, -4, 3, WOOD); c.strokeStyle = '#e8e0cc'; c.lineWidth = 2; c.beginPath(); c.arc(10, -4, 11, -1.2, 1.2); c.stroke(); }
    else { const y = d.era === 3 ? [-7, -2] : [-4]; for (const v of y) line(-2 - 3 * kick, v, 23 - 3 * kick, v, 3, d.era === 4 ? GLOW : DARK); }
  }
  function mini(cls, x, y, r, col) {
    c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1; c.beginPath();
    if (cls === 'pehota') c.arc(x, y, r, 0, 7); else if (cls === 'oklep') c.rect(x - r, y - r, 2 * r, 2 * r); else { c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 1.2, y + r); c.lineTo(x - r * 1.2, y + r); c.closePath(); }
    c.fill(); c.stroke();
  }
  return { box, line, ball, figure, base, tower, mini };
}
