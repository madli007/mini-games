/* OPTIKOVA HIŠA — daily/tehtnica.js: dnevna soba »Tehtnica«: škatlice z utežmi in lekarniške stekleničke. */
import { rngFrom, shuffle } from '../engine/rng.js';
import { dailyRoom, list, on, range, rising, same, sorted } from './common.js';

/** Znak na steklenički (view/symbols.js) → ime. */
export const FLASKS = { sonce: 'sonce', luna: 'luna', zvezda: 'zvezda', kaplja: 'kaplja', list: 'list', srce: 'srce', strela: 'strela' };
export const BOXES = 10;

const TRIPLES = range(BOXES).flatMap(a => range(a).flatMap(b => range(b).map(c => [c, b, a])));
/** Deset različnih tež (1–20) in vsota, ki jo da ena sama trojica. */
function weigh(r) {
  for (;;) {
    const weights = shuffle(r, range(20)).slice(0, BOXES).map(x => x + 1), sum = t => t.reduce((n, i) => n + weights[i], 0), target = sum(shuffle(r, range(BOXES)).slice(0, 3));
    if (TRIPLES.filter(t => sum(t) === target).length === 1) return { weights, target };
  }
}
function vary(seed) {
  const r = rngFrom(`tehtnica:${seed}`), flasks = range(7);
  return { ...weigh(r), signs: shuffle(r, Object.keys(FLASKS)), stood: sorted(shuffle(r, flasks).slice(0, 4)), rings: shuffle(r, flasks).map(x => x + 1), table: shuffle(r, range(4)) };
}
const total = (v, d) => on(v).reduce((n, i) => n + d.weights[i], 0);
const right = d => TRIPLES.find(t => t.reduce((n, i) => n + d.weights[i], 0) === d.target);
const order = d => [...d.stood].sort((a, b) => d.rings[a] - d.rings[b]);

export default dailyRoom({
  id: 'tehtnica', name: 'Tehtnica', vary,
  puzzles: [
    {
      id: 'utezi', name: 'Škatlice na tehtnici', uses: ['uv', 'rentgen'], lock: { type: 'switches', n: BOXES, pick: 3 },
      clues: [{ id: 'teza', lenses: ['uv', 'rentgen'], ok: (v, d) => total(v, d) === d.target }],
      hints: d => ['Na eni strani tehtnice je velika utež. Na drugo gredo tri škatlice, ki skupaj tehtajo enako.', 'UV pokaže, koliko tehta velika utež. Rentgen pokaže težo v vsaki škatlici. Samo ena trojica da pravo vsoto.',
        `Velika utež tehta ${d.target}. Izberi škatlice ${list(right(d).map(i => `${i < 5 ? 'zgoraj' : 'spodaj'} ${i % 5 + 1}. (${d.weights[i]})`))}.`],
    },
    {
      id: 'bucke', name: 'Stekleničke', uses: ['toplota', 'preteklost'], lock: { type: 'order', n: 7, k: 4 },
      clues: [
        { id: 'obroci', lenses: ['toplota'], ok: (v, d) => rising(v, k => d.rings[k]) },
        { id: 'mizica', lenses: ['preteklost'], ok: (v, d) => same(sorted(v), d.stood) },
      ],
      hints: d => ['Za zdravilo so bile potrebne štiri stekleničke. Nekoč so stale na mizici.', 'Preteklost pokaže, katere štiri so bile na mizici. Toplota pokaže obroče: pritisni te štiri od najmanj do največ obročev.',
        `Pritisni stekleničke z znaki: ${order(d).map(k => FLASKS[d.signs[k]]).join(', ')}.`],
    },
  ],
});
