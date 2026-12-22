/* Optikova hiša (prototip) — solver.js: vse rešitve, ki se ujemajo s tem, kar pokažejo dane leče, in pot od začetka do izhoda. */
import { LENSES, STEPS } from './puzzles.js';

function permutations(a) {
  return a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
}
const uniq = a => [...new Set(a)];
const PERM4 = permutations([0, 1, 2, 3]);
const CODES = [];                                    // vse štirimestne šifre brez ponovljene tipke
for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) for (let d = 0; d < 9; d++) {
  if (new Set([a, b, c, d]).size === 4) CODES.push([a, b, c, d]);
}

const FIND = {
  /* toplota: katera vrstica; UV: vrstni red črk */
  predal({ chart: { rows, nums, hotRow } }, has) {
    return uniq(rows.flatMap((row, i) => (has('toplota') && i !== hotRow ? []
      : has('uv') ? [[1, 2, 3, 4].map(n => row[nums[i].indexOf(n)]).join('')]
        : PERM4.map(p => p.map(j => row[j]).join('')))));
  },
  /* preteklost: kateri časi so sploh možni; rentgen: katero mesto velja */
  ura({ clock: { times, wire } }, has) {
    if (!has('preteklost')) return Array.from({ length: STEPS }, (_, t) => t);
    return uniq(has('rentgen') ? [times[wire]] : times);
  },
  /* toplota: rabljene tipke; rentgen: zvonec; UV + preteklost: vrstni red slik */
  sef({ safe: { animals, hot, bell, pics } }, has) {
    const at = pics.map(a => animals.indexOf(a));
    return CODES.filter(c => (!has('toplota') || c.every(k => hot.includes(k)))
      && (!has('rentgen') || !c.includes(bell))
      && (!(has('uv') && has('preteklost')) || c.every((k, i) => at.includes(k) && (!i || at.indexOf(c[i - 1]) < at.indexOf(k)))));
  },
};

/** Vse možne rešitve uganke, če ima igralec samo podane leče (prosto oko vedno). */
export function candidates(puzzleId, data, lenses = LENSES) {
  return FIND[puzzleId](data, l => lenses.includes(l));
}

/** Dejanja od začetnega stanja do izhoda, samo iz rešitev, ki so enolične; null, če katera ni. */
export function solve(data, wheels = [0, 0, 0, 0], at = 0) {
  const [p, u, s] = ['predal', 'ura', 'sef'].map(id => candidates(id, data));
  if (p.length !== 1 || u.length !== 1 || s.length !== 1) return null;
  return [
    ...[...p[0]].map((ch, i) => ({ t: 'wheel', i, d: data.chart.wheel.indexOf(ch) - wheels[i] })),
    { t: 'pull', at }, { t: 'takeCrank' }, { t: 'insertCrank' }, { t: 'setTime', time: u[0] }, { t: 'start', at },
    ...s[0].map(k => ({ t: 'key', k, at })), { t: 'takeKey' }, { t: 'unlock' }, { t: 'openDoor' },
  ];
}
