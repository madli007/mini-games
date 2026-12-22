/* OPTIKOVA HIŠA — kurilnica.js: 6. soba kampanje (toplota se ohlaja, zato pove vrstni red): ročaji, razdelilniki na ceveh in kotel. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Znaki na plošči in tipkah kotla (view/symbols.js) → ime. */
export const SIGNS = { zvezda: 'zvezda', luna: 'luna', kaplja: 'kaplja', kriz: 'križ', srce: 'srce', strela: 'strela', obroc: 'obroč', trikotnik: 'trikotnik', valovi: 'valovi' };
/** Oznake plošč in izhodi razdelilnika (od zgoraj v smeri urnega kazalca). */
export const PLATES = ['A', 'B', 'C'];
export const WAYS = ['gor', 'desno', 'dol', 'levo'];
const same = (a, b) => a.every((x, i) => x === b[i]);

function vary(seed) {
  const r = rngFrom(`kurilnica:${seed}`), mix = n => shuffle(r, Array.from({ length: n }, (_, i) => i));
  const warm = mix(8).slice(0, 6), handles = { heat: Array(8).fill(0), whorl: warm.slice(0, 4).sort((a, b) => a - b) };
  mix(6).forEach((k, i) => { handles.heat[warm[i]] = k + 1; });                              // 0 = hladen, 6 = najtoplejši

  const tables = [];
  while (tables.length < 3) {
    const t = Array.from({ length: 4 }, () => rint(r, 4));
    if (new Set(t).size > 1 && tables.every(q => q.filter((x, i) => x !== t[i]).length >= 2)) tables.push(t);
  }
  const names = shuffle(r, Object.keys(SIGNS)), levels = mix(6).slice(0, 4).map(x => x + 1);
  return {
    handles, pipes: { shift: mix(4), tables, live: rint(r, 3) },                              // shift: za koliko je kanal zamaknjen glede na ročico
    boiler: { keys: shuffle(r, [...names]), plate: names.slice(0, 4).map((sign, i) => ({ sign, heat: levels[i] })) },
  };
}
const byHeat = ({ handles: { heat, whorl } }) => [...whorl].sort((a, b) => heat[a] - heat[b]);
const flow = ({ pipes: { shift } }, v) => v.map((x, i) => (x + shift[i]) % 4);
const turns = ({ pipes: { shift, tables, live } }) => tables[live].map((x, i) => (x - shift[i] + 4) % 4);
const code = ({ boiler: { keys, plate } }) => [...plate].sort((a, b) => a.heat - b.heat).map(p => keys.indexOf(p.sign));
const cell = (k, cols, rows) => `${rows[Math.floor(k / cols)]} ${k % cols + 1}.`;

export default {
  id: 'kurilnica', name: 'Kurilnica', v: 1, seed: 'kurilnica-1',
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'], pairs: [['toplota', 'uv']],
  vary,
  items: [{ id: 'kljuc', name: 'Ključ kotla', icon: '🗝️', say: 'Ključ s kotličkom na ročaju. Sodi h kotlu.' }],
  puzzles: [
    {
      id: 'rocaji', name: 'Ročaji', needs: [], uses: ['toplota', 'uv'], lock: { type: 'order', n: 8, k: 4 }, gives: ['kljuc'],
      clues: [
        { id: 'toplina', lenses: ['toplota'], from: 'start', ok: (v, { handles: { heat } }) => v.every((k, i) => heat[k] && (!i || heat[v[i - 1]] < heat[k])) },
        { id: 'prsti', lenses: ['uv'], from: 'start', ok: (v, { handles: { whorl } }) => v.every(k => whorl.includes(k)) },
      ],
      hints: d => [
        'Na ročajih so sledi. Preberi listek s kurjačevim odtisom.',
        'UV pokaže, čigavi prsti so bili na ročaju: šteje samo kurjačev vzorec z listka. Toplota pokaže obroče: manj jih je, prej je bil ročaj prijet. Začni pri najhladnejšem.',
        `Pritisni ročaje: ${byHeat(d).map(k => cell(k, 4, ['zgoraj', 'spodaj'])).join(', ')} (štej od leve).`,
      ],
    },
    {
      id: 'cevi', name: 'Razdelilniki', needs: [], uses: ['rentgen', 'preteklost'], lock: { type: 'wheels', n: 4, m: 4 },
      clues: [
        { id: 'kanali', lenses: ['rentgen'], from: 'start', ok: (v, d) => d.pipes.tables.some(t => same(t, flow(d, v))) },
        { id: 'plosca', lenses: ['rentgen', 'preteklost'], from: 'start', ok: (v, d) => same(d.pipes.tables[d.pipes.live], flow(d, v)) },
      ],
      hints: d => [
        'Voda mora priti do ene od treh plošč. Ob vsaki je tablica: kateri izhod mora biti odprt na katerem razdelilniku.',
        'Ročica na razdelilniku ne kaže, kam teče voda. Pravi kanal vidiš skozi rentgen. Katera plošča je bila priklopljena, pokaže preteklost.',
        `Priklopljena je bila plošča ${PLATES[d.pipes.live]}. Odprti morajo biti izhodi: ${d.pipes.tables[d.pipes.live].map((x, i) => `${i + 1}. ${WAYS[x]}`).join(', ')}. Ročice takrat kažejo: ${turns(d).map(x => WAYS[x]).join(', ')}.`,
      ],
    },
    {
      id: 'pec', name: 'Kotel', needs: ['kljuc', 'cevi'], uses: ['toplota', 'uv'], lock: { type: 'order', n: 9, k: 4 },
      clues: [{ id: 'znaki', lenses: ['toplota', 'uv'], from: ['rocaji', 'cevi'], ok: (v, d) => same(code(d), v) }],
      hints: (d, s) => [
        `${s.items.kljuc === 'mesto' ? 'Ključ kotla je v omarici pod ročaji, vzemi ga. ' : ''}Ena od plošč je zdaj segreta. Na tipkah kotla ni ničesar, kar bi videl s prostim očesom.`,
        'Toplota na segreti plošči pokaže štiri znake, vsakega z drugačnim številom obročev. UV pokaže, kateri znak je na kateri tipki. Vrstni red je enak kot pri ročajih: od najhladnejšega.',
        `Znaki po vrsti: ${[...d.boiler.plate].sort((a, b) => a.heat - b.heat).map(p => SIGNS[p.sign]).join(', ')}. Pritisni tipke: ${code(d).map(k => cell(k, 3, ['zgoraj', 'na sredini', 'spodaj'])).join(', ')} (štej od leve).`,
      ],
    },
  ],
  exit: {
    name: 'Železna vrata', needs: ['pec'],
    hints: () => ['Kotel gori in para je dvignila zapah.', 'Železna vrata poleg kotla niso več zaprta.', 'Pojdi k železnim vratom in jih odpri.'],
  },
};
