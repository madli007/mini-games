/* OPTIKOVA HIŠA — lenses.js: delitev leč med igralce: { leča: [igralci] }. Osnovna delitev (deal), odhod igralca (release), menjava (swap) in skupna leča za tistega,
   ki bi sicer čakal (share). Čista logika. */
import { LENSES, open, puzzleOf } from '../engine/room.js';

const has = (h, lens, id) => !!h[lens]?.includes(id);
/** Leče enega igralca, v vrstnem redu izbirnika. */
export const lensesOf = (holders, id) => LENSES.filter(l => has(holders, l, id));

/** Vsak ima vsaj eno, vsaka leča je pri nekom, razlika je največ ena. shift (številka sobe) zavrti, kdo dobi katero. */
export function deal(lenses, players, shift = 0) {
  const n = players.length, out = Object.fromEntries(lenses.map(l => [l, []]));
  if (!n || !lenses.length) return out;
  for (let k = 0; k < Math.max(n, lenses.length); k++) {
    const [p, l] = n >= lenses.length ? [k, k + shift] : [k + shift, k];
    out[lenses[l % lenses.length]].push(players[p % n]);
  }
  return out;
}

/** Igralec je odšel: leče, ki jih zdaj nima nihče, dobi tisti od ostalih, ki jih ima najmanj. */
export function release(holders, id, rest) {
  const out = Object.fromEntries(Object.entries(holders).map(([l, who]) => [l, who.filter(x => x !== id)]));
  if (!rest.length) return out;
  for (const l of Object.keys(out)) if (!out[l].length) out[l].push([...rest].sort((a, b) => lensesOf(out, a).length - lensesOf(out, b).length)[0]);
  return out;
}

/** Ali lahko igralec a da give igralcu b za want. */
export const canSwap = (h, a, b, give, want) => a !== b && has(h, give, a) && has(h, want, b) && !has(h, want, a) && !has(h, give, b);
export function swap(h, a, b, give, want) {
  const put = (who, from, to) => who.map(x => (x === from ? to : x));
  return { ...h, [give]: put(h[give], a, b), [want]: put(h[want], b, a) };
}

/** Leče, ki jih rabi vsaj ena uganka, odprta v tem trenutku. */
export function useful(room, state) {
  const ids = new Set(open(room, state).flatMap(id => puzzleOf(room, id)?.uses || []));
  return state.lenses.filter(l => ids.has(l));
}
/** Kdor za odprte uganke nima nobene uporabne leče, dobi še eno skupno (tisto, ki jo ima najmanj ljudi). Osnovna delitev ostane, kot je. */
export function share(holders, need, players) {
  const out = Object.fromEntries(Object.entries(holders).map(([l, who]) => [l, [...who]]));
  for (const p of need.length ? players : []) {
    if (need.some(l => has(out, l, p))) continue;
    out[[...need].sort((a, b) => out[a].length - out[b].length)[0]].push(p);
  }
  return out;
}
