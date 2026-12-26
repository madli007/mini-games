// LANE WARS (prototip) — ai.js: nasprotniki kot generatorji ukazov (napadalec, zbiralec, stolpar) in preprosti boti za meritve.
// AI vidi isto kot igralec: enote, baze, stolpe in dobo nasprotnika, ne pa njegovega zlata, izkušenj ali vrste.
import { RULES as R, UNITS, TOWERS, ERAS, BEATS, BEATEN_BY, G, sec } from './balance.js';
import { check, pressure } from './sim.js';

export const AI_TYPES = {
  napadalec: { name: 'Napadalec', desc: 'Pošilja brez prestanka.', wave: 0, towers: [] },
  zbiralec: { name: 'Zbiralec', desc: 'Zbere val in udari.', wave: 500, towers: [sec(70)] },
  stolpar: { name: 'Stolpar', desc: 'Najprej obramba, nato velik val.', wave: 650, towers: [sec(15), sec(55)] },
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

/** opts: { xp: 'doba' | 'sposobnost' | undefined, only: [razredi po vrsti], noTowers, noEvolve } */
export function createAi(side, type, seed, opts = {}) {
  const rnd = rng(seed * 2 + side + 1), T = AI_TYPES[type];
  const ai = { side, type, plan: null, planAt: 0, next: 1 + Math.floor(rnd() * 20), n: 0, attackAt: 0, casts: 0 };
  const WANT = { pehota: 0.36, strelec: 0.3, oklep: 0.34 };

  function pick(st) {
    const me = st.sides[side], foe = st.sides[1 - side], era = ERAS[me.era];
    if (opts.only) return era.units.find((u) => UNITS[u].cls === opts.only[ai.n % opts.only.length] && !UNITS[u].elite);
    const theirs = shares(foe.units), mine = shares([...me.units, ...me.queue]);
    let best = null, top = -9;
    for (const u of era.units) {
      const d = UNITS[u];
      let v = theirs[BEATS[d.cls]] - 0.8 * theirs[BEATEN_BY[d.cls]] + 0.8 * (WANT[d.cls] - mine[d.cls]) + rnd() * 0.5;
      if (d.cls === 'strelec' && mine.strelec > 0.45) v -= 1;   // strelci brez ovire spredaj padejo
      if (d.elite) v += me.units.length >= 4 ? 0 : -0.6;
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
    const danger = near.length >= 3 && value(near) > value(me.units);

    // Izkušnje: privzeto doba, sposobnost le v stiski; v zadnji dobi samo še sposobnost.
    const worth = era.special === 'olje' ? near.length >= 3 : foe.units.length >= 5;
    const saving = era.next && !opts.noEvolve;
    const cast = !opts.noEvolve || opts.xp ? (!saving || (opts.xp === 'sposobnost' && ai.casts < 2) || (opts.xp !== 'doba' && danger && me.base < me.maxBase * 0.4)) : false;
    if (cast && worth && tryDo({ t: 'special' })) ai.casts++;
    else if (saving && !(opts.xp === 'sposobnost' && ai.casts < 2 && st.t < sec(240))) tryDo({ t: 'evolve' });

    // Stolpi po urniku tipa, napadalec šele, ko mu gori.
    if (!opts.noTowers && pressure(st.t) < 4) {
      const have = me.towers.filter(Boolean).length;
      const slot = have < me.towers.length ? me.towers.indexOf(null) : me.towers.findIndex((w) => w.k !== era.tower);
      const due = T.towers.length > have ? st.t >= T.towers[have] : have === 0 ? danger : type === 'stolpar' && slot >= 0;
      if (due && slot >= 0) {
        if (tryDo({ t: 'tower', slot })) return out;
        if (!danger && me.gold < TOWERS[era.tower].cost * G) return out.concat(stance(st, danger));
      }
    }
    if (!ai.plan || !era.units.includes(ai.plan) || st.t - ai.planAt > sec(8)) { ai.plan = pick(st); ai.planAt = st.t; }
    if (tryDo({ t: 'train', u: ai.plan })) { ai.plan = null; ai.n++; }
    return out.concat(stance(st, danger));
  };

  function stance(st) {
    if (!T.wave) return [];
    const me = st.sides[side], foe = st.sides[1 - side];
    const go = (mode) => (me.stance !== mode && !check(st, { t: 'stance', side, mode }) ? [{ t: 'stance', side, mode }] : []);
    const past = me.units.filter((a) => a.x > R.rally).length;
    if (me.stance === 'naprej') {
      if (pressure(st.t) < 5 && past <= 1 && st.t - ai.attackAt > sec(8)) return go('drzi');
      return [];
    }
    const need = T.wave * (me.era ? 1.6 : 1) * (pressure(st.t) ? 0.7 : 1);
    // Obstreljevanje zbirališča od daleč: čakanje samo izgublja enote.
    const shelled = me.units.length >= 3 && foe.units.some((b) => UNITS[b.u].cls === 'strelec' && b.x > R.length - R.rally - 1000 && b.x < R.length - 3000);
    const full = me.units.length >= R.cap - 2 || pressure(st.t) >= 5;   // pozno v igri ni več česa čakati
    if (value(me.units) >= need || shelled || full) { ai.attackAt = st.t; return go('naprej'); }
    return [];
  }
  return ai;
}
