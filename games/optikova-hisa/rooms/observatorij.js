/* OPTIKOVA HIŠA — observatorij.js: 11. soba kampanje (leto 1974): zaprta kupola z zvezdno karto, svetlobna miza z zrcali in teleskop. */
import { LENSES } from '../engine/room.js';
import { rngFrom, rint, rnd, shuffle } from '../engine/rng.js';

/** Ozvezdja na karti: zvezde na 100 × 100 (x desno, y dol) in črte med njimi. */
export const SKIES = [
  { p: [[12, 30], [32, 62], [50, 34], [68, 62], [88, 30]], e: [[0, 1], [1, 2], [2, 3], [3, 4]] },                        // cikcak
  { p: [[50, 10], [50, 42], [50, 88], [20, 40], [80, 44]], e: [[0, 1], [1, 2], [3, 1], [1, 4]] },                        // križ
  { p: [[18, 22], [56, 16], [62, 50], [24, 56], [86, 88]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]] },                // zajemalka
  { p: [[50, 12], [86, 82], [14, 82], [50, 58]], e: [[0, 1], [1, 2], [2, 0], [0, 3]] },                                  // šotor
  { p: [[12, 84], [30, 62], [46, 42], [66, 26], [88, 14], [88, 44]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },      // kljuka
  { p: [[14, 18], [50, 50], [86, 18], [50, 90]], e: [[0, 1], [2, 1], [1, 3]] },                                          // vilice
  { p: [[16, 16], [84, 16], [50, 50], [16, 84], [84, 84]], e: [[0, 1], [1, 2], [2, 3], [3, 4]] },                        // peščena ura
  { p: [[30, 10], [12, 34], [30, 58], [62, 58], [80, 80], [58, 92]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },      // kača
  { p: [[10, 50], [38, 24], [38, 76], [66, 50], [92, 50]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]] },                // zmaj
  { p: [[20, 12], [20, 86], [52, 86], [84, 86]], e: [[0, 1], [1, 2], [2, 3]] },                                          // kotnik
  { p: [[14, 74], [26, 38], [50, 22], [74, 38], [86, 74]], e: [[0, 1], [1, 2], [2, 3], [3, 4]] },                        // lok
  { p: [[14, 40], [40, 40], [66, 40], [92, 40], [66, 12], [66, 78]], e: [[0, 1], [1, 2], [2, 3], [4, 2], [2, 5]] },      // puščica
];
export const HOURS = 24;
const range = n => Array.from({ length: n }, (_, i) => i);

/* ---------- svetlobna miza ---------- */
/** Polj na stranico, zrcal, lege zrcala: 0 = /, 1 = \, 2 = zloženo. */
export const SIDE = 6;
export const MIRRORS = 7;
export const FLAT = 2;
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];                                           // gor, desno, dol, levo
const TURN = [[1, 0, 3, 2], [3, 2, 1, 0]];                                                 // nova smer za / in \
/** Sprejemnik ob robu, skozi katerega gre žarek iz polja (x, y) v smeri d: 0–5 zgoraj, 6–11 desno, 12–17 spodaj, 18–23 levo. */
const port = (x, y, d) => d * SIDE + (d % 2 ? y : x);
/** Pot žarka od levega roba v vrsti row. v = lege zrcal. Vrne { path: [[x, y], …], hit: zadeta zrcala, exit: sprejemnik ali null, plate: konča se v plošči }. */
export function trace({ row, mirrors, plates }, v, solid = true) {
  const path = [], hit = [];
  let x = 0, y = row, d = 1;
  for (;;) {
    path.push([x, y]);
    const cell = y * SIDE + x, m = mirrors.indexOf(cell);
    if (solid && plates.includes(cell)) return { path, hit, exit: null, plate: true };
    if (m >= 0) { if (!hit.includes(m)) hit.push(m); if (v[m] !== FLAT) d = TURN[v[m]][d]; }
    const nx = x + STEP[d][0], ny = y + STEP[d][1];
    if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) return { path, hit, exit: port(x, y, d), plate: false };
    x = nx; y = ny;
  }
}
export const ENTRY = row => 3 * SIDE + row;
/** Zrcalo, ki ga žarek ne zadene, je zloženo. */
const tidy = (b, v, solid) => { const { hit } = trace(b, v, solid); return v.every((x, i) => x === FLAT || hit.includes(i)); };
/** Vse postavitve, ki ustrezajo pravilu o zloženih zrcalih (plošč še ni). */
function layouts(b) {
  const out = [];
  (function walk(v) {
    const t = trace(b, v.map(x => x ?? FLAT)), free = t.hit.find(m => v[m] === null);
    if (free === undefined) { out.push({ v: v.map(x => x ?? FLAT), ...t }); return; }
    for (const x of [0, 1, FLAT]) walk(v.with(free, x));
  })(Array(MIRRORS).fill(null));
  return out;
}
function bench(r) {
  for (;;) {
    const row = rint(r, SIDE), cells = shuffle(r, range(SIDE * SIDE)), mirrors = cells.slice(0, MIRRORS).sort((a, b) => a - b), b = { row, mirrors, plates: [] }, all = layouts(b);
    const good = shuffle(r, all.filter(l => l.exit !== ENTRY(row) && l.hit.filter(m => l.v[m] !== FLAT).length >= 4));
    for (const l of good.slice(0, 12)) {
      const own = new Set(l.path.map(([x, y]) => y * SIDE + x)), rivals = all.filter(o => o !== l && o.exit === l.exit);
      if (!rivals.length || rivals.length > 3) continue;
      const free = o => o.path.map(([x, y]) => y * SIDE + x).filter(c => !own.has(c) && !mirrors.includes(c));
      let left = rivals;
      const plates = [];
      while (left.length && plates.length < 2) {                                              // plošča na polju, ki zapre največ drugih poti
        const best = shuffle(r, [...new Set(left.flatMap(free))]).map(c => [c, left.filter(o => free(o).includes(c)).length]).sort((a, z) => z[1] - a[1])[0];
        if (!best) break;
        plates.push(best[0]); left = left.filter(o => !free(o).includes(best[0]));
      }
      if (left.length) continue;
      const open = all.filter(o => o.path.every(([x, y]) => !plates.includes(y * SIDE + x)) && o.exit !== ENTRY(row));
      if (open.length > 1) return { row, mirrors, plates: plates.sort((a, z) => a - z), goal: l.exit };
    }
  }
}

/* ---------- teleskop ---------- */
export const STARS = 9;
/** Obris hiše: levo spodaj, levi kap, sleme, desni kap, desno spodaj. Prvi dve črti pokaže UV, drugi dve rumeno steklo. */
const HOUSE = [[-0.5, -0.55], [-0.5, 0.12], [0, 0.6], [0.5, 0.12], [0.5, -0.55]];
export const EDGES = { uv: [[0, 1], [1, 2]], preteklost: [[2, 3], [3, 4]] };
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), round = x => Math.round(x * 1000) / 1000;
/** Zvezde v krogu s polmerom 1; house[i] = številka zvezde na i-tem oglišču, heat = koliko žarkov ima. */
function scope(r) {
  for (;;) {
    const a = rnd(r) * 1.2 - 0.6, k = 0.82 + rnd(r) * 0.2, dx = rnd(r) * 0.3 - 0.15, dy = rnd(r) * 0.3 - 0.15;
    const pts = HOUSE.map(([x, y]) => [round((x * Math.cos(a) - y * Math.sin(a)) * k + dx), round((x * Math.sin(a) + y * Math.cos(a)) * k + dy)]);
    if (pts.some(p => Math.hypot(...p) > 0.8)) continue;
    for (let n = 0; n < 400 && pts.length < STARS; n++) { const p = [round(rnd(r) * 1.6 - 0.8), round(rnd(r) * 1.6 - 0.8)]; if (Math.hypot(...p) < 0.8 && pts.every(q => near(p, q) > 0.36)) pts.push(p); }
    if (pts.length < STARS) continue;
    const five = shuffle(r, range(7)).slice(0, 5).map(x => x + 1), rays = [...five, ...range(4).map(() => rint(r, 7) + 1)], slot = shuffle(r, range(STARS));
    const stars = [], heat = [];
    slot.forEach((s, i) => { stars[s] = pts[i]; heat[s] = rays[i]; });
    const house = slot.slice(0, 5), out = slot.slice(5), extra = known => out.some(s => known.every(q => heat[q] !== heat[s]));
    if (extra(house.slice(0, 3)) && extra(house.slice(2))) return { stars, heat, house };      // z eno polovico ozvezdja ostane več možnosti
  }
}

const made = new Map();
function vary(seed) {
  if (!made.has(seed)) {
    const r = rngFrom(`observatorij:${seed}`), order = shuffle(r, range(SKIES.length)), last = 4 + rint(r, HOURS - 4);
    /* štiri zaporedne ure: vsaka naslednja oznaka je toplejša */
    made.set(seed, JSON.stringify({ map: { order, sky: rint(r, SKIES.length), warm: range(4).map(i => last - 3 + i) }, bench: bench(r), scope: scope(r) }));
  }
  return JSON.parse(made.get(seed));
}
const hourOf = d => d.map.warm.at(-1), zodiac = d => d.map.sky;
const inOrder = ({ scope: { heat, house } }) => [...house].sort((a, b) => heat[a] - heat[b]);
const has = (v, list) => list.every(s => v.includes(s));
const NAMES = ['/', '\\', 'zloženo'], EDGE = ['zgornjem', 'desnem', 'spodnjem', 'levem'];
/** Zrcala po vrsticah od zgoraj, v vrstici od leve. */
const table = ({ bench: { mirrors } }, v) => range(SIDE).flatMap(y => { const row = mirrors.flatMap((c, i) => (Math.floor(c / SIDE) === y ? [`${c % SIDE + 1}. polje ${NAMES[v[i]]}`] : [])); return row.length ? [`${y + 1}. vrsta: ${row.join(', ')}`] : []; }).join('; ');
const answer = d => layouts({ ...d.bench, plates: [] }).find(l => l.exit === d.bench.goal && !trace(d.bench, l.v).plate).v;
const where = ([x, y]) => `${y > 0.3 ? 'zgoraj' : y < -0.3 ? 'spodaj' : 'na sredini'} ${x < -0.25 ? 'levo' : x > 0.25 ? 'desno' : 'v sredini'}`.replace('na sredini v sredini', 'čisto na sredini');

export default {
  id: 'observatorij', name: 'Observatorij', v: 1, seed: 'observatorij-1', era: 1974,
  lenses: [...LENSES], pairs: [['uv', 'preteklost']],
  vary,
  items: [{ id: 'okular', name: 'Okular', icon: '🔭', say: 'Okular. Teleskop je brez njega slep.' }],
  puzzles: [
    {
      id: 'karta', name: 'Zvezdna karta', needs: [], uses: ['toplota', 'uv', 'rentgen'], lock: { type: 'wheels', sizes: [SKIES.length, HOURS] },
      clues: [
        { id: 'nebo', lenses: ['uv', 'rentgen'], from: 'start', ok: (v, d) => v[0] === zodiac(d) },
        { id: 'ura', lenses: ['toplota'], from: 'start', ok: (v, d) => v[1] === hourOf(d) },
      ],
      hints: d => [
        'Kupola je zaprta, zvezde nad njo pa so vseeno tam. Medeninasti obroč ima dva dela: ozvezdje in uro.',
        'Rentgen pokaže zvezde za loputo kupole. UV na karti poveže zvezde v dvanajst ozvezdij, poišči enako. Ura je na kamnitem robu: toplota pokaže dotaknjene oznake, zadnja je najtoplejša in ima največ obročev.',
        `Nad kupolo je ozvezdje ${zodiac(d) + 1}, zadnji dotik je pri uri ${hourOf(d)}. Zavrti notranji obroč na ${zodiac(d) + 1}, zunanjega na ${hourOf(d)} in potegni ročico.`,
      ],
    },
    {
      id: 'zarek', name: 'Svetlobna miza', needs: [], uses: ['uv', 'rentgen'], lock: { type: 'wheels', n: MIRRORS, m: 3 }, gives: ['okular'],
      clues: [
        { id: 'pravilo', lenses: [], from: 'start', ok: (v, d) => tidy(d.bench, v, false) },
        { id: 'cilj', lenses: ['uv'], from: 'start', ok: (v, d) => trace(d.bench, v, false).exit === d.bench.goal },
        { id: 'plosce', lenses: ['rentgen'], from: 'start', ok: (v, d) => { const t = trace(d.bench, v); return !t.plate && t.exit !== ENTRY(d.bench.row); } },
      ],
      hints: d => [
        'Žarek pride z leve. Pripelji ga do pravega sprejemnika na robu in preberi listek ob mizi.',
        'UV pokaže, kateri sprejemnik je pravi. Rentgen pokaže svinčene plošče v mizi, ki žarek ustavijo, zato mora mimo njih. Zrcala, ki jih žarek ne zadene, zloži.',
        `Pravi je ${d.bench.goal % SIDE + 1}. sprejemnik na ${EDGE[Math.floor(d.bench.goal / SIDE)]} robu. Zrcala: ${table(d, answer(d))} (vrste štej od zgoraj, polja od leve).`,
      ],
    },
    {
      id: 'ozvezdje', name: 'Teleskop', needs: ['karta', 'okular'], uses: ['toplota', 'uv', 'preteklost'], lock: { type: 'order', n: STARS, k: 5 },
      clues: [
        { id: 'prva', lenses: ['uv'], from: ['karta', 'zarek'], ok: (v, d) => has(v, d.scope.house.slice(0, 3)) },
        { id: 'druga', lenses: ['preteklost'], from: ['karta', 'zarek'], ok: (v, d) => has(v, d.scope.house.slice(2)) },
        { id: 'celo', lenses: ['uv', 'preteklost'], pair: true, from: ['karta', 'zarek'], ok: (v, d) => has(v, d.scope.house) },
        { id: 'zarki', lenses: ['toplota'], from: ['karta', 'zarek'], ok: (v, d) => v.every((s, i) => !i || d.scope.heat[v[i - 1]] < d.scope.heat[s]) },
      ],
      hints: (d, s) => [
        `${s.items.okular === 'mesto' ? 'Okular je v predalu svetlobne mize, vzemi ga. ' : ''}Skozi teleskop je devet zvezd, ozvezdje pa jih ima pet. Preberi listek ob teleskopu.`,
        'UV pokaže prvo polovico črt, prihodnost drugo. Zloži stekli in dobiš celo ozvezdje. Toplota pokaže, koliko žarkov ima katera zvezda: pritisni pet zvezd od najmanj do največ žarkov.',
        `Pritisni zvezde: ${inOrder(d).map(i => `${where(d.scope.stars[i])} (žarkov: ${d.scope.heat[i]})`).join(', ')}.`,
      ],
    },
  ],
  exit: {
    name: 'Ozka vrata', needs: ['ozvezdje'], open: 'Vrata so se pokazala',
    hints: () => ['Ozvezdje ima obliko, ki jo poznaš. Nekaj v sobi se je premaknilo.', 'Za knjižno omaro so ozka vrata.', 'Pojdi k omari in stopi skozi vrata.'],
  },
};
