/* OPTIKOVA HIŠA — tablica.js: uganka s tablico za preverjanje vida (preizkusna soba in Trgovina): podatki, namigi in rešitev. */
import { LENSES } from '../engine/room.js';
import { rint, shuffle } from '../engine/rng.js';

/** Samo soglasniki brez R: iz njih ni mogoče sestaviti besede, torej tudi žaljive ne. */
const LETTERS = 'BCDFGHJKLMNPSTVZ';
const WHEEL = 10;                                          // črk na kolescu
const rowCode = (row, nums) => [1, 2, 3, 4].map(n => row[nums.indexOf(n)]).join('');

/** Pet vrstic po štiri črke, UV vrstni red vsake in topla vrstica. */
export function chartData(r) {
  const pick = (from, n) => shuffle(r, [...from]).slice(0, n), wheel = pick(LETTERS, WHEEL);
  let rows, nums, codes;
  do {
    rows = Array.from({ length: 5 }, () => pick(wheel, 4));
    nums = rows.map(() => shuffle(r, [1, 2, 3, 4]));
    codes = rows.map((row, i) => rowCode(row, nums[i]));
  } while (new Set(codes).size < 5 || new Set(rows.map(x => x.join(''))).size < 5 || codes.some((c, i) => c === rows[i].join('')));
  return { wheel, rows, nums, hotRow: rint(r, 5) };
}

const word = (v, { chart }) => v.map(i => chart.wheel[i]).join('');
const code = ({ chart }, i) => rowCode(chart.rows[i], chart.nums[i]);
/** Iste črke v poljubnem vrstnem redu: v vrstici so štiri različne, zato zadošča, da so v besedi vse. */
const sameLetters = (w, row) => row.every(ch => w.includes(ch));

/** Uganka s kolesci na predalu; podatki so v data.chart. from = od kdaj so vidni namigi, mark = leča, ki pokaže pravo vrstico. */
export const chartPuzzle = ({ from = 'start', mark = 'toplota', hints = null, ...o }) => ({
  uses: LENSES.filter(l => l === mark || l === 'uv'), lock: { type: 'wheels', n: 4, m: WHEEL }, ...o,
  clues: [
    { id: 'sledi', lenses: [mark], from, ok: (v, d) => sameLetters(word(v, d), d.chart.rows[d.chart.hotRow]) },
    { id: 'stevilke', lenses: ['uv'], from, ok: (v, d) => { const w = word(v, d); return d.chart.rows.some((row, i) => sameLetters(w, row) && code(d, i) === w); } },
    { id: 'vrstica', lenses: [mark, 'uv'], from, ok: (v, d) => word(v, d) === code(d, d.chart.hotRow) },
    { id: 'tablica', lenses: [], from, ok: (v, d) => { const w = word(v, d); return d.chart.rows.some(row => sameLetters(w, row)); } },
  ],
  hints: d => (hints ? hints(code(d, d.chart.hotRow)) : [
    'Črke za predal so na tablici za preverjanje vida. Oglej si jo skozi več stekel.',
    'Toplota pokaže, katere vrstice se je nekdo dotikal. UV pokaže, po kakšnem vrstnem redu bereš njene črke.',
    `Kolesca nastavi na ${[...code(d, d.chart.hotRow)].join(' – ')} in potegni predal.`,
  ]),
});
