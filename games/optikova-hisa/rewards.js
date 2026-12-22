/* OPTIKOVA HIŠA — rewards.js: XP, oddaja igre, lestvica dnevne sobe, dogodki nalog in dosežki: čista tabela pravil in tanek klic huba (vsaka oddaja natanko enkrat).
   Kličeta ga samo game.js in njegov zapis rešitve, nikoli prikaz. Dokler igra v games.json ni "live", ne odda ničesar. */
import { CAMPAIGN, ROOMS, isMixed } from './rooms/index.js';
import { isWhole } from './rooms/shards.js';
import { dayNumber } from './daily/index.js';

const GAME = 'optikova-hisa', KEY = `${GAME}:nagrade`, KEEP = 30;
export const BIG = ['jedilnica', 'arhiv', 'soba12'];
export const XP = { room: 60, big: 90, again: 10, mixed: 40, daily: 50 };
export const FULL_CREW = 4;

/**
 * Kaj odda ta naprava za rešeno sobo; null = nič (vaja, obisk, ponovljena izbira, preizkusna soba, gledalec ali TV).
 * o: { mode, state, rooms (napredek PRED to rešitvijo), players (sedeži ob koncu; 0 = ne igram), daily: { day, ms, hints } }
 * Vrne korake [ime klica huba, …argumenti]; vsak se izvede enkrat.
 */
export function rewardOf({ mode, state, rooms = {}, players = 1, daily = null }) {
  const room = ROOMS[state.room];
  if (!room || room.test || players < 1) return null;
  if (mode === 'dnevna') {
    if (!daily || !room.daily) return null;
    const seconds = Math.max(1, Math.round(daily.ms / 1000));
    return [
      ['awardXp', XP.daily, 'dnevna soba'],
      ['reportGame', { won: true, players: 1, score: seconds, daily: true }],
      ['submitScore', seconds, { seed: daily.day, meta: { hints: daily.hints, soba: state.room } }],
      ['reportEvent', `${GAME}:dnevna-namigi`, daily.hints],
    ];
  }
  if (mode !== 'igra' || room.daily) return null;
  const mixed = isMixed(state), xp = mixed ? XP.mixed : rooms[state.room] ? XP.again : BIG.includes(state.room) ? XP.big : XP.room, out = [
    ['awardXp', xp, mixed ? 'premešana soba' : 'soba'],
    ['reportGame', { won: true, players }],
  ];
  if (mixed) out.push(['reportEvent', `${GAME}:premesana`]);
  if (players > 1) out.push(['reportEvent', `${GAME}:skupaj`], ['unlock', 'skupaj']);
  if (players >= FULL_CREW) out.push(['unlock', 'cetverica']);
  return out;
}

/** Najdaljši niz zaporednih dni med zapisanimi. */
export function longestStreak(last) {
  let best = 0, n = 0, prev = null;
  for (const d of Object.keys(last).map(dayNumber).sort((a, b) => a - b)) { n = d - 1 === prev ? n + 1 : 1; prev = d; best = Math.max(best, n); }
  return best;
}
/** Ključ dosežka → ali sledi iz shranjenega napredka (tudi tistega izpred objave); »skupaj« in »četverica« iz njega nista razvidna. */
export function marks({ rooms, mixed, shards, ends }, { last }) {
  const all = list => list.every(id => rooms[id]), three = list => list.every(id => rooms[id]?.stars === 3), ids = CAMPAIGN.map(r => r.id), days = Object.values(last), mix = Object.values(mixed);
  return {
    'prva-soba': ids.some(id => rooms[id]), 'poglavje-1': all(ids.slice(0, 4)), 'poglavje-2': all(ids.slice(4, 8)), 'poglavje-3': all(ids.slice(8)), kampanja: all(ids),
    'velike-zvezde': three(BIG), 'vse-zvezde': three(ids), 'prva-dnevna': days.length > 0, 'dnevna-sam': days.some(r => r.hints === 0), 'teden-dnevnih': longestStreak(last) >= 7,
    premesana: mix.length > 0, 'premesana-sam': mix.some(r => r.stars === 3), 'peta-leca': isWhole(shards), 'vse-poti': (ROOMS.soba12.exit.choice || []).every(c => ends.includes(c.id)),
  };
}
export const earned = (progress, daily) => Object.entries(marks(progress, daily)).filter(([, yes]) => yes).map(([key]) => key);

/** Ključ igre: v družbi gid, sam soba:seme:rev, dnevna po dnevu. */
export const keyOf = ({ gid = null, state, rev = 0, daily = null }) => (daily ? `dnevna:${daily.day}` : gid ? `skupaj:${gid}` : `${state.room}:${state.seed}:${rev}`);

/**
 * Oddaja: koraki gredo najprej v sessionStorage, vsak se odčrta tik pred klicem, zato osvežitev ne podvoji ničesar in neoddano nadaljuje.
 * store: { load(ključ, privzeto, 'session'), save(ključ, vrednost, 'session') } · live(): igra je v registru "live"
 */
export function createRewards({ hub, store, live }) {
  const read = () => { const v = store.load(KEY, null, 'session'); return Array.isArray(v) ? v.filter(x => x && typeof x.key === 'string' && Array.isArray(x.todo)) : []; };
  const write = v => store.save(KEY, v.slice(-KEEP), 'session');
  const on = () => live() && !hub.device;
  let line = Promise.resolve(), known = null;
  /** Zadnji neoddani koraki, po vrsti. */
  async function drain() {
    for (;;) {
      const all = read(), job = all.find(x => x.todo.length);
      if (!job) return;
      const [name, ...args] = job.todo.shift();
      write(all);
      if (['awardXp', 'reportGame', 'submitScore', 'reportEvent', 'unlock'].includes(name)) try { await hub[name](...args); } catch (e) { console.warn(`${name}:`, e); }
    }
  }
  const queue = f => { line = line.then(async () => { if (on()) await f(); }).catch(e => console.warn('nagrade:', e)); return line; };
  return {
    /** Ko je vse oddano. */
    idle: () => line,
    /** Enkrat na ključ; o = argumenti rewardOf in keyOf. Zapiše takoj, da osvežitev med odhodnim prizorom nagrade ne izgubi. */
    give(o) {
      const todo = rewardOf(o), key = keyOf(o);
      if (!todo || !on() || read().some(x => x.key === key)) return line;
      write([...read(), { key, todo }]);
      return queue(drain);
    },
    /** Dosežki iz napredka; ob zagonu tudi preostanek prekinjene oddaje. */
    check(progress, daily) {
      return queue(async () => {
        await drain();
        known ||= new Set((await hub.getAchievements()).map(a => a.key));
        for (const key of earned(progress, daily)) if (!known.has(key)) { known.add(key); await hub.unlock(key); }
      });
    },
  };
}
