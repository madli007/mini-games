/* OPTIKOVA HIŠA — vzorec.js: najmanjša soba za preizkus motorja: stikala in mesta, dve uganki hkrati, leča kot predmet v sobi. Ni del kampanje. */
import { rngFrom, shuffle } from '../engine/rng.js';

const SHAPES = { kocka: 'kocko', krogla: 'kroglo', stozec: 'stožec', obroc: 'obroč' };
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`);

function vary(seed) {
  const r = rngFrom(`vzorec:${seed}`), n = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7]), sort = a => a.sort((x, y) => x - y);
  return {
    hot: sort(n.slice(0, 5)), marked: sort([...n.slice(0, 3), ...n.slice(5, 7)]),           // skupna so prva tri
    boxes: shuffle(r, Object.keys(SHAPES)), spots: shuffle(r, [...Object.keys(SHAPES), null, null]),
  };
}
const on = v => v.flatMap((x, i) => (x ? [i] : []));

export default {
  id: 'vzorec', name: 'Vzorčna soba', v: 1, seed: 'vzorec-3', test: true,
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'],
  vary,
  items: [{ id: 'steklo', name: 'Rdeče steklo', icon: '🔴', lens: 'toplota' }],
  puzzles: [
    {
      id: 'stikala', name: 'Stikala', needs: [], uses: ['toplota', 'uv'], lock: { type: 'switches', n: 8 },
      clues: [
        { id: 'topla', lenses: ['toplota'], from: 'start', ok: (v, d) => on(v).every(i => d.hot.includes(i)) },
        { id: 'znaki', lenses: ['uv'], from: 'start', ok: (v, d) => on(v).every(i => d.marked.includes(i)) },
        { id: 'oboje', lenses: ['toplota', 'uv'], from: 'start', ok: (v, d) => v.every((x, i) => !!x === (d.hot.includes(i) && d.marked.includes(i))) },
      ],
      hints: d => ['Na tablici pod stikali piše, katera veljajo. Poglej jih skozi dve stekli.', 'Vklopi samo stikala, ki so topla in imajo znak.',
        `Vklopi ${list(d.hot.filter(i => d.marked.includes(i)).map(i => `${i + 1}.`))} stikalo, druga naj bodo izklopljena.`],
    },
    {
      id: 'skatle', name: 'Škatle', needs: [], uses: ['rentgen', 'preteklost'], lock: { type: 'place', things: 4, spots: 6 },
      clues: [
        { id: 'mesta', lenses: ['preteklost'], from: 'start', ok: (v, d) => v.every(s => d.spots[s]) },
        { id: 'vsebina', lenses: ['rentgen', 'preteklost'], from: 'start', ok: (v, d) => v.every((s, i) => d.spots[s] === d.boxes[i]) },
      ],
      hints: d => ['Škatle sodijo na polico, na kateri je nekoč nekaj stalo.', 'Rentgen pokaže, kaj je v kateri škatli, preteklost pa, kje je to stalo.',
        `Na mesta od leve proti desni postavi: ${d.spots.map((s, i) => (s ? `${i + 1}. ${SHAPES[s]} (${d.boxes.indexOf(s) + 1}. škatla)` : `${i + 1}. nič`)).join(', ')}.`],
    },
  ],
  exit: { name: 'Izhod', needs: ['stikala', 'skatle'], hints: () => ['Oba zapaha sta odmaknjena.', 'Pojdi k vratom.', 'Pritisni kljuko.'] },
};
