// LANE WARS (prototip) — ai.js: nasprotniki kot generatorji ukazov (napadalec, zbiralec, stolpar) in preprosti boti za meritve.
// AI vidi isto kot igralec: enote, baze, stolpe in dobo nasprotnika, ne pa njegovega zlata, izkušenj ali vrste.
import { RULES as R, UNITS, TOWERS, ERAS, BEATS, BEATEN_BY, G, sec } from './balance.js';
import { check, pressure } from './sim.js';

// save = koliko zlata zbere, preden pošlje skupino; towers = kdaj želi 1., 2. in 3. stolp
export const AI_TYPES = {
  napadalec: { name: 'Napadalec', desc: 'Pošilja brez prestanka, stolp le v stiski.', save: 0, towers: [] },
  zbiralec: { name: 'Zbiralec', desc: 'Varčuje in pošlje celo skupino.', save: 300, towers: [sec(80)] },
  stolpar: { name: 'Stolpar', desc: 'Najprej stolpi, nato vojska.', save: 0, towers: [sec(15), sec(75), sec(160)] },
};

function rng(seed) {
  let s = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const value = (units) => units.reduce((n, a) => n + UNITS[a.u].cost, 0);
function shares(units) {
  const v = { pehota: 0, strelec: 0, oklep: 0 }, all = value(units) || 1;
  for (const a of units) v[UNITS[a.u].cls] += UNITS[a.u].cost / all;
  return v;
}

/** opts: { only: [razredi po vrsti], noTowers, noEvolve, noSpecial } — za meritve. */
export function createAi(side, type, seed, opts = {}) {
  const rnd = rng(seed * 2 + side + 1), T = AI_TYPES[type];
  const ai = { side, type, plan: null, planAt: 0, next: 1 + Math.floor(rnd() * 20), n: 0, spending: !T.save };
  const WANT = { pehota: 0.34, strelec: 0.36, oklep: 0.3 };

  function pick(st) {
    const me = st.sides[side], foe = st.sides[1 - side], era = ERAS[me.era];
    if (opts.only) return era.units.find((u) => UNITS[u].cls === opts.only[ai.n % opts.only.length] && !UNITS[u].elite);
    const theirs = shares(foe.units), mine = shares([...me.units, ...me.queue]);
    let best = null, top = -9;
    for (const u of era.units) {
      const d = UNITS[u];
      let v = theirs[BEATS[d.cls]] - 0.8 * theirs[BEATEN_BY[d.cls]] + 0.8 * (WANT[d.cls] - mine[d.cls]) + rnd() * 0.5;
      if (d.cls === 'strelec' && mine.strelec > 0.5) v -= 1;     // strelci brez ovire spredaj padejo
      if (d.elite) v += me.units.length >= 3 ? 0 : -0.6;
      if (v > top) { top = v; best = u; }
    }
    return best;
  }

  ai.think = (st) => {
    if (st.t < ai.next || st.over) return [];
    ai.next = st.t + 8 + Math.floor(rnd() * 8);
    const me = st.sides[side], foe = st.sides[1 - side], era = ERAS[me.era], out = [];
    const tryDo = (c) => { c.side = side; if (check(st, c)) return false; out.push(c); return true; };
    const near = foe.units.filter((b) => b.x > R.length - 3500);
    const danger = near.length >= 2 && value(near) > value(me.units);

    if (!opts.noEvolve) tryDo({ t: 'evolve' });
    if (!opts.noSpecial && (era.special === 'olje' ? near.length >= 2 : foe.units.length >= 4)) tryDo({ t: 'special' });

    if (!opts.noTowers && pressure(st.t) < 3) {
      const have = me.towers.filter(Boolean).length;
      const old = type === 'stolpar' ? me.towers.findIndex((w) => w && w.k !== era.tower) : -1;
      const due = T.towers.length > have ? st.t >= T.towers[have] : have === 0 && danger;
      if (due || (old >= 0 && !danger)) {
        const cost = TOWERS[era.tower].cost, slot = me.towers.indexOf(null);
        const c = !due ? { t: 'sell', slot: old } : slot < me.slots ? { t: 'tower', slot } : { t: 'buySlot' };
        if ((c.t !== 'sell' || me.gold >= cost * G) && tryDo(c)) return out;
        if (!danger) return out;                                 // varčuje za stolp
      }
    }
    if (T.save) {
      if (danger || me.gold >= T.save * (me.era ? 1.3 : 1) * G) ai.spending = true;
      else if (me.gold < 60 * G) ai.spending = false;
      if (!ai.spending) return out;
    }
    if (!ai.plan || !era.units.includes(ai.plan) || st.t - ai.planAt > sec(8)) { ai.plan = pick(st); ai.planAt = st.t; }
    if (tryDo({ t: 'train', u: ai.plan })) { ai.plan = null; ai.n++; }
    return out;
  };
  return ai;
}
