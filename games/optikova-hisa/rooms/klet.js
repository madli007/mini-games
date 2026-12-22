/* OPTIKOVA HIŠA — klet.js: 7. soba kampanje (sprememba, ki jo vidiš samo skozi lečo): kozarci s pravili, pretakanje med sodi in vrata z grozdi. */
import { lockMoves, lockValues } from '../engine/locks.js';
import { rngFrom, rint, shuffle } from '../engine/rng.js';

/** Znaki v dnu kozarcev (view/symbols.js) → [imenovalnik, rodilnik, orodnik]. */
export const MARKS = { luna: ['luna', 'lune', 'luno'], zvezda: ['zvezda', 'zvezde', 'zvezdo'], kaplja: ['kaplja', 'kaplje', 'kapljo'], kriz: ['križ', 'križa', 'križem'], srce: ['srce', 'srca', 'srcem'] };
export const CAPS = [12, 8, 5, 3];
/** Grozdov na vratih; razporejeni so v venec (view/rooms/klet.js). */
export const BUNCHES = 10;
const KEYS = Object.keys(MARKS), N = KEYS.length;
const POUR = { type: 'pour', caps: CAPS, start: [12, 0, 0, 0], sees: ['rentgen'] };

/* ---------- pravila za kozarce ---------- */
/** Vrste pravil: kdaj velja za mesti x in y, in stavek zanj. */
export const RULES = {
  levo: { ok: (x, y) => x < y, text: (a, b) => `${MARKS[a][0]} stoji levo od ${MARKS[b][1]}` },
  ob: { ok: (x, y) => Math.abs(x - y) === 1, text: (a, b) => `${MARKS[a][0]} in ${MARKS[b][0]} stojita skupaj` },
  med: { ok: (x, y) => Math.abs(x - y) === 2, text: (a, b) => `med ${MARKS[a][2]} in ${MARKS[b][2]} je natanko en kozarec` },
};
const PERMS = lockValues({ type: 'place', things: N, spots: N });
/** Vsako mogoče pravilo z masko razporedov, ki mu ustrezajo (120 bitov v štirih številih). */
const POOL = Object.entries(RULES).flatMap(([t, { ok }]) => KEYS.flatMap((_, a) => KEYS.flatMap((_, b) => {
  if (a === b || (t !== 'levo' && a > b)) return [];
  const mask = [0, 0, 0, 0];
  PERMS.forEach((p, i) => { if (ok(p[a], p[b])) mask[i >> 5] |= 1 << (i & 31); });
  return [{ t, a, b, mask }];
})));
const single = m => { let one = 0; for (const x of m) if (x) { if (one || (x & (x - 1))) return false; one = 1; } return !!one; };
/** Vsi nabori k pravil iz pool, ki pustijo en sam razpored; največ dve sta »levo od« (sicer je to le veriga). */
function sets(pool, k) {
  const out = [];
  (function add(from, list, mask, left) {
    if (list.length === k) { if (single(mask)) out.push(list); return; }
    for (let i = from; i < pool.length; i++) {
      const q = pool[i], n = left + (q.t === 'levo');
      if (n <= 2) add(i + 1, [...list, q], mask.map((x, j) => x & q.mask[j]), n);
    }
  })(0, [], [-1, -1, -1, -1], 0);
  return out;
}

/* ---------- cilji pretakanja ---------- */
const agree = (a, b, on) => on.every(i => a[i] === b[i]);
/** Cilji 6–8 potez od začetka, brez praznega soda; vsak par ciljnih črt sam zase pusti vsaj dve možnosti. */
const GOALS = lockValues(POUR).filter(v => { const n = v.every(Boolean) ? lockMoves(POUR, POUR.start, v).length : 0; return n >= 6 && n <= 8; })
  .flatMap(goal => [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(uv => ({ goal, uv, past: [0, 1, 2, 3].filter(i => !uv.includes(i)) })))
  .filter(({ goal, uv, past }) => [uv, past].every(on => lockValues(POUR).filter(v => agree(v, goal, on)).length >= 2));

function vary(seed) {
  const r = rngFrom(`klet:${seed}`), mix = n => shuffle(r, Array.from({ length: n }, (_, i) => i));
  let order, marks;                                                                        // order: znak na vsakem mestu od leve; marks: znak v dnu vsakega kozarca
  do { order = shuffle(r, [...KEYS]); marks = shuffle(r, [...KEYS]); } while (order.filter((k, i) => k === marks[i]).length > 1);
  const at = KEYS.map(k => order.indexOf(k)), pool = shuffle(r, POOL.filter(q => RULES[q.t].ok(at[q.a], at[q.b])));
  let found = [];
  for (let k = 3; !found.length; k++) found = sets(pool, k);
  const rules = found[rint(r, found.length)].map(({ t, a, b }) => { const [x, y] = t !== 'levo' && rint(r, 2) ? [b, a] : [a, b]; return { t, a: KEYS[x], b: KEYS[y] }; });
  const cards = shuffle(r, [...rules, ...Array(N).fill(null)].slice(0, N));                  // podstavek → pravilo ali nič

  const barrels = GOALS[rint(r, GOALS.length)];

  let counts, warm;
  do { counts = Array.from({ length: BUNCHES }, () => 1 + rint(r, 9)); } while (new Set(counts).size < 7);
  do warm = mix(BUNCHES).slice(0, 3); while (new Set(warm.map(i => counts[i])).size < 3 || warm.some((k, i) => i && [1, BUNCHES - 1].includes(Math.abs(k - warm[i - 1]))) || [1, -1].some(d => warm.every((k, i) => !i || counts[k] - counts[warm[i - 1]] === d)));      // sled gre vedno čez venec, zaporedne številke (1 2 3) bi kdo uganil
  return { glasses: { marks, order, cards }, barrels: { goal: [...barrels.goal], uv: [...barrels.uv], past: [...barrels.past] }, vine: { counts, warm } };
}
const rulesOf = d => d.glasses.cards.filter(Boolean);
const spotOf = (d, v, mark) => v[d.glasses.marks.indexOf(mark)];
const code = ({ vine: { counts, warm } }) => warm.map(i => counts[i]);

/** Napis ob sodih: količino pove samo, kadar je med vklopljenimi stekli rentgen (preverja test). */
export const barrelText = (i, values, lenses) => `${i + 1}. sod${lenses.includes('rentgen') ? `: ${values[i]}/${CAPS[i]}` : ''}`;

export default {
  id: 'klet', name: 'Vinska klet', v: 2, seed: 'klet-1',
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'], pairs: [['toplota', 'preteklost']],
  vary,
  items: [{ id: 'tolkalo', name: 'Tolkalo za vrata', icon: '🚪', say: 'Tolkalo v obliki trte. Sodi na vrata.' }],
  puzzles: [
    {
      id: 'kozarci', name: 'Miza s kozarci', needs: [], uses: ['uv', 'rentgen'], lock: { type: 'place', things: N, spots: N }, gives: ['tolkalo'],
      clues: [{ id: 'pravila', lenses: ['uv', 'rentgen'], from: 'start', ok: (v, d) => rulesOf(d).every(q => RULES[q.t].ok(spotOf(d, v, q.a), spotOf(d, v, q.b))) }],
      hints: d => [
        'Kozarci so na pogled enaki, podstavki pa prazni. Poglej oboje skozi več stekel. Kaj pomenijo risbe, pove listek na mizi.',
        `Rentgen pokaže znak v dnu vsakega kozarca, UV pa na podstavkih pravila: ${rulesOf(d).map(q => RULES[q.t].text(q.a, q.b)).join('; ')}. Vsa držijo samo pri enem vrstnem redu.`,
        `Od leve proti desni: ${d.glasses.order.map(k => MARKS[k][0]).join(', ')}. Kozarce štej, kot stojijo na začetku: ${d.glasses.order.map((k, p) => `na ${p + 1}. mesto ${d.glasses.marks.indexOf(k) + 1}. kozarec`).join(', ')}.`,
      ],
    },
    {
      id: 'sodi', name: 'Štirje sodi', needs: [], uses: ['uv', 'rentgen', 'preteklost'], lock: POUR,
      clues: [
        { id: 'uv', lenses: ['uv'], from: 'start', ok: (v, d) => agree(v, d.barrels.goal, d.barrels.uv) },
        { id: 'kreda', lenses: ['preteklost'], from: 'start', ok: (v, d) => agree(v, d.barrels.goal, d.barrels.past) },
      ],
      hints: (d, s) => {
        const path = lockMoves(POUR, s.values.sodi, d.barrels.goal) || [];
        return [
          'V sodih je vino, a vidiš ga samo skozi eno od stekel. Na vsakem sodu je bila nekoč označena prava višina.',
          'Rentgen pokaže, koliko je v katerem sodu: en obroč je ena mera. Črto na dveh sodih pokaže UV, na drugih dveh preteklost. Pretakaš iz soda v sod, dokler prvi ni prazen ali drugi poln.',
          `V sodih mora biti od leve ${d.barrels.goal.join(', ')}. ${path.length ? `Od tu naprej pretoči: ${path.map(m => `${m.i + 1}. → ${m.value + 1}.`).join(', ')}.` : 'Tako je že zdaj, samo še preizkusi.'}`,
        ];
      },
    },
    {
      id: 'grozd', name: 'Vrata z vencem', needs: ['tolkalo', 'sodi'], uses: ['toplota', 'preteklost'], lock: { type: 'wheels', n: 3, m: 9 },
      clues: [
        { id: 'jagode', lenses: ['preteklost'], from: ['kozarci', 'sodi'], ok: (v, { vine: { counts } }) => v.every(x => v.filter(y => y === x).length <= counts.filter(c => c === x + 1).length) },
        { id: 'sled', lenses: ['toplota', 'preteklost'], from: ['kozarci', 'sodi'], ok: (v, d) => code(d).every((x, i) => x === v[i] + 1) },
      ],
      hints: (d, s) => [
        `${s.items.tolkalo === 'mesto' ? 'Tolkalo je v predalu mize, vzemi ga. ' : ''}Grozdi na vratih so obrabljeni, nekoč pa niso bili. In nekdo je pred tabo z roko potegnil čez vrata.`,
        'Toplota pokaže sled roke: začne se drobna in hladna, konča široka in topla, ustavi pa se na treh grozdih. Preteklost pokaže, koliko jagod ima vsak grozd. Kolesca nastavi v smeri sledi.',
        `Sled gre čez grozde s ${code(d).join(', ')} jagodami. Nastavi ${code(d).join(' – ')} in potrkaj.`,
      ],
    },
  ],
  exit: {
    name: 'Vrata', needs: ['grozd'],
    hints: () => ['Na trkanje se je nekaj odzvalo.', 'Vrata z vencem niso več zaklenjena.', 'Pojdi k vratom in jih odpri.'],
  },
};
