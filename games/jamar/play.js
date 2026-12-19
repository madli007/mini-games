/* =====================================================================
   JAMAR — zanka igre za en nivo: play(opts) → { promise, sim, pause, resume, quit, setSpeed, … }.
   Fiksen korak 60 Hz (akumulator), izris, zvok, snemanje vnosov, ghosti. Pot je zaporedje klicev (game.js).
   opts: { canvas, hud, level (JSON), mode, carry, god, up (nadgradnje), round, look: { body, trail }, input: () => maska | replay: '<rle>' | masks: [maske], rep (začetek posnetka),
           sound, reduced, speed, label, hints, ghosts: [{ rep, name, color, look }], setup(s), debug: { hitboxes, grid, arcs }, onEvent(ev, s) }
   promise → { sim, summary, rep, quit }
   ===================================================================== */
import { simInit, simStep, simQuit, summary } from './sim.js';
import { prepLevel } from './levels.js';
import { createView, stepView, drawFrame, drawHud } from './draw.js';
import { recorder, player, VERSION, initFor } from './replay.js';
import { makeGhost } from './ghost.js';
import { PHASE, FPS } from './balance.js';
import * as A from './audio.js';

const STEP = 1 / 60;

export function play(o) {
  const ctx = o.canvas.getContext('2d'), hctx = o.hud.getContext('2d');
  ctx.imageSmoothingEnabled = hctx.imageSmoothingEnabled = false;
  const round = o.rep?.round || o.round || 1, L = prepLevel(o.level, round);
  const s = o.rep ? initFor(o.rep, L) : simInit({ level: L, mode: o.mode, carry: o.carry, god: o.god, up: o.up || 0, round });
  o.setup?.(s);
  const view = createView(L, { reduced: o.reduced, look: o.look }), rec = recorder(), dbg = o.debug || {};
  const src = o.replay ? player(o.replay) : o.masks ? player(o.masks) : null;
  const ghosts = (o.ghosts || []).map(g => makeGhost(g.rep, L, g)).filter(Boolean);
  const carry = o.carry ? [o.carry.score, o.carry.lives, o.carry.nextLife] : undefined;
  let paused = false, ended = false, quitFlag = false, acc = 0, last = 0, raf = 0, overT = 0, synced = false, resolve;
  const promise = new Promise(r => { resolve = r; });
  const on = () => o.sound !== false;

  const music = () => {
    if (!on() || s.over) return;
    if (s.phase === 'tally') return;
    if ((s.boss && s.boss.st !== 'bezi') || s.lov > 0) A.ensureSong('sef'); else A.ensureSong(L.music, { tempo: s.time < 30 * FPS && !L.bonus ? 1.3 : 1 });
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
    resolve({ sim: s, summary: summary(s), quit: quitFlag, rep: { v: VERSION, id: L.id, h: L.hash, mode: s.mode, ...(carry ? { carry } : {}), ...(s.up ? { up: s.up } : {}), ...(s.round === 2 ? { round: 2 } : {}), inputs: rec.rle(), frames: s.frames, score: s.score } });
  };
  const step = () => {
    if (s.over) { view.f++; if (++overT > (s.won ? 6 : PHASE.over)) finish(); return; }
    if (src?.done) { if (++overT > 60) { quitFlag = true; finish(); } return; }
    const m = src ? src.next() : o.input ? o.input() : 0;
    simStep(s, m);
    rec.push(m);
    if (!synced && ghosts.length) synced = ghosts.map(g => g.sync(s)).every(Boolean);
    if (synced) for (const g of ghosts) g.step();
    stepView(view, s);
    for (const ev of s.events) {
      if (on()) {
        A.onEvent(ev);
        if (ev.t === 'go' || ev.t === 'respawn') music();
        else if (ev.t === 'hurry') { A.stopSong(); music(); } else if (ev.t === 'boss') A.playSong('sef'); else if (ev.t === 'chase') music(); else if (ev.t === 'chaseEnd' && !s.boss) A.playSong(L.music); else if (ev.t === 'bossDown') A.playSong(L.music); else if (ev.t === 'die') A.stopSong(); else if (ev.t === 'tally') A.playSong('stetje'); else if (ev.t === 'over') A.playSong('konec');
      }
      o.onEvent?.(ev, s);
    }
    if (on() && s.phase === 'tally' && s.pt < 96 && s.pt % 5 === 0) A.sfx('tick');
  };
  const render = () => {
    drawFrame(ctx, s, view, { paused, label: o.label, hints: o.hints, ghosts, ...dbg });
    drawHud(hctx, s, view);
  };
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
    last = now;
    if (!paused) {
      acc += dt * (o.speed || 1);
      let n = 0;
      while (acc >= STEP && n < 24 && !ended) { step(); acc -= STEP; n++; }
      if (n >= 24) acc = 0;
    }
    if (!ended) render();
  };
  const onVis = () => { if (document.hidden && !paused && !s.over) api.pause(); };
  document.addEventListener('visibilitychange', onVis);
  const api = {
    promise,
    get sim() { return s; },
    get view() { return view; },
    get paused() { return paused; },
    pause() { paused = true; A.stopSong(); render(); },
    resume() { paused = false; last = 0; if (s.phase === 'play') music(); },
    music,
    quit() { quitFlag = true; simQuit(s); finish(); },
    setSpeed(v) { o.speed = v; },
    /** Posnetek: preskoči n korakov brez zvoka. */
    skip(n) { const snd = o.sound; o.sound = false; for (let i = 0; i < n && !ended && !s.over; i++) step(); o.sound = snd; if (!ended) { render(); if (!paused) music(); } },
    /** Debug in preizkus: n korakov brez čakanja na sličico. */
    advance(n = 1) { for (let i = 0; i < n && !ended; i++) step(); if (!ended) render(); },
  };
  raf = requestAnimationFrame(loop);
  return api;
}
