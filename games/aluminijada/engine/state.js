/* ALUMINIJADA — state.js: začetek tekme, posnetek stanja in nadaljevanje iz njega.
   Stanje je čist JSON. Maska terena (s.T) in karta (s.karta) sta skriti lastnosti: v posnetek ne gresta, attach ju sestavi znova. */
import { B } from '../data/balance.js';
import { WEAPONS } from '../data/weapons.js';
import { build, skrij } from './terrain.js';
import { addItem } from './items.js';
import { itemSpots, unitSpots } from './spots.js';
import { seedOf, shuffle } from './rng.js';
import { privzetoOrozje, startTurn } from './turn.js';
import { novaEnota } from './unit.js';
import { postaviMisijo } from './misija.js';

/** Stanju doda masko in karto. T podaj samo, če je maska že sestavljena. */
export function attach(s, map, T = build(map, s.ops)) {
  skrij(s, 'T', T); skrij(s, 'karta', map);
  return s;
}
/** Neodvisna kopija (boti, ponovitev); teren kopira, ne gradi. */
export function clone(s) {
  const q = attach(JSON.parse(JSON.stringify(s)), s.karta, { W: s.T.W, H: s.T.H, m: s.T.m.slice(), dirty: [] });
  if (s.prej) skrij(q, 'prej', s.prej);                // maska za Ctrl+Z se ne spreminja, zato je skupna
  return q;
}

const unitName = (imena, n) => (imena?.length ? imena[n % imena.length] + (n >= imena.length ? ' ' + 'I'.repeat(Math.floor(n / imena.length) + 1) : '') : 'Kovinar ' + (n + 1));
export const MAX_UNITS = 20;
/** Koliko kovinarjev dobi vsaka ekipa: manjša stran jih dobi več, da je skupno število po straneh enako. strani = stran vsake ekipe. */
export function unitCounts(strani, units) {
  const size = new Map(); for (const q of strani) size.set(q, (size.get(q) || 0) + 1);
  const big = Math.max(...size.values()), top = big * units, k = size.size, seen = new Map();
  // če bi izravnava presegla največje skupno število, si manjše strani razdelijo, kar ostane
  const small = top * k > MAX_UNITS && k > 1 ? Math.min(top, Math.floor((MAX_UNITS - top) / (k - 1))) : top;
  return strani.map(q => { const n = size.get(q), g = n === big ? top : Math.max(n, small), i = seen.get(q) || 0; seen.set(q, i + 1); return Math.floor(g / n) + (i < g % n ? 1 : 0); });
}

/**
 * @param {object} map karta iz data/maps
 * @param {{seed?:string|number, teams:{obrat:string, imena:string[], ime?:string, stran?:number}[], units?:number, hp?:number, tTurn?:number,
 *   zaboji?:number, mine?:number, voda?:number, vadba?:boolean, misija?:object}} o  zaboji = možnost v %, mine = večkratnik števila min in sodov s karte, voda = krog, po katerem se dviga (0 nikoli),
 *   misija = zapis iz data/kampanja: enote, zaloga in predmeti so natanko iz njega (teams[0] je igralec, ostali po vrsti misija.drugi)
 */
export function createGame(map, { seed = 1, teams, units = 3, hp = B.hp, tTurn = B.tTurn, zaboji = B.crateP, mine = 1, voda = B.waterFrom, vadba = false, misija = null }) {
  const s = {
    v: 4, map: map.id, t: 0, rng: seedOf(seed), cfg: { hp, tTurn, units, zaboji, voda, vadba },
    W: map.W, H: map.H, water: map.voda, wind: 0,
    turn: 0, round: 1, stage: 'priprava', clock: 0, strani: [], krog: [], cur: -1, active: -1, salvo: 0, keys: 0, winner: null,
    nid: 1, dvig: 0, dog: 0, tdmg: 0, rek: null,
    teams: [], units: [], shots: [], items: [], ops: [], zar: [], zidovi: [], dej: null, kava: 0, caka: 0, okuz: 0,
  };
  if (map.trakovi) s.trak = 0;
  attach(s, map);
  const strani = teams.map((t, i) => t.stran ?? i), zapis = misija && [misija.jaz, ...(misija.drugi || [])];
  teams.forEach((t, i) => s.teams.push({ id: i, obrat: t.obrat, ime: t.ime || '', stran: strani[i], padla: null, st: { dmg: 0, naj: 0, out: 0, self: 0, zab: 0 }, next: 0, w: WEAPONS[0].id, fuse: 3, p: 60, ammo: Object.fromEntries(WEAPONS.map(w => [w.id, zapis ? zapis[i].zaloga?.[w.id] ?? 0 : vadba ? -1 : w.ammo])), ...(zapis?.[i].miruje ? { miruje: 1 } : {}) }));
  if (misija) { postaviMisijo(s, misija, teams); for (const t of s.teams) t.w = privzetoOrozje(s, t); startTurn(s, []); s.misija.st.potez = 1; return s; }
  const counts = unitCounts(strani, units), spots = unitSpots(s, s.T, map, counts.reduce((a, b) => a + b, 0));
  // ekipe so premešane po karti: vsak odsek mest od leve proti desni dobi po enega kovinarja vsake ekipe
  const who = [];
  for (let n = 0; n < Math.max(...counts); n++) who.push(...shuffle(s, s.teams.filter(t => counts[t.id] > n).map(t => [t.id, n])));
  const spot = new Map(who.map(([t, n], i) => [t + '/' + n, spots[i]]));
  for (let n = 0; n < Math.max(...counts); n++) for (const t of s.teams) {
    if (n >= counts[t.id]) continue;
    const [x, y] = spot.get(t.id + '/' + n);
    const dir = x < s.W / 2 ? 1 : -1;
    s.units.push(novaEnota({ id: s.units.length, team: t.id, n, name: unitName(teams[t.id].imena, n), x, y, dir, hp }));
  }
  const at = s.units.map(u => [u.x, u.y]), nm = Math.round((map.mine || 0) * mine), list = itemSpots(s, s.T, map, nm + Math.round((map.sodi || 0) * mine), [...at, ...(map.zacetni || []).map(q => [q.x, q.y])]);
  list.forEach(([x, y], i) => addItem(s, i < nm ? 'mina' : 'sod', x, y, { mir: 1 }));
  for (const { k, x, y, ...o } of map.zacetni || []) addItem(s, k, x, y, { mir: 1, ...o });       // predmeti s karte (Menza): brez naključja, zato karte brez polja ostanejo iste
  s.strani = shuffle(s, [...new Set(strani)]).map(id => ({ id, i: 0, ekipe: shuffle(s, s.teams.filter(t => t.stran === id).map(t => t.id)) }));
  startTurn(s, []);
  return s;
}
