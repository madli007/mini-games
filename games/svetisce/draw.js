/* =====================================================================
   POT V SVETIŠČE — izris celotnega zaslona 320×200: preizkušnja, Iskalec, HUD, prekrivni napisi faz.
   ===================================================================== */
import { C, PAL } from '../../shared/retro/palette.js';
import { rect, px } from '../../shared/retro/gfx.js';
import { drawText } from '../../shared/retro/font.js';
import { drawBody, drawTrail, tint } from './oprema.js';
import { HERO } from './balance.js';
import { heroBox } from './trials/common.js';
import { TRIALS } from './trials/index.js';
import { PH } from './run.js';
import * as kopja from './trials/kopja.draw.js';
import * as stopnice from './trials/stopnice.draw.js';
import * as most from './trials/most.draw.js';
import * as reka from './trials/reka.draw.js';
import * as dvorisce from './trials/dvorisce.draw.js';
import * as hodnik from './trials/hodnik.draw.js';
import * as vrata from './trials/vrata.draw.js';
import * as slap from './trials/slap.draw.js';
import * as rov from './trials/rov.draw.js';
import * as plosce from './trials/plosce.draw.js';
import * as kipi from './trials/kipi.draw.js';

const DRAW = { kopja, stopnice, most, reka, dvorisce, hodnik, vrata, slap, rov, plosce, kipi };

let lastWalk = -1, lastWalkF = -99;
function heroFrame(h, f) {
  if (h.walk !== lastWalk) { lastWalk = h.walk; lastWalkF = f; }
  if (h.duck) return 'duck';
  if (h.air) return 'jump';
  if (h.climb) return 'walk1';
  if (f - lastWalkF < 3) return ['walk1', 'stand', 'walk2', 'stand'][(h.walk >> 3) & 3];
  return 'stand';
}

/** Nariši Iskalca (tudi animacijo smrti: utripanje in padec iz zaslona). */
function drawHero(ctx, s, o) {
  const h = s.hero;
  let frame = heroFrame(h, o.frame | 0);
  const x = Math.round(h.x - s.cam - 8);
  let y = Math.round(h.y - 21);
  let flipV = false;
  if (o.deadT != null) {
    if (!o.reduced && o.deadT < 40 && (o.deadT >> 2) & 1) return;   // utripanje
    if (o.deadT >= 40) {
      flipV = true; frame = 'stand';
      const u = o.deadT - 40;
      y += Math.round(-u * 2 + u * u * 0.12);                         // skok in padec iz zaslona
    }
  }
  drawTrail(ctx, s, o.gear, p => drawBody(ctx, o.hero, 'jump', Math.round(p.x - s.cam - 8), Math.round(p.y - 21), { flip: p.face < 0, gear: o.gear }));
  drawBody(ctx, o.hero, frame, x, y, { flip: h.face < 0, flipV, gear: o.gear });
  if (o.hitboxes) {
    const b = heroBox(h);
    ctx.strokeStyle = PAL[C.yellow];
    ctx.strokeRect(Math.round(b.x0 - s.cam) + 0.5, Math.round(b.y0) + 0.5, HERO.w - 1, Math.round(b.y1 - b.y0) - 1);
  }
}

/** HUD: točke, krog, življenja, preizkušnja, bakla (čas). */
function hud(ctx, r, o) {
  rect(ctx, C.black, 0, 0, 320, 16);
  drawText(ctx, String(r.score).padStart(6, '0'), 2, 1, C.white);
  drawText(ctx, 'KROG ' + r.round, 160, 1, C.yellow, { align: 'center' });
  const lives = r.mode === 'practice' ? 0 : r.lives;
  for (let i = 0; i < Math.min(lives, 9); i++) drawText(ctx, '*', 312 - i * 9, 1, C.red);
  if (r.mode === 'practice') drawText(ctx, 'TRENING', 318, 1, C.lgreen, { align: 'right' });
  const mod = TRIALS[r.ti];
  drawText(ctx, r.single ? mod.name : `${r.pos + 1}/${r.order.length} ${mod.name}`, 2, 8, C.lgrey);
  // bakla: trak gori od desne proti levi
  const s = r.trial, left = Math.max(0, 1 - s.t / s.limit);
  const bw = 64, bx = 252;
  rect(ctx, C.dgrey, bx, 10, bw, 4);
  const w = Math.round(bw * left);
  rect(ctx, left < 0.25 ? C.red : C.orange, bx, 10, w, 4);
  rect(ctx, C.yellow, bx, 10, w, 1);
  if (w > 0) {
    const fl = o.reduced ? 0 : (r.frame >> 2) & 1;
    rect(ctx, C.yellow, bx + w - 1, 8 - fl, 3, 6 + fl); px(ctx, C.white, bx + w, 10);
    rect(ctx, C.red, bx + w, 7 - fl, 1, 1);
  }
}

function box(ctx, y, h) {
  rect(ctx, C.black, 24, y, 272, h);
  rect(ctx, C.yellow, 24, y, 272, 1); rect(ctx, C.yellow, 24, y + h - 1, 272, 1);
  rect(ctx, C.yellow, 24, y, 1, h); rect(ctx, C.yellow, 295, y, 1, h);
}

/** Celoten zaslon. o: { hero, gear, reduced, hitboxes, label, paused } */
export function drawFrame(ctx, r, o = {}) {
  const s = r.trial, mod = TRIALS[r.ti];
  const deadT = r.phase === 'dead' ? r.pt : null;
  const opts = { ...o, deadT, drawHero: () => drawHero(ctx, s, { ...o, deadT, frame: r.frame }) };
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 16, 320, 184); ctx.clip();
  DRAW[mod.id].draw(ctx, s, r.frame, opts);
  ctx.restore();
  hud(ctx, r, o);

  if (r.phase === 'intro') {
    const n = r.attempt ? PH.introRetry : PH.intro;
    if (r.pt < n - 10 || o.reduced || (r.pt >> 2) & 1) {
      box(ctx, 70, 44);
      drawText(ctx, r.attempt ? 'ŠE ENKRAT!' : r.single ? 'TRENING' : `PREIZKUŠNJA ${r.pos + 1}`, 160, 78, C.yellow, { align: 'center' });
      drawText(ctx, mod.name, 160, 92, C.white, { align: 'center' });
      if (r.pos === 0 && !r.attempt && r.mode !== 'practice') drawText(ctx, `KROG ${r.round}`, 160, 102, C.lgreen, { align: 'center' });
    }
  } else if (r.phase === 'clear' && r.bonus) {
    box(ctx, 66, 56);
    drawText(ctx, 'OPRAVLJENO!', 160, 72, C.lgreen, { align: 'center' });
    drawText(ctx, `ČAS        +${r.bonus.time}`, 160, 88, C.white, { align: 'center' });
    drawText(ctx, `BREZ NAPAKE +${r.bonus.clean}`, 160, 100, r.bonus.clean ? C.yellow : C.dgrey, { align: 'center' });
  } else if (r.phase === 'round') {
    box(ctx, 58, 70);
    drawText(ctx, 'VRATA SE ODPRO …', 160, 66, C.yellow, { align: 'center' });
    if (r.pt > 50) drawText(ctx, '… A POT SE PONOVI', 160, 80, C.white, { align: 'center' });
    if (r.pt > 90) drawText(ctx, `KROG ${r.round + 1} · TOČKE ×${r.round + 1}`, 160, 100, C.lgreen, { align: 'center' });
    if (r.pt > 90) drawText(ctx, r.round === 1 && r.v > 1 ? 'POT SE SPREMENI' : 'PASTI SO HITREJŠE', 160, 112, C.pink, { align: 'center' });
  } else if (r.phase === 'over') {
    box(ctx, 76, 40);
    drawText(ctx, r.mode === 'daily' && r.won ? 'POHOD KONČAN' : r.mode === 'practice' ? 'OPRAVLJENO!' : 'KONEC IGRE', 160, 84, C.yellow, { align: 'center' });
    drawText(ctx, `${r.score} TOČK`, 160, 98, C.white, { align: 'center' });
  }
  if (o.label) drawText(ctx, o.label, 160, 188, C.yellow, { align: 'center', shadow: C.black });
  if (o.paused) { box(ctx, 84, 24); drawText(ctx, 'PAVZA', 160, 92, C.yellow, { align: 'center' }); }
  tint(ctx, o.gear?.zaslon);
}
