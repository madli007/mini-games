/* =====================================================================
   LETALSKA PATRULJA — izris (Canvas 2D, 160×224, celoštevilsko povečano). Samo bere stanje simulacije.
   Morje z valovi v dveh plasteh paralakse, otoki po temi nivoja, oblaki, letala s senco, salto,
   eksplozije iz pikslov, opozorila na robu, napisi (nivo, šef, pristanek s seštevanjem, konec).
   drawFrame(ctx, s, o) · drawPanel(ctx, s, o) — stranska plošča (64×224) ali tanek HUD (160×12).
   ===================================================================== */
import { C, PAL } from '../../shared/retro/palette.js';
import { drawText } from '../../shared/retro/font.js';
import { sprite, rect, disc, ellipse, px, line, hashN } from '../../shared/retro/gfx.js';
import { W, H, SCROLL, LOOP, PH, PLAYER, FPS, HAZ, ENDING } from './balance.js';
import { ENEMIES } from './enemies.js';
import { PATHS } from './paths.js';
import { levelDef, BOSSES } from './sim.js';
import * as SP from './sprites.js';
import { drawVelikan, drawTrdnjava, drawKragulj, drawOrel, drawFinale } from './bosses/draw.js';
import { DEFAULT_SKIN } from './skins.js';
import { THEMES } from './levels/index.js';
import { powerLevel } from './score.js';

const R = Math.round;
export const THEME = {
  zaliv:    { sea: C.blue, wave: C.lblue, wave2: C.cyan, grass: C.green, light: C.lgreen, sand: C.yellow, extra: 'village', cloud: C.white },
  laguna:   { sea: C.cyan, wave: C.white, wave2: C.lblue, grass: C.lgreen, light: C.green, sand: C.yellow, extra: 'lighthouse', cloud: C.white },
  otoki:    { sea: C.blue, wave: C.lblue, wave2: C.cyan, grass: C.green, light: C.lgreen, sand: C.yellow, extra: 'village', cloud: C.white },
  meglica:  { sea: C.blue, wave: C.lgrey, wave2: C.lblue, grass: C.green, light: C.lgreen, sand: C.lgrey, extra: null, cloud: C.lgrey, fog: true },
  greben:   { sea: C.cyan, wave: C.lblue, wave2: C.white, grass: C.lgreen, light: C.yellow, sand: C.yellow, extra: 'coral', cloud: C.white },
  nevihta:  { sea: C.blue, wave: C.dgrey, wave2: C.black, grass: C.green, light: C.dgrey, sand: C.grey, extra: 'lighthouse', cloud: C.dgrey, storm: true },
  vulkan:   { sea: C.blue, wave: C.dgrey, wave2: C.purple, grass: C.brown, light: C.dgrey, sand: C.dgrey, extra: 'lava', cloud: C.grey, ash: true },
  trdnjava: { sea: C.blue, wave: C.lblue, wave2: C.purple, grass: C.green, light: C.lgreen, sand: C.yellow, extra: null, cloud: C.lgrey },
  // 2. del
  led:      { sea: C.blue, wave: C.white, wave2: C.lblue, grass: C.white, light: C.lgrey, sand: C.lblue, extra: 'ice', cloud: C.white, snow: true },
  noc:      { sea: C.black, wave: C.dgrey, wave2: C.blue, grass: C.dgrey, light: C.grey, sand: C.blue, extra: 'lights', cloud: C.dgrey, night: true },
  kanjon:   { sea: C.blue, wave: C.lblue, wave2: C.cyan, grass: C.brown, light: C.green, sand: C.grey, extra: null, cloud: C.lgrey, canyon: true },
  konvoj:   { sea: C.blue, wave: C.lblue, wave2: C.white, grass: C.green, light: C.lgreen, sand: C.yellow, extra: null, cloud: C.white },
  vihar:    { sea: C.blue, wave: C.dgrey, wave2: C.lgrey, grass: C.green, light: C.dgrey, sand: C.grey, extra: 'lighthouse', cloud: C.dgrey, storm: true, windy: true },
  luka:     { sea: C.blue, wave: C.lblue, wave2: C.purple, grass: C.grey, light: C.lgrey, sand: C.dgrey, extra: 'dock', cloud: C.lgrey },
  oblaki:   { sea: C.lblue, wave: C.white, wave2: C.cyan, grass: C.green, light: C.lgreen, sand: C.yellow, extra: null, cloud: C.white, sky: true },
  finale:   { sea: C.blue, wave: C.purple, wave2: C.dgrey, grass: C.dgrey, light: C.grey, sand: C.dgrey, extra: null, cloud: C.grey },
};

/* ------------------------------------------------------------ ozadje (predpomnjene plošče) */
const tiles = new Map();
function waveTile(theme, layer) {
  const k = theme + ':' + layer;
  if (tiles.has(k)) return tiles.get(k);
  const T = THEME[theme], cv = document.createElement('canvas');
  cv.width = W; cv.height = 128;
  const g = cv.getContext('2d');
  const n = layer ? 26 : 40;
  for (let i = 0; i < n; i++) {
    const x = R(hashN(i * 7 + layer * 101 + 3) * W), y = R(hashN(i * 13 + layer * 57 + 1) * 128);
    const w = 2 + R(hashN(i * 3 + layer) * (layer ? 5 : 3));
    g.fillStyle = PAL[layer ? T.wave : T.wave2];
    g.fillRect(x, y, w, 1);
    if (layer && w > 4) g.fillRect(x + 1, y - 1, w - 2, 1);
  }
  tiles.set(k, cv);
  return cv;
}

const islands = new Map();
/** Otok (predpomnjen): pikselna »kaplja« s peskom ob robu in okrasom teme. */
function island(theme, v) {
  const k = theme + ':' + v;
  if (islands.has(k)) return islands.get(k);
  const T = THEME[theme];
  const w = 26 + R(hashN(v * 5 + 1) * 34), h = 22 + R(hashN(v * 9 + 2) * 30);
  const cv = document.createElement('canvas');
  cv.width = w + 4; cv.height = h + 4;
  const g = cv.getContext('2d');
  const inside = (x, y, shrink) => {
    const dx = (x - w / 2 - 2) / (w / 2 - shrink), dy = (y - h / 2 - 2) / (h / 2 - shrink);
    const wob = 0.18 * Math.sin(Math.atan2(dy, dx) * 3 + v) + 0.1 * Math.sin(Math.atan2(dy, dx) * 5 + v * 2);
    return dx * dx + dy * dy < 1 + wob;
  };
  for (let y = 0; y < h + 4; y++) for (let x = 0; x < w + 4; x++) {
    let c = null;
    if (inside(x, y, -2)) c = T.wave2 === C.black ? C.dgrey : C.lblue;   // plitvina
    if (inside(x, y, 0)) c = T.sand;
    if (inside(x, y, 3)) c = T.grass;
    if (inside(x, y, 6) && hashN(x * 31 + y * 17 + v) < 0.25) c = T.light;
    if (c == null) continue;
    g.fillStyle = PAL[c]; g.fillRect(x, y, 1, 1);
  }
  const cx = R(w / 2 + 2), cy = R(h / 2 + 2);
  const P = (c, x, y, ww = 1, hh = 1) => { g.fillStyle = PAL[c]; g.fillRect(x, y, ww, hh); };
  if (T.extra === 'village') for (let i = 0; i < 3; i++) { const x = cx - 8 + i * 6, y = cy - 3 + (i & 1) * 5; P(C.red, x, y, 4, 2); P(C.white, x, y + 2, 4, 2); }
  if (T.extra === 'lighthouse') { P(C.white, cx - 1, cy - 6, 3, 9); P(C.red, cx - 1, cy - 3, 3, 2); P(C.yellow, cx - 1, cy - 8, 3, 2); }
  if (T.extra === 'lava') { P(C.dgrey, cx - 5, cy - 4, 10, 8); P(C.black, cx - 3, cy - 2, 6, 4); P(C.orange, cx - 2, cy - 1, 4, 2); P(C.red, cx + 1, cy + 2, 1, 6); }
  if (T.extra === 'coral') for (let i = 0; i < 6; i++) P(i & 1 ? C.pink : C.purple, R(hashN(v * 3 + i) * w), R(hashN(v * 7 + i) * h), 2, 2);
  if (T.extra === 'ice') for (let i = 0; i < 5; i++) P(C.lblue, R(hashN(v * 5 + i) * w), R(hashN(v * 11 + i) * h), 3, 1);
  if (T.extra === 'lights') for (let i = 0; i < 4; i++) P(C.yellow, cx - 6 + i * 4, cy - 2 + (i & 1) * 4, 1, 1);
  if (T.extra === 'dock') { P(C.dgrey, cx - 8, cy - 2, 16, 5); P(C.red, cx - 6, cy - 1, 3, 3); P(C.red, cx + 3, cy - 1, 3, 3); P(C.white, cx - 9, cy + 4, 18, 1); }
  islands.set(k, cv);
  return cv;
}

const SEG = 84;
function drawSea(ctx, s, L, f, reduced) {
  const T = THEME[L.theme] || THEME.zaliv;
  const off = s.frame * SCROLL;
  rect(ctx, T.sea, 0, 0, W, H);
  if (T.sky) { drawSky(ctx, s, L, f); if (s.phase === 'landing') drawCarrier(ctx, s, f); return; }
  // spodnja plast valov (počasnejša), zgornja plast (z morjem)
  for (const [layer, sp] of [[0, 0.7], [1, 1]]) {
    const tile = waveTile(L.theme, layer), o = R(off * sp) % 128;
    for (let y = o - 128; y < H; y += 128) ctx.drawImage(tile, 0, y);
  }
  // otoki
  const k0 = Math.floor((off - H - 70) / SEG), k1 = Math.ceil((off + 70) / SEG);
  for (let k = k0; k <= k1; k++) {
    if (hashN(k * 13 + 1) > 0.5) continue;
    const img = island(L.theme, (k * 7 + L.n * 3) % 8 + 8 * (L.n % 2));
    const x = R(hashN(k * 17 + 3) * (W + 30) - 15 - img.width / 2);
    const y = R(off - k * SEG - img.height / 2);
    ctx.drawImage(img, x, y);
  }
  // nosilka ob pristanku
  if (s.phase === 'landing') drawCarrier(ctx, s, f);
  void reduced;
}

/** Nad oblaki: modro nebo, skoraj brez morja — le redke luknje v oblakih. */
function drawSky(ctx, s, L, f) {
  const off = s.frame * SCROLL;
  for (let i = 0; i < 24; i++) rect(ctx, C.white, R(hashN(i * 3) * W), R((hashN(i * 7) * H + off * 0.3) % H), 2, 1);
  const seg = 70, k0 = Math.floor((off - H - 60) / seg), k1 = Math.ceil((off + 60) / seg);
  for (let k = k0; k <= k1; k++) {
    const cy = R(off * 0.8 - k * seg);
    if (hashN(k * 41 + 2) < 0.35) {   // luknja: morje globoko spodaj
      const cx = R(hashN(k * 43) * W);
      ellipse(ctx, C.blue, cx, cy, 18, 9); for (let i = 0; i < 4; i++) rect(ctx, C.lblue, cx - 10 + i * 6, cy - 2 + (i & 1) * 3, 3, 1);
    }
  }
  void f;
}

function drawCarrier(ctx, s, f) {
  const y = R(-150 + Math.min(1, s.pt / 110) * 180), x = W / 2;
  rect(ctx, C.dgrey, x - 22, y, 44, 150);
  rect(ctx, C.grey, x - 20, y + 2, 40, 146);
  for (let i = 0; i < 9; i++) rect(ctx, C.white, x - 1, y + 10 + i * 15, 2, 7);
  rect(ctx, C.yellow, x - 20, y + 120, 40, 1);
  rect(ctx, C.lgrey, x + 12, y + 40, 6, 22);
  rect(ctx, C.lblue, x + 13, y + 44, 4, 3);
  if ((f >> 4) & 1) px(ctx, C.red, x + 14, y + 38);
}

function drawClouds(ctx, s, L, front) {
  const T = THEME[L.theme] || THEME.zaliv;
  const off = s.frame * SCROLL * (front ? 1.8 : 1.35);
  const seg = T.sky ? (front ? 90 : 44) : front ? 150 : 110;
  const k0 = Math.floor((off - H - 60) / seg), k1 = Math.ceil((off + 60) / seg);
  for (let k = k0; k <= k1; k++) {
    if (hashN(k * 29 + (front ? 7 : 3)) > (T.fog && front ? 0.9 : T.sky ? (front ? 0.5 : 0.95) : 0.45)) continue;
    const cx = R(hashN(k * 31 + 5) * (W + 40) - 20), cy = R(off - k * seg);
    const n = 3 + R(hashN(k * 11) * 3);
    for (let i = 0; i < n; i++) {
      const dx = R((hashN(k * 3 + i) - 0.5) * 30), dy = R((hashN(k * 5 + i) - 0.5) * 10);
      const r = 5 + R(hashN(k * 7 + i) * (front && T.fog ? 14 : 6));
      if (front && T.fog) ditherDisc(ctx, T.cloud, cx + dx, cy + dy, r);
      else { ditherDisc(ctx, C.lgrey, cx + dx + 1, cy + dy + 2, r); disc(ctx, T.cloud, cx + dx, cy + dy, r - 1); }
    }
  }
}
/** Napol prosojen oblak (šahovnica pikslov) — megla v Meglici zakriva del polja. */
function ditherDisc(ctx, c, cx, cy, r) {
  ctx.fillStyle = PAL[c];
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let dx = -w; dx <= w; dx++) if (((dx + dy + 1000) & 1) === 0 || Math.abs(dy) < r * 0.5) ctx.fillRect(cx + dx, cy + dy, 1, 1);
  }
}

/* ------------------------------------------------------------ letala */
const spr = (key, rows, map, flipV = false) => sprite('pt-' + key, rows, map, false, flipV);

function drawEnemy(ctx, e, f, o) {
  if (e.type === 'kragulj') {
    ellipse(ctx, C.black, R(e.x + 10), R(e.y + 18), 16, 4);
    return drawKragulj(ctx, e, f, o.reduced);
  }
  const [rows, map0] = SP.SPR[e.type];
  const marked = e.type === 'osa' && (e.grp === -2 || (e.grp >= 0 && o.groups[e.grp]?.marked));
  const mineBlink = e.type === 'mina' && !o.reduced && (f >> 3) & 1;
  const map = e.hitT > 0 ? Object.fromEntries(Object.keys(map0).map(k => [k, C.white])) : marked ? SP.OSA_MARK : mineBlink ? { ...map0, y: C.yellow } : map0;
  const key = e.type + (e.hitT > 0 ? ':hit' : marked ? ':mark' : mineBlink ? ':b' : '');
  const flipV = e.type === 'galeb' ? false : false;
  const img = spr(key, rows, map, flipV);
  const w = img.width, h = img.height;
  if (ENEMIES[e.type].air) {
    const sh = spr(e.type + ':sh', ...SP.silhouette(rows, C.black));
    ctx.globalAlpha = 0.35; ctx.drawImage(sh, R(e.x - w / 2 + 8), R(e.y - h / 2 + 12)); ctx.globalAlpha = 1;
  } else if (!o.reduced && ((f >> 3) & 1)) rect(ctx, C.white, R(e.x - 3), R(e.y + h / 2), 6, 1);   // brazda ladje
  ctx.drawImage(img, R(e.x - w / 2), R(e.y - h / 2));
}

/* sled za letalom (samo izris): zadnjih nekaj položajev po igralcu */
const trails = new Map();
function trailOf(p, f) {
  let t = trails.get(p.i);
  if (!t || f < t.f || f - t.f > 30) { t = { f, pts: [] }; trails.set(p.i, t); }
  if (f !== t.f || !t.pts.length) { t.f = f; t.pts.unshift({ x: p.x, y: p.y + 8, f }); if (t.pts.length > 14) t.pts.length = 14; }
  return t.pts;
}
const RAINBOW = [C.red, C.orange, C.yellow, C.green, C.lblue, C.purple];
function drawTrail(ctx, p, f, kind, reduced) {
  const pts = trailOf(p, f);
  if (kind === 'brez' || reduced) return;
  pts.forEach((q, i) => {
    if (i === 0) return;
    const y = R(q.y + i * 1.6), x = R(q.x);
    if (kind === 'dim') { if (i % 2) { const r = 1 + (i >> 2); disc(ctx, i < 6 ? C.lgrey : C.grey, x + ((i * 7) % 3) - 1, y, r); } }
    else if (kind === 'iskre') { if ((i + f) % 2) px(ctx, (i + f) % 3 ? C.yellow : C.orange, x + R(Math.sin(i * 3.1 + f * 0.7) * 3), y); }
    else if (kind === 'mehurcki') { if (i % 3 === 1) { const r = 1 + (i > 6 ? 1 : 0); disc(ctx, C.lblue, x + R(Math.sin(i + f * 0.1) * 2), y, r + 1); disc(ctx, C.blue, x + R(Math.sin(i + f * 0.1) * 2), y, r); } }
    else if (kind === 'mavrica') { if (i < 12) rect(ctx, RAINBOW[i % 6], x - 1, y, 3, 2); }
  });
}
/** Učinek salta iz trgovine (zvezdice, mavrični lok, srčki, ognjemet). */
function drawLoopFx(ctx, p, f, kind, lt, reduced) {
  if (kind === 'klasika' || reduced) return;
  const cx = R(p.x), cy = R(p.y - 6);
  for (let k = 0; k < 6; k++) {
    const a = lt * Math.PI * 2 + k * Math.PI / 3, r = 12 + 6 * Math.sin(lt * Math.PI);
    const x = R(cx + Math.cos(a) * r), y = R(cy + Math.sin(a) * r * 0.8);
    if (kind === 'zvezdice') { px(ctx, C.yellow, x, y); px(ctx, C.yellow, x - 1, y); px(ctx, C.yellow, x + 1, y); px(ctx, C.yellow, x, y - 1); px(ctx, C.yellow, x, y + 1); px(ctx, C.white, x, y); }
    else if (kind === 'srcki') { rect(ctx, C.pink, x - 2, y, 2, 2); rect(ctx, C.pink, x + 1, y, 2, 2); rect(ctx, C.pink, x - 1, y + 1, 3, 2); px(ctx, C.pink, x, y + 3); }
    else if (kind === 'ognjemet') { const c = [C.yellow, C.white, C.red, C.lgreen][(k + (f >> 2)) & 3]; for (let j = 1; j <= 3; j++) px(ctx, c, R(cx + Math.cos(a) * (r + j * 3)), R(cy + Math.sin(a) * (r + j * 3) * 0.8)); }
    else if (kind === 'mavrica' && k === 0) for (let j = 0; j < 6; j++) {
      for (let t = 0; t < 1; t += 0.05) { const aa = Math.PI + t * Math.PI * Math.min(1, lt * 1.5); px(ctx, RAINBOW[j], R(cx + Math.cos(aa) * (16 + j)), R(cy + 6 + Math.sin(aa) * (16 + j))); }
    }
  }
}

function drawPlayer(ctx, s, p, f, o) {
  if (!p.alive || p.away) return;
  const skin = o.skins?.[p.i] || DEFAULT_SKIN;
  if (p.loop === 0) drawTrail(ctx, p, f, skin.trail, o.reduced);
  if (p.inv > 0 && !o.reduced && (f >> 2) & 1) return;   // utripanje ob nedotakljivosti
  const lt = p.loop > 0 ? 1 - p.loop / LOOP.frames : 0;
  const lift = p.loop > 0 ? Math.sin(Math.PI * lt) : 0;
  const scale = 1 + 0.6 * lift;
  const flip = p.loop > 0 && lt > 0.35 && lt < 0.65;
  if (p.loop > 0) drawLoopFx(ctx, p, f, skin.loopFx, lt, o.reduced);
  const img = spr('lastovka:' + skin.key, SP.LASTOVKA, skin.map, flip);
  // senca na morju se ob saltu oddalji
  const sh = spr('lastovka:sh', ...SP.silhouette(SP.LASTOVKA, C.black));
  ctx.globalAlpha = 0.35;
  ctx.drawImage(sh, R(p.x - 8 + 10 + 16 * lift), R(p.y - 8 + 14 + 22 * lift));
  ctx.globalAlpha = 1;
  // spremljevalca
  const esc = spr('escort:' + skin.key, SP.ESCORT, skin.map);
  if (p.wingL) ctx.drawImage(esc, R(p.x - 14 - 4), R(p.y - 2));
  if (p.wingR) ctx.drawImage(esc, R(p.x + 14 - 4), R(p.y - 2));
  const w = R(16 * scale), y = R(p.y - w / 2 - 10 * lift);
  ctx.drawImage(img, R(p.x - w / 2), y, w, w);
  if (!flip) {
    const prop = spr('prop' + ((f >> 1) & 1), SP.PROP[o.reduced ? 0 : (f >> 1) & 1], { p: C.lgrey });
    ctx.drawImage(prop, R(p.x - w / 2), y, w, R(scale));
  }
  // co-op: številka letala pod njim (kratko ob začetku in ob ponovnem prihodu)
  if (s.ps.length > 1 && (s.phase === 'intro' || p.inv > 0)) drawText(ctx, p.i === (o.me | 0) ? 'TI' : 'P' + (p.i + 1), R(p.x), R(p.y + 10), p.i === (o.me | 0) ? C.yellow : C.lgreen, { align: 'center', shadow: C.black });
}

/* ------------------------------------------------------------ glavni izris */
/**
 * @param {CanvasRenderingContext2D} ctx  160×224
 * @param {object} s  stanje simulacije
 * @param {{ reduced?, hitboxes?, paths?, label?, paused?, touch? }} o
 */
export function drawFrame(ctx, s, o = {}) {
  const f = s.frame, L = levelDef(s), T = THEME[L.theme] || THEME.zaliv;
  const oo = { ...o, groups: s.groups };
  if (s.phase === 'ending') { drawEnding(ctx, s, f, o); return; }
  drawSea(ctx, s, L, f, o.reduced);
  // ladje na morju (Morski orel na vodi je med njimi), nato oblaki spodaj
  for (const e of s.en) if (e.on && !ENEMIES[e.type].air) drawEnemy(ctx, e, f, oo);
  if (s.boss?.id === 'orel' && (s.boss.alt ?? 1) < 0.5) drawOrel(ctx, s.boss, f, o.reduced);
  if (T.canyon && s.wall > 0) drawWalls(ctx, s, f);
  drawClouds(ctx, s, L, false);
  // snopi reflektorjev (ponoči)
  for (const e of s.en) if (e.on && e.type === 'reflektor') drawBeam(ctx, e, f, o.reduced);
  // šef (zračna ladja je pod letali)
  if (s.boss) {
    if (s.boss.id === 'velikan') drawVelikan(ctx, s.boss, f, o.reduced);
    else if (s.boss.id === 'trdnjava') drawTrdnjava(ctx, s.boss, f, o.reduced);
    else if (s.boss.id === 'finale') drawFinale(ctx, s.boss, f, o.reduced);
    else if (s.boss.id === 'orel' && (s.boss.alt ?? 1) >= 0.5) drawOrel(ctx, s.boss, f, o.reduced);
  }
  // vrvi balonskih pregrad
  for (const e of s.en) if (e.on && e.type === 'balon' && e.link >= 0) {
    const q = s.en[e.link];
    if (q?.on && q.x > e.x) for (let i = 0; i <= 24; i++) { const t = i / 24; px(ctx, i % 4 === 0 ? C.lgrey : C.grey, R(e.x + (q.x - e.x) * t), R(e.y + 6 + (q.y - e.y) * t + Math.sin(t * Math.PI) * 3)); }
  }
  for (const e of s.en) if (e.on && ENEMIES[e.type].air) drawEnemy(ctx, e, f, oo);
  // značka in značka »rešitev«
  if (s.badge.on) drawBadge(ctx, s.badge.x, s.badge.y, s.badge.kind, f, o.reduced, C.yellow, C.orange);
  if (s.rescue?.on) drawBadge(ctx, s.rescue.x, s.rescue.y, 'rescue', f, o.reduced, C.lgreen, C.green);
  // izstrelki (ponoči svetleči)
  for (const b of s.shots) if (b.on) { rect(ctx, C.yellow, R(b.x - 1), R(b.y - 2), 2, 4); px(ctx, C.white, R(b.x - 1), R(b.y - 2)); }
  const eb = !o.reduced && (f >> 2) & 1 ? C.white : C.pink;
  for (const b of s.eb) if (b.on) {
    if (T.night) { rect(ctx, C.orange, R(b.x - 2), R(b.y - 1), 5, 3); rect(ctx, C.orange, R(b.x - 1), R(b.y - 2), 3, 5); }
    rect(ctx, eb, R(b.x - 1), R(b.y - 1), 3, 3); px(ctx, C.red, R(b.x), R(b.y));
  }
  for (const p of s.ps) drawPlayer(ctx, s, p, f, o);
  drawBolts(ctx, s, f, o.reduced);
  // eksplozije iz pikslov
  for (const x of s.fx) {
    if (!x.on) continue;
    const t = x.t, max = x.big ? 40 : 24, r = R((x.big ? 12 : 7) * Math.min(1, t / (max * 0.45)));
    const c = t < max * 0.3 ? C.white : t < max * 0.55 ? C.yellow : t < max * 0.8 ? C.orange : C.dgrey;
    for (let i = 0; i < (x.big ? 14 : 8); i++) {
      const a = i * 2.4 + x.x, d = r * (0.4 + hashN(i + R(x.x * 7)) * 0.6);
      rect(ctx, c, R(x.x + Math.cos(a) * d), R(x.y + Math.sin(a) * d), 2, 2);
    }
    if (t < 6) disc(ctx, C.white, R(x.x), R(x.y), x.big ? 4 : 2);
  }
  // vreme spredaj
  if (T.fog) drawClouds(ctx, s, L, true);
  if (T.storm) {
    for (let i = 0; i < 18; i++) {
      const x = R((hashN(i * 3) * W + f * 0.7 + i * 9) % W), y = R((hashN(i * 5) * H + f * 4) % H);
      line(ctx, C.lgrey, x, y, x - 1, y + 4);
    }
    if (!o.reduced && f % 420 < 4 && f % 420 !== 2) { ctx.globalAlpha = 0.35; rect(ctx, C.white, 0, 0, W, H); ctx.globalAlpha = 1; }
  }
  if (T.snow) for (let i = 0; i < 22; i++) {
    const x = R((hashN(i * 5 + 2) * W + Math.sin((f + i * 20) * 0.04) * 5 + W) % W), y = R((hashN(i * 9) * H + f * (0.6 + (i % 3) * 0.25)) % H);
    px(ctx, C.white, x, y);
  }
  if (T.windy || s.wind) drawWind(ctx, s, f, o.reduced);
  if (T.night) { ctx.globalAlpha = 0.18; rect(ctx, C.black, 0, 0, W, H); ctx.globalAlpha = 1; }
  if (T.ash) for (let i = 0; i < 16; i++) {
    const x = R((hashN(i * 3 + 1) * W + Math.sin((f + i * 30) * 0.03) * 6 + W) % W), y = R((hashN(i * 7) * H + f * 0.8) % H);
    px(ctx, i & 1 ? C.grey : C.lgrey, x, y);
  }
  // opozorila (prihod od zadaj / s strani)
  for (const w of s.warns) drawWarn(ctx, w, f, o.reduced);
  // šef: čas in zdravje
  if (s.boss && !s.boss.done) drawBossBar(ctx, s, f, o.reduced);
  if (o.radar?.length) drawRadar(ctx, s, o.radar, f);
  if (o.hitboxes) drawHitboxes(ctx, s);
  if (o.paths) for (const P of Object.values(PATHS)) for (let i = 0; i < P.count; i += 3) px(ctx, C.yellow, R(P.xs[i]), R(P.ys[i]));
  drawOverlay(ctx, s, L, f, o);
}

function drawBadge(ctx, x, y, kind, f, reduced, c1, c2) {
  const blink = !reduced && (f >> 3) & 1;
  ctx.drawImage(spr('badge:' + c1 + (blink ? 'b' : ''), SP.BADGE, { w: C.white, Y: blink ? c2 : c1 }), R(x - 5), R(y - 5));
  drawText(ctx, SP.BADGE_LETTER[kind], R(x - 2), R(y - 3), C.black);
}

/** Skalne stene kanjona (s.wall px na vsaki strani), robovi se premikajo z ozadjem. */
function drawWalls(ctx, s, f) {
  const w = s.wall, off = R(s.frame * SCROLL);
  for (let y = 0; y < H; y += 2) {
    const j = R(hashN(Math.floor((y - off) / 6) * 7 + 3) * 4), k = R(hashN(Math.floor((y - off) / 6) * 11 + 5) * 4);
    rect(ctx, C.brown, 0, y, R(w) - j, 2); rect(ctx, C.dgrey, R(w) - j, y, j, 2);
    rect(ctx, C.brown, W - R(w) + k, y, R(w) - k, 2); rect(ctx, C.dgrey, W - R(w), y, k, 2);
    if (hashN(Math.floor((y - off) / 4) * 13) < 0.12) { px(ctx, C.lgreen, R(w) - j - 3, y); px(ctx, C.green, W - R(w) + k + 2, y); }
  }
  void f;
}

/** Snop reflektorja: prosojen stožec (ponoči); ko te ujame, utripa. */
function drawBeam(ctx, e, f, reduced) {
  const L = HAZ.beamLen, a = e.ang, hw = HAZ.beamHalf;
  ctx.globalAlpha = e.turn > 0 && !reduced && (f >> 2) & 1 ? 0.38 : 0.22;
  ctx.fillStyle = '#d6d47c';
  ctx.beginPath(); ctx.moveTo(e.x, e.y);
  ctx.lineTo(e.x + Math.cos(a - hw) * L, e.y + Math.sin(a - hw) * L);
  ctx.lineTo(e.x + Math.cos(a + hw) * L, e.y + Math.sin(a + hw) * L);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
}

/** Strele: opozorilo (črtkan stolpec), nato udar čez cel zaslon. */
function drawBolts(ctx, s, f, reduced) {
  for (const b of s.bolts || []) {
    if (b.t < HAZ.boltWarn) {
      if (!reduced && (f >> 2) & 1) continue;
      for (let y = 0; y < H; y += 8) rect(ctx, C.yellow, b.x - 1, y, 2, 4);
      drawText(ctx, '!', b.x - 2, 20, C.yellow, { shadow: C.black });
    } else if (b.t < HAZ.boltWarn + HAZ.boltStrike) {
      let x = b.x;
      for (let y = 0; y < H; y += 6) { const nx = b.x + R((hashN(y * 3 + b.t) - 0.5) * 8); line(ctx, C.white, x, y, nx, y + 6); line(ctx, C.yellow, x + 1, y, nx + 1, y + 6); x = nx; }
      if (!reduced && b.t === HAZ.boltWarn) { ctx.globalAlpha = 0.4; rect(ctx, C.white, 0, 0, W, H); ctx.globalAlpha = 1; }
    }
  }
}

/** Veter: puščica na vrhu (smer in moč) in pramenčki zraka. */
function drawWind(ctx, s, f, reduced) {
  const w = s.wind || 0, n = Math.min(4, Math.round(Math.abs(w) / HAZ.windMax * 4));
  if (!reduced) for (let i = 0; i < 10; i++) {
    const y = R(hashN(i * 7 + 1) * H), x = R(((hashN(i * 3) * W) + f * w * 6 + W * 4) % W);
    rect(ctx, C.lgrey, x, y, 4 + n, 1);
  }
  if (!n) return;
  const cx = W / 2, y = 12, dir = Math.sign(w);
  rect(ctx, C.black, cx - 14, y - 4, 28, 9);
  rect(ctx, C.white, cx - 8, y, 16, 1);
  for (let i = 0; i < 3; i++) rect(ctx, C.white, cx + dir * (8 - i), y - i, 1, 1 + i * 2);
  for (let i = 0; i < n; i++) px(ctx, C.yellow, cx - 10 + i * 2 * (dir > 0 ? 1 : -1) + (dir > 0 ? 0 : 20), y + 3);
}

/** Radar (dvoboj in tekma): majhen pogled polja z nasprotniki (pike v barvi njihovega letala). */
function drawRadar(ctx, s, list, f) {
  const rw = 34, rh = 47, x0 = W - rw - 3, y0 = 14;
  ctx.globalAlpha = 0.75; rect(ctx, C.black, x0, y0, rw, rh); ctx.globalAlpha = 1;
  rect(ctx, C.lgreen, x0, y0, rw, 1); rect(ctx, C.lgreen, x0, y0 + rh - 1, rw, 1);
  const me = s.ps[0];
  if (me?.alive) rect(ctx, C.white, x0 + R(me.x / W * rw) - 1, y0 + R(me.y / H * rh) - 1, 2, 2);
  for (const q of list) {
    if (q.x == null) continue;
    const c = q.over ? C.dgrey : (q.skin?.map?.a ?? C.yellow);
    if (!q.over && (f >> 3) & 1) rect(ctx, C.white, x0 + R(q.x / W * rw) - 1, y0 + R(q.y / H * rh) - 1, 3, 3);
    rect(ctx, c, x0 + R(q.x / W * rw), y0 + R(q.y / H * rh), 2, 2);
  }
}

function drawWarn(ctx, w, f, reduced) {
  if (!reduced && (f >> 3) & 1) return;
  const c = C.yellow, c2 = C.red;
  if (w.side === 'back') {
    const x = Math.max(8, Math.min(W - 8, R(w.pos)));
    for (let i = 0; i < 5; i++) rect(ctx, i < 2 ? c2 : c, x - i, H - 4 - (5 - i) * 2 + 4, i * 2 + 1, 2);
    drawText(ctx, '!', x - 2, H - 22, c);
  } else {
    const left = w.side === 'left', y = Math.max(20, Math.min(H - 20, R(w.pos)));
    for (let i = 0; i < 5; i++) rect(ctx, i < 2 ? c2 : c, left ? 2 + (4 - i) * 2 : W - 3 - (4 - i) * 2 - 1, y - i, 2, i * 2 + 1);
    drawText(ctx, '!', left ? 14 : W - 18, y - 3, c);
  }
}

function drawBossBar(ctx, s, f, reduced) {
  const B = s.boss;
  const left = Math.max(0, 1 - B.t / B.limit);
  rect(ctx, C.black, 4, 3, W - 8, 4);
  rect(ctx, left < 0.2 && !reduced && (f >> 3) & 1 ? C.red : C.lblue, 5, 4, R((W - 10) * left), 1);
  const hp = B.parts.reduce((a, p) => a + Math.max(0, p.hp), 0), max = B.parts.reduce((a, p) => a + p.max, 0);
  rect(ctx, C.red, 5, 5, R((W - 10) * hp / max), 1);
  if (B.t < 130 && !B.killed) {
    if (reduced || (f >> 4) & 1) {
      drawText(ctx, 'POZOR!', W / 2, 70, C.red, { align: 'center', shadow: C.black });
      drawText(ctx, BOSSES[B.id].name.toUpperCase(), W / 2, 82, C.yellow, { align: 'center', shadow: C.black });
    }
  }
  if (B.leaving && !B.done) drawText(ctx, 'ŠEF ODLETI', W / 2, 90, C.lgrey, { align: 'center', shadow: C.black });
  if (B.killed && B.id === 'finale') {
    drawText(ctx, 'TRDNJAVA', W / 2, 150, C.yellow, { align: 'center', shadow: C.black });
    drawText(ctx, 'PADA V MORJE!', W / 2, 160, C.yellow, { align: 'center', shadow: C.black });
  }
  if (B.killed && B.id === 'trdnjava') {
    drawText(ctx, 'TRDNJAVA', W / 2, 150, C.yellow, { align: 'center', shadow: C.black });
    drawText(ctx, 'SE UMIKA!', W / 2, 160, C.yellow, { align: 'center', shadow: C.black });
  }
}

function drawHitboxes(ctx, s) {
  ctx.strokeStyle = '#ff0'; ctx.lineWidth = 1;
  const circ = (x, y, r, c) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
  for (const p of s.ps) if (p.alive) circ(p.x, p.y, PLAYER.hitR * (p.hm || 1), '#0f0');
  if (s.wall > 0) { ctx.strokeStyle = '#f00'; ctx.strokeRect(s.wall, 0, W - 2 * s.wall, H); }
  for (const e of s.en) if (e.on) circ(e.x, e.y, ENEMIES[e.type].r, '#f0f');
  for (const b of s.eb) if (b.on) circ(b.x, b.y, 2, '#f80');
  if (s.boss) for (const p of s.boss.parts) if (p.active && p.hp > 0) { ctx.strokeStyle = '#0ff'; ctx.strokeRect(s.boss.x + p.x - p.w / 2, s.boss.y + p.y - p.h / 2, p.w, p.h); }
}

const fmtN = n => String(n);

function drawOverlay(ctx, s, L, f, o) {
  const blink = o.reduced || (f >> 4) & 1;
  if (s.phase === 'intro') {
    const title = L.daily ? 'DNEVNI IZZIV' : `NIVO ${L.n}`;
    if (s.round > 1) drawText(ctx, `${s.round}. KROG`, W / 2, 66, blink ? C.orange : C.yellow, { align: 'center', shadow: C.black });
    drawText(ctx, title, W / 2, 80, C.yellow, { align: 'center', shadow: C.black });
    drawText(ctx, (L.daily ? THEMES[L.theme] : L.name).toUpperCase(), W / 2, 94, C.white, { align: 'center', shadow: C.black });
    if (L.hint) drawText(ctx, o.touch ? 'SALTO = GUMB' : L.hint, W / 2, 116, blink ? C.lgreen : C.green, { align: 'center', shadow: C.black });
    drawText(ctx, 'PRIPRAVI SE', W / 2, 140, blink ? C.white : C.lgrey, { align: 'center', shadow: C.black });
  }
  if (s.phase === 'landing') drawTally(ctx, s, f, o);
  const me = s.ps[o.me | 0] || s.ps[0];
  if (!s.over && s.ps.every(p => p.away || (!p.alive && p.lives <= 0))) drawText(ctx, 'KONEC IGRE', W / 2, 100, C.red, { align: 'center', shadow: C.black });
  else if (!s.over && s.ps.length > 1 && me.out) {
    drawText(ctx, 'GLEDAŠ', W / 2, 96, C.lgrey, { align: 'center', shadow: C.black });
    drawText(ctx, 'ČAKAJ NA REŠITEV', W / 2, 108, blink ? C.lgreen : C.green, { align: 'center', shadow: C.black });
  }
  if (s.over) {
    rect(ctx, C.black, 10, 88, W - 20, 40);
    if (s.won && levelDef(s).n === 8) {
      drawText(ctx, 'TRDNJAVA POBEGNE', W / 2, 94, C.yellow, { align: 'center' });
      drawText(ctx, 'LOV SE NADALJUJE', W / 2, 106, C.white, { align: 'center' });
      drawText(ctx, 'V 9. NIVOJU ...', W / 2, 116, C.white, { align: 'center' });
    } else drawText(ctx, s.won ? 'NALOGA OPRAVLJENA' : 'KONEC IGRE', W / 2, 104, s.won ? C.lgreen : C.red, { align: 'center' });
  }
  if (o.label && blink) drawText(ctx, o.label, W / 2, H - 12, C.white, { align: 'center', shadow: C.black });
  if (o.paused) {
    ctx.globalAlpha = 0.6; rect(ctx, C.black, 0, 0, W, H); ctx.globalAlpha = 1;
    drawText(ctx, 'PREMOR', W / 2, 104, C.yellow, { align: 'center' });
  }
}

/** Pristanek na nosilki: animirano seštevanje kot na starih igrah. */
function drawTally(ctx, s, f, o) {
  const me = o.me | 0, b = s.bonuses?.[me] || s.bonus;
  if (!b) return;
  // letala pristajajo na krovu (samo izris)
  const k = Math.min(1, s.pt / 110), cy = R(-150 + k * 180);
  for (const p of s.ps) {
    if (p.away || p.out) continue;
    const skin = o.skins?.[p.i] || DEFAULT_SKIN;
    const img = spr('lastovka:' + skin.key, SP.LASTOVKA, skin.map);
    const tx = W / 2 + (s.ps.length > 1 ? (p.i ? 8 : -8) : 0);
    const x = R(p.x + (tx - p.x) * k), y = R(PLAYER.startY + (cy + 110 + p.i * 14 - PLAYER.startY) * k);
    ctx.drawImage(img, x - 8, y - 8);
  }
  if (s.pt < 120) return;
  const t = s.pt - 120, step = 32;
  const rows = [
    ['SESTRELI', `${b.kills}/${b.total}`],
    [`DELEŽ ${b.pct}%`, '', b.pctPts],
    [`SALTI ${b.loops}×1000`, '', b.loopPts],
    ['BREZ ZADETKA', '', b.noHitPts],
  ];
  if (b.boss) rows.push([b.bossKilled ? 'ŠEF' : 'ŠEF ODLETEL', '', b.bossPts]);
  rows.push(['SKUPAJ', '', b.sum]);
  rect(ctx, C.black, 4, 26, W - 8, 16 + rows.length * 12 + 8);
  rect(ctx, C.blue, 4, 26, W - 8, 1);
  const L = levelDef(s);
  drawText(ctx, L.daily ? 'DNEVNI IZZIV' : `PRISTANEK · NIVO ${L.n}`, W / 2, 30, C.yellow, { align: 'center' });
  rows.forEach((r, i) => {
    const tt = t - i * step;
    if (tt < 0) return;
    const y = 44 + i * 12;
    drawText(ctx, r[0], 8, y, i === rows.length - 1 ? C.yellow : C.white);
    if (r[1]) drawText(ctx, r[1], W - 8, y, C.lgrey, { align: 'right' });
    if (r[2] != null) {
      const v = R(r[2] * Math.min(1, tt / 24));
      drawText(ctx, '+' + fmtN(v), W - 8, y, r[2] ? C.lgreen : C.grey, { align: 'right' });
    }
  });
  if (s.pt > PH.landSkip + 120 && ((f >> 4) & 1 || o.reduced)) drawText(ctx, o.touch ? 'DOTAKNI SE' : 'STREL = NAPREJ', W / 2, H - 20, C.lgrey, { align: 'center' });
}

/* ------------------------------------------------------------ zaključna sekvenca (po finalu) */
/** Trdnjava potone, praznovanje na nosilki z ognjemetom, odjavna špica s statistiko celotne kampanje. */
function drawEnding(ctx, s, f, o) {
  const t = s.pt, red = o.reduced;
  rect(ctx, t < 360 ? C.blue : C.black, 0, 0, W, H);
  const tile = waveTile('konvoj', 1), off = R(f * SCROLL) % 128;
  if (t < 760) for (let y = off - 128; y < H; y += 128) ctx.drawImage(tile, 0, y);
  if (t < 360) {
    // razbitina tone: vse manjši del nad vodo, mehurčki in dim
    const k = Math.min(1, t / 300), x = W / 2, y = 120;
    const hh = R(70 * (1 - k));
    if (hh > 2) { ellipse(ctx, C.dgrey, x, y + 40 - hh / 2, 36, Math.max(2, hh / 2)); rect(ctx, C.red, x - 30, y + 40 - hh, 60, 3); }
    for (let i = 0; i < 12; i++) { const bx = x - 40 + ((i * 29) % 80), by = y + 40 - ((t * (1 + i % 3) + i * 17) % 60); disc(ctx, C.lblue, bx, by, 1 + (i % 2)); }
    for (let i = 0; i < 6; i++) disc(ctx, i & 1 ? C.dgrey : C.grey, x - 20 + i * 8, R(y + 20 - hh - ((t + i * 20) % 50)), 3 + (i % 3));
    drawText(ctx, 'LETEČA TRDNJAVA', W / 2, 30, C.yellow, { align: 'center', shadow: C.black });
    drawText(ctx, 'JE PADLA!', W / 2, 42, C.yellow, { align: 'center', shadow: C.black });
  } else if (t < 760) {
    // nosilka in praznovanje
    const x = W / 2, y = 40;
    rect(ctx, C.dgrey, x - 22, y, 44, 170); rect(ctx, C.grey, x - 20, y + 2, 40, 166);
    for (let i = 0; i < 10; i++) rect(ctx, C.white, x - 1, y + 10 + i * 15, 2, 7);
    rect(ctx, C.lgrey, x + 12, y + 40, 6, 22);
    s.ps.forEach((p, i) => {
      if (p.away) return;
      const skin = o.skins?.[p.i] || DEFAULT_SKIN;
      ctx.drawImage(spr('lastovka:' + skin.key, SP.LASTOVKA, skin.map), x - 8 + (s.ps.length > 1 ? (i ? 8 : -12) : 0), y + 120 + i * 4);
    });
    for (let k = 0; k < 4; k++) {   // ognjemet
      const ft = (t - 360 + k * 50) % 120, cx = 24 + ((k * 53 + Math.floor((t - 360 + k * 50) / 120) * 37) % 112), cy = 30 + (k * 23) % 50;
      if (ft < 50) { if (!red) rect(ctx, C.white, cx, H - ft * 3, 1, 3); continue; }
      const r = Math.min(18, (ft - 50) * 0.6), c = [C.yellow, C.lgreen, C.pink, C.lblue][k];
      for (let a = 0; a < 12; a++) px(ctx, c, R(cx + Math.cos(a * 0.52) * r), R(cy + Math.sin(a * 0.52) * r + (ft - 50) * 0.08));
    }
    drawText(ctx, 'SINJE OTOČJE', W / 2, 12, C.yellow, { align: 'center', shadow: C.black });
    drawText(ctx, 'JE SVOBODNO!', W / 2, 24, C.yellow, { align: 'center', shadow: C.black });
  } else {
    // odjavna špica
    const sm = { kills: s.run.kills, levels: s.run.levelsDone, bosses: s.run.bosses.length };
    const kills = s.log.reduce((a, l) => a + l.kills, 0), total = s.log.reduce((a, l) => a + l.total, 0);
    const min = Math.floor(s.frame / 3600), sec = Math.floor(s.frame / 60) % 60;
    const lines = [
      ['LETALSKA PATRULJA', C.yellow], ['', 0], ['KAMPANJA KONČANA', C.white], [`${s.round}. KROG`, C.orange], ['', 0],
      ['TOČKE', C.lblue], [String(s.score), C.white], ['SESTRELI', C.lblue], [String(sm.kills), C.white],
      ['DELEŽ', C.lblue], [(total ? Math.floor(100 * kills / total) : 0) + ' %', C.white], ['NIVOJI', C.lblue], [String(sm.levels), C.white],
      ['ŠEFI', C.lblue], [String(sm.bosses), C.white], ['ČAS LETA', C.lblue], [`${min} MIN ${String(sec).padStart(2, '0')} S`, C.white],
      ...(s.ps.length > 1 ? [['', 0], ['KRILNI PAR', C.lgreen], ...s.ps.map(p => [`P${p.i + 1}  ${p.score}`, C.white])] : []),
      ['', 0], ['PILOTI OBALNE PATRULJE', C.lgreen], ['SE VRAČAJO DOMOV', C.lgreen], ['', 0], ['HVALA ZA IGRO', C.yellow],
      ...(s.mode === 'campaign' || s.mode === 'continue' ? [['', 0], ['ARMADA SE VRAČA ...', C.red], [`${s.round + 1}. KROG`, C.orange]] : []),
    ];
    const y0 = R(H - (t - 760) * 0.45);
    lines.forEach(([txt, c], i) => { const y = y0 + i * 11; if (txt && y > -10 && y < H) drawText(ctx, txt, W / 2, y, c, { align: 'center' }); });
  }
  if (t > ENDING.skip && ((f >> 4) & 1 || red)) drawText(ctx, o.touch ? 'DOTAKNI SE' : 'STREL = NAPREJ', W / 2, H - 10, C.lgrey, { align: 'center', shadow: C.black });
}

/* ------------------------------------------------------------ plošča (HUD) */
const lifeIcon = (ctx, x, y) => ctx.drawImage(spr('esc-life', SP.ESCORT, SP.LASTOVKA_MAP), x, y);
function loopIcon(ctx, x, y) { rect(ctx, C.lgreen, x + 1, y, 4, 1); rect(ctx, C.lgreen, x, y + 1, 1, 4); rect(ctx, C.lgreen, x + 5, y + 1, 1, 3); rect(ctx, C.lgreen, x + 1, y + 5, 3, 1); px(ctx, C.yellow, x + 5, y + 4); }

/**
 * Stranska plošča v slogu C64 (64×224) ali tanek HUD nad poljem (160×12).
 * o: { layout: 'side'|'top', best }
 */
export function drawPanel(ctx, s, o = {}) {
  const L = levelDef(s);
  const p = s.ps[o.me | 0] || s.ps[0];
  const coop = s.ps.length > 1;
  if (o.layout === 'top') {
    rect(ctx, C.blue, 0, 0, W, 12);
    rect(ctx, C.lblue, 0, 11, W, 1);
    drawText(ctx, String(coop ? p.score : s.score).padStart(7, '0'), 2, 2, C.white);
    for (let i = 0; i < Math.min(4, Math.max(0, p.lives)); i++) lifeIcon(ctx, 62 + i * 9, 2);
    if (s.infLoops) drawText(ctx, 'L∞', 100, 2, C.lgreen);
    else for (let i = 0; i < Math.min(5, p.loops); i++) loopIcon(ctx, 100 + i * 7, 3);
    drawText(ctx, L.daily ? 'D' : String(L.n), W - (L.n > 9 ? 13 : 9), 2, s.round > 1 ? C.orange : C.yellow);
    return;
  }
  const PW = 64;
  rect(ctx, C.blue, 0, 0, PW, H);
  rect(ctx, C.lblue, 0, 0, 2, H);
  const lab = (t, y) => drawText(ctx, t, 6, y, C.lblue);
  lab(coop ? 'TVOJE' : 'TOČKE', 8);
  drawText(ctx, String(coop ? p.score : s.score).padStart(7, '0'), 4, 18, C.white);
  lab(coop ? 'SKUPAJ' : 'REKORD', 34);
  drawText(ctx, String(coop ? s.score : Math.max(o.best || 0, s.mode === 'campaign' ? s.score : 0)).padStart(7, '0'), 4, 44, C.yellow);
  lab('NIVO', 60);
  drawText(ctx, L.daily ? 'DNEVNI' : String(L.n), 6, 70, C.white);
  if (s.round > 1) drawText(ctx, `K${s.round}`, 40, 70, C.orange);
  lab('LETALA', 86);
  for (let i = 0; i < Math.min(coop ? 4 : 6, Math.max(0, p.lives)); i++) lifeIcon(ctx, 6 + (i % (coop ? 4 : 3)) * 10, 96 + Math.floor(i / 3) * 10 * (coop ? 0 : 1));
  if (coop) { const q = s.ps[1 - (o.me | 0)]; drawText(ctx, `P${q.i + 1} ${q.away ? '-' : Math.max(0, q.lives)}`, 6, 108, q.out ? C.red : C.lgreen); }
  lab('SALTI', 120);
  if (s.infLoops) drawText(ctx, '∞', 6, 130, C.lgreen);
  else for (let i = 0; i < Math.min(9, p.loops); i++) loopIcon(ctx, 6 + (i % 5) * 9, 130 + Math.floor(i / 5) * 9);
  lab('MOČ', 152);
  const pl = powerLevel(p);
  for (let i = 0; i < 3; i++) rect(ctx, i < pl ? C.yellow : C.dgrey, 6 + i * 16, 162, 13, 5);
  const tags = [p.dbl ? 'D' : '-', p.wingL || p.wingR ? 'S' : '-', p.fan ? 'P' : '-'];
  drawText(ctx, tags.join(' '), 8, 172, C.white);
  if (s.lv) {
    lab('TARČE', 190);
    drawText(ctx, `${s.lv.kills}/${s.lv.total}`, 6, 200, C.white);
  }
  void FPS;
}
export const PANEL_W = 64;
