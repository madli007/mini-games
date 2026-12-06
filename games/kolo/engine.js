/* =====================================================================
   KAMNITO KOLO — vmesnik za vstavitev: play(opts) → { promise, sim, pause, resume, quit, setSpeed, … }.
   Fiksen korak 60 Hz (akumulator), izris polja 320×200 + HUD, zvok, snemanje vnosov (cel tek in po odsekih),
   ghost najboljšega teka odseka.
   opts: { canvas, hud, seed, mode, start, inf, god, skipTo, input: () => maska | replay: '<rle>' | bot: true,
           sound, reduced, hitboxes, arcs, speed, label, best, ghostFor: n => posnetek odseka | null,
           onEvent(ev, s), onSection(rec, sectionRep, s) }
   promise → { sim, summary, rep, quit }   rep = { v, seed, mode, start, inf, inputs, score, frames }
   ===================================================================== */
import { simInit, simStep, simQuit, simSkipTo, summary } from './sim.js';
import { drawFrame, drawHud, pushEvents } from './draw.js';
import { recorder, player, VERSION } from './replay.js';
import { makeGhost, sectionRecorder } from './ghost.js';
import { makeBot } from './bot.js';
import * as A from './audio.js';
import { PHASE, SUB } from './balance.js';

const STEP = 1 / 60;

export function play(o) {
  const ctx = o.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const hctx = o.hud?.getContext('2d');
  if (hctx) hctx.imageSmoothingEnabled = false;
  const s = simInit({ seed: o.seed, mode: o.mode, start: o.start, inf: o.inf, god: o.god });
  if (o.skipTo != null) { for (let i = 0; i < PHASE.intro; i++) simStep(s, 0); simSkipTo(s, o.skipTo); }
  const rec = recorder();
  const pl = o.replay ? player(o.replay) : null;
  const bot = o.bot ? makeBot({ budget: 30000 }) : null;
  let paused = false, ended = false, acc = 0, last = 0, raf = 0, overT = 0, quitFlag = false;
  let secRec = null, ghost = null, curSi = -1, roll = 0;
  let resolve;
  const promise = new Promise(res => { resolve = res; });

  const startSection = () => {
    curSi = s.si;
    secRec = sectionRecorder(s.sec.n);
    const g = s.mode !== 'dnevna' && o.ghostFor ? o.ghostFor(s.sec.n) : null;
    ghost = g ? makeGhost(g) : null;
  };
  if (o.skipTo == null) startSection();

  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
    const rep = { v: VERSION, seed: String(o.seed), mode: s.mode, start: s.start, inf: !!o.inf, inputs: rec.rle(), score: s.score, frames: s.frame };
    resolve({ sim: s, summary: summary(s), rep, quit: quitFlag });
  };

  const step = () => {
    if (s.over) { if (++overT > (s.won && !s.quit ? PHASE.overWin : PHASE.overLose)) finish(); return; }
    if (pl && pl.done) { if (++overT > 90) finish(); return; }
    if (curSi !== s.si) startSection();
    const mask = pl ? pl.next() : bot ? bot(s) : (o.input ? o.input() : 0);
    simStep(s, mask);
    rec.push(s.lastInput);
    secRec?.push(s.lastInput);
    if (ghost && !ghost.done) ghost.step();
    pushEvents(s.events, s);
    for (const ev of s.events) {
      if (o.sound !== false) A.onEvent(ev, s);
      if (ev.t === 'section' && secRec) o.onSection?.(ev.rec, secRec.done(ev.rec.frames), s);
      o.onEvent?.(ev, s);
    }
    if (o.sound !== false) {
      A.setGear(s.k.gear);
      if ((s.phase === 'ride' || s.phase === 'boss') && !s.k.air && ++roll >= 26 - s.k.gear * 4) { roll = 0; A.sfx('roll', s.k.gear); }
      if (s.boulder.on && (s.frame & 15) === 0) A.sfx('rumble', Math.max(0, Math.min(1, 1 - (s.k.x - s.boulder.x) / (200 * SUB))));
      if (s.phase === 'tally' && s.pt < 120 && (s.pt & 3) === 0) A.sfx('tick');
    }
  };

  const render = () => {
    drawFrame(ctx, s, { reduced: o.reduced, hitboxes: o.hitboxes, arcs: o.arcs, label: o.label, paused, overT, ghost: ghost && !ghost.done ? ghost : null, ghostLabel: ghost ? 'GHOST: TVOJ NAJBOLJŠI' : '' });
    if (hctx) drawHud(hctx, s, { best: o.best || 0, sections: s.mode === 'pot' || s.mode === 'moderna' ? 6 : 6 });
  };

  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
    last = now;
    if (!paused) {
      acc += dt * (o.speed || 1);
      let n = 0;
      while (acc >= STEP && n < 10 && !ended) { step(); acc -= STEP; n++; }
      if (n >= 10) acc = 0;
    }
    if (!ended) render();
  };

  const onVis = () => { if (document.hidden && !paused && !s.over) api.pause(); };
  document.addEventListener('visibilitychange', onVis);

  const api = {
    promise,
    get sim() { return s; },
    get paused() { return paused; },
    pause() { paused = true; A.stopSong(); render(); },
    resume() {
      paused = false; last = 0;
      if (o.sound !== false && !s.over && (s.phase === 'ride' || s.phase === 'boss')) A.playSong(s.boss ? 'boss' : A.rideSong(s.sec.theme));
    },
    quit() { quitFlag = true; simQuit(s); finish(); },
    setSpeed(v) { o.speed = v; },
    get speed() { return o.speed || 1; },
    setHitboxes(v) { o.hitboxes = v; },
    redraw: render,
  };
  if (o.skipTo != null) startSection();
  raf = requestAnimationFrame(loop);
  return api;
}
