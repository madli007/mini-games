/* OPTIKOVA HIŠA — arhiv.js: 8. soba kampanje (velika, konec 2. poglavja): kartoteka s stekli, optična klop in projektor, v katerega gredo vsa štiri stekla. */
import { LENSES } from '../engine/room.js';
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Risbe na steklih v predalih (view/symbols.js) → ime. */
export const PICTURES = { sonce: 'sonce', gora: 'gora', hisa: 'hiša', drevo: 'drevo', kljuc: 'ključ', sidro: 'sidro', krona: 'krona', list: 'list', ptica: 'ptica', oko: 'oko', deznik: 'dežnik', sveca: 'sveča' };
/** Leg na tirnici optične klopi in stekel ob njej. */
export const MARKS = 16;
export const GLASSES = 5;
const NAMES = { toplota: 'toplota', uv: 'UV', rentgen: 'rentgen', preteklost: 'preteklost' };
const same = (a, b) => a.every((x, i) => x === b[i]);

function vary(seed) {
  const r = rngFrom(`arhiv:${seed}`), mix = n => shuffle(r, Array.from({ length: n }, (_, i) => i));
  const drawers = shuffle(r, Object.keys(PICTURES));
  let card;
  do card = mix(12).slice(0, 3); while (card.every((k, i) => !i || card[i - 1] < k));          // na kartici niso v vrstnem redu predalov
  const focus = mix(6).slice(0, GLASSES).map(x => x + 2), warm = mix(GLASSES).slice(0, 2);      // warm: [prvo steklo, drugo steklo]
  let slides;
  do slides = LENSES.map(() => rint(r, 6)); while (new Set(slides).size < 3);                  // lega, v kateri je del risbe pokonci
  return { files: { drawers, card: card.map(k => drawers[k]) }, bench: { focus, warm }, slides };
}
const picks = ({ files: { drawers, card } }) => card.map(k => drawers.indexOf(k));
const holders = ({ bench: { focus, warm: [a, b] } }) => [focus[a], focus[a] + focus[b]];
const cell = k => `${['zgoraj', 'na sredini', 'spodaj'][Math.floor(k / 4)]} ${k % 4 + 1}.`;

export default {
  id: 'arhiv', name: 'Arhiv stekel', v: 1, seed: 'arhiv-1',
  lenses: [...LENSES], pairs: LENSES.flatMap((a, i) => LENSES.slice(i + 1).map(b => [a, b])),
  vary,
  items: [
    { id: 'nosilec', name: 'Nosilec za stekla', icon: '🎞️', say: 'Nosilec s štirimi okroglimi režami. Za štiri stekla.' },
    { id: 'zarnica', name: 'Žarnica', icon: '💡', say: 'Žarnica z debelim navojem. Za svetilko na klopi je prevelika.' },
  ],
  puzzles: [
    {
      id: 'predali', name: 'Kartoteka', needs: [], uses: ['rentgen', 'preteklost'], lock: { type: 'order', n: 12, k: 3 }, gives: ['nosilec'],
      clues: [{ id: 'kartica', lenses: ['rentgen', 'preteklost'], from: 'start', ok: (v, d) => same(picks(d), v) }],
      hints: d => [
        'V vsakem od dvanajstih predalov je eno steklo z risbo. Arhivar je vedno vedel, katera rabi.',
        'Leta 1974 arhivar drži kartico s tremi risbami. Rentgen pokaže risbo v vsakem zaprtem predalu. Predale odpri po vrsti s kartice, od leve proti desni.',
        `Na kartici so ${d.files.card.map(k => PICTURES[k]).join(', ')}. Odpri predale: ${picks(d).map(cell).join(', ')} (štej od leve).`,
      ],
    },
    {
      id: 'klop', name: 'Optična klop', needs: [], uses: ['toplota', 'uv'], lock: { type: 'wheels', n: 2, m: MARKS }, gives: ['zarnica'],
      clues: [
        { id: 'stevilke', lenses: ['uv'], from: 'start', ok: (v, { bench: { focus } }) => { const i = focus.indexOf(v[0]), k = focus.indexOf(v[1] - v[0]); return i >= 0 && k >= 0 && i !== k; } },
        { id: 'zadnji', lenses: ['toplota', 'uv'], from: 'start', ok: (v, d) => same(holders(d), v) },
      ],
      hints: d => {
        const { focus, warm: [a, b] } = d.bench;
        return [
          'Preberi listek ob klopi. Vsako steklo v stojalu ima svojo goriščno razdaljo.',
          'UV pokaže razdaljo na robu vsakega stekla. Toplota pokaže, kateri dve sta bili nazadnje na klopi: tisto z enim obročem je hladnejše, torej prvo. Prvi nosilec gre na razdaljo prvega, drugi pa za prvim še za razdaljo drugega.',
          `Prvo je ${a + 1}. steklo z leve (${focus[a]}), drugo ${b + 1}. (${focus[b]}). Prvi nosilec postavi na ${holders(d)[0]}, drugega na ${focus[a]} + ${focus[b]} = ${holders(d)[1]}.`,
        ];
      },
    },
    {
      id: 'projektor', name: 'Projektor', needs: ['nosilec', 'zarnica'], uses: [...LENSES], lock: { type: 'wheels', n: 4, m: 6 },
      clues: LENSES.map((l, i) => ({ id: l, lenses: [l], from: ['predali', 'klop'], ok: (v, d) => v[i] === d.slides[i] })),
      hints: (d, s) => [
        `${s.items.nosilec === 'mesto' ? 'Nosilec je v kartoteki, vzemi ga. ' : ''}${s.items.zarnica === 'mesto' ? 'Žarnica je v predalu klopi, vzemi jo. ' : ''}Projektor meče na platno štiri dele iste risbe. Vsakega vidiš samo skozi njegovo steklo.`,
        'Vsak gumb zavrti risbo svojega stekla. Prav stoji, ko so črte ravne in se končajo točno pri zarezah na okvirju platna. Tako nastavi vse štiri, vsako skozi svoje steklo.',
        `Gumbe zdaj zavrti v desno: ${LENSES.map((l, i) => `${NAMES[l]} ${(d.slides[i] - s.values.projektor[i] + 6) % 6}-krat`).join(', ')}.`,
      ],
    },
  ],
  exit: {
    name: 'Platno', needs: ['projektor'],
    hints: () => ['Risba na platnu je načrt te hiše. Preštej sobe.', 'Platno ni več samo platno: za njim gori luč.', 'Pojdi k platnu in stopi skozenj.'],
  },
  chapter: { title: 'Konec 2. poglavja', sound: 'chapter2', text: 'Na načrtu je soba, ki je v hiši ni. Zvonec nad vrati trgovine se še niha, tla pod tabo pa dišijo po svežem lesu.' },
};
