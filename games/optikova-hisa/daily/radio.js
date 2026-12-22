/* OPTIKOVA HIŠA — daily/radio.js: dnevna soba »Radio«: dve postaji na lestvici in elektronke. */
import { rngFrom, shuffle } from '../engine/rng.js';
import { dailyRoom, list, on, range, same, sorted } from './common.js';

export const STATIONS = ['Dunaj', 'Praga', 'Trst', 'Pariz', 'Rim', 'Oslo', 'Bern', 'London', 'Berlin', 'Atene', 'Lizbona', 'Zagreb'];

function vary(seed) {
  const r = rngFrom(`radio:${seed}`), t = shuffle(r, range(10)), [morning, evening] = shuffle(r, range(12));
  return { names: shuffle(r, [...STATIONS]), tuned: [morning, evening], hot: sorted(t.slice(0, 6)), whole: sorted([...t.slice(0, 4), ...t.slice(6, 8)]) };       // skupne so prve štiri
}
const good = d => d.hot.filter(i => d.whole.includes(i));

export default dailyRoom({
  id: 'radio', name: 'Radio', vary,
  puzzles: [
    {
      id: 'postaji', name: 'Postaji', uses: ['uv', 'preteklost'], lock: { type: 'wheels', n: 2, m: 12 },
      clues: [
        { id: 'spored', lenses: ['preteklost'], ok: v => v[0] !== v[1] },
        { id: 'imena', lenses: ['uv', 'preteklost'], ok: (v, d) => same(v, d.tuned) },
      ],
      hints: d => ['Radio ima dva kazalca: sonce za jutro, luno za večer. Kaj je kdo poslušal, je nekoč viselo na steni.', 'Preteklost pokaže spored z dvema postajama, UV pa imena postaj na lestvici. Kazalec s soncem nastavi na jutranjo, z luno na večerno.',
        `Sonce nastavi na ${d.tuned[0] + 1} (${d.names[d.tuned[0]]}), luno na ${d.tuned[1] + 1} (${d.names[d.tuned[1]]}).`],
    },
    {
      id: 'elektronke', name: 'Elektronke', uses: ['toplota', 'rentgen'], lock: { type: 'switches', n: 10, pick: 4 },
      clues: [
        { id: 'tople', lenses: ['toplota'], ok: (v, d) => on(v).every(i => d.hot.includes(i)) },
        { id: 'nitke', lenses: ['rentgen'], ok: (v, d) => on(v).every(i => d.whole.includes(i)) },
      ],
      hints: d => ['Deset elektronk, delajo pa samo štiri.', 'Prava elektronka je topla in ima celo nitko. Toplota pokaže prvo, rentgen drugo.',
        `Izberi ${list(good(d).map(i => `${i < 5 ? 'zgoraj' : 'spodaj'} ${i % 5 + 1}.`))} (šteto od leve).`],
    },
  ],
});
