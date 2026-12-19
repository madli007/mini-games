/* =====================================================================
   JAMAR — ghost: vzporedna simulacija iz posnetka; izriše se samo prosojen Jamar (draw.js).
   Do 3 hkrati (moj, prijatelj, igralec z lestvice); meta: { name, color, look: pripona sprita, who, user }.
   ===================================================================== */
import { simStep } from './sim.js';
import { initFor, player, validReplay } from './replay.js';

/** Ghost za pripravljen nivo L ali null (neveljaven posnetek ali druga različica nivoja). */
export function makeGhost(rep, L, meta = {}) {
  if (!validReplay(rep) || rep.id !== L.id || rep.h !== L.hash || (rep.round || 1) !== L.round) return null;
  const s = initFor(rep, L), p = player(rep.inputs);
  return {
    ...meta, s, frames: rep.frames,
    get done() { return s.over || p.done; },
    step() { if (!this.done) simStep(s, p.next()); },
    /** Uvod se lahko preskoči: ghost počaka na začetek igre, da tečeta hkrati. */
    sync(main) { if (main.phase === 'intro') return false; let g = 0; while (s.phase === 'intro' && !this.done && g++ < 400) this.step(); return true; },
  };
}
