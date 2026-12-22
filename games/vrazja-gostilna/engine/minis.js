/* VRAŽJA GOSTILNA — engine/minis.js: logika vseh mini iger v eni obliki, ki jo poznajo sodnik (net/mini.js), boti in testi. Brez DOM.
   vzporedna: { rounds, none (rezultat, če ga ni), length(seed, i) ms, clean(x) → veljaven rezultat ali null, bot(seed, i, sedež, spretnost), points(vsi) }
   skupna:    { DT, create(n, seed, zamik s), step(w, spretnosti (null = človek), naključja), rands, input(w, i, x, y) → true | false | null (še ne more),
                alive, remove, done, scores, pack, unpack, mix, ahead } — zadnje štiri so posnetki, interpolacija in napoved lastnega lika */
import { CALLS, EARLY, FAKE_MS, LATE, POURS, POUR_WAIT, OVER, WINDOW, botLevel, botTime, callPoints, callsOf, pourScore, poursOf, timeTo } from './skill.js';
import { DT, aheadTray, createTray, mixTray, packTray, removeMug, shove, stepTray, trayBots, trayDone, trayRands, trayScores, unpackTray } from './tray.js';

/** Hitreje od tega človek ne odreagira: velja kot prezgodaj. */
export const FASTEST = 80;
const number = x => (typeof x === 'number' && Number.isFinite(x) ? x : null);

export const LOGIC = {
  zdravje: {
    kind: 'vzporedna', rounds: CALLS, none: LATE,
    length: (seed, i) => { const c = callsOf(seed)[i]; return c.fakes.reduce((t, f) => t + f.wait + FAKE_MS, c.wait) + WINDOW; },
    clean: x => (number(x) == null ? null : x < FASTEST ? EARLY : x > WINDOW ? LATE : Math.round(x)),
    bot: (seed, i, id, skill) => Math.round(botTime(seed, i, id, skill, callsOf(seed)[i])),
    points: callPoints,
  },
  pivo: {
    kind: 'vzporedna', rounds: POURS, none: 0,
    length: (seed, i) => POUR_WAIT + timeTo(poursOf(seed)[i], OVER) * 1000,
    clean: x => (number(x) == null ? null : Math.round(Math.max(0, Math.min(OVER, x)) * 10000) / 10000),
    bot: (seed, i, id, skill) => Math.round(Math.min(OVER, botLevel(seed, i, id, skill, poursOf(seed)[i])) * 10000) / 10000,
    points: (all, seed, i) => { const p = poursOf(seed)[i]; return all.map(v => pourScore(p, v)); },
  },
  pladenj: {
    kind: 'skupna', DT, create: createTray, step: (w, skills, rands) => { trayBots(w, skills, rands); stepTray(w); }, rands: trayRands,
    input: (w, i, x, y) => (w.mugs[i].alive && w.mugs[i].cool > 0 ? null : shove(w, i, x, y)),
    alive: (w, i) => w.mugs[i].alive, remove: removeMug, done: trayDone, scores: trayScores,
    pack: packTray, unpack: unpackTray, mix: mixTray, ahead: aheadTray,
  },
};
/** Točke kroga; null (izpadel) šteje kot brez rezultata. */
export const roundPoints = (id, seed, i, all) => LOGIC[id].points(all.map(v => v ?? LOGIC[id].none), seed, i);
/** Seštevek točk odigranih krogov (res = rezultati vseh po krogih). */
export const tally = (id, seed, res, n) => res.reduce((sum, all, i) => roundPoints(id, seed, i, all).map((p, j) => sum[j] + p), Array(n).fill(0));
