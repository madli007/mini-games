// LANE WARS — sim.js: čista deterministična simulacija (createState, step, hashState): 20 korakov na sekundo, cela števila, stanje je JSON.
// Položaj enote `x` je razdalja od LASTNE baze, zato sta strani povsem enakovredni.
import { RULES as R, ERAS, BEATS, TPS, G } from './balance.js';
import { resolveMods, smithed, incomeOf, unitOf, defOf, towerOf, specialOf, ruleOf } from './mods.js';
import { check } from './commands.js';
import { FACTIONS } from './factions.js';

/** Različica simulacije: povečaj jo ob vsaki spremembi, ki spremeni potek partije (pravila, številke, zemljevidi). Dvoboj zahteva enako na obeh straneh, posnetek starejše se ne predvaja; test jo veže na vzorčni partiji. */
export const VERZIJA = 1;

function newSide(mods = [], faction, era, tech = []) {
  if (faction) mods = [...mods, ...FACTIONS[faction].mods];
  if (tech.length) mods = [...mods, ...tech];                        // drevo znanja zadnje: velja za številke po bitki in ljudstvu
  const s = { def: resolveMods(mods, faction), mods, faction, nid: 1 };
  const hp = ruleOf(s, 'evolveHp').slice(0, era).reduce((a, b) => a + b, ruleOf(s, 'baseHp'));
  return Object.assign(s, {
    base: hp, maxBase: hp, gold: ruleOf(s, 'startGold') * G, xp: 0, era, specialAt: 0, smith: { pehota: 0, strelec: 0, oklep: 0 }, mine: 0,
    queue: [], slots: 1, towers: ruleOf(s, 'slotCost').map(() => null), units: [],
    stats: { baseDmg: 0, kills: 0, lost: 0, spent: 0, specials: 0, evolveAt: [] },
  });
}

/** Šef ali karavana: številke navadne enote u, spremenjene z o (hp in dmg v odstotkih, ostalo naravnost). */
const posebna = (s, { u, name, hp = 100, dmg = 100, speed, cost, traits }) => {
  const d = unitOf(s, u);
  return { ...d, name: name || d.name, hp: Math.floor(d.hp * hp / 100), dmg: Math.floor(d.dmg * dmg / 100), speed: speed ?? d.speed, cost: cost ?? d.cost, elite: true, traits: { ...d.traits, ...traits } };
};

/* Bitka kampanje (missions.js → missionOpts) lahko doda še: eras: [doba strani 0, 1], maxEra: [ , ], ban: [[…], […]], units: [[{ u, x, lane }], …], towers: [[ključ stolpa …], …],
   waves: [{ t: korak, side, u, lane, n }], sef / karavana: { t, side, u, lane, hp, dmg, … }. Brez teh polj je stanje enako kot v navadni partiji. */
/** opts: { seed, lanes: [{ len }], flag: { lane, gain }, goals: [{ t }], mods: [spremembe strani 0, strani 1], factions: [ključ iz factions.js ali null, za vsako stran], era: začetna doba (0–4), tech: [spremembe drevesa strani 0, 1] (tech.js; nikoli v dnevnem izzivu) } */
export function createState(opts = {}) {
  const st = {
    t: 0, seed: opts.seed || 1, over: false, winner: null, reason: '',
    lanes: (opts.lanes || [{ len: R.length }]).map((l) => ({ ...l })), goals: (opts.goals || [{ t: 'baza' }]).map((g) => ({ ...g })),
    sides: [0, 1].map((i) => newSide(opts.mods?.[i], opts.factions?.[i] ?? null, opts.eras?.[i] ?? opts.era ?? 0, opts.tech?.[i])), fx: [],
    ...(opts.flag && { flag: { ...opts.flag, owner: -1 } }),          // samo na zemljevidih z zastavo, da ostane hash ene steze enak
    ...(opts.waves?.length && { waves: opts.waves.map((w) => ({ side: 1, lane: 0, n: 1, ...w })) }),
  };
  st.sides.forEach((s, i) => {
    if (opts.maxEra) s.maxEra = opts.maxEra[i];
    if (opts.ban?.[i]?.length) s.ban = [...opts.ban[i]];
    (opts.towers?.[i] || []).forEach((k, n) => { s.towers[n] = { k, cd: 0 }; s.slots = Math.max(s.slots, n + 1); });
    for (const a of opts.units?.[i] || []) spawn(st, i, a.u, a.x || 0, a.lane || 0);
  });
  for (const as of ['sef', 'karavana']) {
    const o = opts[as]; if (!o) continue;
    const s = st.sides[o.side], d = posebna(s, o);
    (s.posebne ||= {})[as] = as === 'karavana' ? { ...d, dmg: 0, traits: { voz: 1 } } : d;
    (st.waves ||= []).push({ t: o.t, side: o.side, lane: o.lane || 0, n: 1, u: o.u, as });
  }
  return st;
}

/** Postavi enoto na stezo (proizvodnja, testi, pozneje misije). */
export function spawn(st, side, u, x = 0, lane = 0, as = '') {
  const s = st.sides[side], a = { id: s.nid++, u, lane, x, hp: 0, cd: 0, run: 0, still: 0, ...(as && { as }) }, d = defOf(s, a);
  a.hp = d.hp;
  if (d.traits?.polje) { a.sh = d.traits.polje; a.hitAt = 0; }
  s.units.push(a);
  return a;
}

function apply(st, c, ev) {
  if (check(st, c)) return;
  const s = st.sides[c.side], era = ERAS[s.era];
  const pay = (n) => { s.gold -= n * G; s.stats.spent += n; };
  if (c.t === 'train') {
    const d = unitOf(s, c.u);
    pay(d.cost); s.queue.push({ u: c.u, lane: c.lane || 0, left: d.build });
  } else if (c.t === 'cancel') {
    pay(-unitOf(s, s.queue.splice(c.slot, 1)[0].u).cost);
  } else if (c.t === 'tower') {
    pay(towerOf(s, c.k).cost); s.towers[c.slot] = { k: c.k, cd: 0 };
    ev.push({ e: 'tower', side: c.side, slot: c.slot });
  } else if (c.t === 'sell') {
    s.gold += Math.floor(towerOf(s, s.towers[c.slot].k).cost * ruleOf(s, 'sell') * G / 100); s.towers[c.slot] = null;
    ev.push({ e: 'sell', side: c.side, slot: c.slot });
  } else if (c.t === 'buySlot') {
    pay(ruleOf(s, 'slotCost')[s.slots]); s.slots++;
  } else if (c.t === 'smith') {
    pay(ruleOf(s, 'smithCost')[s.smith[c.cls]++]);
    const was = s.units.map((a) => defOf(s, a).hp);
    s.def = smithed(s);
    s.units.forEach((a, i) => { a.hp += defOf(s, a).hp - was[i]; });          // tudi enote na stezi so takoj trdnejše
    ev.push({ e: 'smith', side: c.side, cls: c.cls, n: s.smith[c.cls] });
  } else if (c.t === 'mine') {
    pay(ruleOf(s, 'mineCost')[s.mine++]);
    ev.push({ e: 'mine', side: c.side, n: s.mine });
  } else if (c.t === 'evolve') {
    const hp = ruleOf(s, 'evolveHp')[s.era];
    s.xp -= era.next * G; s.era++; s.base += hp; s.maxBase += hp; s.stats.evolveAt.push(st.t);
    ev.push({ e: 'evolve', side: c.side, era: s.era });
  } else if (c.t === 'special') {
    const lane = c.lane || 0, d = specialOf(s, era.special), len = st.lanes[lane].len;
    s.specialAt = st.t; s.stats.specials++;
    const f = { k: era.special, side: c.side, lane, x: 0, left: d.ticks || 0 };
    if (d.kind === 'val') f.hit = [];
    if (d.kind === 'dim') { const b = front(st.sides[1 - c.side].units, lane); f.x = b ? len - b.x : len >> 1; }
    st.fx.push(f);
    ev.push({ e: 'special', side: c.side, k: era.special, lane, x: f.x });
  } else if (c.t === 'predaj') {
    st.over = true; st.reason = 'predaja'; st.winner = 1 - c.side;
    ev.push({ e: 'over', winner: st.winner });
  }
}

/** Stopnja zaostritve: 0 pred 5:00, nato +1 vsakih 30 s. */
export const pressure = (t) => (t < R.pressureAt ? 0 : 1 + Math.floor((t - R.pressureAt) / R.pressureEvery));

/** Čelo kolone na stezi: enota, ki je prišla najdlje (pri enaki razdalji starejša). */
export function front(units, lane = 0) {
  let best = null;
  for (const b of units) if (b.lane === lane && b.hp > 0 && (!best || b.x > best.x)) best = b;
  return best;
}

/** Škoda enega udarca z razredom in bonusom dobe; a, b sta zapisa iz unitOf, s je stran napadalca. */
export function unitDamage(a, b, s) {
  const rule = s ? (k) => ruleOf(s, k) : (k) => R[k];
  let d = a.dmg;
  if (BEATS[a.cls] === b.cls) d = Math.floor(d * rule('classMul') / 100);
  if (a.era > b.era) d = Math.floor(d * (100 + rule('eraBonus') * (a.era - b.era)) / 100);
  return d;
}

/** Bes: ranjena enota (pod polovico HP) udari močneje. */
export const furious = (d, a) => !!d.traits?.bes && a.hp * 2 < d.hp;
/** Ali je enota ujeta v mrežo? `mreza` je v stanju enote samo, če jo je kdaj zadela. */
export const netted = (a, t) => a.mreza > t;

/** Ali enoto pokriva dim nasprotnikovega topništva? */
function smoked(st, side, a) {
  for (const f of st.fx) {
    if (f.side === side || f.lane !== a.lane) continue;
    const d = specialOf(st.sides[f.side], f.k);
    if (d.kind === 'dim' && Math.abs(st.lanes[a.lane].len - a.x - f.x) <= d.r) return true;
  }
  return false;
}

/** En korak (1/20 s). Vrne dogodke za prikaz; na stanje ne vplivajo. */
export function step(st, commands = []) {
  const ev = [];
  if (st.over) return ev;
  for (const c of commands) apply(st, c, ev);
  st.t++;
  if (st.over) return ev;                                            // predaja konča partijo takoj
  const press = pressure(st.t);

  for (let i = 0; i < 2; i++) {
    const s = st.sides[i];
    s.gold += Math.floor((incomeOf(s, st.t) + flagIncome(st, i)) * G / TPS);
    s.xp += Math.floor(ruleOf(s, 'xpTime')[s.era] * G / TPS);
    const q = s.queue[0];
    if (q && --q.left <= 0) { s.queue.shift(); const n = spawn(st, i, q.u, 0, q.lane); ev.push({ e: 'spawn', side: i, id: n.id, u: n.u, lane: n.lane }); }
  }

  if (st.waves) valovi(st, ev);

  // Napadi: vsi cilji iz istega posnetka, škoda se uveljavi hkrati.
  const hits = [], baseHit = [0, 0], engaged = [new Set(), new Set()];      // hits: { side: zadeta stran, unit, dmg, by, … }
  const fronts = st.sides.map((s) => st.lanes.map((_, l) => front(s.units, l)));
  const splash = (i, b, r, dmg, by) => {
    for (const o of st.sides[i].units) if (o !== b && o.lane === b.lane && Math.abs(o.x - b.x) <= r) hits.push({ side: i, unit: o, dmg: Math.floor(dmg * ruleOf(st.sides[1 - i], 'splash') / 100), by, splash: true });
  };
  for (let i = 0; i < 2; i++) {
    const s = st.sides[i], j = 1 - i, foe = st.sides[j];
    for (const a of s.units) {
      if (a.cd > 0 && !(st.t % R.netRest === 0 && netted(a, st.t))) a.cd--;
      const d = defOf(s, a), len = st.lanes[a.lane].len;
      let b = fronts[j][a.lane];
      // Vsi hodijo do stika; strelec med hojo že strelja.
      if (len - a.x - (b ? b.x : 0) <= R.contact) engaged[i].add(a.id);
      if (a.cd > 0 || d.traits?.voz) continue;                 // voz karavane ne napada
      if (d.traits?.ostro) {
        let t = null;
        for (const o of foe.units) if (o.lane === a.lane && len - a.x - o.x <= d.range && defOf(foe, o).cls === 'strelec' && (!t || o.x > t.x)) t = o;
        b = t || b;
      }
      const onUnit = b && len - a.x - b.x <= d.range;
      if (!onUnit && len - a.x > d.range) continue;
      const ranged = d.cls === 'strelec';
      if (ranged && smoked(st, i, a)) continue;
      a.cd = d.cd;
      const charge = !!d.traits?.zalet && a.run >= d.traits.zalet;
      const rage = furious(d, a), hard = (n) => (rage ? Math.floor(n * (100 + d.traits.bes) / 100) : n);
      a.run = 0;
      if (onUnit) {
        const bd = defOf(foe, b), strong = BEATS[d.cls] === bd.cls;
        let dmg = hard(unitDamage(d, bd, s) * (charge ? 2 : 1));
        ev.push({ e: 'attack', side: i, id: a.id, to: b.id, ranged, charge });
        if (d.traits?.eksplozija) { splash(j, b, d.traits.eksplozija, dmg, a.u); ev.push({ e: 'boom', side: i, lane: a.lane, x: len - b.x, r: d.traits.eksplozija }); }
        let cover = false;
        if (ranged) {
          if (bd.traits?.kritje && b.still) { cover = true; dmg = Math.floor(dmg * (100 - bd.traits.kritje) / 100); }
          const sh = foe.units.find((k) => k !== b && k.lane === b.lane && defOf(foe, k).traits?.scit && Math.abs(k.x - b.x) <= ruleOf(foe, 'shieldReach'));
          if (sh) {
            const part = Math.floor(dmg * defOf(foe, sh).traits.scit / 100);
            dmg -= part;
            hits.push({ side: j, unit: sh, dmg: part, by: a.u, shield: true });
          }
        }
        hits.push({ side: j, unit: b, dmg, by: a.u, strong, charge, cover, rage, net: d.traits?.mreza });
        if (d.traits?.prebod) {
          const o = behind(foe.units, b);
          if (o) hits.push({ side: j, unit: o, dmg: Math.floor(unitDamage(d, defOf(foe, o), s) * d.traits.prebod / 100), by: a.u, pierce: true });
        }
        if (!ranged && bd.traits?.odboj) hits.push({ side: i, unit: a, dmg: Math.floor(dmg * bd.traits.odboj / 100), by: b.u, thorns: true });
      } else {
        const dmg = Math.floor(hard(d.dmg * (charge ? 2 : 1)) * (100 + press * ruleOf(s, 'pressureBase')) / 100);
        baseHit[j] += dmg;
        ev.push({ e: 'attack', side: i, id: a.id, to: 0, ranged, charge, dmg });
      }
    }
    // Stolpi streljajo na enoto, ki je najbližje bazi (na katerikoli stezi).
    let b = null, dist = Infinity;
    fronts[j].forEach((o, l) => { if (o && st.lanes[l].len - o.x < dist) { b = o; dist = st.lanes[l].len - o.x; } });
    s.towers.forEach((w, slot) => {
      if (!w) return;
      if (w.cd > 0) w.cd--;
      const d = towerOf(s, w.k);
      if (w.cd > 0 || !b || dist > d.range) return;
      w.cd = d.cd;
      const dmg = Math.floor(d.dmg * Math.max(0, 100 - press * ruleOf(s, 'pressureTower')) / 100);
      if (dmg <= 0) return;
      hits.push({ side: j, unit: b, dmg, by: w.k });
      if (d.area) { splash(j, b, d.area, dmg, w.k); ev.push({ e: 'boom', side: i, lane: b.lane, x: dist, r: d.area }); }
      ev.push({ e: 'shot', side: i, slot, to: b.id });
    });
  }
  st.fx = st.fx.filter((f) => runSpecial(st, f, hits, ev));

  for (const h of hits) hurt(st, h, ev);
  for (let i = 0; i < 2; i++) {
    const s = st.sides[i], foe = st.sides[1 - i];
    if (baseHit[i]) {
      s.base -= baseHit[i]; foe.stats.baseDmg += baseHit[i];
      foe.xp += Math.floor(baseHit[i] * ruleOf(foe, 'xpBase') * G / 100);
      ev.push({ e: 'base', side: i, dmg: baseHit[i] });
    }
    s.units = s.units.filter((a) => a.hp > 0);
    for (const a of s.units) {
      if (a.sh === undefined || st.t - a.hitAt < ruleOf(s, 'fieldWait')) continue;
      const max = defOf(s, a).traits.polje;
      if (a.sh < max) a.sh = Math.min(max, a.sh + Math.ceil(max / ruleOf(s, 'fieldFill')));
    }
  }
  if (st.t % R.repairEvery === 0) for (let i = 0; i < 2; i++) repair(st, i, ev);
  move(st, engaged);
  if (st.flag) flag(st, ev);
  finish(st, ev);
  return ev;
}

/** En korak posebnega napada; vrne false, ko je končan. `f.x` je razdalja od baze napadalca. */
function runSpecial(st, f, hits, ev) {
  const j = 1 - f.side, d = specialOf(st.sides[f.side], f.k), len = st.lanes[f.lane].len;
  const foes = st.sides[j].units.filter((b) => b.lane === f.lane);
  const hit = (b) => hits.push({ side: j, unit: b, dmg: d.dmg, by: f.k });
  if (d.kind === 'val') {
    f.x += d.speed;
    for (const b of foes) if (len - b.x <= f.x && !f.hit.includes(b.id)) { f.hit.push(b.id); hit(b); }
    return f.x < len;
  }
  if (d.kind === 'zarek') {
    f.x += d.speed; f.left++;
    if (f.left % d.every === 0) for (const b of foes) if (Math.abs(len - b.x - f.x) <= d.r) hit(b);
    return f.x < len;
  }
  if (--f.left % d.every === 0) {
    if (d.kind === 'salva') { const b = front(foes, f.lane); f.x = b ? len - b.x : f.x || len >> 1; }
    if (d.kind !== 'cona') ev.push({ e: 'boom', side: f.side, lane: f.lane, x: f.x, r: d.r, big: true });
    for (const b of foes) if (d.kind === 'cona' ? len - b.x <= d.reach : Math.abs(len - b.x - f.x) <= d.r) hit(b);
  }
  return f.left > 0;
}

/** Prebod: naslednji v koloni za tarčo b. */
function behind(units, b) {
  let best = null;
  for (const o of units) if (o !== b && o.lane === b.lane && o.hp > 0 && (o.x < b.x || (o.x === b.x && o.id > b.id)) && b.x - o.x <= R.pierceReach && (!best || o.x > best.x)) best = o;
  return best;
}

/** Popravilo: ranjeni soborci ob nosilcu dobijo HP, ne nad polno; več nosilcev se ne sešteva. */
function repair(st, side, ev) {
  const s = st.sides[side], by = s.units.filter((a) => defOf(s, a).traits?.popravilo);
  if (!by.length) return;
  for (const a of s.units) {
    const max = defOf(s, a).hp;
    if (a.hp >= max) continue;
    const n = by.reduce((m, k) => (k !== a && k.lane === a.lane && Math.abs(k.x - a.x) <= ruleOf(s, 'shieldReach') ? Math.max(m, defOf(s, k).traits.popravilo) : m), 0);
    if (!n) continue;
    ev.push({ e: 'heal', side, id: a.id, hp: Math.min(n, max - a.hp) }); a.hp = Math.min(max, a.hp + n);
  }
}

function hurt(st, h, ev) {
  const a = h.unit, was = a.hp;
  let dmg = h.dmg, field = 0;
  if (a.sh !== undefined) { a.hitAt = st.t; field = Math.min(a.sh, dmg); a.sh -= field; dmg -= field; }
  a.hp -= dmg;
  if (h.net) a.mreza = st.t + h.net;
  ev.push({ e: 'hit', side: h.side, id: a.id, dmg: h.dmg, strong: !!h.strong, charge: !!h.charge, shield: !!h.shield, cover: !!h.cover, field: field > 0, splash: !!h.splash, pierce: !!h.pierce, thorns: !!h.thorns, rage: !!h.rage });
  if (was <= 0 || a.hp > 0) return;
  const own = st.sides[h.side], foe = st.sides[1 - h.side], cost = defOf(own, a).cost, loot = unitOf(foe, h.by)?.traits?.plen || 0;
  foe.gold += Math.floor(cost * (ruleOf(foe, 'killGold') + loot) * G / 100);
  foe.xp += Math.floor(cost * ruleOf(foe, 'xpKill') * G / 100);
  own.xp += Math.floor(cost * ruleOf(own, 'xpLoss') * G / 100);
  foe.stats.kills++; own.stats.lost++;
  ev.push({ e: 'death', side: h.side, id: a.id, u: a.u, by: h.by, strong: !!h.strong, charge: !!h.charge, loot: Math.floor(cost * loot / 100), ...(a.as && { as: a.as }) });
}

/** Valovi bitke: enote prihajajo ena za drugo, brezplačno in ne glede na mejo vojske. */
const RAZMIK_VALA = 8;                                  // korakov med enotama istega vala
function valovi(st, ev) {
  for (const w of st.waves) {
    const d = st.t - w.t, i = d / RAZMIK_VALA;
    if (d < 0 || !Number.isInteger(i) || i >= w.n) continue;
    const a = spawn(st, w.side, w.u, 0, w.lane, w.as);
    ev.push({ e: 'spawn', side: w.side, id: a.id, u: a.u, lane: a.lane, val: true, ...(w.as && { as: w.as }) });
    if (!i && !w.as) ev.push({ e: 'val', side: w.side, u: w.u, n: w.n, lane: w.lane });
  }
}

/** Premik: na vsaki stezi od sprednje enote nazaj, enota pred njo jo ovira. Voz karavane hodi mimo svoje kolone in je ne ovira. */
function move(st, engaged) {
  for (let i = 0; i < 2; i++) {
    const s = st.sides[i], ahead = st.lanes.map(() => Infinity);
    s.units.sort((a, b) => b.x - a.x || a.id - b.id);
    for (const a of s.units) {
      const from = a.x, d = defOf(s, a), speed = d.speed, voz = !!d.traits?.voz;
      if (!engaged[i].has(a.id)) a.x = Math.max(from, Math.min(from + (netted(a, st.t) ? Math.floor(speed * R.netSpeed / 100) : speed), voz ? Infinity : ahead[a.lane] - R.gap));
      a.still = a.x === from ? 1 : 0;
      if (!engaged[i].has(a.id)) a.run = a.still ? 0 : a.run + a.x - from;
      if (!voz) ahead[a.lane] = a.x;
    }
  }
}

/** Zlato na sekundo, ki ga strani prinaša zastava; ob zaostritvi usahne kot rudnik. */
export const flagIncome = (st, side) => (st.flag?.owner === side && st.t < R.pressureAt ? st.flag.gain : 0);

/** Zastava na sredini steze: prevzame jo stran, katere enota pride do nje, ko v bližini ni nasprotnikove; ostane ji do naslednjega prevzema. */
function flag(st, ev) {
  const f = st.flag, mid = st.lanes[f.lane].len >> 1;
  const by = (i, r) => st.sides[i].units.some((a) => a.lane === f.lane && Math.abs(a.x - mid) <= r);
  for (let i = 0; i < 2; i++) {
    if (f.owner === i || !by(i, R.flagTouch) || by(1 - i, R.flagNear)) continue;
    f.owner = i; ev.push({ e: 'flag', side: i, lane: f.lane });
    return;
  }
}

// Cilji: vsak vrne zmagovalca (0, 1, -1 = neodločeno) ali null, če še ni izpolnjen. V ciljih kampanje (until = korak izteka) je padec moje baze vedno poraz, padec nasprotnikove pa zmaga.
const padec = ({ sides: [a, b] }) => (a.base <= 0 ? 1 : b.base <= 0 ? 0 : null);
const zivi = (st, side, as) => st.sides[side].units.find((a) => a.as === as);
const prisel = (st, as) => st.waves.some((w) => w.as === as && st.t >= w.t);
const konec = (st, g) => st.t >= (g.until || R.end);
const GOALS = {
  prezivi: (st, g) => padec(st) ?? (konec(st, g) ? 0 : null),
  'pod-casom': (st, g) => padec(st) ?? (konec(st, g) ? 1 : null),
  ubij: (st, g) => padec(st) ?? (prisel(st, 'sef') && !zivi(st, 1, 'sef') ? 0 : konec(st, g) ? 1 : null),
  karavana: (st, g) => {
    const p = padec(st); if (p !== null || !prisel(st, 'karavana')) return p;
    const v = zivi(st, 0, 'karavana');
    return !v ? 1 : st.lanes[v.lane].len - v.x <= R.contact ? 0 : konec(st, g) ? 1 : null;
  },
  baza: ({ sides: [a, b] }) => (a.base > 0 && b.base > 0 ? null : a.base > 0 ? 0 : b.base > 0 ? 1 : -1),
};

function finish(st, ev) {
  const [a, b] = st.sides;
  for (const g of st.goals) {
    const w = GOALS[g.t](st, g);
    if (w === null) continue;
    st.over = true; st.reason = a.base <= 0 || b.base <= 0 ? 'baza' : g.t; st.winner = w;
    break;
  }
  if (!st.over && st.t >= R.end) {
    const d = a.base * b.maxBase - b.base * a.maxBase || a.stats.baseDmg - b.stats.baseDmg;
    st.over = true; st.reason = 'cas'; st.winner = d > 0 ? 0 : d < 0 ? 1 : -1;
  }
  if (!st.over) return;
  a.base = Math.max(0, a.base); b.base = Math.max(0, b.base);
  ev.push({ e: 'over', winner: st.winner });
}

export function hashState(st) {
  const s = JSON.stringify(st);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
