// LANE WARS — lane-wars-igralec.mjs: smiseln igralec za meritve ravnovesja (stolpi, nova doba, posebni napad, naložbe, obramba, skupine).
import { UNITS, TOWERS, ERAS, sec } from '../../games/lane-wars/balance.js';
import { unitsOf, banned } from '../../games/lane-wars/mods.js';
import { check } from '../../games/lane-wars/commands.js';
import { value, specialHits, laneView, chooseLane } from '../../games/lane-wars/ai.js';

/* Na več stezah: lane 'izbira' = brani, kjer izgublja, sicer napade najšibkejšo stezo ali gre po zastavo; številka = vedno ista steza. */
/* Smiseln igralec: odloča se 1–2-krat na sekundo, takoj odpre novo dobo, posebni napad hrani za skupino, ima dva stolpa, rudnik in kovačnico,
   pred bazo pošlje, kar ima, sicer zbere skupino. Razlikuje se samo, KAJ pošilja. Pove, ali človek lahko zmaguje samo s pehoto in ali se mu elita splača. */
const CLS = ['pehota', 'strelec', 'oklep'], BEAT = [2, 0, 1];
const pickMix = (me, foe) => {                                 // proti prevladujočemu razredu, a z mešano vojsko
  const sh = (l) => { const v = value(l) || 1; return CLS.map((c) => l.reduce((n, a) => n + (UNITS[a.u].cls === c ? UNITS[a.u].cost : 0), 0) / v); };
  const f = sh(foe.units), m = sh([...me.units, ...me.queue]), v = [0, 1, 2].map((i) => 0.8 * (f[BEAT[i]] - 0.8 * f[BEAT.indexOf(i)]) + 0.9 * ([0.25, 0.35, 0.4][i] - m[i]));
  return v.indexOf(Math.max(...v));
};
export const bought = {};
export const human = (side, seed, { what, group = 1, elite = [], smith = 'pehota', lane = 'izbira' }) => {
  let next = 1 + seed % 20, n = 0, go = true, since = 0, to = lane === 'izbira' ? 0 : lane, toAt = -1e9;
  return { think(st) {
    if (st.t < next) return [];
    next = st.t + 12 + (seed * 7 + st.t) % 13;
    const me = st.sides[side], foe = st.sides[1 - side], E = ERAS[me.era], units = unitsOf(me), out = [], can = (c) => !check(st, { ...c, side }), put = (c) => { out.push({ ...c, side }); return out; };
    const lanes = laneView(st, side), near = lanes.flatMap((v) => v.near), army = value([...me.units, ...me.queue]), threat = lanes.some((v) => v.threat);
    if (lanes.length > 1 && lane === 'izbira' && (threat || st.t - toAt >= sec(8))) { to = chooseLane(st, side, lanes); if (!threat) toAt = st.t; }
    const here = (s) => (lanes.length > 1 ? { units: s.units.filter((a) => a.lane === to), queue: s.queue.filter((a) => a.lane === to) } : s);
    if (can({ t: 'evolve' })) return put({ t: 'evolve' });
    const [hits, where] = lanes.map((v) => [specialHits(st, side, v.lane), v.lane]).reduce((a, b) => (b[0] > a[0] ? b : a));
    if (can({ t: 'special' }) && hits >= (threat ? 1 : 3)) put({ t: 'special', lane: where });
    const have = me.towers.filter(Boolean).length, old = me.towers.findIndex((w) => w && me.era - TOWERS[w.k].era >= 2), k = E.towers[near.length >= 3 ? 1 : 0];
    if (!banned(me, 'stolpi') && st.t < sec(360) && have < (st.t > sec(200) ? 2 : st.t > sec(60) || threat ? 1 : 0)) {
      const c = me.slots > have ? { t: 'tower', slot: me.towers.indexOf(null), k } : { t: 'buySlot' };
      if (can(c)) return put(c);
      if (!threat) return out;
    } else if (old >= 0 && !threat && me.gold >= TOWERS[k].cost * 20) return put({ t: 'sell', slot: old });
    if (!banned(me, 'nalozbe') && !threat && army >= 0.8 * value(foe.units)) for (const c of [me.mine < 2 && st.t > sec(60) && st.t < sec(150) && { t: 'mine' }, me.smith[smith] < 3 && st.t > sec(120 + 50 * me.smith[smith]) && { t: 'smith', cls: smith }]) if (c) return can(c) ? put(c) : out;
    const cheap = UNITS[units[0]].cost * 20;
    if (go) { if (me.gold < cheap && group > 1) go = false; } else if (threat || me.gold >= group * cheap) go = true;
    if (!go) return out;
    let u = units[what === 'mesano' ? pickMix(here(me), here(foe)) : what[n % what.length]];
    if (elite.includes(me.era) && !banned(me, 'elita') && !threat && n % 4 === 3 && (since || me.units.length >= 1)) { u = units[3]; since ||= st.t; if (st.t - since > sec(40)) { n++; since = 0; } }   // začeto varčevanje prekine samo nevarnost
    if (threat && !can({ t: 'train', u })) u = units.slice(0, 3).find((x) => can({ t: 'train', u: x })) || u;
    if (can({ t: 'train', u })) { put({ t: 'train', u, lane: to }); n++; since = 0; bought[u] = (bought[u] || 0) + 1; }
    return out;
  } };
};
