/* =====================================================================
   JAMAR — izris mehanik 2. dela: voda, lava, zameti, gejzirji, sveče, ploščadi, pterozaver, Požeruhov lov (brskalnik).
   ===================================================================== */
import { P } from './palette.js';
import { SUB, T } from './engine/physics.js';
import { CODE, codeAt } from './engine/tiles.js';
import { W, H, GEYSER } from './balance.js';
import { put } from './sprites.js';
import { airMax } from './nature.js';
import { drawChase } from './bosses/pozeruh.draw.js';
import './sprites2.js';

const box = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const px = v => v / SUB;

function lavaTop(ctx, x, y, w, f) {
  for (let i = 0; i < w; i += 4) { const q = Math.round(Math.sin((x + i) / 11 + f / 16) * 1.6); box(ctx, x + i, y + q, 4, 2, P.yellow); box(ctx, x + i, y + 2 + q, 4, 3, P.orange); }
}
/** Voda, lava in zameti čez Jamarja (klicano po ploščicah iz foreground). Vrne true, če je ploščica obdelana. */
export function drawFluid(ctx, g, c, x, y, X0, Y0, f) {
  if (c === CODE.w) {
    const up = y === 0 ? 0 : g.d[(y - 1) * g.w + x], top = up !== CODE.w && up !== CODE['-'];
    ctx.globalAlpha = 0.5; box(ctx, X0, Y0 + (top ? 3 : 0), 16, top ? 13 : 16, '#1c5c98'); ctx.globalAlpha = 1;
    if (top) for (let i = 0; i < 16; i += 4) { const h = Math.round(Math.sin((x * 16 + i) / 9 + f / 14) * 1.4); box(ctx, X0 + i, Y0 + 3 + h, 4, 1, P.white); box(ctx, X0 + i, Y0 + 4 + h, 4, 2, P.sky); }
    else if (((x * 5 + y * 3 + (f >> 4)) & 15) === 0) box(ctx, X0 + 4, Y0 + 7, 6, 1, P.sky);
    return true;
  }
  if (c === CODE['&']) {
    const top = y === 0 || g.d[(y - 1) * g.w + x] !== CODE['&'];
    box(ctx, X0, Y0 + (top ? 4 : 0), 16, top ? 12 : 16, P.red);
    const k = (x * 7 + y * 5) & 7; box(ctx, X0 + k, Y0 + 8 + ((f >> 4) + k) % 5, 6, 1, P.orange); if (((x * 3 + y * 11 + (f >> 5)) & 7) === 0) box(ctx, X0 + 9 - k, Y0 + 12, 3, 2, P.yellow);
    if (top) lavaTop(ctx, X0, Y0 + 2, 16, f);
    return true;
  }
  if (c === CODE.s) {
    for (let i = 0; i < 16; i += 2) { const h = 6 + Math.round(Math.sin((x * 16 + i) / 7) * 1.6); box(ctx, X0 + i, Y0 + 16 - h, 2, h, P.white); box(ctx, X0 + i, Y0 + 18 - h, 2, 1, P.skyL); }
    return true;
  }
  return false;
}
/** Dvigajoča se lava (s.lava) čez vse spodaj. */
export function drawRisingLava(ctx, s, cy, f) {
  if (!s.lava) return;
  const y = Math.round(px(s.lava)) - cy;
  if (y > H) return;
  box(ctx, 0, y + 4, W, H - y, P.red);
  for (let i = 0; i < 26; i++) { const a = (i * 53) % W, b = y + 12 + ((i * 37) % 120); if (b < H) box(ctx, a, b + ((f >> 4) + i) % 4, 9, 1, i & 1 ? P.orange : P.yellow); }
  lavaTop(ctx, 0, y + 1, W, f);
  ctx.globalAlpha = 0.14; box(ctx, 0, y - 22, W, 22, P.orange); ctx.globalAlpha = 1;
}
/** Predmeti v s.ob; vrne true, če je predmet 2. dela. */
export function drawNatureObj(ctx, s, o, X, Y, f) {
  const x = X(o.x), y = Y(o.y);
  if (o.k === 'gejzir') {
    put(ctx, 'gejzir', 0, x, y + 1);
    const c = (s.t + o.ph) % o.per;
    if (o.st === 1) for (let i = 0; i < 5; i++) box(ctx, x - 5 + ((i * 7 + f) % 10), y - 4 - ((f * 1.5 + i * 5) % 14), 2, 2, i & 1 ? P.white : P.skyL);
    if (o.st === 2) {
      const h = Math.min(1, (c - GEYSER.warn + 1) / 7, (GEYSER.warn + GEYSER.on - c) / 7) * (o.h / SUB);
      ctx.globalAlpha = 0.8; box(ctx, x - 6, y - h, 12, h, P.skyL); box(ctx, x - 3, y - h, 5, h, P.white); ctx.globalAlpha = 1;
      for (let i = 0; i < 7; i++) box(ctx, x - 9 + ((i * 11 + f * 3) % 18), y - h + ((i * 17 + f * 4) % Math.max(1, h)), 3, 3, P.white);
      box(ctx, x - 10, y - h - 3, 20, 6, P.white);
    }
    return true;
  }
  if (o.k === 'mehurcki') { for (let i = 0; i < 6; i++) { const h = o.h / SUB, q = (f * 0.7 + (i * h) / 6) % h; const r = 2 + (i & 1); box(ctx, x - 6 + ((i * 5) % 12) + Math.sin((f + i * 20) / 12) * 2, y - q, r, r, P.white); } return true; }
  if (o.k === 'sveca') { if (o.st < 3) put(ctx, 'ledsveca', 0, x + (o.st ? (f & 2) - 1 : 0), y + 1); else if (o.c > 780) { ctx.globalAlpha = 0.5; put(ctx, 'ledsveca', 0, x, y + 1 - 12); ctx.globalAlpha = 1; } return true; }
  if (o.k === 'visi') {
    if (o.st === 3 || o.st === 2) return true;
    if (o.st === 0) { const A = s.L.boss?.A, top = A ? A.y0 * 16 + Y(0) : 0; box(ctx, x - 1, top, 2, y - 20 - top, P.greenD); if ((f >> 4) & 1) box(ctx, x - 1, y - 30, 3, 3, P.yellow); }
    put(ctx, 'visi', 0, x, y); return true;
  }
  return o.k === 'dez';
}
/** Ploščadi krhka, tone, sveca. */
export function drawNaturePlat(ctx, a, x, y, w, f, world) {
  if (a.m === 'krhka') {
    if (a.st === 1) x += (f & 2) - 1;
    const c = world === 3 ? [P.white, P.skyL, P.sky, P.blue] : world === 5 ? [P.white, P.cream, P.woodL, P.hair] : ['#c0a090', '#9c8484', '#6c5458', P.shade];
    box(ctx, x, y, w, 8, P.ink); box(ctx, x + 1, y, w - 2, 7, c[2]); box(ctx, x + 1, y, w - 2, 3, c[1]); box(ctx, x + 1, y, w - 2, 1, c[0]);
    for (let i = 6; i < w; i += 11) { box(ctx, x + i, y + 1, 1, 4, c[3]); box(ctx, x + i + 1, y + 4, 2, 1, c[3]); }
    if (a.st === 1) for (let i = 3; i < w; i += 8) box(ctx, x + i, y + 8 + ((f + i) % 8), 2, 2, c[2]);
  } else if (a.m === 'tone') {
    box(ctx, x, y, w, 14, P.ink); box(ctx, x + 1, y, w - 2, 12, P.stoneD); box(ctx, x + 1, y, w - 2, 4, P.stone); box(ctx, x + 1, y, w - 2, 1, P.stoneL);
    for (let i = 5; i < w - 3; i += 12) { box(ctx, x + i, y + 5, 5, 1, P.ink); box(ctx, x + i + 5, y + 6, 1, 4, a.c > 600 ? P.orange : P.ink); }
    if (a.c > 900 && (f >> 2) & 1) box(ctx, x + 1, y + 11, w - 2, 2, P.orange);
  } else if (a.m === 'sveca') {
    const old = a.c < 90 && (f >> 2) & 1; if (old) ctx.globalAlpha = 0.5;
    box(ctx, x, y, w, 18, P.blue); box(ctx, x + 1, y, w - 2, 17, P.sky); box(ctx, x + 1, y, w - 2, 3, P.skyL); box(ctx, x + 1, y, w - 2, 1, P.white); box(ctx, x + 5, y + 4, 2, 10, P.white); ctx.globalAlpha = 1;
  } else return false;
  return true;
}
const FLAP = [0, 1, 2, 1];
/** Pterozaver: čaka na robu, nosi Jamarja, po pristanku odleti (v.ptero). Riše se pred Jamarjem. */
export function drawMount(ctx, s, v, X, Y, f) {
  const p = s.p, m = s.L.mount;
  if (!m) return;
  if (p.ride) { put(ctx, 'ptero', FLAP[(f >> (p.vy < -20 ? 2 : 3)) & 3], X(p.x), Y(p.y) + 2); v.ptero = { x: p.x, y: p.y }; return; }
  if (v.ptero && s.L.land && p.x > s.L.land.x - T) { v.ptero.x += 130; v.ptero.y -= 70; put(ctx, 'ptero', FLAP[(f >> 2) & 3], X(v.ptero.x), Y(v.ptero.y)); return; }
  put(ctx, 'ptero3', 0, X(m.x) + 14, Y(m.y) + ((f >> 4) & 1));
}
/** Požeruh za petami (lov), merilnik sape in opozorila čez polje. */
export function drawNatureTop(ctx, s, v, X, Y, f) {
  const p = s.p;
  if (s.lov > 0) {
    let y = v.chaseY ?? Y(p.y); if (p.st === 'tla' || v.chaseY == null) v.chaseW = p.y;
    v.chaseAt = v.chaseAt == null ? v.chaseW : v.chaseAt + (v.chaseW - v.chaseAt) * 0.12; y = Y(v.chaseAt);
    drawChase(ctx, X(s.lov), y + 2, f, s.lovw > 0);
    if (X(s.lov) < -20 && (f >> 3) & 1) { for (let i = 0; i < 7; i++) box(ctx, 4 + i, 100 - i, 1, i * 2 + 1, P.red); box(ctx, 13, 97, 5, 7, P.red); }
  }
  if (p.st === 'plava' || p.air < airMax(s)) {
    const k = p.air / airMax(s), x = X(p.x) - 14, y = Y(p.y) - 42;
    box(ctx, x - 1, y - 1, 30, 6, P.ink); box(ctx, x, y, 28, 4, P.shade); box(ctx, x, y, 28 * k, 4, k < 0.25 ? ((f >> 3) & 1 ? P.red : P.orange) : P.skyL); box(ctx, x, y, 28 * k, 1, P.white);
  }
}
/** Ambient: sneženje in iskre po deželah. */
export function ambient(ctx, L, cx, cy, f) {
  if (L.bg === 'sneg' || L.bg === 'jezero') for (let i = 0; i < 34; i++) { const x = (((i * 97 - cx * 0.6 + Math.sin((f + i * 30) / 40) * 8) % W) + W) % W, y = (i * 61 + f * (0.5 + (i % 3) * 0.25) - cy * 0.5) % H; box(ctx, x, y < 0 ? y + H : y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, P.white); }
  else if (L.bg === 'vulkan' || L.bg === 'nebo' || L.bg === 'osrcje') for (let i = 0; i < 22; i++) { const x = (((i * 89 - cx * 0.6 + Math.sin((f + i * 23) / 30) * 10) % W) + W) % W, y = H - ((i * 71 + f * (0.5 + (i % 3) * 0.3) + cy * 0.4) % H); box(ctx, x, y, 1, 2, i % 3 ? P.orange : P.yellow); }
}
export const snowAt = (g, p) => codeAt(g, p.x >> 10, (p.y - 1) >> 10) === CODE.s;
