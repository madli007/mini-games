/* OPTIKOVA HIŠA — preizkus.js: preizkusna soba s tremi ugankami iz prototipa (predal, ura, sef); podatki, namigi in pogoji. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Samo soglasniki brez R: iz njih ni mogoče sestaviti besede, torej tudi žaljive ne. */
const LETTERS = 'BCDFGHJKLMNPSTVZ';
const WHEEL = 10, STEPS = 144;                             // črk na kolescu, časov na uri (12 ur po 5 minut)
/** Živali: ključ risbe → ime v tožilniku. */
const ANIMALS = {
  macka: 'mačko', riba: 'ribo', metulj: 'metulja', polz: 'polža', zelva: 'želvo', zajec: 'zajca',
  slon: 'slona', zirafa: 'žirafo', raca: 'raco', pajek: 'pajka', kaca: 'kačo',
};
const PLACES = ['zgoraj levo', 'zgoraj desno', 'spodaj'];

export const clockText = t => `${Math.floor(t / 12) || 12}:${String((t % 12) * 5).padStart(2, '0')}`;
const rowCode = (row, nums) => [1, 2, 3, 4].map(n => row[nums.indexOf(n)]).join('');
const apart = (a, b, n) => { const d = Math.abs(a - b) % n; return Math.min(d, n - d); };
/** Čas je dobro berljiv, kadar se kazalca ne prekrivata. */
const readable = t => apart(t * 2.5, (t % 12) * 30, 360) >= 25;

function vary(seed) {
  const r = rngFrom(`optik:${seed}`);
  const pick = (from, n) => shuffle(r, [...from]).slice(0, n);

  // 1. predal: tablica za vid
  const wheel = pick(LETTERS, WHEEL);
  let rows, nums, codes;
  do {
    rows = Array.from({ length: 5 }, () => pick(wheel, 4));
    nums = rows.map(() => shuffle(r, [1, 2, 3, 4]));
    codes = rows.map((row, i) => rowCode(row, nums[i]));
  } while (new Set(codes).size < 5 || new Set(rows.map(x => x.join(''))).size < 5 || codes.some((c, i) => c === rows[i].join('')));
  const hotRow = rint(r, 5);

  // 2. ura: tri mesta, na mestu `now` visi današnja, žica vodi k enemu od drugih dveh
  const now = rint(r, 3), wire = (now + 1 + rint(r, 2)) % 3, times = [];
  while (times.length < 4) {                               // četrti čas je današnja, ustavljena ura
    const t = rint(r, STEPS);
    if (readable(t) && times.every(x => apart(x, t, STEPS) >= 9)) times.push(t);
  }
  const stopped = times.pop();

  // 3. sef
  const animals = pick(Object.keys(ANIMALS), 9);
  const keys = pick([0, 1, 2, 3, 4, 5, 6, 7, 8], 7);
  const hot = keys.slice(0, 5).sort((a, b) => a - b), bell = keys[rint(r, 5)];
  const pics = shuffle(r, keys.map(k => animals[k]));

  return { chart: { wheel, rows, nums, hotRow }, clock: { now, wire, times, stopped }, safe: { animals, hot, bell, pics } };
}

const word = (v, { chart }) => v.map(i => chart.wheel[i]).join('');
const code = ({ chart }, i) => rowCode(chart.rows[i], chart.nums[i]);
/** Iste črke v poljubnem vrstnem redu (v vrstici se črka ne ponovi). */
const sameLetters = (w, row) => new Set(w).size === 4 && row.every(ch => w.includes(ch));

export default {
  id: 'preizkus', name: 'Preizkusna soba', v: 1, seed: 'optik-1', test: true,
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'],
  vary,
  items: [{ id: 'rocica', name: 'Ročica', icon: '🔧' }, { id: 'kljuc', name: 'Ključ', icon: '🗝️' }],
  puzzles: [
    {
      id: 'predal', name: 'Predal', needs: [], uses: ['toplota', 'uv'], lock: { type: 'wheels', n: 4, m: WHEEL }, gives: ['rocica'],
      clues: [
        { id: 'sledi', lenses: ['toplota'], from: 'start', ok: (v, d) => sameLetters(word(v, d), d.chart.rows[d.chart.hotRow]) },
        { id: 'stevilke', lenses: ['uv'], from: 'start', ok: (v, d) => { const w = word(v, d); return d.chart.rows.some((_, i) => code(d, i) === w); } },
        { id: 'vrstica', lenses: ['toplota', 'uv'], from: 'start', ok: (v, d) => word(v, d) === code(d, d.chart.hotRow) },
        { id: 'tablica', lenses: [], from: 'start', ok: (v, d) => { const w = word(v, d); return d.chart.rows.some(row => sameLetters(w, row)); } },
      ],
      hints: d => [
        'Črke za predal so na tablici za preverjanje vida. Oglej si jo skozi več stekel.',
        'Toplota pokaže, katere vrstice se je nekdo dotikal. UV pokaže, po kakšnem vrstnem redu bereš njene črke.',
        `Kolesca nastavi na ${[...code(d, d.chart.hotRow)].join(' – ')} in potegni predal.`,
      ],
    },
    {
      id: 'ura', name: 'Ura', needs: ['rocica'], uses: ['rentgen', 'preteklost'], lock: { type: 'wheels', n: 1, m: STEPS },
      start: d => [d.clock.stopped],
      clues: [
        { id: 'casi', lenses: ['preteklost'], from: 'predal', ok: ([t], d) => d.clock.times.includes(t) },
        { id: 'zica', lenses: ['rentgen', 'preteklost'], from: 'predal', ok: ([t], d) => t === d.clock.times[d.clock.wire] },
      ],
      hints: (d, s) => [
        `${s.items.rocica === 'mesto' ? 'V odprtem predalu je ročica, vzemi jo. ' : ''}Ob uri sta nekoč viseli še dve. Poglej, kaj je bilo na steni in kaj je za njo.`,
        'V preteklosti vsaka od treh ur kaže svoj čas. Rentgen pokaže, s katerim mestom je današnja ura povezana z žico.',
        `Žica vodi na mesto ${PLACES[d.clock.wire]}. Uro nastavi na ${clockText(d.clock.times[d.clock.wire])} in jo poženi.`,
      ],
    },
    {
      id: 'sef', name: 'Sef', needs: ['ura'], uses: ['toplota', 'uv', 'rentgen', 'preteklost'], lock: { type: 'order', n: 9, k: 4 }, gives: ['kljuc'],
      clues: [
        { id: 'prsti', lenses: ['toplota'], from: 'ura', ok: (v, d) => v.every(k => d.safe.hot.includes(k)) },
        { id: 'zvonec', lenses: ['rentgen'], from: 'ura', ok: (v, d) => !v.includes(d.safe.bell) },
        { id: 'zivali', lenses: ['uv', 'preteklost'], from: 'ura', ok: (v, d) => { const at = v.map(k => d.safe.pics.indexOf(d.safe.animals[k])); return at.every((x, i) => x >= 0 && (!i || at[i - 1] < x)); } },
      ],
      hints({ safe: { animals, hot, bell, pics } }) {
        const keys = pics.map(a => animals.indexOf(a)).filter(k => hot.includes(k) && k !== bell);
        return [
          'Vsako steklo ti o tipkah pove nekaj drugega. Vrstni red pa ni na sefu, ampak na nasprotni steni.',
          'Uporabi tople tipke, razen tiste, ki je vezana na zvonec. Slike v preteklosti povedo vrstni red, od leve proti desni.',
          `Pritisni ${keys.map(k => ANIMALS[animals[k]]).join(', ')}. Živali na tipkah pokaže UV: ${keys.map(k => `${k + 1}.`).join(', ')} tipka (šteto po vrsticah).`,
        ];
      },
    },
  ],
  exit: {
    name: 'Izhod', needs: ['kljuc'],
    hints: () => ['Ključ iz sefa odklene izhodna vrata.', 'Vzemi ključ iz sefa in se dotakni vrat.', 'Ko so vrata odklenjena, pritisni kljuko.'],
  },
};
