/* OPTIKOVA HIŠA — otroska.js: 3. soba kampanje (še preteklost): zavite igrače, merilo za višino in vlakec. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Igrače, predmeti otrok in tovori: ključ risbe (view/toys.js, view/symbols.js) → ime. */
export const TOYS = { medved: 'medvedek', ladja: 'ladjica', vrtavka: 'vrtavka', avto: 'avto', boben: 'boben', stolp: 'stolp iz obročev', raketa: 'raketa', raca: 'račka' };
export const KIDS = { kapa: 's kapo', pentlja: 's pentljo', zoga: 'z žogo' };
export const CARGO = { jabolka: 'jabolka', ribe: 'ribe', mleko: 'mleko', les: 'les', posta: 'pošta', sir: 'sir', zvonovi: 'zvonovi' };
const STOPS = ['zadaj levo', 'zadaj na sredini', 'zadaj desno', 'spredaj levo', 'spredaj na sredini', 'spredaj desno'];
const same = (a, b) => a.every((x, i) => x === b[i]);

function vary(seed) {
  const r = rngFrom(`otroska:${seed}`), pick = (from, n) => shuffle(r, [...from]).slice(0, n);
  const toys = pick(Object.keys(TOYS), 5), boxes = shuffle(r, [...toys]), spots = shuffle(r, [...toys, null, null, null]);

  const kids = shuffle(r, Object.keys(KIDS)), heights = [];                              // od leve proti desni
  while (heights.length < 3) { const h = rint(r, 10); if (heights.every(x => Math.abs(x - h) >= 2)) heights.push(h); }
  let wheels;
  do wheels = shuffle(r, [...kids]); while (same(wheels, kids));                          // zaporedje na skrinjici ni zaporedje ob merilu

  const stops = pick(Object.keys(CARGO), 6), table = shuffle(r, [...stops]);
  const hot = pick([0, 1, 2, 3, 4, 5], 4).sort((a, b) => a - b);                          // tople vrstice voznega reda
  return { toys: { boxes, spots }, meter: { kids, heights, wheels }, train: { stops, table, hot } };
}
const digits = ({ meter: { kids, heights, wheels } }) => wheels.map(k => heights[kids.indexOf(k)]);
const route = ({ train: { stops, table, hot } }) => hot.map(i => stops.indexOf(table[i]));

export default {
  id: 'otroska', name: 'Otroška soba', v: 1, seed: 'otroska-16',
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'],
  vary,
  items: [
    { id: 'lokomotiva', name: 'Lokomotiva', icon: '🚂', say: 'Lokomotiva na vzmet. Ključa za navijanje ni.' },
    { id: 'kljuc', name: 'Ključ za navijanje', icon: '🗝️', say: 'Ključ za navijanje. Za vrata je premajhen.' },
  ],
  puzzles: [
    {
      id: 'igrace', name: 'Polica za igrače', needs: [], uses: ['rentgen', 'preteklost'], lock: { type: 'place', things: 5, spots: 8 }, gives: ['lokomotiva'],
      clues: [
        { id: 'mesta', lenses: ['preteklost'], from: 'start', ok: (v, d) => v.every(s => d.toys.spots[s]) },
        { id: 'vsebina', lenses: ['rentgen', 'preteklost'], from: 'start', ok: (v, d) => v.every((s, i) => d.toys.spots[s] === d.toys.boxes[i]) },
      ],
      hints: d => [
        'Vsaka igrača je nekoč imela svoje mesto. Poglej polico in zavite škatle pod njo.',
        'Preteklost pokaže, kje je stala katera igrača, rentgen pa, katera je v kateri škatli. Tri mesta ostanejo prazna.',
        `Škatle štej od leve: ${d.toys.boxes.map((t, i) => { const s = d.toys.spots.indexOf(t); return `${i + 1}. (${TOYS[t]}) gre v ${s < 4 ? 'zgornjo' : 'spodnjo'} vrsto na ${s % 4 + 1}. mesto`; }).join(', ')}.`,
      ],
    },
    {
      id: 'merilo', name: 'Skrinjica s kolesci', needs: [], uses: ['uv', 'preteklost'], lock: { type: 'wheels', n: 3, m: 10 }, gives: ['kljuc'],
      clues: [
        { id: 'visine', lenses: ['preteklost'], from: 'start', ok: (v, d) => new Set(v).size === 3 && v.every(x => d.meter.heights.includes(x)) },
        { id: 'znaki', lenses: ['uv', 'preteklost'], from: 'start', ok: (v, d) => same(digits(d), v) },
      ],
      hints: d => [
        'Številke za kolesca so na merilu za višino ob vratih. Kdo se je tam meril?',
        'Leta 1974 ob merilu stojijo trije otroci, vsak s svojim predmetom. UV nad kolesci pokaže, čigava višina gre na katero kolesce.',
        `Višine po kolescih: ${d.meter.wheels.map((k, i) => `otrok ${KIDS[k]} ${digits(d)[i]}`).join(', ')}. Nastavi ${digits(d).join(' – ')} in odpri skrinjico.`,
      ],
    },
    {
      id: 'vlakec', name: 'Vlakec', needs: ['lokomotiva', 'kljuc'], uses: ['toplota', 'preteklost'], lock: { type: 'order', n: 6, k: 4 },
      clues: [
        { id: 'tovori', lenses: ['preteklost'], from: ['igrace', 'merilo'], ok: (v, { train: { stops, table } }) => { const at = v.map(k => table.indexOf(stops[k])); return at.every((x, i) => !i || at[i - 1] < x); } },
        { id: 'topli', lenses: ['toplota', 'preteklost'], from: ['igrace', 'merilo'], ok: (v, d) => same(route(d), v) },
      ],
      hints: (d, s) => [
        `${s.items.lokomotiva === 'mesto' ? 'Lokomotiva je v predalu pod polico, vzemi jo. ' : ''}${s.items.kljuc === 'mesto' ? 'Ključ za navijanje je v skrinjici, vzemi ga. ' : ''}Kje naj vlak ustavi, povedo vozni red na steni in table na postajah.`,
        'Vlak danes ne vozi vsega: toplota pokaže, katere vrstice voznega reda veljajo. Table na postajah so bile leta 1974 še poslikane. Postaje pritisni po vrsti z voznega reda.',
        `Pritisni postaje: ${route(d).map(k => `${STOPS[k]} (${CARGO[d.train.stops[k]]})`).join(', ')}.`,
      ],
    },
  ],
  exit: {
    name: 'Vrata', needs: ['vlakec'],
    hints: () => ['Vlakec je izbil zagozdo.', 'Vrata so priprta.', 'Pojdi k vratom in jih odpri.'],
  },
};
