/* =====================================================================
   JAMAR — ploščice 16 × 16 in plasti ozadja (paralaksa), narisane v kodi po svetovih (brskalnik).
   tileCanvas(tema, vrsta, maska praznih sosedov, različica) · drawBackdrop(ctx, bg, camX, camY, refY, f)
   createChunks(L) → predizrisani kosi 256 × 256 (ob spremembi mreže se prerišejo le spremenjeni).
   ===================================================================== */
import { P, R } from './palette.js';
import { Px } from './sprites.js';
import { LEGEND, SOLID, SLOPES, CODE, flagsAt } from './engine/tiles.js';

const hash = (x, y = 0) => { let n = (x | 0) * 374761393 + (y | 0) * 668265263; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const THEMES = {
  gozd: { body: P.hair, dark: P.woodD, light: P.hairL, stone: P.stone, top: [P.greenL, P.green, P.greenD], back: '#2a1a1c', backL: '#3a2422' },
  jama: { body: P.stoneD, dark: P.shade, light: '#6a6a78', stone: P.stone, top: [P.stoneL, P.stone, P.stoneD] },
  kristal: { body: P.purpleD, dark: '#2a1a40', light: '#5c3c78', stone: P.purple, top: [P.pink, P.purple, P.purpleD] },
  led: { body: '#48607c', dark: '#304460', light: '#6484a0', stone: P.sky, top: [P.white, '#e0f0f4', P.skyL] },
  vulkan: { body: '#3c2c34', dark: P.ink, light: '#5c444c', stone: P.redD, top: ['#9c8484', '#6c5458', P.shade] },
  brlog: { body: '#443040', dark: '#281c2c', light: '#604458', stone: P.cream, top: ['#b89078', '#886458', '#58404c'] },
};
export const themeOf = L => (L.bg === 'kristal' ? 'kristal' : L.world === 1 ? 'gozd' : ['jama', 'led', 'vulkan', 'brlog'][L.world - 2] || 'jama');
/** Klanec za znak ploščice (ali null). */
const SLOPE_AT = c => SLOPES[CODE[c]];

function vine(p) {
  for (let y = 0; y < 16; y++) { const x = 7 + Math.round(Math.sin((y * Math.PI) / 8) * 1.4); p.set(x, y, P.greenD).set(x + 1, y, P.green).set(x + 2, y, P.greenL); }
  p.ell(4, 4, 2, 1.4, R.green); p.ell(12, 11, 2, 1.4, R.green);
}
const cache = new Map();
/** vrsta = znak legende ali 'back' / 'backL'; m: 1 gor, 2 dol, 4 levo, 8 desno (sosed je prazen); v = različica 0–7. */
export function tileCanvas(theme, kind, m = 0, v = 0) {
  const id = `${theme}|${kind}|${m}|${v}`;
  let cv = cache.get(id);
  if (cv) return cv;
  const t = THEMES[theme], p = new Px(16, 16), h = i => hash(i * 7 + v * 131, kind.charCodeAt(0));
  const edges = () => {
    if (m & 4) for (let y = 0; y < 16; y++) { p.set(0, y, P.ink).set(1, y, t.light); if (h(y + 40) > 0.6) p.set(2, y, t.light); }
    if (m & 8) for (let y = 0; y < 16; y++) { p.set(15, y, P.ink).set(14, y, t.dark); if (h(y + 70) > 0.5) p.set(13, y, t.dark); }
    if (m & 2) for (let x = 0; x < 16; x++) { p.set(x, 15, P.ink).set(x, 14, t.dark); if (h(x + 90) > 0.5) p.set(x, 13, t.dark); }
  };
  if (kind === '#' || kind === 'f' || kind === 'u') {
    p.rect(0, 0, 16, 16, t.body);
    for (let i = 0; i < 9; i++) p.set(h(i) * 15, h(i + 20) * 15, i & 1 ? t.dark : t.light);
    if (v % 4 === 1) p.ell(4 + h(3) * 7, 5 + h(4) * 6, 2.6, 2, [t.dark, t.stone, t.light]);
    if (v % 4 === 2) p.line(3, 11, 7, 12, t.dark).line(9, 5, 12, 4, t.dark);
    if (theme !== 'gozd') { p.line(0, 15, 5 + h(5) * 8, 15, t.dark).line(h(6) * 10, 8, h(6) * 10 + 4, 8, t.dark); if (v % 4 === 3) p.line(8, 2, 8, 7, t.dark); }
    if (kind === 'f') p.line(3, 3, 6, 6, t.light).line(6, 6, 5, 10, t.light).line(11, 9, 13, 13, t.light);   // rahlo drugačna
    edges();
    if (m & 1) {
      const [a, b, c] = kind === 'u' ? [P.woodL, t.light, t.dark] : t.top;      // u = tla pod površjem (brez trave)
      p.rect(0, 0, 16, 4, b).rect(0, 0, 16, 1, a);
      for (let x = 0; x < 16; x++) { const d = 4 + Math.floor(h(x + 11) * 3); for (let y = 4; y < d; y++) p.set(x, y, b); p.set(x, d, c); if (h(x + 50) > 0.6) p.set(x, 1, a); if (h(x + 60) > 0.72) p.set(x, 2, c); }
      if (m & 4) p.set(0, 0, P.ink);
      if (m & 8) p.set(15, 0, P.ink);
    }
  } else if (kind === 'i' || kind === '-') {
    // led: trden (poln) ali tanek (prosojna skorja s črtami)
    if (kind === 'i') { p.rect(0, 0, 16, 16, P.sky); for (let i = 0; i < 5; i++) { const x = h(i) * 12, y = 4 + h(i + 9) * 9; p.line(x, y + 3, x + 3, y, P.skyL); } p.line(h(3) * 10, 14, h(3) * 10 + 5, 9, P.blue); edges(); } else { p.rect(0, 0, 16, 8, P.sky).rect(0, 7, 16, 1, P.blue); p.line(3 + h(1) * 4, 2, 6 + h(1) * 4, 6, P.blue).line(11, 1, 9, 5, P.blue); }
    if (m & 1 || kind === '-') { p.rect(0, 0, 16, 3, P.skyL).rect(0, 0, 16, 1, P.white); p.rect(2 + h(6) * 8, 1, 4, 1, P.white); }
  } else if (SLOPE_AT(kind[0])) {
    // klanec: telo pod črto, površje kot pri tleh; pripona i = leden
    const at = SLOPE_AT(kind[0]).at, ice = kind[1] === 'i', top = ice ? [P.white, P.skyL, P.sky] : t.top, body = ice ? P.sky : t.body;
    for (let x = 0; x < 16; x++) { const y0 = 16 - Math.round(at(x * 64 + 32) / 64); for (let y = Math.max(0, y0); y < 16; y++) { const q = y - y0; p.set(x, y, q === 0 ? top[0] : q < 4 ? top[1] : q === 4 ? top[2] : h(x * 16 + y) > 0.9 ? t.light : body); } }
  } else if (kind === '%') {
    p.rect(0, 0, 16, 16, P.stone).line(0, 7, 15, 7, P.stoneD).line(0, 15, 15, 15, P.stoneD).line(v & 1 ? 4 : 11, 0, v & 1 ? 4 : 11, 7, P.stoneD).line(v & 1 ? 12 : 5, 8, v & 1 ? 12 : 5, 15, P.stoneD).line(0, 0, 15, 0, P.stoneL);
    edges();
  } else if (kind === 'L') {
    p.rect(0, 0, 16, 16, P.hair);
    for (let x = 1; x < 16; x += 4) { const k = hash(x, 5) * 3; for (let y = 0; y < 16; y++) { const q = x + Math.round(Math.sin(((y + k * 4) * Math.PI) / 8)); p.set(q, y, P.woodD).set(q + 1, y, P.hairL); } }
    if (v === 3) { p.ell(8, 8, 4, 5, P.woodD); p.ell(8, 8, 2, 3, P.ink); }
    edges();
    if (m & 1) { p.rect(0, 0, 16, 3, P.green).rect(0, 0, 16, 1, P.greenL); for (let x = 0; x < 16; x += 3) p.line(x, 3, x, 3 + h(x) * 4, P.greenD); }
  } else if (kind === '=' || kind === 'Y') {
    const r = theme === 'gozd' ? R.hair : theme === 'kristal' ? R.purple : theme === 'led' ? [P.blue, P.sky, P.white] : theme === 'vulkan' ? R.stone : R.wood;
    p.rect(0, 0, 16, 7, P.ink).rect(0, 1, 16, 5, r[1]).rect(0, 1, 16, 1, r[2]).rect(0, 5, 16, 1, r[0]);
    for (let i = 0; i < 3; i++) { const x = h(i) * 12; p.line(x, 3, x + 3, 3, r[0]); }
    if (theme === 'gozd') { for (let x = 0; x < 16; x++) if (h(x + 9) > 0.45) p.set(x, 0, h(x) > 0.5 ? P.greenL : P.green).set(x, 1, P.green); if (v % 3 === 0) p.ell(5 + h(2) * 7, 8, 3, 2, R.green); }
    if (m & 4) p.rect(0, 0, 1, 7, P.ink);
    if (m & 8) p.rect(15, 0, 1, 7, P.ink);
    if (kind === 'Y') vine(p);
  } else if (kind === '|') vine(p);
  else if (kind === 'H') p.rect(3, 0, 2, 16, P.wood).rect(11, 0, 2, 16, P.wood).rect(3, 3, 10, 2, P.woodL).rect(3, 11, 10, 2, P.woodL);
  else if (kind === '^') {
    for (const x of [2, 7, 12]) { p.poly([[x - 3, 16], [x, 5 + (x % 3)], [x + 3, 16]], P.stone); p.line(x, 6 + (x % 3), x - 2, 15, P.white).line(x + 1, 7 + (x % 3), x + 3, 15, P.stoneD); }
    p.rect(0, 15, 16, 1, P.redD);
  } else if (kind === '@') {
    p.rect(0, 0, 16, 16, P.stone); p.ell(8, 8, 7.4, 7.4, R.stone);
    p.line(3, 4, 7, 7, P.ink).line(7, 7, 6, 12, P.ink).line(7, 7, 12, 5, P.ink).line(10, 10, 13, 13, P.stoneD);
    if (m & 4) p.rect(0, 0, 1, 16, P.ink);
    if (m & 8) p.rect(15, 0, 1, 16, P.ink);
  } else if (kind === 'backL') {
    p.rect(0, 0, 16, 16, '#2c1614');
    for (let x = 2; x < 16; x += 5) p.line(x, 0, x, 15, '#3c2018');
    if (v === 2) p.ell(8, 8, 3, 4, '#3c2018');
  } else if (kind === 'back') {
    p.rect(0, 0, 16, 16, t.back || P.ink);
    for (let i = 0; i < 4; i++) p.rect(h(i) * 13, h(i + 9) * 14, 3, 1, t.backL || P.shade);
    if (v === 2) p.ell(8, 8, 3, 2, t.backL || P.shade);
  }
  cv = p.canvas();
  cache.set(id, cv);
  return cv;
}

/* ------------------------------------------------------------ kosi nivoja */
const CS = 16;                     // ploščic na kos
const OPEN = new Set(['.', '=', '|', 'H', 'Y', '^', '~', 'X', 's', 'w', '&']);
/** Prazno pod površjem dobi temno zadnjo steno (gozd): trdno nad seboj ali trdno blizu na obeh straneh. */
function underMap(g) {
  const u = new Uint8Array(g.w * g.h), ch = (x, y) => LEGEND[g.d[y * g.w + x]].ch;
  const hard = (x, y) => x >= 0 && x < g.w && ((flagsAt(g, x, y) & SOLID && ch(x, y) !== 'X') || ch(x, y) === 'f');
  for (let x = 0; x < g.w; x++) { let a = false; for (let y = 0; y < g.h; y++) if (hard(x, y)) a = true; else if (a) u[y * g.w + x] = 1; }
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (u[y * g.w + x]) continue;
    let l = 0, r = 0;
    for (let i = 1; i <= 5; i++) { if (hard(x - i, y)) l = 1; if (hard(x + i, y)) r = 1; }
    if (l && r) u[y * g.w + x] = 1;
  }
  return u;
}
export function createChunks(L) {
  const theme = themeOf(L), w = L.grid.w, h = L.grid.h, list = new Map(), under = theme === 'gozd' ? underMap(L.grid) : null, trunk = L.bg === 'krosnja';
  let grid = L.grid;
  const chAt = (x, y) => (x < 0 || x >= w || y >= h ? '#' : y < 0 ? '.' : LEGEND[grid.d[y * w + x]].ch);
  const draw = (cx, cy) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = CS * 16;
    const g = cv.getContext('2d');
    for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) {
      const x = cx * CS + i, y = cy * CS + j;
      if (x >= w || y >= h) continue;
      const c = chAt(x, y), v = Math.floor(hash(x, y) * 8);
      if (under?.[y * w + x] && (OPEN.has(c) || c === 'f')) g.drawImage(tileCanvas(theme, trunk ? 'backL' : 'back', 0, v), i * 16, j * 16);
      if (c === '.' || c === '~' || c === 'X' || c === 'f' || c === 's' || c === 'w' || c === '&') continue;
      if (SLOPE_AT(c)) { g.drawImage(tileCanvas(theme, chAt(x, y + 1) === 'i' ? c + 'i' : c, 0, v), i * 16, j * 16); continue; }
      const e = (dx, dy, b) => (OPEN.has(chAt(x + dx, y + dy)) ? b : 0);
      const m = c === '=' || c === 'Y' ? (chAt(x - 1, y) === '.' ? 4 : 0) | (chAt(x + 1, y) === '.' ? 8 : 0) : c === '^' || c === '|' ? 0 : e(0, -1, 1) | e(0, 1, 2) | e(-1, 0, 4) | e(1, 0, 8);
      g.drawImage(tileCanvas(theme, c === '#' && y > 0 && under?.[(y - 1) * w + x] && !trunk ? 'u' : c, m, v), i * 16, j * 16);
    }
    return cv;
  };
  const same = (a, b, cx, cy) => {
    for (let y = Math.max(0, cy * CS - 1); y < Math.min(h, cy * CS + CS + 1); y++) for (let x = Math.max(0, cx * CS - 1); x < Math.min(w, cx * CS + CS + 1); x++) if (a.d[y * w + x] !== b.d[y * w + x]) return false;
    return true;
  };
  return {
    theme,
    draw(ctx, g, camX, camY, vw, vh) {
      if (g !== grid) { const old = grid; grid = g; for (const k of [...list.keys()]) if (!same(old, g, k % 1000, (k / 1000) | 0)) list.delete(k); }
      for (let cy = Math.floor(camY / 256); cy * 256 < camY + vh; cy++) for (let cx = Math.floor(camX / 256); cx * 256 < camX + vw; cx++) {
        if (cx < 0 || cy < 0 || cx * CS >= w || cy * CS >= h) continue;
        const k = cy * 1000 + cx;
        let cv = list.get(k);
        if (!cv) { if (list.size > 24) list.delete(list.keys().next().value); cv = draw(cx, cy); list.set(k, cv); }
        ctx.drawImage(cv, cx * 256 - camX, cy * 256 - camY);
      }
    },
  };
}

/* ------------------------------------------------------------ ozadja */
const LW = 512;                    // širina plasti; vzorec se brezšivno ponavlja
function layer(h, f) { const cv = document.createElement('canvas'); cv.width = LW; cv.height = h; f(cv.getContext('2d')); return cv; }
const bar = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const wrap = (g, c, x, y, w, h) => { for (const o of [0, LW, -LW]) bar(g, c, x + o, y, w, h); };
const ridge = (seed, amp, x) => { let y = 0; for (const [k, a] of [[1, 0.5], [2, 0.3], [5, 0.16], [11, 0.1]]) y += Math.sin((x / LW) * Math.PI * 2 * k + seed * k) * a; return y * amp; };
const blob = (g, c, x, y, r) => { r = Math.round(r); for (let d = -r; d <= r; d++) { const w = Math.floor(Math.sqrt(r * r - d * d + r * 0.6)); wrap(g, c, x - w, y + d, w * 2 + 1, 1); } };

function mountains(h, base, amp, cols, seed, snow) {
  return layer(h, g => {
    for (let x = 0; x < LW; x += 2) {
      const y = Math.round(base - Math.abs(ridge(seed, amp, x)) * 1.5);
      bar(g, cols[1], x, y, 2, h - y); bar(g, cols[2], x, y, 2, 2);
      if (snow && y < base - amp * 0.75) bar(g, P.white, x, y, 2, 4 + ((x >> 1) & 3));
      if ((x >> 2) % 3 === 0) bar(g, cols[0], x, y + 8 + ((x * 7) % 11), 2, 10);
    }
  });
}
function trees(h, cols, seed, n, size, pine) {
  return layer(h, g => {
    for (let i = 0; i < n; i++) {
      const x = ((i + hash(i, seed) * 0.7) / n) * LW, s = size * (0.7 + hash(i, seed + 1) * 0.6), y = h - 20 - hash(i, seed + 2) * 14;
      wrap(g, cols[0], x - s * 0.08, y - s * 0.7, Math.max(2, s * 0.16), h);
      if (pine) {
        for (let k = 0; k < 5; k++) { const w = s * (0.2 + k * 0.13), l = s * 0.26; for (let q = 0; q < l; q++) wrap(g, q < 2 ? cols[2] : cols[1], x - (w * q) / l, y - s * 1.6 + k * s * 0.2 + q, (2 * w * q) / l, 1); }
      } else {
        blob(g, cols[0], x, y - s * 0.75, s * 0.46); blob(g, cols[1], x - s * 0.1, y - s * 0.86, s * 0.4); blob(g, cols[2], x - s * 0.18, y - s, s * 0.2); blob(g, cols[1], x + s * 0.3, y - s * 0.6, s * 0.26);
      }
    }
    for (let x = 0; x < LW; x += 2) bar(g, cols[1], x, h - 14 - Math.abs(ridge(seed, 7, x)), 2, 40);
  });
}
/** Jama: stalaktiti zgoraj, stalagmiti spodaj, neobvezno kristali. */
function rocks(h, cols, seed, crystals) {
  return layer(h, g => {
    for (let x = 0; x < LW; x += 2) {
      const a = 14 + Math.abs(ridge(seed, 24, x)), b = 18 + Math.abs(ridge(seed + 3, 26, x));
      bar(g, cols[1], x, 0, 2, a); bar(g, cols[0], x, a - 2, 2, 2); bar(g, cols[1], x, h - b, 2, b); bar(g, cols[2], x, h - b, 2, 2);
    }
    for (let i = 0; i < 16; i++) {
      const x = hash(i, seed) * LW, up = i & 1, l = 26 + hash(i, seed + 5) * 60, w = 5 + hash(i, seed + 6) * 9;
      for (let q = 0; q < l; q++) { const ww = w * (1 - q / l), y = up ? h - 22 - q : 12 + q; wrap(g, cols[1], x - ww, y, ww * 2, 1); wrap(g, cols[2], x - ww, y, 1, 1); wrap(g, cols[0], x + ww - 2, y, 2, 1); }
    }
    if (crystals) for (let i = 0; i < 14; i++) {
      const x = hash(i, seed + 9) * LW, y = h - 26 - hash(i, seed + 8) * 70, l = 10 + hash(i, 4) * 14;
      for (let q = 0; q < l; q++) { const ww = Math.min(4, (l - q) * 0.6); wrap(g, i % 3 ? P.purple : P.teal, x - ww, y - q, ww * 2, 1); wrap(g, i % 3 ? P.pink : P.skyL, x - ww, y - q, 1, 1); }
    }
  });
}
const sky = (list, sun) => layer(200, g => { let y = 0; for (const [c, h] of list) { bar(g, c, 0, y, LW, h); y += h; } if (sun) blob(g, ...sun); });
const clouds = () => layer(70, g => {
  for (let i = 0; i < 9; i++) { const x = hash(i, 71) * LW, y = 16 + hash(i, 72) * 40; blob(g, P.skyL, x, y, 6); blob(g, P.skyL, x + 8, y + 1, 5); blob(g, P.white, x - 1, y - 2, 5); blob(g, P.white, x + 8, y - 1, 4); wrap(g, P.skyL, x - 9, y + 4, 26, 2); }
});

const FAR = ['#7898c8', '#88a8d0', '#a0c0dc'], MID = ['#2c6858', '#3c7c5c', '#58986c'], NEAR = [P.greenK, '#1c5434', '#2c6c3c'];
/** Ognjenik v daljavi: stožec z žarečim kraterjem in curki lave. */
function volcano(h, base, cols, x0, glow = true) {
  return layer(h, g => {
    for (let q = 0; q < h - 20; q++) { const w = 16 + q * 1.15 + Math.sin(q / 7) * 3; wrap(g, cols[1], x0 - w, 20 + q, w * 2, 1); wrap(g, cols[2], x0 - w, 20 + q, 3, 1); wrap(g, cols[0], x0 + w * 0.3, 20 + q, w * 0.7, 1); }
    if (glow) { wrap(g, P.orange, x0 - 15, 18, 30, 3); wrap(g, P.yellow, x0 - 10, 18, 20, 1); for (const [o, l] of [[-8, 46], [3, 70], [11, 34]]) for (let q = 0; q < l; q++) wrap(g, q & 4 ? P.orange : P.red, x0 + o + Math.sin(q / 6) * 2 + q * o * 0.02, 20 + q, 2, 1); }
    for (let x = 0; x < LW; x += 2) bar(g, cols[1], x, base - Math.abs(ridge(3, 14, x)), 2, h);
  });
}
/** Dimni oblaki. */
const smoke = (c1, c2) => layer(80, g => { for (let i = 0; i < 11; i++) { const x = hash(i, 91) * LW, y = 16 + hash(i, 92) * 44, q = 6 + hash(i, 93) * 8; blob(g, c1, x, y, q); blob(g, c1, x + q, y + 3, q * 0.8); blob(g, c2, x - 2, y - 3, q * 0.6); } });
/** Kosti velikih živali (brlog). */
const bones = (h, c, d) => layer(h, g => { for (let i = 0; i < 5; i++) { const x = (i + 0.3) * (LW / 5), y = h - 26; for (let k = 0; k < 6; k++) for (let q = 0; q < 34 - Math.abs(k - 2.5) * 6; q++) wrap(g, q & 8 ? d : c, x + k * 9 + Math.sin(q / 12) * 7, y - q, 3, 1); wrap(g, c, x - 6, y, 62, 4); } for (let x = 0; x < LW; x += 2) bar(g, d, x, h - 22 - Math.abs(ridge(5, 6, x)), 2, 30); });

const still = cv => ({ cv, fx: 0, fy: 0, y: 0 });
const BG = {
  gozd: () => [still(sky([['#4c94d8', 24], [P.sky, 40], ['#88ccec', 36], [P.skyL, 36], ['#d8f0e8', 64]], [P.white, 250, 36, 13])), { cv: clouds(), fx: 0.08, fy: 0.02, y: 6, drift: 0.05 }, { cv: mountains(140, 60, 34, FAR, 2, true), fx: 0.14, fy: 0.06, y: 56 }, { cv: trees(120, MID, 5, 15, 40, true), fx: 0.3, fy: 0.12, y: 58 }, { cv: trees(150, NEAR, 9, 9, 64, false), fx: 0.52, fy: 0.22, y: 36, fill: '#1c5434' }],
  reka: () => [still(sky([['#f08858', 26], ['#f0a868', 34], ['#f8c888', 40], ['#f8e0b0', 100]], [P.yellow, 190, 70, 16])), { cv: mountains(150, 70, 44, ['#a06878', '#b87c84', '#d09c98'], 7, true), fx: 0.12, fy: 0.05, y: 44 }, { cv: trees(120, ['#5c4458', '#70505c', '#906868'], 3, 17, 34, true), fx: 0.28, fy: 0.12, y: 58 }, { cv: trees(140, ['#2c3444', '#34484c', '#4c6858'], 13, 8, 60, false), fx: 0.5, fy: 0.2, y: 44, fill: '#34484c' }],
  krosnja: () => [still(sky([[P.blue, 30], ['#4c94d8', 40], [P.sky, 50], [P.skyL, 80]])), { cv: clouds(), fx: 0.1, fy: 0.03, y: 20, drift: 0.07 }, { cv: mountains(120, 60, 30, FAR, 4, true), fx: 0.12, fy: 0.03, y: 60 }, { cv: trees(170, MID, 21, 10, 70, false), fx: 0.3, fy: 0.07, y: 24, fill: '#3c7c5c' }],
  pecina: () => [still(sky([['#2c1c20', 60], ['#3c2828', 80], ['#4c3030', 60]])), { cv: rocks(200, ['#2c1c20', '#4c3430', '#684840'], 5), fx: 0.2, fy: 0, y: 0 }],
  jama: () => [still(sky([['#140e1c', 70], ['#1c1428', 60], ['#241a30', 70]])), { cv: rocks(220, ['#1c1628', '#2a2238', '#3a3048'], 2), fx: 0.14, fy: 0.04, y: -6 }, { cv: rocks(240, ['#281f34', '#383048', '#504860'], 8), fx: 0.34, fy: 0.1, y: -10 }],
  slap: () => [still(sky([['#0c1828', 70], ['#102438', 60], ['#183448', 70]])), { cv: rocks(220, ['#102030', '#1c3448', '#2c4c60'], 4), fx: 0.14, fy: 0.04, y: -6 }, { cv: rocks(240, ['#182c40', '#284458', '#406478'], 11), fx: 0.34, fy: 0.1, y: -10 }],
  kristal: () => [still(sky([['#180c28', 70], ['#241038', 60], ['#301848', 70]])), { cv: rocks(220, ['#20103a', '#30184c', '#482868'], 6, true), fx: 0.14, fy: 0.04, y: -6 }, { cv: rocks(240, ['#2c1648', '#40245c', '#5c3880'], 13, true), fx: 0.34, fy: 0.1, y: -10 }],
  sneg: () => [still(sky([['#7c9cc8', 30], ['#98b8d8', 40], ['#b8d0e4', 50], ['#e0e8ec', 80]], [P.white, 90, 40, 12])), { cv: clouds(), fx: 0.08, fy: 0.02, y: 8, drift: 0.06 }, { cv: mountains(150, 74, 50, ['#8098b8', '#98b0c8', '#b0c8d8'], 5, true), fx: 0.14, fy: 0.06, y: 46 }, { cv: trees(120, ['#506c80', '#6c8c98', '#c8dce4'], 5, 15, 40, true), fx: 0.3, fy: 0.12, y: 58 }, { cv: trees(150, ['#2c4454', '#3c5c68', '#a8c8d4'], 9, 11, 58, true), fx: 0.52, fy: 0.22, y: 40, fill: '#3c5c68' }],
  jezero: () => [still(sky([['#24386c', 30], ['#3c5c94', 40], ['#6888b4', 50], ['#a8b8cc', 80]], [P.cream, 220, 44, 14])), { cv: mountains(160, 84, 60, ['#4c6490', '#6080a4', '#7c9cb8'], 3, true), fx: 0.1, fy: 0.05, y: 34 }, { cv: mountains(130, 70, 26, ['#345070', '#44647c', '#5c8094'], 9, true), fx: 0.22, fy: 0.1, y: 60 }, { cv: trees(130, ['#1c3048', '#284458', '#88a8b8'], 4, 12, 46, true), fx: 0.48, fy: 0.2, y: 54, fill: '#284458' }],
  razpoka: () => [still(sky([['#1c3454', 70], ['#244468', 60], ['#305878', 70]])), { cv: rocks(220, ['#284868', '#38648c', '#5080a4'], 4), fx: 0.14, fy: 0.03, y: -6 }, { cv: rocks(240, ['#305478', '#4878a0', '#78a8c8'], 11, true), fx: 0.34, fy: 0.06, y: -10 }],
  vulkan: () => [still(sky([['#2c1c2c', 30], ['#582830', 40], ['#8c3c2c', 50], ['#c86830', 80]])), { cv: smoke('#4c3038', '#684048'), fx: 0.06, fy: 0.02, y: 4, drift: 0.08 }, { cv: volcano(160, 146, ['#2c1c28', '#402830', '#58343c'], 260), fx: 0.1, fy: 0.05, y: 36 }, { cv: mountains(130, 74, 30, ['#281824', '#38222c', '#503038'], 8, false), fx: 0.3, fy: 0.12, y: 62, fill: '#38222c' }],
  nebo: () => [still(sky([['#482838', 40], ['#a04838', 50], ['#e08040', 50], ['#f8b860', 60]], [P.yellow, 130, 92, 18])), { cv: smoke('#884048', '#b05c50'), fx: 0.08, fy: 0.02, y: 10, drift: 0.12 }, { cv: volcano(170, 168, ['#381c28', '#582c34', '#783c3c'], 200), fx: 0.12, fy: 0.05, y: 30 }, { cv: smoke('#6c3440', '#984c48'), fx: 0.3, fy: 0.08, y: 96, drift: 0.3 }],
  osrcje: () => [still(sky([['#1c1018', 70], ['#301820', 60], ['#501c1c', 70]])), { cv: rocks(220, ['#28141c', '#44202c', '#6c2c2c'], 6), fx: 0.14, fy: 0.03, y: -6 }, { cv: rocks(240, ['#301820', '#58282c', '#a04428'], 12), fx: 0.34, fy: 0.06, y: -10 }],
  brlog: () => [still(sky([['#180e1c', 70], ['#241428', 60], ['#341c30', 70]])), { cv: rocks(220, ['#20142c', '#342038', '#503048'], 3), fx: 0.14, fy: 0.04, y: -6 }, { cv: bones(170, '#a89080', '#58404c'), fx: 0.34, fy: 0.1, y: 40, fill: '#58404c' }],
};
const bgCache = new Map();
/** Nariši plasti; refY = navpična lega kamere, ko Jamar stoji na površju (tam so plasti na svojem mestu). */
export function drawBackdrop(ctx, name, camX, camY, refY, f, vw = 320) {
  if (!bgCache.has(name)) bgCache.set(name, (BG[name] || BG.gozd)());
  for (const l of bgCache.get(name)) {
    const x0 = -(Math.round(camX * l.fx + (l.drift || 0) * f) % LW), y = Math.round(l.y + Math.max(-200, Math.min(1200, refY - camY)) * l.fy);
    for (let x = x0 > 0 ? x0 - LW : x0; x < vw; x += LW) ctx.drawImage(l.cv, x, y);
    if (l.fill && y + l.cv.height < 200) { ctx.fillStyle = l.fill; ctx.fillRect(0, y + l.cv.height, vw, 200 - y - l.cv.height); }      // pod plastjo ni vrzeli
  }
}
