/* VRAŽJA GOSTILNA — engine/minis.js: logika vseh mini iger v eni obliki, ki jo poznajo sodnik (net/mini.js), boti in testi. Brez DOM.
   vse:       { kind, min (najmanj igralcev, privzeto 2), sides ('ekipi' | 'sam', sicer vsak zase) }
   vzporedna: { rounds, none (rezultat, če ga ni), length(seed, i) ms, reveal (izid kroga v ms, privzeto LIVE.reveal), clean(x, n, i) → veljaven rezultat ali null,
                bot(seed, i, sedež, spretnost, n), points(vsi, seed, i, { sides, gone(j) = izpadel }) }
   skupna:    { DT, create(n, seed, zamik s, strani), step(w, spretnosti (null = človek), naključja), rands, input(w, i, x, y) → true | false | null (še ne more),
                bodies(w) → liki po sedežih (vsak ima x in y; lastnega nadomesti napoved), ready(lik) → ali lahko dobi nov vnos, alive, remove, done, scores,
                event(e) → [vrsta, …] za posnetek ali null (se ne pošlje), readEvent([vrsta, …]) → dogodek,
                pack, unpack(d, t, { seed, sides }), mix, ahead } — zadnje štiri so posnetki, interpolacija in napoved lastnega lika */
import { CALLS, EARLY, FAKE_MS, LATE, POURS, POUR_WAIT, OVER, WINDOW, botLevel, botTime, callPoints, callsOf, pourScore, poursOf, timeTo } from './skill.js';
import { DT, aheadTray, createTray, mixTray, packTray, removeMug, shove, stepTray, trayBots, trayDone, trayRands, trayScores, unpackTray } from './tray.js';
import { GRABS, GRAB_MS, GRAB_REVEAL, botGrab, grabPoints, mugsFor } from './vrc.js';
import { BEATS, PULLS, beatsOf, botPull, pullPoints } from './klop.js';
import * as misi from './misi.js';
import { FOOD, LENGTHS, ORDERS, TAP, botOrder, orderPoints, sceneTime, typeTime } from './narocilo.js';
import { COUNT_TIME, DOORS, MOST, botCount, countPoints, visitsOf } from './vrata.js';
import * as cekin from './cekin.js';
import { NIGHTS, SHOW, SHUT, STAYED, botNight, nightOf, nightPoints } from './runda.js';
import * as zamasek from './zamasek.js';
import * as sodi from './sodi.js';
import { LIVE, sceneEnd, TV_WAIT } from './tempo.js';

/** Hitreje od tega človek ne odreagira: velja kot prezgodaj. */
export const FASTEST = 80;
const r3 = v => Math.round(v * 1000) / 1000;
const number = x => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/** Odgovor po prizoru: [ms, …števila od 0 do top], največ most števil; prehiter ali neveljaven → null. */
const reply = (x, most, top, limit) => (Array.isArray(x) && x.length >= 1 && x.length <= most + 1 && x.every(Number.isFinite) && x.slice(1).every(v => Number.isInteger(v) && v >= 0 && v <= top)
  && (x.length === 1 || x[0] >= FASTEST + (x.length - 2) * TAP) ? [Math.min(limit, Math.max(0, Math.round(x[0]))), ...x.slice(1)] : null);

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
    bodies: w => w.mugs, ready: m => m.cool <= 0,
    event: e => (e.type === 'fall' ? [e.type, e.id] : e.power > 0.15 ? [e.type, r3(e.x), r3(e.y), r3(e.power)] : null),
    readEvent: ([type, a, b, c]) => (type === 'fall' ? { type, id: a } : { type, x: a, y: b, power: c }),
    alive: (w, i) => w.mugs[i].alive, remove: removeMug, done: trayDone, scores: trayScores,
    pack: packTray, unpack: unpackTray, mix: mixTray, ahead: aheadTray,
  },
  vrc: {
    kind: 'vzporedna', rounds: GRABS, none: 0, reveal: GRAB_REVEAL,
    length: () => GRAB_MS,
    clean: (x, n = 8) => (Number.isInteger(x) && x >= 0 && x <= mugsFor(n) ? x : null),       // 0 = čas je potekel brez izbire
    bot: botGrab,
    points: (all, seed, i) => grabPoints(all, i),
  },
  klop: {
    kind: 'vzporedna', min: 4, sides: 'ekipi', rounds: PULLS, none: 0,
    length: (seed, i) => { const b = beatsOf(seed, i); return b.at[BEATS - 1] + b.gap / 2; },
    clean: x => (number(x) == null ? null : Math.round(Math.max(0, Math.min(100, x)) * 10) / 10),
    bot: botPull,
    points: (all, seed, i, { sides, gone }) => pullPoints(all, sides, gone),
  },
  misi: {
    kind: 'skupna', min: 3, sides: 'sam', DT: misi.DT, create: misi.createMisi, step: (w, skills, rands) => { misi.misiBots(w, skills, rands); misi.stepMisi(w); }, rands: misi.misiRands,
    input: misi.pounce, bodies: w => w.figs, ready: b => b.cool <= 0,
    event: e => (e.type === 'skok' ? null : [e.type, e.id, r3(e.x), r3(e.y)]), readEvent: ([type, id, x, y]) => ({ type, id, x, y }),
    alive: (w, i) => w.figs[i].alive, remove: misi.removeFig, done: misi.misiDone, scores: misi.misiScores,
    pack: misi.packMisi, unpack: misi.unpackMisi, mix: misi.mixMisi, ahead: misi.aheadMisi,
  },
  narocilo: {
    kind: 'vzporedna', rounds: ORDERS, none: [0], reveal: 1500,
    length: (seed, i) => sceneEnd(sceneTime(i), TV_WAIT, true) + typeTime(i),
    clean: (x, n, i) => reply(x, LENGTHS[i], FOOD.length - 1, typeTime(i)),
    bot: botOrder, points: orderPoints,
  },
  vrata: {
    kind: 'vzporedna', rounds: DOORS, none: [0],
    length: (seed, i) => sceneEnd(visitsOf(seed, i).time, TV_WAIT, true) + COUNT_TIME,
    clean: x => reply(x, 1, MOST, COUNT_TIME),
    bot: botCount, points: countPoints,
  },
  cekin: {
    kind: 'skupna', DT: cekin.DT, create: cekin.createCekin, step: (w, skills, rands) => { cekin.cekinBots(w, skills, rands); cekin.stepCekin(w); }, rands: cekin.cekinRands,
    input: cekin.toss, bodies: cekin.now, ready: c => c.cool <= 0,
    event: e => [e.type, Math.min(9, Math.round(e.power * 4))], readEvent: ([type, p]) => ({ type, power: p / 4 }),
    alive: (w, i) => cekin.now(w)[i].alive, remove: cekin.removeCoin, done: cekin.cekinDone, scores: cekin.cekinScores,
    pack: cekin.packCekin, unpack: cekin.unpackCekin, mix: cekin.mixCekin, ahead: cekin.aheadCekin,
  },
  runda: {
    kind: 'vzporedna', rounds: NIGHTS, none: STAYED, reveal: SHOW,
    length: (seed, i) => nightOf(seed, i).slam + SHUT,
    clean: x => (number(x) == null ? null : x < 0 ? STAYED : Math.round(x)),             // prepozen odhod točkovanje šteje kot »ostal«
    bot: botNight, points: nightPoints,
  },
  zamasek: {
    kind: 'skupna', min: 4, sides: 'ekipi', DT: zamasek.DT, create: zamasek.createZamasek, step: (w, skills, rands) => { zamasek.zamasekBots(w, skills, rands); zamasek.stepZamasek(w); }, rands: zamasek.zamasekRands,
    input: zamasek.kick, bodies: w => w.mugs, ready: m => m.cool <= 0,
    event: e => (e.type === 'gol' ? [e.type, e.side] : e.type === 'trk' ? [e.type, Math.min(9, Math.round(e.power * 4))] : null), readEvent: ([type, a]) => (type === 'gol' ? { type, side: a } : { type, power: a / 4 }),
    alive: (w, i) => w.mugs[i].alive, remove: zamasek.removeKicker, done: zamasek.zamasekDone, scores: zamasek.zamasekScores,
    pack: zamasek.packZamasek, unpack: zamasek.unpackZamasek, mix: zamasek.mixZamasek, ahead: zamasek.aheadZamasek,
  },
  sodi: {
    kind: 'skupna', min: 3, sides: 'sam', DT: sodi.DT, create: sodi.createSodi, step: (w, skills, rands) => { sodi.sodiBots(w, skills, rands); sodi.stepSodi(w); }, rands: sodi.sodiRands,
    input: sodi.pull, bodies: w => w.figs, ready: b => b.cool <= 0,
    event: e => (e.type === 'sod' ? [e.type, e.id] : [e.type, e.id, r3(e.x), r3(e.y)]), readEvent: ([type, id, x, y]) => ({ type, id, x, y }),
    alive: (w, i) => w.figs[i].alive, remove: sodi.removeSodi, done: sodi.sodiDone, scores: sodi.sodiScores,
    pack: sodi.packSodi, unpack: sodi.unpackSodi, mix: sodi.mixSodi, ahead: sodi.aheadSodi,
  },
};
/** Igre, ki jih lahko igra n igralcev. */
export const minisFor = n => Object.keys(LOGIC).filter(id => n >= (LOGIC[id].min || 2));
/** Koliko časa se kaže izid kroga (ms). */
export const revealOf = id => LOGIC[id].reveal || LIVE.reveal;
/** Točke kroga; null (izpadel) šteje kot brez rezultata. */
export const roundPoints = (id, seed, i, all, sides = null) => LOGIC[id].points(all.map(v => v ?? LOGIC[id].none), seed, i, { sides, gone: j => all[j] == null });
/** Seštevek točk (decimalke ostanejo na eno mesto) odigranih krogov (res = rezultati vseh po krogih). */
export const tally = (id, seed, res, n, sides = null) => res.reduce((sum, all, i) => roundPoints(id, seed, i, all, sides).map((p, j) => Math.round((sum[j] + p) * 10) / 10), Array(n).fill(0));
