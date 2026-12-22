// Optikova hiša, co-op: ali ima v vsaki stopnji sobe vsak igralec uporabno lečo? Izpiše tabelo za 2, 3 in 4 igralce.
//   node tools/optikova-hisa-delitev.mjs [soba …]      (po spremembi ugank, leč ali vrstnega reda)
import { applyAction, canTake, inventory, makeState, open, puzzleOf, toolsOf } from '../games/optikova-hisa/engine/room.js';
import { lockMoves } from '../games/optikova-hisa/engine/locks.js';
import { candidates } from '../games/optikova-hisa/engine/solver.js';
import { CAMPAIGN, ROOMS } from '../games/optikova-hisa/rooms/index.js';
import { deal, lensesOf, share, useful } from '../games/optikova-hisa/net/lenses.js';

/** Vsa dosegljiva stanja glede na rešene uganke in vzete leče (predmeti so vzeti takoj, leče posebej). */
export function stages(room, seed = 1) {
  const seen = new Map(), key = s => `${[...s.solved].sort()}|${s.lenses}`, go = (s, a) => applyAction(room, s, { at: 0, ...a }).state;
  (function walk(s) {
    for (const i of room.items) if (!i.lens && canTake(room, s, i.id)) s = go(s, { t: 'take', item: i.id });
    if (seen.has(key(s))) return;
    seen.set(key(s), s);
    for (const i of room.items) if (i.lens && canTake(room, s, i.id)) walk(go(s, { t: 'take', item: i.id }));
    for (const id of open(room, s)) {
      const p = puzzleOf(room, id);
      if (!p || !p.uses.every(l => s.lenses.includes(l))) continue;                              // brez potrebne leče je ne rešijo
      let n = s;
      for (const item of toolsOf(room, id)) if (inventory(n).includes(item)) n = go(n, { t: 'use', item, on: id });
      for (const m of lockMoves(p.lock, n.values[id], candidates(room, id, n.data)[0])) n = go(n, { t: 'set', id, ...m });
      if (p.lock.type !== 'order') n = go(n, { t: 'try', id });
      walk(n);
    }
  })(makeState(room, seed));
  return [...seen.values()];
}

if (typeof process !== 'undefined' && process.argv[1]?.endsWith('optikova-hisa-delitev.mjs')) {
  const want = process.argv.slice(2);
  for (const [k, { id }] of CAMPAIGN.entries()) {
    if (!ROOMS[id] || (want.length && !want.includes(id))) continue;
    const room = ROOMS[id];
    console.log(`\n${room.name}`);
    for (const s of stages(room)) {
      const need = useful(room, s), rows = [2, 3, 4].map(n => {
        const who = ['A', 'B', 'C', 'D'].slice(0, n), base = deal(s.lenses, who, k), all = share(base, need, who);
        return `${n}: ` + who.map(p => { const b = lensesOf(base, p), x = lensesOf(all, p).filter(l => !b.includes(l)); return `${p} ${b.join('+') || '—'}${x.length ? ` (+${x})` : ''}`; }).join(' · ');
      });
      console.log(`  rešeno [${s.solved.join(', ')}], odprto: ${open(room, s).map(i => { const p = puzzleOf(room, i); return p ? `${i} (${p.uses.join('+')})` : i; }).join(', ')}\n    ${rows.join('\n    ')}`);
    }
  }
}
