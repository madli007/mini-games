/* =====================================================================
   POT V SVETIŠČE — vmesnik za vstavitev: play(opts) → { promise, pause, resume, quit, run }.
   Fiksen korak 60 Hz (akumulator), izris na platnu 320×200, zvok, snemanje vnosov.
   Uporablja ga game.js (vsi načini); druge strani ga lahko vstavijo.

   opts: {
     canvas,                      // <canvas width=320 height=200>
     seed, mode = 'adventure'|'daily'|'practice', round = 1, trial = 0,
     input: () => maska,          // vir vnosa (input.js); ali
     replay: '<rle>',             // predvajanje posnetka; ali
     bot: true,                   // demo (bot igra sam)
     v: 1|2,                      // različica pravil posnetka (privzeto trenutna)
     gear,                        // oprema iz trgovine (oprema.js opremaIz), samo videz
     hero: 'a'|'b', reduced, hitboxes, god, speed = 1 (×0,5 / ×1 / ×2), label,
     sound: true,                 // zvok in glasba (audio.js)
     onEvent(ev, run), onFrame(run)
   }
   promise → { run, summary, rep, quit }   rep = posnetek ({ v, seed, mode, round, trial, inputs, score, frames })
   ===================================================================== */
import { runInit, runStep, runQuit, runSummary, RULES_V } from './run.js';
import { drawFrame } from './draw.js';
import { recorder, player } from './replay.js';
import { runBot } from './bot.js';
import * as A from './audio.js';

const STEP = 1 / 60;

export function play(o) {
  const ctx = o.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const r = runInit({ seed: o.seed, mode: o.mode, round: o.round, trial: o.trial, god: o.god, v: o.v });
  const rec = recorder();
  const pl = o.replay ? player(o.replay) : null;
  const bot = o.bot ? runBot() : null;
  let paused = false, ended = false, acc = 0, last = 0, raf = 0, overT = 0, quitFlag = false;
  let resolve;
  const promise = new Promise(res => { resolve = res; });

  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
    const rep = { v: o.v === 1 ? 1 : RULES_V, seed: String(o.seed), mode: o.mode || 'adventure', round: o.round || 1, trial: o.trial || 0, inputs: rec.rle(), score: r.score, frames: r.frame };
    resolve({ run: r, summary: runSummary(r), rep, quit: quitFlag });
  };

  const step = () => {
    if (r.over) { if (++overT > 100) finish(); return; }
    const mask = pl ? pl.next() : bot ? bot(r) : (o.input ? o.input() : 0);
    runStep(r, mask);
    rec.push(r.lastInput);
    for (const ev of r.events) {
      if (o.sound !== false) A.onEvent(ev);
      o.onEvent?.(ev, r);
    }
  };

  const render = () => drawFrame(ctx, r, { hero: o.hero, gear: o.gear, reduced: o.reduced, hitboxes: o.hitboxes, label: o.label, paused });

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
    if (!ended) { render(); o.onFrame?.(r); }
  };

  const onVis = () => { if (document.hidden && !paused && !r.over) api.pause(); };
  document.addEventListener('visibilitychange', onVis);

  const api = {
    promise,
    get run() { return r; },
    get paused() { return paused; },
    pause() { paused = true; A.stopSong(); render(); },
    resume() { paused = false; last = 0; if (r.phase === 'play' && o.sound !== false) A.playSong('trial'); },
    /** Prekini tek: konec z doseženimi točkami. */
    quit() { quitFlag = true; runQuit(r); finish(); },
    setSpeed(v) { o.speed = v; },
    setHitboxes(v) { o.hitboxes = v; },
  };
  raf = requestAnimationFrame(loop);
  return api;
}
