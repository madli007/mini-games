/* Nočna straža (prototip) — požrešni igralec za simulacijo. Vsako dejanje oceni po stanju, ki ostane za njim.
   Previdni upošteva še napovedane napade, brezskrbni (`careless`) jih ne gleda in samo razbija. */
import { dist, foes, heroes } from './rules/board.js';
import { applyAction, forecast, legalActions, preview } from './rules/battle.js';
import { CARDS, cardBlock } from './rules/cards.js';

function value(s, careless) {
  if (s.phase === 'won') return 1e6;
  if (s.phase === 'lost') return -1e6;
  const f = careless ? s : forecast(s).state;
  let v = s.star * 1.2;
  for (const u of f.units) v += u.side === 'hero' ? (u.down ? -60 : u.hp * 2.2) : -(9 + u.hp * 2.6);
  const hs = heroes(f);
  for (const u of foes(f)) if (hs.length) v -= 0.15 * Math.min(...hs.map(h => dist(h, u)));
  return v;
}

/** Naslednje dejanje bota (nikoli ne gleda, katero karto bi prinesla menjava). */
export function choose(s, careless = false) {
  let best = null, bv = value(s, careless) + 0.3;
  for (const a of legalActions(s)) {
    if (a.t === 'end' || a.t === 'swap') continue;
    const v = value(preview(s, a).state, careless) - (a.t === 'card' ? 0.2 : 0);
    if (v > bv) { bv = v; best = a; }
  }
  if (best) return best;
  if (s.plays > 0 && s.swaps > 0) {
    const bad = s.hand.find(k => cardBlock(s, k) === 'junak je padel') || s.hand.find(k => cardBlock(s, k)) || s.hand.find(k => CARDS[k].push === 0);
    const swap = bad && legalActions(s).find(a => a.t === 'swap' && a.card === bad);
    if (swap) return swap;
  }
  return { t: 'end' };
}

/** Je na voljo karta, ki sovražniku z okoljem naredi vsaj 3 škode (ali ga vrže v vodnjak)? */
export function bigHit(s) {
  const foe = new Set(foes(s).map(u => u.id));
  return legalActions(s).some(a => a.t === 'card' && preview(s, a).events.some(e => foe.has(e.id)
    && ((e.t === 'dmg' && e.n >= 3 && ['trk', 'sod', 'hlodi'].includes(e.src)) || e.t === 'well')));
}

/** Odigra bitko do konca; `onTurn(s)` na začetku vsake poteze, `onAct(s, a)` ob vsakem dejanju. */
export function playOut(s, { maxTurns = 30, careless = false, onTurn, onAct } = {}) {
  let seen = 0;
  while (s.phase === 'player' && s.turn <= maxTurns) {
    if (s.turn !== seen) { seen = s.turn; onTurn?.(s); }
    const a = choose(s, careless);
    onAct?.(s, a);
    s = applyAction(s, a).state;
  }
  return s;
}
