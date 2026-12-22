/* OPTIKOVA HIŠA — preizkus.js: preizkusna soba s tremi ugankami iz prototipa (predal, ura, sef); sestavljena iz skupnih ugank. */
import { rngFrom } from '../engine/rng.js';
import { ANIMALS, safeData, safePuzzle } from './sef.js';
import { chartData, chartPuzzle } from './tablica.js';
import { clockData, clockPuzzle } from './ura.js';

const POOL = Object.keys(ANIMALS).slice(0, 11);            // živali iz prototipa: vrstni red mora ostati

function vary(seed) {
  const r = rngFrom(`optik:${seed}`), chart = chartData(r), clock = clockData(r);
  return { chart, clock, safe: safeData(r, POOL) };
}

export default {
  id: 'preizkus', name: 'Preizkusna soba', v: 1, seed: 'optik-1', test: true,
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'],
  vary,
  items: [{ id: 'rocica', name: 'Ročica', icon: '🔧' }, { id: 'kljuc', name: 'Ključ', icon: '🗝️' }],
  puzzles: [
    chartPuzzle({ id: 'predal', name: 'Predal', needs: [], gives: ['rocica'] }),
    clockPuzzle({ id: 'ura', name: 'Ura', needs: ['rocica'], from: 'predal', lead: s => (s.items.rocica === 'mesto' ? 'V odprtem predalu je ročica, vzemi jo. ' : '') }),
    safePuzzle({ id: 'sef', name: 'Sef', needs: ['ura'], from: 'ura', gives: ['kljuc'] }),
  ],
  exit: {
    name: 'Izhod', needs: ['kljuc'],
    hints: () => ['Ključ iz sefa odklene izhodna vrata.', 'Vzemi ključ iz sefa in se dotakni vrat.', 'Ko so vrata odklenjena, pritisni kljuko.'],
  },
};
