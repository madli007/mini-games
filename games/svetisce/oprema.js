/* =====================================================================
   POT V SVETIŠČE — oprema iz trgovine (samo videz; hitbox in hitrost sta enaka): oblačilo, pokrivalo, paleta zaslona in
   sled skoka. Ključi = value.key v shared/cosmetics.js (igra 'svetisce'). Tudi 2D predogled za trgovino.
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { sprite, rect, px, hashN } from '../../shared/retro/gfx.js';
import { gameItemOf } from '../../shared/cosmetics.js';
import { HEROES } from './sprites.js';

export const SLOTS = ['oblacilo', 'pokrivalo', 'zaslon', 'sled'];

/** Oblačila: t majica, b pas, l hlače, f čevlji. */
export const OBLACILA = {
  puscava: { t: C.yellow, b: C.brown, l: C.orange, f: C.brown },
  mocvirje: { t: C.lgreen, b: C.brown, l: C.green, f: C.dgrey },
  opeka: { t: C.red, b: C.yellow, l: C.brown, f: C.black },
  polnoc: { t: C.purple, b: C.cyan, l: C.blue, f: C.black },
  megla: { t: C.white, b: C.cyan, l: C.lgrey, f: C.grey },
  zlato: { t: C.yellow, b: C.white, l: C.yellow, f: C.orange },
};

/** Pokrivala: vrstice širine 16 (stolpci kot pri junaku), dy = zamik prve vrstice od vrha glave. */
const OBRAZ = ['.....kkkkkk.....', '....kmmmmmmk....', '....kmymmymk....', '....kmmmmmmk....', '....kmkkkkmk....', '.....kmmmmk.....', '......kkkk......'];
export const POKRIVALA = {
  slamnik: { dy: -2, rows: ['.....yyyyyy.....', '.....rrrrrr.....', '..yyyyyyyyyyyy..'], map: { y: C.yellow, r: C.red } },
  celada: { dy: -3, rows: ['......wwww......', '....wwwwwwww....', '....wwwwwwww....', '...gggggggggg...'], map: { w: C.white, g: C.lgrey } },
  lonec: { dy: -4, rows: ['....ssssssss....', '....sgggggggooo.', '....sggggggg....', '....sggggggg....', '....dddddddd....'], map: { s: C.lgrey, g: C.grey, d: C.dgrey, o: C.orange } },
  svetilka: { dy: -2, rows: ['.....dddddd.....', '....ddddddyyw...', '....ddddddyyw...'], map: { d: C.red, y: C.yellow, w: C.white } },
  listje: { dy: -3, rows: ['...l..l..l..l...', '....lgglggll....', '.....gggggg.....', '....g.gggg.g....'], map: { l: C.lgreen, g: C.green } },
  lesena: { dy: 0, rows: OBRAZ, map: { k: C.brown, m: C.orange, y: C.white } },
  zlata: { dy: -1, rows: ['...k..kkkk..k...', ...OBRAZ], map: { k: C.orange, m: C.yellow, y: C.black } },
  kamnita: { dy: -1, rows: ['....kkkkkkkk....', ...OBRAZ], map: { k: C.dgrey, m: C.lgrey, y: C.red } },
};

/** Palete zaslona: slika postane sivinska in se pomnoži z barvo. */
export const ZASLONI = { sivi: '#ffffff', zeleni: '#6dff8a', jantar: '#ffb84a', led: '#9fd4ff', skrlat: '#ff8fa0' };

export const SLEDI = ['prah', 'listje', 'iskre', 'duh', 'mavrica'];

const own = (o, k) => (k && Object.hasOwn(o, k) ? k : null);
/** Oprema iz `equipped` → { oblacilo, pokrivalo, zaslon, sled } s ključi (null = privzeto; neznan ključ = null). */
export function opremaIz(equipped) {
  const k = slot => gameItemOf(equipped, 'svetisce', slot)?.value?.key;
  return { oblacilo: own(OBLACILA, k('oblacilo')), pokrivalo: own(POKRIVALA, k('pokrivalo')), zaslon: own(ZASLONI, k('zaslon')), sled: SLEDI.includes(k('sled')) ? k('sled') : null };
}

/** Junak z oblačilom in pokrivalom; (x, y) = zgornji levi kot sličice 16×21. */
export function drawBody(ctx, hero, frame, x, y, { flip = false, flipV = false, gear = null } = {}) {
  const id = HEROES[hero] ? hero : 'a', def = HEROES[id], col = gear?.oblacilo, hat = gear?.pokrivalo && POKRIVALA[gear.pokrivalo];
  ctx.drawImage(sprite(`hero-${id}-${col || ''}-${frame}`, def.frames[frame], col ? { ...def.map, ...OBLACILA[col] } : def.map, flip, flipV), x, y);
  if (!hat) return;
  const top = (frame === 'duck' ? 10 : 0) + hat.dy;
  ctx.drawImage(sprite('hat-' + gear.pokrivalo, hat.rows, hat.map, flip, flipV), x, flipV ? y + 21 - top - hat.rows.length : y + top);
}

const RAINBOW = [C.red, C.orange, C.yellow, C.green, C.lblue, C.purple];
/** Ena točka sledi: (x, y) = noge na zaslonu, a = starost 0..1, n = zaporedna številka točke. */
function trailDot(ctx, kind, x, y, a, n) {
  if (kind === 'prah') { const r = a < 0.4 ? 3 : 2; if (a < 0.8 || n % 2) rect(ctx, a < 0.5 ? C.lgrey : C.grey, x - 1, y - 2 - a * 4, r, r); }
  else if (kind === 'listje') { rect(ctx, n % 2 ? C.lgreen : C.green, x + Math.sin(n + a * 6) * 4, y - 6 + a * 12, 3, 2); px(ctx, C.brown, x + Math.sin(n + a * 6) * 4 + 3, y - 6 + a * 12); }
  else if (kind === 'iskre') { const dx = (hashN(n) - 0.5) * 10; px(ctx, a < 0.5 ? C.white : C.yellow, x + dx, y - 4 + a * 10); rect(ctx, a < 0.4 ? C.yellow : C.orange, x - dx, y - 8 + a * 8, 2, 2); }
  else if (kind === 'mavrica') RAINBOW.forEach((c, i) => { if (a < 0.7 || (n + i) & 1) rect(ctx, c, x - 2, y - 14 + i * 2, 4, 2); });
}

const LIFE = 26;
let trail = [], trailPlan = null, trailT = -1;
/** Sled skoka: zapomni si točke v zraku (samo izris, simulacija je ne pozna) in jih nariše za junakom. */
export function drawTrail(ctx, s, gear, body) {
  const kind = gear?.sled, h = s.hero;
  if (!kind) return;
  if (trailPlan !== s.plan || s.t < trailT) { trail = []; trailPlan = s.plan; }
  if (s.t !== trailT && s.status === 'play' && h.air && !h.hang && s.t % 2 === 0) trail.push({ x: h.x, y: h.y, t: s.t, face: h.face });
  trailT = s.t;
  trail = trail.filter(p => s.t - p.t < LIFE);
  trail.forEach(p => {
    const a = (s.t - p.t) / LIFE, n = p.t >> 1;
    if (kind === 'duh') { if (n % 4 === 0) { ctx.globalAlpha = 0.45 * (1 - a); body(p); ctx.globalAlpha = 1; } } else trailDot(ctx, kind, p.x - s.cam, p.y, a, n);
  });
}

/** Paleta zaslona čez celo platno. */
export function tint(ctx, key, w = 320, h = 200) {
  if (!key) return;
  ctx.save();
  ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = ZASLONI[key]; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Nariši predmet na canvas v trgovini (razmerje 5 : 3): prizor 100×60 slikovnih točk, povečan brez glajenja. */
export function predogled(canvas, it) {
  const cv = document.createElement('canvas'); cv.width = 100; cv.height = 60;
  const g = cv.getContext('2d'), key = it.value.key;
  rect(g, C.blue, 0, 0, 100, 14); rect(g, C.lblue, 0, 14, 100, 12); rect(g, C.cyan, 0, 26, 100, 22);
  for (let i = 0; i < 6; i++) rect(g, i % 2 ? C.grey : C.lgrey, 58 + i * 4, 48 - (i + 1) * 5, 40 - i * 7, 5);
  rect(g, C.lgreen, 0, 48, 100, 1); rect(g, C.green, 0, 49, 100, 2); rect(g, C.brown, 0, 51, 100, 9);
  const gear = { [it.slot]: key };
  if (it.slot === 'sled') {
    for (let i = 0; i < 14; i++) {
      const x = 14 + i * 3.4, y = 48 - 26 * Math.sin(Math.PI * i / 18), a = 1 - i / 14;
      if (key === 'duh') { if (i % 4 === 1) { g.globalAlpha = 0.5 * (1 - a); drawBody(g, 'a', 'jump', Math.round(x) - 8, Math.round(y) - 21); g.globalAlpha = 1; } } else trailDot(g, key, x, y, a, i);
    }
    drawBody(g, 'a', 'jump', 54, 8);
  } else if (it.slot === 'zaslon') { drawBody(g, 'a', 'walk1', 22, 27); tint(g, key, 100, 60); }
  else {
    // junak v dvojni velikosti
    const b = document.createElement('canvas'); b.width = 16; b.height = 26;
    drawBody(b.getContext('2d'), 'a', 'stand', 0, 5, { gear });
    g.imageSmoothingEnabled = false; g.drawImage(b, 24, -1, 32, 52);
  }
  const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(cv, 0, 0, canvas.width, canvas.height);
}
