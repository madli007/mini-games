/* =====================================================================
   KAMNITO KOLO — vmesnik za vstavitev: play(opts) → { promise, sim, pause, resume, quit, setSpeed, … }.
   Fiksen korak 60 Hz (akumulator), izris polja 320×200 + HUD, zvok, snemanje vnosov (cel tek in po odsekih),
   ghosti (do 3 posnetki) in tekmeci v dirki (stanja od drugod, le izris).
   opts: { canvas, hud, seed, mode, start, inf, god, skipTo, sections, input: () => maska | replay: '<rle>' | bot: true,
           sound, reduced, hitboxes, arcs, speed, label, best, skin,
           ghostsFor: (n, s) => [{ rep, name, mark, skin, who }] (posnetki odseka n),
           runGhosts: [{ rep, name, mark, skin }] (posnetki celega teka, npr. dnevna proga),
           ghostFor: n => posnetek (staro: samo moj ghost), ghostLabel,
           rivals: () => [{ k, secId, name, mark, skin }] (dirka: interpolirana stanja tekmecev),
           resume: { si, cpx, frames, falls } (dirka: ponovna povezava),
           onEvent(ev, s), onSection(rec, sectionRep, s), onStep(s) }
   promise → { sim, summary, rep, quit }   rep = { v, seed, mode, start, inf, inputs, score, frames }
   ===================================================================== */
import { simInit, simStep, simQuit, simSkipTo, simResume, summary } from './sim.js';
import { drawFrame, drawHud, pushEvents } from './draw.js';
import { recorder, player, VERSION, initFor } from './replay.js';
import { makeGhost, sectionRecorder, MAX_GHOSTS } from './ghost.js';
import { makeBot } from './bot.js';
import * as A from './audio.js';
import { PHASE, ZALET } from './balance.js';

const STEP = 1 / 60;

export function play(o) {
  const ctx = o.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const hctx = o.hud?.getContext('2d');
  if (hctx) hctx.imageSmoothingEnabled = false;
  const s = o.rep ? initFor(o.rep) : simInit({ seed: o.seed, mode: o.mode, start: o.start, inf: o.inf, god: o.god, sections: o.sections, scope: o.scope });
  if (o.setup) o.setup(s);
  if (o.resume) simResume(s, o.resume.si, o.resume.cpx, o.resume.frames, o.resume.falls);
  if (o.skipTo != null) { for (let i = 0; i < PHASE.intro; i++) simStep(s, 0); simSkipTo(s, o.skipTo); }
  const rec = recorder();
  const pl = o.replay ? player(o.replay) : null;
  const bot = o.bot ? makeBot({ budget: 30000 }) : null;
  let paused = false, ended = false, acc = 0, last = 0, raf = 0, overT = 0, quitFlag = false;
  let secRec = null, ghosts = [], curSi = -1, roll = 0, curRound = s.round;
  const runGhosts = (o.runGhosts || []).map(g => makeGhost(g.rep, g)).filter(Boolean).slice(0, MAX_GHOSTS);
  let resolve;
  const promise = new Promise(res => { resolve = res; });

  const startSection = () => {
    curSi = s.si; curRound = s.round;
    secRec = sectionRecorder(s.sec.n);
    if (runGhosts.length || s.mode === 'dnevna') { ghosts = []; return; }
    const list = o.ghostsFor ? o.ghostsFor(s.sec.n, s) || [] : o.ghostFor ? [{ rep: o.ghostFor(s.sec.n), name: '' }] : [];
    ghosts = list.map(g => g && makeGhost(g.rep, g)).filter(Boolean).slice(0, MAX_GHOSTS);
  };
  if (o.skipTo == null) startSection();

  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
    const rep = { v: VERSION, seed: String(s.seed ?? o.seed), mode: s.mode, start: s.start, inf: !!(o.inf ?? o.rep?.inf), inputs: rec.rle(), score: s.score, frames: s.frame, ...(s.mode === 'dirka' ? { scope: o.scope || o.rep?.scope || 'dnevna' } : {}) };
    resolve({ sim: s, summary: summary(s), rep, quit: quitFlag });
  };

  const step = () => {
    if (s.over) { if (++overT > (s.won && !s.quit ? (s.endings ? PHASE.overWin * 2 : PHASE.overWin) : PHASE.overLose)) finish(); return; }
    if (pl && pl.done) { if (++overT > 90) finish(); return; }
    if (curSi !== s.si || curRound !== s.round) startSection();
    const mask = pl ? pl.next() : bot ? bot(s) : (o.input ? o.input() : 0);
    const g5 = s.k.g5;
    simStep(s, mask);
    rec.push(s.lastInput);
    secRec?.push(s.lastInput);
    for (const g of ghosts) if (!g.done) g.step();
    for (const g of runGhosts) if (!g.done) g.step();
    pushEvents(s.events, s);
    for (const ev of s.events) {
      if (o.sound !== false) A.onEvent(ev, s);
      if (ev.t === 'section' && secRec) o.onSection?.(ev.rec, secRec.done(ev.rec.frames), s);
      o.onEvent?.(ev, s);
    }
    o.onStep?.(s);
    if (o.sound !== false) {
      A.setGear(s.k.gear);
      if (g5 < ZALET.frames && s.k.g5 >= ZALET.frames) A.sfx('zalet');
      if ((s.phase === 'ride' || s.phase === 'boss') && !s.k.air && ++roll >= 26 - s.k.gear * 4) { roll = 0; A.sfx('roll', s.k.gear); }
      if (s.boulder.on && (s.frame & 15) === 0) A.sfx('rumble', Math.max(0, Math.min(1, 1 - (s.k.x - s.boulder.x) / (200 * 64))));
      if (s.phase === 'tally' && s.pt < 120 && (s.pt & 3) === 0) A.sfx('tick');
    }
  };

  const sections = () => (s.mode === 'pot' || s.mode === 'moderna' || s.mode === 'nadaljuj' ? 18 : s.mode === 'vadba' ? 18 : s.secs.length);
  const render = () => {
    const list = [...ghosts.filter(g => !g.done), ...runGhosts.filter(g => !g.done), ...(o.rivals ? o.rivals() || [] : [])];
    drawFrame(ctx, s, {
      reduced: o.reduced, hitboxes: o.hitboxes, arcs: o.arcs, label: o.label, paused, overT, skin: o.skin,
      ghosts: list, ghostLabel: o.ghostLabel ?? (list.length && !o.rivals ? 'GHOST' : ''),
    });
    if (hctx) drawHud(hctx, s, { best: o.best || 0, sections: sections() });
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

  const onVis = () => { if (document.hidden && !paused && !s.over && !o.noAutoPause) api.pause(); };
  document.addEventListener('visibilitychange', onVis);

  const api = {
    promise,
    get sim() { return s; },
    get paused() { return paused; },
    get ghosts() { return ghosts; },
    pause() { paused = true; A.stopSong(); render(); },
    resume() {
      paused = false; last = 0;
      if (o.sound !== false && !s.over && (s.phase === 'ride' || s.phase === 'boss')) A.playSong(s.boss ? 'boss' : A.rideSong(s.sec.theme));
    },
    quit() { quitFlag = true; simQuit(s); finish(); },
    setSpeed(v) { o.speed = v; },
    get speed() { return o.speed || 1; },
    setHitboxes(v) { o.hitboxes = v; },
    /** Predvajalnik: hitro naprej (brez izrisa), dokler pred(s) ne velja ali max korakov. */
    fastForward(pred, max = 60 * 60 * 10) {
      const snd = o.sound;
      o.sound = false;
      for (let i = 0; i < max && !ended && !s.over && !pred(s); i++) step();
      o.sound = snd;
      render();
    },
    redraw: render,
  };
  if (o.skipTo != null) startSection();
  raf = requestAnimationFrame(loop);
  return api;
}
