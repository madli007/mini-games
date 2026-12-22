/* OPTIKOVA HIŠA — daily/common.js: kar je skupno vsem dnevnim sobam na podstrešju: obe polovici ključa, izhod in drobni pomočniki. */
import { LENSES } from '../engine/room.js';

export const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`);
export const on = v => v.flatMap((x, i) => (x ? [i] : []));
export const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const range = n => Array.from({ length: n }, (_, i) => i);
export const sorted = a => [...a].sort((x, y) => x - y);
/** Strogo naraščajoče po f (vrstni red po obročih). */
export const rising = (v, f) => v.every((x, i) => !i || f(v[i - 1]) < f(x));

/** Vse štiri leče so na voljo takoj, parov ni; prva uganka da glavo ključa, druga brado, izhod rabi obe. */
export function dailyRoom({ id, name, vary, puzzles }) {
  return {
    id, name, v: 1, seed: `${id}-1`, daily: true, lenses: [...LENSES], vary,
    items: [{ id: 'glava', name: 'Glava ključa', icon: '🗝️', say: 'Pol ključa: glava z obročem.' }, { id: 'brada', name: 'Brada ključa', icon: '🗝️', say: 'Pol ključa: brada z zobmi.' }],
    puzzles: puzzles.map((p, i) => ({ needs: [], gives: [i ? 'brada' : 'glava'], ...p, clues: p.clues.map(c => ({ from: 'start', ...c })) })),
    exit: { name: 'Vrata', needs: ['glava', 'brada'], open: 'Podstrešje je odprto', hints: () => ['Obe polovici ključa sta na dosegu.', 'Vzemi polovici in pojdi k vratom.', 'Vstavi obe polovici v ključavnico in odpri vrata.'] },
  };
}
