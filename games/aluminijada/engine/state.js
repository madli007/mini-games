/* ALUMINIJADA — state.js: začetek tekme, posnetek stanja in nadaljevanje iz njega.
   Stanje je čist JSON. Maska terena (s.T) in karta (s.karta) sta skriti lastnosti: v posnetek ne gresta, attach ju sestavi znova. */
import { B } from '../data/balance.js';
import { WEAPONS } from '../data/weapons.js';
import { build } from './terrain.js';
import { free } from './unit.js';
import { seedOf, shuffle } from './rng.js';
import { startTurn } from './turn.js';

/** Stanju doda masko in karto. T podaj samo, če je maska že sestavljena. */
export function attach(s, map, T = build(map, s.ops)) {
  Object.defineProperty(s, 'T', { value: T, enumerable: false, writable: true, configurable: true });
  Object.defineProperty(s, 'karta', { value: map, enumerable: false, writable: true, configurable: true });
  return s;
}
/** Neodvisna kopija (boti, ponovitev); teren kopira, ne gradi. */
export function clone(s) {
  return attach(JSON.parse(JSON.stringify(s)), s.karta, { W: s.T.W, H: s.T.H, m: s.T.m.slice(), dirty: [] });
}

/**
 * @param {object} map karta iz data/maps
 * @param {{seed?:string|number, teams:{obrat:string, imena:string[]}[], units?:number, hp?:number, tTurn?:number}} o
 */
export function createGame(map, { seed = 1, teams, units = 3, hp = B.hp, tTurn = B.tTurn }) {
  const s = {
    v: 1, map: map.id, t: 0, rng: seedOf(seed), cfg: { hp, tTurn, units },
    W: map.W, H: map.H, water: map.voda, wind: 0,
    turn: 0, round: 1, stage: 'priprava', clock: 0, order: [], cur: -1, active: -1, salvo: 0, keys: 0, winner: null,
    teams: [], units: [], shots: [], ops: [],
  };
  attach(s, map);
  if (teams.length * units > map.mesta.length) throw new Error(`Karta ${map.id} ima samo ${map.mesta.length} mest`);
  const spots = shuffle(s, map.mesta);
  teams.forEach((t, i) => s.teams.push({ id: i, obrat: t.obrat, next: 0, w: WEAPONS[0].id, fuse: 3, p: 60, ammo: Object.fromEntries(WEAPONS.map(w => [w.id, w.ammo])) }));
  for (let n = 0; n < units; n++) for (const t of s.teams) {
    const [x, y0] = spots.pop();
    let y = y0;
    while (y < s.H && free(s.T, x, y + 1)) y++;
    const dir = x < s.W / 2 ? 1 : -1;
    s.units.push({ id: s.units.length, team: t.id, n, name: teams[t.id].imena?.[n] || 'Kovinar ' + (n + 1), x, y, vx: 0, vy: 0, dir, a: dir > 0 ? 114 : 398, hp, dmg: 0, m: 'tla', from: y, j: 0, skok: 0, climb: 0, turn: 0, hooks: 0, rope: null, px: 0, py: 0, out: null });
  }
  s.order = shuffle(s, s.teams.map(t => t.id));
  startTurn(s, []);
  return s;
}
