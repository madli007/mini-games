/* =====================================================================
   LETALSKA PATRULJA — vmesnik za vstavitev: play(opts) → { promise, sim, pause, resume, quit, setSpeed, … }.
   Fiksen korak 60 Hz (akumulator), izris na platnu 160×224 + plošča, zvok, snemanje vnosov.
   opts: { canvas, panels: { side, top }, panelLayout: () => 'side'|'top', skipTo, seed, mode, level, infLoops, god,
           input: s => maska | replay: '<rle>' | bot: true, sound, reduced, hitboxes, paths, speed, label,
           best, touch: () => bool, onEvent(ev, s), onFrame(s),
           // 2. del: co-op host (players: 2, masks(myMask, s) → [m0, m1], onStep(s) po vsakem koraku, state: prevzeto stanje
           // ob prenosu hosta), me (indeks mojega letala), skins ([videz po igralcih]), radar: () => [{ x, y, over, skin }] }
   promise → { sim, summary, rep, quit }   rep = { v: 1, seed, mode, level, inf, inputs, score, frames }
   ===================================================================== */
import { simInit, simStep, simQuit, simSkipTo, summary } from './sim.js';
import { drawFrame, drawPanel } from './draw.js';
import { recorder, player } from './replay.js';
import { makeBot } from './bot.js';
import * as A from './audio.js';
import { VERSION } from './replay.js';

const STEP = 1 / 60;

export function play(o) {
  const ctx = o.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const s = o.state || simInit({ seed: o.seed, mode: o.mode, level: o.level, god: o.god, infLoops: o.infLoops, players: o.players, hitMul: o.hitMul, round: o.round });
  if (o.skipTo != null && !o.state) simSkipTo(s, o.skipTo);
  const rec = recorder();
  const pl = o.replay ? player(o.replay) : null;
  const bot = o.bot ? makeBot({ me: o.me | 0 }) : null;
  let paused = false, ended = false, acc = 0, last = 0, raf = 0, overT = 0, quitFlag = false;
  let resolve;
  const promise = new Promise(res => { resolve = res; });

  const finish = () => {
    if (ended) return;
    ended = true;
    cancel();
    document.removeEventListener('visibilitychange', onVis);
    const rep = { v: VERSION, seed: String(o.seed), mode: o.mode || 'campaign', level: o.mode === 'daily' ? 0 : (o.level | 0 || 1), inf: !!o.infLoops, inputs: rec.rle(), score: s.score, frames: s.frame };
    resolve({ sim: s, summary: summary(s), rep, quit: quitFlag });
  };

  const step = () => {
    if (s.over) { if (++overT > 150) finish(); return; }
    if (pl && pl.done) { if (++overT > 90) finish(); return; }   // posnetek prekinjenega teka: konec vnosov
    const mask = pl ? pl.next() : bot ? bot(s) : (o.input ? o.input(s) : 0);
    simStep(s, o.masks ? o.masks(mask, s) : mask);
    rec.push(s.lastInput);
    o.onStep?.(s);
    for (const ev of s.events) {
      if (o.sound !== false) A.onEvent(ev);
      o.onEvent?.(ev, s);
    }
  };

  const render = () => {
    const touch = o.touch ? o.touch() : false;
    drawFrame(ctx, s, { reduced: o.reduced, hitboxes: o.hitboxes, paths: o.paths, label: o.label, paused, touch, me: o.me | 0, skins: o.skins, radar: o.radar?.() });
    const layout = o.panelLayout ? o.panelLayout() : 'side', pcv = o.panels?.[layout];
    if (pcv) {
      const pctx = pcv.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      drawPanel(pctx, s, { layout, best: o.best || 0, me: o.me | 0 });
    }
  };

  // v večigralskem načinu (o.background) teče tudi v skritem zavihku (rAF tam stoji → setTimeout z dohitevanjem)
  // Varovalo: če rAF ne pride v 200 ms (zavihek v ozadju), korak sproži časovnik in zanka dohiti zamujeno.
  let to = 0;
  const cancel = () => { cancelAnimationFrame(raf); clearTimeout(to); };
  const tick = () => { cancel(); loop(performance.now()); };
  const schedule = () => { raf = requestAnimationFrame(tick); if (o.background) to = setTimeout(tick, 200); };
  const loop = now => {
    schedule();
    const bg = o.background && (document.hidden || (last && now - last > 150));
    const dt = Math.min(bg ? 1.5 : 0.1, last ? (now - last) / 1000 : 0);
    last = now;
    if (!paused) {
      acc += dt * (o.speed || 1);
      let n = 0;
      const cap = bg ? 90 : 10;
      while (acc >= STEP && n < cap && !ended) { step(); acc -= STEP; n++; }
      if (n >= cap) acc = 0;
    }
    if (!ended) { if (!bg) render(); o.onFrame?.(s); }
  };

  const onVis = () => { if (document.hidden && !paused && !s.over && !o.noAutoPause) api.pause(); };
  document.addEventListener('visibilitychange', onVis);

  const api = {
    promise,
    get sim() { return s; },
    get paused() { return paused; },
    pause() { paused = true; A.stopSong(); render(); },
    resume() {
      paused = false; last = 0;
      if (o.sound !== false && !s.over && ['play', 'dead', 'boss'].includes(s.phase)) A.playSong(s.boss ? 'boss' : 'march');
    },
    quit() { quitFlag = true; simQuit(s); finish(); },
    setSpeed(v) { o.speed = v; },
    get speed() { return o.speed || 1; },
    /** Posnetek: hitro naprej do šefa (ali konca nivoja) brez izrisa. */
    skipToBoss() {
      const snd = o.sound; o.sound = false;
      const kr = () => s.en.some(e => e.on && e.type === 'kragulj' && e.y > 0), k0 = kr();   // mini šef dnevnega nivoja
      for (let i = 0; i < 60 * 240 && !s.over && s.phase !== 'boss' && !s.boss && (k0 || !kr()) && !(pl && pl.done); i++) { step(); if (s.phase === 'landing') break; }
      o.sound = snd;
      render();
    },
    setHitboxes(v) { o.hitboxes = v; },
    redraw: render,
  };
  schedule();
  return api;
}
