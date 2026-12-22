/* OPTIKOVA HIŠA — daily/popotna.js: dnevna soba »Popotnikov kot«: poti po zemljevidu in kompas s svečo. */
import { rngFrom, rint, rnd, shuffle } from '../engine/rng.js';
import { dailyRoom, range, same } from './common.js';

/** Kraji na zemljevidu po vrsticah (3 stolpci × 4 vrste) in smeri na kompasu. */
export const PLACES = ['Brod', 'Lipa', 'Skala', 'Most', 'Log', 'Vrh', 'Otok', 'Jez', 'Trg', 'Dol', 'Hrib', 'Mlin'];
export const COLS = 3;
export const WINDS = ['sever', 'sever–severovzhod', 'severovzhod', 'vzhod–severovzhod', 'vzhod', 'vzhod–jugovzhod', 'jugovzhod', 'jug–jugovzhod', 'jug', 'jug–jugozahod', 'jugozahod', 'zahod–jugozahod', 'zahod', 'zahod–severozahod', 'severozahod', 'sever–severozahod'];

const near = (a, b) => a !== b && Math.abs(a % COLS - b % COLS) < 2 && Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)) < 2;
const slanted = (a, b) => a % COLS !== b % COLS && Math.floor(a / COLS) !== Math.floor(b / COLS);
/** Dve diagonali istega kvadrata se križata; pri vseh drugih sosednjih krajih se črti ne. */
const crossed = ([a, b], [c, d]) => slanted(a, b) && slanted(c, d) && a + b === c + d && Math.min(a, b) !== Math.min(c, d);
/** Tri poti čez vse kraje, vsaka čez štiri sosednje; črte se ne križajo in ne gredo čez tuj kraj. */
function routes(r) {
  for (;;) {
    const free = new Set(range(12)), out = [];
    while (free.size) {
      const path = [shuffle(r, [...free])[0]]; free.delete(path[0]);
      while (path.length < 4) { const next = shuffle(r, [...free].filter(k => near(k, path.at(-1))))[0]; if (next === undefined) break; path.push(next); free.delete(next); }
      if (path.length < 4) break;
      out.push(path);
    }
    const legs = out.flatMap(p => [0, 1, 2].map(i => [p[i], p[i + 1]]));
    if (out.length === 3 && !legs.some((a, i) => legs.some((b, k) => k > i && crossed(a, b)))) return out;
  }
}
function vary(seed) {
  const r = rngFrom(`popotna:${seed}`);
  return { routes: routes(r), shift: range(12).map(() => [rnd(r) * 0.05 - 0.025, rnd(r) * 0.04 - 0.02]), needle: rint(r, 16), hour: 1 + rint(r, 11) };       // prava pot je prva, od prvega kraja
}
/** Vrstni red risanja poti ne sme izdati prave, zato v prikazu velja vrstni red po najmanjšem kraju. */
export const drawn = d => [...d.routes].sort((a, b) => Math.min(...a) - Math.min(...b));

export default dailyRoom({
  id: 'popotna', name: 'Popotnikov kot', vary,
  puzzles: [
    {
      id: 'pot', name: 'Zemljevid', uses: ['uv', 'preteklost'], lock: { type: 'order', n: 12, k: 4 },
      clues: [
        { id: 'poti', lenses: ['uv'], ok: (v, d) => d.routes.some(p => same(v, p) || same(v, [...p].reverse())) },
        { id: 'bucika', lenses: ['preteklost'], ok: (v, d) => v[0] === d.routes[0][0] },
      ],
      hints: d => ['Na zemljevidu so narisane poti, a ne s črnilom, ki bi ga videlo oko.', 'UV pokaže tri poti, vsako čez štiri kraje. Preteklost pokaže buciko tam, kjer se prava pot začne. Od tam pritisni kraje po vrsti.',
        `Pritisni kraje: ${d.routes[0].map(k => PLACES[k]).join(', ')}.`],
    },
    {
      id: 'kompas', name: 'Kompas in sveča', uses: ['toplota', 'rentgen'], lock: { type: 'wheels', sizes: [16, 12] },
      clues: [
        { id: 'igla', lenses: ['rentgen'], ok: (v, d) => v[0] === d.needle },
        { id: 'ura', lenses: ['toplota'], ok: (v, d) => v[1] === d.hour },
      ],
      hints: d => ['Potnik je vedel, v katero smer in ob kateri uri. Kompas je zaprt, sveča je dogorela.', 'Rentgen pokaže iglo v kompasu, tja obrni kazalec na pokrovu. Toplota pokaže, do katere oznake je gorela sveča.',
        `Kazalec na pokrovu obrni na ${WINDS[d.needle]}${d.needle ? ` (${d.needle}. črtica od vrha v smeri ure)` : ''}, drsnik pri sveči pa na ${d.hour + 1}.`],
    },
  ],
});
