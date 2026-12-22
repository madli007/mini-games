/* OPTIKOVA HIŠA — delavnica.js: 2. soba kampanje (še rentgen): zobniki v zaprti omarici, žice v steni in brus. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';

const seq = n => Array.from({ length: n }, (_, i) => i);
const mod8 = x => ((x % 8) + 8) % 8;
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`);
const same = (a, b) => a.every((x, i) => x === b[i]);

/** Zasuk zobnikov pri legah gumbov: vsak gumb vrti svoj zobnik naprej in naslednjega nazaj. Velja tudi za vmesne lege (prikaz). */
export const gearTurn = ([a, b, c]) => [a, b - a, c - b];
/** Lege gumbov, pri katerih so vse zareze pri oznakah. */
function gearKey({ notch, mark }) {
  const [x, y, z] = mark.map((m, i) => mod8(m - notch[i]));
  return [x, mod8(x + y), mod8(x + y + z)];
}

function vary(seed) {
  const r = rngFrom(`delavnica:${seed}`), eight = () => rint(r, 8);
  let gears, wire;
  do gears = { notch: [eight(), eight(), eight()], mark: [eight(), eight(), eight()] }; while (gearKey(gears).includes(0));      // vsak gumb je treba premakniti od ničle
  do wire = shuffle(r, seq(8)); while (wire.filter((m, i) => m === i).length > 1);
  const hot = shuffle(r, seq(8)).slice(0, 3 + rint(r, 3)).sort((a, b) => a - b), settings = [];
  while (settings.length < 4) {
    const s = [rint(r, 6), rint(r, 6), rint(r, 6)];
    if (new Set(s).size > 1 && !settings.some(x => same(x, s))) settings.push(s);
  }
  return { gears, power: { wire, lane: shuffle(r, seq(8)), hot }, grind: { settings, whole: rint(r, 4) } };       // wire: stikalo → stroj, lane: višina žice v steni
}
const isOn = (d, i) => d.power.hot.includes(d.power.wire[i]);

export default {
  id: 'delavnica', name: 'Delavnica', v: 1, seed: 'delavnica-892',
  lenses: ['toplota', 'uv', 'rentgen'],
  vary,
  items: [
    { id: 'zeleno', name: 'Zeleno steklo', icon: '🟢', lens: 'rentgen', say: 'Zeleno steklo. Zanj ni zaprtih vrat.' },
    { id: 'surovo', name: 'Surovo steklo', icon: '⚪', say: 'Surovo steklo. Rob je še grob, treba ga je zbrusiti.' },
    { id: 'rumeno', name: 'Rumeno steklo', icon: '🟡', say: 'Rumeno steklo, okroglo in veliko kot kukalo.' },
  ],
  puzzles: [
    {
      id: 'zobniki', name: 'Omarica z gumbi', needs: [], uses: ['uv', 'rentgen'], lock: { type: 'wheels', n: 3, m: 8 }, gives: ['surovo'],
      clues: [{ id: 'zareze', lenses: ['uv', 'rentgen'], from: 'start', ok: (v, { gears }) => gearTurn(v).every((t, i) => mod8(gears.notch[i] + t) === gears.mark[i]) }],
      hints: d => [
        'Trije gumbi vrtijo nekaj za vratci omarice. Poglej, kaj je v njej in kaj je na njej.',
        'Rentgen pokaže zarezo na vsakem zobniku, UV pa na vratcih, kje mora biti. Gumb premakne tudi naslednji zobnik, zato začni pri levem.',
        `Črtice na gumbih štej od zgoraj v smeri urnega kazalca (zgoraj je 0). Gumbe obrni na ${gearKey(d.gears).join(', ')} in potegni vratca.`,
      ],
    },
    {
      id: 'elektrika', name: 'Stikala', needs: [], uses: ['toplota', 'rentgen'], lock: { type: 'switches', n: 8 },
      clues: [
        { id: 'topli', lenses: ['toplota'], from: 'start', ok: (v, d) => v.reduce((a, b) => a + b, 0) === d.power.hot.length },
        { id: 'zice', lenses: ['toplota', 'rentgen'], from: 'start', ok: (v, d) => v.every((x, i) => !!x === isOn(d, i)) },
      ],
      hints: d => [
        'Vsako stikalo napaja en stroj na polici. Nekateri stroji so nedavno delali.',
        'Toplota pokaže, kateri stroji so delali. Rentgen pokaže žico od vsakega stroja do njegovega stikala. Vklopi samo stikala toplih strojev.',
        `Vklopi ${list(seq(8).filter(i => isOn(d, i)).map(i => `${i + 1}.`))} stikalo, druga naj bodo izklopljena.`,
      ],
    },
    {
      id: 'brus', name: 'Brus', needs: ['surovo', 'elektrika'], uses: ['uv', 'rentgen'], lock: { type: 'wheels', n: 3, m: 6 }, gives: ['rumeno'],
      clues: [
        { id: 'nastavitve', lenses: ['uv'], from: ['zobniki', 'elektrika'], ok: (v, { grind }) => grind.settings.some(s => same(s, v)) },
        { id: 'celo', lenses: ['uv', 'rentgen'], from: ['zobniki', 'elektrika'], ok: (v, { grind }) => same(grind.settings[grind.whole], v) },
      ],
      hints: (d, s) => [
        `${s.items.surovo === 'mesto' ? 'V omarici je surovo steklo, vzemi ga. ' : ''}Nad brusom so štiri zaprte škatle s poskusnimi stekli.`,
        'Na pokrovih so nastavitve brusa. Samo ena nastavitev stekla ni počila: rentgen pokaže, katero je celo.',
        `Celo je steklo v ${d.grind.whole + 1}. škatli. Kolesca nastavi na ${d.grind.settings[d.grind.whole].map(x => x + 1).join(' – ')} in poženi brus.`,
      ],
    },
  ],
  exit: {
    name: 'Vrata', needs: ['rumeno'],
    hints: () => ['V vratih je okroglo okence brez stekla.', 'Vzemi rumeno steklo z brusa in ga vstavi v okence.', 'Ko je steklo v okencu, poglej skozenj.'],
  },
};
