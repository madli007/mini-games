/* Optikova hiša (prototip) — room.js: stanje sobe in dejanja. applyAction(stanje, dejanje) → { state, events }; čas pride v dejanju (at, ms). */
import { STEPS, WHEEL, rowCode, vary } from './puzzles.js';
import { rngFrom, rint } from '../../../games/arkana/engine/rng.js';

export const PAUSE_MS = 5000, MAX_FAILS = 3;

export function makeRoom(seed) {
  const data = vary(seed), r = rngFrom(`zacetek:${seed}`);
  const codes = data.chart.rows.map((row, i) => rowCode(row, data.chart.nums[i]));
  let wheels;
  do wheels = [0, 1, 2, 3].map(() => rint(r, WHEEL)); while (codes.includes(wheels.map(i => data.chart.wheel[i]).join('')));
  return {
    v: 1, seed, data,
    drawer: { wheels, open: false },
    clock: { time: data.clock.stopped, open: false },
    safe: { input: [], open: false },
    door: { unlocked: false, open: false },
    crank: 'predal', key: 'sef',                       // kje je predmet: predal/sef → inv → ura/vrata
    fails: { predal: 0, ura: 0, sef: 0 }, until: { predal: 0, ura: 0, sef: 0 },
    hints: { predal: 0, ura: 0, sef: 0, vrata: 0 },
  };
}

/** Uganka, ki je na vrsti. */
export const stage = s => (!s.drawer.open ? 'predal' : !s.clock.open ? 'ura' : !s.safe.open ? 'sef' : !s.door.open ? 'vrata' : 'konec');
export const inventory = s => [s.crank === 'inv' && 'rocica', s.key === 'inv' && 'kljuc'].filter(Boolean);
export const safeCode = ({ safe: { animals, hot, bell, pics } }) => pics.map(a => animals.indexOf(a)).filter(k => hot.includes(k) && k !== bell);

const DO = {
  /** Kolesce i za d mest. */
  wheel(s, { i, d }, ev) {
    if (s.drawer.open || !(i >= 0 && i < 4)) return;
    s.drawer.wheels[i] = (((s.drawer.wheels[i] + d) % WHEEL) + WHEEL) % WHEEL;
    ev.push({ t: 'wheel', i });
  },
  pull(s, { at }, ev) {
    if (s.drawer.open || paused(s, 'predal', at, ev)) return;
    const { wheel, rows, nums, hotRow } = s.data.chart;
    const right = s.drawer.wheels.map(i => wheel[i]).join('') === rowCode(rows[hotRow], nums[hotRow]);
    if (attempt(s, 'predal', right, at, ev)) s.drawer.open = true;
  },
  takeCrank(s, a, ev) {
    if (!s.drawer.open || s.crank !== 'predal') return;
    s.crank = 'inv'; ev.push({ t: 'take', item: 'rocica' });
  },
  insertCrank(s, a, ev) {
    if (s.crank === 'ura') return;
    if (s.crank !== 'inv') { ev.push({ t: 'missing', item: 'rocica' }); return; }
    s.crank = 'ura'; ev.push({ t: 'use', item: 'rocica' });
  },
  setTime(s, { time }, ev) {
    if (s.clock.open) return;
    if (s.crank !== 'ura') { ev.push({ t: 'missing', item: 'rocica' }); return; }
    if (!Number.isInteger(time)) return;
    const t = ((time % STEPS) + STEPS) % STEPS;
    if (t !== s.clock.time) { s.clock.time = t; ev.push({ t: 'time', time: t }); }
  },
  start(s, { at }, ev) {
    if (s.clock.open) return;
    if (s.crank !== 'ura') { ev.push({ t: 'missing', item: 'rocica' }); return; }
    if (paused(s, 'ura', at, ev)) return;
    const { times, wire } = s.data.clock;
    if (attempt(s, 'ura', s.clock.time === times[wire], at, ev)) s.clock.open = true;
  },
  key(s, { k, at }, ev) {
    if (!s.clock.open || s.safe.open || !(k >= 0 && k < 9) || paused(s, 'sef', at, ev)) return;
    ev.push({ t: 'key', k });
    if (k === s.data.safe.bell) { s.safe.input = []; ev.push({ t: 'bell', k }); return; }
    s.safe.input.push(k);
    if (s.safe.input.length < 4) return;
    const right = s.safe.input.join() === safeCode(s.data).join();
    s.safe.input = [];
    if (attempt(s, 'sef', right, at, ev)) s.safe.open = true;
  },
  takeKey(s, a, ev) {
    if (!s.safe.open || s.key !== 'sef') return;
    s.key = 'inv'; ev.push({ t: 'take', item: 'kljuc' });
  },
  unlock(s, a, ev) {
    if (s.door.unlocked) return;
    if (s.key !== 'inv') { ev.push({ t: 'missing', item: 'kljuc' }); return; }
    s.key = 'vrata'; s.door.unlocked = true; ev.push({ t: 'use', item: 'kljuc' });
  },
  openDoor(s, a, ev) {
    if (!s.door.unlocked || s.door.open) return;
    s.door.open = true; ev.push({ t: 'end' });
  },
  hint(s, a, ev) {
    const id = stage(s);
    if (id === 'konec' || s.hints[id] >= 3) return;
    ev.push({ t: 'hint', id, level: ++s.hints[id] });
  },
};

function paused(s, id, at, ev) {
  if (!(at < s.until[id])) return false;
  ev.push({ t: 'paused', id, left: s.until[id] - at });
  return true;
}
function attempt(s, id, right, at, ev) {
  if (right) { s.fails[id] = 0; ev.push({ t: 'solved', id }); return true; }
  const n = ++s.fails[id];
  ev.push({ t: 'wrong', id, n });
  if (n >= MAX_FAILS) { s.fails[id] = 0; s.until[id] = at + PAUSE_MS; ev.push({ t: 'pause', id, ms: PAUSE_MS }); }
  return false;
}

export function applyAction(state, action) {
  const s = JSON.parse(JSON.stringify(state)), events = [];
  if (Object.hasOwn(DO, action.t)) DO[action.t](s, action, events);
  return { state: s, events };
}
