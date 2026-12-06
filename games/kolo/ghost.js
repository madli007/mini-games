/* =====================================================================
   KAMNITO KOLO — ghost: prosojen Kremen iz posnetka vnosov (ne iz pozicij).
   Posnetek odseka { v, n, inputs, frames } se predvaja v lastni simulaciji (vadba odseka n), ki teče
   v koraku z igralčevo vožnjo od začetka odseka. Ker je fizika deterministična, ghost natanko ponovi tek.
   Posnetek teka { v, seed, mode, start, inputs } (dnevna proga) teče od začetka teka vzporedno z igralcem.
   Ghostov je lahko do 3 (moj najboljši, najboljši med prijatelji, igralec z lestvice) — vsak z imenom,
   barvo oznake in kozmetiko (meta: { name, mark, skin, who }). Ghosti ne trčijo z ničemer.
   ===================================================================== */
import { simInit, simStep } from './sim.js';
import { SECTIONS } from './sections/index.js';
import { player, recorder, VERSION, initFor, validGhost, validReplay } from './replay.js';

export const MAX_GHOSTS = 3;

/** Ghost iz posnetka odseka ali teka g (ali null). meta = { name, mark, skin, who }. */
export function makeGhost(g, meta = {}) {
  if (!g || !g.inputs) return null;
  let s;
  if (g.mode) {
    if (!validReplay(g)) return null;
    s = initFor(g);
  } else {
    if (!validGhost(g)) return null;
    const sec = SECTIONS[g.n - 1];
    if (!sec) return null;
    s = simInit({ mode: 'vadba', start: g.n, seed: 'ghost', inf: true, sections: [sec] });
  }
  const p = player(g.inputs);
  const run = !!g.mode;
  return {
    s, n: g.n || g.start, frames: g.frames, run, ...meta,
    step() { if (!s.over && !p.done) simStep(s, p.next()); },
    get done() { return p.done || s.over || (!run && s.phase === 'tally'); },
    get k() { return s.k; },
  };
}

/** Snemalnik odseka: push(maska) za vsak korak odseka, done(frames) → posnetek odseka. */
export function sectionRecorder(n) {
  const r = recorder();
  return { n, push: m => r.push(m), done: frames => ({ v: VERSION, n, inputs: r.rle(), frames }) };
}
