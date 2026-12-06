/* =====================================================================
   KAMNITO KOLO — izris 2. dela: teme 2. in 3. sveta, nove ovire, šefa Mrazoklun in Grabež v gnezdu,
   zemljevid med svetovi, zaključna sekvenca z odjavno špico, sled in kozmetika Kremena.
   Kliče ga draw.js (V = { camX, sy } — kamera pogleda); stanja simulacije nikoli ne spreminja.
   Ura ovir je s.ot (v 2. krogu teče hitreje kot s.t).
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { drawText } from '../../shared/retro/font.js';
import { rect, disc, ellipse, line, px, hashN } from '../../shared/retro/gfx.js';
import * as B from './balance.js';
import {
  kepaPos, crackState, lilyState, mamutState, zabaState, pteroPos, jajceState, geyserState,
} from './obstacles.js';
import { neckLift } from './ground.js';
import { cubeH } from './bosses/mrazoklun.js';
import { eggH as nestEggH } from './bosses/gnezdo.js';
import { drawGrabez } from './bosses/grabez.draw.js';
import { TRAIL_COLORS } from './skins.js';

const { W, H, SUB } = B;
export const WORLD_NAMES = ['KAMNIŠKA DOLINA', 'LEDENA DOBA', 'PRADAVNA MOČVIRJA'];

/** Teme 2. in 3. sveta (enaka oblika kot THEME v draw.js). */
export const THEME2 = {
  snezna:   { sky: [[C.lblue, 60], [C.cyan, 140]], far: C.lgrey, farHi: C.white, mid: 'snowpines', top: C.white, top2: C.lgrey, fill: C.lblue, dot: C.white, pit: C.black, cold: 1 },
  jezero:   { sky: [[C.lblue, 50], [C.cyan, 150]], far: C.purple, farHi: C.white, mid: 'icefield', top: C.cyan, top2: C.lblue, fill: C.blue, dot: C.cyan, pit: C.blue, cold: 1 },
  sveca:    { sky: [[C.black, 30], [C.blue, 170]], far: C.blue, farHi: C.lblue, mid: 'icecave', top: C.lblue, top2: C.cyan, fill: C.blue, dot: C.lblue, pit: C.black, cold: 1, cave: 1 },
  mamut:    { sky: [[C.lblue, 70], [C.cyan, 130]], far: C.lgrey, farHi: C.white, mid: 'herd', top: C.white, top2: C.lgrey, fill: C.brown, dot: C.lgrey, pit: C.black, cold: 1 },
  plaz:     { sky: [[C.blue, 40], [C.lblue, 60], [C.cyan, 100]], far: C.white, farHi: C.white, mid: 'snowpines', top: C.white, top2: C.lgrey, fill: C.lgrey, dot: C.white, pit: C.black, cold: 1 },
  prelaz:   { sky: [[C.purple, 40], [C.lblue, 60], [C.cyan, 100]], far: C.lgrey, farHi: C.white, mid: 'peaks', top: C.lblue, top2: C.white, fill: C.grey, dot: C.lgrey, pit: C.black, cold: 1 },
  mocvirje: { sky: [[C.lgreen, 70], [C.cyan, 130]], far: C.dgrey, farHi: C.green, mead: C.green, mid: 'swamp', top: C.green, top2: C.brown, fill: C.brown, dot: C.black, pit: C.black },
  bronto:   { sky: [[C.lblue, 60], [C.cyan, 140]], far: C.purple, farHi: C.lgreen, mead: C.green, mid: 'ferns', top: C.lgreen, top2: C.green, fill: C.brown, dot: C.orange, pit: C.black },
  liane:    { sky: [[C.green, 50], [C.lgreen, 150]], far: C.green, farHi: C.lgreen, mid: 'jungle', top: C.lgreen, top2: C.green, fill: C.brown, dot: C.orange, pit: C.black },
  para:     { sky: [[C.grey, 50], [C.lgrey, 150]], far: C.dgrey, farHi: C.white, mid: 'vents', top: C.orange, top2: C.brown, fill: C.brown, dot: C.black, pit: C.black },
  ptero:    { sky: [[C.blue, 40], [C.lblue, 60], [C.cyan, 100]], far: C.purple, farHi: C.lgrey, mid: 'cliffs', top: C.lgreen, top2: C.green, fill: C.grey, dot: C.dgrey, pit: C.black },
  vrh:      { sky: [[C.purple, 50], [C.red, 40], [C.orange, 110]], far: C.dgrey, farHi: C.black, mid: 'peak', top: C.grey, top2: C.dgrey, fill: C.dgrey, dot: C.black, pit: C.black },
};

/* ------------------------------------------------------------ bližnje ozadje */
/** Bližnja paralaksa za nove teme; vrne true, če je tip znan. */
export function drawMid2(ctx, th, off2, base, f, reduced, vy2) {
  switch (th.mid) {
    case 'snowpines':
      for (let i = -1; i < 12; i++) {
        const wi = Math.floor(off2 / 34) + i, x = Math.round(wi * 34 - off2 + hashN(wi * 7) * 12);
        const h = 36 + Math.round(hashN(wi * 3) * 30);
        rect(ctx, C.brown, x + 6, base - h + 10, 3, h);
        for (let j = 0; j < 4; j++) { rect(ctx, C.green, x + 7 - (j + 1) * 3, base - h + 4 + j * 8, (j + 1) * 6 + 1, 7); rect(ctx, C.white, x + 7 - (j + 1) * 3, base - h + 4 + j * 8, (j + 1) * 6 + 1, 2); }
      }
      return true;
    case 'icefield':
      rect(ctx, C.lblue, 0, base - 18, W, 4);
      for (let x = 0; x < W; x += 6) { const wx = Math.floor((x + off2) / 6); if (hashN(wx) < 0.3) rect(ctx, C.white, x, base - 18 + Math.round(hashN(wx + 3) * 3), 5, 1); }
      for (let i = -1; i < 5; i++) { const wi = Math.floor(off2 / 90) + i, x = Math.round(wi * 90 - off2 + hashN(wi) * 40); ellipse(ctx, C.white, x, base - 22, 14, 5); ellipse(ctx, C.lgrey, x + 3, base - 20, 9, 2); }
      return true;
    case 'icecave':
      for (let x = 0; x < W; x += 5) { const wx = Math.floor((x + off2) / 5); const h = 6 + Math.round(hashN(wx) * 26); for (let r = 0; r < h; r++) rect(ctx, r > h - 4 ? C.white : C.lblue, x + Math.floor(r * 2 / h), r, Math.max(1, 5 - Math.floor(r * 4 / h)), 1); }
      for (let i = -1; i < 6; i++) { const wi = Math.floor(off2 / 80) + i, x = Math.round(wi * 80 - off2 + hashN(wi) * 30); rect(ctx, C.blue, x, 0, 8 + Math.round(hashN(wi + 5) * 8), 200); rect(ctx, C.lblue, x, 0, 1, 200); }
      return true;
    case 'herd':
      for (let i = -1; i < 4; i++) {
        const wi = Math.floor(off2 / 120) + i, x = Math.round(wi * 120 - off2 + hashN(wi) * 50), y = base - 14;
        ellipse(ctx, C.dgrey, x, y - 10, 16, 9); disc(ctx, C.dgrey, x + 15, y - 12, 6);
        rect(ctx, C.dgrey, x - 10, y - 4, 4, 8); rect(ctx, C.dgrey, x + 6, y - 4, 4, 8);
        line(ctx, C.white, x + 19, y - 8, x + 23, y - 4);
      }
      return true;
    case 'peaks':
      for (let x = 0; x < W; x += 4) { const wx = Math.floor((x + off2) / 4); const t = (wx % 20) / 20, a = hashN(Math.floor(wx / 20)), b = hashN(Math.floor(wx / 20) + 1); const h = 30 + (a * (1 - t) + b * t) * 50; rect(ctx, C.lgrey, x, base - h, 4, 80); rect(ctx, C.white, x, base - h, 4, 6); }
      return true;
    case 'swamp':
      for (let i = -1; i < 9; i++) {
        const wi = Math.floor(off2 / 44) + i, x = Math.round(wi * 44 - off2 + hashN(wi * 5) * 16), h = 30 + Math.round(hashN(wi) * 30);
        rect(ctx, C.dgrey, x, base - h, 3, h + 10); line(ctx, C.dgrey, x + 1, base - h + 8, x - 8, base - h); line(ctx, C.dgrey, x + 2, base - h + 14, x + 10, base - h + 6);
      }
      for (let x = 0; x < W; x += 3) { const wx = Math.floor((x + off2) / 3); if (hashN(wx) < 0.35) rect(ctx, C.green, x, base + 2 - Math.round(hashN(wx + 9) * 10), 1, 20); }
      if (!reduced) for (let i = 0; i < 5; i++) { const t = (f * 0.3 + i * 64) % W; rect(ctx, C.lgreen, Math.round(W - t), base - 6 + (i & 1) * 2, 18, 1); }
      return true;
    case 'ferns':
      for (let i = -1; i < 10; i++) {
        const wi = Math.floor(off2 / 40) + i, x = Math.round(wi * 40 - off2 + hashN(wi * 3) * 14);
        for (let j = -3; j <= 3; j++) line(ctx, C.green, x, base + 6, x + j * 5, base - 10 - (3 - Math.abs(j)) * 3);
      }
      return true;
    case 'jungle':
      for (let i = -1; i < 8; i++) {
        const wi = Math.floor(off2 / 50) + i, x = Math.round(wi * 50 - off2 + hashN(wi * 7) * 20);
        rect(ctx, C.brown, x, 0, 7, base + 20); rect(ctx, C.orange, x + 1, 0, 1, base + 20);
        for (let j = 0; j < 3; j++) { const vx = x + 10 + j * 9; line(ctx, C.green, vx, 0, vx + Math.round(Math.sin(j + wi) * 3), 30 + j * 14 + Math.round(hashN(wi + j) * 20)); }
      }
      for (let x = 0; x < W; x += 6) { const wx = Math.floor((x + off2) / 6); disc(ctx, hashN(wx) < 0.5 ? C.green : C.lgreen, x, Math.round(hashN(wx + 2) * 10), 7); }
      return true;
    case 'vents':
      for (let i = -1; i < 6; i++) {
        const wi = Math.floor(off2 / 70) + i, x = Math.round(wi * 70 - off2 + hashN(wi) * 30);
        for (let j = 0; j < 8; j++) rect(ctx, C.dgrey, x - j * 2, base - 20 + j * 3, 8 + j * 4, 3);
        if (!reduced) for (let j = 0; j < 4; j++) { const t = (f * 0.4 + j * 14 + wi * 9) % 56; disc(ctx, C.white, x + 4 + Math.round(Math.sin(t * 0.1 + j) * 4), base - 22 - t, 2 + Math.floor(t / 14)); }
      }
      return true;
    case 'peak': {
      const vx = Math.round(240 - off2 * 0.1 % 400), vy = 40 + vy2 / 2;
      for (let i = 0; i < 90; i++) rect(ctx, C.dgrey, vx - i, vy + i, i * 2 + 6, 1);
      for (let i = 0; i < 6; i++) line(ctx, C.grey, vx - 6 - i * 12, vy + 10 + i * 14, vx + 8 + i * 12, vy + 16 + i * 14);
      ellipse(ctx, C.brown, vx + 3, vy - 2, 12, 4); for (let i = -10; i < 14; i += 3) line(ctx, C.orange, vx + i, vy - 5, vx + i + 3, vy + 1);
      return true;
    }
  }
  return false;
}

/* ------------------------------------------------------------ tla: površine in vrat */
/** Barve površine za segment (sneg, led, blato) ali null. */
export function surfaceColors(t) {
  if (t === 'snow') return { top: C.white, top2: C.white, fill: C.lgrey };
  if (t === 'ice') return { top: C.cyan, top2: C.white, fill: C.lblue };
  if (t === 'mud') return { top: C.brown, top2: C.black, fill: C.brown };
  return null;
}
/** Okras površine (zameti, lesk ledu, mehurčki blata). */
export function drawSurface(ctx, g, a, b, x0, y, f, reduced) {
  if (g.t === 'snow') for (let x = Math.ceil(a / 12) * 12; x < b; x += 12) { const n = hashN(x); ellipse(ctx, C.white, x - x0 + 4, y - 1, 5 + Math.round(n * 3), 2); }
  else if (g.t === 'ice') for (let x = Math.ceil(a / 16) * 16; x < b; x += 16) { rect(ctx, C.white, x - x0 + Math.round(hashN(x) * 8), y + 4, 6, 1); px(ctx, C.white, x - x0 + 3, y + 7); }
  else if (g.t === 'mud') for (let x = Math.ceil(a / 10) * 10; x < b; x += 10) { const q = (reduced ? 0 : f >> 4) + (x >> 3); if (q % 5 === 0) disc(ctx, C.dgrey, x - x0 + 2, y + 1, 1); else rect(ctx, C.dgrey, x - x0, y + 5 + Math.round(hashN(x) * 8), 3, 1); }
}
/** Vrat brontozavra: tla, ki se premikajo (glava na levi pije in se dvigne). */
export function drawNeck(ctx, g, a, b, x0, sy, t) {
  const lift = neckLift(g, t) / SUB;
  const ha = g.h0 + lift, hb = g.h1, w = g.x1 - g.x0;
  for (let x = a; x < b; x++) {
    const h = ha + (hb - ha) * (x - g.x0) / w, y = sy(h);
    rect(ctx, C.green, x - x0, y, 1, H - y);
    rect(ctx, C.lgreen, x - x0, y, 1, 2);
    if ((x * 7 + 3) % 11 === 0) rect(ctx, C.lgreen, x - x0, y + 5 + (x % 3), 1, 2);
    if (x % 5 === 0) px(ctx, C.dgrey, x - x0, y + 10);
  }
  if (g.x0 >= a - 1 && g.x0 <= b) {
    const X = g.x0 - x0, y = sy(ha);
    ellipse(ctx, C.green, X - 4, y + 4, 8, 5); rect(ctx, C.lgreen, X - 10, y + 1, 10, 1);
    px(ctx, C.black, X - 6, y + 2); rect(ctx, C.dgrey, X - 12, y + 7, 4, 1);
  }
}

/* ------------------------------------------------------------ ovire 2. dela */
const K = { x: 0, r: 0, h: 0 };
/** Izris ovire 2. dela; vrne true, če jo je narisal. V = { camX, sy }. */
export function drawObstacle2(ctx, q, X, G, s, j, f, red, V, theme) {
  const t = s.ot ?? s.t, tr = s.trig[j];
  switch (q.type) {
    case 'kepa': {
      kepaPos(q, t, tr, K);
      const r = K.r / SUB, x = K.x / SUB - V.camX;
      disc(ctx, C.white, x + r, G - r, r); disc(ctx, C.lgrey, x + r + 1, G - r + 1, Math.max(1, r - 2)); disc(ctx, C.white, x + r - 1, G - r - 1, Math.max(1, r - 3));
      if (tr >= 0 && !red) px(ctx, C.white, Math.round(x - 2), G - 1 - ((f >> 2) & 1));
      return true;
    }
    case 'razpoka': {
      const st = crackState(q, t, tr), cold = theme !== 'ptero' && theme !== 'vrh' && theme !== 'mocvirje';
      const c1 = cold ? C.cyan : C.grey, c2 = cold ? C.white : C.lgrey, c3 = cold ? C.lblue : C.dgrey;
      if (st === 2) {
        const d = t - tr - (q.warn ?? B.OBS.razpoka.warn);
        if (d < 40) for (let i = 0; i < q.w; i += 6) rect(ctx, c1, X + i + (i & 4 ? 1 : -1) * (d >> 3), G + 1 + d * d / 30 + (i % 4), 5, 3);
        return true;
      }
      const sh = st === 1 && !red ? ((f >> 1) & 1) : 0;
      rect(ctx, c1, X, G + sh, q.w, 5); rect(ctx, c2, X, G + sh, q.w, 1); rect(ctx, c3, X, G + 4 + sh, q.w, 1);
      if (st === 1) for (let i = 4; i < q.w; i += 9) { line(ctx, C.black, X + i, G + sh, X + i + 3, G + 4 + sh); px(ctx, red ? C.red : C.black, X + i + 2, G + 2 + sh); }
      return true;
    }
    case 'mamut': return drawMammoth(ctx, q, X, G, mamutState(q, t), f, red), true;
    case 'plaz':
      if (X > -40 && X < W) { rect(ctx, C.brown, X, G - 26, 2, 26); rect(ctx, C.white, X - 7, G - 30, 16, 8); drawText(ctx, '!', X - 3, G - 30, C.red); }
      return true;
    case 'lokvanj': {
      const st = lilyState(q, t, tr), wy = G + 1;
      if (st === 2) { if (!red) rect(ctx, C.cyan, X + 6 + ((f >> 3) & 3), wy + 2, 16, 1); return true; }
      const dip = st === 1 ? (red ? 2 : 1 + ((f >> 2) & 1)) : 0;
      ellipse(ctx, st === 1 ? C.green : C.lgreen, X + 15, wy + dip, 15, 2); rect(ctx, C.green, X + 15, wy - 1 + dip, 6, 1);
      disc(ctx, C.pink, X + 9, wy - 2 + dip, 2); px(ctx, C.yellow, X + 9, wy - 2 + dip);
      return true;
    }
    case 'zaba': {
      const st = zabaState(q, t, K), y = G - K.h / SUB;
      if (st === 1 && !red) disc(ctx, C.yellow, X + 6, y - 3, 2 + ((f >> 2) & 1));
      ellipse(ctx, C.green, X + 4, y - 3, 4, 3); disc(ctx, C.lgreen, X + 2, y - 6, 2); disc(ctx, C.lgreen, X + 6, y - 6, 2);
      px(ctx, C.black, X + 2, y - 6); px(ctx, C.black, X + 6, y - 6);
      if (st === 2) { line(ctx, C.green, X, y - 1, X - 3, y + 2); line(ctx, C.green, X + 8, y - 1, X + 11, y + 2); }
      if (st === 1) rect(ctx, red ? C.red : C.yellow, X + 2, G + 2, 4, 1);
      return true;
    }
    case 'liana': {
      const L = B.LIANA, ay = G - L.top;
      rect(ctx, C.brown, X - 30, ay - 6, 60, 4); rect(ctx, C.orange, X - 30, ay - 6, 60, 1);
      disc(ctx, C.green, X - 22, ay - 8, 6); disc(ctx, C.green, X + 20, ay - 9, 7); disc(ctx, C.lgreen, X + 2, ay - 10, 5);
      if (s.k.sw === j) return true;           // vrv nariše Kremen (drži jo)
      const sway = red ? 0 : Math.round(Math.sin(f * 0.05 + q.x) * 3);
      line(ctx, C.green, X, ay, X + sway, ay + L.len); line(ctx, C.lgreen, X + 1, ay, X + 1 + sway, ay + L.len);
      disc(ctx, C.green, X + sway, ay + L.len, 2);
      return true;
    }
    case 'dvig': {
      const st = geyserState(q, t);
      rect(ctx, C.dgrey, X - 2, G - 5, 16, 5); rect(ctx, C.lblue, X + 2, G - 5, 8, 2);
      if (st === 1) for (let i = 0; i < 3; i++) { const tt = red ? 2 : (f + i * 4) % 9; px(ctx, C.white, X + 3 + i * 3, G - 6 - tt); }
      if (st === 2) {
        const hgt = 46;
        for (let y = 0; y < hgt; y += 2) rect(ctx, (y >> 1) + (red ? 0 : f >> 1) & 1 ? C.white : C.cyan, X + 1 + ((y >> 3) & 1), G - 5 - y, 10, 2);
        disc(ctx, C.white, X + 6, G - 5 - hgt, 7);
      }
      return true;
    }
    case 'para': return true;                    // oblaki pare so v sprednji plasti (drawSteam)
    case 'ptero': {
      if (tr < 0) return true;
      for (let k2 = 0; k2 < (q.n || 1); k2++) {
        pteroPos(q, t, tr, k2, K);
        const x = K.x / SUB - V.camX, y = G - K.h / SUB;
        if (x < -20 || x > W + 10) continue;
        ellipse(ctx, C.black, x + 7, G, Math.max(2, 7 - Math.floor(K.h / SUB / 10)), 1);
        drawPtero(ctx, x, y, f + k2 * 5, red);
      }
      return true;
    }
    case 'jajce': {
      const h = jajceState(q, t, tr);
      if (h === -1) return true;
      if (h === -2) { ellipse(ctx, C.black, X + 4, G, 2 + ((t - tr) >> 3), 1); return true; }
      const y = G - h / SUB;
      ellipse(ctx, C.white, X + 4, y - 5, 4, 5); px(ctx, C.lblue, X + 3, y - 7); px(ctx, C.lblue, X + 5, y - 4);
      if (h === 0) ellipse(ctx, C.black, X + 4, G, 4, 1);
      return true;
    }
    case 'stena': {
      if (tr >= 0) {
        const d = t - tr;
        if (d < 50) for (let i = 0; i < 10; i++) rect(ctx, i & 1 ? C.white : C.cyan, X + 4 + (i - 4) * d / 6, G - 10 - i * 11 + d * d / 40, 4, 4);
        return true;
      }
      drawIceWall(ctx, X, G, B.OBS.stena.h, f, red);
      return true;
    }
  }
  return false;
}

function drawIceWall(ctx, X, G, h, f, red) {
  rect(ctx, C.cyan, X, G - h, 10, h); rect(ctx, C.white, X, G - h, 2, h); rect(ctx, C.lblue, X + 8, G - h, 2, h);
  for (let y = 8; y < h; y += 13) line(ctx, C.white, X + 2, G - y, X + 7, G - y - 4);
  if (!red && (f >> 4) & 1) px(ctx, C.white, X + 5, G - h + 6 + ((f >> 2) & 7));
}

function drawMammoth(ctx, q, X, G, st, f, red) {
  const M = B.OBS.mamut, w = q.w || M.w;
  if (st === 0) return;
  if (st === 1) {                                         // prihaja: senca, tresenje, opozorilo
    ellipse(ctx, C.dgrey, X + w / 2, G, w / 2, 2);
    if (red || (f >> 3) & 1) { rect(ctx, C.yellow, X + w / 2 - 6, G - 40, 12, 12); drawText(ctx, '!', X + w / 2 - 3, G - 38, C.red); }
    return;
  }
  const step = red ? 0 : ((f >> 3) & 1) * 2;
  const top = G - M.top, belly = G - M.belly;
  const far = st === 3;                                    // nad potjo: noge ob strani (zatemnjene)
  const legC = far ? C.dgrey : C.brown;
  for (const lx of [X + 4, X + 16, X + w - 26, X + w - 14]) rect(ctx, legC, lx, belly - 2, 9, G - belly + 2 - (lx & 8 ? step : 0));
  ellipse(ctx, C.brown, X + w / 2, Math.round((top + belly) / 2) + 2, w / 2, Math.round((belly - top) / 2) + 2);
  ellipse(ctx, C.orange, X + w / 2 - 4, top + 14, w / 2 - 8, 8);
  for (let i = 4; i < w - 4; i += 5) line(ctx, C.orange, X + i, belly - 4, X + i + 1, belly + 2);
  disc(ctx, C.brown, X - 4, top + 22, 13); disc(ctx, C.orange, X - 6, top + 16, 5);
  px(ctx, C.black, X - 10, top + 20);
  line(ctx, C.white, X - 12, top + 30, X - 22, top + 36); line(ctx, C.white, X - 22, top + 36, X - 24, top + 31);
  line(ctx, C.brown, X - 14, top + 26, X - 18, belly + 8); line(ctx, C.brown, X - 13, top + 26, X - 17, belly + 8);
  if (st === 3) rect(ctx, C.black, X + 6, belly, w - 12, 1);
}

function drawPtero(ctx, x, y, f, red) {
  const up = red ? 0 : (f >> 3) & 1;
  x = Math.round(x); y = Math.round(y);
  ellipse(ctx, C.purple, x + 7, y - 4, 6, 3);
  line(ctx, C.purple, x + 1, y - 5, x - 4, y - 8); rect(ctx, C.yellow, x - 8, y - 9, 5, 1);
  px(ctx, C.white, x + 1, y - 6);
  if (up) { line(ctx, C.lblue, x + 4, y - 6, x + 10, y - 16); line(ctx, C.lblue, x + 10, y - 16, x + 14, y - 6); }
  else { line(ctx, C.lblue, x + 4, y - 3, x + 10, y + 4); line(ctx, C.lblue, x + 10, y + 4, x + 15, y - 3); }
  line(ctx, C.purple, x + 13, y - 4, x + 18, y - 2);
}

/** Oblaki pare (zakrijejo pogled) — sprednja plast nad Kremenom. */
export function drawSteam(ctx, s, R, V, f, red) {
  for (const q of R.obs) {
    if (q.type !== 'para') continue;
    const X = q.x - V.camX;
    if (X > W || X + q.w < -30) continue;
    const G = V.sy(q.gy);
    for (let i = 0; i < q.w; i += 14) {
      const dy = red ? 0 : Math.round(Math.sin((f + i * 3) * 0.04) * 4);
      const r = 10 + Math.round(hashN(q.x + i) * 8);
      ctx.globalAlpha = 0.75;
      disc(ctx, C.white, X + i + 6, G - 26 + dy - Math.round(hashN(q.x + i + 1) * 12), r);
      ctx.globalAlpha = 0.5;
      disc(ctx, C.lgrey, X + i + 12, G - 14 + dy, r - 4);
      ctx.globalAlpha = 1;
    }
  }
}

/* ------------------------------------------------------------ šefa 2. dela */
/** Mrazoklun in njegove kocke/stena. b = s.boss, gy = zaslonska višina tal pri šefu. */
export function drawMrazoklun(ctx, b, V, sy, groundAt, f, red) {
  for (const c of b.cubes) {
    if (!c.on) continue;
    const cx = c.x / SUB - V.camX, g = sy(groundAt(c.x / SUB)), h = cubeH(c);
    if (h === -1) ellipse(ctx, C.black, cx + 5, g, 3 + (c.t >> 3), 1);
    else if (h >= 0) { const y = g - h / SUB - 10; rect(ctx, C.cyan, cx, y, 10, 10); rect(ctx, C.white, cx, y, 10, 2); rect(ctx, C.lblue, cx + 8, y, 2, 10); ellipse(ctx, C.black, cx + 5, g, 5, 1); }
    else for (let i = 0; i < 4; i++) px(ctx, C.white, cx + i * 3, g - 1 - (i & 1));
  }
  if (b.st === 'wall' && !b.out) { const wx = b.wx / SUB - V.camX; drawIceWall(ctx, wx, sy(groundAt(b.wx / SUB)), B.OBS.stena.h, f, red); }
  const x = Math.round(b.x / SUB - V.camX), g = sy(groundAt(b.x / SUB));
  const y = g - 70 - (b.out ? Math.min(120, b.t) : 0) + (red ? 0 : Math.round(Math.sin(f * 0.08) * 3));
  if (x < -40 || x > W + 40) return;
  const flap = red ? 0 : (f >> 3) & 1;
  // telo, krila, rep, glava s kljunom iz ledene sveče
  line(ctx, C.lblue, x + 14, y, x + 30, y + 4); line(ctx, C.white, x + 30, y + 4, x + 36, y + 2);
  ellipse(ctx, C.lblue, x + 10, y, 12, 6); ellipse(ctx, C.white, x + 8, y + 2, 8, 3);
  if (flap) { line(ctx, C.white, x + 6, y - 4, x + 14, y - 20); line(ctx, C.white, x + 14, y - 20, x + 20, y - 4); line(ctx, C.cyan, x + 8, y - 4, x + 14, y - 16); }
  else { line(ctx, C.white, x + 6, y + 2, x + 14, y + 14); line(ctx, C.white, x + 14, y + 14, x + 20, y + 2); }
  disc(ctx, C.lblue, x - 2, y - 4, 5); px(ctx, C.red, x - 4, y - 6); px(ctx, C.white, x - 2, y - 9);
  for (let i = 0; i < 9; i++) rect(ctx, i < 6 ? C.cyan : C.white, x - 7 - i, y - 4 + (i >> 2), 1, Math.max(1, 3 - (i >> 2)));
  for (let i = 0; i < 3; i++) rect(ctx, C.white, x + 2 + i * 3, y - 10 - (i & 1) * 2, 1, 4);
  if (b.st === 'call' && (red || (f >> 2) & 1)) drawText(ctx, 'ZALET!', x - 14, y - 26, C.yellow, { shadow: C.black });
}

/** Grabež v gnezdu: tek z jajci, vaba, napad; na koncu žar nad prepadom. */
export function drawNest(ctx, b, V, sy, groundAt, f, red) {
  for (const e of b.eggs) if (e.on) { const ex = e.x / SUB - V.camX, ey = sy(groundAt(e.x / SUB)) - nestEggH(e) / SUB; ellipse(ctx, C.white, ex + 4, ey - 5, 4, 5); px(ctx, C.lblue, ex + 3, ey - 7); px(ctx, C.lblue, ex + 5, ey - 4); }
  const bx = b.x / SUB - V.camX, gy = sy(groundAt(b.x / SUB));
  if (b.st === 'zar' || b.out) {
    const gx = b.gx / SUB - V.camX, g = sy(groundAt(b.gx / SUB - 2));
    if (b.st === 'zar') { rect(ctx, C.black, gx, g, B.NEST.gap, H - g); rect(ctx, C.dgrey, gx, g, 2, H - g); rect(ctx, C.dgrey, gx + B.NEST.gap - 2, g, 2, H - g); }
    const zx = b.zx / SUB - V.camX, zy = g - b.zh / SUB;
    if (!b.out) {
      disc(ctx, C.red, zx + 5, zy - 5, 5); disc(ctx, red ? C.orange : (f >> 2) & 1 ? C.yellow : C.orange, zx + 5, zy - 6, 3);
      if (!red) for (let i = 0; i < 3; i++) px(ctx, C.yellow, zx + 3 + i * 2, zy - 11 - ((f + i * 3) % 6));
    }
    drawGrabez(ctx, bx, gy, { dir: 1, pose: 'fly', f, zar: false, reduced: red, flyY: Math.min(90, (b.zt || b.t) * 0.8) });
    return;
  }
  const pose = b.st === 'feint' ? 'turn' : b.st;
  drawGrabez(ctx, bx, gy, { dir: b.st === 'charge' || b.st === 'turn' || b.st === 'feint' ? -1 : 1, pose, f, zar: true, reduced: red, flyY: 0 });
  if (b.st === 'feint' && (red || (f >> 3) & 1)) drawText(ctx, '?', bx + 10, gy - 40, C.yellow, { shadow: C.black });
}

/* ------------------------------------------------------------ Kremen: kozmetika in sled */
/** Delci sledi za kolesom (iz ure, brez stanja). */
export function drawTrail(ctx, x, y, k, f, skin, red) {
  if (red || k.air || !skin) return;
  const cols = TRAIL_COLORS[skin.trail] || TRAIL_COLORS.prah;
  const n = Math.max(1, k.gear - 1);
  for (let i = 0; i < n; i++) {
    const a = (f * 3 + i * 17) % 24;
    const dx = -6 - a, dy = skin.trail === 'snezinke' || skin.trail === 'listje' ? -((a * (i + 2)) % 9) : -((a >> 2) & 3);
    px(ctx, cols[(i + (f >> 2)) & 1], Math.round(x + dx), Math.round(y - 1 + dy));
  }
}
/** Kapa iz trgovine (mamutova lobanja, pero). */
export function drawCap(ctx, x, y, cap) {
  if (cap === 'lobanja') { rect(ctx, C.white, x - 4, y - 26, 10, 3); rect(ctx, C.lgrey, x - 4, y - 24, 10, 1); px(ctx, C.black, x - 1, y - 25); px(ctx, C.black, x + 3, y - 25); line(ctx, C.white, x + 6, y - 24, x + 9, y - 20); }
  else if (cap === 'pero') { line(ctx, C.red, x - 2, y - 26, x - 6, y - 32); line(ctx, C.red, x - 1, y - 26, x - 4, y - 33); }
}

/* ------------------------------------------------------------ zemljevid med svetovi */
const NODES = Array.from({ length: 18 }, (_, i) => ({ x: 22 + Math.round(i * 16.2), y: 112 + Math.round(Math.sin(i * 0.95) * 26) }));
/** Zemljevid: pikčasta pot čez tri svetove, Kremen se pelje od odseka n do n + 1. */
export function drawMap(ctx, s, f, red, drawKremen) {
  const n = s.sec.n, w = Math.min(2, Math.floor(n / 6));
  rect(ctx, C.brown, 0, 0, W, H);
  rect(ctx, C.orange, 6, 30, W - 12, H - 40);
  // pokrajine treh svetov
  rect(ctx, C.lgreen, 8, 60, 98, 110); rect(ctx, C.white, 106, 60, 106, 110); rect(ctx, C.green, 212, 60, 100, 110);
  for (let i = 0; i < 6; i++) { disc(ctx, C.green, 20 + i * 15, 70 + (i & 1) * 6, 5); px(ctx, C.white, 130 + i * 14, 70 + (i & 1) * 8); rect(ctx, C.dgrey, 222 + i * 14, 66 + (i & 1) * 6, 2, 10); }
  for (let i = 0; i < 20; i++) rect(ctx, C.red, 82 + i, 162 - i, 24 - i * 2 > 0 ? 24 - i * 2 : 1, 1);
  for (let i = 0; i < 24; i++) rect(ctx, C.dgrey, 290 - i, 74 + i, i * 2 + 2, 1);
  for (let i = 0; i < 18; i++) rect(ctx, C.lblue, 178 - i, 84 + i, i * 2 + 2, 1);
  // pikčasta pot
  for (let i = 0; i < 17; i++) {
    const a = NODES[i], b = NODES[i + 1];
    for (let t = 0; t < 1; t += 0.2) px(ctx, i < n - 1 ? C.red : C.black, Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t));
  }
  NODES.forEach((p, i) => { disc(ctx, i < n ? C.red : C.black, p.x, p.y, (i + 1) % 6 === 0 ? 3 : 2); if ((i + 1) % 6 === 0) px(ctx, C.yellow, p.x, p.y); });
  // Kremen potuje
  const p = Math.max(0, Math.min(1, (s.pt - 60) / 140)), a = NODES[Math.min(17, n - 1)], b = NODES[Math.min(17, n)];
  const kx = a.x + (b.x - a.x) * p, ky = a.y + (b.y - a.y) * p;
  drawKremen(ctx, kx, ky + 2, { x: Math.round(p * 400) * SUB, air: 0, duck: 0, gear: 2 }, f);
  // naslovi
  rect(ctx, C.black, 0, 0, W, 26);
  drawText(ctx, `SVET ${w + 1}: ${WORLD_NAMES[w]}`, W / 2, 4, C.yellow, { align: 'center' });
  drawText(ctx, w === 1 ? 'GRABEŽ BEŽI ČEZ ZAMRZNJENO DOLINO ...' : 'GRABEŽ LETI PROTI SVOJEMU VRHU ...', W / 2, 15, C.white, { align: 'center' });
  if (s.pt > 200 && ((f >> 4) & 1 || red)) drawText(ctx, `NAPREJ NA ODSEK ${n + 1}!`, W / 2, 184, C.yellow, { align: 'center', shadow: C.black });
}

/* ------------------------------------------------------------ zaključna sekvenca in špica */
const fmt = fr => { const t = Math.round(fr / 6); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')},${t % 10}`; };
/**
 * Zaključna sekvenca (s.phase === 'ending', s.pt 0 … PHASE.ending): vrnitev v Kamnišče, vas ob žaru,
 * Kremen izdela drugo kolo (namig na dvokolo), nato odjavna špica s statistiko celotne Poti.
 */
export function drawFinale(ctx, s, f, red, drawKremen) {
  const t = s.pt;
  if (t >= 760) return drawCredits(ctx, s, f, t - 760, red);
  let y = 0;
  for (const [c, h] of [[C.blue, 40], [C.lblue, 60], [C.cyan, 100]]) { rect(ctx, c, 0, y, W, h); y += h; }
  rect(ctx, C.lgreen, 0, 150, W, 2); rect(ctx, C.brown, 0, 152, W, 48);
  const scroll = t < 260 ? Math.round((260 - t) * 1.2) : 0;
  // koče vasi Kamnišče
  for (let i = 0; i < 3; i++) { const x = 30 + i * 70 + scroll; if (x > W) continue; rect(ctx, C.brown, x, 124, 34, 26); for (let j = 0; j < 12; j++) rect(ctx, C.orange, x - 4 + j, 124 - j, 42 - j * 2, 1); rect(ctx, C.black, x + 13, 136, 8, 14); }
  // ognjišče
  const fx = 248 + scroll, lit = t > 300, fl = red ? 0 : (f >> 3) & 1;
  if (fx < W + 20) {
    rect(ctx, C.grey, fx - 12, 144, 24, 6);
    if (lit) { disc(ctx, C.red, fx, 136, 8); disc(ctx, fl ? C.yellow : C.orange, fx, 134, 4); if (!red) for (let i = 0; i < 4; i++) px(ctx, C.yellow, fx - 3 + i * 2, 126 - ((f + i * 5) % 12)); }
  }
  // vaščani plešejo ob žaru
  if (t > 320) for (let i = 0; i < 4; i++) {
    const vx = 150 + i * 22 + (i > 1 ? 50 : 0), hop = red ? 0 : Math.abs(Math.round(Math.sin(f * 0.15 + i) * 4));
    rect(ctx, i & 1 ? C.orange : C.brown, vx, 140 - hop, 6, 10); disc(ctx, C.pink, vx + 3, 136 - hop, 3); rect(ctx, C.black, vx + 1, 133 - hop, 5, 2);
  }
  // Kremen pripelje žar, nato kleše drugo kolo
  if (t < 300) {
    const kx = Math.min(232, 20 + t * 0.9);
    drawKremen(ctx, kx, 150, { x: Math.round(t * 2) * SUB, air: 0, duck: 0, gear: 3 }, f);
    disc(ctx, C.red, kx + 8, 126, 3); px(ctx, C.yellow, kx + 8, 125);
  } else if (t < 560) {
    drawKremen(ctx, 110, 150, { x: 0, air: 0, duck: 0, gear: 1 }, f);
    const done = Math.min(1, (t - 380) / 160), hammer = red ? 0 : (f >> 3) & 1;
    if (t > 380) { disc(ctx, C.dgrey, 128, 145, 5); disc(ctx, C.grey, 128, 145, Math.max(1, Math.round(4 * done))); rect(ctx, C.black, 127, 144, 2, 2); }
    line(ctx, C.brown, 118, 132 + hammer * 3, 124, 138 + hammer * 3); rect(ctx, C.grey, 123, 137 + hammer * 3, 4, 3);
    if (!red && hammer) px(ctx, C.yellow, 126, 140);
  } else {
    // dve kolesi drug za drugim … namig na dvokolo
    const x = 100 + Math.min(80, (t - 560) * 0.6);
    disc(ctx, C.dgrey, x - 12, 145, 5); disc(ctx, C.grey, x - 12, 145, 4); line(ctx, C.orange, x - 12, 145, x, 138);
    drawKremen(ctx, x, 150, { x: Math.round(t * 2) * SUB, air: 0, duck: 0, gear: 2 }, f);
    if (t > 620) drawText(ctx, 'DVE KOLESI? TO BO NEKOČ ZELO MODERNO ...', W / 2, 176, C.white, { align: 'center', shadow: C.black });
  }
  drawText(ctx, t < 300 ? 'KREMEN SE VRAČA V KAMNIŠČE ...' : 'ŽAR SPET GORI SREDI VASI!', W / 2, 14, C.yellow, { align: 'center', shadow: C.black });
  if (t > 380 && t < 560) drawText(ctx, 'IN KREMEN IZKLESA ŠE ENO KOLO ...', W / 2, 28, C.white, { align: 'center', shadow: C.black });
}

function drawCredits(ctx, s, f, t, red) {
  rect(ctx, C.black, 0, 0, W, H);
  if (!red) for (let i = 0; i < 30; i++) px(ctx, i % 3 ? C.grey : C.white, (i * 53) % W, (i * 37 + (f >> 2)) % H);
  const fruits = s.fruits | 0, bosses = (s.bosses || []).length;
  const rows = [
    ['KAMNITO KOLO', C.yellow], ['', 0], ['POT JE PREVOŽENA!', C.lgreen], ['', 0],
    [`KROG ${s.round}`, C.white], [`TOČKE ${s.score}`, C.white], [`ČAS ${fmt(s.total)}`, C.white],
    [`PADCI ${s.falls}`, C.white], [`SADEŽI ${fruits}`, C.white], [`ŠEFI ${bosses}/3`, C.white],
    [`METRI ${s.meters | 0}`, C.white], ['', 0],
    ['KREMEN · GRABEŽ · MRAZOKLUN', C.lblue], ['IGRA IZ ZBIRKE MINI GAMES', C.lblue], ['', 0],
    [s.mode === 'moderna' ? 'HVALA ZA IGRO!' : `${s.round + 1}. KROG: OVIRE HITREJE, TOČKE ×2`, C.yellow],
  ];
  const y0 = Math.max(10, 200 - t * 0.6);
  rows.forEach(([txt, c], i) => { if (txt) drawText(ctx, txt, W / 2, Math.round(y0 + i * 11), c, { align: 'center' }); });
}

/** Napis ob začetku odseka v 2. krogu / na začetku sveta (pod uvodnim okvirjem). */
export function introExtra(s) {
  const parts = [];
  if (s.round > 1) parts.push(`KROG ${s.round}`);
  const n = s.sec.n;
  if (s.mode !== 'dnevna' && (n - 1) % 6 === 0) parts.push(`SVET ${Math.ceil(n / 6)}`);
  if (s.mode === 'dnevna' && s.sec.world) parts.push(WORLD_NAMES[s.sec.world - 1]);
  return parts.join(' · ');
}
