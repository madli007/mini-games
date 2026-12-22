/* VRAŽJA GOSTILNA — engine/auto.js: samodejne mini igre in cela partija z boti (testi, simulacija, preizkus). Brez DOM. */
import { rng } from '../../../shared/util.js';
import { act, createGame, current, placesOf } from './game.js';
import { pickSides } from './sides.js';
import { GUESTS, NEUTRAL, choose } from './bots.js';
import { LOGIC, tally } from './minis.js';

/** Skupna igra, v kateri igrajo sami boti; vrne končni svet. */
export function autoWorld(id, seed, skills, sides = null) {
  const L = LOGIC[id], w = L.create(skills.length, seed, 0, sides), rands = L.rands(seed, skills.length);
  while (!L.done(w)) L.step(w, skills, rands);
  return w;
}
export const autoTray = (seed, skills) => autoWorld('pladenj', seed, skills);
/** Strani, kadar jih ne določi partija (vaja, testi): vsi imajo enako premoženje, odloči seme. */
export const freeSides = (id, seed, n) => pickSides(LOGIC[id].sides, Array(n).fill(0), rng(`${seed}:strani`));
/** Točke mini igre, kot jih dosežejo boti z danimi spretnostmi. */
export function autoScores(id, seed, skills, sides = freeSides(id, seed, skills.length)) {
  const L = LOGIC[id], n = skills.length;
  if (L.kind === 'skupna') return L.scores(autoWorld(id, seed, skills, sides));
  return tally(id, seed, Array.from({ length: L.rounds }, (_, i) => skills.map((k, j) => L.bot(seed, i, j, k, n))), n, sides);
}
/** Seme mini igre v trenutnem krogu. */
export const miniSeed = s => `${s.seed}:mini:${s.round}`;

/** Cela partija. places(s, rand) lahko nadomesti mini igre, check(s) se kliče po vsaki akciji. V dnevniku so tudi akcije (type '@'). */
export function autoGame({ players = GUESTS.slice(0, 4), check, places, ...opt } = {}) {
  const rand = rng('bot:' + opt.seed), log = [];
  let s = createGame({ players, ...opt });
  for (let guard = 0; s.phase !== 'end'; guard++) {
    if (guard > 4000) throw new Error('partija se ne konča');
    const mini = s.phase === 'mini', who = mini || s.phase === 'rule' ? -1 : current(s);
    const a = mini
      ? { type: 'mini', places: places?.(s, rand) || placesOf(autoScores(s.minis[s.round - 1], miniSeed(s), s.players.map(p => (p.bot || NEUTRAL).skill), s.sides)) }
      : who < 0 ? { type: 'next' } : choose(s, who, rand);
    log.push({ type: '@', phase: s.phase, player: who, a, mini: s.minis[s.round - 1], round: s.round, sides: s.sides });
    const r = act(s, a);
    log.push(...r.events);
    s = r.state;
    check?.(s);
  }
  return { s, log };
}
