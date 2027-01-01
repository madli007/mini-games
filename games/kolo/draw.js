/* =====================================================================
   KAMNITO KOLO — izris (Canvas 2D, polje 320×200, 16 barv). Bere stanje simulacije, nikoli ga ne spreminja.
   Lastno stanje pogleda (kamera, delci, napisi točk) je le za izris.
   Plasti: nebo → daljna paralaksa → bližnja paralaksa → tla (višinski profil) → ovire → valeči kamen →
   Grabež → ghost → Kremen → delci → tema jame (bakla) → napisi (uvod odseka, seštevanje, konec).
   ===================================================================== */
import { PAL, C } from '../../shared/retro/palette.js';
import { drawText, textWidth } from '../../shared/retro/font.js';
import { sprite, rect, disc, ellipse, line, px, hashN } from '../../shared/retro/gfx.js';
import * as B from './balance.js';
import * as SP from './sprites.js';
import { profile, segIndex, heightPx } from './ground.js';
import { prepare, turtleState, logLeft, dropState, dropShadow, stalState, batPos, geyserState, boxes } from './obstacles.js';
import { jumpH } from './sim.js';
import { eggH } from './bosses/grabez.js';
import { drawGrabez } from './bosses/grabez.draw.js';
import {
  THEME2, drawMid2, surfaceColors, drawSurface, drawNeck, drawObstacle2, drawSteam, drawMrazoklun, drawNest,
  drawTrail, drawCap, drawMap, drawFinale, introExtra,
} from './draw2.js';
import { DEFAULT_SKIN, MARK_COLORS } from './skins.js';
import { BOSS_NAMES } from './bosses/index.js';

const { W, H, SUB, BASE_Y } = B;
const view = { camX: 0, camH: 0, scr: B.CAM.x, sid: '', lastX: 0, f: 0 };
const FX = Array.from({ length: 48 }, () => ({ on: false, kind: '', x: 0, y: 0, t: 0, text: '', c: 0, vx: 0, vy: 0 }));
let banner = { text: '', t: 0 };

const THEME = {
  gozd:    { sky: [[C.lblue, 70], [C.cyan, 130]], far: C.purple, farHi: C.lgreen, mead: C.green, mid: 'trees', top: C.lgreen, top2: C.green, fill: C.brown, dot: C.orange, pit: C.black },
  reka:    { sky: [[C.lblue, 50], [C.cyan, 150]], far: C.purple, farHi: C.lblue, mead: C.green, mid: 'reeds', top: C.lgreen, top2: C.green, fill: C.brown, dot: C.orange, pit: C.black },
  pecine:  { sky: [[C.lblue, 60], [C.cyan, 140]], far: C.purple, farHi: C.lgrey, mid: 'cliffs', top: C.lgrey, top2: C.grey, fill: C.dgrey, dot: C.grey, pit: C.black },
  jama:    { sky: [[C.black, 200]], far: C.dgrey, farHi: C.grey, mid: 'cave', top: C.grey, top2: C.dgrey, fill: C.dgrey, dot: C.black, pit: C.black },
  pobocje: { sky: [[C.blue, 30], [C.lblue, 50], [C.cyan, 120]], far: C.lgrey, farHi: C.white, mid: 'pines', top: C.green, top2: C.lgreen, fill: C.brown, dot: C.orange, pit: C.black },
  vulkan:  { sky: [[C.black, 40], [C.red, 50], [C.purple, 110]], far: C.dgrey, farHi: C.red, mid: 'volcano', top: C.red, top2: C.dgrey, fill: C.dgrey, dot: C.black, pit: C.black },
  ...THEME2,
};
const bossLabel = s => (BOSS_NAMES[s.sec.boss] || 'Grabež').toUpperCase();

/* ------------------------------------------------------------ delci in napisi */
function fx(kind, x, y, o = {}) {
  const f = FX.find(q => !q.on) || FX[0];
  f.on = true; f.kind = kind; f.x = x; f.y = y; f.t = 0; f.text = o.text || ''; f.c = o.c ?? C.white; f.vx = o.vx || 0; f.vy = o.vy || 0;
}
/** Dogodki koraka → delci (kliče engine po vsakem koraku). */
export function pushEvents(events, s) {
  const k = s.k, x = k.x / SUB, y = k.y / SUB;
  for (const e of events) {
    switch (e.t) {
      case 'pass': fx('text', x, y + 30, { text: e.nb ? '+100' : '+50', c: e.nb ? C.yellow : C.white }); break;
      case 'fruit': fx('text', e.x, e.y + 12, { text: '+100', c: C.yellow }); for (let i = 0; i < 6; i++) fx('spark', e.x + 4, e.y + 4, { vx: (i - 2.5) * 0.4, vy: 1 + (i & 1), c: C.red }); break;
      case 'life': banner = { text: 'DODATNO ŽIVLJENJE!', t: 100 }; break;
      case 'cp': if (s.mode === 'moderna') banner = { text: 'KONTROLNA TOČKA', t: 70 }; break;
      case 'die':
        if (e.why === 'voda' || e.why === 'lava') for (let i = 0; i < 10; i++) fx('drop', x, y - 4, { vx: (i - 4.5) * 0.35, vy: 1.5 + (i % 3) * 0.6, c: e.why === 'lava' ? C.orange : C.cyan });
        break;
      case 'bossHit': fx('text', x + 10, y + 40, { text: '+500', c: C.yellow }); banner = { text: `${s.boss?.kind === 'mrazoklun' ? 'STENA' : 'PRESKOK'} ${e.hits}/${e.need}!`, t: 70 }; break;
      case 'bossDown': banner = { text: e.zar ? 'ŽAR JE UJET!' : s.boss?.kind === 'mrazoklun' ? 'MRAZOKLUN ODLETI!' : 'GRABEŽ JE SPUSTIL ŽAR!', t: 120 }; break;
      case 'bossEscape': banner = { text: `${bossLabel(s)} JE POBEGNIL ...`, t: 120 }; break;
      case 'boss': banner = { text: `${bossLabel(s)}!`, t: 90 }; break;
      case 'zarFall': banner = { text: 'ŽAR PADA! UJEMI GA V SKOKU!', t: 110 }; break;
      case 'feint': banner = { text: 'VABA!', t: 40 }; break;
      case 'wallBreak': for (let i = 0; i < 10; i++) fx('spark', x + 12, y + 6 + i * 3, { vx: 0.5 + (i % 3) * 0.4, vy: 1 + (i & 1), c: i & 1 ? C.white : C.cyan }); fx('text', x + 10, y + 40, { text: 'ZALET!', c: C.cyan }); break;
      case 'slide': fx('text', x, y + 28, { text: 'DRSI ...', c: C.cyan }); break;
      case 'lift': for (let i = 0; i < 6; i++) fx('drop', x, y, { vx: (i - 2.5) * 0.3, vy: 1.5, c: C.white }); break;
      case 'round': banner = { text: `${e.round}. KROG — OVIRE SO HITREJŠE!`, t: 140 }; break;
      case 'land': if (!s.god) for (let i = 0; i < 3; i++) fx('dust', x - 4 + i * 4, y, { vx: (i - 1) * 0.3, vy: 0.3, c: C.lgrey }); break;
    }
  }
}

/* ------------------------------------------------------------ kamera */
const sy = h => Math.round(BASE_Y - (h - view.camH));
function updateView(s) {
  const k = s.k, kx = k.x / SUB;
  if (view.sid !== s.sec.id || Math.abs(kx - view.lastX) > 120) {
    view.sid = s.sec.id; view.camH = heightPx(s.sec, kx); view.scr = B.CAM.x - (k.gear - 1) * B.CAM.perGear;
    for (const f of FX) f.on = false;
  }
  view.lastX = kx;
  const tgt = B.CAM.x - (k.gear - 1) * B.CAM.perGear;
  view.scr += Math.sign(tgt - view.scr) * Math.min(0.5, Math.abs(tgt - view.scr));
  view.camX = Math.round(kx - view.scr);
  const gh = heightPx(s.sec, kx);
  view.camH += (gh - view.camH) * 0.08;
}

/* ------------------------------------------------------------ ozadje */
function drawSky(ctx, th, f, theme, reduced) {
  let y = 0;
  for (const [c, h] of th.sky) { rect(ctx, c, 0, y, W, h); y += h; }
  const vy = Math.round((view.camH) * 0.15);
  // daljno: gore / stene
  const off = view.camX * 0.15;
  ctx.fillStyle = PAL[th.far];
  for (let x = 0; x < W; x += 4) {
    const wx = Math.floor((x + off) / 4);
    const a = hashN(Math.floor(wx / 12)), b = hashN(Math.floor(wx / 12) + 1), t = (wx % 12) / 12;
    const h = 18 + (a * (1 - t) + b * t) * 42 + hashN(wx) * 3;
    ctx.fillRect(x, Math.round(120 - h + vy), 4, 200);
  }
  if (theme !== 'jama') {
    ctx.fillStyle = PAL[th.farHi];
    for (let x = 0; x < W; x += 4) {
      const wx = Math.floor((x + off) / 4);
      const a = hashN(Math.floor(wx / 12)), b = hashN(Math.floor(wx / 12) + 1), t = (wx % 12) / 12;
      const h = 18 + (a * (1 - t) + b * t) * 42 + hashN(wx) * 3;
      if (theme === 'pobocje' || theme === 'vulkan' || th.cold || theme === 'vrh') ctx.fillRect(x, Math.round(120 - h + vy), 4, theme === 'vulkan' || theme === 'vrh' ? 1 : th.cold ? 5 : 3);
    }
  }
  // bližnje
  const off2 = view.camX * 0.4, vy2 = Math.round(view.camH * 0.4);
  if (th.mead != null) { const my = 122 + vy2; rect(ctx, th.mead, 0, my, W, H - my); for (let x = 0; x < W; x += 4) { const wx = Math.floor((x + view.camX * 0.25) / 4); rect(ctx, C.lgreen, x, my - 1 - Math.round(hashN(wx) * 2), 4, 2); } }
  const base = 150 + vy2;
  if (th.mid === 'trees' || th.mid === 'pines') {
    for (let i = -1; i < 12; i++) {
      const wi = Math.floor(off2 / 36) + i, x = Math.round(wi * 36 - off2 + hashN(wi * 7) * 12);
      const h = 40 + Math.round(hashN(wi * 3) * 30);
      rect(ctx, C.brown, x + 6, base - h + 10, 3, h);
      if (th.mid === 'trees') { disc(ctx, C.green, x + 7, base - h + 6, 10); disc(ctx, C.lgreen, x + 4, base - h + 2, 4); }
      else for (let j = 0; j < 4; j++) rect(ctx, C.green, x + 7 - (j + 1) * 3, base - h + 4 + j * 8, (j + 1) * 6 + 1, 7);
    }
  } else if (th.mid === 'reeds') {
    for (let x = 0; x < W; x += 3) { const wx = Math.floor((x + off2) / 3); if (hashN(wx) < 0.4) rect(ctx, C.green, x, base - 6 - Math.round(hashN(wx + 9) * 14), 1, 30); }
  } else if (th.mid === 'cliffs') {
    for (let x = 0; x < W; x += 6) { const wx = Math.floor((x + off2) / 6); const h = 30 + Math.round(hashN(Math.floor(wx / 3)) * 40); rect(ctx, C.grey, x, base - h, 6, 80); rect(ctx, C.lgrey, x, base - h, 6, 2); }
  } else if (th.mid === 'cave') {
    // stalaktiti zgoraj in stebri
    for (let x = 0; x < W; x += 5) { const wx = Math.floor((x + off2) / 5); const h = 6 + Math.round(hashN(wx) * 22); rect(ctx, C.dgrey, x, 0, 5, h); }
    for (let i = -1; i < 6; i++) { const wi = Math.floor(off2 / 80) + i, x = Math.round(wi * 80 - off2 + hashN(wi) * 30); rect(ctx, C.dgrey, x, 0, 10 + Math.round(hashN(wi + 5) * 8), 200); }
  } else if (th.mid === 'volcano') {
    const vx = Math.round(220 - view.camX * 0.05 % 400);
    for (let i = 0; i < 60; i++) rect(ctx, C.black, vx - i * 2, 70 + i + vy2 / 2, i * 4 + 20, 1);
    rect(ctx, C.red, vx + 4, 70 + vy2 / 2, 12, 2);
    // dim
    for (let i = 0; i < 6; i++) { const t = (f * (reduced ? 0 : 0.2) + i * 12) % 70; disc(ctx, C.dgrey, vx + 10 + Math.round(Math.sin(i + t * 0.05) * 6) + t / 3, 66 - t + vy2 / 2, 4 + Math.round(t / 14)); }
  } else drawMid2(ctx, th, off2, base, f, reduced, vy2);
}

/* ------------------------------------------------------------ tla */
function drawGround(ctx, s, th, f, reduced) {
  const sec = s.sec, P = profile(sec);
  const x0 = view.camX, x1 = view.camX + W;
  if (x0 < 0) { const g = P.segs[0], y = sy(g.h0), w = Math.min(W, -x0); rect(ctx, th.fill, 0, y, w, H - y); rect(ctx, th.top, 0, y, w, 2); rect(ctx, th.top2, 0, y + 2, w, 1); }
  let i = segIndex(P, Math.max(0, x0) * SUB);
  for (; i < P.segs.length && P.segs[i].x0 < x1; i++) {
    const g = P.segs[i];
    const a = Math.max(x0, g.x0, 0), b = Math.min(x1, g.x1);
    if (b <= a) continue;
    const sxa = a - x0, w = b - a;
    const sc = surfaceColors(g.t);
    if (g.t === 'flat' || sc) {
      const y = sy(g.h0), c = sc || th;
      rect(ctx, c.fill, sxa, y, w, H - y); rect(ctx, c.top, sxa, y, w, 2); rect(ctx, c.top2, sxa, y + 2, w, 1);
      if (sc) drawSurface(ctx, g, a, b, x0, y, f, reduced);
    } else if (g.t === 'neck') {
      drawNeck(ctx, g, a, b, x0, sy, s.ot ?? s.t);
    } else if (g.t === 'slope') {
      for (let x = a; x < b; x++) {
        const h = g.h0 + (g.h1 - g.h0) * (x - g.x0) / (g.x1 - g.x0);
        const y = sy(h);
        rect(ctx, th.fill, x - x0, y, 1, H - y); rect(ctx, th.top, x - x0, y, 1, 2); rect(ctx, th.top2, x - x0, y + 2, 1, 1);
      }
    } else {
      const y = sy(g.h0);
      if (g.t === 'gap') {
        rect(ctx, th.pit, sxa, y, w, H - y);
        if (g.x0 >= x0) rect(ctx, th.top2, g.x0 - x0, y, 2, H - y);
        if (g.x1 <= x1) rect(ctx, th.top2, g.x1 - x0 - 2, y, 2, H - y);
      } else if (g.t === 'water') {
        const wy = y + B.OBS.waterDrop;
        const swamp = s.sec.theme === 'mocvirje';
        rect(ctx, th.fill, sxa, y, w, 6); rect(ctx, swamp ? C.green : th.cold ? C.blue : C.blue, sxa, wy, w, H - wy);
        if (swamp) for (let x = a; x < b; x += 6) if (hashN(x) < 0.3) rect(ctx, C.lgreen, x - x0, wy + 2 + Math.round(hashN(x + 1) * 8), 4, 1);
        for (let x = a; x < b; x += 2) if (((x >> 2) + (reduced ? 0 : f >> 4)) % 5 === 0) rect(ctx, C.cyan, x - x0, wy + ((x >> 3) & 1), 3, 1);
      } else {
        const ly = y + 4;
        rect(ctx, C.black, sxa, y, w, 4); rect(ctx, C.red, sxa, ly, w, H - ly);
        for (let x = a; x < b; x += 2) { const q = (x >> 1) + (reduced ? 0 : f >> 3); if (q % 7 === 0) rect(ctx, C.yellow, x - x0, ly + 1 + (q & 1), 2, 1); else if (q % 3 === 0) rect(ctx, C.orange, x - x0, ly, 2, 1); }
      }
    }
    // pikice v zemlji (pritrjene na svet)
    if (g.t === 'flat' || g.t === 'slope') {
      for (let x = Math.ceil(a / 8) * 8; x < b; x += 8) {
        const n = hashN(x);
        const h = g.t === 'flat' ? g.h0 : g.h0 + (g.h1 - g.h0) * (x - g.x0) / (g.x1 - g.x0);
        rect(ctx, th.dot, x - x0 + Math.round(n * 6), sy(h) + 6 + Math.round(hashN(x + 1) * 20), 2, 1);
        if (s.sec.theme !== 'jama' && s.sec.theme !== 'vulkan' && !th.cold && s.sec.theme !== 'vrh' && n < 0.3) rect(ctx, th.top, x - x0 + 3, sy(h) - 2, 1, 2);
      }
    }
  }
}

/* ------------------------------------------------------------ ovire */
function drawObstacles(ctx, s, f, o) {
  const R = prepare(s.sec), obs = R.obs, x0 = view.camX - 120, x1 = view.camX + W + 40;
  const theme = s.sec.theme, red = o.reduced, T = s.ot ?? s.t, cold = !!THEME[theme]?.cold;
const V = { camX: view.camX, sy };
  for (let j = 0; j < obs.length; j++) {
    const q = obs[j];
    const flier = q.type === 'netopirji' || q.type === 'ptero' || q.type === 'kepa';
    if (q.x + q.w < x0 && !flier) continue;
    if (q.x > x1 + 400) break;
    if (q.x > x1 && !flier) continue;
    const X = q.x - view.camX, G = sy(q.gy);
    const tr = s.trig[j];
    switch (q.type) {
      case 'kamen':
        if (q.size === 'l') drawBigRock(ctx, X, G, theme);
        else ctx.drawImage(sprite('kl-rock' + (theme === 'vulkan' ? 'v' : cold ? 'i' : ''), SP.ROCK_S, theme === 'vulkan' ? SP.ROCK_LAVA : cold ? ICE_ROCK : SP.ROCK_MAP), X, G - 8);
        break;
      case 'deblo':
        rect(ctx, C.brown, X, G - 10, 14, 10); rect(ctx, C.orange, X + 2, G - 10, 12, 2);
        for (let i = 4; i < 14; i += 4) rect(ctx, C.black, X + i, G - 7, 2, 1);
        disc(ctx, C.orange, X + 3, G - 5, 4); disc(ctx, C.yellow, X + 3, G - 5, 2); px(ctx, C.brown, X + 3, G - 5);
        break;
      case 'veja': drawBranch(ctx, X, G, q.w, theme); break;
      case 'strop': {
        const yb = G - (q.y ?? B.OBS.ceiling.y);
        const c1 = theme === 'jama' || theme === 'para' ? C.dgrey : cold ? C.lblue : C.brown, c2 = theme === 'jama' || theme === 'para' ? C.grey : cold ? C.white : C.orange;
        rect(ctx, c1, X, 0, q.w, yb - 2);
        for (let x = 0; x < q.w; x += 3) rect(ctx, c2, X + x, yb - 2 - Math.round(hashN(q.x + x) * 3), 3, 2 + Math.round(hashN(q.x + x + 1) * 1));
        if (X > -20 && X < W && (q.y ?? 14) < 40) { rect(ctx, C.yellow, X - 6, G - 34, 2, 2); }
        break;
      }
      case 'zelva': {
        const st = turtleState(q, T), wy = G + B.OBS.waterDrop;
        if (st === 2) { if (!red && (f >> 3) & 1) { px(ctx, C.white, X + 10, wy - 1); px(ctx, C.white, X + 20, wy - 2); } rect(ctx, C.cyan, X + 4, wy, 24, 1); break; }
        const dip = st === 1 ? ((red || (f >> 3) & 1) ? 2 : 1) : 0;
        ctx.drawImage(sprite('kl-turtle', SP.TURTLE, SP.TURTLE_MAP), X, G - 4 + dip);
        rect(ctx, C.blue, X, wy + 1, 32, 3);
        if (st === 1) for (let i = 0; i < 3; i++) { const t = red ? 4 : (f + i * 5) % 12; px(ctx, C.white, X + 6 + i * 9, wy - 2 - (t >> 2)); }
        break;
      }
      case 'hlod': {
        const l = logLeft(q, T) / SUB, len = q.len || B.OBS.floatLog.len;
        const a = Math.max(l, q.x), b = Math.min(l + len, q.x + q.span);
        if (b > a) {
          const bob = red ? 0 : ((f >> 4) & 1);
          rect(ctx, C.brown, a - view.camX, G - 1 + bob, b - a, 6); rect(ctx, C.orange, a - view.camX, G - 1 + bob, b - a, 1);
          for (let x = Math.ceil(a / 10) * 10; x < b; x += 10) rect(ctx, C.black, x - view.camX, G + 2 + bob, 3, 1);
        }
        break;
      }
      case 'pada': {
        const h = dropState(q, T);
        if (dropShadow(q, T)) {
          const p = ((T + (q.off | 0)) % q.period + q.period) % q.period;
          const r = 2 + Math.floor(p * 5 / B.OBS.drop.warn);
          ellipse(ctx, C.black, X + 6, G, r, 1);
        }
        if (h >= 0) { const y = G - h / SUB - 12; ctx.drawImage(sprite('kl-rock', SP.ROCK_S, SP.ROCK_MAP), X + 1, Math.round(y) + 2); rect(ctx, C.grey, X + 2, Math.round(y), 8, 3); }
        else if (h === -2) for (let i = 0; i < 4; i++) px(ctx, C.grey, X + i * 4, G - 2 - (i & 1) * 2);
        // pečina nad potjo
        rect(ctx, C.grey, X - 10, 0, 32, 10); rect(ctx, C.lgrey, X - 10, 9, 32, 2);
        break;
      }
      case 'kapnik': {
        const st = stalState(q, T, tr);
        if (st.st === 3) { for (let i = 0; i < 3; i++) px(ctx, C.lgrey, X + i * 3, G - 1); break; }
        const bottom = G - st.h / SUB;
        const shake = st.st === 1 && !red ? ((f >> 1) & 1) * 2 - 1 : 0;
        const col = st.st === 1 && red ? C.red : cold ? C.white : C.lgrey;
        for (let r = 0; r < 14; r++) { const w = Math.max(1, Math.round((14 - r) * 8 / 14)); rect(ctx, r > 10 ? col : cold ? C.cyan : C.grey, X + shake + (8 - w) / 2, bottom - 14 + r, w, 1); }
        rect(ctx, cold ? C.lblue : C.grey, X + shake, 0, 8, Math.max(0, bottom - 14));
        if (st.st === 1) rect(ctx, red ? C.red : C.yellow, X + 2, bottom + 4, 4, 1);
        break;
      }
      case 'netopirji': {
        if (tr < 0) break;
        for (let k2 = 0; k2 < (q.n || 3); k2++) {
          batPos(q, T, tr, k2, BP);
          const bx = BP.x / SUB - view.camX, by = G - BP.h / SUB - 6;
          if (bx < -12 || bx > W) continue;
          ctx.drawImage(sprite('kl-bat' + ((f >> 3) + k2 & 1), SP.BAT[(f >> 3) + k2 & 1], SP.BAT_MAP), Math.round(bx), Math.round(by));
        }
        break;
      }
      case 'gejzir': {
        const st = geyserState(q, T);
        rect(ctx, C.black, X - 2, G - 6, 16, 6); rect(ctx, C.red, X + 2, G - 6, 8, 2);
        if (st === 1) for (let i = 0; i < 3; i++) { const t = red ? 2 : (f + i * 4) % 9; px(ctx, i & 1 ? C.yellow : C.orange, X + 3 + i * 3, G - 7 - t); }
        if (st === 2) {
          const hgt = B.OBS.geyser.high;
          for (let y = 0; y < hgt; y += 2) rect(ctx, (y >> 1) + (red ? 0 : f >> 1) & 1 ? C.orange : C.yellow, X + 1 + ((y >> 3) & 1), G - 6 - y, 10, 2);
          rect(ctx, C.red, X - 1, G - 6 - hgt, 14, 3);
        }
        break;
      }
      case 'sadez': if (!s.got[j]) ctx.drawImage(sprite('kl-fruit', SP.FRUIT, SP.FRUIT_MAP), X, G - (q.y | 0) - 8 + (red ? 0 : ((f >> 4) & 1))); break;
      case 'napis': drawSign(ctx, X, G, q.text, q.icon, theme); break;
      case 'valec':
        if (X > -40 && X < W) { rect(ctx, C.brown, X, G - 26, 2, 26); rect(ctx, C.yellow, X - 7, G - 30, 16, 8); drawText(ctx, '!', X - 3, G - 30, C.red); }
        break;
      default: drawObstacle2(ctx, q, X, G, s, j, f, red, V, theme);
    }
  }
}
const ICE_ROCK = { l: C.white, g: C.cyan, d: C.lblue };
const BP = { x: 0, h: 0 };

function drawBigRock(ctx, X, G, theme) {
  const v = theme === 'vulkan';
  ellipse(ctx, v ? C.black : C.dgrey, X + 9, G - 10, 9, 10);
  ellipse(ctx, v ? C.dgrey : C.grey, X + 8, G - 12, 7, 8);
  ellipse(ctx, v ? C.grey : C.lgrey, X + 6, G - 16, 3, 3);
  rect(ctx, v ? C.black : C.dgrey, X, G - 2, 18, 2);
  if (v) rect(ctx, C.red, X + 4, G - 6, 3, 1);
}
function drawBranch(ctx, X, G, w = 14, theme = 'gozd') {
  const y = G - B.OBS.branch.y - B.OBS.branch.h;
  if (theme === 'jama') {
    rect(ctx, C.dgrey, X, 0, w, y + 6); for (let x = 0; x < w; x += 2) rect(ctx, C.grey, X + x, y + 4 + Math.round(hashN(X + x) * 3), 2, 2);
    return;
  }
  // drevo ob poti z nizko vejo
  rect(ctx, C.brown, X + w + 8, 0, 6, G - 0 - 0 - (G - y) + 40); rect(ctx, C.orange, X + w + 8, 0, 1, y + 30);
  disc(ctx, C.green, X + w + 10, 4, 14); disc(ctx, C.lgreen, X + w + 6, 0, 5);
  line(ctx, C.brown, X + w + 8, y - 6, X + w / 2, y + 2); line(ctx, C.brown, X + w + 8, y - 5, X + w / 2 + 1, y + 3);
  disc(ctx, C.green, X + w / 2, y + 4, 5); disc(ctx, C.green, X + 3, y + 5, 3); disc(ctx, C.green, X + w - 3, y + 5, 3);
  px(ctx, C.lgreen, X + 4, y + 2); px(ctx, C.lgreen, X + 8, y + 3); px(ctx, C.lgreen, X + 10, y + 1);
}
function drawSign(ctx, X, G, text, icon, theme) {
  const tw = textWidth(text) + (icon ? 10 : 0) + 4;
  if (X + tw < -10 || X > W) return;
  rect(ctx, C.brown, X + 4, G - 30, 2, 30);
  rect(ctx, theme === 'jama' ? C.grey : C.orange, X, G - 42, tw, 12); rect(ctx, C.brown, X, G - 31, tw, 1);
  if (icon) ctx.drawImage(sprite('kl-ic-' + icon, SP.ICON[icon], { 1: C.black }), X + 2, G - 40);
  drawText(ctx, text, X + 2 + (icon ? 10 : 0), G - 40, C.black);
}

/* ------------------------------------------------------------ Kremen */
/** Kremen na kolesu: x, y zaslona (dno kolesa), stanje k, sličica f. */
export function drawKremen(ctx, x, y, k, f, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const ang = (k.x / SUB) / 5;           // kolo s polmerom 5 px: kot = pot / polmer
  const cx = x, cy = y - 5;
  const sk = o.skin || DEFAULT_SKIN, kmap = mapFor(sk), kkey = sk === DEFAULT_SKIN ? '' : '-' + sk.key;
  if (o.trail !== false) drawTrail(ctx, x, y, k, f, sk, o.reduced);
  if (o.rope) { line(ctx, C.green, o.rope.x, o.rope.y, x, y - 26); line(ctx, C.lgreen, o.rope.x + 1, o.rope.y, x + 1, y - 26); }
  // kolo
  disc(ctx, sk.rim, cx, cy, 5); disc(ctx, sk.hub, cx, cy, 4);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  px(ctx, sk.spot, cx + Math.round(ca * 3), cy + Math.round(sa * 3)); px(ctx, sk.rim, cx - Math.round(ca * 3), cy - Math.round(sa * 3));
  px(ctx, sk.spot, cx - Math.round(sa * 3), cy + Math.round(ca * 3));
  rect(ctx, C.black, cx - 1, cy - 1, 2, 2);
  if (k.duck) {
    line(ctx, C.orange, cx, cy, cx - 2, y - 11);
    const p1x = cx + Math.round(ca * 3), p1y = cy + Math.round(sa * 3);
    line(ctx, C.pink, x - 3, y - 8, p1x, p1y); rect(ctx, C.brown, p1x - 1, p1y, 3, 1);
    ctx.drawImage(sprite('kl-kremen-duck' + kkey, SP.KREMEN_DUCK, kmap), x - 8, y - 14);
    if (o.torch) drawTorch(ctx, x + 6, y - 9, f, o.reduced);
    return;
  }
  // vilice in sedež iz kosti
  line(ctx, C.orange, cx, cy, cx - 1, y - 12); line(ctx, C.orange, cx + 1, cy, cx, y - 12);
  rect(ctx, C.white, x - 4, y - 13, 7, 2); px(ctx, C.lgrey, x - 4, y - 12); px(ctx, C.lgrey, x + 2, y - 12);
  // noge na pedalih (pedala se vrtita s kolesom)
  const legs = k.air ? [[2, -2], [-1, 1]] : [[Math.round(ca * 3), Math.round(sa * 3)], [-Math.round(ca * 3), -Math.round(sa * 3)]];
  for (let i = 0; i < 2; i++) {
    const [dx, dy] = legs[i], qx = cx + dx, qy = cy + dy;
    const kx = Math.round((x - 1 + qx) / 2) + 2, ky = Math.round((y - 13 + qy) / 2);
    line(ctx, i ? C.orange : C.pink, x - 1, y - 13, kx, ky); line(ctx, i ? C.orange : C.pink, kx, ky, qx, qy);
    rect(ctx, C.brown, qx - 1, qy, 3, 1);
  }
  const up = k.air || o.rope;
  const spr = up ? SP.KREMEN_JUMP : SP.KREMEN;
  ctx.drawImage(sprite((up ? 'kl-kremen-j' : 'kl-kremen') + kkey, spr, kmap), x - 6, y - 26);
  if (sk.cap) drawCap(ctx, x, y, sk.cap);
  if (o.mark != null) { rect(ctx, C.brown, x - 1, y - 34, 1, 7); rect(ctx, o.mark, x, y - 34, 5, 3); }
  if (o.name) drawText(ctx, o.name, x, y - 44, o.mark ?? C.white, { align: 'center', shadow: C.black });
  if (o.torch) drawTorch(ctx, x + 6, y - 18, f, o.reduced);
}
const MAPS = new Map();
function mapFor(sk) {
  let m = MAPS.get(sk.key);
  if (!m) { m = { ...SP.KREMEN_MAP, f: sk.fur, d: sk.dot }; MAPS.set(sk.key, m); }
  return sk === DEFAULT_SKIN ? SP.KREMEN_MAP : m;
}
function drawTorch(ctx, x, y, f, reduced) {
  rect(ctx, C.brown, x, y, 1, 6);
  const fl = reduced ? 0 : (f >> 2) & 1;
  rect(ctx, C.orange, x - 1, y - 3, 3, 3); px(ctx, C.yellow, x, y - 3 - fl); px(ctx, C.red, x - 1 + fl * 2, y - 4);
}

/** Padec: kolo se odkotali naprej, Kremen leži, zvezdice nad glavo (ali pade v luknjo/vodo). */
function drawFall(ctx, s, x, y, f, reduced) {
  const k = s.k, t = s.pt;
  if (k.dead === 'luknja') {
    const yy = y + Math.min(200, t * t / 18);
    drawKremen(ctx, x, yy, { ...k, air: 1 }, f);
    return;
  }
  if (k.dead === 'voda' || k.dead === 'lava') {
    const sink = Math.min(30, t / 2);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, y + 2); ctx.clip();
    drawKremen(ctx, x, y + sink, { ...k, air: 1 }, f);
    ctx.restore();
    if (t > 30 && !reduced) for (let i = 0; i < 3; i++) px(ctx, k.dead === 'lava' ? C.yellow : C.white, x - 4 + i * 4, y - ((t + i * 7) % 14));
    return;
  }
  const roll = Math.min(60, t * 1.5 - t * t / 160);
  const wx = Math.round(x + 8 + Math.max(0, roll)), wa = (x + roll) / 5;
  disc(ctx, C.dgrey, wx, y - 5, 5); disc(ctx, C.grey, wx, y - 5, 4); rect(ctx, C.black, wx - 1, y - 6, 2, 2);
  px(ctx, C.lgrey, wx + Math.round(Math.cos(wa) * 3), y - 5 + Math.round(Math.sin(wa) * 3));
  ctx.drawImage(sprite('kl-kremen-down', SP.KREMEN_DOWN, SP.KREMEN_MAP), Math.round(x - 10), y - 6);
  for (let i = 0; i < 3; i++) {
    const a = (reduced ? 0 : t * 0.12) + i * 2.1;
    px(ctx, C.yellow, Math.round(x + 2 + Math.cos(a) * 6), Math.round(y - 11 + Math.sin(a) * 2));
  }
}

/* ------------------------------------------------------------ tema jame */
let darkCv = null;
function darkness(ctx, cx, cy) {
  if (!darkCv) {
    darkCv = document.createElement('canvas'); darkCv.width = W * 2; darkCv.height = H * 2;
    const g = darkCv.getContext('2d');
    g.fillStyle = '#000';
    for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) {
      const dx = (x - W) / 1.0, dy = (y - H) / 0.8, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 230 || (d > 175 && (x + y) % 2 === 0) || (d > 205 && (x % 2 === 0 || y % 2 === 0))) g.fillRect(x, y, 1, 1);
    }
  }
  ctx.drawImage(darkCv, Math.round(cx - W), Math.round(cy - H));
}

/* ------------------------------------------------------------ napisi */
function box(ctx, x, y, w, h) { rect(ctx, C.black, x, y, w, h); rect(ctx, C.lblue, x, y, w, 1); rect(ctx, C.lblue, x, y + h - 1, w, 1); rect(ctx, C.lblue, x, y, 1, h); rect(ctx, C.lblue, x + w - 1, y, 1, h); }
const center = (ctx, t, y, c, o = {}) => drawText(ctx, t, W / 2, y, c, { align: 'center', shadow: C.black, ...o });

function drawIntro(ctx, s, f) {
  const respawn = s.pt >= B.PHASE.intro - B.PHASE.respawn && s.falls > 0 && s.deaths > 0;
  if (respawn) {
    box(ctx, 90, 70, 140, 30);
    center(ctx, s.boss ? bossLabel(s) + ' ČAKA!' : s.mode === 'moderna' ? 'KONTROLNA TOČKA' : 'ŠE ENKRAT!', 76, C.yellow);
    center(ctx, s.inf ? (s.mode === 'moderna' ? `PADCI: ${s.falls}` : 'TRENING') : `ŽIVLJENJA: ${s.lives}`, 88, C.white);
    return;
  }
  box(ctx, 40, 60, 240, 54);
  const daily = s.mode === 'dnevna';
  center(ctx, daily ? `DNEVNA PROGA ${s.sec.n}/6` : `ODSEK ${s.sec.n}`, 68, C.yellow, { scale: daily ? 1 : 2 });
  center(ctx, String(s.sec.name).toUpperCase(), daily ? 82 : 88, C.white);
  if ((f >> 4) & 1 || s.pt > 80) center(ctx, s.pt > 80 ? 'NAPREJ!' : 'PRIPRAVLJEN?', 100, C.lgreen);
  const ex = introExtra(s);
  if (ex) { box(ctx, 80, 116, 160, 14); center(ctx, ex, 119, s.round > 1 ? C.yellow : C.lblue); }
}

function drawTally(ctx, s, f) {
  const r = s.rec;
  if (!r) return;
  box(ctx, 40, 34, 240, 112);
  center(ctx, s.mode === 'dnevna' ? `DNEVNA ${r.n}/6 KONČANA` : `ODSEK ${r.n} KONČAN`, 42, C.yellow);
  const rows = [
    ['ČAS', fmtT(r.frames) + ' / ' + fmtT(r.target * 60), null],
    ['ČASOVNI BONUS', null, r.timeBonus],
    ['ČISTA VOŽNJA', null, r.cleanBonus],
  ];
  if (r.boss) rows.push([r.bossKind === 'mrazoklun' ? 'MRAZOKLUN PREGNAN' : r.bossKind === 'gnezdo' ? 'KONČNI ŽAR' : 'ŽAR VRNJEN', null, r.bossBonus]);
  if (r.round > 1) rows.push([`KROG ${r.round}: TOČKE ×${B.ROUND.points}`, '', null]);
  const prog = Math.min(1, s.pt / 120);
  let y = 60;
  for (const [l, t, v] of rows) {
    drawText(ctx, l, 52, y, C.lblue);
    drawText(ctx, t ?? String(Math.floor((v || 0) * prog)), 268, y, v === 0 ? C.grey : C.white, { align: 'right' });
    y += 14;
  }
  rect(ctx, C.lblue, 52, y, 216, 1);
  drawText(ctx, 'SKUPAJ', 52, y + 6, C.yellow);
  drawText(ctx, String(Math.floor(r.sum * prog)), 268, y + 6, C.yellow, { align: 'right' });
  if (r.clean && (f >> 4) & 1) center(ctx, 'BREZ NAPAKE!', y + 22, C.lgreen);
}
const fmtT = fr => { const t = Math.round(fr / 6); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')},${t % 10}`; };

function drawEndCard(ctx, s, f, t, reduced) {
  if (s.endings > 0) return drawFinale(ctx, { ...s, pt: 760 + Math.min(420, 300 + t) }, f, reduced, drawKremen);
  const th = THEME[s.sec.theme] || THEME.gozd;
  let y = 0;
  for (const [c, h] of th.sky) { rect(ctx, c, 0, y, W, h); y += h; }
  rect(ctx, th.top, 0, 150, W, 2); rect(ctx, th.fill, 0, 152, W, 48);
  drawKremen(ctx, Math.min(160, 40 + t), 150, { x: t * SUB * 2, air: 0, duck: 0, gear: 3 }, f, { reduced });
  box(ctx, 60, 50, 200, 50);
  center(ctx, s.mode === 'dnevna' ? 'DNEVNA PROGA PREVOŽENA!' : s.mode === 'dirka' ? 'CILJ!' : 'PROGA PREVOŽENA!', 58, C.yellow);
  center(ctx, `TOČKE ${s.score}`, 72, C.white);
  center(ctx, `ČAS ${fmtT(s.total)} · PADCI ${s.falls}`, 84, C.white);
}

/* ------------------------------------------------------------ glavni izris */
/**
 * o: { ghosts: [{ k, s, name, mark, skin, alpha }] (posnetki / tekmeci; ali stari o.ghost), skin (Kremen), reduced,
 *      hitboxes, arcs, label, paused, overT, ghostLabel, ghostNames }
 */
export function drawFrame(ctx, s, o = {}) {
  const f = ++view.f;
  if (s.over && s.won && !s.quit) return drawEndCard(ctx, s, f, o.overT || 0, o.reduced);
  if (s.phase === 'map') return drawMap(ctx, s, f, o.reduced, drawKremen);
  if (s.phase === 'ending') return drawFinale(ctx, s, f, o.reduced, drawKremen);
  updateView(s);
  const theme = s.sec.theme, th = THEME[theme] || THEME.gozd;
  drawSky(ctx, th, f, theme, o.reduced);
  drawGround(ctx, s, th, f, o.reduced);
  drawObstacles(ctx, s, f, o);
  const k = s.k, kx = k.x / SUB - view.camX, ky = sy(k.y / SUB);
  // valeči kamen
  if (s.boulder.on) {
    const bx = s.boulder.x / SUB - view.camX, gy = sy(heightPx(s.sec, s.boulder.x / SUB));
    const plaz = s.boulder.kind === 'plaz';
    const r = plaz ? B.OBS.plaz.r : B.OBS.boulder.r;
    if (plaz && bx + r > 0) {
      // snežni plaz: val snega z drobci (širi se nazaj iz zaslona)
      for (let i = 0; i < 6; i++) disc(ctx, i & 1 ? C.lgrey : C.white, Math.round(bx - i * 14), gy - r + (i & 1) * 4, r - (i & 1) * 3);
      rect(ctx, C.white, 0, gy - r, Math.max(0, Math.round(bx - 6)), r);
      if (!o.reduced) for (let i = 0; i < 8; i++) px(ctx, C.white, Math.round(bx + r - 4 + ((f + i * 5) % 12)), gy - 2 * r + ((f * 2 + i * 7) % (2 * r)));
    } else if (bx + r > 0) {
      disc(ctx, C.dgrey, bx, gy - r, r); disc(ctx, C.grey, bx - 2, gy - r - 2, r - 3);
      const a = s.boulder.x / SUB / r;
      for (let i = 0; i < 3; i++) { const q = a + i * 2.1; rect(ctx, C.dgrey, Math.round(bx + Math.cos(q) * 9), Math.round(gy - r + Math.sin(q) * 9), 3, 3); }
      if (!o.reduced) for (let i = 0; i < 3; i++) px(ctx, C.lgrey, Math.round(bx - r - 2 - i * 3), gy - 1 - ((f + i) & 1));
    } else if (o.reduced || (f >> 3) & 1) {
      // opozorilo na levem robu
      rect(ctx, C.red, 2, ky - 30, 14, 14); drawText(ctx, '!', 5, ky - 27, C.yellow);
    }
  }
  // šef
  const groundAt = xp => heightPx(s.sec, xp, s.ot ?? s.t);
  if (s.boss && s.boss.kind === 'mrazoklun') drawMrazoklun(ctx, s.boss, { camX: view.camX }, sy, groundAt, f, o.reduced);
  else if (s.boss && s.boss.kind === 'gnezdo') drawNest(ctx, s.boss, { camX: view.camX }, sy, groundAt, f, o.reduced);
  else if (s.boss) {
    const b = s.boss, bx = b.x / SUB - view.camX, gy = sy(heightPx(s.sec, b.x / SUB));
    for (const e of b.eggs) if (e.on) { const ex = e.x / SUB - view.camX, ey = gy - eggH(e) / SUB; ellipse(ctx, C.white, ex + 4, ey - 5, 4, 5); px(ctx, C.lblue, ex + 3, ey - 7); px(ctx, C.lblue, ex + 5, ey - 4); }
    const pose = b.out ? 'down' : b.st;
    drawGrabez(ctx, bx, gy, { dir: b.st === 'charge' || b.st === 'turn' ? -1 : 1, pose, f, zar: b.out !== 1, reduced: o.reduced, flyY: b.out ? Math.min(120, b.t) : 0 });
    if (b.out === 1) { const zx = bx + 10, zy = gy - Math.max(0, 30 - b.t); disc(ctx, C.red, zx, zy - 3, 3); px(ctx, C.yellow, zx, zy - 4); }
  }
  // ghosti (posnetki) in tekmeci v dirki: prosojni, z barvno zastavico in imenom, brez trkov
  const ghosts = o.ghosts || (o.ghost ? [o.ghost] : []);
  ghosts.forEach((gh, i) => {
    const g = gh && gh.k;
    if (!g || (gh.secId && gh.secId !== s.sec.id) || (gh.s && gh.s.sec && gh.s.sec.id !== s.sec.id)) return;
    const gx = g.x / SUB - view.camX;
    if (gx < -20 || gx > W + 20 || (gh.s && (gh.s.phase === 'fall' || gh.s.phase === 'map' || gh.s.phase === 'ending'))) return;
    ctx.globalAlpha = gh.alpha ?? 0.45;
    drawKremen(ctx, gx, sy(g.y / SUB), g, f, {
      reduced: o.reduced, skin: gh.skin, trail: false, rope: gh.s ? ropeOf(gh.s, g) : null,
      mark: gh.mark ?? MARK_COLORS[(i + 1) % MARK_COLORS.length], name: o.ghostNames === false ? '' : gh.name,
    });
    ctx.globalAlpha = 1;
  });
  // Kremen
  const torch = theme === 'jama';
  if (s.phase === 'fall') drawFall(ctx, s, kx, ky, f, o.reduced);
  else if (!(s.over && !s.won)) drawKremen(ctx, kx, ky, k, f, { torch, reduced: o.reduced, skin: o.skin, rope: ropeOf(s, k) });
  if (theme === 'para') drawSteam(ctx, s, prepare(s.sec), { camX: view.camX, sy }, f, o.reduced);
  // delci
  for (const q of FX) {
    if (!q.on) continue;
    q.t++;
    const X = q.x - view.camX, Y = sy(q.y);
    if (q.kind === 'text') { drawText(ctx, q.text, X, Y - q.t / 3, q.c, { align: 'center', shadow: C.black }); if (q.t > 50) q.on = false; }
    else { q.x += q.vx; q.y += q.vy; q.vy -= 0.12; px(ctx, q.c, Math.round(X), Math.round(sy(q.y))); if (q.t > 50) q.on = false; }
  }
  // pepel na vulkanu
  if (theme === 'vulkan' && !o.reduced) for (let i = 0; i < 24; i++) px(ctx, i & 1 ? C.lgrey : C.grey, Math.round((i * 47 + f * 0.4 - view.camX * 0.6) % W + W) % W, Math.round((i * 31 + f * (0.5 + (i % 3) * 0.2)) % H));
  if (torch) darkness(ctx, kx + 60, ky - 14);
  // debug: hitboxi in loki skoka
  if (o.hitboxes) drawHitboxes(ctx, s);
  if (o.arcs && !k.air) {
    for (let g = 1; g <= 5; g++) {
      const v = B.GEARS[g - 1];
      for (let t = 0; t <= B.JUMP.frames; t += 2) px(ctx, g === k.gear ? C.yellow : C.white, Math.round(kx + v * t / SUB), Math.round(ky - jumpH(t) / SUB));
      drawText(ctx, String(g), Math.round(kx + v * B.JUMP.frames / SUB) - 3, ky + 2, g === k.gear ? C.yellow : C.white);
    }
  }
  // napisi
  if (banner.t > 0) { banner.t--; center(ctx, banner.text, 24, (f >> 3) & 1 ? C.yellow : C.white); }
  if (s.phase === 'intro') drawIntro(ctx, s, f);
  if (s.phase === 'tally') drawTally(ctx, s, f);
  if (s.over && !s.won && !s.quit) { box(ctx, 90, 80, 140, 24); center(ctx, 'KONEC IGRE', 88, C.red); }
  if (o.label) drawText(ctx, o.label, W - 4, 4, (f >> 5) & 1 ? C.yellow : C.white, { align: 'right', shadow: C.black });
  if (o.ghostLabel && ghosts.length) drawText(ctx, o.ghostLabel, 4, 4, C.lgrey, { shadow: C.black });
  if (o.paused) { box(ctx, 110, 86, 100, 20); center(ctx, 'PREMOR', 92, C.white); }
}

/** Liana, ki jo Kremen (k) drži: sidro na zaslonu ali null. */
function ropeOf(sim, k) {
  if (!k || k.sw == null || k.sw < 0 || !sim.R) return null;
  const q = sim.R.obs[k.sw];
  return q ? { x: Math.round(q.x - view.camX), y: sy(q.gy) - B.LIANA.top } : null;
}

function drawHitboxes(ctx, s) {
  const R = prepare(s.sec), b = new Int32Array(32);
  ctx.globalAlpha = 0.6;
  const k = s.k;
  const hx = k.x / SUB - B.HIT.half - view.camX, hy = sy(k.y / SUB + (k.duck ? B.HIT.duckH : B.HIT.h));
  ctx.strokeStyle = PAL[C.lgreen]; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(hx) + 0.5, hy + 0.5, B.HIT.half * 2, (k.duck ? B.HIT.duckH : B.HIT.h));
  ctx.strokeStyle = PAL[C.red];
  for (let j = 0; j < R.obs.length; j++) {
    const q = R.obs[j];
    if (q.x > view.camX + W + 400) break;
    const n = boxes(q, s.ot ?? s.t, s.trig[j], b);
    for (let i = 0; i < n; i++) {
      const x0 = b[i * 4] / SUB - view.camX, x1 = b[i * 4 + 1] / SUB - view.camX, y0 = b[i * 4 + 2] / SUB, y1 = Math.min(b[i * 4 + 3] / SUB, y0 + 200);
      if (x1 < 0 || x0 > W) continue;
      ctx.strokeRect(Math.round(x0) + 0.5, sy(y1) + 0.5, Math.round(x1 - x0), Math.round(y1 - y0));
    }
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------ HUD (nad poljem, 320×24) */
export function drawHud(ctx, s, { best = 0, sections = 18 } = {}) {
  rect(ctx, C.black, 0, 0, W, B.HUD_H);
  rect(ctx, C.blue, 0, B.HUD_H - 1, W, 1);
  drawText(ctx, 'TOČKE', 4, 3, C.lblue);
  drawText(ctx, String(s.score).padStart(7, '0'), 52, 3, C.white);
  drawText(ctx, 'NAJ', 116, 3, C.lblue);
  drawText(ctx, String(Math.max(best, s.score)).padStart(7, '0'), 144, 3, C.yellow);
  const daily = s.mode === 'dnevna';
  drawText(ctx, daily ? `DNEVNA ${s.sec.n}/6` : s.round > 1 ? `K${s.round} ${s.sec.n}/${sections}` : `ODSEK ${s.sec.n}/${sections}`, W - 4, 3, C.lgreen, { align: 'right' });
  // življenja
  if (s.inf) drawText(ctx, s.mode === 'moderna' ? `PADCI ${s.falls}` : '∞', 4, 14, C.white);
  else for (let i = 0; i < Math.min(6, s.lives); i++) ctx.drawImage(sprite('kl-head', SP.HEAD, SP.KREMEN_MAP), 4 + i * 9, 14);
  // hitrost: pet kamenčkov
  drawText(ctx, 'HITROST', 92, 14, C.lblue);
  for (let g = 1; g <= 5; g++) ctx.drawImage(sprite(g <= s.k.gear ? 'kl-peb-on' : 'kl-peb-off', SP.PEBBLE, g <= s.k.gear ? SP.PEBBLE_ON : SP.PEBBLE_OFF), 152 + (g - 1) * 8, 15);
  drawText(ctx, fmtT(s.time), W - 4, 14, C.white, { align: 'right' });
}

/** Pomožno za ui-game (naslovna slika). */
export { THEME };
