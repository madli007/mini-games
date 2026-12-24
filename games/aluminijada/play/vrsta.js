/* ALUMINIJADA — vrsta.js: katere ekipe so naslednje na vrsti in čez koliko potez je izbrana; vrstni red odigra pravi motor na majhni kopiji, zato se z njim vedno ujema. */
import { startTurn, teamAlive } from '../engine/turn.js';

/** Ekipe naslednjih potez (brez trenutne), dokler naprej() vrača true. Predpostavi, da vmes nihče ne izpade. */
function odigraj(s, naprej) {
  const q = JSON.parse(JSON.stringify({ ...s, ops: [], shots: [], items: [] }));
  do startTurn(q, []); while (naprej(q.units[q.active].team));
}
const tece = s => s.stage !== 'konec' && s.units.some(u => u.m !== 'ven');
export function naslednje(s, koliko) {
  const out = []; if (tece(s) && koliko > 0) odigraj(s, t => out.push(t) < koliko);
  return out;
}
/** Ekipe do vključno izbrane, brez trenutne; prazno, če je izbrana na potezi ali je izločena. */
export function doVrste(s, ekipa) {
  if (doma(s, ekipa) !== 1) return [];
  const out = []; odigraj(s, t => out.push(t) < 40 && t !== ekipa); return out.at(-1) === ekipa ? out : [];
}
const doma = (s, ekipa) => (s.stage === 'konec' || !(ekipa >= 0) || !teamAlive(s, ekipa) ? -1 : s.active >= 0 && s.units[s.active].team === ekipa ? 0 : 1);
/** 0 = zdaj, 1 = naslednja …; -1, če je ekipa izločena ali je tekme konec. */
export const doPoteze = (s, ekipa) => { const k = doma(s, ekipa); return k === 1 ? doVrste(s, ekipa).length || -1 : k; };
