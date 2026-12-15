/* =====================================================================
   ALU OBRAMBA — sim.js: simulacija (brez DOM-a, deterministična, 30 Hz).

     const st = createState(level, { seed, cards, allowed, slots, helper });
     step(st, [{ t: 'postavi', u: 'celica', r: 2, c: 0 }]);   // st.events = dogodki tega koraka
     hashState(st)

   Stanje je navaden JSON (structuredClone / JSON.stringify ga prenese brez izgub).
   Ves vnos so UKAZI, ki se izvedejo na začetku koraka (3. del: lockstep):
     { t:'izberi', u:[id…] }            izbira strojev pred nivojem (faza 'izbira')
     { t:'postavi', u:id, r, c }        postavi stroj (na traku: { t:'postavi', i: mesto na traku, r, c })
     { t:'odstrani', r, c }             odstrani stroj brez vračila
     { t:'poberi', id } / { ids:[…] }   poberi ingot ali vijak
   Koordinate: r = vrstica 0–4, c = stolpec 0–8, x rjavca v poljih (0 = tovarna, 9 = desni rob).
   Naključje le iz st.rng. Brez Math.random, Date in trigonometrije.
   ===================================================================== */
import { B, steps } from './balance.js';
import { UNITS } from './units.js';
import { ENEMIES } from './enemies.js';
import { normalizeLevel } from './level.js';
import { expandWaves } from './waves.js';
import { seedOf, next, pick } from './rng.js';

const DT = B.dt;

/**
 * @param {any} raw nivo (JSON)
 * @param {{seed?:string, cards?:string[]|null, allowed?:string[]|null, slots?:number, helper?:boolean}} [o]
 *   cards: stroji na karticah; brez njih in brez level.given/belt se začne s fazo 'izbira' (ukaz izberi)
 */
export function createState(raw, { seed = raw.id, cards = null, allowed = null, slots = B.slots0, helper = false } = {}) {
  const L = normalizeLevel(raw);
  const waves = expandWaves(L, seed);
  const st = {
    L, step: 0, phase: 'igra', rng: seedOf('alu:' + seed), nid: 1,
    allowed, slots, helper,
    ingots: L.start, cards: [], belt: [], beltT: 0,
    units: [], enemies: [], shots: [], drops: [],
    heaps: L.heaps.map(([r, c]) => ({ r, c, hp: 3 })),
    mowers: L.rows.map(r => ({ r, s: 0, x: -0.6 })),          // s: 0 čaka, 1 pelje, 2 porabljen
    waves, wi: 0, clock: 0, queue: [], warned: 0, total: waves[waves.length - 1].t,
    skyT: steps(B.sky.first), last: { r: L.rows[0], x: 5 }, over: null, events: [],
    stats: { placed: {}, nPlaced: 0, lost: 0, mowersUsed: 0, kills: {}, nKills: 0, collected: 0, bolts: 0, missed: 0, seen: {} },
  };
  for (const [u, r, c] of L.pre) addUnit(st, u, r, c, true);
  if (L.given) setCards(st, L.given);
  else if (cards) setCards(st, cards);
  else if (!L.belt) st.phase = 'izbira';
  return st;
}

function setCards(st, ids) {
  st.cards = ids.map(u => ({ u, cd: steps(UNITS[u].cd0), max: Math.max(1, steps(UNITS[u].cd0)) }));
  st.phase = 'igra';
}

const ev = (st, t, o) => { st.events.push({ t, ...o }); };

/* ------------------------------------------------------------ pomožne */

export const unitAt = (st, r, c) => { for (const u of st.units) if (u.r === r && u.c === c) return u; return null; };
export const heapAt = (st, r, c) => { for (const h of st.heaps) if (h.r === r && h.c === c) return h; return null; };
/** Rjavec, ki ga strel ali plamen lahko zadene. */
export const hittable = e => e.s !== 'koplje' && e.s !== 'skace' && e.s !== 'leti';
/** Stroj, ki rjavca ustavi (talni, strjen kalup in prižgan termit ne). */
const blocks = u => !UNITS[u.u].ground && !(u.u === 'kalup' && u.arm) && u.u !== 'termit';

export function addUnit(st, id, r, c, pre = false) {
  const d = UNITS[id];
  const u = { id: st.nid++, u: id, r, c, hp: d.hp, t: 0, arm: false, lad: false, pre, life: 0, n: 0, hit: 0 };
  if (d.make) { u.t = steps(d.first); u.life = d.life ? steps(d.life) : 0; }
  else if (id === 'termit') u.t = steps(d.fuse);
  else if (id === 'kalup') u.t = steps(d.arm);
  else if (d.rate) u.t = steps(0.4);
  st.units.push(u);
  return u;
}

export function addEnemy(st, k, r, x = B.spawnX) {
  const d = ENEMIES[k];
  const e = {
    id: st.nid++, k, r, x, dir: -1, hp: Math.round(d.hp * st.L.hpMul), armor: Math.round((d.armor || 0) * st.L.hpMul), gear: d.gear || '',
    s: k === 'kopac' ? 'koplje' : 'hodi', t: 0, slow: 0, jumped: false, thrown: false, hit: 0, x0: 0, x1: 0,
  };
  e.max = e.hp; e.amax = e.armor;
  st.enemies.push(e);
  st.stats.seen[k] = true;
  ev(st, 'prihod', { k, r, x, id: e.id });
  return e;
}

export function addDrop(st, r, x, v, { kind = 'ingot', fall = 0 } = {}) {
  const d = { id: st.nid++, kind, r, x, v, age: 0, fall };
  st.drops.push(d);
  ev(st, 'ingot', { id: d.id, r, x, kind });
  return d;
}

/** Škoda rjavcu. front: strel od spredaj (ščit in lestev ga vpijeta); sicer gre mimo ščita. */
export function hurt(st, e, dmg, front = false) {
  if (e.hp <= 0) return;
  e.hit = 4;
  if (e.armor > 0 && (e.gear === 'celada' || e.gear === 'vedro' || (front && e.gear !== 'kramp'))) {
    const a = Math.min(e.armor, dmg);
    e.armor -= a; dmg -= a;
    if (e.armor <= 0) { ev(st, 'oprema', { k: e.k, gear: e.gear, r: e.r, x: e.x }); e.gear = ''; }
  }
  e.hp -= dmg;
}

/* ------------------------------------------------------------ ukazi */

/** Ali je polje prosto za stroj? */
export function canPlaceAt(st, r, c) {
  return Number.isInteger(c) && c >= 0 && c < B.cols && st.L.rows.includes(r) && !unitAt(st, r, c) && !heapAt(st, r, c);
}
/** Razlog, zakaj kartice ni mogoče igrati ('' = lahko). */
export function cardBlocked(st, card) {
  if (card.cd > 0) return 'hladi';
  if (!st.L.endless && st.ingots < UNITS[card.u].cost) return 'ingoti';
  return '';
}

function command(st, cmd) {
  if (!cmd) return;
  const no = why => ev(st, 'napaka', { why });
  if (cmd.t === 'izberi') {
    if (st.phase !== 'izbira' || !Array.isArray(cmd.u)) return;
    const ids = [...new Set(cmd.u)].filter(u => UNITS[u] && (!st.allowed || st.allowed.includes(u)) && (st.L.night || !UNITS[u].night)).slice(0, st.slots);
    if (ids.length) { setCards(st, ids); ev(st, 'zacetek', {}); }
    return;
  }
  if (st.phase !== 'igra') return;
  if (cmd.t === 'postavi') {
    let id, card = null;
    if (st.L.belt) { id = st.belt[cmd.i]; } else { card = st.cards.find(k => k.u === cmd.u); id = card?.u; }
    if (!id) return;
    if (!canPlaceAt(st, cmd.r, cmd.c)) { no('polje'); return; }
    if (card) {
      const why = cardBlocked(st, card);
      if (why) { no(why); return; }
      if (!st.L.endless) st.ingots -= UNITS[id].cost;
      card.cd = card.max = steps(UNITS[id].cd);
    } else st.belt.splice(cmd.i, 1);
    const u = addUnit(st, id, cmd.r, cmd.c);
    st.stats.placed[id] = (st.stats.placed[id] || 0) + 1;
    st.stats.nPlaced++;
    ev(st, 'postavljen', { u: id, r: cmd.r, c: cmd.c, id: u.id });
  } else if (cmd.t === 'odstrani') {
    const u = unitAt(st, cmd.r, cmd.c);
    if (!u || u.pre) { no('polje'); return; }
    st.units.splice(st.units.indexOf(u), 1);
    ev(st, 'odstranjen', { u: u.u, r: u.r, c: u.c });
  } else if (cmd.t === 'poberi') {
    for (const id of Array.isArray(cmd.ids) ? cmd.ids : [cmd.id]) collect(st, id);
  }
}

function collect(st, id) {
  const i = st.drops.findIndex(d => d.id === id);
  if (i < 0) return;
  const d = st.drops[i];
  st.drops.splice(i, 1);
  if (d.kind === 'vijak') st.stats.bolts += d.v;
  else { st.ingots = Math.min(B.maxIngots, st.ingots + d.v); st.stats.collected += d.v; }
  ev(st, 'pobran', { id, r: d.r, x: d.x, v: d.v, kind: d.kind, fall: d.fall });
}

/* ------------------------------------------------------------ korak */

/**
 * En korak (1/30 s). Stanje spremeni na mestu in ga vrne.
 * @param {any} st
 * @param {any[]} [cmds] ukazi tega koraka
 */
export function step(st, cmds) {
  st.events = [];
  if (st.over) return st;
  if (cmds) for (const c of cmds) command(st, c);
  if (st.phase !== 'igra') return st;
  st.step++;
  for (const c of st.cards) if (c.cd > 0) c.cd--;
  if (st.L.sky) stepSky(st);
  if (st.L.belt) stepBelt(st);
  stepWaves(st);
  for (const u of st.units) stepUnit(st, u);
  stepShots(st);
  for (const e of st.enemies) if (e.hp > 0) stepEnemy(st, e);
  stepMowers(st);
  cleanup(st);
  stepDrops(st);
  checkEnd(st);
  return st;
}

function stepSky(st) {
  if (--st.skyT > 0) return;
  const j = B.sky.jitter;
  st.skyT = steps(B.sky.every - j + next(st) * 2 * j);
  const r = pick(st, st.L.rows), c = 1 + Math.floor(next(st) * 7);
  addDrop(st, r, c + 0.5, B.ingot, { fall: steps(B.sky.fall) });
}

function stepBelt(st) {
  if (--st.beltT > 0) return;
  st.beltT = steps(st.L.belt.every);
  if (st.belt.length >= B.belt.max) return;
  const pool = Object.entries(st.L.belt.pool);
  let w = next(st) * pool.reduce((s, p) => s + p[1], 0), id = pool[0][0];
  // prvi na traku je vedno stroj z največjo utežjo, da začetek ni odvisen od sreče
  if (st.stats.nPlaced + st.belt.length === 0) id = pool.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  else for (const [u, pw] of pool) { if ((w -= pw) <= 0) { id = u; break; } }
  st.belt.push(id);
  ev(st, 'trak', { u: id });
}

function stepWaves(st) {
  if (st.wi < st.waves.length) {
    // prazno polje: naslednji val pride prej (čakanje je dolgočasno)
    const w = st.waves[st.wi];
    if (st.wi > 0 && !st.enemies.length && !st.queue.length && w.t - st.clock > B.wave.early) st.clock = w.t - B.wave.early;
    st.clock += DT;
    if (w.big && st.warned <= st.wi && w.t - st.clock <= B.wave.warn) { st.warned = st.wi + 1; ev(st, 'velikval', { last: st.wi === st.waves.length - 1 }); }
    if (st.clock >= w.t) {
      for (const e of w.list) st.queue.push({ n: steps(e.dt), k: e.k, r: e.r });
      st.wi++;
      ev(st, 'val', { n: st.wi, of: st.waves.length, big: w.big });
      if (st.wi === st.waves.length) {           // zadnji val: iz kupov odpadkov vstanejo rjavci
        for (const h of st.heaps) {
          const e = addEnemy(st, 'rjavec', h.r, h.c + 0.5);
          e.s = 'vstaja'; e.t = steps(1.5);
          ev(st, 'kup', { r: h.r, c: h.c, up: true });
        }
        st.heaps = [];
      }
    }
  }
  if (st.queue.length) {
    const q = [];
    for (const e of st.queue) if (e.n-- <= 0) addEnemy(st, e.k, e.r); else q.push(e);
    st.queue = q;
  }
}

/* ------------------------------------------------------------ stroji */

/** Najbližji (najbolj levi) rjavec v vrsti med x0 in x1. */
function firstIn(st, r, x0, x1) {
  let best = null;
  for (const e of st.enemies) if (e.r === r && e.hp > 0 && e.x >= x0 && e.x <= x1 && hittable(e) && (!best || e.x < best.x)) best = e;
  return best;
}

function stepUnit(st, u) {
  if (u.hit > 0) u.hit--;
  if (u.hp <= 0) return;
  const d = UNITS[u.u];
  if (d.make) {
    if (u.life > 0 && --u.life === 0) { u.hp = 0; ev(st, 'prazen', { r: u.r, c: u.c, u: u.u }); return; }
    if (--u.t <= 0) {
      u.t = steps(d.every);
      addDrop(st, u.r, u.c + 0.3 + next(st) * 0.4, d.make);
      ev(st, 'celica', { r: u.r, c: u.c, id: u.id });
    }
    return;
  }
  if (d.shoot) {
    if (u.n > 0 && --u.n === 0) shoot(st, u, d);      // dvojna: drugi profil takoj za prvim
    if (u.t > 0) { u.t--; return; }
    if (!firstIn(st, u.r, u.c, d.range ? u.c + 1 + d.range : B.shotMax)) return;
    u.t = steps(d.rate);
    shoot(st, u, d);
    if (d.burst) u.n = steps(d.gap);
    return;
  }
  switch (u.u) {
    case 'termit':
      if (--u.t > 0) return;
      u.hp = 0;
      ev(st, 'pok', { r: u.r, c: u.c });
      for (const e of st.enemies) if (Math.abs(e.r - u.r) <= 1 && e.x >= u.c - 1 && e.x <= u.c + 2 && e.s !== 'koplje') hurt(st, e, d.dmg);
      for (const h of st.heaps) if (Math.abs(h.r - u.r) <= 1 && Math.abs(h.c - u.c) <= 1) { h.hp = 0; ev(st, 'kup', { r: h.r, c: h.c }); }
      st.heaps = st.heaps.filter(h => h.hp > 0);
      return;
    case 'kalup': {
      if (!u.arm) { if (--u.t <= 0) { u.arm = true; ev(st, 'strjen', { r: u.r, c: u.c }); } return; }
      if (!firstIn(st, u.r, u.c - 0.05, u.c + 1.1)) return;
      for (const o of st.enemies) if (o.r === u.r && Math.abs(o.x - (u.c + 0.5)) <= 0.75 && hittable(o)) hurt(st, o, d.dmg);
      u.hp = 0;
      ev(st, 'kalup', { r: u.r, c: u.c });
      return;
    }
    case 'trak': {
      let on = false;
      for (const e of st.enemies) if (e.r === u.r && e.hp > 0 && e.x > u.c - 0.15 && e.x < u.c + 1.15 && hittable(e)) { const h = e.hit; hurt(st, e, d.dps * DT); e.hit = h; on = true; }
      if (on && ++u.t % 8 === 0) ev(st, 'brus', { r: u.r, c: u.c });
      return;
    }
    case 'skarje': {
      if (u.t > 0) { if (--u.t === 0) ev(st, 'nared', { r: u.r, c: u.c }); return; }
      const e = firstIn(st, u.r, u.c - 0.9, u.c + 1 + d.reach);
      if (!e) return;
      u.t = steps(d.reload);
      hurt(st, e, d.dmg);
      ev(st, 'rez', { r: u.r, c: u.c, x: e.x, id: u.id });
      return;
    }
    case 'robot': {
      if (u.t > 0) { u.t--; return; }
      const x1 = u.c + 1 + d.range;
      if (!firstIn(st, u.r, u.c, x1)) return;
      u.t = steps(d.rate);
      for (const e of st.enemies) if (e.r === u.r && e.x >= u.c && e.x <= x1 && hittable(e)) hurt(st, e, d.dmg);
      ev(st, 'plamen', { r: u.r, c: u.c, id: u.id });
      return;
    }
    case 'magnet':
      if (u.t > 0) u.t--; else magnet(st, u, d);
      return;
    default:
  }
}

function shoot(st, u, d) {
  st.shots.push({ id: st.nid++, k: d.shoot, r: u.r, x: u.c + 0.6, dmg: d.dmg, slow: d.slow ? steps(d.slow) : 0, end: d.range ? u.c + 1.3 + d.range : B.cols + 0.4 });
  ev(st, 'strel', { r: u.r, c: u.c, u: u.u, id: u.id });
}

function magnet(st, u, d) {
  const cx = u.c + 0.5;
  const pulled = (gear, r, x) => { u.t = steps(gear === 'odpad' ? d.heap : d.reload); ev(st, 'magnet', { r: u.r, c: u.c, gear, er: r, ex: x, id: u.id }); };
  let best = null, bd = 1e9;
  for (const e of st.enemies) {
    if (e.hp <= 0 || !e.gear || Math.abs(e.r - u.r) > d.rows) continue;
    const dx = Math.abs(e.x - cx), q = dx + Math.abs(e.r - u.r) * 0.5;
    if (dx <= d.range && q < bd) { bd = q; best = e; }
  }
  if (best) {
    const gear = best.gear;
    best.gear = ''; best.armor = 0;
    if (best.s === 'koplje') { best.s = 'vstaja'; best.t = steps(1); }
    pulled(gear, best.r, best.x);
    return;
  }
  const near = o => Math.abs(o.r - u.r) <= d.rows && Math.abs(o.c - u.c) <= d.range;
  const w = st.units.find(o => o.lad && near(o));           // prislonjena lestev na našem zidu
  if (w) { w.lad = false; pulled('lestev', w.r, w.c + 0.5); return; }
  let h = null, hd = 1e9;                                   // kup odpadkov: po kosih
  for (const o of st.heaps) { const q = Math.abs(o.c - u.c) + Math.abs(o.r - u.r); if (near(o) && q < hd) { hd = q; h = o; } }
  if (!h) return;
  h.hp--;
  pulled('odpad', h.r, h.c + 0.5);
  if (h.hp <= 0) { ev(st, 'kup', { r: h.r, c: h.c }); st.heaps = st.heaps.filter(o => o !== h); }
}

function stepShots(st) {
  const v = B.shotSpeed * DT;
  const keep = [];
  for (const s of st.shots) {
    const x0 = s.x; s.x += v;
    const e = firstIn(st, s.r, x0 - 0.3, s.x + 0.28);
    if (e) {
      const shield = e.armor > 0 && (e.gear === 'scit' || e.gear === 'lestev');
      hurt(st, e, s.dmg, true);
      if (s.slow && !shield) { if (!e.slow) ev(st, 'mraz', { r: e.r, x: e.x }); e.slow = s.slow; }
      ev(st, 'zadetek', { r: s.r, x: e.x, k: s.k, gear: e.gear, e: e.k });
    } else if (s.x < s.end) keep.push(s);
  }
  st.shots = keep;
}

/* ------------------------------------------------------------ rjavci */

/** Stroj na polju pred rjavcem (v smeri hoje). */
function ahead(st, e) {
  const u = unitAt(st, e.r, Math.floor(e.x + e.dir * 0.32));
  return u && u.hp > 0 && blocks(u) ? u : null;
}

function bite(st, u, dmg) {
  u.hp -= dmg; u.hit = 4;
  if (u.hp > 0) return;
  st.stats.lost++;
  ev(st, 'unicen', { u: u.u, r: u.r, c: u.c });
}

function stepEnemy(st, e) {
  const d = ENEMIES[e.k];
  if (e.hit > 0) e.hit--;
  let f = 1;
  if (e.slow > 0) { e.slow--; f = d.slowHalf ? (1 + B.slow.factor) / 2 : B.slow.factor; }

  if (e.s === 'koplje') {
    e.x -= d.dig * DT;
    if (e.x <= 0.5) { e.x = 0.5; e.s = 'vstaja'; e.t = steps(d.rise); e.dir = 1; ev(st, 'kopac', { r: e.r, x: e.x }); }
    return;
  }
  if (e.s === 'vstaja') { if (--e.t <= 0) e.s = 'hodi'; return; }
  if (e.s === 'skace' || e.s === 'leti') {
    e.t--;
    const T = e.s === 'leti' ? steps(1) : steps(d.jump);
    e.x = e.x0 + (e.x1 - e.x0) * (1 - e.t / T);
    if (e.t <= 0) { e.x = e.x1; e.s = 'hodi'; }
    return;
  }

  // velikan na polovici moči vrže malega rjavca
  if (e.k === 'velikan' && !e.thrown && e.hp <= e.max / 2 && e.x > d.throwX + 1) {
    e.thrown = true;
    const m = addEnemy(st, 'mali', e.r, e.x - 0.4);
    m.s = 'leti'; m.t = steps(1); m.x0 = m.x; m.x1 = d.throwX;
    ev(st, 'met', { r: e.r, x: e.x });
  }

  // kislina: brizga z razdalje
  if (e.k === 'kislina') {
    let target = null;
    for (const u of st.units) if (u.r === e.r && u.hp > 0 && blocks(u) && u.c + 1 <= e.x + 0.35 && e.x - (u.c + 1) <= d.range && (!target || u.c > target.c)) target = u;
    if (target) {
      e.s = 'brizga';
      e.t += f;
      if (e.t >= steps(d.spit)) { e.t = 0; ev(st, 'kislina', { r: e.r, x: e.x, c: target.c }); bite(st, target, d.acid); }
      return;
    }
    e.s = 'hodi';
  }

  // skakač: preskoči prvi stroj (tudi strjen kalup), visoke palete ne
  if (e.k === 'skakac' && !e.jumped) {
    const c = Math.floor(e.x - 0.5), u = unitAt(st, e.r, c);
    if (u && u.hp > 0 && u.u !== 'trak') {
      e.jumped = true;
      if (UNITS[u.u].tall) ev(st, 'odboj', { r: e.r, x: e.x });
      else { e.s = 'skace'; e.t = steps(d.jump); e.x0 = e.x; e.x1 = c - 0.3; ev(st, 'skok', { r: e.r, x: e.x }); return; }
    }
  }

  let u = ahead(st, e);
  let climb = 1;
  if (u && e.gear === 'lestev' && UNITS[u.u].wall && !UNITS[u.u].tall && !u.lad) {
    u.lad = true; e.gear = ''; e.armor = 0;
    ev(st, 'lestev', { r: u.r, c: u.c });
  }
  if (u && u.lad && e.k !== 'velikan') { u = null; climb = 0.6; }
  if (u) {
    if (e.s !== 'grize') { e.s = 'grize'; e.t = 0; }
    if (e.k === 'velikan') {
      e.t += f;
      if (e.t >= steps(d.smash)) { e.t = 0; ev(st, 'udarec', { r: e.r, c: u.c }); bite(st, u, 1e6); }
    } else {
      if (++e.t % 12 === 0) ev(st, 'griz', { r: e.r, c: u.c, x: e.x });
      bite(st, u, d.bite * DT * f);
    }
    return;
  }
  e.s = 'hodi';
  const sp = e.k === 'skakac' && e.jumped ? d.speed2 : d.speed;
  e.x += e.dir * sp * f * climb * DT;
  if (e.dir > 0 && e.x > B.cols + 0.2) e.dir = -1;      // kopač pride do desnega roba in se obrne
}

function stepMowers(st) {
  for (const m of st.mowers) {
    if (m.s !== 1) continue;
    m.x += B.mower.speed * DT;
    for (const e of st.enemies) if (e.r === m.r && e.hp > 0 && hittable(e) && e.x >= m.x - 0.9 && e.x <= m.x + 0.5) { e.hp = 0; e.run = true; }
    if (m.x > B.cols + 1) m.s = 2;
  }
  for (const e of st.enemies) {
    if (e.hp <= 0 || e.dir > 0 || e.x > B.entryX) continue;
    const m = st.mowers.find(o => o.r === e.r);
    if (m.s === 0) { m.s = 1; st.stats.mowersUsed++; ev(st, 'vilicar', { r: m.r }); }
    else if (m.s === 1) { e.hp = 0; e.run = true; }
    else if (!st.over) end(st, false, 'vdor', e);
  }
}

function cleanup(st) {
  let dead = false;
  for (const e of st.enemies) {
    if (e.hp > 0) continue;
    dead = true;
    st.stats.kills[e.k] = (st.stats.kills[e.k] || 0) + 1;
    st.stats.nKills++;
    const x = Math.max(0.3, Math.min(8.7, e.x));
    ev(st, 'smrt', { k: e.k, r: e.r, x: e.x, id: e.id, run: !!e.run });
    if (!st.L.endless && e.k !== 'mali' && next(st) < B.bolt.chance) addDrop(st, e.r, x, 1, { kind: 'vijak' });
    st.last = { r: e.r, x };
  }
  if (dead) st.enemies = st.enemies.filter(e => e.hp > 0);
  if (st.units.some(u => u.hp <= 0)) st.units = st.units.filter(u => u.hp > 0);
}

function stepDrops(st) {
  const life = steps(B.drop.life), help = steps(B.drop.helperAfter);
  const gone = [], auto = [];
  for (const d of st.drops) {
    if (d.fall > 0) { d.fall--; continue; }
    d.age++;
    if (st.helper && d.age >= help) auto.push(d.id);
    else if (d.age >= life) gone.push(d);
  }
  for (const id of auto) collect(st, id);
  if (gone.length) {
    for (const d of gone) { if (d.kind === 'ingot') st.stats.missed += d.v; ev(st, 'zbledel', { id: d.id, kind: d.kind, r: d.r, x: d.x }); }
    st.drops = st.drops.filter(d => !gone.includes(d));
  }
}

function end(st, won, reason, e) {
  if (won) for (const d of [...st.drops]) if (d.kind === 'vijak') collect(st, d.id);   // vijakov ob zmagi ne izgubiš
  st.over = { won, reason, step: st.step, r: e ? e.r : st.last.r };
  ev(st, won ? 'zmaga' : 'poraz', { r: st.over.r, x: won ? st.last.x : 0, reason });
}

function checkEnd(st) {
  if (st.over) return;
  if (st.L.protect && st.units.reduce((n, u) => n + (u.pre ? 1 : 0), 0) < st.L.protect) { end(st, false, 'varovani'); return; }
  if (st.wi >= st.waves.length && !st.queue.length && !st.enemies.length) end(st, true, '');
}

/** Napredek nivoja 0–1 (merilec valov). */
export const progressOf = st => Math.max(0, Math.min(1, st.over?.won ? 1 : st.clock / Math.max(1, st.total)));

/* ------------------------------------------------------------ hash */

/** Zgoščena vrednost stanja (testi; v 3. delu lockstep). Dogodki in statistika niso vključeni. */
export function hashState(st) {
  let h = 0x811c9dc5;
  const n = v => { let x = Math.round(v * 1000) | 0; for (let i = 0; i < 4; i++) { h ^= x & 255; h = Math.imul(h, 0x01000193); x >>= 8; } };
  const s = v => { for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 0x01000193); } };
  n(st.step); n(st.rng / 1000); n(st.ingots); n(st.clock); n(st.wi); n(st.nid); n(st.over ? (st.over.won ? 1 : 2) : 0);
  for (const c of st.cards) { s(c.u); n(c.cd); }
  for (const b of st.belt) s(b);
  for (const u of st.units) { s(u.u); n(u.r); n(u.c); n(u.hp); n(u.t); n(u.arm ? 1 : 0); n(u.lad ? 1 : 0); }
  for (const e of st.enemies) { s(e.k + e.s + e.gear); n(e.r); n(e.x); n(e.hp); n(e.armor); n(e.slow); n(e.t); }
  for (const p of st.shots) { n(p.r); n(p.x); }
  for (const d of st.drops) { n(d.id); n(d.r); n(d.x); n(d.age); }
  for (const m of st.mowers) { n(m.s); n(m.x); }
  for (const q of st.heaps) { n(q.r); n(q.c); n(q.hp); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
