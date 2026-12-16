/* =====================================================================
   HERODLE — način Časovni trak ⏳ (prompt 68): generator, pravila, deljenje.
   Čista logika (brez DOM-a), testirana v tests/herodle7.js.

   Uganka dneva = 5 likov z različnimi leti, ki jih razvrstiš od najstarejšega do najnovejšega.
     generate(heroes, seed, date, { exclude, key }) → { date, key: 'comic'|'mcu', ids[5] (pravilni vrstni red), tiles[5] }
   Merilo dneva (criterion): leto prvega stripa ali leto debija v MCU, 4 : 3 na teden (nedelja vedno MCU).
   Letnice so javne (heroes.js) — uganka znanja, ne skrivnost; vrstni red online vseeno preverja strežnik.
   Online seed je skriven (tools/herodle-oddone.mjs → herodle_timeline), offline javen (offlineSeed).
   ===================================================================== */
import { rng } from '../../shared/util.js';
import { dayLevel, dayFame, fameDist, weekday, puzzleNumber, chiliTag, TIMELINE_MODE_ID, XP_HARD_DAY } from './logic.js';

export const MODE_ID = TIMELINE_MODE_ID;
export const META = { id: MODE_ID, label: 'Trak', icon: '⏳' };
export const SIZE = 5;
export const TRIES = 3;
export const KEYS = {
  comic: { field: 'firstComic', label: 'leto prvega stripa', short: 'strip', icon: '📖' },
  mcu: { field: 'mcuDebut', label: 'leto debija v MCU', short: 'MCU', icon: '🎬' },
};
/** Merilo po dnevu v tednu (0 = nedelja): 4× strip, 3× MCU. */
export const criterion = date => ([0, 2, 4].includes(weekday(date)) ? 'mcu' : 'comic');
/** Razmik med sosedoma (min) in razpon let (max) po težavnosti dne. */
export const SPREAD = {
  comic: { 1: { min: 5, span: 99 }, 2: { min: 3, span: 60 }, 3: { min: 1, span: 24 } },
  mcu: { 1: { min: 3, span: 99 }, 2: { min: 3, span: 99 }, 3: { min: 1, span: 10 } },
};
export const yearOf = (h, key) => h[KEYS[key].field];
/** Liki, primerni za merilo (znano in zanesljivo leto; pri MCU le liki v MCU). */
export const eligible = (heroes, key) => heroes.filter(h => Number.isInteger(yearOf(h, key)) && !h.unsure.includes(KEYS[key].field)
  && (key !== 'mcu' || (h.inMcu && !h.unsure.includes('inMcu'))));

export const offlineSeed = date => `herodle-trak:${date}`;

/** Sestavi uganko (deterministično). exclude: liki, ki jih ne sme biti (današnji liki dneva v Klasikah). */
export function generate(heroes, seed, date, { exclude = [], key = criterion(date) } = {}) {
  const rand = rng(`${seed}|${date}|${MODE_ID}`);
  const want = dayFame(date);
  const { min, span } = SPREAD[key][dayLevel(date) || 2];
  const no = new Set(exclude);
  const pool = eligible(heroes, key).filter(h => !no.has(h.id));
  let best = null;
  for (let t = 0; t < 60; t++) {
    const order = rand.shuffle(pool).map((h, i) => ({ h, k: fameDist(h.fame, want), i })).sort((a, b) => a.k - b.k || a.i - b.i);
    const pick = [];
    let dist = 0;
    for (const { h, k } of order) {
      const y = yearOf(h, key);
      const ys = [...pick.map(p => yearOf(p, key)), y];
      if (pick.some(p => Math.abs(yearOf(p, key) - y) < min) || Math.max(...ys) - Math.min(...ys) > span) continue;
      pick.push(h); dist += k;
      if (pick.length === SIZE) break;
    }
    if (pick.length < SIZE) continue;
    if (!best || dist < best.dist) best = { pick, dist };
    if (best.dist === 0) break;
  }
  if (!best) throw new Error('trak: uganke ni bilo mogoče sestaviti');
  const ids = best.pick.sort((a, b) => yearOf(a, key) - yearOf(b, key)).map(h => h.id);
  let tiles = rand.shuffle(ids);
  if (tiles.join() === ids.join()) tiles = tiles.reverse();
  return { date, key, ids, tiles };
}

/** Napake uganke (prazno = v redu). */
export function validatePuzzle(p, heroes) {
  const err = [];
  const ok = new Map(eligible(heroes, p.key).map(h => [h.id, h]));
  if (p.ids.length !== SIZE || new Set(p.ids).size !== SIZE) err.push('5 različnih likov');
  if ([...p.tiles].sort().join() !== [...p.ids].sort().join()) err.push('ploščice');
  if (p.tiles.join() === p.ids.join()) err.push('ploščice so že v pravem vrstnem redu');
  for (const id of p.ids) if (!ok.has(id)) err.push(`${id} ni primeren`);
  if (err.length) return err;
  const y = p.ids.map(id => yearOf(ok.get(id), p.key));
  const { min, span } = SPREAD[p.key][dayLevel(p.date) || 2];
  for (let i = 1; i < SIZE; i++) if (y[i] - y[i - 1] < min) err.push(`razmik ${y[i - 1]}–${y[i]}`);
  if (y[SIZE - 1] - y[0] > span) err.push('razpon');
  return err;
}

/* ------------------------------------------------------------------ pravila */

/** Barve poskusa: 'g' pravo mesto, 'y' sosednje (±1), 'r' dlje. */
export const colorsFor = (solution, order) => order.map((id, i) => { const d = Math.abs(solution.indexOf(id) - i); return d === 0 ? 'g' : d === 1 ? 'y' : 'r'; });

export const freshGame = () => ({ tries: [], colors: [], guesses: [], wrong: 0, solved: false, lost: false, ids: null, seen: [],
  order: null, key: null, startedAt: null, ms: null, reported: false });

/** Zaklenjena mesta (zelena v zadnjem poskusu). */
export const lockedIdx = colors => { const last = colors[colors.length - 1]; return last ? last.map((c, i) => (c === 'g' ? i : -1)).filter(i => i >= 0) : []; };

/**
 * Premakni žeton z mesta from na mesto to; zaklenjeni ostanejo na svojih mestih (čisto).
 * @returns {string[]} nov vrstni red (isti, če premik ni mogoč)
 */
export function moveItem(order, locked, from, to) {
  const free = order.map((_, i) => i).filter(i => !locked.includes(i));
  const a = free.indexOf(from), b = free.indexOf(to);
  if (a < 0 || b < 0 || a === b) return order;
  const items = free.map(i => order[i]);
  items.splice(b, 0, items.splice(a, 1)[0]);
  const out = order.slice();
  free.forEach((i, k) => { out[i] = items[k]; });
  return out;
}

/**
 * En poskus (čisto; ista pravila kot private.herodle_timeline_check v SQL).
 * @param {{ids:string[]}} puzzle @param {{tries:string[][], solved:boolean, lost:boolean}} st @param {string[]} order
 * @returns {{kind:'try'|'repeat'|'invalid'|'finished', colors?:string[], state:object}}
 */
export function step(puzzle, st, order) {
  if (st.solved || st.lost) return { kind: 'finished', state: st };
  if (order.length !== SIZE || new Set(order).size !== SIZE || order.some(id => !puzzle.ids.includes(id))) return { kind: 'invalid', state: st };
  if (st.tries.some(t => t.join() === order.join())) return { kind: 'repeat', state: st };
  const prev = st.tries[st.tries.length - 1];
  if (prev && colorsFor(puzzle.ids, prev).some((c, i) => c === 'g' && order[i] !== prev[i])) return { kind: 'invalid', state: st };
  const colors = colorsFor(puzzle.ids, order);
  const tries = [...st.tries, order.slice()];
  const solved = colors.every(c => c === 'g');
  return { kind: 'try', colors, state: { ...st, tries, colors: tries.map(t => colorsFor(puzzle.ids, t)), solved, lost: !solved && tries.length >= TRIES } };
}

/** Rezultat za lestvico (asc): poskusi 1–3, neuspeh 4; pri enakem odloči čas oddaje (kot Skupine). */
export const scoreOf = ({ solved, tries }) => (solved ? tries : TRIES + 1);
export const fmtScore = s => (s > TRIES ? 'ni rešeno' : `${s}/${TRIES}`);

/** XP: 15 (+10 v prvem poskusu, +5 na težak dan). */
export const xpFor = ({ solved, tries, hardDay = false }) => (solved ? 15 + (tries === 1 ? 10 : 0) + (hardDay ? XP_HARD_DAY : 0) : 0);

/* ------------------------------------------------------------------ deljenje (brez imen) */

const SQ = { g: '🟩', y: '🟨', r: '⬛' };
export const shareRows = colors => colors.map(c => c.map(x => SQ[x]).join(''));
export const shareLine = ({ solved, colors, key }) => `${META.icon} Trak ${solved ? colors.length : 'X'}/${TRIES} (${KEYS[key].short})`;
export function shareText({ date, solved, colors, key, archive = false }) {
  return [`Herodle #${puzzleNumber(date)}${chiliTag(date)}${archive ? ' (arhiv)' : ''} · ${shareLine({ solved, colors, key })}`, ...shareRows(colors)].join('\n');
}
