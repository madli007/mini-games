/* OPTIKOVA HIŠA — trgovina.js: 1. soba kampanje (toplota in UV): omara s predalčki, tablica za vid in recept za očala. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';
import { chartData, chartPuzzle } from './tablica.js';

/** Oblike okvirja in znaki na steklih: ključ risbe (view/symbols.js) → ime v tožilniku. */
export const FRAMES = { krog: 'okrogel', kvadrat: 'kvadraten', trikotnik: 'trikoten' };
export const SYMBOLS = { zvezda: 'zvezdo', luna: 'luno', kaplja: 'kapljo', kriz: 'križ', srce: 'srce', strela: 'strelo' };
const PLACES = ['zgoraj levo', 'zgoraj desno', 'spodaj levo', 'spodaj desno'];
const list = a => `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`;
const on = v => v.flatMap((x, i) => (x ? [i] : []));

function vary(seed) {
  const r = rngFrom(`trgovina:${seed}`), chart = chartData(r), signs = Object.keys(SYMBOLS);
  const hot = shuffle(r, Array.from({ length: 12 }, (_, i) => i)).slice(0, 3).sort((a, b) => a - b);
  const frames = shuffle(r, [0, 1, 2, rint(r, 3)]), pairs = [];
  while (pairs.length < 4) {                               // vsak recept ima svoj par stekel, levo in desno sta različni
    const [l, d] = shuffle(r, [...signs]);
    if (!pairs.some(p => p[0] === l && p[1] === d)) pairs.push([l, d]);
  }
  return { chart, hot, recipes: frames.map((frame, i) => ({ frame, left: pairs[i][0], right: pairs[i][1] })), held: rint(r, 4), boxes: shuffle(r, [...signs]) };
}
/** Recept kot vrednost ključavnice: [okvir, škatlica za levo, škatlica za desno]. */
const wanted = (d, i) => { const { frame, left, right } = d.recipes[i]; return [frame, d.boxes.indexOf(left), d.boxes.indexOf(right)]; };
const same = (a, b) => a.every((x, i) => x === b[i]);

export default {
  id: 'trgovina', name: 'Trgovina', v: 1, seed: 'trgovina-396',
  lenses: ['toplota', 'uv'],
  vary,
  /** Kje v sobi je kaj (stena, x, y). 9. soba je ista trgovina leta 1974, zato je razpored podatek in ne del prikaza. */
  layout: {
    pult: { at: [0.1, 0, 0.25] }, omara: { wall: 'N', x: -1.05 }, recepti: { wall: 'N', x: 0.95, y: 1.55 },
    tablica: { wall: 'W', x: 0.62, y: 1.62 }, okvir: { wall: 'E', x: 0.8, y: 1.5 }, vrata: { wall: 'E', x: -0.75 },
  },
  items: [
    { id: 'rdece', name: 'Rdeče steklo', icon: '🔴', lens: 'toplota', say: 'Rdeče steklo. Skozenj je svet videti drugače.' },
    { id: 'vijolicno', name: 'Vijolično steklo', icon: '🟣', lens: 'uv', say: 'Vijolično steklo. Nekatero črnilo čaka prav nanj.' },
    { id: 'kljuka', name: 'Kljuka', icon: '🚪' },
  ],
  puzzles: [
    {
      id: 'omara', name: 'Omara s predalčki', needs: [], uses: ['toplota'], lock: { type: 'switches', n: 12, pick: 3 }, gives: ['vijolicno'],
      clues: [{ id: 'topli', lenses: ['toplota'], from: 'start', ok: (v, d) => same(on(v), d.hot) }],
      hints: (d, s) => [
        `${s.lenses.length ? '' : 'Na pultu leži rdeče steklo, vzemi ga. '}Nekdo je pred kratkim odpiral predalčke v omari.`,
        'Skozi rdeče steklo so predalčki, ki se jih je dotikal, še topli. Izvleci samo te.',
        `Izvleci ${list(d.hot.map(i => `${i + 1}.`))} predalček in potegni ročico.`,
      ],
    },
    chartPuzzle({ id: 'tablica', name: 'Predal v pultu', needs: ['omara'], from: 'omara', gives: ['kljuka'] }),
    {
      id: 'recept', name: 'Poskusni okvir', needs: ['omara'], uses: ['toplota', 'uv'], lock: { type: 'wheels', sizes: [3, 6, 6] },
      clues: [
        { id: 'okvirji', lenses: [], from: 'omara', ok: (v, d) => d.recipes.some(x => x.frame === v[0]) },
        { id: 'drzan', lenses: ['toplota'], from: 'omara', ok: (v, d) => v[0] === d.recipes[d.held].frame },
        { id: 'znaki', lenses: ['uv'], from: 'omara', ok: (v, d) => d.recipes.some((_, i) => same(v, wanted(d, i))) },
        { id: 'pravi', lenses: ['toplota', 'uv'], from: 'omara', ok: (v, d) => same(v, wanted(d, d.held)) },
      ],
      hints(d) {
        const { frame, left, right } = d.recipes[d.held], v = wanted(d, d.held);
        return [
          'Na poskusnem okvirju ob vratih sestaviš očala. Kakšna morajo biti, piše na enem od štirih receptov na steni.',
          'Pravi recept je imel nekdo pravkar v roki. Znaka na njem povesta, katero steklo gre na levo in katero na desno.',
          `Velja recept ${PLACES[d.held]}: okvir naj bo ${Object.values(FRAMES)[frame]}, levo steklo št. ${v[1] + 1} (ima ${SYMBOLS[left]}), desno št. ${v[2] + 1} (ima ${SYMBOLS[right]}).`,
        ];
      },
    },
  ],
  exit: {
    name: 'Vrata', needs: ['kljuka', 'recept'],
    hints: () => ['Zapah je odmaknjen, vrata pa so brez kljuke.', 'Kljuka je v predalu pulta. Vzemi jo in pojdi k vratom.', 'Natakni kljuko na vrata in jo pritisni.'],
  },
};
