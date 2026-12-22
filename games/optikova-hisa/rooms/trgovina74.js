/* OPTIKOVA HIŠA — trgovina74.js: 9. soba kampanje: ista trgovina leta 1974 z istimi podatki kot 1. soba; rumeno steklo kaže prihodnost. */
import { LENSES } from '../engine/room.js';
import { rngFrom, shuffle } from '../engine/rng.js';
import { chartPuzzle } from './tablica.js';
import trgovina from './trgovina.js';

/** Stvari na pultu: ključ risbe → ime v tožilniku. Prvo je rdeče steklo, ki se ga dotakneš zadnjega. */
export const THINGS = { steklo: 'rdeče steklo', zvonec: 'zvonec', lupa: 'lupo', crnilnik: 'črnilnik', knjiga: 'knjigo', ocala: 'očala', budilka: 'budilko', tehtnica: 'tehtnico', plocevinka: 'pločevinko' };
/** Lege v omari (x, y): zatiči na hrbtišču spodaj in obročki žic na zaprtih predalčkih. */
export const PINS = Array.from({ length: 12 }, (_, i) => [(i % 6 - 2.5) * 0.21, i < 6 ? 0.5 : 0.2]);
export const DRAWERS = Array.from({ length: 12 }, (_, i) => [(i % 4 - 1.5) * 0.32, 1.05 + (1 - Math.floor(i / 4)) * 0.24 - 0.04]);
const list = a => `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`;
const on = v => v.flatMap((x, i) => (x ? [i] : []));
const same = (a, b) => a.every((x, i) => x === b[i]);

/** Razdalja točke p od daljice ab. */
function away(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const clear = PINS.map((p, i) => DRAWERS.map((d, k) => PINS.every((q, j) => j === i || away(q, p, d) > 0.05) && DRAWERS.every((q, j) => j === k || away(q, p, d) > 0.05)));
const lean = (i, k) => Math.atan2(DRAWERS[k][0] - PINS[i][0], DRAWERS[k][1] - PINS[i][1]);
/** Kateri predalček drži zatič i. Žice so ravne; nobena ne gre čez tuj zatič ali obroček in sosednji smeri nista enaki, zato se da vsaki slediti. */
function wiring(r) {
  const order = shuffle(r, Array.from({ length: 12 }, (_, i) => i)), tries = PINS.map(() => shuffle(r, Array.from({ length: 12 }, (_, i) => i))), out = Array(12).fill(-1);
  const put = n => n === 12 || tries[order[n]].some(k => {
    const i = order[n];
    if (!clear[i][k] || out.includes(k) || out.some((q, j) => q >= 0 && Math.abs(lean(i, k) - lean(j, q)) < 0.04)) return false;
    out[i] = k;
    if (put(n + 1)) return true;
    out[i] = -1;
    return false;
  });
  put(0);
  return out;
}
function vary(seed) {
  const r = rngFrom(`trgovina74:${seed}`), pins = wiring(r), trail = [...shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3), 0];
  return { ...trgovina.vary(seed), pins, trail };            // tablica, recepti in topli predalčki so natanko tisti iz 1. sobe
}
const raised = d => on(d.pins.map(k => d.hot.includes(k)));

export default {
  id: 'trgovina74', name: 'Trgovina 1974', v: 1, seed: trgovina.seed, era: 1974,
  intro: 'Steklo je isto. Čas je drug.',
  lenses: [...LENSES], pairs: [['toplota', 'preteklost']],
  vary, layout: trgovina.layout,
  items: [],
  puzzles: [
    {
      id: 'zapahi', name: 'Nova omara', needs: [], uses: ['rentgen', 'preteklost'], lock: { type: 'switches', n: 12, pick: 3 },
      clues: [{ id: 'zice', lenses: ['rentgen', 'preteklost'], from: 'start', ok: (v, d) => same(on(v), raised(d)) }],
      hints: d => [
        'Omara je nova in zapahi v njej še niso nastavljeni. Dvanajst zatičev je spodaj, dvanajst predalčkov zgoraj.',
        'Rumeno steklo pokaže, kateri trije predalčki bodo čez petdeset let izvlečeni. Rentgen pokaže, od katerega zatiča vodi žica do katerega predalčka. Izvleci zatiče teh treh.',
        `Predalčki ${list(d.hot.map(i => `${i + 1}.`))} so na zatičih: ${list(raised(d).map(i => `${i < 6 ? 'zgoraj' : 'spodaj'} ${i % 6 + 1}.`))} (štej od leve). Izvleci te tri in potegni ročico.`,
      ],
    },
    chartPuzzle({ id: 'geslo', name: 'Predal v pultu', needs: [], mark: 'preteklost', hints: code => [
      'Predal še nima gesla, nastaviš ga ti. Črke zanj so na tablici za preverjanje vida.',
      'Rumeno steklo pokaže, s katere vrstice bo nekdo obrisal prah. UV pokaže številke, ki jih je nekdo napisal pod črke: po tem vrstnem redu jih beri.',
      `Kolesca nastavi na ${[...code].join(' – ')} in potisni predal.`,
    ] }),
    {
      id: 'sledi', name: 'Stvari na pultu', needs: ['zapahi', 'geslo'], uses: ['toplota', 'preteklost'], lock: { type: 'order', n: 9, k: 4 },
      clues: [{ id: 'jutri', lenses: ['toplota', 'preteklost'], pair: true, from: ['zapahi', 'geslo'], ok: (v, d) => same(d.trail, v) }],
      hints: d => [
        'Na pultu je devet stvari. Čez petdeset let bodo štiri od njih tople. Eno samo steklo tega ne pokaže.',
        'Zloži toploto in prihodnost: eno steklo vklopi, drugo drži malo dlje. Stvar z enim obročem je najhladnejša, s štirimi najtoplejša. Dotakni se jih od najhladnejše do najtoplejše.',
        `Dotakni se po vrsti: ${d.trail.map(k => Object.values(THINGS)[k]).join(', ')}.`,
      ],
    },
  ],
  exit: {
    name: 'Vrata', needs: ['sledi'],
    hints: () => ['Vse je pripravljeno in zapah na vratih je odmaknjen.', 'Kljuka je zaklenjena v predalu, vrata pa so priprta.', 'Pojdi k vratom in jih odpri.'],
  },
};
