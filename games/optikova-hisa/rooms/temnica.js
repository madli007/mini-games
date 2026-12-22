/* OPTIKOVA HIŠA — temnica.js: 5. soba kampanje (dve leči hkrati, dvojno držalo): stekleni negativi, kadi s števčniki in zazidana odprtina. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Črtice števke: a zgoraj, b desno zgoraj, c desno spodaj, d spodaj, e levo spodaj, f levo zgoraj, g na sredini. */
export const SEGMENTS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
/** Kadi od leve: znak na posodi (view/symbols.js) → ime. */
export const BATHS = { bucka: 'okrogla bučka', kozarec: 'visok kozarec', lijak: 'lijak' };
const VIALS = Object.keys(BATHS), ROWS = ['zgornji', 'srednji', 'spodnji'];
const fits = part => SEGMENTS.filter(d => [...part].every(x => d.includes(x))).length;
const on = v => v.flatMap((x, i) => (x ? [i] : [])), list = a => `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`;
const straight = a => a.every((x, i) => !i || a[i - 1] < x) || a.every((x, i) => !i || a[i - 1] > x);

function vary(seed) {
  const r = rngFrom(`temnica:${seed}`), nums = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  /* vsaka števka je razdeljena na dva neprazna dela; vsak del zase pusti pri celi šifri vsaj 8 možnosti */
  const digits = nums.slice(0, 3);
  let uv, xray;
  do {
    const cut = digits.map(d => { const s = shuffle(r, [...SEGMENTS[d]]), k = 1 + rint(r, s.length - 1); return [s.slice(0, k).sort().join(''), s.slice(k).sort().join('')]; });
    uv = cut.map(c => c[0]); xray = cut.map(c => c[1]);
  } while ([uv, xray].some(p => p.reduce((n, x) => n * fits(x), 1) < 8));

  const lines = shuffle(r, [1, 2, 3, 4, 5, 6]).slice(0, 3), rows = VIALS.map(() => { let a; do a = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6); while (straight(a)); return a; });

  const b = shuffle(r, Array.from({ length: 12 }, (_, i) => i)), sort = a => a.sort((x, y) => x - y);
  return {
    plates: { digits, uv, xray },
    baths: { lines, rows, order: shuffle(r, [0, 1, 2]) },                                  // minute po kadeh; order: katera kad je v kateri vrstici razpredelnice
    bricks: { fresh: sort(b.slice(0, 6)), warm: sort([...b.slice(0, 4), ...b.slice(6, 9)]) },
  };
}
const minutes = ({ baths: { lines, rows } }) => lines.map((n, i) => rows[i][n - 1]);
const both = ({ bricks: { fresh, warm } }) => fresh.filter(i => warm.includes(i));
const covers = (d, part) => [...part].every(x => SEGMENTS[d].includes(x));

export default {
  id: 'temnica', name: 'Temnica', v: 1, seed: 'temnica-1',
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'], pairs: [['uv', 'rentgen'], ['toplota', 'preteklost']],
  vary,
  items: [
    { id: 'dvojno', name: 'Dvojno držalo', icon: '👓', pair: true, say: 'Dvojno držalo. Eno steklo vklopi, drugo drži malo dlje: zložita se.', sayNet: 'Dvojno držalo. Kadar dva gledata isto mesto, vsak skozi svoje steklo, se stekli lahko zložita.' },
    { id: 'rocica', name: 'Ročica zastora', icon: '🔧', say: 'Ročica. Sodi k zastoru na steni.' },
    { id: 'fotografija', name: 'Fotografija stene', icon: '🖼️', say: 'Fotografija stene iz opek. Na njej se štirih opek dotikajo štirje prsti.' },
  ],
  puzzles: [
    {
      id: 'negativi', name: 'Povečevalnik', needs: [], uses: ['uv', 'rentgen'], lock: { type: 'wheels', n: 3, m: 10 }, gives: ['rocica'],
      clues: [
        { id: 'uv', lenses: ['uv'], from: 'start', ok: (v, d) => v.every((x, i) => covers(x, d.plates.uv[i])) },
        { id: 'rentgen', lenses: ['rentgen'], from: 'start', ok: (v, d) => v.every((x, i) => covers(x, d.plates.xray[i])) },
        { id: 'zlozeno', lenses: ['uv', 'rentgen'], pair: true, from: 'start', ok: (v, d) => v.every((x, i) => SEGMENTS[x].length === d.plates.uv[i].length + d.plates.xray[i].length && covers(x, d.plates.uv[i] + d.plates.xray[i])) },
      ],
      hints: (d, s) => [
        `${s.items.dvojno === 'mesto' ? 'Na mizi leži dvojno držalo, vzemi ga. ' : ''}V povečevalniku so tri steklene plošče. Poglej jih skozi več stekel.`,
        'Vsako steklo pokaže samo nekaj črtic iste števke. Zloži UV in rentgen: vklopi eno, drugo pa drži malo dlje. Šele skupaj so črtice vse.',
        `Na ploščah so števke ${d.plates.digits.join(' – ')}. Nastavi jih na kolescih.`,
      ],
    },
    {
      id: 'kadi', name: 'Tri kadi', needs: [], uses: ['toplota', 'uv'], lock: { type: 'wheels', n: 3, m: 10 }, gives: ['fotografija'],
      clues: [
        { id: 'tabela', lenses: ['uv'], from: 'start', ok: (v, d) => v.every((x, i) => d.baths.rows[i].includes(x)) },
        { id: 'crte', lenses: ['toplota', 'uv'], from: 'start', ok: (v, d) => minutes(d).every((x, i) => x === v[i]) },
      ],
      hints: d => [
        'Vsaka kad ima svoj števčnik minut. Kako topla je, pokaže steklo, na steni nad kadmi pa je še razpredelnica.',
        'Toplota pokaže na kadi črte: preštej jih. UV na steni pokaže razpredelnico: vrstica ima znak s kadi, stolpec pa toliko črt, kot jih je na njej. Tam so minute.',
        `Od leve: ${VIALS.map((k, i) => `${BATHS[k]} ima črt ${d.baths.lines[i]}, torej minut ${minutes(d)[i]}`).join('; ')}. Nastavi ${minutes(d).join(' – ')}.`,
      ],
    },
    {
      id: 'opeke', name: 'Stena za zastorom', needs: ['rocica', 'fotografija'], uses: ['toplota', 'preteklost'], lock: { type: 'switches', n: 12, pick: 4 },
      clues: [
        { id: 'nove', lenses: ['preteklost'], from: ['negativi', 'kadi'], ok: (v, d) => on(v).every(i => d.bricks.fresh.includes(i)) },
        { id: 'tople', lenses: ['toplota'], from: ['negativi', 'kadi'], ok: (v, d) => on(v).every(i => d.bricks.warm.includes(i)) },
        { id: 'oboje', lenses: ['toplota', 'preteklost'], pair: true, from: ['negativi', 'kadi'], ok: (v, d) => on(v).join() === both(d).join() },
      ],
      hints: (d, s) => [
        `${s.items.rocica === 'mesto' ? 'Ročica je v predalu povečevalnika, vzemi jo. ' : ''}${s.items.fotografija === 'mesto' ? 'Fotografija je v kadeh, vzemi jo. ' : ''}Za zastorom je zazidana odprtina. Fotografija pove, koliko opek je treba pritisniti.`,
        'Leta 1974 nekaterih opek še ni bilo. Nekatere so danes tople, ker za njimi teče cev. Prave štiri so oboje: takrat jih ni bilo in danes so tople. Zloži preteklost in toploto.',
        `Pritisni: ${ROWS.flatMap((name, y) => { const x = both(d).filter(i => Math.floor(i / 4) === y).map(i => `${i % 4 + 1}.`); return x.length ? [`v ${name.slice(0, -1)}i vrsti ${x.length > 1 ? list(x) : x[0]} opeko od leve`] : []; }).join('; ')}.`,
      ],
    },
  ],
  exit: {
    name: 'Prehod', needs: ['opeke'],
    hints: () => ['Stena se je premaknila.', 'Odprtina ni več zazidana.', 'Pojdi k prehodu in stopi skozenj.'],
  },
};
