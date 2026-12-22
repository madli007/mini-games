/* OPTIKOVA HIŠA — soba12.js: 12. soba kampanje (velika, zunaj časa): maketa hiše, plošča z dlanjo, okvir s štirimi pari stekel in izbira konca. */
import { LENSES } from '../engine/room.js';
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Sobe v maketi (risba v view/house.js) → ime. */
export const ROOMS6 = { trgovina: 'Trgovina', delavnica: 'Delavnica', otroska: 'Otroška soba', kurilnica: 'Kurilnica', klet: 'Vinska klet', vrt: 'Zimski vrt' };
export const COLS = 3;
export const ROWS = 2;
/** Prsti od leve na risbi dlani (view/prints.js, TIPS). */
export const FINGERS = ['mezinec', 'prstanec', 'sredinec', 'kazalec', 'palec'];
/** Pari stekel po kolescih okvirja. */
export const PAIRS = [['toplota', 'uv'], ['uv', 'rentgen'], ['rentgen', 'preteklost'], ['toplota', 'preteklost']];
/** Znaki: zgornja polovica (lok, streha, škatla) × spodnja (lok, konica) → ime. Znak s ima zgornjo ⌊s / 2⌋ in spodnjo s mod 2. */
export const GLYPHS = ['krog', 'kaplja navzdol', 'solza', 'romb', 'vedro', 'ščit'];
const range = n => Array.from({ length: n }, (_, i) => i), same = (a, b) => a.every((x, i) => x === b[i]);

/* ---------- maketa ---------- */
/** Meje sob: [mesto, stran, sosednje mesto, njegova stran]; strani: 0 gor, 1 desno, 2 dol, 3 levo. */
const JOINTS = range(COLS * ROWS).flatMap(s => [...((s + 1) % COLS ? [[s, 1, s + 1, 3]] : []), ...(s < COLS ? [[s, 2, s + COLS, 0]] : [])]);
const OUTER = range(COLS * ROWS).flatMap(s => [s < COLS ? [s, 0] : [s, 2], ...(s % COLS ? [] : [[s, 3]]), ...((s + 1) % COLS ? [] : [[s, 1]])]);
/** Ali se stiki vseh sob ujemajo; at[mesto] = soba, sides[soba] = kaj je na njenih štirih straneh. */
const joins = (v, sides) => { const at = []; v.forEach((s, i) => { at[s] = i; }); return JOINTS.every(([a, i, b, k]) => sides[at[a]][i] === sides[at[b]][k]) && OUTER.every(([s, i]) => !sides[at[s]][i]); };
let every = null;
const orders = () => (every ||= range(6).reduce(out => out.flatMap(t => range(6).filter(x => !t.includes(x)).map(x => [...t, x])), [[]]));
/** Koliko poskusov je bilo zavrženih (za meritev). */
export const tries = { made: 0, all: 0 };
function model(r) {
  tries.made++;
  for (;;) {
    tries.all++;
    const spots = shuffle(r, range(6)), pipes = range(6).map(() => [0, 0, 0, 0]), doors = range(6).map(() => [0, 0, 0, 0]), at = [];
    spots.forEach((s, i) => { at[s] = i; });
    for (const [a, i, b, k] of JOINTS) { pipes[at[a]][i] = pipes[at[b]][k] = rint(r, 3); doors[at[a]][i] = doors[at[b]][k] = rint(r, 2); }
    if ([...pipes, ...doors].some(t => !t.some(Boolean))) continue;                            // vsaka soba ima vsaj eno cev in vsaj en prehod
    const a = orders().filter(v => joins(v, pipes)), b = orders().filter(v => joins(v, doors));
    if (a.length > 1 && b.length > 1 && a.filter(v => joins(v, doors)).length === 1) return { rooms: shuffle(r, Object.keys(ROOMS6)), pipes, doors };
  }
}
const placed = new Map();
/** Edina postavitev: mesto vsake sobe. */
function built({ model: { pipes, doors } }) {
  const key = JSON.stringify([pipes, doors]);
  if (!placed.has(key)) placed.set(key, orders().find(v => joins(v, pipes) && joins(v, doors)));
  return placed.get(key);
}

const made = new Map();
function vary(seed) {
  if (!made.has(seed)) {
    const r = rngFrom(`soba12:${seed}`), hands = [shuffle(r, range(5)), shuffle(r, range(5))];
    while (same(...hands) || hands[0][0] === hands[1][0]) shuffle(r, hands[1]);
    made.set(seed, JSON.stringify({
      model: model(r),
      palm: { heat: hands.map(h => range(5).map(f => h.indexOf(f) + 1)), mine: rint(r, 2) },  // heat[odtis][prst]: 1 = najhladnejši, dotaknjen prvi
      frame: { signs: shuffle(r, range(6)).slice(0, 4), top: PAIRS.map(() => rint(r, 2)) },    // top: katero steklo para kaže zgornjo polovico
    }));
  }
  return JSON.parse(made.get(seed));
}
const touched = ({ palm: { heat } }, k) => range(5).sort((a, b) => heat[k][a] - heat[k][b]);
/** Polovica znaka na kolescu i skozi steklo l: 'top' | 'low' | null. */
export const halfOf = ({ frame: { top } }, i, l) => { const k = PAIRS[i].indexOf(l); return k < 0 ? null : k === top[i] ? 'top' : 'low'; };
const fits = (d, i, l, s) => { const h = halfOf(d, i, l), want = d.frame.signs[i]; return !h || (h === 'top' ? s >> 1 === want >> 1 : s % 2 === want % 2); };
const GLASS = { toplota: 'toplota', uv: 'UV', rentgen: 'rentgen', preteklost: 'preteklost' };

export default {
  id: 'soba12', name: 'Soba, ki je ni na načrtu', v: 1, seed: 'soba12-1',
  lenses: [...LENSES], pairs: PAIRS,
  vary,
  items: [{ id: 'kljuc', name: 'Ključ okvirja', icon: '🗝️', say: 'Majhen ključ. Na ročaju ima štiri barvna stekelca.' }],
  puzzles: [
    {
      id: 'maketa', name: 'Maketa hiše', needs: [], uses: ['rentgen', 'preteklost'], lock: { type: 'place', things: 6, spots: 6 }, gives: ['kljuc'],
      clues: [
        { id: 'cevi', lenses: ['rentgen'], from: 'start', ok: (v, d) => joins(v, d.model.pipes) },
        { id: 'vrata', lenses: ['preteklost'], from: 'start', ok: (v, d) => joins(v, d.model.doors) },
      ],
      hints: d => {
        const v = built(d), row = k => d.model.rooms.map((n, i) => [v[i], ROOMS6[n]]).filter(([s]) => Math.floor(s / COLS) === k).sort((a, b) => a[0] - b[0]).map(x => x[1]).join(', ');
        return [
          'Šest sob iz hiše čaka na šest praznih mest v maketi. Kaj sosednji sobi povezuje, pokažeta dve stekli.',
          'Rentgen pokaže debele cevi in tanke žice, preteklost pa prehode med sobami. Oboje se mora na vsaki meji nadaljevati v sosednji sobi in nobeno se ne sme končati v zunanji steni.',
          `Zgoraj od leve: ${row(0)}. Spodaj od leve: ${row(1)}.`,
        ];
      },
    },
    {
      id: 'dlan', name: 'Plošča z dlanjo', needs: [], uses: ['toplota', 'uv'], lock: { type: 'order', n: 5, k: 5 },
      clues: [
        { id: 'prsti', lenses: ['toplota'], from: 'start', ok: (v, d) => [0, 1].some(k => same(touched(d, k), v)) },
        { id: 'moji', lenses: ['toplota', 'uv'], from: 'start', ok: (v, d) => same(touched(d, d.palm.mine), v) },
      ],
      hints: d => [
        'Na plošči sta dva odtisa dlani. Eden je tvoj. Svoje prste si že videl, ko si se dotaknil kotla.',
        'UV pokaže vzorec na konicah: tvoji prsti imajo zanke, tuji vrtince. Toplota pokaže na vsakem prstu obroče: najhladnejši, z enim obročem, se je dotaknil prvi. Pritisni prste v tem vrstnem redu.',
        `Tvoj je ${d.palm.mine ? 'desni' : 'levi'} odtis. Pritisni: ${touched(d, d.palm.mine).map(f => FINGERS[f]).join(', ')}.`,
      ],
    },
    {
      id: 'okvir', name: 'Prazen okvir', needs: ['kljuc', 'dlan'], uses: [...LENSES], lock: { type: 'wheels', n: 4, m: 6 },
      clues: [
        ...LENSES.map(l => ({ id: l, lenses: [l], from: ['maketa', 'dlan'], ok: (v, d) => v.every((s, i) => fits(d, i, l, s)) })),
        ...PAIRS.map((p, i) => ({ id: `par${i + 1}`, lenses: p, pair: true, from: ['maketa', 'dlan'], ok: (v, d) => v[i] === d.frame.signs[i] })),
      ],
      hints: (d, s) => [
        `${s.items.kljuc === 'mesto' ? 'Ključ je v podstavku makete, vzemi ga. ' : ''}V okvirju manjka steklo. Ob njem so štirje znaki in pod vsakim piše, kateri stekli ga pokažeta.`,
        'Vsako steklo pokaže pol znaka: eno zgornjo polovico, drugo spodnjo. Zloži par, ki piše pod znakom, in z gumbom nastavi enak znak.',
        `Od leve nastavi: ${d.frame.signs.map((x, i) => `${GLYPHS[x]} (${PAIRS[i].map(l => GLASS[l]).join(' + ')})`).join(', ')}.`,
      ],
    },
  ],
  exit: {
    name: 'Vidova miza', needs: ['okvir'], at: 'miza',
    choice: [
      { id: 'prekini', label: 'Vzemi steklo s seboj', short: 'vzemi steklo', icon: '☀️', name: 'Krog je prekinjen', sound: 'endBreak', text: 'Steklo je pri tebi. V trgovini ni več toplih sledi, ker jih ni imel kdo pustiti.' },
      { id: 'nadaljuj', label: 'Pusti steklo na pultu', short: 'pusti steklo', icon: '🔴', name: 'Krog se nadaljuje', sound: 'endLoop', text: 'Steklo čaka na pultu. Nekdo bo pritisnil kljuko in jo našel še toplo.' },
      { id: 'odpri', label: 'Daj peto lečo Vidu', short: 'daj lečo Vidu', icon: '🗝️', name: 'Vrata, ki jih ni na načrtu', sound: 'endOpen', needs: 'glass', text: 'Vrata so bila ves čas za okvirjem. Zunaj je jutro. Dva para toplih stopinj vodita stran od hiše.' },
    ],
    hints: (d, s) => ['Zavesa je odgrnjena. Za mizo sedi Vid.', ...(s.glass ? ['Steklo na mizi lahko gre s tabo ali ostane. V okvirju pa je zdaj še peta leča.', 'Izbire so tri in nobena ni napačna. Izberi eno, drugi dve lahko pogledaš pozneje.']
      : ['Na mizi je rdeče steklo. Preberi listek ob njem.', 'Nobena izbira ni napačna. Izberi eno, drugo lahko pogledaš pozneje.'])],
  },
};
