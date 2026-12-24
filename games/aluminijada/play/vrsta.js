/* ALUMINIJADA — vrsta.js: čez koliko potez je ekipa na vrsti; vrstni red odigra pravi motor na majhni kopiji, zato se z njim vedno ujema. */
import { startTurn, teamAlive } from '../engine/turn.js';

/** 0 = zdaj, 1 = naslednja …; -1, če je ekipa izločena ali je tekme konec. Predpostavi, da vmes nihče ne izpade. */
export function doPoteze(s, ekipa) {
  if (s.stage === 'konec' || !(ekipa >= 0) || !teamAlive(s, ekipa)) return -1;
  if (s.active >= 0 && s.units[s.active].team === ekipa) return 0;
  const q = JSON.parse(JSON.stringify({ ...s, ops: [], shots: [], items: [] }));
  for (let i = 1; i <= 40; i++) { startTurn(q, []); if (q.units[q.active].team === ekipa) return i; }
  return -1;
}
