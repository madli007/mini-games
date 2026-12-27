// LANE WARS — ai.js: AI kot generator ukazov; osebnost (napadalec, zbiralec, stolpar) je ločena od težavnosti (lahko, srednje, tezko).
// Na zemljevidih z več stezami izbira še stezo (chooseLane); na eni stezi zato ne porabi nobenega dodatnega naključnega števila.
// AI vidi isto kot igralec: enote, bazo, stolpe in dobo nasprotnika, ne pa njegovega zlata, izkušenj ali vrste.
import { UNITS, ERAS, BEATS, BEATEN_BY, G, sec } from './balance.js';
import { unitOf, unitsOf, towerOf, specialOf, ruleOf, banned, hasNext } from './mods.js';
import { createState, step, front, pressure } from './sim.js';
import { check, mineLate } from './commands.js';
import { FACTIONS } from './factions.js';

// wave = delež skupin, za katere najprej varčuje; towers = kdaj želi 1., 2. in 3. stolp · mine, smith = kdaj želi naslednjo stopnjo rudnika oziroma kovačnice
export const PERSONAS = {
  napadalec: { name: 'Napadalec', desc: 'Pošilja brez prestanka, stolp le v stiski.', wave: 0, group: 6, towers: [], mine: [sec(70)], smith: [sec(130), sec(200), sec(270)] },
  zbiralec: { name: 'Zbiralec', desc: 'Varčuje in pošlje celo skupino.', wave: 1, group: 4, towers: [sec(80)], mine: [sec(90)], smith: [sec(230), sec(300)] },
  stolpar: { name: 'Stolpar', desc: 'Brani se in čaka: najprej stolpi, nato vojska.', wave: 0, group: 6, towers: [sec(15), sec(240)], mine: [sec(90)], smith: [sec(200), sec(270)] },
};
/* every = premor med odločitvami, evolve = zamuda pri novi dobi, slip = delež slabih izbir, counter = koliko upošteva sestavo nasprotnika,
   mix = koliko pazi na mešano vojsko, noise = naključje pri izbiri, wave = dodatek/faktor varčevanja, hits = koliko enot mora zadeti posebni napad,
   lane = najmanj toliko časa napada po isti stezi (brani takoj), invest = zamuda pri naložbah, memory = kako dolgo si zapomni nasprotnikove enote, ki jih je videl na stezi (tudi že padle). */
const WANT = { pehota: 0.34, strelec: 0.36, oklep: 0.3 };
export const LEVELS = {
  lahko: { name: 'Lahko', desc: 'Počasen odziv, občasno slaba izbira.', every: [30, 35], lane: sec(40), evolve: sec(8), slip: 0.22, counter: 0, memory: 0, mix: 0.4, noise: 1, wave: [0, 0.6], towerLate: sec(40), invest: sec(40), hits: 1, want: WANT, elite: 0, wall: 0, bank: 0 },
  srednje: { name: 'Srednje', desc: 'Meša vojsko in včasih varčuje.', every: [20, 20], lane: sec(20), evolve: sec(4), slip: 0.1, counter: 0.6, memory: sec(30), mix: 0.6, noise: 0.7, wave: [0.15, 0.8], towerLate: sec(10), invest: sec(15), hits: 2, want: WANT, elite: 0, wall: 0, bank: 0 },
  tezko: { name: 'Težko', desc: 'Bere tvojo vojsko in čaka na pravi trenutek.', every: [8, 8], lane: sec(5), evolve: 0, slip: 0, counter: 1.6, memory: sec(30), mix: 0.6, noise: 0.2, wave: [0, 0.7], towerLate: 0, invest: 0, hits: 2, want: { pehota: 0.15, strelec: 0.35, oklep: 0.5 }, elite: 0.5, wall: 0, bank: 12 },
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

/** Koliko nasprotnikovih enot bi posebni napad zadel, če bi ga sprožil zdaj. */
export function specialHits(st, side, lane = 0) {
  const s = st.sides[side], d = specialOf(s, ERAS[s.era].special), len = st.lanes[lane].len, foes = st.sides[1 - side].units.filter((b) => b.lane === lane);
  if (d.kind === 'cona') return foes.filter((b) => len - b.x <= d.reach).length;
  if (d.kind === 'val' || d.kind === 'zarek') return foes.length;
  const b = front(foes, lane);
  return b ? foes.filter((o) => b.x - o.x <= d.r).length : 0;
}

export const VIEW = { near: 0.8, towers: [sec(5), sec(120)] };
/** Pregled stez za stran: vrednost obeh vojsk, nasprotnik pred bazo (near) in kje je ogrožena. */
export function laneView(st, side) {
  const me = st.sides[side], foe = st.sides[1 - side], part = st.lanes.length > 1 ? VIEW.near : 0;      // na prazno stezo mora obramba šele priti, zato nevarnost vidi prej
  return st.lanes.map(({ len }, lane) => {
    const on = (a) => a.lane === lane, foes = foe.units.filter(on), near = foes.filter((b) => b.x > len - Math.max(3500, len * part)), army = value(me.units.filter(on)), mine = army + value(me.queue.filter(on));
    return { lane, near, mine, theirs: value(foes), reach: foes.reduce((n, b) => Math.max(n, b.x), 0) / len,
      threat: near.length > 0 && value(near) > mine, danger: near.length >= 2 && value(near) > army };
  });
}
/** Steza za naslednjo enoto: najprej tista, kjer pred bazo najbolj izgublja; sicer kjer je nasprotnik najšibkejši, ali po zastavo. jitter(steza) doda naključje. */
export function chooseLane(st, side, view, jitter = () => 0) {
  const lost = view.filter((v) => v.threat);
  if (lost.length) return lost.reduce((a, b) => (value(b.near) - b.mine > value(a.near) - a.mine ? b : a)).lane;
  const unit = UNITS[unitsOf(st.sides[side])[0]].cost, f = st.flag;
  const score = (v) => (0.5 * Math.min(v.mine, 3 * unit) - v.theirs + Math.max(0, v.theirs - v.mine) * 2 * v.reach) / unit + (f?.lane === v.lane && f.owner !== side && st.t < sec(300) ? 1 : 0) + jitter(v.lane);
  return view.map((v) => [v.lane, score(v)]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/** opts (za meritve): { only: [razredi po vrsti], ban: [id enot], noTowers, noEvolve, noSpecial, noInvest, style: { … } prepiše osebnost, tune: { … } prepiše vrednosti težavnosti } */
export function createAi(side, persona, level, seed, opts = {}) {
  const rnd = rng(seed * 2 + side + 1), P = { ...PERSONAS[persona], ...opts.style }, L = { ...LEVELS[level], ...opts.tune };
  const chance = P.wave ? L.wave[1] : L.wave[0];
  const ai = { side, persona, level, plan: null, planAt: 0, next: 1 + Math.floor(rnd() * 20), n: 0, spending: rnd() >= chance, lane: 0, laneAt: -1e9, evolveAt: 0, seen: [], lastId: 0 };

  function pick(st, threat) {
    const me = st.sides[side], foe = st.sides[1 - side], units = unitsOf(me), lean = FACTIONS[me.faction]?.want, here = (l) => (st.lanes.length > 1 ? l.filter((a) => a.lane === ai.lane) : l);   // sestavo gleda na izbrani stezi
    if (opts.only) return units.find((u) => UNITS[u].cls === opts.only[ai.n % opts.only.length] && !UNITS[u].elite);
    let list = opts.ban ? units.filter((u) => !opts.ban.includes(u)) : units;
    if (me.ban) list = list.filter((u) => !banned(me, UNITS[u].cls) && !(UNITS[u].elite && banned(me, 'elita')));
    if (threat) { const now = list.filter((u) => me.gold >= unitOf(me, u).cost * G); if (now.length) list = now; }   // v stiski ni časa za varčevanje
    if (rnd() < L.slip) return list[Math.floor(rnd() * list.length)];
    const saw = here(ai.seen), army = here(me.units), theirs = shares(saw.length ? saw : ai.seen), mine = shares(here([...me.units, ...me.queue]));
    let best = null, top = -99;
    for (const u of list) {
      const d = UNITS[u];
      let v = L.counter * (theirs[BEATS[d.cls]] - 0.8 * theirs[BEATEN_BY[d.cls]]) + L.mix * (L.want[d.cls] + (lean?.[d.cls] || 0) - mine[d.cls]) + rnd() * L.noise;
      if (d.cls === 'strelec' && mine.strelec > 0.5) v -= L.mix * 1.25;          // strelci brez ovire spredaj padejo
      if (d.elite) v += army.length >= 2 && value(army) >= value(here(foe.units)) ? L.elite : -0.6;     // za elito varčuje ob prednosti
      if (d.cls === 'strelec' && !army.some((a) => UNITS[a.u].cls !== 'strelec')) v -= L.wall;
      if (v > top) { top = v; best = u; }
    }
    return best;
  }

  /** Stolpi: vrne true, če je ta trenutek namenjen stolpu (postavitev ali varčevanje zanj). */
  function towers(st, me, era, danger, threat, near, tryDo) {
    const have = me.towers.filter(Boolean).length;
    const old = persona === 'stolpar' ? me.towers.findIndex((w) => w && me.era - towerOf(me, w.k).era >= 2) : -1;
    const plan = st.lanes.length > 1 ? VIEW.towers.map((t, i) => Math.min(t, P.towers[i] ?? t)) : P.towers;      // stolp strelja na vse steze, zato ga tam potrebuje vsak
    const due = plan.length > have ? st.t >= plan[have] + L.towerLate : have === 0 && danger;
    if (!due && (old < 0 || threat)) return false;
    const area = level === 'lahko' ? rnd() < 0.5 : near.length >= 3 || (have > 0 && me.towers.every((w) => !w || !towerOf(me, w.k).area));
    const k = era.towers[area ? 1 : 0], slot = me.towers.indexOf(null);
    const c = !due ? { t: 'sell', slot: old } : slot >= 0 && slot < me.slots ? { t: 'tower', slot, k } : { t: 'buySlot' };
    if ((c.t !== 'sell' || me.gold >= towerOf(me, k).cost * G) && tryDo(c)) return true;
    return !threat;                                              // za stolp varčuje le, ko baza ni ogrožena
  }

  /** Kovačnica in rudnik: ob svojem času varčuje zanju, če nasprotnik na stezi ni močnejši. Vrne true, če gre zlato zdaj v naložbo. */
  function invest(st, me, foe, threat, tryDo) {
    if (threat || value(foe.units) > 1.25 * value([...me.units, ...me.queue])) return false;
    if (st.t >= P.mine[me.mine] + L.invest && !mineLate(st, side)) { tryDo({ t: 'mine' }); return true; }
    const n = Object.values(me.smith).reduce((a, b) => a + b, 0), max = ruleOf(me, 'smithCost').length;
    if (!(st.t >= P.smith[n] + L.invest)) return false;
    const theirs = shares(ai.seen), mine = shares(me.units);
    let best = null, top = -99;
    for (const cls in BEATS) {                                  // razred, ki ga sam uporablja in ki nasprotniku škodi
      const v = me.smith[cls] >= max ? -99 : L.want[cls] + 0.5 * mine[cls] + L.counter * (theirs[BEATS[cls]] - theirs[BEATEN_BY[cls]]);
      if (v > top) { top = v; best = cls; }
    }
    if (!best) return false;
    tryDo({ t: 'smith', cls: best }); return true;
  }

  ai.think = (st) => {
    if (st.t < ai.next || st.over) return [];
    ai.next = st.t + L.every[0] + Math.floor(rnd() * L.every[1]);
    const me = st.sides[side], foe = st.sides[1 - side], era = ERAS[me.era], out = [];
    const tryDo = (c) => { c.side = side; if (check(st, c)) return false; out.push(c); return true; };
    // Spomin: ko je steza za hip prazna, ne pozabi, kaj nasprotnik pošilja.
    ai.seen = ai.seen.filter((a) => st.t - a.t <= L.memory || foe.units.some((b) => b.id === a.id));
    for (const b of foe.units) if (b.id > ai.lastId) ai.seen.push({ id: b.id, u: b.u, lane: b.lane, t: st.t });
    ai.lastId = Math.max(ai.lastId, ...foe.units.map((b) => b.id));
    const lanes = laneView(st, side), near = lanes.flatMap((v) => v.near);
    // threat: že ena enota pred bazo brez ustrezne obrambe → takoj pošlji, kar si lahko privoščiš; danger: večji naval (stolp, posebni napad).
    const threat = lanes.some((v) => v.threat), danger = lanes.some((v) => v.danger);
    if (lanes.length > 1 && (threat || st.t - ai.laneAt >= L.lane)) {
      const to = chooseLane(st, side, lanes, () => rnd() * L.noise);
      if (to !== ai.lane) { ai.lane = to; ai.plan = null; }
      if (!threat) ai.laneAt = st.t;
    }

    if (!opts.noEvolve && !check(st, { t: 'evolve', side })) {
      ai.evolveAt ||= st.t + L.evolve;
      if (st.t >= ai.evolveAt) { tryDo({ t: 'evolve' }); ai.evolveAt = 0; return out; }
    }
    if (!opts.noSpecial && !check(st, { t: 'special', side })) {
      const [n, lane] = lanes.map((v) => [specialHits(st, side, v.lane), v.lane]).reduce((a, b) => (b[0] > a[0] ? b : a)), low = me.base * 3 < me.maxBase;
      if (level === 'lahko' ? n >= 1 && rnd() < 0.2 : n >= L.hits || (level === 'tezko' && n >= 2 && (low || danger))) tryDo({ t: 'special', lane });
    }
    if (!opts.noTowers && !banned(me, 'stolpi') && pressure(st.t) < 3 && towers(st, me, era, danger, threat, near, tryDo)) return out;
    if (!opts.noInvest && !banned(me, 'nalozbe') && invest(st, me, foe, threat, tryDo)) return out;

    // Skupina: zbere zlato za več enot, nato ga porabi do konca; v nevarnosti pošlje takoj.
    const unit = unitOf(me, unitsOf(me)[0]).cost, broke = me.gold < unit * 1.2 * G;
    if (ai.spending) { if (broke && rnd() < (ai.sent ? chance : 0)) ai.spending = false; if (broke) ai.sent = false; }
    else if (threat || me.gold >= unit * P.group * G) ai.spending = true;
    if (!ai.spending) return out;
    // Za elito varčuje dlje (8 s ne zadošča), pred ogroženo bazo pa nobene enote ne čaka.
    const elite = ai.plan && UNITS[ai.plan].elite, drop = ai.plan && !opts.only && threat && check(st, { t: 'train', side, u: ai.plan, lane: ai.lane });
    if (!ai.plan || drop || !unitsOf(me).includes(ai.plan) || st.t - ai.planAt > sec(elite ? 40 : 8)) { ai.plan = pick(st, threat); ai.planAt = st.t; }
    if (L.bank && !threat && hasNext(me) && !opts.noEvolve && (era.next * G - me.xp) < L.bank * ruleOf(me, 'xpTime')[me.era] * G) return out;   // tik pred novo dobo hrani zlato za boljše enote
    if (tryDo({ t: 'train', u: ai.plan, lane: ai.lane })) { ai.plan = null; ai.n++; ai.sent = true; }
    return out;
  };
  return ai;
}

/** Cela partija dveh AI; each(st) po vsakem koraku. Vrne končno stanje (testi in orodje za ravnovesje). */
export function playMatch(a, b, each, st = createState()) {
  while (!st.over) { const c = a.think(st); c.push(...b.think(st)); step(st, c); each?.(st); }
  return st;
}
