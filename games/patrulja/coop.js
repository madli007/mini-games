/* =====================================================================
   LETALSKA PATRULJA — co-op v živo (2 igralca), host-authoritative. Protokol in čista logika: net.js.
   Sporočila (room.send, vsem):
     'pt:in'    gost → host   { s, m: [maske] }                  paketno vsake 3 sličice
     'pt:snap'  host → vsi    snapOf(s, ack)                      15 Hz
     'pt:full'  host → vsi    { st: packState(s), slots, to? }    2 Hz in na zahtevo ('pt:hello')
     'pt:hello' gost → host   {}                                  ob (ponovni) povezavi: pošlji celotno stanje
     'pt:pause' kdorkoli      { on, by }                          premor za oba
   Host: hostHooks() vrne masks/onStep za engine.play; ob odhodu gosta njegovo letalo izgine (setAway), ob vrnitvi se vrne.
   Gost: guestPlay() — lastna zanka (rAF): izriše pogled iz posnetkov, svoje letalo napoveduje; ko postane host
   (hostChanged), se razreši z { promote: true, state } in igra nadaljuje kot host iz zadnjega celotnega stanja.
   ===================================================================== */
import { setAway, summary } from './sim.js';
import { drawFrame, drawPanel } from './draw.js';
import * as N from './net.js';
import * as A from './audio.js';

/** Indeks letala po id-ju igralca (slots = [id hosta ob začetku, id gosta]). */
export const slotOf = (slots, id) => slots.indexOf(id);

/**
 * Host: kljuke za engine.play (masks, onStep) + poslušanje sobe.
 * @returns {{ masks, onStep, destroy, queue }}
 */
export function hostHooks({ room, myId, slots, me, onPause }) {
  const queue = new N.InputQueue();
  const other = 1 - me;
  const offs = [];
  let sim = null;
  const sendFull = to => { if (sim) room.send('pt:full', { st: N.packState(sim), slots, to: to || null }); };
  offs.push(room.on('pt:in', (p, from) => { if (from !== myId && slotOf(slots, from) === other) queue.push(p); }));
  offs.push(room.on('pt:hello', (_p, from) => {
    if (from === myId) return;
    const i = slotOf(slots, from);
    if (i >= 0 && sim) { setAway(sim, i, false); queue.reset(); }
    sendFull(from);
  }));
  offs.push(room.on('playerLeft', p => { const i = slotOf(slots, p.id); if (i >= 0 && i !== me && sim) setAway(sim, i, true); }));
  offs.push(room.on('pt:pause', (p, from) => { if (from !== myId) onPause?.(p.on, from); }));
  return {
    queue,
    masks(myMask, s) {
      sim = s;
      const ms = [0, 0];
      ms[me] = myMask;
      ms[other] = s.ps[other]?.away ? 0 : queue.next();
      return ms;
    },
    onStep(s) {
      sim = s;
      if (s.frame % N.SNAP_EVERY === 0 || s.over) room.send('pt:snap', N.snapOf(s, queue.ack));
      if (s.frame % N.FULL_EVERY === 0) sendFull();
    },
    sendFull,
    destroy() { offs.forEach(f => f()); },
  };
}

/**
 * Gost: izris pogleda iz posnetkov, lokalna napoved svojega letala, pošiljanje vnosov.
 * o: { room, myId, me, slots, canvas, panels, panelLayout, input, skins, reduced, touch, sound, onEvent, view0 }
 * Vrne { promise, sim (pogled), pause, resume, quit, redraw } — promise → { sim, summary, quit, promote, state }.
 */
export function guestPlay(o) {
  const ctx = o.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const room = o.room, myId = o.myId;
  let view = o.view0 || N.emptyView({ seed: 'x', mode: 'practice', level: 1 });
  let full = null, a = null, b = null, bAt = 0, interval = 1000 * N.SNAP_EVERY / 60;
  let paused = false, ended = false, raf = 0, overT = 0, quitFlag = false, last = 0, acc = 0, gotFull = false;
  const pred = new N.Predictor();
  const batch = N.inputBatcher(pkt => room.send('pt:in', pkt));
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  const offs = [];
  const finish = (extra = {}) => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf); clearTimeout(to);
    batch.flush();
    offs.forEach(f => f());
    resolve({ sim: view, summary: summary(view), quit: quitFlag, ...extra });
  };
  offs.push(room.on('pt:full', p => {
    if (p.to && p.to !== myId) return;
    full = p.st;
    view = N.unpackState(full);   // statični deli (nivoji, skupine, dnevnik); dinamične prepiše naslednji posnetek
    if (b && (b.li !== full.li || b.rd !== full.round)) { a = null; b = null; }
    gotFull = true;
  }));
  offs.push(room.on('pt:snap', (p, from) => {
    if (from === myId || !gotFull) return;
    if (b && p.f <= b.f) return;
    // nov nivo ali krog: počakaj celotno stanje (levels, groups); do takrat uporabi le posnetek
    if (b && (p.li !== b.li || p.rd !== b.rd)) room.send('pt:hello', {});
    const now = performance.now();
    if (b) interval = Math.max(30, Math.min(200, interval * 0.8 + (now - bAt) * 0.2));
    a = b; b = p; bAt = now;
    pred.correct(p, o.me, view);
    // dogodki za zvok (le ključni, iz razlik)
    if (o.sound !== false && a) {
      if (p.ph !== a.ph) { if (p.ph === 'landing') A.onEvent({ t: 'landing' }); if (p.ph === 'boss') A.onEvent({ t: 'boss' }); if (p.ph === 'play' && a.ph === 'intro') A.onEvent({ t: 'go' }); }
      const me0 = a.ps[o.me], me1 = p.ps[o.me];
      if (me0 && me1 && (me0[2] & 1) && !(me1[2] & 1)) A.onEvent({ t: 'hit' });
      if (p.sc > a.sc && p.en.length < a.en.length) A.sfx('expl');
    }
  }));
  offs.push(room.on('pt:pause', (p, from) => { if (from !== myId) { paused = !!p.on; o.onPause?.(paused); } }));
  offs.push(room.on('hostChanged', ({ hostId }) => {
    if (hostId !== myId || ended) return;
    // prevzem: nadaljuj iz zadnjega celotnega stanja (≤ 0,5 s staro)
    const st = full ? N.unpackState(full) : null;
    finish({ promote: true, state: st });
  }));
  room.send('pt:hello', {});

  const render = () => {
    if (b) {
      const alpha = Math.min(1.2, (performance.now() - bAt) / interval);
      N.applySnap(view, a, b, a ? alpha : 1);
      const d = pred.display();
      const p = view.ps[o.me];
      if (d && p?.alive) { p.x = d.x; p.y = d.y; }
    }
    const touch = o.touch ? o.touch() : false;
    drawFrame(ctx, view, { reduced: o.reduced, paused, touch, me: o.me, skins: o.skins, label: gotFull ? '' : 'POVEZUJEM …' });
    const layout = o.panelLayout ? o.panelLayout() : 'side', pcv = o.panels?.[layout];
    if (pcv) { const pctx = pcv.getContext('2d'); pctx.imageSmoothingEnabled = false; drawPanel(pctx, view, { layout, me: o.me }); }
  };
  // skrit zavihek: rAF stoji → setTimeout (gost v ozadju še vedno pošilja vnose in konča igro)
  // zavihek v ozadju: rAF stoji → časovnik (200 ms) sproži korak, zanka dohiti zamujene sličice
  let to = 0;
  const tick = () => { cancelAnimationFrame(raf); clearTimeout(to); loop(performance.now()); };
  const schedule = () => { raf = requestAnimationFrame(tick); to = setTimeout(tick, 200); };
  const loop = now => {
    schedule();
    const dt = Math.min(1, last ? (now - last) / 1000 : 0);
    last = now;
    if (!paused) {
      acc += dt;
      if (acc > 0.5) acc = 0.5;   // največ 30 korakov dohitevanja
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        const m = o.input ? o.input(view) : 0;
        const seq = batch.push(m);
        pred.local(seq, m, view, o.me);
      }
    } else acc = 0;
    if (view.over) { overT ||= now; if (now - overT > 2500) return finish(); }
    if (!ended && !document.hidden) render();
  };
  schedule();
  return {
    promise,
    get sim() { return view; },
    get paused() { return paused; },
    pause() { paused = true; room.send('pt:pause', { on: true }); render(); },
    resume() { paused = false; last = 0; room.send('pt:pause', { on: false }); },
    setPaused(v) { paused = v; },
    quit() { quitFlag = true; finish(); },
    redraw: render,
  };
}
