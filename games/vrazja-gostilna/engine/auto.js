/* VRAŽJA GOSTILNA — engine/auto.js: samodejne mini igre in cela partija z boti (testi, simulacija, preizkus). Brez DOM. */
import { rng } from '../../../shared/util.js';
import { act, createGame, current, placesOf } from './game.js';
import { GUESTS, NEUTRAL, choose } from './bots.js';
import { callPoints, callsOf, levels, pourScore, poursOf, times } from './skill.js';
import { createTray, stepTray, trayBots, trayDone, trayRands, trayScores } from './tray.js';

const total = (n, rounds) => rounds.reduce((sum, pts) => sum.map((v, j) => v + pts[j]), Array(n).fill(0));

/** Pladenj, na katerem igrajo sami boti; vrne končni svet. */
export function autoTray(seed, skills) {
  const w = createTray(skills.length, seed), rands = trayRands(seed, skills.length);
  while (!trayDone(w)) { trayBots(w, skills, rands); stepTray(w); }
  return w;
}
/** Točke mini igre, kot jih dosežejo boti z danimi spretnostmi. */
export function autoScores(id, seed, skills) {
  if (id === 'pladenj') return trayScores(autoTray(seed, skills));
  if (id === 'pivo') return total(skills.length, poursOf(seed).map((p, i) => levels(seed, i, p, skills, -1).map(v => pourScore(p, v))));
  return total(skills.length, callsOf(seed).map((c, i) => callPoints(times(seed, i, c, skills, -1))));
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
      ? { type: 'mini', places: places?.(s, rand) || placesOf(autoScores(s.minis[s.round - 1], miniSeed(s), s.players.map(p => (p.bot || NEUTRAL).skill))) }
      : who < 0 ? { type: 'next' } : choose(s, who, rand);
    log.push({ type: '@', phase: s.phase, player: who, a, mini: s.minis[s.round - 1], round: s.round });
    const r = act(s, a);
    log.push(...r.events);
    s = r.state;
    check?.(s);
  }
  return { s, log };
}
