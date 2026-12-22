/* OPTIKOVA HIŠA — vrt.js: 10. soba kampanje (leto 1974, dejanje v preteklosti spremeni sedanjost): sončna ura, cvetovi in tri semena v sedmih gredah. */
import { LENSES } from '../engine/room.js';
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Znaki mesecev na koledarju (view/symbols.js), po naključnem vrstnem redu dvanajst izmed njih. */
const SIGNS = ['sonce', 'gora', 'drevo', 'kljuc', 'sidro', 'krona', 'list', 'ptica', 'deznik', 'sveca', 'zvezda', 'luna', 'srce', 'ribe', 'jabolka', 'zvonovi'];
export const MONTHS = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
/** Semena v vrstnem redu vrečk → ime v imenovalniku. */
export const SEEDS = { lipa: 'lipa', brsljan: 'bršljan', vrba: 'vrba' };
const same = (a, b) => a.every((x, i) => x === b[i]);
const range = n => Array.from({ length: n }, (_, i) => i);
const bed = k => `${k < 4 ? 'zadaj' : 'spredaj'} ${(k < 4 ? k : k - 4) + 1}.`;

/** Vsa postavljanja treh semen v različne grede, pri katerih velja fits(seme, greda). */
const ways = fits => range(7).reduce((n, a) => n + range(7).reduce((m, b) => m + range(7).filter(c => a !== b && b !== c && a !== c && fits(0, a) && fits(1, b) && fits(2, c)).length, 0), 0);
function garden(r) {
  const kinds = range(9).map(i => ({ warm: Math.floor(i / 3) + 1, deep: i % 3 + 1 }));
  for (;;) {
    const beds = shuffle(r, [...kinds]).slice(0, 7), needs = shuffle(r, range(7)).slice(0, 3).map(i => beds[i]), half = beds.filter(b => !needs.includes(b) && needs.some(n => n.warm === b.warm || n.deep === b.deep));
    if (half.length >= 2 && new Set(needs.map(n => n.warm)).size > 1 && new Set(needs.map(n => n.deep)).size > 1 && ways((i, k) => beds[k].warm === needs[i].warm) > 1 && ways((i, k) => beds[k].deep === needs[i].deep) > 1) return { beds, needs: needs.map(n => ({ ...n })) };
  }
}
function vary(seed) {
  const r = rngFrom(`vrt:${seed}`), signs = shuffle(r, [...SIGNS]).slice(0, 12);
  let hour, month;
  do { hour = rint(r, 12); month = rint(r, 12); } while (hour === month);
  const rings = shuffle(r, range(8)).map(x => x + 1), warm = shuffle(r, range(8)).slice(0, 4).sort((a, b) => a - b);
  return { sun: { hour, month, signs }, flowers: { rings, warm }, garden: garden(r) };
}
const picks = ({ flowers: { rings, warm } }) => [...warm].sort((a, b) => rings[a] - rings[b]);
const planted = ({ garden: { beds, needs } }) => needs.map(n => beds.findIndex(b => b.warm === n.warm && b.deep === n.deep));

export default {
  id: 'vrt', name: 'Zimski vrt', v: 1, seed: 'vrt-1', era: 1974,
  lenses: [...LENSES], pairs: [['toplota', 'rentgen']],
  vary,
  items: [
    { id: 'semena', name: 'Semena', icon: '🌰', say: 'Tri vrečke semen. Na vsaki je narisano, kaj seme rabi.' },
    { id: 'zalivalka', name: 'Zalivalka', icon: '🚿', say: 'Zalivalka je polna.' },
  ],
  puzzles: [
    {
      id: 'soncna', name: 'Sončna ura', needs: [], uses: ['uv', 'preteklost'], lock: { type: 'wheels', n: 2, m: 12 }, gives: ['semena'],
      clues: [
        { id: 'ura', lenses: ['preteklost'], from: 'start', ok: (v, d) => v[0] === d.sun.hour },
        { id: 'mesec', lenses: ['uv'], from: 'start', ok: (v, d) => v[1] === d.sun.month },
      ],
      hints: d => [
        'Podstavek sončne ure ima dve kolesci: uro in mesec. Oboje je na kamnu, le videti ni.',
        'Kazalec na kamnu petdeset let pušča sled: rumeno steklo pokaže, pri kateri uri. UV pokaže ob robu kamna znak meseca, znake pa razloži koledar na steni.',
        `Ura je ${d.sun.hour + 1}, mesec pa ${MONTHS[d.sun.month]} (${d.sun.month + 1}). Nastavi ${d.sun.hour + 1} – ${d.sun.month + 1} in zavrti kazalec.`,
      ],
    },
    {
      id: 'cvetovi', name: 'Cvetovi', needs: [], uses: ['toplota', 'uv'], lock: { type: 'order', n: 8, k: 4 }, gives: ['zalivalka'],
      clues: [
        { id: 'obroci', lenses: ['uv'], from: 'start', ok: (v, d) => v.every((k, i) => !i || d.flowers.rings[v[i - 1]] < d.flowers.rings[k]) },
        { id: 'topli', lenses: ['toplota'], from: 'start', ok: (v, d) => v.every(k => d.flowers.warm.includes(k)) },
      ],
      hints: d => [
        'Listek ob čebeljem hotelu pove, kako čebela izbira cvetove. Poglej jih tako kot ona.',
        'Toplota pokaže, kateri štirje cvetovi so topli. UV pokaže na vsakem obroče. Tople pritisni od najmanj do največ obročev.',
        `Pritisni cvetove: ${picks(d).map(k => `${k < 4 ? 'zgoraj' : 'spodaj'} ${k % 4 + 1}.`).join(', ')} (štej od leve; obročev imajo ${picks(d).map(k => d.flowers.rings[k]).join(', ')}).`,
      ],
    },
    {
      id: 'grede', name: 'Grede', needs: ['semena', 'zalivalka'], uses: ['toplota', 'rentgen'], lock: { type: 'place', things: 3, spots: 7 },
      clues: [
        { id: 'cevi', lenses: ['toplota'], from: ['soncna', 'cvetovi'], ok: (v, d) => v.every((k, i) => d.garden.beds[k].warm === d.garden.needs[i].warm) },
        { id: 'globina', lenses: ['rentgen'], from: ['soncna', 'cvetovi'], ok: (v, d) => v.every((k, i) => d.garden.beds[k].deep === d.garden.needs[i].deep) },
      ],
      hints: (d, s) => [
        `${s.items.semena === 'mesto' ? 'Semena so v predalu sončne ure, vzemi jih. ' : ''}${s.items.zalivalka === 'mesto' ? 'Zalivalka je v omarici pod cvetovi, vzemi jo. ' : ''}Na vsaki vrečki je narisano, koliko toplote in koliko zemlje rabi seme.`,
        'Toplota pokaže, kako topla je cev pod gredo (en, dva ali trije plameni). Rentgen pokaže, kako globoka je zemlja (ena, dve ali tri plasti). Vsako seme ima eno samo pravo gredo.',
        `Posadi: ${planted(d).map((k, i) => `${Object.values(SEEDS)[i]} ${bed(k)}`).join(', ')} (štej od leve). Nato zalij.`,
      ],
    },
  ],
  exit: {
    name: 'Loputa v tleh', needs: ['grede'], through: 'preteklost', open: 'Loputa je odprta',
    hints: () => ['Kar si posadil, raste petdeset let. Poglej, kaj je nastalo.', 'Loputa je v letu 1974 še zaprta. Poglej jo skozi rumeno steklo.', 'Vklopi rumeno steklo, pojdi k loputi in stopi vanjo.'],
  },
};
