// LANE WARS (prototip) — sim.js: čista deterministična simulacija (createState, command, step, hashState).
// Položaj enote `x` je razdalja od LASTNE baze, zato sta strani povsem enakovredni.
import { RULES as R, UNITS, TOWERS, SPECIALS, ERAS, BEATS, SHIELD_REACH, TPS, G } from './balance.js';

const newSide = () => ({
  base: R.baseHp, maxBase: R.baseHp, gold: R.startGold * G, xp: 0, era: 0, faction: null,
  stance: 'naprej', stanceAt: -R.stanceCd, specialAt: -R.specialCd,
  queue: [], towers: Array(R.slots).fill(null), units: [], nid: 1,
  stats: { baseDmg: 0, kills: 0, lost: 0, spent: 0, specials: 0, evolveAt: 0, holds: 0 },
});

export function createState(opts = {}) {
  return { t: 0, seed: opts.seed || 1, over: false, winner: null, reason: '', sides: [newSide(), newSide()], fx: [] };
}

export function spawn(st, side, u, x = 0, row = -1) {
  const s = st.sides[side];
  if (row < 0) {
    const n = Array(R.rows).fill(0);
    for (const a of s.units) n[a.row]++;
    row = n.indexOf(Math.min(...n));
  }
  const unit = { id: s.nid++, u, lane: 0, row, x, hp: UNITS[u].hp, cd: 0, run: 0 };
  s.units.push(unit);
  return unit;
}

/** Preveri ukaz; vrne '' ali razlog zavrnitve. */
export function check(st, c) {
  const s = st.sides[c.side], era = s && ERAS[s.era];
  if (!s || st.over) return 'Igra je končana';
  switch (c.t) {
    case 'train':
      if (!era.units.includes(c.u)) return 'Enota ni iz te dobe';
      if (s.queue.length >= R.queue) return 'Vrsta je polna';
      if (s.units.length + s.queue.length >= R.cap) return 'Največ 20 enot';
      return s.gold < UNITS[c.u].cost * G ? 'Premalo zlata' : '';
    case 'cancel': return s.queue[c.slot] ? '' : 'Mesto v vrsti je prazno';
    case 'tower': {
      if (!(c.slot >= 0 && c.slot < R.slots)) return 'Ni takega mesta';
      if (s.towers[c.slot]?.k === era.tower) return 'Mesto je zasedeno';
      return s.gold < TOWERS[era.tower].cost * G ? 'Premalo zlata' : '';
    }
    case 'evolve':
      if (!era.next) return 'Zadnja doba';
      return s.xp < era.next * G ? 'Premalo izkušenj' : '';
    case 'special':
      if (st.t - s.specialAt < R.specialCd) return 'Sposobnost se še polni';
      return s.xp < era.specialXp * G ? 'Premalo izkušenj' : '';
    case 'stance':
      if (c.mode !== 'naprej' && c.mode !== 'drzi') return 'Neznan ukaz';
      if (c.mode === s.stance) return 'Že velja';
      return st.t - s.stanceAt < R.stanceCd ? 'Počakaj trenutek' : '';
    default: return 'Neznan ukaz';
  }
}

function apply(st, c, ev) {
  if (check(st, c)) return;
  const s = st.sides[c.side], era = ERAS[s.era];
  if (c.t === 'train') {
    s.gold -= UNITS[c.u].cost * G; s.stats.spent += UNITS[c.u].cost;
    s.queue.push({ u: c.u, left: UNITS[c.u].build });
  } else if (c.t === 'cancel') {
    const [q] = s.queue.splice(c.slot, 1);
    s.gold += UNITS[q.u].cost * G; s.stats.spent -= UNITS[q.u].cost;
  } else if (c.t === 'tower') {
    s.gold -= TOWERS[era.tower].cost * G; s.stats.spent += TOWERS[era.tower].cost;
    s.towers[c.slot] = { k: era.tower, cd: 0 };
    ev.push({ e: 'tower', side: c.side, slot: c.slot });
  } else if (c.t === 'evolve') {
    s.xp -= era.next * G; s.era++; s.base += R.evolveHp; s.maxBase += R.evolveHp; s.stats.evolveAt = st.t;
    ev.push({ e: 'evolve', side: c.side });
  } else if (c.t === 'special') {
    s.xp -= era.specialXp * G; s.specialAt = st.t; s.stats.specials++;
    st.fx.push({ k: era.special, side: c.side, x: 0, left: SPECIALS[era.special].ticks || 0, hit: [] });
    ev.push({ e: 'special', side: c.side, k: era.special });
  } else if (c.t === 'stance') {
    s.stance = c.mode; s.stanceAt = st.t;
    if (c.mode === 'drzi') s.stats.holds++;
  }
}

/** Stopnja zaostritve: 0 pred 5:00, nato +1 vsakih 30 s. */
export const pressure = (t) => (t < R.pressureAt ? 0 : 1 + Math.floor((t - R.pressureAt) / R.pressureEvery));

/** Najbližji nasprotnik: tisti, ki je prišel najdlje; pri enaki razdalji najprej ista vrsta, nato starejši. */
function nearest(units, row) {
  let best = null;
  for (const b of units) {
    if (!best || b.x > best.x || (b.x === best.x && b.row === row && best.row !== row)) best = b;
  }
  return best;
}

export function unitDamage(u, target) {
  const a = UNITS[u], b = UNITS[target];
  let d = a.dmg;
  if (BEATS[a.cls] === b.cls) d = Math.floor(d * R.classMul / 100);
  if (a.era > b.era) d = Math.floor(d * (100 + R.eraBonus * (a.era - b.era)) / 100);
  return d;
}

/** En korak (1/20 s). Vrne dogodke za prikaz; na stanje ne vplivajo. */
export function step(st, commands = []) {
  const ev = [];
  if (st.over) return ev;
  for (const c of commands) apply(st, c, ev);
  st.t++;
  const press = pressure(st.t);

  for (let i = 0; i < 2; i++) {
    const s = st.sides[i];
    s.gold += R.income * G / TPS;
    s.xp += R.xpTime * G / TPS;
    const q = s.queue[0];
    if (q && --q.left <= 0) { s.queue.shift(); const n = spawn(st, i, q.u); ev.push({ e: 'spawn', side: i, id: n.id }); }
  }

  // Napadi: vsi cilji iz istega posnetka, škoda se uveljavi hkrati.
  const hits = [];                                  // { side: zadeta stran, unit, dmg, by, strong }
  const baseHit = [0, 0], engaged = [new Set(), new Set()];
  for (let i = 0; i < 2; i++) {
    const s = st.sides[i], foe = st.sides[1 - i];
    for (const a of s.units) {
      if (a.cd > 0) a.cd--;
      const d = UNITS[a.u], b = nearest(foe.units, a.row);
      const onUnit = b && R.length - a.x - b.x <= d.range;
      if (!onUnit && R.length - a.x > d.range) continue;
      engaged[i].add(a.id);
      if (a.cd > 0) continue;
      a.cd = d.cd;
      const charge = d.traits?.zalet && a.run >= d.traits.zalet;
      a.run = 0;
      if (onUnit) {
        let dmg = unitDamage(a.u, b.u) * (charge ? 2 : 1);
        const strong = BEATS[d.cls] === UNITS[b.u].cls;
        ev.push({ e: 'attack', side: i, id: a.id, to: b.id, ranged: d.cls === 'strelec', charge: !!charge });
        if (d.cls === 'strelec') {
          const sh = foe.units.find((k) => UNITS[k.u].traits?.scit && k !== b && Math.abs(k.x - b.x) <= SHIELD_REACH);
          if (sh) {
            const part = Math.floor(dmg * UNITS[sh.u].traits.scit / 100);
            dmg -= part;
            hits.push({ side: 1 - i, unit: sh, dmg: part, by: a.u, shield: true });
          }
        }
        hits.push({ side: 1 - i, unit: b, dmg, by: a.u, strong, charge: !!charge });
      } else {
        baseHit[1 - i] += Math.floor(d.dmg * (charge ? 2 : 1) * (100 + press * R.pressureBase) / 100);
        ev.push({ e: 'attack', side: i, id: a.id, to: 0, ranged: d.cls === 'strelec' });
      }
    }
    s.towers.forEach((w, slot) => {
      if (!w) return;
      if (w.cd > 0) w.cd--;
      const d = TOWERS[w.k], b = nearest(foe.units, 0);
      if (w.cd > 0 || !b || R.length - b.x > d.range) return;
      w.cd = d.cd;
      const dmg = Math.floor(d.dmg * Math.max(0, 100 - press * R.pressureTower) / 100);
      if (dmg > 0) { hits.push({ side: 1 - i, unit: b, dmg, by: w.k }); ev.push({ e: 'shot', side: i, slot, to: b.id }); }
    });
  }
  for (const f of st.fx) {
    const d = SPECIALS[f.k], foe = st.sides[1 - f.side];
    if (f.k === 'creda') {
      f.x += d.speed;
      for (const b of foe.units) {
        if (R.length - b.x <= f.x && !f.hit.includes(b.id)) { f.hit.push(b.id); hits.push({ side: 1 - f.side, unit: b, dmg: d.dmg, by: f.k }); }
      }
    } else if (--f.left % d.every === 0) {
      for (const b of foe.units) if (R.length - b.x <= d.reach) hits.push({ side: 1 - f.side, unit: b, dmg: d.dmg, by: f.k });
    }
  }
  st.fx = st.fx.filter((f) => (f.k === 'creda' ? f.x < R.length : f.left > 0));

  for (const h of hits) {
    const was = h.unit.hp;
    h.unit.hp -= h.dmg;
    ev.push({ e: 'hit', side: h.side, id: h.unit.id, dmg: h.dmg, strong: !!h.strong, charge: !!h.charge, shield: !!h.shield });
    if (was > 0 && h.unit.hp <= 0) {
      const own = st.sides[h.side], foe = st.sides[1 - h.side], cost = UNITS[h.unit.u].cost;
      foe.gold += cost * R.killGold * G / 100; foe.xp += cost * R.xpKill * G / 100; own.xp += cost * R.xpLoss * G / 100;
      foe.stats.kills++; own.stats.lost++;
      ev.push({ e: 'death', side: h.side, id: h.unit.id, u: h.unit.u, by: h.by, strong: !!h.strong, charge: !!h.charge });
    }
  }
  for (let i = 0; i < 2; i++) {
    const s = st.sides[i], foe = st.sides[1 - i];
    if (baseHit[i]) {
      s.base -= baseHit[i]; foe.stats.baseDmg += baseHit[i];
      foe.xp += Math.floor(baseHit[i] * R.xpBase * G / 100);
      ev.push({ e: 'base', side: i, dmg: baseHit[i] });
    }
    s.units = s.units.filter((a) => a.hp > 0);
  }

  // Premik: od sprednje enote nazaj, enota pred njo v isti vrsti jo ovira.
  for (let i = 0; i < 2; i++) {
    const s = st.sides[i], front = Array(R.rows).fill(Infinity);
    s.units.sort((a, b) => b.x - a.x || a.id - b.id);
    for (const a of s.units) {
      let to = a.x;
      if (!engaged[i].has(a.id)) {
        to = a.x + UNITS[a.u].speed;
        if (s.stance === 'drzi' && a.x <= R.rally) to = Math.min(to, R.rally);
        to = Math.max(a.x, Math.min(to, front[a.row] - R.gap));
        if (to === a.x) a.run = 0; else a.run += to - a.x;
      }
      a.x = to;
      front[a.row] = to;
    }
  }
  finish(st, ev);
  return ev;
}

function finish(st, ev) {
  const [a, b] = st.sides;
  if (a.base > 0 && b.base > 0 && st.t < R.end) return;
  st.over = true;
  if (a.base <= 0 || b.base <= 0) {
    st.reason = 'baza';
    st.winner = a.base <= 0 && b.base <= 0 ? -1 : a.base > 0 ? 0 : 1;
  } else {
    st.reason = 'cas';
    const d = a.base * b.maxBase - b.base * a.maxBase || a.stats.baseDmg - b.stats.baseDmg;
    st.winner = d > 0 ? 0 : d < 0 ? 1 : -1;
  }
  a.base = Math.max(0, a.base); b.base = Math.max(0, b.base);
  ev.push({ e: 'over', winner: st.winner });
}

export function hashState(st) {
  const s = JSON.stringify(st);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
