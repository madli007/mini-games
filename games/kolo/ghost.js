/* =====================================================================
   KAMNITO KOLO — ghost: prosojen Kremen iz posnetka vnosov (ne iz pozicij).
   Posnetek odseka { v, n, inputs, frames } se predvaja v lastni simulaciji (vadba odseka n), ki teče
   v koraku z igralčevo vožnjo od začetka odseka. Ker je fizika deterministična, ghost natanko ponovi tek.
   ===================================================================== */
import { simInit, simStep } from './sim.js';
import { SECTIONS } from './sections/index.js';
import { player, recorder, VERSION } from './replay.js';

/** Ghost za odsek n iz posnetka g (ali null). */
export function makeGhost(g) {
  if (!g || !g.inputs) return null;
  const sec = SECTIONS[g.n - 1];
  if (!sec) return null;
  const s = simInit({ mode: 'vadba', start: g.n, seed: 'ghost', inf: true, sections: [sec] });
  const p = player(g.inputs);
  return {
    s, n: g.n, frames: g.frames,
    step() { if (!s.over && !p.done) simStep(s, p.next()); },
    get done() { return p.done || s.over || s.phase === 'tally'; },
    get k() { return s.k; },
  };
}

/** Snemalnik odseka: push(maska) za vsak korak odseka, done(frames) → posnetek odseka. */
export function sectionRecorder(n) {
  const r = recorder();
  return { n, push: m => r.push(m), done: frames => ({ v: VERSION, n, inputs: r.rle(), frames }) };
}
