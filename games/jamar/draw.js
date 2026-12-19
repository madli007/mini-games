/* =====================================================================
   JAMAR — izris polja 320 × 200 in HUD-a 320 × 24 (brskalnik). Pogled (view) hrani le vidno stanje: kamero, delce,
   lebdeče točke, sporočila, tresenje; na simulacijo ne vpliva. Napisi čez polje in razčlenjevanje: overlay.js.
   stepView(v, s) po vsakem koraku simulacije, drawFrame(ctx, s, v, opts), drawHud(ctx, s, v).
   ===================================================================== */
import { drawText } from '../../shared/retro/font.js';
import { P } from './palette.js';
import { SUB, T } from './engine/physics.js';
import { createCamera, stepCamera, resetCamera } from './engine/camera.js';
import { LEGEND, codeAt } from './engine/tiles.js';
import { W, H, HUD_H, FPS, LETTERS, ITEMS, FOOD_BLINK, B } from './balance.js';
import { clubBox } from './player.js';
import { put, spr, frames } from './sprites.js';
import { createChunks, drawBackdrop, tileCanvas } from './tilesets.js';
import { drawBoss as drawRilec } from './bosses/rilec.draw.js';
import { drawBoss as drawGodrnjac } from './bosses/godrnjac.draw.js';
import { drawBoss as drawSablozob } from './bosses/sablozob.draw.js';
import { drawBoss as drawOgnjerog } from './bosses/ognjerog.draw.js';
import { drawBoss as drawPozeruh } from './bosses/pozeruh.draw.js';
import { BOSS_NAMES } from './bosses/index.js';
import { overlay, box } from './overlay.js';
import { ambient, drawFluid, drawMount, drawNatureObj, drawNaturePlat, drawNatureTop, drawRisingLava } from './nature.draw.js';
import { TRAILS } from './looks.js';

const BOSS_DRAW = { rilec: drawRilec, godrnjac: drawGodrnjac, sablozob: drawSablozob, ognjerog: drawOgnjerog, pozeruh: drawPozeruh };
const FALSE_CODE = LEGEND.findIndex(l => l.ch === 'f'), WATER_CODE = LEGEND.findIndex(l => l.ch === '~');
const px = v => v / SUB;

/** look: { body: pripona sprita (sprites.js → lookOf), trail } */
export function createView(L, { reduced = false, look = {} } = {}) {
  return { L, look, ptero: null, chaseAt: null, chaseW: 0, cam: createCamera(W, H), chunks: createChunks(L), parts: [], pops: [], msgs: [], shake: 0, reduced, f: 0, flash: 0, falseA: 1, lock: null, wasDying: false };
}
export function stepView(v, s) {
  const p = s.p, c = v.cam;
  v.f++;
  if (v.wasDying && s.phase === 'play') resetCamera(c);
  v.wasDying = s.phase === 'dying';
  if (s.phase !== 'dying') {
    const A = s.L.boss?.A;
    v.lock = s.boss && A ? v.lock || { x0: (A.x0 - 1) * 16, x1: (A.x1 + 1) * 16 } : null;
    const free = p.st === 'pleza' || p.st === 'plava' || !!p.ride;
    stepCamera(c, { x: px(p.x) + (p.ride ? 40 : 0), y: px(p.y), dir: p.dir, moving: Math.abs(p.vx) > 20, grounded: p.st === 'tla', climbing: free, vy: px(p.vy) }, { w: s.L.w * 16, h: s.L.h * 16 }, v.lock);
    if (s.lava && s.phase === 'play') c.y = Math.max(0, Math.min(c.y, Math.round(px(s.lava)) - H + 26));           // lava potiska pogled navzgor
  }
  const tr = TRAILS[v.look.trail];
  if (tr && !v.reduced && (p.st === 'zrak' || p.ride) && v.f % 3 === 0 && v.parts.length < 150) v.parts.push(tr(px(p.x), px(p.y), Math.random));
  for (const e of s.events) onEvent(v, s, e);
  if (v.shake) v.shake--;
  if (v.flash) v.flash--;
  for (const a of v.parts) { a.x += a.vx; a.y += a.vy; a.vy += a.g; a.t--; }
  if (v.parts.length) v.parts = v.parts.filter(a => a.t > 0);
  for (const a of v.pops) { a.t--; a.y -= 0.45; }
  if (v.pops.length) v.pops = v.pops.filter(a => a.t > 0);
  if (v.msgs.length && --v.msgs[0].t <= 0) v.msgs.shift();
}
function burst(v, x, y, n, cols, { sp = 1.6, g = 0.08, up = 0.6, t = 30, r = 2 } = {}) {
  if (v.parts.length > 160) return;
  const R = Math.random;
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, q = sp * (0.4 + R()); v.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, g, t: t * (0.6 + R() * 0.6), c: cols[(R() * cols.length) | 0], r: 1 + ((R() * r) | 0) }); }
}
const pop = (v, x, y, s, c = P.white) => { if (v.pops.length > 14) v.pops.shift(); const last = v.pops.at(-1); if (last && last.t > 36 && Math.abs(last.x - x) < 50 && Math.abs(last.y - y) < 10) y = last.y - 10; v.pops.push({ x, y, s, c, t: 48 }); };
export function say(v, s, c = P.yellow, t = 110) { if (v.msgs.length > 2) v.msgs.splice(1, 1); v.msgs.push({ s, c, t, t0: t }); }
const quake = (v, n) => { if (!v.reduced) v.shake = Math.max(v.shake, n); };

function onEvent(v, s, e) {
  const x = px(e.x ?? s.p.x), y = px(e.y ?? s.p.y), puff = [P.white, P.cream, P.stoneL];
  switch (e.t) {
    case 'land': if (e.v > 180) burst(v, x, y, 5, puff, { sp: 0.8, g: 0.01, up: 0.1, t: 14 }); break;
    case 'kill': burst(v, x, y - 8, 14, puff, { sp: 1.8, g: 0, t: 18, r: 3 }); burst(v, x, y - 8, 6, [P.yellow, P.orange], { t: 22 }); quake(v, 4); break;
    case 'hit': burst(v, x, y - 12, 10, [P.yellow, P.white, P.orange]); quake(v, 3); break;
    case 'bossHit': burst(v, x, y - 22, 16, [P.yellow, P.white, P.orange]); quake(v, 9); pop(v, x, y - 44, '+500', P.yellow); break;
    case 'clank': burst(v, x, y - 8, 6, [P.stoneL, P.yellow], { t: 14 }); break;
    case 'food': pop(v, x, y - 16, `${e.pts}${e.combo > 1 ? ' ×' + e.combo : ''}`, e.combo > 4 ? P.orange : e.combo > 1 ? P.yellow : P.white); break;
    case 'quota': say(v, 'DOVOLJ ZA VAS!', P.greenL, 130); break;
    case 'secret': say(v, `SKRIVNOST ${e.n}/${e.all}`, P.pink, 130); burst(v, x, y - 14, 16, [P.pink, P.yellow, P.white]); break;
    case 'letter': pop(v, x, y - 18, 'ČRKA ' + LETTERS[e.i], P.yellow); burst(v, x, y - 8, 8, [P.yellow, P.gold]); break;
    case 'letters': say(v, 'J-A-M-A-R! +5000', P.yellow, 150); break;
    case 'life': say(v, '+1 ŽIVLJENJE', P.greenL); break;
    case 'item': say(v, ITEMS[e.k].name, e.k === 'zob' ? P.yellow : P.teal); burst(v, x, y - 12, 12, [P.yellow, P.white, P.teal]); break;
    case 'cp': say(v, 'TOTEM SVETI', P.orange, 80); burst(v, px(s.L.cps[e.i].x), px(s.L.cps[e.i].y) - 42, 14, [P.yellow, P.orange, P.red], { g: -0.02 }); break;
    case 'hurt': quake(v, 8); v.flash = 6; burst(v, x, y - 14, 8, [P.red, P.white]); break;
    case 'shell': say(v, 'OKLEP TE JE REŠIL', P.greenL, 80); burst(v, x, y - 12, 14, [P.green, P.cream]); break;
    case 'die': quake(v, 12); break;
    case 'locked': say(v, s.L.boss && !s.bossDone ? 'NAJPREJ PREMAGAJ ŠEFA' : `ŠE ${s.L.quota - s.food} HRANE ZA VAS`, P.orange, 90); break;
    case 'hurry': say(v, 'POHITI! 30 SEKUND', P.red, 130); break;
    case 'boss': say(v, BOSS_NAMES[e.kind].toUpperCase() + '!', P.red, 110); quake(v, 10); break;
    case 'bossDown': quake(v, 16); say(v, BOSS_NAMES[e.kind].toUpperCase() + ' BEŽI!', P.greenL, 150); pop(v, x, y - 44, '+5000', P.yellow); break;
    case 'quake': quake(v, 14); burst(v, x, y, 14, puff, { sp: 2, g: 0.04 }); break;
    case 'roar': quake(v, 10); break;
    case 'smash': burst(v, x, y - 14, 22, [P.stone, P.stoneL, P.stoneD], { sp: 2.2, g: 0.14, t: 40, r: 3 }); quake(v, 7); break;
    case 'crack': case 'break': case 'thud': burst(v, x, y - 8, 8, [P.stone, P.stoneL], { g: 0.14 }); quake(v, 3); break;
    case 'ice': burst(v, x, y, 16, [P.white, P.skyL, P.sky], { sp: 1.8, g: 0.14, t: 34, r: 3 }); quake(v, 5); break;
    case 'crumble': burst(v, x, y + 4, 12, [P.stone, P.stoneD, P.cream], { g: 0.16, up: 0 }); break;
    case 'bubble': burst(v, x, y, 4, [P.white, P.skyL], { sp: 0.5, g: -0.03, t: 26 }); break;
    case 'breath': say(v, 'ZMANJKUJE SAPE!', P.red, 80); break;
    case 'lavaRise': say(v, 'LAVA SE DVIGA!', P.red, 140); quake(v, 18); break;
    case 'chase': say(v, 'TECI!', P.red, 120); quake(v, 18); break;
    case 'chaseEnd': say(v, 'UŠEL SI MU … ZA ZDAJ', P.greenL, 130); break;
    case 'step': quake(v, 4); break;
    case 'mount': say(v, '↑ ↓ VODIŠ PTEROZAVRA', P.teal, 130); break;
    case 'dismount': if (e.clean) say(v, 'ČUDOVIT LET!', P.greenL, 110); break;
    case 'crash': quake(v, 14); v.flash = 6; burst(v, x, y - 12, 18, [P.wood, P.cream, P.red]); break;
    case 'rage': say(v, 'ZBIJ NANJ SKALO S TRTE!', P.orange, 170); break;
    case 'rain': say(v, 'POŽERUHOVA SHRAMBA!', P.pink, 140); break;
    case 'bite': quake(v, 8); break;
    case 'splash': case 'plop': burst(v, x, y, 12, [P.sky, P.skyL, P.white], { sp: 1.2, up: 1.6, g: 0.12 }); break;
    case 'crystal': burst(v, x, y - 14, 14, [P.teal, P.skyL, P.white], { g: -0.01 }); pop(v, x, y - 26, '+50', P.teal); break;
    case 'reveal': burst(v, x, y, 10, [P.yellow, P.white], { g: 0 }); break;
    case 'hive': burst(v, x, y - 10, 12, [P.yellow, P.gold]); break;
  }
}

/** Poza Jamarja: [sprite, sličica]. */
export function jamarPose(p, v, s) {
  const ax = p.axe ? '+' : '';
  if (p.ride && s.phase === 'play') return [p.thr ? 'mece' : 'leti', p.atk ? 1 : 0];
  if (p.st === 'plava' && !p.atk && !p.knock) return ['plava', (p.anim >> 10) & 1];
  if (s.phase === 'tally') return ['zmaga', (v.f >> 4) & 1];
  if (s.phase === 'dying' || p.knock) return ['boli', 0];
  if (p.st === 'pleza') return ['pleza', (p.anim >> 3) & 1];
  if (p.thr) return ['mece', 0];
  if (p.atk === 2) return ['dol' + ax, p.at > 2 ? 1 : 0];
  if (p.atk === 1) return p.duck ? ['pocep' + ax, 0] : ['zamah' + ax, p.at <= B.swingWind ? 0 : p.at <= B.swingWind + 3 ? 1 : 2];
  if (p.st === 'zrak') return [(p.vy < 40 ? 'skok' : 'pada') + ax, 0];
  if (p.duck) return ['pocep' + ax, Math.abs(p.vx) > 8 ? (v.f >> 3) & 1 : 0];
  if (Math.abs(p.vx) > 12) return ['tek' + ax, Math.floor(p.anim / 560) % frames('tek')];
  return ['stoji' + ax, (v.f >> 4) & 3];
}

const inView = (x, y, m = 40) => x > -m && x < W + m && y > -m && y < H + m;
export function drawFrame(ctx, s, v, o = {}) {
  const { L, cam } = v, p = s.p, f = v.f;
  const sh = v.shake ? ((f & 2) - 1) * Math.min(3, v.shake >> 1) : 0;
  const cx = cam.x + (v.shake & 1 ? sh : 0), cy = cam.y + sh;
  const X = x => Math.round(px(x)) - cx, Y = y => Math.round(px(y)) - cy;
  drawBackdrop(ctx, L.bg, cx, cy, px(L.start.y) - 150, v.reduced ? 0 : f);
  for (const d of L.decor) { const x = d.x * 16 + 8 - cx, y = (d.y + 1) * 16 - cy; if (inView(x, y, 190)) decor(ctx, d, x, y, v.reduced ? 0 : f); }
  v.chunks.draw(ctx, s.grid, cx, cy, W, H);
  // vrata arene
  if (L.boss) {
    const A = L.boss.A;
    for (const [gx, on] of [[A.x0 - 1, !!s.boss && s.boss.st !== 'bezi'], [A.x1, !s.bossDone]]) if (on && gx * 16 - cx > -20 && gx * 16 - cx < W + 20) for (let y = A.y0; y < A.y1; y++) ctx.drawImage(tileCanvas(v.chunks.theme, { gozd: 'L', led: 'i' }[v.chunks.theme] || '%', 12, y & 1), gx * 16 - cx, y * 16 - cy);
  }
  if (L.exit) {
    const x = X(L.exit.x), y = Y(L.exit.y), open = s.food >= L.quota && (!L.boss || s.bossDone);
    if (inView(x, y, 80)) {
      put(ctx, ['izhodG', 'izhodJ', 'izhodL', 'izhodV', 'izhodJ'][L.world - 1] || 'izhodG', 0, x, y);
      if (open) put(ctx, 'roka', 0, x, y - 60 + (v.reduced ? 0 : Math.round(Math.sin(f / 8) * 3))); else { ctx.globalAlpha = 0.4; put(ctx, 'roka', 0, x, y - 60, { white: true }); ctx.globalAlpha = 1; }
    }
  }
  for (const [i, c] of L.cps.entries()) { const x = X(c.x), y = Y(c.y); if (c.mount || !inView(x, y, 90)) continue; if (c.ride) { for (let q = 0; q < 80; q += 10) box(ctx, x - 1 + Math.round(Math.sin(f / 10 + q) * 2), y - q, 3, 5, s.cp > i ? P.yellow : P.stoneL); } else put(ctx, s.cp > i ? 'kt1' : 'kt0', 0, x, y); }
  for (const k of L.kremen) { const x = X(k.x), y = Y(k.y); if (inView(x, y, 60)) put(ctx, 'kolo', (f >> 4) & 1, x + (v.reduced ? 0 : Math.round(Math.sin(f / 30) * 4)), y); }
  for (const g of L.signs) { const x = X(g.x), y = Y(g.y); if (inView(x, y)) { box(ctx, x - 1, y - 12, 3, 12, P.hair); box(ctx, x - 9, y - 21, 19, 11, P.woodD); box(ctx, x - 8, y - 20, 17, 9, P.woodL); drawText(ctx, '!', x - 2, y - 19, P.woodD); } }
  platforms(ctx, s, v, X, Y, f);
  objects(ctx, s, X, Y, f);
  // hrana in predmeti
  L.food.forEach((q, i) => { if (s.taken[i]) return; const x = X(q.x), y = Y(q.y); if (inView(x, y, 16)) put(ctx, q.k, 0, x, y - (v.reduced ? 0 : ((f + i * 7) >> 4) & 1)); });
  L.items.forEach((q, i) => {
    const x = X(q.x), y = Y(q.y) - ((f >> 4) & 1);
    if (s.got[i] || !inView(x, y, 20)) return;
    if (q.letter != null) { box(ctx, x - 8, y - 16, 16, 16, P.ink); box(ctx, x - 7, y - 15, 14, 14, P.gold); box(ctx, x - 7, y - 15, 14, 1, P.yellow); drawText(ctx, LETTERS[q.letter], x - 3, y - 12, P.white, { shadow: P.woodD }); return; }
    if ((f >> 3) & 1) { ctx.globalAlpha = 0.5; box(ctx, x - 10, y - 8, 20, 1, P.yellow); box(ctx, x, y - 18, 1, 20, P.yellow); ctx.globalAlpha = 1; }
    put(ctx, q.k, 0, x, y);
  });
  for (const q of s.fo) {
    const old = q.t < FOOD_BLINK, x = X(q.x), y = Y(q.y);
    if ((old && !v.reduced && (q.t >> 2) & 1) || !inView(x, y, 20)) continue;
    if (old && v.reduced) ctx.globalAlpha = 0.5;
    put(ctx, q.k, 0, x, y);
    ctx.globalAlpha = 1;
  }
  for (const a of s.slime) { const x = X(a.x), y = Y(a.y); if (!inView(x, y)) continue; ctx.globalAlpha = Math.min(0.8, a.t / 200); box(ctx, x - 8, y - 2, 16, 2, P.teal); box(ctx, x - 5, y - 3, 5, 1, P.skyL); ctx.globalAlpha = 1; }
  for (const e of s.en) enemy(ctx, e, X, Y, f);
  if (s.boss) BOSS_DRAW[s.boss.kind](ctx, s.boss, X(s.boss.x), Y(s.boss.y), f, { X, floor: L.boss.A.y1 * 16 - cy });
  shots(ctx, s, X, Y, f);
  for (const g of o.ghosts || []) {
    const q = g.s.p, x = X(q.x), y = Y(q.y);
    if (g.s.phase !== 'play' || !inView(x, y, 60)) continue;
    const [n, k] = jamarPose(q, v, g.s);
    ctx.globalAlpha = 0.42;
    if (q.ride) put(ctx, 'ptero', (f >> 3) & 1, x, y + 2, { white: true });
    put(ctx, n + (g.look || ''), k, x, y, { flip: q.dir < 0, white: !g.look }); ctx.globalAlpha = 1;
    drawText(ctx, g.name || 'GHOST', x, y - 50, g.color || P.skyL, { align: 'center', shadow: P.ink });
  }
  drawMount(ctx, s, v, X, Y, f);
  jamar(ctx, s, v, X(p.x), Y(p.y), f);
  foreground(ctx, s, v, cx, cy, v.reduced ? 0 : f);
  drawRisingLava(ctx, s, cy, v.reduced ? 0 : f);
  if (L.dark) darkness(ctx, s, v, X, Y, f);
  if (L.rich) drawNatureTop(ctx, s, v, X, Y, f);
  if (!v.reduced) ambient(ctx, L, cx, cy, f);
  for (const a of v.parts) box(ctx, a.x - cx, a.y - cy, a.r, a.r, a.c);
  for (const a of v.pops) drawText(ctx, a.s, a.x - cx, a.y - cy, a.c, { align: 'center', shadow: P.ink });
  if (o.grid || o.hitboxes || o.arcs) debug(ctx, s, X, Y, cx, cy, o);
  overlay(ctx, s, v, o, X, Y, f);
}

function jamar(ctx, s, v, x, y, f) {
  const p = s.p, blink = p.inv && s.phase === 'play' && !s.god;
  if (s.phase === 'over' || (blink && !v.reduced && (f >> 2) & 1)) return;
  const [n, k] = jamarPose(p, v, s);
  if (blink) ctx.globalAlpha = v.reduced ? 0.5 : 1;
  put(ctx, n + (v.look.body || ''), k, x, y, { flip: p.dir < 0, white: v.flash > 3 });
  if (p.shell) put(ctx, 'oklep', 0, x - p.dir * 7, y - 10);
  ctx.globalAlpha = 1;
  if (p.atk === 1 && p.at > B.swingWind && p.at <= B.swingWind + B.swingAct) {      // sled zamaha
    const t = p.at - B.swingWind, r = (p.axe ? 30 : 24) + p.reach;
    ctx.globalAlpha = 0.75 - t * 0.09;
    for (let i = 0; i < 9; i++) { const a = -1 + i * 0.22 + t * 0.08; box(ctx, x + p.dir * Math.cos(a) * r - 1, y - (p.duck ? 8 : 15) + Math.sin(a) * r * 0.8, 3, 3, i > 5 ? P.white : P.cream); }
    ctx.globalAlpha = 1;
  }
}
function enemy(ctx, e, X, Y, f) {
  let x = X(e.x), k = (f >> 3) & 1;
  const y = Y(e.y), stun = e.st === 'omamljen', tremble = (f & 2) - 1;
  if (!inView(x, y, 120)) return;
  switch (e.k) {
    case 'skakavcek': k = e.st === 'skok' ? 1 : 0; break;
    case 'pajek': box(ctx, x, Y(e.hy) - 14, 1, y - Y(e.hy), P.stoneL); k = (f >> 4) & 1; break;
    case 'netopir': k = e.st === 'hodi' ? 2 : (f >> 2) & 1; break;
    case 'pticek': if (e.st === 'meri') put(ctx, 'kamen', 0, x, y + 8); break;
    case 'rilcek': if (e.w) { k = 0; x += tremble; } else if (e.s0) k = (f >> 2) & 1; break;
    case 'kosmatincek': if (e.st === 'meri') k = 2; break;
    case 'kuscar': if (e.st === 'drsi') k = 2; else if (e.st === 'meri') x += tremble; break;
    case 'volk': k = e.st === 'skrit' ? 3 : e.st === 'meri' ? 0 : (f >> 2) & 1; if (e.st === 'meri') { x += tremble; drawText(ctx, '!', x, y - 34, P.red, { align: 'center', shadow: P.ink }); } break;
    case 'zerjavcek': if (e.st === 'meri') k = 2; break;
    case 'snetopir': case 'plamenjak': k = (f >> 2) & 1; break;
    case 'lavoskok': if (e.st !== 'skok') return; k = e.vy > 0 ? 1 : 0; break;
    case 'zaletavec': if (e.st === 'meri') { x += tremble; drawText(ctx, '!', x, y - 36, P.red, { align: 'center', shadow: P.ink }); } else if (e.st === 'zalet') k = (f >> 1) & 1; break;
  }
  put(ctx, e.k, stun ? 10 : k, x, y, { flip: e.dir < 0, white: e.flash > 8 });
  if (stun) for (let i = 0; i < 3; i++) put(ctx, 'zvezda', 0, x + Math.cos(f / 8 + i * 2.1) * 12, y - 26 + Math.sin(f / 8 + i * 2.1) * 3);
}
function platforms(ctx, s, v, X, Y, f) {
  const th = v.chunks.theme;
  for (const a of s.pl) {
    const y = Y(a.y), w = Math.round(a.w / SUB);
    let x = X(a.x);
    if (!a.on || x > W || x + w < 0 || y > H + 20 || y < -30) continue;
    if (drawNaturePlat(ctx, a, x, y, w, f, s.L.world)) continue;
    if (a.m === 'skrita') {
      if (a.seen) for (let i = 0; i < w; i += 16) ctx.drawImage(tileCanvas(th, '=', (i ? 0 : 4) | (i + 16 < w ? 0 : 8), (i >> 4) & 7), x + i, y);
      else if (((f >> 3) + (a.x0 >> 10)) % 9 === 0) box(ctx, x + ((f * 5) % w), y, 2, 2, P.white);      // droben blesk izda skrito ploščad
    } else if (a.m === 'pada') {
      if (a.st === 1) x += (f & 2) - 1;
      for (let i = 0; i < w; i += 16) ctx.drawImage(tileCanvas(th, th === 'gozd' ? '=' : '@', 0, 0), 0, 0, 16, 8, x + i, y, 16, 8);
      box(ctx, x, y, w, 1, th === 'gozd' ? P.orange : P.stoneL); box(ctx, x, y + 7, w, 1, P.ink); box(ctx, x, y, 1, 8, P.ink); box(ctx, x + w - 1, y, 1, 8, P.ink);
    } else {
      const branch = a.skin === 'veja', sp = spr(branch ? 'veja' : 'splav', 0);
      if (branch) for (const q of [3, w - 4]) box(ctx, x + q, 0, 1, Math.max(0, y), P.greenD);
      ctx.drawImage(sp.cv, x, y, w, 14);
    }
  }
}
function objects(ctx, s, X, Y, f) {
  for (const o of s.ob) {
    const x = X(o.x), y = Y(o.y);
    if (!inView(x, y, o.k === 'mehurcki' || o.k === 'gejzir' ? 160 : 60) || drawNatureObj(ctx, s, o, X, Y, f)) continue;
    if (o.k === 'panj') put(ctx, o.hp > 0 ? 'panj' : 'panj1', 0, x, y, { white: o.flash > 6 });
    else if (o.k === 'kristal') put(ctx, o.lit ? 'kristal1' : 'kristal0', 0, x, y);
    else if (o.k === 'kapnik') put(ctx, 'kapnik', 0, x + (o.st ? (f & 2) - 1 : 0), y);
    else if (o.k === 'riba') { if (o.y < o.y0 + T) put(ctx, 'riba', 0, x, y, { flip: !!((f >> 2) & 1) }); } else if (o.k === 'skala' && (o.flash || o.hp < 2)) {
      const w = o.tw * 16, h = o.th * 16, gx = o.tx * 16 + X(0), gy = o.ty * 16 + Y(0);
      if (o.flash > 4) { ctx.globalAlpha = 0.5; box(ctx, gx, gy, w, h, P.white); ctx.globalAlpha = 1; }
      for (let i = 0; i < h; i += 5) box(ctx, gx + w / 2 + ((i * 7) % 5) - 2, gy + i, 2, 5, P.ink);
    }
  }
}
const shadow = (ctx, x, y, w) => { ctx.globalAlpha = 0.45; box(ctx, x - w / 2, y, w, 2, P.ink); ctx.globalAlpha = 1; };
function shots(ctx, s, X, Y, f) {
  const A = s.L.boss?.A;
  for (const q of s.sh) {
    const x = X(q.x), y = Y(q.y);
    if (q.k === 'cebele') { if (!q.w) put(ctx, 'cebele', (f >> 2) & 1, x, y); continue; }
    if (A && q.k !== 'moj') shadow(ctx, x, A.y1 * 16 + Y(0) - 3, 12);
    if (q.k === 'kamen' || q.k === 'zar') for (let i = 1; i < 14; i++) if (LEGEND[codeAt(s.grid, q.x >> 10, (q.y >> 10) + i)].f & 3) { shadow(ctx, x, ((q.y >> 10) + i) * 16 + Y(0) - 2, 8); break; }
    put(ctx, q.k, q.k === 'skala' || q.k === 'zar' || q.k === 'kroglica' || q.k === 'val' ? (f >> 3) & 1 : 0, x + (q.w > 0 ? (f & 2) - 1 : 0), y);
  }
}
/** Voda (prosojna, valovi) in lažne stene pred Jamarjem (ko je v njih, postanejo prosojne). */
function foreground(ctx, s, v, cx, cy, f) {
  const g = s.grid, x0 = Math.max(0, Math.floor(cx / 16)), x1 = Math.min(g.w - 1, Math.floor((cx + W) / 16)), y0 = Math.max(0, Math.floor(cy / 16)), y1 = Math.min(g.h - 1, Math.floor((cy + H) / 16));
  const tx = s.p.x >> 10, ty = (s.p.y - 800) >> 10, cave = v.L.world > 1;
  let inside = false;
  for (let i = -1; i <= 1; i++) if (codeAt(g, tx + i, ty) === FALSE_CODE) inside = true;
  v.falseA += ((inside ? 0.3 : 1) - v.falseA) * 0.15;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = g.d[y * g.w + x], X0 = x * 16 - cx, Y0 = y * 16 - cy;
    if (c && drawFluid(ctx, g, c, x, y, X0, Y0, f)) continue;
    if (c === FALSE_CODE) { ctx.globalAlpha = v.falseA; ctx.drawImage(tileCanvas(v.chunks.theme, 'f', 0, (x * 3 + y) & 7), X0, Y0); ctx.globalAlpha = 1; } else if (c === WATER_CODE) {
      const top = y === 0 || g.d[(y - 1) * g.w + x] !== WATER_CODE;
      ctx.globalAlpha = 0.78; box(ctx, X0, Y0 + (top ? 3 : 0), 16, top ? 13 : 16, cave ? '#1c5878' : P.blue); ctx.globalAlpha = 1;
      if (top) for (let i = 0; i < 16; i += 4) { const h = Math.round(Math.sin((x * 16 + i) / 9 + f / 14) * 1.4); box(ctx, X0 + i, Y0 + 3 + h, 4, 1, cave ? P.teal : P.skyL); box(ctx, X0 + i, Y0 + 4 + h, 4, 2, cave ? '#2c7c90' : P.sky); } else if (((x * 5 + y * 3 + (f >> 4)) & 15) === 0) box(ctx, X0 + 4, Y0 + 7, 6, 1, cave ? P.teal : P.sky);
    }
  }
}
function blob(ctx, x, y, r, c) { ctx.fillStyle = c; for (let q = -r; q <= r; q++) { const w = Math.floor(Math.sqrt(r * r - q * q + r * 0.6)); ctx.fillRect(Math.round(x - w), Math.round(y + q), w * 2 + 1, 1); } }
function decor(ctx, d, x, y, f) {
  const b = (dx, dy, w, h, c) => box(ctx, x + dx, y + dy, w, h, c), o = (dx, dy, r, c) => blob(ctx, x + dx, y + dy, r, c);
  if (d.kind === 'smreka') {
    b(-3, -26, 6, 26, P.woodD);
    for (let k = 0; k < 4; k++) for (let q = 0; q < 20; q++) { const w = (7 + k * 4) * (q / 15); b(-w, -88 + k * 16 + q, Math.max(1, Math.round(w * 2)), 1, q < 5 || (q + k) % 9 === 0 ? P.white : q < 8 ? P.skyL : P.greenD); }
  } else if (d.kind === 'snezak') {
    o(0, -8, 9, P.skyL); o(-1, -9, 8, P.white); o(0, -22, 6, P.white); b(-3, -24, 2, 2, P.ink); b(2, -24, 2, 2, P.ink); b(0, -21, 6, 2, P.orange); b(-6, -30, 12, 2, P.hair); b(-4, -35, 8, 5, P.hair); b(-14, -16, 8, 1, P.hair); b(6, -17, 8, 1, P.hair);
  } else if (d.kind === 'stor') {
    b(-5, -22, 10, 22, P.ink); b(-4, -21, 3, 21, P.shade); b(5, -16, 8, 3, P.ink); b(11, -22, 3, 8, P.ink); b(-11, -13, 7, 3, P.ink);
    for (let i = 0; i < 4; i++) b(-2 + i * 2, -26 - ((f / 2 + i * 7) % 22), 2, 2, i & 1 ? P.orange : P.stoneD);
  } else if (d.kind === 'dim') {
    b(-9, -4, 18, 4, P.shade); b(-6, -7, 12, 3, P.stoneD); ctx.globalAlpha = 0.4; for (let i = 0; i < 5; i++) { const q = (f / 2 + i * 13) % 60; o(Math.sin((q + i * 9) / 9) * 5, -8 - q, 3 + Math.floor(q / 12), P.stone); } ctx.globalAlpha = 1;
  } else if (d.kind === 'hrast' || d.kind === 'vrba') {
    const [k, m, l] = d.kind === 'vrba' ? ['#3c7c5c', '#58986c', P.greenL] : [P.greenD, '#2c7c38', P.green];
    b(-6, -60, 12, 60, P.woodD); b(-5, -60, 4, 60, P.hair); o(-18, -66, 18, k); o(18, -64, 17, k); o(0, -80, 24, k); o(-4, -84, 18, m); o(-20, -70, 12, m); o(14, -70, 11, m); o(-8, -92, 8, l);
    if (d.kind === 'vrba') for (let i = -30; i < 34; i += 6) b(i, -60, 2, 22 + ((i * i) % 14), m);
  } else if (d.kind === 'bor') {
    b(-3, -30, 6, 30, P.woodD);
    for (let k = 0; k < 4; k++) for (let q = 0; q < 18; q++) { const w = (6 + k * 3) * (q / 14); b(-w, -84 + k * 16 + q, Math.max(1, Math.round(w * 2)), 1, q < 4 ? P.green : P.greenD); }
  } else if (d.kind === 'grm') { o(-8, -6, 8, P.greenD); o(7, -7, 9, P.greenD); o(0, -10, 8, P.green); for (const a of [-9, -2, 5, 9]) b(a, -8 + (a & 3), 2, 2, P.red); } else if (d.kind === 'praprot') { for (const a of [-1, 1]) for (let i = 0; i < 3; i++) for (let q = 0; q < 16; q++) b(a * q * (0.5 + i * 0.25), -q * (1.3 - i * 0.35) + q * q * 0.03 - 2, 3, 2, q & 2 ? P.green : P.greenD); } else if (d.kind === 'trst') { for (let i = 0; i < 5; i++) { const h = 24 + ((i * 7) % 9); b(i * 4 - 10, -h, 1, h, P.greenD); b(i * 4 - 11, -h - 4, 3, 7, P.hair); } } else if (d.kind === 'slap') {
    const h = (d.h || 8) * 16;
    ctx.globalAlpha = 0.7; b(-14, -h, 28, h + 16, '#2c7c90');
    for (let i = 0; i < 7; i++) for (let q = (f * 3 + i * 23) % 40; q < h; q += 40) b(-13 + i * 4, -h + q, 2, 14, i & 1 ? P.skyL : P.white);
    ctx.globalAlpha = 1;
  } else if (d.kind === 'listje') { o(-120, -46, 40, P.greenD); o(0, -60, 46, P.greenD); o(120, -46, 40, P.greenD); o(-60, -50, 36, '#2c7c38'); o(66, -52, 36, '#2c7c38'); }
}

/* ------------------------------------------------------------ tema in luči (jame) */
let dark = null;
const disk = (g, x, y, q) => { for (let d = -q; d <= q; d += 2) { const w = Math.round(Math.sqrt(q * q - d * d) / 2) * 2; g.fillRect(Math.round(x) - w, Math.round(y) + d, w * 2, 2); } };
function light(g, x, y, r, f) { for (const [k, a] of [[1, 0.35], [0.84, 0.5], [0.66, 1]]) { g.globalAlpha = a; disk(g, x, y, Math.round(r * k + (f ? Math.sin(f / 7) * 1.5 : 0))); } g.globalAlpha = 1; }
function darkness(ctx, s, v, X, Y, f) {
  if (!dark) { dark = document.createElement('canvas'); dark.width = W; dark.height = H; }
  const g = dark.getContext('2d'), L = v.L, fl = v.reduced ? 0 : f;
  // 2-1: tema se poglablja prvih 16 ploščic za vhodom
  const deep = L.n === 1 ? Math.min(1, Math.max(0.25, s.p.x / T / 16 + (s.p.y / T > 12 ? 1 : 0))) : 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, W, H);
  g.fillStyle = L.bg === 'kristal' ? `rgba(16,6,34,${(s.boss ? 0.5 : 0.8) * deep})` : `rgba(8,5,16,${0.86 * deep})`;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  const tx = X(s.p.x) + s.p.dir * 14, ty = Y(s.p.y) - 16;
  light(g, tx, ty, s.boss ? 180 : 108, fl);
  for (const o of s.ob) if (o.k === 'kristal' && inView(X(o.x), Y(o.y), 90)) light(g, X(o.x), Y(o.y) - 12, o.lit ? 80 : 16, 0);
  L.cps.forEach((c, i) => { if (s.cp > i && inView(X(c.x), Y(c.y), 60)) light(g, X(c.x), Y(c.y) - 36, 40, fl); });
  if (L.exit && inView(X(L.exit.x), Y(L.exit.y), 60)) light(g, X(L.exit.x), Y(L.exit.y) - 20, 44, 0);
  L.items.forEach((q, i) => { if (!s.got[i] && inView(X(q.x), Y(q.y), 20)) light(g, X(q.x), Y(q.y) - 8, 12, 0); });
  ctx.drawImage(dark, 0, 0);
  ctx.globalAlpha = 0.09 * deep; ctx.fillStyle = P.orange; disk(ctx, tx, ty, 70); ctx.globalAlpha = 1;      // topel soj bakle
  if (f % 97 > 5) for (const e of s.en) { const x = X(e.x) + (e.dir < 0 ? -6 : 3), y = Y(e.y) - Math.round(e.h / SUB / 2) - 2; if (inView(x, y, 0)) { box(ctx, x, y, 2, 2, P.yellow); box(ctx, x + 4, y, 2, 2, P.yellow); } }
}

/* ------------------------------------------------------------ HUD */
export function drawHud(ctx, s, v) {
  const L = s.L, p = s.p, low = s.time < 30 * FPS && !L.bonus, icon = (n, x, y, k = 14) => ctx.drawImage(spr(n, 0).cv, 1, 2, 14, 14, x, y, k, k);
  box(ctx, 0, 0, W, HUD_H, P.shade); box(ctx, 0, HUD_H - 1, W, 1, P.ink); box(ctx, 0, 0, W, 1, P.hairL);
  drawText(ctx, String(s.score).padStart(6, '0'), 3, 3, P.white);
  drawText(ctx, L.bonus ? 'BONUS' : L.daily ? 'DAN' : `${L.world}-${L.n}`, 3, 13, s.round === 2 ? P.red : P.orange);
  if (!s.inf) { const j = spr('stoji', 0); ctx.drawImage(j.cv, j.ox - 11, j.oy - 35, 22, 18, 30, 12, 12, 10); drawText(ctx, '×' + s.lives, 43, 13, P.white); } else if (!L.bonus) drawText(ctx, '∞', 34, 13, P.stoneL);
  if (!L.bonus) {
    for (let i = 0; i < p.maxHp; i++) { ctx.globalAlpha = i < p.hp ? 1 : 0.22; icon('srcek', 62 + i * 12, 1, 11); ctx.globalAlpha = 1; }
    for (let i = 0; i < LETTERS.length; i++) drawText(ctx, LETTERS[i], 62 + i * 8, 14, s.letters & (1 << i) ? P.yellow : P.stone);
  }
  const full = s.food >= L.quota, w = 104, x = 112, k = L.quota ? Math.min(1, s.food / L.quota) : 1, q = Math.round((w - 2) * k);
  icon('stegno', x, 3);
  box(ctx, x + 16, 5, w, 8, P.ink); box(ctx, x + 17, 6, q, 6, full ? P.green : P.orange); box(ctx, x + 17, 6, q, 2, full ? P.greenL : P.yellow);
  drawText(ctx, L.bonus ? String(s.food) : `${s.food}/${L.quota}`, x + 16 + w / 2, 15, full ? P.greenL : P.white, { align: 'center' });
  if (p.axe) { icon('sekira', 238, 1); box(ctx, 239, 18, Math.ceil((p.axe / ITEMS.sekira.frames) * 12), 2, P.yellow); }
  if (p.stones) { icon('vreca', 254, 1); drawText(ctx, String(p.stones), 258, 15, P.white); }
  drawText(ctx, 'ČAS', W - 3, 3, P.cream, { align: 'right' });
  drawText(ctx, String(Math.max(0, Math.ceil(s.time / FPS))), W - 3, 13, low && (v.f >> 3) & 1 ? P.red : P.white, { align: 'right' });
}

/* ------------------------------------------------------------ ?debug=1: mreža, loki skoka, hitboxi */
function debug(ctx, s, X, Y, cx, cy, o) {
  if (o.grid) { ctx.globalAlpha = 0.18; for (let x = -(cx % 16); x < W; x += 16) box(ctx, x, 0, 1, H, P.white); for (let y = -(cy % 16); y < H; y += 16) box(ctx, 0, y, W, 1, P.white); ctx.globalAlpha = 1; }
  if (o.arcs) for (const v0 of [0, B.runMax]) {
    let x = s.p.x, y = s.p.y, vx = v0, vy = -B.jumpV;
    for (let i = 0; i < 70; i++) { vy += vy < 0 ? B.gravUp : B.gravDown; vx = Math.min(B.runMax, vx + B.airAcc); x += vx * s.p.dir; y += vy; if (i % 2 === 0) box(ctx, X(x), Y(y), 1, 1, v0 ? P.yellow : P.teal); }
  }
  if (o.hitboxes) {
    const fr = (b, c) => { const x = X(b.x - b.hw), y = Y(b.y - b.h), w = Math.round((b.hw * 2) / SUB), h = Math.round(b.h / SUB); box(ctx, x, y, w, 1, c); box(ctx, x, y + h - 1, w, 1, c); box(ctx, x, y, 1, h, c); box(ctx, x + w - 1, y, 1, h, c); };
    for (const e of s.ob) if (e.hw) fr(e, P.teal);
    for (const e of s.L.secrets) fr(e, P.pink);
    for (const e of [...s.en, ...s.sh, ...(s.boss ? [s.boss] : [])]) fr(e, P.red);
    if (s.L.exit) fr(s.L.exit, P.white);
    fr(s.p, P.greenL);
    const c = clubBox(s.p);
    if (c) fr(c, P.yellow);
    drawText(ctx, `${s.p.x >> 10},${(s.p.y - 1) >> 10}`, 4, 190, P.white, { shadow: P.ink });
  }
}
