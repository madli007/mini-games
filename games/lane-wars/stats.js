// LANE WARS — stats.js: števci partije iz dogodkov simulacije (čista logika): moč vojske, najkoristnejša enota, vzroki izgub.
import { UNITS, TPS } from './balance.js';
import { unitOf, ruleOf } from './mods.js';
import { pressure } from './sim.js';

export const clock = (t) => `${Math.floor(t / TPS / 60)}:${String(Math.floor(t / TPS) % 60).padStart(2, '0')}`;

/** Moč vojske na stezi: cena živih enot, utežena s preostalimi HP. */
export const power = (s) => s.units.reduce((n, u) => { const d = unitOf(s, u.u); return n + d.cost * Math.max(0, u.hp) / d.hp; }, 0);

/** Števec za eno stran: sent = poslane enote, causes = zaradi česa so moje padle, worth[u] = cena uničenih enot + škoda bazi. */
export function createTally(side = 0) {
  const sent = {}, causes = {}, worth = {}, types = new Map();
  const plus = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  let built = 0;
  return {
    sent, causes, worth,
    /** Koliko stolpov je stran postavila. */
    get built() { return built; },
    add(evs, st) {
      for (const e of evs) {
        if (e.e === 'spawn' && e.side === side) { plus(sent, e.u, 1); types.set(e.id, e.u); }
        else if (e.e === 'tower' && e.side === side) built++;
        else if (e.e === 'death' && e.side === side) plus(causes, e.by, 1);
        else if (e.e === 'death' && UNITS[e.by]) plus(worth, e.by, unitOf(st.sides[e.side], e.u).cost);
        else if (e.e === 'attack' && e.side === side && !e.to && types.has(e.id)) {
          const u = types.get(e.id); plus(worth, u, Math.floor(unitOf(st.sides[side], u).dmg * (e.charge ? 2 : 1) * (100 + pressure(st.t) * ruleOf(st.sides[side], 'pressureBase')) / 100));
        }
      }
    },
    /** Najkoristnejša enota { u, worth } ali null. */
    best() { const [u, n] = Object.entries(worth).sort((a, b) => b[1] - a[1])[0] || []; return u ? { u, worth: n } : null; },
  };
}
