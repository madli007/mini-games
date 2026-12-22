/* OPTIKOVA HIŠA — solver.js: splošni reševalnik: možne vrednosti ključavnice z danimi lečami in pot od začetka sobe do izhoda (pri izbiri konca vzame prvo). */
import { lockMoves, lockValues } from './locks.js';
import { EXIT, applyAction, before, canTake, clueAfter, inventory, makeState, open, puzzleOf, toolsOf } from './room.js';

/** Vrednosti, ki ustrezajo vsem namigom, dosegljivim s podanimi lečami, ko je uganka na vrsti (prosto oko vedno). */
export function candidates(room, id, data, lenses = room.lenses) {
  const p = puzzleOf(room, id), prev = before(room, id);
  return p.clues.filter(c => clueAfter(c).every(x => prev.has(x)) && c.lenses.every(l => lenses.includes(l)))
    .reduce((left, c) => left.filter(v => c.ok(v, data)), lockValues(p.lock));
}

/** Dejanja od začetnega stanja do izhoda, samo iz enoličnih rešitev in z lečami, ki jih igralec takrat že ima; null, če poti ni. */
export function solve(room, seed, at = 0) {
  const out = [];
  let s = makeState(room, seed);
  const go = a => { out.push(a); s = applyAction(room, s, a).state; };
  for (let guard = room.puzzles.length + 1; guard > 0 && !s.done; guard--) {
    for (const i of room.items) if (canTake(room, s, i.id)) go({ t: 'take', item: i.id });
    for (const id of open(room, s)) {
      for (const item of toolsOf(room, id)) if (inventory(s).includes(item)) go({ t: 'use', item, on: id });
      if (id === EXIT) { go({ t: 'exit', ...(room.exit.choice ? { choice: room.exit.choice[0].id } : {}) }); continue; }
      const { lock } = puzzleOf(room, id), found = candidates(room, id, s.data, s.lenses);
      if (found.length !== 1) return null;
      for (const m of lockMoves(lock, s.values[id], found[0])) go({ t: 'set', id, ...m, at });
      if (lock.type !== 'order') go({ t: 'try', id, at });
      if (!s.solved.includes(id)) return null;
    }
  }
  return s.done ? out : null;
}
/** Stanje sobe tik pred izhodom: vse uganke so rešene brez namigov (»Zadnja izbira«). */
export function beforeExit(room, seed) {
  let s = makeState(room, seed);
  for (const a of solve(room, seed) || []) if (a.t !== 'exit') s = applyAction(room, s, { ...a, at: 0 }).state;
  return s;
}
