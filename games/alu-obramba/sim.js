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
     { t:'popravi', r, c }              popravi stroj (mini-igra Popravilo linije)
     { t:'zacni' }                      konec priprave (mini-igra Zadnja izmena)
     { t:'razbij', r, c }               razbij zaboj (uganka Razbij zaboje)
     { t:'poslji', r, k }               pošlji rjavca za rjo (Obrnjena izmena; 3. del: versus)
   Koordinate: r = vrstica 0–4, c = stolpec 0–8, x rjavca v poljih (0 = tovarna, 9 = desni rob).
   Na polju sta lahko podloga (splav, nosilec) in na njej stroj: unitAt vrne zgornjega.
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
 * @param {{seed?:string, cards?:string[]|null, allowed?:string[]|null, slots?:number, helper?:boolean, fast?:boolean, bonus?:number}} [o]
 *   cards: stroji na karticah; brez njih in brez level.given/belt se začne s fazo 'izbira' (ukaz izberi)
 *   fast, bonus: trajni izboljšavi (hitrejši pomočnik, dodatni začetni ingoti)
 */
export function createState(raw, { seed = raw.id, cards = null, allowed = null, slots = B.slots0, helper = false, fast = false, bonus = 0, players = null, own = null, send = null, shared = false, freeGrid = false, mid = '' } = {}) {
  const L = normalizeLevel(raw);
  const waves = expandWaves(L, seed);
  const st = {
    L, step: 0, phase: 'igra', rng: seedOf('alu:' + seed), nid: 1,
    allowed, slots, helper, fast,
    ingots: L.start + bonus, cards: [], belt: [], beltT: 0,
    units: [], enemies: [], shots: [], drops: [],
    heaps: L.heaps.map(([r, c]) => ({ r, c, hp: 3 })),
    mowers: L.noMowers || L.reverse ? [] : L.rows.map(r => ({ r, s: 0, x: -0.6 })),          // s: 0 čaka, 1 pelje, 2 porabljen
    waves, wi: 0, clock: 0, queue: [], warned: 0, total: waves.length ? waves[waves.length - 1].t : 1,
    skyT: steps(B.sky.first), last: { r: L.rows[0], x: 5 }, over: null, events: [],
    rust: L.rust.map(([r, c, s]) => ({ r, c, t: steps(s) })), haz: [], balls: [], rolls: [], fogOff: 0, stormT: steps(B.storm.first), repairs: L.repairs,
    crates: L.crates ? L.crates.map(([r, c, k, m]) => ({ r, c, k, m })) : null,
    rja: L.reverse ? L.reverse.rja : 0, goals: [], sendT: 0, round: 0,
    stats: { placed: {}, nPlaced: 0, lost: 0, mowersUsed: 0, kills: {}, nKills: 0, collected: 0, bolts: 0, missed: 0, seen: {}, bounce: 0, stolen: 0, sent: 0, repaired: 0 },
  };
  for (const [u, r, c, f] of L.pre) {
    if (needsBase(st, r, c, u) && !baseAt(st, r, c)) addUnit(st, L.roof ? 'nosilec' : 'splav', r, c, true);
    const o = addUnit(st, u, r, c, true);
    if (f != null) o.hp = Math.round(o.hp * f);
  }
  if (players) return setupPlayers(st, players, { own, send, shared, freeGrid, mid });
  if (L.given) setCards(st, L.given);
  else if (cards) setCards(st, cards);
  else if (!L.belt && !L.reverse) st.phase = 'izbira';
  return st;
}

/* ------------------------------------------------------------ več igralcev (3. del) */

/**
 * Igralci: st je denarnica igralca 0 (ingots, cards, rja, sendT, foes), st.pl[p − 1] denarnice ostalih.
 * own[r] = lastnik vrste (indeks igralca, -1 = vsi). V versusu so branilci side 'b', korozija 'k'.
 */
function setupPlayers(st, players, { own, send, shared, freeGrid, mid }) {
  const L = st.L, n = players.length;
  st.side = players[0].side || 'b';
  st.pl = players.slice(1).map(p => ({ side: p.side || 'b', ingots: L.start, cards: [], rja: 0, sendT: 0, foes: [], rjaT: 0 }));
  st.foes = []; st.rjaT = 0;
  const rows = st.L.size;
  st.mp = { n, own: own ? own.slice(0, rows) : Array(rows).fill(-1), send: send ? send.slice(0, rows) : null, shared: !!shared, freeGrid: !!freeGrid, mid: mid || '', gave: 0, alt: null };
  if (mid === 'izmenicno') {                                 // srednja vrsta izmenično: ob vsakem valu drugi lastnik
    const r = st.mp.own.findIndex(o => o === -2);
    const a = st.mp.own.find(o => o >= 0), b = st.mp.own.find(o => o >= 0 && o !== a);
    if (r >= 0 && b != null) { st.mp.alt = [r, a, b]; st.mp.own[r] = a; }
  }
  players.forEach((p, i) => {
    const w = walletOf(st, i);
    if (w.side === 'k') { w.rja = L.versus ? B.vs.rja0 : 0; w.ingots = 0; w.foes = (p.foes || []).filter(k => B.send[k] || B.vs.rigs[k]).map(k => ({ k, cd: steps(B.vs.cd0), max: steps(B.vs.cd0) })); }
    else if (p.cards) { w.cards = p.cards.filter(u => UNITS[u]).map(u => { const t = Math.min(UNITS[u].cd0, cdOf(st, u)); return { u, cd: steps(t), max: Math.max(1, steps(t)) }; }); }
  });
  if (L.versus) {
    st.vs = { broken: 0, need: L.versus.need, limit: steps(L.versus.limit), zone: L.versus.zone };
    for (const r of L.rows) addRig(st, 'sod', r, B.cols - 1, -1);
  }
  st.phase = 'igra';
  return st;
}
/** Denarnica igralca p (0 = stanje samo). */
export const walletOf = (st, p = 0) => (p > 0 && st.pl ? st.pl[p - 1] || st : st);
/** Kje so ingoti igralca p (skupni ingoti: vsi pri igralcu 0). */
export const purseOf = (st, p = 0) => (st.mp?.shared ? st : walletOf(st, p));
/** Stran igralca: 'b' branilec, 'k' korozija. */
export const sideOf = (st, p = 0) => walletOf(st, p).side || 'b';
/** Kdo sme graditi v vrsti r (co-op in branilci v versusu). */
export function mayBuild(st, r, p = 0) {
  if (!st.mp) return true;
  if (sideOf(st, p) === 'k') return false;
  if (st.mp.freeGrid) return true;
  const o = st.mp.own[r];
  return o == null || o < 0 || o === p;
}
/** Kdo sme pošiljati v vrsto r (korozija v versusu; own[r] je za branilce, sendOwn za korozijo). */
export function maySend(st, r, p = 0) {
  if (!st.mp) return true;
  const o = st.mp.send?.[r];
  return o == null || o < 0 || o === p;
}
/** Pogled za igralca p: isto stanje, njegova denarnica (HUD, vnos, avtopilot). Samo za branje. */
export function viewFor(st, p = 0) {
  if (!p && !st.mp?.shared) return st;
  const v = Object.create(st), w = walletOf(st, p);
  v.ingots = purseOf(st, p).ingots; v.cards = w.cards; v.rja = w.rja; v.sendT = w.sendT; v.foes = w.foes; v.side = w.side; v.me = p;
  return v;
}

/** Zgradba korozije (versus): sod (tarča), kotel (rja), lijak (rjavci). o = lastnik, -1 = nihče. */
export function addRig(st, k, r, c, o) {
  const d = B.vs.rigs[k];
  const g = { id: st.nid++, k, r, c, hp: d.hp, max: d.hp, t: steps(d.every || 0), o, hit: 0 };
  (st.rigs ||= []).push(g);
  return g;
}
export const rigAt = (st, r, c) => (st.rigs ? st.rigs.find(g => g.r === r && g.c === c) || null : null);
/** Najbolj leva zgradba korozije v vrsti med x0 in x1. */
function rigIn(st, r, x0, x1) {
  if (!st.rigs) return null;
  let best = null;
  for (const g of st.rigs) if (g.r === r && g.hp > 0 && g.c + 0.5 >= x0 && g.c + 0.3 <= x1 && (!best || g.c < best.c)) best = g;
  return best;
}
function hurtRig(st, g, dmg) {
  if (g.hp <= 0) return;
  g.hp -= dmg; g.hit = 4;
  if (g.hp > 0) return;
  ev(st, 'zgradba', { k: g.k, r: g.r, c: g.c, id: g.id });
  if (g.k === 'sod') st.vs.broken++;
}
/** Zakaj korozija na polje ne more postaviti zgradbe ('' = lahko). */
export function canRig(st, r, c, k, p = st.me || 0) {
  if (!st.vs || !B.vs.rigs[k] || k === 'sod' || sideOf(st, p) !== 'k') return 'kartica';
  if (!st.L.rows.includes(r) || c < st.vs.zone || c >= B.cols - 1 || rigAt(st, r, c) || unitAt(st, r, c) || !maySend(st, r, p)) return 'polje';
  const w = walletOf(st, p), f = w.foes.find(o => o.k === k);
  if (!f) return 'kartica';
  if (w.rja < B.vs.rigs[k].cost) return 'rja';
  return f.cd > 0 ? 'hladi' : '';
}
function stepVersus(st) {
  for (let p = 0; p < st.mp.n; p++) {
    const w = walletOf(st, p);
    if (w.side !== 'k') continue;
    for (const f of w.foes) if (f.cd > 0) f.cd--;
    if (++w.rjaT >= steps(1)) { w.rjaT = 0; w.rja = Math.min(B.vs.rjaMax, w.rja + B.vs.income + Math.floor(st.step / steps(60)) * B.vs.grow); }
  }
  for (const g of st.rigs) {
    if (g.hit > 0) g.hit--;
    if (g.hp <= 0 || g.k === 'sod' || --g.t > 0) continue;
    const d = B.vs.rigs[g.k];
    g.t = steps(d.every);
    if (g.k === 'kotel') { const w = walletOf(st, g.o); w.rja = Math.min(B.vs.rjaMax, w.rja + d.make); ev(st, 'rja', { r: g.r, c: g.c, v: d.make, p: g.o }); }
    else if (g.k === 'lijak') { addEnemy(st, d.spawn, g.r, g.c + 0.4); ev(st, 'lijak', { r: g.r, c: g.c }); }
  }
  if (st.rigs.some(g => g.hp <= 0)) st.rigs = st.rigs.filter(g => g.hp > 0);
}

export const costOf = (st, u) => st.L.costs?.[u] ?? UNITS[u].cost;
const cdOf = (st, u) => st.L.cds?.[u] ?? UNITS[u].cd;
function setCards(st, ids) {
  st.cards = ids.map(u => { const n = st.L.prep ? 0 : Math.min(UNITS[u].cd0, cdOf(st, u)); return { u, cd: steps(n), max: Math.max(1, steps(n)) }; });
  st.phase = st.L.prep && st.step === 0 ? 'priprava' : 'igra';
}

const ev = (st, t, o) => { st.events.push({ t, ...o }); };

/* ------------------------------------------------------------ pomožne */

/** Stroj na polju: najprej tisti na podlagi, sicer podloga. */
export const unitAt = (st, r, c) => { let b = null; for (const u of st.units) if (u.r === r && u.c === c) { if (!UNITS[u.u].base) return u; b = u; } return b; };
export const baseAt = (st, r, c) => { for (const u of st.units) if (u.r === r && u.c === c && UNITS[u.u].base) return u; return null; };
export const heapAt = (st, r, c) => { for (const h of st.heaps) if (h.r === r && h.c === c) return h; return null; };
export const rustAt = (st, r, c) => { for (const h of st.rust) if (h.r === r && h.c === c) return h; return null; };
export const crateAt = (st, r, c) => (st.crates ? st.crates.find(k => k.r === r && k.c === c) || null : null);
/** Zaklenjeno polje (urejevalnik): nanj se ne da graditi, rjavci hodijo čez. */
export const isClosed = (st, r, c) => st.L.closed.some(p => p[0] === r && p[1] === c);
export const isWater = (st, r) => st.L.water.includes(r);
/** Ali ta stroj na tem polju potrebuje podlago? */
export const needsBase = (st, r, c, id) => { const d = UNITS[id] || {}; return !d.base && !d.wet && !d.roll && (st.L.roof || isWater(st, r)); };
/** Rjavec leti (nad stroji in streli, razen tistih, ki zadenejo v zrak). */
export const flying = e => !!ENEMIES[e.k].fly && (e.k !== 'balon' || e.gear === 'balon');
const HIDDEN = new Set(['koplje', 'skace', 'leti', 'pleza', 'potop', 'prihaja']);
/** Rjavec, ki ga strel ali plamen lahko zadene (air: strel seže tudi v zrak). */
export const hittable = (e, air = false) => !HIDDEN.has(e.s) && !e.under && !(e.k === 'skrivac' && !e.seen) && (air || !flying(e));
const inRow = (e, r) => e.r === r || e.k === 'kolos';
/** Stroj, ki rjavca ustavi (talni, strjen kalup in prižgan termit ne). */
const blocks = u => !UNITS[u.u].ground && !UNITS[u.u].wet && !((u.u === 'kalup' || u.u === 'avtokalup') && u.arm) && !UNITS[u.u].fuse;

export function addUnit(st, id, r, c, pre = false) {
  const d = UNITS[id];
  const u = { id: st.nid++, u: id, r, c, hp: d.wall ? d.hp * st.L.wallMul : d.hp, t: 0, arm: false, lad: false, pre, life: 0, n: 0, hit: 0 };
  if (d.make) { u.t = steps(d.first); u.life = d.life ? steps(d.life) : 0; }
  else if (d.fuse) u.t = steps(d.fuse);
  else if (d.arm) u.t = steps(d.arm);
  else if (d.rate) u.t = steps(0.4);
  st.units.push(u);
  return u;
}

export function addEnemy(st, k, r, x = B.spawnX) {
  const d = ENEMIES[k];
  const e = {
    id: st.nid++, k, r, x, dir: -1, hp: Math.round(d.hp * st.L.hpMul), armor: Math.round((d.armor || 0) * st.L.hpMul), gear: d.gear || '',
    s: k === 'kopac' ? 'koplje' : 'hodi', t: 0, slow: 0, jumped: false, thrown: false, hit: 0, x0: 0, x1: 0, stun: 0,
  };
  if (k === 'plavalec') { e.under = true; e.n = steps(d.down); }
  else if (k === 'delovodja') e.n = steps(d.first);
  else if (k === 'plezalec') { e.s = 'pleza'; e.t = steps(d.climb); if (x === B.spawnX) e.x = 4.5 + Math.floor(next(st) * 3); }
  else if (k === 'kolos') { e.r = 2; e.x = B.boss.front; e.s = 'prihaja'; e.t = steps(B.boss.enter); e.n = 0; e.open = 0; }
  e.max = e.hp; e.amax = e.armor;
  st.enemies.push(e);
  st.stats.seen[k] = true;
  ev(st, 'prihod', { k, r: e.r, x: e.x, id: e.id });
  return e;
}

export function addDrop(st, r, x, v, { kind = 'ingot', fall = 0, o = null } = {}) {
  const d = { id: st.nid++, kind, r, x, v: kind === 'ingot' ? v * st.L.ingotMul : v, age: 0, fall };
  if (st.mp) d.o = kind === 'ingot' ? dropOwner(st, r, o) : -1;
  st.drops.push(d);
  ev(st, 'ingot', { id: d.id, r, x, kind, o: d.o });
  return d;
}

/** Škoda rjavcu. front: strel od spredaj (ščit in lestev ga vpijeta); sicer gre mimo ščita. */
export function hurt(st, e, dmg, front = false) {
  if (e.hp <= 0) return;
  e.hit = 4;
  if (e.gear === 'balon') {                               // balon poči: rjavec pade na tla in hodi naprej
    e.gear = ''; e.armor = 0;
    ev(st, 'balon', { r: e.r, x: e.x, id: e.id });
    return;
  }
  if (e.open > 0) dmg *= B.boss.mul;
  if (e.armor > 0 && (e.gear === 'celada' || e.gear === 'vedro' || e.gear === 'deznik' || (front && e.gear !== 'kramp'))) {
    const a = Math.min(e.armor, dmg);
    e.armor -= a; dmg -= a;
    if (e.armor <= 0) { ev(st, 'oprema', { k: e.k, gear: e.gear, r: e.r, x: e.x }); e.gear = ''; }
  }
  e.hp -= dmg;
}

/* ------------------------------------------------------------ ukazi */

/** Ali je polje prosto za stroj? id: kateri stroj (podloge, nadgradnje); brez njega navaden stroj. */
export function canPlaceAt(st, r, c, id = '', p = st.me || 0) {
  if (!Number.isInteger(c) || c < 0 || c >= B.cols || !st.L.rows.includes(r) || heapAt(st, r, c) || rustAt(st, r, c) || crateAt(st, r, c) || isClosed(st, r, c)) return false;
  if (st.L.boss && c >= B.cols - B.boss.cols) return false;
  if (st.mp && !mayBuild(st, r, p)) return false;
  if (st.vs && c >= st.vs.zone) return false;
  const d = UNITS[id] || {}, u = unitAt(st, r, c), wet = isWater(st, r);
  if (d.roll) return c < B.bowl.cols;
  if (d.over) return !!u && u.u === d.over;
  if (d.base) return !u && (d.base === 'voda' ? wet : st.L.roof);
  if (d.wet) return wet && !u;
  if (u && !UNITS[u.u].base) return false;
  if (st.L.roof || wet) return !!u && !d.ground && id !== 'kalup';
  return !u;
}
/** Zakaj stroja ni mogoče postaviti na polje: 'splav' | 'nosilec' (manjka podloga), 'nadgradnja' ali 'polje'. */
export function placeProblem(st, r, c, id, p = st.me || 0) {
  const inside = Number.isInteger(c) && c >= 0 && c < B.cols && st.L.rows.includes(r);
  if (inside && st.mp && !mayBuild(st, r, p)) return 'tuja';
  if (inside && st.vs && c >= st.vs.zone) return 'korozija';
  if (inside && UNITS[id].over) return 'nadgradnja';
  return inside && needsBase(st, r, c, id) && !unitAt(st, r, c) ? (st.L.roof ? 'nosilec' : 'splav') : 'polje';
}
/** Razlog, zakaj kartice ni mogoče igrati ('' = lahko). */
export function cardBlocked(st, card, p = st.me || 0) {
  if (card.cd > 0) return 'hladi';
  if (!st.L.endless && (p ? purseOf(st, p) : st).ingots < costOf(st, card.u)) return 'ingoti';
  return '';
}

function command(st, cmd) {
  if (!cmd) return;
  const p = st.mp && Number.isInteger(cmd.p) && cmd.p >= 0 && cmd.p < st.mp.n ? cmd.p : 0;
  const no = why => ev(st, 'napaka', { why, p });
  if (cmd.t === 'izberi') {
    if (st.phase !== 'izbira' || !Array.isArray(cmd.u)) return;
    const lock = (st.L.locked || []).filter(u => UNITS[u]);
    const ids = [...new Set([...lock, ...cmd.u])].filter(u => UNITS[u] && !UNITS[u].helper && (lock.includes(u) || !st.allowed || st.allowed.includes(u)) && (st.L.night || !UNITS[u].night)).slice(0, st.slots);
    if (ids.length) { setCards(st, ids); ev(st, 'zacetek', {}); }
    return;
  }
  if (cmd.t === 'zacni') { if (st.phase === 'priprava') { st.phase = 'igra'; st.cards = []; ev(st, 'zacetek', {}); } return; }
  if (st.phase !== 'igra' && !(st.phase === 'priprava' && (cmd.t === 'postavi' || cmd.t === 'odstrani'))) return;
  if (cmd.t === 'postavi') place(st, cmd, no, p);
  else if (cmd.t === 'odstrani') {
    const u = unitAt(st, cmd.r, cmd.c);
    if (!u || u.pre || (st.mp && (u.o ?? 0) !== p && !st.mp.freeGrid)) { no('polje'); return; }
    st.units.splice(st.units.indexOf(u), 1);
    if (st.phase === 'priprava') st.ingots += costOf(st, u.u);          // v pripravi se lahko premisliš
    ev(st, 'odstranjen', { u: u.u, r: u.r, c: u.c, p });
  } else if (cmd.t === 'poberi') {
    for (const id of (Array.isArray(cmd.ids) ? cmd.ids : [cmd.id]).slice(0, 60)) collect(st, id, p);
  } else if (cmd.t === 'podari') {
    const to = cmd.to;
    if (!st.mp || st.mp.shared || !Number.isInteger(to) || to < 0 || to >= st.mp.n || to === p || sideOf(st, to) !== sideOf(st, p)) return;
    const a = walletOf(st, p), b = walletOf(st, to), n = Math.min(B.gift, a.ingots);
    if (n <= 0) { no('ingoti'); return; }
    a.ingots -= n; b.ingots = Math.min(B.maxIngots, b.ingots + n); st.mp.gave += n;
    ev(st, 'podarjeno', { p, to, n });
  } else if (cmd.t === 'gradi') {
    const why = canRig(st, cmd.r, cmd.c, cmd.k, p);
    if (why) { no(why); return; }
    const w = walletOf(st, p), f = w.foes.find(o => o.k === cmd.k);
    w.rja -= B.vs.rigs[cmd.k].cost; f.cd = f.max = steps(B.vs.rigs[cmd.k].cd);
    const g = addRig(st, cmd.k, cmd.r, cmd.c, p);
    ev(st, 'zgrajen', { k: cmd.k, r: cmd.r, c: cmd.c, id: g.id, p });
  } else if (cmd.t === 'popravi') {
    const u = unitAt(st, cmd.r, cmd.c);
    if (!st.L.repairs || !u || u.hp >= UNITS[u.u].hp) { no('polje'); return; }
    if (st.repairs <= 0) { no('popravila'); return; }
    st.repairs--; st.stats.repaired++; u.hp = UNITS[u.u].hp;
    ev(st, 'popravljen', { r: u.r, c: u.c, id: u.id });
  } else if (cmd.t === 'razbij') {
    const k = crateAt(st, cmd.r, cmd.c);
    if (!k) return;
    st.crates = st.crates.filter(o => o !== k);
    ev(st, 'zaboj', { r: k.r, c: k.c, k: k.k });
    if (UNITS[k.k]) { st.belt.push(k.k); ev(st, 'trak', { u: k.k }); }
    else { const e = addEnemy(st, k.k, k.r, k.c + 0.5); if (e.s === 'hodi') { e.s = 'vstaja'; e.t = steps(0.5); } }
  } else if (cmd.t === 'poslji') {
    const why = canSend(st, cmd.r, cmd.k, p);
    if (why) { no(why); return; }
    const w = walletOf(st, p);
    w.rja -= B.send[cmd.k]; w.sendT = steps(B.reverse.cd); st.stats.sent++;
    if (st.vs) { const f = w.foes.find(o => o.k === cmd.k); f.cd = f.max = steps(B.vs.cd[cmd.k] ?? B.vs.cdOther); }
    const e = addEnemy(st, cmd.k, cmd.r, 9.2);
    ev(st, 'poslan', { r: cmd.r, k: cmd.k, id: e.id, p });
  }
}

function place(st, cmd, no, p = 0) {
  const card = st.L.belt ? null : walletOf(st, p).cards.find(k => k.u === cmd.u);
  const id = st.L.belt ? st.belt[cmd.i] : card?.u;
  if (!id) return;
  const d = UNITS[id];
  if (!canPlaceAt(st, cmd.r, cmd.c, id, p)) { no(placeProblem(st, cmd.r, cmd.c, id, p)); return; }
  if (card) {
    const why = cardBlocked(st, card, p);
    if (why) { no(why); return; }
    if (!st.L.endless) purseOf(st, p).ingots -= costOf(st, id);
    card.cd = st.phase === 'priprava' ? 0 : steps(cdOf(st, id));
    card.max = Math.max(1, card.cd);
  } else st.belt.splice(cmd.i, 1);
  st.stats.placed[id] = (st.stats.placed[id] || 0) + 1;
  if (!d.base) st.stats.nPlaced++;
  if (d.roll) { st.rolls.push({ id: st.nid++, k: id, x: cmd.c + 0.5, y: cmd.r, vr: 0, n: 0, got: [] }); ev(st, 'kolut', { r: cmd.r, c: cmd.c, u: id }); return; }
  const old = d.over ? unitAt(st, cmd.r, cmd.c) : null;
  if (old) st.units.splice(st.units.indexOf(old), 1);
  const u = addUnit(st, id, cmd.r, cmd.c, !!old?.pre);
  if (st.mp) u.o = p;
  ev(st, 'postavljen', { u: id, r: cmd.r, c: cmd.c, id: u.id, over: !!old, p });
}

/** Zakaj korozija rjavca ne more poslati ('' = lahko). Prebita vrsta rjavcev ne potrebuje več. */
export function canSend(st, r, k, p = st.me || 0) {
  const R = st.L.reverse, w = walletOf(st, p);
  if (st.vs) { if (sideOf(st, p) !== 'k' || !B.send[k] || !w.foes.some(f => f.k === k)) return 'kartica'; }
  else if (!R || !R.cards.includes(k) || !B.send[k]) return 'kartica';
  if (!st.L.rows.includes(r) || st.goals.includes(r) || (st.mp && !maySend(st, r, p))) return 'polje';
  const d = ENEMIES[k];
  if ((d.water && !isWater(st, r)) || (d.land && isWater(st, r))) return 'polje';
  if (w.rja < B.send[k]) return 'rja';
  if (st.vs) return w.foes.find(f => f.k === k).cd > 0 || w.sendT > 0 ? 'hladi' : '';
  return w.sendT > 0 ? 'hladi' : '';
}

/** Lastnik novega ingota: ločeni ingoti → lastnik stroja ali vrste, sicer nihče (-1). */
const dropOwner = (st, r, o) => (!st.mp || st.mp.shared ? -1 : o != null && o >= 0 ? o : st.mp.own[r] ?? -1);
function collect(st, id, p = 0) {
  const i = st.drops.findIndex(d => d.id === id);
  if (i < 0) return;
  const d = st.drops[i];
  if (st.mp && d.kind === 'ingot' && (sideOf(st, p) === 'k' || (d.o != null && d.o >= 0 && d.o !== p))) return;      // tuj ingot
  st.drops.splice(i, 1);
  if (d.kind === 'vijak') st.stats.bolts += d.v;
  else { const w = purseOf(st, d.o >= 0 ? d.o : p); w.ingots = Math.min(B.maxIngots, w.ingots + d.v); st.stats.collected += d.v; }
  ev(st, 'pobran', { id, r: d.r, x: d.x, v: d.v, kind: d.kind, fall: d.fall, p });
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
  if (st.sendT > 0) st.sendT--;
  if (st.pl) for (const w of st.pl) { for (const c of w.cards) if (c.cd > 0) c.cd--; if (w.sendT > 0) w.sendT--; }
  if (st.vs) stepVersus(st);
  if (st.fogOff > 0) st.fogOff--;
  if (st.L.hunt) stepHunt(st); else if (st.L.sky) stepSky(st);
  if (st.L.belt && !st.L.belt.hand) stepBelt(st);
  stepWaves(st);
  for (const u of st.units) stepUnit(st, u);
  stepShots(st);
  if (st.rolls.length) stepRolls(st);
  for (const e of st.enemies) if (e.hp > 0) stepEnemy(st, e);
  stepHazards(st);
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
/** Lov na ingote: dežujejo po vsej hali, rjavci jih kradejo. */
function stepHunt(st) {
  if (--st.skyT > 0) return;
  st.skyT = steps(B.hunt.every * (0.7 + next(st) * 0.6));
  addDrop(st, pick(st, st.L.rows), 0.5 + next(st) * 8, B.ingot, { fall: steps(1.2) });
}

function stepBelt(st) {
  if (--st.beltT > 0) return;
  st.beltT = steps(st.L.belt.every);
  if (st.belt.length >= B.belt.max) return;
  const pool = Object.entries(st.L.belt.pool);
  let w = next(st) * pool.reduce((s, p) => s + p[1], 0), id = pool[0][0];
  const base = L0(st);
  // prvi na traku je vedno stroj z največjo utežjo, da začetek ni odvisen od sreče
  if (st.stats.nPlaced + st.belt.length === 0) id = pool.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  else for (const [u, pw] of pool) { if ((w -= pw) <= 0) { id = u; break; } }
  if (base && st.belt.length >= 4 && !st.belt.includes(base)) id = base;       // brez podlage bi trak obtičal
  st.belt.push(id);
  ev(st, 'trak', { u: id });
}
const L0 = st => (st.L.roof ? 'nosilec' : st.L.water.length ? 'splav' : '');

function stepWaves(st) {
  if (st.wi < st.waves.length) {
    // prazno polje: naslednji val pride prej (čakanje je dolgočasno)
    const w = st.waves[st.wi];
    if (st.wi > 0 && !st.enemies.length && !st.queue.length && w.t - st.clock > B.wave.early) st.clock = w.t - B.wave.early;
    st.clock += DT;
    if (w.big && st.warned <= st.wi && w.t - st.clock <= B.wave.warn) { st.warned = st.wi + 1; ev(st, 'velikval', { last: st.wi === st.waves.length - 1 && !st.L.survival }); }
    if (st.clock >= w.t) {
      for (const e of w.list) st.queue.push({ n: steps(e.dt), k: e.k, r: e.r });
      st.wi++;
      ev(st, 'val', { n: st.wi, of: st.waves.length, big: w.big });
      if (st.mp?.alt) { const [r, a, b] = st.mp.alt; st.mp.own[r] = st.mp.own[r] === a ? b : a; ev(st, 'menjava', { r, p: st.mp.own[r] }); }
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

/* ------------------------------------------------------------ dim */

/** Prvi (decimalni) stolpec dima; B.cols = brez dima. Niha s časom in se premakne z vsakim valom. */
export function fogEdge(st) {
  if (!st.L.fog || st.fogOff > 0) return B.cols;
  const p = (st.step / B.hz % B.fog.period) / B.fog.period, tri = p < 0.5 ? p * 4 - 1 : 3 - p * 4;
  return B.cols - st.L.fog + tri * B.fog.sway - (st.wi % 2 ? B.fog.wave : 0);
}
const lit = (st, r, x) => st.units.some(u => u.u === 'reflektor' && Math.abs(u.r - r) <= UNITS.reflektor.light && Math.abs(u.c + 0.5 - x) <= UNITS.reflektor.light + 0.5);
/** Ali je polje skrito v dimu (le izris; streli delujejo normalno). */
export const fogged = (st, r, c) => c + 0.5 > fogEdge(st) && !lit(st, r, c + 0.5);

/* ------------------------------------------------------------ stroji */

/** Najbližji (najbolj levi) rjavec v vrsti med x0 in x1. */
function firstIn(st, r, x0, x1, air = false) {
  let best = null;
  for (const e of st.enemies) if (inRow(e, r) && e.hp > 0 && e.x >= x0 && e.x <= x1 && hittable(e, air) && (!best || e.x < best.x)) best = e;
  return best;
}
/** Desni rob dosega ravnega strelca (na strehi prvi greben). */
const reach = (st, u, d) => { const far = d.range ? u.c + 1 + d.range : B.shotMax; return st.L.roof ? Math.min(far, u.c + 1 + B.roof.flat) : far; };

function stepUnit(st, u) {
  if (u.hit > 0) u.hit--;
  if (u.hp <= 0) return;
  const d = UNITS[u.u];
  if (d.make) {
    if (st.L.reverse) return;
    if (u.life > 0 && --u.life === 0) { u.hp = 0; ev(st, 'prazen', { r: u.r, c: u.c, u: u.u }); return; }
    if (--u.t <= 0) {
      u.t = steps(d.every);
      addDrop(st, u.r, u.c + 0.3 + next(st) * 0.4, d.make, { o: u.o });
      ev(st, 'celica', { r: u.r, c: u.c, id: u.id });
    }
    return;
  }
  if (d.shoot) { stepShooter(st, u, d); return; }
  if (d.lob) { stepLobber(st, u, d); return; }
  switch (u.u) {
    case 'termit':
      if (--u.t > 0) return;
      u.hp = 0;
      boom(st, u.r, u.c, d.dmg);
      return;
    case 'stolp':
      if (--u.t > 0) return;
      u.hp = 0;
      for (const e of st.enemies) if (e.k !== 'kolos' && e.s !== 'koplje') { e.stun = steps(d.stun); e.slow = Math.max(e.slow, steps(d.slow)); }
      for (const b of st.balls) ev(st, 'pogasen', { r: b.r, x: b.x });
      st.balls = [];
      ev(st, 'zmrzal', { r: u.r, c: u.c });
      return;
    case 'odsesovalnik':
      if (--u.t > 0) return;
      u.hp = 0;
      for (const e of st.enemies) if (flying(e)) { e.hp = 0; e.run = true; }
      st.fogOff = steps(d.clear);
      ev(st, 'posesan', { r: u.r, c: u.c });
      return;
    case 'crpalka': {
      const e = st.enemies.find(o => o.r === u.r && o.hp > 0 && !flying(o) && o.s !== 'pleza' && o.x > u.c - 0.2 && o.x < u.c + 1.35);
      if (!e) return;
      u.hp = 0; e.hp = 0; e.run = true;
      ev(st, 'srk', { r: u.r, c: u.c, x: e.x });
      return;
    }
    case 'kalup': case 'avtokalup': {
      if (!u.arm) { if (--u.t <= 0) { u.arm = true; ev(st, 'strjen', { r: u.r, c: u.c }); } return; }
      if (!firstIn(st, u.r, u.c - 0.05, u.c + 1.1)) return;
      for (const o of st.enemies) if (o.r === u.r && Math.abs(o.x - (u.c + 0.5)) <= 0.75 && hittable(o)) hurt(st, o, d.dmg);
      if (d.refill) { u.arm = false; u.t = steps(d.refill); } else u.hp = 0;
      ev(st, 'kalup', { r: u.r, c: u.c });
      return;
    }
    case 'trak': case 'valj': {
      let on = false;
      for (const e of st.enemies) if (e.r === u.r && e.hp > 0 && e.x > u.c - 0.15 && e.x < u.c + 1.15 && hittable(e)) {
        if (d.spike && e.k === 'valjar') {
          e.hp = 0; ev(st, 'preboden', { r: u.r, c: u.c, x: e.x });
          u.hp -= d.spike; if (u.hp <= 0) { lose(st, u); return; }
          continue;
        }
        const h = e.hit; hurt(st, e, d.dps * DT); e.hit = h; on = true;
      }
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
      const x1 = reach(st, u, d);
      const g = st.rigs ? rigIn(st, u.r, u.c, x1) : null;
      if (!firstIn(st, u.r, u.c, x1) && !g) return;
      u.t = steps(d.rate);
      for (const e of st.enemies) if (inRow(e, u.r) && e.x >= u.c && e.x <= x1 && hittable(e)) hurt(st, e, d.dmg);
      if (g) hurtRig(st, g, d.dmg);
      ev(st, 'plamen', { r: u.r, c: u.c, id: u.id, x1 });
      return;
    }
    case 'iskrilnik': spark(st, u, d); return;
    case 'magnet':
      if (u.t > 0) u.t--; else magnet(st, u, d);
      return;
    default:
  }
}

/** Iskra: prvi rjavec v vrsti, od njega na najbližje sosede (tudi druge vrste in zrak). */
function spark(st, u, d) {
  if (u.t > 0) { u.t--; return; }
  let e = firstIn(st, u.r, u.c, reach(st, u, d), true);
  if (!e) return;
  u.t = steps(d.rate);
  const pts = [], got = [];
  let dmg = d.dmg;
  while (e) {
    const from = e;
    hurt(st, e, dmg); pts.push([e.r, e.x]); got.push(e.id); dmg *= d.fall; e = null;
    let bd = d.chainR * d.chainR;
    if (got.length <= d.chain) for (const o of st.enemies) {
      if (o.hp <= 0 || o.k === 'kolos' || got.includes(o.id) || !hittable(o, true)) continue;
      const dx = o.x - from.x, dr = o.r - from.r, q = dx * dx + dr * dr;
      if (q <= bd) { bd = q; e = o; }
    }
  }
  ev(st, 'iskra', { r: u.r, c: u.c, id: u.id, pts });
}

/** Eksplozija 3 × 3 (termit, termitni kolut). */
function boom(st, r, c, dmg) {
  ev(st, 'pok', { r, c });
  for (const e of st.enemies) if ((Math.abs(e.r - r) <= 1 || e.k === 'kolos') && e.x >= c - 1 && e.x <= c + 2 && e.s !== 'koplje' && e.s !== 'prihaja') hurt(st, e, dmg);
  for (const h of st.heaps) if (Math.abs(h.r - r) <= 1 && Math.abs(h.c - c) <= 1) { h.hp = 0; ev(st, 'kup', { r: h.r, c: h.c }); }
  st.heaps = st.heaps.filter(h => h.hp > 0);
}

function stepShooter(st, u, d) {
  if (u.n > 0 && --u.n % steps(d.gap) === 0) shoot(st, u, d);      // dvojna, štirikratna: ostali profili takoj za prvim
  if (u.t > 0) { u.t--; return; }
  const x1 = reach(st, u, d);
  let go = !!firstIn(st, u.r, u.c, x1, d.up) || (!!st.rigs && !!rigIn(st, u.r, u.c, x1));
  if (!go && d.fan) go = [-1, 1].some(k => st.L.rows.includes(u.r + k) && firstIn(st, u.r + k, u.c, x1, d.up));
  if (!go && d.ring) go = !!firstIn(st, u.r, -0.5, u.c, true) || st.enemies.some(e => e.hp > 0 && e.k !== 'kolos' && hittable(e, true) && Math.abs(e.x - u.c - 0.5) < 0.6);
  if (!go) return;
  u.t = steps(d.rate);
  shoot(st, u, d);
  if (d.burst) u.n = steps(d.gap) * (d.burst - 1);
}

function shoot(st, u, d) {
  const end = st.L.roof ? reach(st, u, d) + 0.1 : d.range ? u.c + 1.3 + d.range : B.cols + 0.4;
  const add = (r, o) => st.shots.push({ id: st.nid++, k: d.shoot, r, x: u.c + 0.6, dmg: d.dmg, slow: d.slow ? steps(d.slow) : 0, end, ...(d.up ? { air: true } : {}), ...o });
  add(u.r, d.pierce ? { got: [] } : null);
  if (d.fan) for (const k of [-1, 1]) if (st.L.rows.includes(u.r + k)) add(u.r + k, { y: u.r });
  if (d.ring) { add(u.r, { dx: -1, x: u.c + 0.4 }); add(u.r, { vr: -1, y: u.r, x: u.c + 0.5 }); add(u.r, { vr: 1, y: u.r, x: u.c + 0.5 }); }
  ev(st, 'strel', { r: u.r, c: u.c, u: u.u, id: u.id });
}

/** Metalec: meri v najbližjega v vrsti in pošlje kos tja, kjer bo ob pristanku. */
function stepLobber(st, u, d) {
  if (u.t > 0) { u.t--; return; }
  const e = firstIn(st, u.r, u.c - 0.2, B.shotMax, d.up);
  if (!e) {
    const g = st.rigs ? rigIn(st, u.r, u.c, B.shotMax) : null;
    if (!g) return;
    u.t = steps(d.rate);
    st.shots.push({ id: st.nid++, k: d.lob, r: u.r, x: u.c + 0.5, x0: u.c + 0.5, x1: g.c + 0.5, t: steps(d.air), T: steps(d.air), dmg: d.dmg, splash: 0, stun: 0, air: false, tid: -1, lob: true, rig: g.id });
    ev(st, 'strel', { r: u.r, c: u.c, u: u.u, id: u.id });
    return;
  }
  u.t = steps(d.rate);
  u.n = (u.n + 1) % (d.nth || 1);
  const T = steps(d.air), walks = (e.s === 'hodi' && !e.stun) || flying(e);
  const x1 = e.x + (walks ? ENEMIES[e.k].speed * (e.slow ? B.slow.factor : 1) * d.air * e.dir : 0);
  st.shots.push({ id: st.nid++, k: d.lob, r: u.r, x: u.c + 0.5, x0: u.c + 0.5, x1, t: T, T, dmg: d.dmg, splash: d.splashDmg || 0, stun: d.stun && u.n === 0 ? steps(d.stun) : 0, air: !!d.up, tid: e.id, lob: true });
  ev(st, 'strel', { r: u.r, c: u.c, u: u.u, id: u.id });
}
/** Dežnik ščiti svoje in sosednja polja pred kosi od zgoraj. */
const umbrella = (st, r, x) => st.enemies.find(e => e.gear === 'deznik' && e.hp > 0 && Math.abs(e.r - r) <= 1 && Math.abs(e.x - x) <= ENEMIES.deznik.cover) || null;

function land(st, s) {
  if (s.rig) { const g = st.rigs?.find(o => o.id === s.rig && o.hp > 0); ev(st, 'pristal', { r: s.r, x: s.x1, k: s.k, hit: !!g, gear: '', e: g?.k }); if (g) hurtRig(st, g, s.dmg); return; }
  let e = st.enemies.find(o => o.id === s.tid && o.hp > 0 && inRow(o, s.r) && hittable(o, s.air) && Math.abs(o.x - s.x1) < 0.9) || null;
  if (!e) e = firstIn(st, s.r, s.x1 - 0.45, s.x1 + 0.45, s.air);
  const um = umbrella(st, s.r, e ? e.x : s.x1);
  if (um && um !== e && e && e.k !== 'kolos') { ev(st, 'odbit', { r: um.r, x: um.x }); return; }
  const x = e ? e.x : s.x1;
  ev(st, 'pristal', { r: s.r, x, k: s.k, hit: !!e, gear: e?.gear || '', e: e?.k });
  if (e) {
    hurt(st, e, s.dmg);
    if (s.stun && e.k !== 'kolos') { e.stun = Math.max(e.stun, s.stun); ev(st, 'pribit', { r: e.r, x }); }
  }
  if (s.splash) for (const o of st.enemies) if (o !== e && o.hp > 0 && o.k !== 'kolos' && Math.abs(o.r - s.r) <= 1 && Math.abs(o.x - x) <= 1.1 && hittable(o)) hurt(st, o, s.splash);
}

const STEEL = new Set(['celada', 'vedro', 'scit', 'lestev', 'kramp', 'deznik']);
function magnet(st, u, d) {
  const cx = u.c + 0.5;
  const pulled = (gear, r, x) => { u.t = steps(gear === 'odpad' ? d.heap : d.reload); ev(st, 'magnet', { r: u.r, c: u.c, gear, er: r, ex: x, id: u.id }); };
  let best = null, bd = 1e9;
  for (const e of st.enemies) {
    if (e.hp <= 0 || !STEEL.has(e.gear) || Math.abs(e.r - u.r) > d.rows) continue;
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
    if (s.lob) {
      if (--s.t <= 0) land(st, s); else { s.x = s.x0 + (s.x1 - s.x0) * (1 - s.t / s.T); keep.push(s); }
      continue;
    }
    const x0 = s.x;
    let e;
    if (s.vr) {                                             // krožni ventilator: v sosednje vrste
      s.y += s.vr * v * 0.8;
      e = st.enemies.find(o => o.hp > 0 && o.k !== 'kolos' && o.r !== s.r && Math.abs(o.r - s.y) < 0.3 && Math.abs(o.x - s.x) < 0.6 && hittable(o, true)) || null;
      if (!e) { if (s.y > -0.7 && s.y < st.L.size - 0.3) keep.push(s); continue; }
    } else if (s.dx) {                                      // krožni ventilator: nazaj
      s.x -= v;
      e = firstIn(st, s.r, s.x - 0.28, x0 + 0.3, s.air);
      if (!e) { if (s.x > -0.4) keep.push(s); continue; }
    } else {
      s.x += v;
      if (s.y != null && s.y !== s.r) { const dy = s.r - s.y; s.y = Math.abs(dy) < 0.12 ? s.r : s.y + (dy > 0 ? 0.12 : -0.12); }
      if (s.got) {                                          // ekstruder: prebije vse
        for (const o of st.enemies) if (inRow(o, s.r) && o.hp > 0 && o.x >= x0 - 0.3 && o.x <= s.x + 0.28 && hittable(o, s.air) && !s.got.includes(o.id)) { s.got.push(o.id); hurt(st, o, s.dmg, true); ev(st, 'zadetek', { r: s.r, x: o.x, k: s.k, gear: o.gear, e: o.k }); }
        const g = st.rigs ? rigIn(st, s.r, x0 - 0.3, s.x + 0.28) : null;
        if (g) { hurtRig(st, g, s.dmg); ev(st, 'zadetek', { r: s.r, x: g.c + 0.5, k: s.k, gear: '', e: g.k }); continue; }
        if (s.x < s.end) keep.push(s);
        continue;
      }
      e = firstIn(st, s.r, x0 - 0.3, s.x + 0.28, s.air);
    }
    if (e) {
      const front = !s.dx && !s.vr, shield = front && e.armor > 0 && (e.gear === 'scit' || e.gear === 'lestev');
      hurt(st, e, s.dmg, front);
      if (s.slow && !shield && e.k !== 'kolos') { if (!e.slow) ev(st, 'mraz', { r: e.r, x: e.x }); e.slow = s.slow; }
      ev(st, 'zadetek', { r: e.k === 'kolos' ? s.r : e.r, x: e.x, k: s.k, gear: e.gear, e: e.k });
    } else if (st.rigs && !s.dx && !s.vr && (e = rigIn(st, s.r, x0 - 0.3, s.x + 0.28))) { hurtRig(st, e, s.dmg); ev(st, 'zadetek', { r: s.r, x: e.c + 0.5, k: s.k, gear: '', e: e.k }); }
    else if (s.x < s.end) keep.push(s);
    else if (st.L.roof) ev(st, 'greben', { r: s.r, x: s.x });
  }
  st.shots = keep;
}

/** Kegljanje: koluti se kotalijo desno in se od rjavcev odbijajo v sosednje vrste. */
function stepRolls(st) {
  const v = B.bowl.speed * DT, keep = [];
  for (const o of st.rolls) {
    o.x += v; o.y += o.vr * v;
    if (o.y < 0) { o.y = 0; o.vr = 1; } else if (o.y > st.L.size - 1) { o.y = st.L.size - 1; o.vr = -1; }
    let gone = o.x > B.cols + 0.6;
    for (const e of st.enemies) {
      if (gone || e.hp <= 0 || o.got.includes(e.id) || !hittable(e) || Math.abs(e.x - o.x) > B.bowl.r || Math.abs(e.r - o.y) > B.bowl.r) continue;
      o.got.push(e.id);
      if (o.k === 'termkolut') { boom(st, Math.round(o.y), Math.max(0, Math.min(8, Math.floor(o.x))), UNITS.termkolut.dmg); gone = true; break; }
      hurt(st, e, UNITS[o.k].dmg);
      ev(st, 'kegelj', { r: e.r, x: e.x, n: o.n });
      if (e.hp <= 0 && o.n > 0) st.stats.bounce++;
      o.n++;
      if (o.k === 'kolut') { o.vr = o.vr ? -o.vr : o.y < 0.5 ? 1 : o.y > st.L.size - 1.5 ? -1 : next(st) < 0.5 ? -1 : 1; break; }
    }
    if (!gone) keep.push(o);
  }
  st.rolls = keep;
}

/* ------------------------------------------------------------ rjavci */

/** Stroj na polju pred rjavcem (v smeri hoje). */
function ahead(st, e) {
  const u = unitAt(st, e.r, Math.floor(e.x + e.dir * 0.32));
  return u && u.hp > 0 && blocks(u) ? u : null;
}

function lose(st, u) {
  st.stats.lost++;
  if (st.L.reverse && UNITS[u.u].make) { st.rja += B.reverse.cell; ev(st, 'rja', { r: u.r, c: u.c, v: B.reverse.cell }); }
  ev(st, 'unicen', { u: u.u, r: u.r, c: u.c });
}
function bite(st, u, dmg) {
  if (u.hp <= 0) return;
  u.hp -= dmg; u.hit = 4;
  if (u.hp <= 0) lose(st, u);
}

function stepEnemy(st, e) {
  const d = ENEMIES[e.k];
  if (e.hit > 0) e.hit--;
  if (e.k === 'kolos') { stepBoss(st, e); return; }
  let f = 1;
  if (e.stun > 0) { e.stun--; return; }
  if (e.slow > 0) { e.slow--; f = d.slowHalf ? (1 + B.slow.factor) / 2 : B.slow.factor; }
  f *= st.L.speedMul;

  if (e.s === 'koplje') {
    e.x -= d.dig * DT;
    if (e.x <= 0.5) { e.x = 0.5; e.s = 'vstaja'; e.t = steps(d.rise); e.dir = 1; ev(st, 'kopac', { r: e.r, x: e.x }); }
    return;
  }
  if (e.s === 'vstaja') { if (--e.t <= 0) e.s = 'hodi'; return; }
  if (e.s === 'pleza') { if (--e.t <= 0) { e.s = 'vstaja'; e.t = steps(0.4); ev(st, 'splezal', { r: e.r, x: e.x }); } return; }
  if (e.s === 'skace' || e.s === 'leti' || e.s === 'potop') {
    e.t--;
    const T = e.s === 'leti' ? steps(1) : e.s === 'potop' ? steps(d.dive) : steps(d.jump);
    e.x = e.x0 + (e.x1 - e.x0) * (1 - e.t / T);
    if (e.t <= 0) { e.x = e.x1; e.s = 'hodi'; }
    return;
  }
  if (flying(e)) { e.x += e.dir * d.speed * f * DT; return; }
  if (SPECIAL[e.k]?.(st, e, d, f)) return;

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
  const sp = d.speed2 && (e.jumped || e.k === 'balon') ? d.speed2 : d.speed;
  e.x += e.dir * sp * f * climb * DT;
  if (e.dir > 0 && e.x > B.cols + 0.2) e.dir = -1;      // kopač pride do desnega roba in se obrne
}

/** Skok čez stroj (skakač prvega, vzmetnik vsakega) ali potop pod prvim (potapljač). → true = korak je opravljen */
function jump(st, e, d) {
  if (e.jumped) return false;
  const c = Math.floor(e.x - 0.5), u = unitAt(st, e.r, c);
  if (!u || u.hp <= 0 || UNITS[u.u].ground || UNITS[u.u].wet) return false;
  const go = (s, T) => { e.s = s; e.t = steps(T); e.x0 = e.x; e.x1 = c - 0.3; };
  if (e.k === 'potapljac') { e.jumped = true; go('potop', d.dive); ev(st, 'potop', { r: e.r, x: e.x }); return true; }
  if (UNITS[u.u].tall) { e.jumped = true; ev(st, 'odboj', { r: e.r, x: e.x }); return false; }
  if (e.k === 'skakac') e.jumped = true;
  go('skace', d.jump); ev(st, 'skok', { r: e.r, x: e.x });
  return true;
}

/** Posebnosti rjavcev pred hojo in grizenjem. Vrne true, če je korak s tem opravljen. */
const SPECIAL = {
  skakac: jump, vzmetnik: jump, potapljac: jump,
  velikan(st, e, d) {                                     // na polovici moči vrže malega rjavca
    if (e.thrown || e.hp > e.max / 2 || e.x <= d.throwX + 1) return false;
    e.thrown = true;
    const m = addEnemy(st, 'mali', e.r, e.x - 0.4);
    m.s = 'leti'; m.t = steps(1); m.x0 = m.x; m.x1 = d.throwX;
    ev(st, 'met', { r: e.r, x: e.x });
    return false;
  },
  kislina(st, e, d, f) {                                  // brizga z razdalje
    let target = null;
    for (const u of st.units) if (u.r === e.r && u.hp > 0 && blocks(u) && u.c + 1 <= e.x + 0.35 && e.x - (u.c + 1) <= d.range && (!target || u.c > target.c || (u.c === target.c && UNITS[target.u].base))) target = u;
    if (!target || e.x > B.shotMax - 0.3) { e.s = 'hodi'; return false; }      // ne brizga izza roba, kjer ga strel ne doseže
    e.s = 'brizga';
    e.t += f;
    if (e.t >= steps(d.spit)) { e.t = 0; ev(st, 'kislina', { r: e.r, x: e.x, c: target.c }); bite(st, target, d.acid); }
    return true;
  },
  plavalec(st, e, d) {                                    // izmenično pod vodo in na gladini, med grizenjem vedno na gladini
    if (e.s === 'grize') { e.under = false; e.n = steps(0.8); } else if (--e.n <= 0) { e.under = !e.under; e.n = steps(e.under ? d.down : d.up); ev(st, 'plusk', { r: e.r, x: e.x, up: !e.under }); }
    return false;
  },
  skrivac(st, e, d) {                                     // razkrije ga reflektor, razkajen dim ali bližina stroja
    if (!e.seen && (st.fogOff > 0 || e.x < 2.5 || lit(st, e.r, e.x) || st.units.some(u => u.r === e.r && e.x > u.c && e.x - u.c - 1 <= d.near))) { e.seen = true; ev(st, 'razkrit', { r: e.r, x: e.x }); }
    return false;
  },
  delovodja(st, e, d) {                                   // pokliče tri male rjavce
    if (e.x >= 8.8 || --e.n > 0) return false;
    e.n = steps(d.call);
    for (const r of [e.r - 1, e.r, e.r + 1]) if (st.L.rows.includes(r)) addEnemy(st, 'mali', r, Math.min(9.3, e.x + (r === e.r ? 0.7 : 0.35)));
    ev(st, 'pisk', { r: e.r, x: e.x });
    return false;
  },
  valjar(st, e, d, f) {                                   // zmečka vse in pušča sled rje
    const u = ahead(st, e), c = Math.floor(e.x);
    if (u) { ev(st, 'udarec', { r: e.r, c: u.c }); bite(st, u, 1e6); }
    if (e.x - c < 0.5 && c >= 0 && c < B.cols) { const h = rustAt(st, e.r, c); if (h) h.t = steps(d.rust); else st.rust.push({ r: e.r, c, t: steps(d.rust) }); }
    e.x -= d.speed * f * DT;
    return true;
  },
};

/* ------------------------------------------------------------ šef, strele, kisline */

/** Faza šefa 0–2 po preostalem HP. */
export const bossPhase = e => (e.hp > e.max * 0.66 ? 0 : e.hp > e.max * 0.33 ? 1 : 2);
const topUnits = st => st.units.filter(u => !UNITS[u.u].base && !UNITS[u.u].once && u.hp > 0);
const hazard = (st, k, u, warn) => st.haz.push({ id: st.nid++, k, r: u.r, c: u.c, t: steps(warn), T: steps(warn) });

function stepBoss(st, e) {
  const S = B.boss;
  if (e.s === 'prihaja') { if (--e.t <= 0) { e.s = 'sef'; e.t = steps(S.first); } return; }
  if (e.open > 0) { if (--e.open === 0) { e.t = steps(2); ev(st, 'zaprt', {}); } return; }
  if (--e.t > 0) return;
  const ph = bossPhase(e), tops = topUnits(st);
  if (++e.n > S.openAfter) { e.n = 0; e.open = steps(S.open); ev(st, 'preobremenjen', {}); return; }
  e.t = steps(S.every[ph]);
  let a = e.n === 1 ? 'poslji' : pick(st, ph === 0 ? ['poslji', 'sod', 'poslji'] : ['poslji', 'sod', 'krogla', 'strela']);
  if (!tops.length) a = 'poslji';
  if (a === 'poslji') for (let i = 0; i < S.count[ph]; i++) addEnemy(st, pick(st, S.send[ph]), pick(st, st.L.rows), S.front - 0.2 - i * 0.15);
  else if (a === 'krogla') st.balls.push({ id: st.nid++, r: pick(st, tops).r, x: S.front - 0.3, n: S.ball.n });
  else hazard(st, a, pick(st, tops), S.warn);
  ev(st, 'napad', { a });
}

function stepHazards(st) {
  if (st.L.storm && (!st.L.survival || st.round > 0) && --st.stormT <= 0) {
    st.stormT = steps(st.L.storm * (0.8 + next(st) * 0.4));
    const tops = topUnits(st);
    if (tops.length) { hazard(st, 'strela', pick(st, tops), B.storm.warn); ev(st, 'napad', { a: 'strela' }); }
  }
  if (st.haz.length) {
    const keep = [];
    for (const h of st.haz) {
      if (--h.t > 0) { keep.push(h); continue; }
      if (h.k === 'strela') {
        const g = UNITS.strelovod.guard, rod = st.units.find(u => u.u === 'strelovod' && u.hp > 0 && Math.abs(u.r - h.r) <= g && Math.abs(u.c - h.c) <= g);
        if (rod) { ev(st, 'strela', { r: rod.r, c: rod.c, rod: true }); bite(st, rod, UNITS.strelovod.zap); continue; }
      }
      ev(st, h.k === 'strela' ? 'strela' : 'sodpok', { r: h.r, c: h.c });
      const u = unitAt(st, h.r, h.c);
      if (u && !UNITS[u.u].base) bite(st, u, 1e6);
    }
    st.haz = keep;
  }
  if (st.balls.length) {
    for (const b of st.balls) {
      b.x -= B.boss.ball.speed * DT;
      const u = unitAt(st, b.r, Math.floor(b.x));
      if (u && !UNITS[u.u].base && !UNITS[u.u].fuse && u.hp > 0) { bite(st, u, 1e6); ev(st, 'razzrt', { r: b.r, c: u.c }); b.n--; }
    }
    st.balls = st.balls.filter(b => b.n > 0 && b.x > -0.3);
  }
  if (st.rust.length) { for (const h of st.rust) h.t--; if (st.rust.some(h => h.t <= 0)) st.rust = st.rust.filter(h => h.t > 0); }
}

function stepMowers(st) {
  for (const m of st.mowers) {
    if (m.s !== 1) continue;
    m.x += B.mower.speed * DT;
    for (const e of st.enemies) if (e.r === m.r && e.hp > 0 && e.k !== 'kolos' && !HIDDEN.has(e.s) && e.x >= m.x - 0.9 && e.x <= m.x + 0.5) { e.hp = 0; e.run = true; }
    if (m.x > B.cols + 1) m.s = 2;
  }
  for (const e of st.enemies) {
    if (e.hp <= 0 || e.dir > 0 || e.x > B.entryX) continue;
    if (st.L.reverse || (st.vs && st.mowers.find(o => o.r === e.r)?.s === 2)) {      // cilj korozije: levi rob vrste (versus: ko viličarja ni več)
      e.hp = 0; e.run = true; e.in = true;
      if (!st.goals.includes(e.r)) { st.goals.push(e.r); ev(st, 'prebito', { r: e.r }); }
      continue;
    }
    const m = st.mowers.find(o => o.r === e.r);
    if (m?.s === 0) { m.s = 1; st.stats.mowersUsed++; ev(st, 'vilicar', { r: m.r }); }
    else if (m?.s === 1) { e.hp = 0; e.run = true; }
    else if (!st.over) end(st, false, 'vdor', e);
  }
}

function cleanup(st) {
  let dead = false;
  if (st.enemies.some(e => e.k === 'kolos' && e.hp <= 0)) {          // šef pade: vse ostalo razpade z njim
    for (const e of st.enemies) if (e.hp > 0) { e.hp = 0; e.run = true; }
    st.queue = []; st.wi = st.waves.length; st.haz = []; st.balls = [];
  }
  for (const e of st.enemies) {
    if (e.hp > 0) continue;
    dead = true;
    if (e.in) continue;
    st.stats.kills[e.k] = (st.stats.kills[e.k] || 0) + 1;
    st.stats.nKills++;
    const x = Math.max(0.3, Math.min(8.7, e.x));
    ev(st, 'smrt', { k: e.k, r: e.r, x: e.x, id: e.id, run: !!e.run });
    if (!st.L.endless && !st.L.reverse && !st.vs && e.k !== 'mali' && next(st) < B.bolt.chance) addDrop(st, e.r, x, 1, { kind: 'vijak' });
    st.last = { r: e.r, x };
  }
  if (dead) st.enemies = st.enemies.filter(e => e.hp > 0);
  if (st.units.some(u => u.hp <= 0)) st.units = st.units.filter(u => u.hp > 0);
}

function stepDrops(st) {
  const life = steps(st.L.hunt ? B.hunt.life : B.drop.life), help = steps(st.fast ? B.perks.fastHelper : B.drop.helperAfter);
  const gone = [], auto = [];
  for (const d of st.drops) {
    if (d.fall > 0) { d.fall--; continue; }
    d.age++;
    if (st.L.hunt && d.kind === 'ingot' && st.enemies.some(e => e.r === d.r && e.hp > 0 && e.s !== 'koplje' && Math.abs(e.x - d.x) < B.hunt.steal)) { d.stolen = true; gone.push(d); } else if (st.helper && d.age >= help) auto.push(d);
    else if (d.age >= life) gone.push(d);
  }
  for (const d of auto) collect(st, d.id, d.o >= 0 ? d.o : 0);
  if (gone.length) {
    for (const d of gone) {
      if (d.stolen) { st.stats.stolen += d.v; ev(st, 'ukraden', { id: d.id, r: d.r, x: d.x }); continue; }
      if (d.kind === 'ingot') st.stats.missed += d.v;
      ev(st, 'zbledel', { id: d.id, kind: d.kind, r: d.r, x: d.x });
    }
    st.drops = st.drops.filter(d => !gone.includes(d));
  }
}

function end(st, won, reason, e) {
  if (won) for (const d of [...st.drops]) if (d.kind === 'vijak') collect(st, d.id);   // vijakov ob zmagi ne izgubiš
  st.over = { won, reason, step: st.step, r: e ? e.r : st.last.r };
  if (st.vs) st.over.side = won ? 'b' : 'k';
  ev(st, won ? 'zmaga' : 'poraz', { r: st.over.r, x: won ? st.last.x : 0, reason });
}

function checkEnd(st) {
  if (st.over) return;
  const L = st.L, quiet = !st.queue.length && !st.enemies.length;
  if (L.protect && st.units.reduce((n, u) => n + (u.pre && !UNITS[u.u].base ? 1 : 0), 0) < L.protect) { end(st, false, 'varovani'); return; }
  if (st.vs) {                                           // versus: korozija prebije need vrst, branilec uniči need sodov ali zdrži
    if (st.goals.length >= st.vs.need) end(st, false, 'vdor');
    else if (st.vs.broken >= st.vs.need) end(st, true, 'sodi');
    else if (st.step >= st.vs.limit) end(st, true, 'cas');
    return;
  }
  if (L.reverse) {
    if (st.goals.length === L.rows.length) end(st, true, '');
    else if (quiet && st.rja < Math.min(...L.reverse.cards.map(k => B.send[k]))) end(st, false, 'rja');
    return;
  }
  if (st.crates) { if (!st.crates.length && quiet) end(st, true, ''); return; }
  if (L.hunt && st.stats.collected >= L.hunt.goal) { end(st, true, ''); return; }
  if (st.wi >= st.waves.length && quiet) {
    if (L.hunt) end(st, false, 'cas');
    else if (L.survival) breakTime(st);
    else end(st, true, '');
  }
}

/* ------------------------------------------------------------ Preživetje */

/** Premor po petih valovih: postavljeni stroji ostanejo, igralec izbere nove kartice. */
function breakTime(st) {
  for (const d of [...st.drops]) collect(st, d.id, d.o >= 0 ? d.o : 0);
  st.round++;
  st.phase = 'premor';
  st.shots = []; st.haz = [];
  ev(st, 'premor', { round: st.round });
}
/** Koliko valov je igralec preživel (val šteje, ko pride naslednji ali premor). */
export const survived = st => st.round * B.surv.chunk + (st.phase === 'igra' ? Math.max(0, st.wi - 1) : 0);
/** Nadaljuj z naslednjim krogom (raw = survivalLevel(teren, krog)); sledi faza 'izbira'. */
export function nextRound(st, raw, seed) {
  if (st.phase !== 'premor') return st;
  st.L = normalizeLevel(raw);
  st.waves = expandWaves(st.L, seed); st.wi = 0; st.clock = 0; st.warned = 0; st.total = st.waves[st.waves.length - 1].t;
  st.phase = 'izbira';
  return st;
}

/** Napredek nivoja 0–1 (merilec valov). */
export function progressOf(st) {
  if (st.over?.won) return 1;
  if (st.vs) return Math.min(1, st.step / st.vs.limit);
  if (st.L.reverse) return st.goals.length / st.L.rows.length;
  if (st.crates) return 1 - st.crates.length / Math.max(1, st.L.crates.length);
  if (st.L.hunt) return Math.min(1, st.stats.collected / st.L.hunt.goal);
  return Math.max(0, Math.min(1, st.clock / Math.max(1, st.total)));
}

/* ------------------------------------------------------------ hash */

/** Zgoščena vrednost stanja (testi; v 3. delu lockstep). Dogodki in statistika niso vključeni. */
export function hashState(st) {
  let h = 0x811c9dc5;
  const n = v => { let x = Math.round(v * 1000) | 0; for (let i = 0; i < 4; i++) { h ^= x & 255; h = Math.imul(h, 0x01000193); x >>= 8; } };
  const s = v => { for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 0x01000193); } };
  n(st.step); n(st.rng / 1000); n(st.ingots); n(st.clock); n(st.wi); n(st.nid); n(st.over ? (st.over.won ? 1 : 2) : 0);
  s(st.phase); n(st.round); n(st.rja); n(st.sendT); n(st.fogOff); n(st.repairs); n(st.stormT); for (const g of st.goals) n(g);
  if (st.pl) for (const w of st.pl) { n(w.ingots); n(w.rja); n(w.sendT); n(w.rjaT); for (const c of w.cards) { s(c.u); n(c.cd); } for (const f of w.foes) { s(f.k); n(f.cd); } }
  if (st.foes) for (const f of st.foes) { s(f.k); n(f.cd); }
  if (st.mp) { n(st.rjaT || 0); for (const o of st.mp.own) n(o); }
  if (st.rigs) for (const g of st.rigs) { s(g.k); n(g.r); n(g.c); n(g.hp); n(g.t); }
  if (st.vs) n(st.vs.broken);
  for (const u of st.units) if (u.o) n(u.o);
  for (const c of st.cards) { s(c.u); n(c.cd); }
  for (const b of st.belt) s(b);
  for (const u of st.units) { s(u.u); n(u.r); n(u.c); n(u.hp); n(u.t); n(u.n); n(u.arm ? 1 : 0); n(u.lad ? 1 : 0); }
  for (const e of st.enemies) { s(e.k + e.s + e.gear); n(e.r); n(e.x); n(e.hp); n(e.armor); n(e.slow); n(e.t); n(e.stun); n(e.n || 0); n((e.under ? 1 : 0) + (e.seen ? 2 : 0)); }
  for (const p of st.shots) { n(p.r); n(p.x); n(p.y || 0); }
  for (const p of st.rolls) { n(p.x); n(p.y); n(p.vr); }
  for (const p of st.balls) { n(p.r); n(p.x); n(p.n); }
  for (const p of st.haz) { n(p.r); n(p.c); n(p.t); }
  for (const p of st.rust) { n(p.r); n(p.c); n(p.t); }
  for (const p of st.crates || []) { n(p.r); n(p.c); s(p.k); }
  for (const d of st.drops) { n(d.id); n(d.r); n(d.x); n(d.age); }
  for (const m of st.mowers) { n(m.s); n(m.x); }
  for (const q of st.heaps) { n(q.r); n(q.c); n(q.hp); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
