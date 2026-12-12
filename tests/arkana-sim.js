/* =====================================================================
   Arkana — uglasitev prednastavljenih deckov s simulacijo (bot proti botu).
   node tests/arkana-sim.js [--n 200] [--level vesc] [--quiet]
   Vsak par deckov odigra n dvobojev (polovico začne prvi deck) → matrika zmag.
   Test pade (exit 1), če kateri par pade izven 35–65 %.
   Uvoz runSim() uporablja tudi tests/arkana.js (kratka različica v run-node).
   ===================================================================== */
import { createGame, legalActions, applyAction, viewFor } from '../games/arkana/engine/game.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { PRESETS } from '../games/arkana/decks/presets.js';
import { rngFrom } from '../games/arkana/engine/rng.js';

/** En dvoboj bot proti botu. Vrne { winner, turns, first, actions }. */
export function duel(deckA, deckB, seed, levels = ['vesc', 'vesc']) {
  let s = createGame({ seed, players: [{ deck: deckA, name: 'A' }, { deck: deckB, name: 'B' }] });
  const rngs = [rngFrom(seed + ':bot0'), rngFrom(seed + ':bot1')];
  let n = 0;
  while (s.winner == null && n < 4000) {
    let p = -1;
    for (let q = 0; q < s.players.length; q++) if (legalActions(s, q).length) { p = q; break; }
    if (p < 0) throw new Error('dvoboj obstal: ' + s.phase);
    const a = chooseAction(viewFor(s, p), p, levels[p], rngs[p]);
    s = applyAction(s, a).state;
    n++;
  }
  return { winner: s.winner, turns: s.turn, first: s.first, actions: n };
}

/** Matrika zmag: m[i][j] = delež zmag decka i proti j. */
export function runSim({ n = 200, level = 'vesc', decks = PRESETS, onPair } = {}) {
  const k = decks.length;
  const m = Array.from({ length: k }, () => Array(k).fill(null));
  let firstWins = 0, games = 0, turns = 0;
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      let wi = 0;
      for (let g = 0; g < n; g++) {
        const swap = g % 2 === 1;   // izmenično začne vsak
        const A = swap ? decks[j] : decks[i], B = swap ? decks[i] : decks[j];
        const r = duel(A.list, B.list, `sim:${A.id}:${B.id}:${g}`, [level, level]);
        const winI = swap ? r.winner === 1 : r.winner === 0;
        if (winI) wi++;
        if (r.winner === 0) firstWins++;
        games++;
        turns += r.turns;
      }
      m[i][j] = wi / n;
      m[j][i] = 1 - wi / n;
      if (onPair) onPair(decks[i], decks[j], wi / n);
    }
  }
  return { m, first: firstWins / games, turnsPerPlayer: turns / games / 2, games };
}

export function formatMatrix(res, decks = PRESETS) {
  const pad = (s, w) => String(s).padEnd(w);
  const rows = [pad('', 22) + decks.map(d => pad(d.name.slice(0, 10), 11)).join('')];
  for (let i = 0; i < decks.length; i++) {
    rows.push(pad(d0(decks[i]), 22) + res.m[i].map(v => pad(v == null ? '—' : Math.round(v * 100) + ' %', 11)).join(''));
  }
  rows.push(`prvi igralec: ${(res.first * 100).toFixed(1)} %, povprečno ${res.turnsPerPlayer.toFixed(1)} potez na igralca, ${res.games} dvobojev`);
  return rows.join('\n');
  function d0(d) { return d.name; }
}

const isMain = typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const n = +arg('n', 200), level = arg('level', 'vesc');
  const t0 = Date.now();
  const res = runSim({ n, level, onPair: (a, b, w) => { if (!process.argv.includes('--quiet')) console.log(`${a.name} : ${b.name} = ${Math.round(w * 100)} %`); } });
  console.log('\n' + formatMatrix(res));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  let bad = 0;
  for (let i = 0; i < res.m.length; i++) for (let j = i + 1; j < res.m.length; j++) if (res.m[i][j] < 0.35 || res.m[i][j] > 0.65) { bad++; console.log(`✘ ${PRESETS[i].name} : ${PRESETS[j].name} = ${Math.round(res.m[i][j] * 100)} % (izven 35–65 %)`); }
  process.exit(bad ? 1 : 0);
}
