/* =====================================================================
   JAMAR — ghost: vzporedna simulacija iz posnetka; izriše se samo prosojen Jamar (draw.js).
   ===================================================================== */
import { simStep } from './sim.js';
import { initFor, player, validReplay } from './replay.js';

/** Ghost za pripravljen nivo L ali null (neveljaven posnetek ali druga različica nivoja). */
export function makeGhost(rep, L) {
  if (!validReplay(rep) || rep.id !== L.id || rep.h !== L.hash) return null;
  const s = initFor(rep, L), p = player(rep.inputs);
  return {
    s, frames: rep.frames,
    get done() { return s.over || p.done; },
    step() { if (!this.done) simStep(s, p.next()); },
    /** Uvod se lahko preskoči: ghost počaka na začetek igre, da tečeta hkrati. */
    sync(main) { if (main.phase === 'intro') return false; let g = 0; while (s.phase === 'intro' && !this.done && g++ < 400) this.step(); return true; },
  };
}
