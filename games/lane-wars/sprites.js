// LANE WARS — sprites.js: proceduralni liki 20 enot, zveri in znaki razredov, z obrobo v predpomnilniku sličic; edina pot do videza enot, baz in stolpov.
// Razred pove oblika: pehota je ozka in nagnjena naprej, strelec ima trikoten plašč in dolgo orožje, oklep je širok in oglat, elita je velika z zastavo.
import { UNITS } from './balance.js';
import { createBuildings } from './buildings.js';
import { FACTIONS } from './factions.js';

/** Stran 0 je svetla (modra), stran 1 temna (rdeča), da se ločita tudi v sivinah. */
export const SIDES = [
  { main: '#5fb8ff', dark: '#2f74b8', light: '#d3ecff' },
  { main: '#d93a2b', dark: '#7f1b15', light: '#ff9a80' },
];
export const COLORS = SIDES.map((s) => s.main);
export const INK = '#15171d';
const SKIN = '#ecc39b', WOOD = '#8f5f36', STONE = '#b4bac4', IRON = '#5d6573', DARK = '#2b303a', OLIVE = '#75804f', OLIVE2 = '#59623b', GLOW = '#8ff3ff', FUR = '#7c5640', FUR2 = '#5a3c2c';

/** Znak razreda kot SVG: krog = pehota, trikotnik = strelec, kvadrat = oklep. */
export const sign = (cls, color = '#eef1f6') => `<svg class="s" viewBox="0 0 20 20" aria-hidden="true"><path fill="${color}" d="${{ pehota: 'M10 2a8 8 0 1 0 .01 0z', strelec: 'M10 1l9 17H1z', oklep: 'M2 2h16v16H2z' }[cls]}"/></svg>`;

/** Koliko sličic ima gib; hoja se ponavlja, napad gre od 0 (zamah) do konca. */
export const FRAMES = { hoja: 8, mir: 1, napad: 6 };

/** Risarska orodja nad zamenljivim kontekstom `t.c`. */
export function createPen(t) {
  const box = (x, y, w, h, col) => { t.c.fillStyle = col; t.c.fillRect(x, y, w, h); };
  const line = (a, b, d, e, w, col, cap = 'round') => { const c = t.c; c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
  const ball = (x, y, r, col) => { const c = t.c; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const oval = (x, y, a, b, col, rot = 0) => { const c = t.c; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, 7); c.fill(); };
  const round = (x, y, w, h, r, col) => { const c = t.c; c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const poly = (pts, col) => { const c = t.c; c.fillStyle = col; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  const arc = (x, y, r, a, b, w, col) => { const c = t.c; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const at = (x, y, rot, f) => { const c = t.c; c.save(); c.translate(x, y); c.rotate(rot); f(); c.restore(); };
  return { box, line, ball, oval, round, poly, arc, at };
}

/** Liki gledajo v desno, noge so v (0,0); `w` je korak −1…1, `s` je zamah 0…1, `t` so barve strani. */
function createFigures(pen) {
  const { box, line, ball, oval, round, poly, arc, at } = pen;
  const legs2 = (w, col, wide = 0) => {
    line(-wide, -15, -wide - 6 * w, -1, 5, col); line(-wide - 6 * w, -1, -wide - 6 * w + 4, -1, 4, INK);
    line(wide, -15, wide + 6 * w, -1, 5, col); line(wide + 6 * w, -1, wide + 6 * w + 4, -1, 4, INK);
  };
  const legs4 = (w, col, y, xs, th = 7) => xs.forEach((x, i) => line(x, y, x + 5 * w * (i % 2 ? -1 : 1), -3, th, col));
  const wheel = (x, r, w) => { ball(x, -r, r, DARK); ball(x, -r, r * 0.55, STONE); for (const a of [0, 1.57]) line(x - r * 0.7 * Math.cos(w * 1.6 + a), -r - r * 0.7 * Math.sin(w * 1.6 + a), x + r * 0.7 * Math.cos(w * 1.6 + a), -r + r * 0.7 * Math.sin(w * 1.6 + a), 1.5, DARK); };
  const flag = (x, y, t) => { line(x, y, x, y - 26, 2.5, WOOD); poly([x, y - 26, x - 17, y - 21, x, y - 14], t.main); };

  function head(era, x, y, t) {
    if (era === 4) { round(x - 7, y - 7, 14, 13, 5, STONE); box(x, y - 3, 7, 4, GLOW); return; }
    ball(x, y, 6.5, SKIN); ball(x + 3.5, y - 1, 1.2, INK);
    if (era === 0) { arc(x - 1, y - 1, 6, 2.4, 5.6, 4, '#4a3020'); }
    else if (era === 1) { const c = pen.ctx(); c.fillStyle = STONE; c.beginPath(); c.arc(x, y - 1, 7.5, Math.PI, 0); c.fill(); line(x + 5, y - 2, x + 5, y + 3, 2.5, STONE); }
    else if (era === 2) { poly([x - 11, y - 3, x + 11, y - 3, x + 1, y - 13], DARK); line(x - 9, y - 4, x + 9, y - 4, 1.5, '#e8c65a'); }
    else { const c = pen.ctx(); c.fillStyle = OLIVE2; c.beginPath(); c.arc(x, y - 1, 8, Math.PI, 0); c.fill(); box(x - 8, y - 2, 18, 3, OLIVE2); }
  }

  // ---- pehota: ozko telo, nagnjeno naprej, orožje visoko ----
  const blade = [
    () => { line(0, 0, 10, 0, 3.5, WOOD); line(12, 0, 21, 0, 9, WOOD); ball(17, -4, 1.6, '#e8dcc0'); ball(21, 3, 1.6, '#e8dcc0'); },
    () => { line(4, 0, 25, 0, 4, '#e9eef5'); line(5, -5, 5, 5, 3, '#c79a3a'); },
    () => { arc(6, 17, 22, -1.45, -0.3, 3.5, '#e9eef5'); arc(0, 0, 4, -1.5, 1.5, 2, '#c79a3a'); },
    null,
    () => { line(0, 0, 5, 0, 5, DARK); line(6, 0, 27, 0, 5, GLOW); line(8, 0, 26, 0, 2, '#fff'); },
  ];
  function infantry(era, w, s, t) {
    legs2(w, era === 4 ? IRON : era === 3 ? OLIVE2 : era === 0 ? SKIN : DARK);
    at(0, -14, 0.14 + 0.2 * s, () => {
      if (era === 3) round(-12, -16, 8, 13, 3, OLIVE2);
      round(-6, -18, 12, 20, 5, t.main); box(-6, -4, 12, 3, t.dark); if (era === 0) poly([-6, 0, 6, 0, 8, 6, -8, 6], FUR);
      head(era, 2, -24, t);
      if (era === 3) { line(-3 - 3 * s, -10, 20 - 4 * s, -12, 4, DARK); line(6 - 3 * s, -10, 6 - 3 * s, -4, 3.5, DARK); line(-1, -13, 8 - 3 * s, -10, 4, SKIN); return; }
      const a = -1.5 + 1.25 * s;
      at(2, -13, a, () => { line(0, 0, 9, 0, 4.5, era === 4 ? IRON : SKIN); at(9, 0, 0.35, blade[era]); });
    });
  }

  // ---- strelec: trikoten plašč in dolgo vodoravno orožje ----
  const gun = [
    (s) => at(4, -26, -2.4 + 3 * s, () => { line(0, 0, 9, 0, 4, SKIN); line(9, 0, 22, 0, 1.8, '#e3cfa6'); ball(23, 0, 4, STONE); }),
    (s) => { arc(8, -25, 15, -1.25, 1.25, 3, WOOD); const p = 13 - 9 * (1 - s); line(12.7, -39, p, -25, 1.2, '#fff'); line(p, -25, 12.7, -11, 1.2, '#fff'); if (s < 0.5) line(p, -25, 27, -25, 2, '#e9dcb5'); line(0, -25, p, -25, 4, SKIN); },
    (s) => { const q = -5 * s; line(-6 + q, -21, 7 + q, -25, 5, WOOD); line(6 + q, -25, 33 + q, -29, 3, IRON); line(-1, -23, 10 + q, -25, 4, SKIN); },
    (s) => { const q = -5 * s; line(-8 + q, -22, 6 + q, -24, 5, DARK); line(4 + q, -24, 38 + q, -28, 3, DARK); line(7 + q, -30, 16 + q, -31, 4, DARK); ball(16 + q, -31, 1.7, GLOW); line(-1, -22, 9 + q, -24, 4, SKIN); },
    (s) => { const q = -4 * s; line(-6 + q, -23, 16 + q, -25, 7, STONE); line(17 + q, -25, 31 + q, -26, 4, GLOW); line(-1, -23, 8 + q, -24, 4, IRON); },
  ];
  function shooter(era, w, s, t) {
    legs2(w * 0.8, era === 4 ? IRON : era === 0 ? SKIN : DARK);
    poly([1, -33, 9, -8, -17 - 2 * w, -6], t.dark); poly([1, -33, 9, -8, -9 - w, -7], t.main);
    line(-15 - 2 * w, -7, 8, -9, 2, t.light);
    head(era, 2, -37, t);
    if (era === 0) line(-4, -42, 7, -42, 3, t.main); else if (era === 1) poly([-7, -37, -2, -47, 8, -42, 3, -36], t.dark);
    gun[era](s);
  }

  // ---- oklep: široko oglato telo in velik ščit ----
  const wide = (era, w, t, body) => { legs2(w * 0.7, era === 0 ? SKIN : era === 4 ? IRON : DARK, 5); round(-12, -34, 23, 22, 4, body); box(-12, -20, 23, 4, t.main); head(era, 1, -39, t); };
  const armor = {
    zelvar(w, s, t) {
      legs2(w * 0.7, SKIN, 5); round(-14, -35, 24, 23, 6, '#5f7a3c'); for (const [x, y] of [[-10, -31], [-1, -31], [-10, -22], [-1, -22]]) round(x, y, 7, 7, 2, '#87a558');
      head(0, 2, -39, t); const q = 6 * s;
      round(6 + q, -36, 16, 31, 5, '#87a558'); round(9 + q, -32, 10, 10, 3, '#5f7a3c'); round(9 + q, -19, 10, 10, 3, '#5f7a3c'); box(6 + q, -22.5, 16, 3, t.main);
    },
    scitonosa(w, s, t) { wide(1, w, t, STONE); const q = 7 * s; round(5 + q, -40, 16, 37, 3, t.main); box(11.5 + q, -38, 3.5, 33, t.light); box(7 + q, -26, 12, 3.5, t.light); },
    grenadir(w, s, t) {
      round(-20, -34, 11, 20, 3, WOOD); ball(-15, -36, 4, DARK); wide(2, w, t, IRON); box(-3, -33, 5, 20, t.main);
      at(6, -30, -2.2 + 3 * s, () => { line(0, 0, 10, 0, 5.5, SKIN); if (s < 0.6) { ball(15, 0, 6, DARK); ball(18, -6, 2.2, '#ffb03a'); } });
    },
    vozilo(w, s, t) {
      round(-27, -27, 54, 18, 4, OLIVE); poly([10, -27, 27, -27, 32, -15, 27, -10], OLIVE2); round(-13, -39, 25, 14, 4, OLIVE2); box(-22, -23, 13, 8, t.main); box(-9, -36, 9, 5, t.main); line(12 - 5 * s, -33, 35 - 5 * s, -33, 4.5, DARK);
      for (const x of [-17, 2, 19]) wheel(x, 7.5, w);
    },
    plazma(w, s, t) { wide(4, w, t, '#6d7690'); const q = 7 * s; round(6 + q, -44, 14, 42, 6, '#46c9e8'); round(9 + q, -40, 5, 34, 3, '#dffbff'); box(2 + q, -27, 9, 7, t.main); },
  };

  // ---- elita: velika postava z zastavo strani ----
  const rider = (era, x, y, s, t) => at(x, y, 0.1, () => {
    line(-1, 2, 6, 12, 5, DARK); round(-6, -17, 13, 19, 5, t.main); head(era, 2, -23, t);
    at(3, -11, 0.05 + 0.25 * s, () => { line(-12 + 12 * s, 0, 34 + 12 * s, 0, 3, WOOD); poly([32 + 12 * s, -4, 44 + 12 * s, 0, 32 + 12 * s, 4], era ? '#e9eef5' : STONE); });
  });
  const elite = {
    mamut(w, s, t) {
      legs4(w, FUR2, -20, [-20, -9, 6, 15], 10); oval(-4, -32, 29, 19, FUR); oval(-10, -44, 13, 9, FUR); poly([-24, -34, 14, -34, 10, -16, -20, -16], t.main); box(-23, -22, 35, 3, t.light);
      const q = 5 * s; oval(25 + q, -41, 13, 14, FUR); oval(19 + q, -37, 5, 9, FUR2); line(35 + q, -36, 40 + q, -9 - 14 * s, 7, FUR); arc(33 + q, -34, 15, 0.1, 1.5, 4.5, '#fff6dc'); ball(29 + q, -44, 1.8, INK);
      flag(-20, -44, t); rider(0, -3, -53, s, t);
    },
    vitez(w, s, t) {
      legs4(w * 1.4, FUR2, -20, [-20, -13, 9, 15], 6); oval(-3, -27, 25, 12, '#8d6038'); poly([-24, -34, 14, -36, 16, -12, -22, -11], t.main); for (const x of [-18, -6, 6]) ball(x, -20, 3, t.light);
      const q = 4 * s; at(18 + q, -34, -0.75, () => { round(-8, -7, 26, 14, 6, '#8d6038'); box(2, -7, 8, 14, STONE); }); round(29 + q, -57, 17, 11, 5, STONE); ball(36 + q, -52, 1.6, INK); poly([26 + q, -56, 29 + q, -65, 33 + q, -56], STONE); line(24 + q, -56, 12, -38, 4, '#4a3020');
      flag(-18, -38, t); rider(1, -3, -45, s, t);
    },
    top(w, s, t) {
      at(-34, 0, 0, () => infantry(2, w, 0, t)); const q = -9 * s; line(-8, -16, -36, -5, 7, WOOD);
      at(2 + q, -26, -0.16, () => { round(-17, -9, 52, 18, 7, '#8a7437'); box(29, -11, 7, 22, '#6d5a28'); box(-4, -10, 6, 20, t.main); ball(-19, 0, 5, '#6d5a28'); }); wheel(2, 17, w); flag(-12, -28, t);
    },
    tank(w, s, t) {
      round(-37, -20, 74, 20, 10, DARK); for (let i = -27; i <= 27; i += 11) { ball(i, -10, 6, STONE); ball(i, -10, 2.5, DARK); } poly([-36, -20, -30, -35, 28, -35, 38, -20], OLIVE); box(-26, -31, 18, 8, t.main);
      round(-18, -52, 36, 19, 7, OLIVE2); box(-12, -47, 15, 8, t.main); const q = -9 * s; line(16 + q, -43, 52 + q, -46, 7, OLIVE2, 'butt'); line(48 + q, -46, 55 + q, -46.5, 10, DARK, 'butt'); flag(-16, -50, t);
    },
    mech(w, s, t) {
      for (const d of [-1, 1]) { const x = d * 9 + 8 * w * d; line(d * 7, -34, x + 4, -18, 10, IRON); line(x + 4, -18, x, -3, 9, STONE); round(x - 8, -6, 18, 6, 2, DARK); }
      flag(-17, -66, t); round(-21, -74, 42, 40, 9, STONE); poly([-21, -50, 21, -50, 13, -36, -13, -36], IRON); round(-15, -69, 25, 14, 4, t.main); round(4, -65, 15, 8, 3, GLOW); const q = -9 * s;
      round(-8 + q, -53, 38, 13, 5, IRON); line(30 + q, -46.5, 43 + q, -46.5, 7, DARK, 'butt'); ball(44 + q, -46.5, 3.5 + 4 * s, GLOW);
    },
  };
  const beast = (w) => { legs4(w * 1.8, FUR2, -16, [-15, -9, 8, 13], 6); oval(-2, -22, 21, 13, FUR); oval(6, -28, 14, 12, FUR2); oval(20, -21, 9, 8, FUR2); arc(20, -28, 8, -0.2, 1.4, 3.5, '#fff6dc'); ball(23, -23, 1.5, '#ffb03a'); line(-22, -26, -30, -20 - 5 * w, 3, FUR2); };

  // ---- enote ljudstev: risba zamenjane enote, en razločevalni del in znak ljudstva ----
  const spike = (x, y, a, n, col) => at(x, y, a, () => poly([-3, 0, 0, -n, 3, 0], col)), gem = (x, y, h, col, lit) => { poly([x - 5, y, x - 3, y - h, x + 1, y - h - 5, x + 5, y], col); poly([x - 1, y, x + 1, y - h - 5, x + 5, y], lit); };
  const extra = {
    jezar: (s) => { for (let y = -33; y < -4; y += 7) spike(21 + 6 * s, y, 1.57, 9, '#e8dcc0'); for (const x of [-12, -5, 2]) spike(x, -34, -0.5, 9, '#4a3020'); },
    oven: (s) => { arc(38 + 4 * s, -50, 9, 2.6, 7.6, 6, '#d9c08a'); arc(38 + 4 * s, -50, 3.5, 2.6, 7.6, 3.5, '#9c8250'); },
    rudar: (s) => { ball(9, -43, 3.6, '#ffe14d'); at(8, -26, -1.1 + 1.6 * s, () => { line(0, 0, 20, 0, 3.5, WOOD); arc(12, 0, 11, -0.9, 0.9, 4, STONE); }); },
    plug: () => { poly([26, -25, 43, -3, 26, -3], STONE); line(30, -18, 41, -4, 3, '#ffd45e'); },
    golem: () => { gem(-9, -34, 13, '#7a5cc0', '#c3a6f2'); gem(-1, -44, 9, '#8f70d6', '#e2d2ff'); gem(16, -40, 12, '#7a5cc0', '#c3a6f2'); },
    ribic: () => { poly([-9, -41, 14, -41, 3, -51], '#d9b46a'); for (let q = 0; q < 4; q++) { line(-17 + q * 5, -28, -14 + q * 5, -9, 1.4, '#f1e3bf'); line(-17, -26 + q * 5, 1, -24 + q * 5, 1.4, '#f1e3bf'); } },
    harpunar: (s) => { line(8 - 4 * s, -25, 32 - 4 * s, -25, 3, STONE); poly([30 - 4 * s, -31, 42 - 4 * s, -25, 30 - 4 * s, -19], '#e9eef5'); },
    ladijski: (s) => { for (const x of [-10, 12, 20]) line(x - 9 * s, -36, x - 9 * s, -17, 3.5, '#e6d3a3'); ball(37 - 9 * s, -31, 4, '#4fd6c8'); },
    potapljac: () => { ball(2, -38, 10, '#c98a3a'); ball(5, -38, 5.5, '#23404a'); ball(6, -40, 1.8, '#dffbff'); },
    ionar: (s) => { for (const y of [-31, -26, -21]) line(28 - 4 * s, y, 40 - 4 * s, y, 2.4, GLOW); line(28 - 4 * s, -31, 28 - 4 * s, -21, 3, STONE); },
    lovec: () => { oval(1, -42, 9, 5, '#8d929c'); spike(-4, -43, -0.3, 9, '#6c717c'); spike(4, -44, 0.2, 9, '#6c717c'); oval(9, -41, 5, 3, '#8d929c'); },
    stepar: () => { ball(1, -76, 8, FUR); line(-34, -30, -44, -14, 7, '#2b1d15'); line(-6, -58, -22, -72, 3, '#f2b632'); },
    konjenik: () => { line(0, -46, -14, -56, 5, '#f2b632'); line(-14, -56, -20, -46, 4, '#f2b632'); arc(-14, -14, 9, 0.6, 3.4, 4, FUR2); },
    motorist: (s, w) => { wheel(-14, 9, w); wheel(16, 9, w); round(-12, -19, 28, 7, 3, DARK); line(12, -18, 18, -28, 3, STONE); },
    kiborg: () => { round(-10, -33, 14, 9, 4, IRON); ball(8, -39, 2.6, '#ff4a3a'); line(-7, -29, 1, -29, 2, '#f2b632'); },
  };
  /** Znak ljudstva v krogu (tudi na bazi). */
  const emblem = (id, x, y, r) => { const c = pen.ctx(); ball(x, y, r + 1.5, INK); ball(x, y, r, FACTIONS[id].color); c.save(); c.translate(x - r * 0.72, y - r * 0.72); c.scale(r * 0.072, r * 0.072); c.fillStyle = INK; c.fill(new Path2D(FACTIONS[id].znak)); c.restore(); };

  const base = (u, w, s, t) => {
    if (u === 'zver') return beast(w);
    const d = UNITS[u], b = d.for || u;
    if (elite[b]) elite[b](w, s, t); else if (armor[b]) armor[b](w, s, t); else (d.cls === 'strelec' ? shooter : infantry)(d.era, w, s, t);
    if (d.for) { extra[u](s, w); emblem(d.faction, d.elite ? -12 : -7, d.elite ? -28 : -19, d.elite ? 7 : 5.5); }
  };
  return Object.assign(base, { emblem });
}

const VEHICLE = new Set(['vozilo', 'tank', 'top', 'plug', 'ladijski', 'motorist']);
export const isVehicle = (u) => VEHICLE.has(u);

/** Zbirka sličic pri danem merilu (px na enoto lika); vsaka je { img, x, y, w, h } v enotah lika. */
export function createSprites() {
  const t = { c: null }, pen = createPen(t); pen.ctx = () => t.c;
  const figure = createFigures(pen), build = createBuildings(pen, t);
  let cache = new Map(), scale = 1, tmp = null, live = null;

  /** Brez ključa nariše v skupno platno, ki velja samo do naslednjega klica. */
  function render(key, [x, y, w, h], paint, max = 9, rob = 1.7) {
    let e = key && cache.get(key);
    if (e) return e;
    if (cache.size > 760) for (const k of [...cache.keys()].slice(0, 200)) cache.delete(k);                       // stare dobe sproti odpadejo
    const full = scale; scale = Math.min(scale, max);
    const W = Math.ceil(w * scale), H = Math.ceil(h * scale), mk = () => { const q = document.createElement('canvas'); q.width = W; q.height = H; return q; };
    if (!tmp || tmp.width < W || tmp.height < H) { tmp = document.createElement('canvas'); tmp.width = Math.max(W, tmp?.width || 0); tmp.height = Math.max(H, tmp?.height || 0); }
    if (!key && (!live || live.width !== W || live.height !== H)) live = mk();
    const g = tmp.getContext('2d'), out = key ? mk() : live, o = out.getContext('2d'); if (!key) o.clearRect(0, 0, W, H);
    const pass = () => { g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale); t.c = g; paint(); g.setTransform(1, 0, 0, 1, 0, 0); };
    const wipe = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, tmp.width, tmp.height); };
    wipe(); pass(); g.globalCompositeOperation = 'source-in'; g.fillStyle = INK; g.fillRect(0, 0, W, H);          // silhueta → obroba
    const r = Math.max(1, rob * scale); for (let i = 0; i < 8; i++) o.drawImage(tmp, 0, 0, W, H, r * Math.cos(i * 0.785), r * Math.sin(i * 0.785), W, H);
    wipe(); pass(); o.drawImage(tmp, 0, 0, W, H, 0, 0, W, H); t.c = null;
    e = { img: out, x, y, w, h }; if (key) cache.set(key, e); scale = full;
    return e;
  }
  const BOX = { small: [-34, -66, 88, 72], big: [-60, -104, 126, 112] };
  /** pose: 'hoja' | 'mir' | 'napad', i = sličica (FRAMES). */
  function unit(u, side, pose, i) {
    const big = u !== 'zver' && UNITS[u].elite;
    const walk = pose === 'hoja' ? Math.sin(i / FRAMES.hoja * Math.PI * 2) : 0.55, sw = pose === 'napad' ? [0.35, 1, 0.85, 0.55, 0.25, 0.08][i] : 0;
    return render(`${u}${side}${pose}${i}`, big ? BOX.big : BOX.small, () => figure(u, walk, sw, SIDES[side]));
  }
  return {
    unit,
    /** Poljubna risba z obrobo (liki iz delov): risba(c) riše v enotah lika. */
    risba: (key, box, risba) => render(key, box, () => risba(t.c), 2, 0.9),
    base: (era, side) => render(`baza${era}${side}`, build.BASE_BOX, () => build.base(era, SIDES[side])),
    tower: (k, side, kick) => render(`stolp${k}${side}${kick}`, build.TOWER_BOX, () => build.tower(k, kick, SIDES[side])),
    /** Ploščica z znakom ljudstva za bazo, središče v (0,0). */
    znak: (id) => render('znak' + id, [-16, -16, 32, 32], () => figure.emblem(id, 0, 0, 11)),
    setScale(s) { if (s !== scale) { scale = s; cache = new Map(); } },
  };
}

/** Sličica za gumbe (data URL), `kind` je 'unit' ali 'tower'. */
const icons = new Map(); let iconSp = null;
const slikane = new Map(); let sSlikami = false;       // ikone iz slik; dokler jih ni ali je izbrana klasična grafika, velja klasična sličica
export function icon(kind, id, side = 0) {
  const key = kind + id + side;
  if (sSlikami && slikane.has(key)) return slikane.get(key);
  if (!icons.has(key)) {
    if (!iconSp) { iconSp = createSprites(); iconSp.setScale(3.2); }
    const e = kind === 'unit' ? iconSp.unit(id, side, 'mir', 0) : iconSp.tower(id, side, 0);
    icons.set(key, crop(e.img).toDataURL());
  }
  return icons.get(key);
}
export const imaSlike = () => sSlikami;
export const ikoneIzSlik = (da) => { sSlikami = da; };
/** Ikono gumba nariše iz istih slik kot lik: risba(c) riše v okvir box v enotah lika. */
export function naslikajIkono(kind, id, side, box, risba) {
  const key = kind + id + side; if (slikane.has(key)) return;
  if (!iconSp) { iconSp = createSprites(); iconSp.setScale(3.2); }
  slikane.set(key, crop(iconSp.risba(null, box, risba).img).toDataURL());
}
function crop(cv) {
  const { width: W, height: H } = cv, d = cv.getContext('2d').getImageData(0, 0, W, H).data; let a = W, b = H, e = 0, f = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
  const o = document.createElement('canvas'); o.width = Math.max(1, e - a + 1); o.height = Math.max(1, f - b + 1); o.getContext('2d').drawImage(cv, -a, -b); return o;
}
