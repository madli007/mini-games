/* =====================================================================
   ALU OBRAMBA — autopilot.js: preprost igralec za teste, uglaševanje in ?demo=1.
     const ap = createAutopilot();  step(st, ap(st));
   Bere le stanje, vrne ukaze. Trikrat na sekundo premisli in naredi največ eno potezo:
   nuja (rjavec blizu) → gospodarstvo → strelci po nevarnosti vrst → zidovi → odgovori na opremo.
   ===================================================================== */
import { B } from './balance.js';
import { UNITS, isAttacker } from './units.js';
import { ENEMIES } from './enemies.js';
import { canPlaceAt, cardBlocked, needsBase, baseAt, flying, mayBuild } from './sim.js';
import { enemiesIn, TERRAINS } from './level.js';

/** Izbira strojev pred nivojem (tudi gumb »Predlagaj«). */
export function chooseLoadout(level, allowed, slots) {
  const T = TERRAINS[level.world] || {}, en = new Set(enemiesIn(level)), night = level.night ?? !!T.night;
  const roof = level.roof ?? !!T.roof, water = (level.water || T.water || []).length > 0;
  const lock = (level.locked || []).filter(u => allowed.includes(u));
  if (roof || water) {
    const w = [...lock, 'celica', roof ? 'nosilec' : 'splav', roof ? 'zerjav' : 'stiskalnica'];
    const fly = en.has('vreca') || en.has('balon');
    if (fly) w.push(roof ? 'kovicar' : 'ventilator');
    w.push(en.has('skakac') || en.has('vzmetnik') ? 'paleta' : 'blok');
    if (roof) { w.push('zajemalka', 'termit'); if (level.storm || level.boss) w.push('strelovod'); if (level.boss) w.push('stolp'); if (en.has('deznik')) w.push('magnet'); w.push('kovicar'); }
    else { if (en.has('valjar') || en.has('velikan')) w.push('termit'); if (en.has('scit')) w.push('robot'); w.push('trojna', 'dvojna', 'termit', 'crpalka', 'ventilator', 'odsesovalnik'); }
    w.push('blok', 'paleta', 'termit', 'stolp', 'ojacan', 'velika');
    return [...new Set(w)].filter(u => allowed.includes(u)).slice(0, slots);
  }
  const want = [...lock, 'celica', 'stiskalnica'];
  const add = (...u) => want.push(...u);
  if (en.has('vreca') || en.has('balon')) add(...(night && allowed.includes('mala') ? ['mala'] : []), allowed.includes('iskrilnik') ? 'iskrilnik' : 'ventilator');
  if (en.has('kopac')) add('skarje');
  add(en.has('skakac') && allowed.includes('paleta') ? 'paleta' : 'blok');
  if (en.has('velikan')) add('dvojna', 'termit');
  if (night) add(allowed.includes('mala') ? 'mala' : 'kondenzator');
  if (en.has('scit') || en.has('lestvicar')) add('robot');
  if (en.has('vedro')) add('magnet');
  add('dvojna', 'termit', 'ventilator', 'kalup', 'blok', 'robot', 'magnet', 'trak', 'skarje', 'paleta', 'kondenzator');
  return [...new Set(want)].filter(u => allowed.includes(u)).slice(0, slots);
}

export const DPS = { stiskalnica: 14.3, dvojna: 28.6, ventilator: 20, robot: 16, mala: 8, trojna: 15, iskrilnik: 28, zerjav: 16, zajemalka: 32, kovicar: 14, stirikratna: 57, krozni: 22, ekstruder: 32 };
/** Vrstni redi strelcev: prvi za prazno vrsto, potem za moč. Česar ni na karticah, se preskoči. */
const CHEAP = ['mala', 'stiskalnica', 'zerjav', 'robot', 'kovicar', 'ventilator', 'iskrilnik', 'dvojna', 'trojna', 'zajemalka'];
const baseId = st => (st.L.roof ? 'nosilec' : 'splav');
/** Polje je dobro, če stroj nanj sme ali če nanj sme podloga zanj. */
const ok = (st, r, c, u = 'celica') => canPlaceAt(st, r, c, u) || (needsBase(st, r, c, u) && !baseAt(st, r, c) && canPlaceAt(st, r, c, baseId(st)));

/**
 * @param {{every?:number, pick?:number}} [o] every: koraki med premisleki (bot v versusu: težavnost),
 *   pick: delež ingotov, ki jih pobere (0–1, po id-ju, zato determinističen). Za igralca p mu daj viewFor(st, p).
 */
export function createAutopilot({ every = 10, pick = 1 } = {}) {
  let last = -99;
  const mine = (st, d) => d.o == null || d.o < 0 || d.o === (st.me || 0);
  const lucky = d => pick >= 1 || ((d.id * 2654435761) >>> 0) % 1000 < pick * 1000;
  return st => {
    if (st.over) return [];
    if (st.phase === 'premor') return [];
    if (st.phase === 'priprava') return prepare(st);
    if (st.phase === 'izbira') return [{ t: 'izberi', u: chooseLoadout(st.L, st.allowed || Object.keys(UNITS), st.slots) }];
    const out = [];
    const ids = st.drops.filter(d => (d.age > 12 || (st.L.hunt && d.fall < 40)) && mine(st, d) && (d.kind !== 'ingot' || lucky(d))).map(d => d.id);
    if (ids.length) out.push({ t: 'poberi', ids });
    if (st.step - last < every) return out;
    last = st.step;
    const fix = st.L.repairs && st.repairs > 0 ? st.units.filter(u => u.hp < UNITS[u.u].hp * (st.enemies.length ? 0.45 : 0.3)).sort((a, b) => UNITS[b.u].cost - UNITS[a.u].cost)[0] : null;
    if (fix) return [...out, { t: 'popravi', r: fix.r, c: fix.c }];
    const mv = st.L.bowl ? bowlMove(st) : st.L.belt ? beltMove(st) : cardMove(st);
    if (mv) out.push(mv);
    return out;
  };
}

/* ------------------------------------------------------------ pregled polja */

function survey(st) {
  return st.L.rows.filter(r => mayBuild(st, r, st.me || 0)).map(r => {
    const es = st.enemies.filter(e => e.r === r && e.hp > 0 && e.k !== 'kolos');
    const us = st.units.filter(u => u.r === r);
    const front = es.filter(e => e.dir < 0 && e.s !== 'koplje');
    return {
      r, es, us, front,
      near: front.reduce((m, e) => Math.min(m, e.x), 99),
      hp: es.reduce((s, e) => s + e.hp + e.armor, 0),
      dps: us.reduce((s, u) => s + (DPS[u.u] || 0), 0),
      back: es.filter(e => e.dir > 0 || e.s === 'koplje'),
    };
  });
}

/** Prvo prosto polje v vrsti iz seznama stolpcev (rjavec ne sme stati na njem). */
function free(st, row, cols) {
  for (const c of cols) if (c >= 0 && ok(st, row.r, c) && !row.es.some(e => e.s !== 'koplje' && e.x > c - 0.4 && e.x < c + 1.3)) return c;
  return -1;
}

function options(st) {
  const o = {};
  if (st.L.belt) st.belt.forEach((u, i) => { if (!(u in o)) o[u] = { i }; });
  else for (const c of st.cards) o[c.u] = { u: c.u, why: cardBlocked(st, c) };
  return o;
}

/** Nujni odgovori: termit na skupino, kalup/škarje/zid pred nosom. */
function emergency(st, rows, has, put) {
  if (has('termit')) {                                      // 3×3 z največ škode
    let best = null, bv = 0;
    for (const row of rows) for (let c = 0; c < B.cols; c++) {
      if (!ok(st, row.r, c)) continue;
      let v = 0, near = false;
      for (const e of st.enemies) if (Math.abs(e.r - row.r) <= 1 && e.s !== 'koplje' && e.x >= c - 0.8 && e.x <= c + 1.9) {
        v += Math.min(1800, e.hp + e.armor) * (e.k === 'velikan' ? 1.5 : 1);
        if (e.x < 3 && e.dir < 0) near = true;
      }
      if (near) v *= 2;
      if (v > bv) { bv = v; best = [row.r, c]; }
    }
    if (best && bv >= 1300) return put('termit', ...best);
  }
  const air = st.enemies.filter(e => flying(e) && e.hp > 0);
  if (has('odsesovalnik') && (air.some(e => e.x < 2) || air.length > 3)) for (const row of rows) { const c = free(st, row, [1, 2, 0, 3, 4, 5]); if (c >= 0) return put('odsesovalnik', row.r, c); }
  const crowd = st.enemies.filter(e => e.x < 4 && e.dir < 0 && e.k !== 'kolos').length;
  if (has('stolp') && (st.balls.length || crowd > 4)) for (const row of rows) { const c = free(st, row, [1, 0, 2, 3, 4, 5]); if (c >= 0) return put('stolp', row.r, c); }
  if (has('crpalka')) for (const row of rows) if (row.near < 5.5) { const c = Math.floor(row.near - 1); if (c >= 0 && canPlaceAt(st, row.r, c, 'crpalka') && row.hp > 200) return put('crpalka', row.r, c); }
  for (const row of [...rows].sort((a, b) => a.near - b.near)) {
    const digger = row.back.find(e => e.dir > 0 || e.x < 4);
    if (digger) {
      if (digger.dir > 0 && digger.x > 1.2) {                 // že hodi desno: strelec za njegov hrbet
        const bc = [0, 1, 2, 3, 4, 5].filter(c => c < digger.x - 0.9);
        if (!row.us.some(u => isAttacker(u.u) && u.c < digger.x - 0.3)) for (const u of ['mala', 'stiskalnica', 'ventilator', 'dvojna', 'robot']) if (has(u)) { const c = bc.reverse().find(q => ok(st, row.r, q)); if (c != null) return put(u, row.r, c); }
      }
      const c0 = digger.s === 'koplje' ? 0 : Math.floor(digger.x);
      const ready = row.us.some(q => (q.u === 'skarje' && q.c <= c0 + 2 && q.c >= c0 - 1 && q.t < 60) || (q.u === 'kalup' && q.arm && q.c >= c0));
      if (!ready) for (const u of ['skarje', 'kalup', 'trak', 'robot']) {
        if (!has(u) || row.us.some(q => q.u === u && q.c <= c0 + 2 && u !== 'skarje')) continue;
        for (const c of [c0 + 1, c0, c0 + 2]) if (canPlaceAt(st, row.r, c, u)) return put(u, row.r, c);
      }
    }
    if (row.near > 4.6 || !row.front.length) continue;
    if (row.hp <= row.dps * Math.max(1, row.near + 0.5) * 4.5) continue;
    const c = Math.floor(row.near - 0.4);
    const ready = row.us.some(u => (u.u === 'skarje' && u.t === 0) || (u.u === 'kalup' && u.arm));
    if (!ready && has('skarje') && canPlaceAt(st, row.r, c - 1)) return put('skarje', row.r, c - 1);
    const wall = has('blok') ? 'blok' : has('paleta') ? 'paleta' : null;
    if (wall && !row.us.some(u => UNITS[u.u].wall && u.c < row.near && u.hp > 900)) { const q = free(st, row, [c, c - 1, c - 2]); if (q >= 0) return put(wall, row.r, q); }
    if (has('mala')) { const q = free(st, row, [1, 2, 0, 3].filter(x => x < row.near - 0.8)); if (q >= 0) return put('mala', row.r, q); }
  }
  return null;
}

/** Strelci v stolpcih 2–4, potem kjerkoli zadaj. */
const shooterCols = row => [2, 3, 4, 1, 5, 0].filter(c => c < row.near - 1.2);

function cardMove(st) {
  const rows = survey(st), o = options(st);
  const has = u => o[u] && !o[u].why;
  // polje brez podloge: najprej podloga (stroj pride na naslednji potezi)
  const put = (u, r, c) => (needsBase(st, r, c, u) && !baseAt(st, r, c) ? (has(baseId(st)) ? { t: 'postavi', u: baseId(st), r, c } : null) : { t: 'postavi', u, r, c });
  const em = emergency(st, rows, has, put);
  if (em) return em;
  if (st.L.costs?.termit && st.ingots < 400) return null;               // Velikanska pošiljka: ingoti so za termit
  const up = upgrade(st, rows, has, put);
  if (up) return up;

  const future = st.waves.slice(st.wi, st.wi + 4);
  const expect = rows.map(row => future.reduce((s, w) => s + w.list.reduce((q, e) => (e.r === row.r ? q + ENEMIES[e.k].hp + (ENEMIES[e.k].armor || 0) : q), 0), 0));
  const own = q => !st.mp || (q.o ?? 0) === (st.me || 0);
  const count = u => st.units.reduce((n, q) => n + (q.u === u && own(q) ? 1 : 0), 0);
  const nDef = st.units.filter(u => isAttacker(u.u) && own(u)).length;

  // 0) leteči: v vrsti mora biti stroj, ki zadene v zrak
  const eco = count('celica') + count('kondenzator') >= 5 || !o.celica;
  const airX = row => row.front.reduce((m, e) => (flying(e) ? Math.min(m, e.x) : m), 99);
  for (const row of [...rows].sort((a, b) => airX(a) - airX(b))) {
    const inAir = row.front.filter(flying);
    if (!eco && !inAir.length) continue;
    if ((!inAir.length && !future.some(w => w.list.some(e => e.r === row.r && ENEMIES[e.k].fly))) || row.us.some(u => UNITS[u.u].up)) continue;
    for (const u of ['ventilator', 'kovicar', 'iskrilnik']) if (has(u)) { const c = free(st, row, shooterCols(row)); if (c >= 0) return put(u, row.r, c); }
    if ((inAir.some(e => e.x < 7) || nDef >= rows.length) && ['ventilator', 'kovicar', 'iskrilnik'].some(u => o[u]?.why === 'ingoti')) return null;
  }
  // šef: strelovod k strelcem
  if (has('strelovod') && (st.L.boss ? st.step > 1200 : nDef >= rows.length + 2)) for (const r of [1, 3]) for (const c of [2, 3]) if (!st.units.some(u => u.u === 'strelovod' && u.r === r) && ok(st, r, c)) return put('strelovod', r, c);
  // 1) vrsta z rjavcem brez obrambe
  const open = rows.filter(row => row.front.length && !row.us.some(u => isAttacker(u.u))).sort((a, b) => a.near - b.near)[0];
  if (open) {
    for (const u of CHEAP) {
      if (!has(u)) continue;
      const c = free(st, open, u === 'mala' || u === 'robot' ? [3, 2, 4, 1, 0].filter(x => x < open.near - 1) : shooterCols(open));
      if (c >= 0) return put(u, open.r, c);
    }
    // zadaj ni prostora: umakni zadnjo celico, da pride strelec na njeno mesto
    const cell = open.us.find(u => u.u === 'celica' && u.c === 1) || open.us.find(u => u.u === 'celica');
    if (cell && !cell.pre && ['stiskalnica', 'dvojna', 'ventilator'].some(has) && !shooterCols(open).some(c => ok(st, open.r, c))) return { t: 'odstrani', r: open.r, c: cell.c };
    if (open.near < 7.5 && shooterCols(open).some(c => ok(st, open.r, c)) && [o.stiskalnica, o.robot, o.zerjav].some(x => x?.why)) return null;   // varčuj za strelca
  }
  // 1b) vrsta, ki jo rjavci prebijejo: koliko življenj ostane, ko pridejo do strelcev
  const deficit = row => {
    if (!row.front.length) return 0;
    const wall = row.us.find(u => UNITS[u.u].wall && u.c < row.near && !u.lad);
    const time = Math.max(0, row.near - 3.2) / 0.18 + (wall ? wall.hp / 100 / row.front.length : 0);
    return row.hp - row.dps * time;
  };
  const weak = rows.map(row => ({ row, d: deficit(row) })).filter(q => q.d > 0 && q.row.near < 9.2).sort((a, b) => b.d - a.d);
  for (const { row } of weak) {
    const shield = row.front.some(e => e.gear === 'scit' || e.gear === 'lestev');
    const u = (shield ? ['robot', 'iskrilnik', 'dvojna', 'ventilator', 'stiskalnica', 'zajemalka', 'zerjav', 'kovicar'] : ['dvojna', 'iskrilnik', 'ventilator', 'stiskalnica', 'robot', 'zajemalka', 'zerjav', 'kovicar']).find(has);
    if (u) { const c = free(st, row, u === 'robot' ? [4, 3, 5, 2] : shooterCols(row)); if (c >= 0) return put(u, row.r, c); }
    const w = row.front.some(e => e.k === 'skakac' && !e.jumped) ? (has('paleta') ? 'paleta' : null) : has('paleta') ? 'paleta' : has('blok') ? 'blok' : null;
    if (w && row.near < 7.5 && !row.us.some(q => UNITS[q.u].wall && q.c < row.near)) { const c = free(st, row, [5, 4, 6, 3].filter(x => x < row.near - 1)); if (c >= 0) return put(w, row.r, c); }
  }
  if (weak.length && count('celica') >= 4 && weak[0].d > 150 && st.ingots < 100) return null;
  // 1c) kopač pride v naslednjih valovih: škarje (kalup, trak) zadaj v njegovi vrsti
  if (nDef >= rows.length - 1) for (const row of rows) {
    if (!future.some(w => w.list.some(e => e.k === 'kopac' && e.r === row.r)) && !row.back.length) continue;
    if (row.us.some(u => ['skarje', 'kalup', 'trak'].includes(u.u) && u.c <= 2)) continue;
    for (const u of ['skarje', 'kalup', 'trak']) if (has(u)) { const c = free(st, row, [1, 0, 2]); if (c >= 0) return put(u, row.r, c); }
    if (o.skarje?.why === 'ingoti' && !weak.length) return null;
  }
  // 2) gospodarstvo (na vodi je stroj dražji za podlago, zato najprej suho)
  const wet = row => (st.L.water.includes(row.r) ? 1 : 0);
  if (has('kondenzator') && count('kondenzator') < 5) for (const row of rows) { const c = free(st, row, [0, 1]); if (c >= 0) return put('kondenzator', row.r, c); }
  const goal = Math.min(rows.length * 2, st.step < 900 ? 4 : st.step < 2400 ? 7 : 9);
  if (o.celica && count('celica') < goal && count('celica') < 2 + nDef * 2) {
    if (has('celica')) for (const col of [0, 1]) for (const row of [...rows].sort((a, b) => wet(a) - wet(b) || a.hp - b.hp)) if (row.near > 4.5 && ok(st, row.r, col)) return put('celica', row.r, col);
    if (o.celica.why === 'ingoti' && !rows.some(r => r.front.length && r.dps < 10)) return null;
  }
  if (has('mala')) for (const row of rows) if (row.us.filter(u => u.u === 'mala').length < 2) { const c = free(st, row, [4, 3].filter(x => x < row.near - 1)); if (c >= 0) return put('mala', row.r, c); }
  // 3) oprema: magnet, robot za ščite
  const gear = st.enemies.filter(e => e.gear).length;
  if (has('magnet') && (gear || st.heaps.length)) {
    const n = count('magnet');
    if (n < (gear > 4 ? 3 : 2)) { const row = rows.find(q => q.r === [1, 3, 2][n]) || rows[0]; const c = free(st, row, [3, 4, 2, 1]); if (c >= 0) return put('magnet', row.r, c); }
  }
  const sh = rows.find(row => row.es.some(e => e.gear === 'scit' || e.gear === 'lestev') && !row.us.some(u => u.u === 'robot'));
  if (sh && has('robot')) { const c = free(st, sh, [4, 3, 5, 2].filter(x => x < sh.near - 1)); if (c >= 0) return put('robot', sh.r, c); }
  // 4) strelci: kjer je razmerje nevarnost / moč najslabše
  const order = rows.map((row, i) => ({ row, v: (row.hp * 1.5 + expect[i] + 150) / (row.dps + 6) })).sort((a, b) => b.v - a.v);
  for (const { row } of order) {
    if (row.dps > 75) continue;
    const slowed = row.us.some(u => u.u === 'ventilator');
    const pref = row.dps < 10 ? ['stiskalnica', 'zerjav', 'robot', 'ventilator', 'iskrilnik', 'dvojna', 'trojna'] : slowed ? ['dvojna', 'iskrilnik', 'trojna', 'stiskalnica', 'robot'] : ['ventilator', 'dvojna', 'iskrilnik', 'trojna', 'zajemalka', 'zerjav', 'kovicar', 'stiskalnica', 'robot'];
    const u = pref.find(has);
    if (!u && st.L.roof && row.dps < 10) return null;                  // najprej strelec v vsako vrsto
    if (!u) continue;
    const c = free(st, row, u === 'robot' ? [4, 5, 3, 2] : shooterCols(row));
    if (c >= 0) return put(u, row.r, c);
  }
  // 5) zid v najbolj nevarno vrsto
  const wall = has('paleta') ? 'paleta' : has('blok') ? 'blok' : null;
  if (wall && nDef >= rows.length && st.ingots >= UNITS[wall].cost + 25) {
    for (const { row } of order) if (!row.back.length && !row.us.some(u => UNITS[u.u].wall && u.hp > 1200)) { const c = free(st, row, [6, 5, 7]); if (c >= 0) return put(wall, row.r, c); }
  }
  // 6) dodatki
  if (nDef >= rows.length && st.ingots > 175) {
    for (const [u, cols] of [['kalup', [7, 5]], ['trak', [5, 6]], ['skarje', [5, 4]]]) if (has(u)) {
      for (const { row } of order) if (!row.us.some(q => q.u === u)) { const c = free(st, row, cols); if (c >= 0) return put(u, row.r, c); }
    }
  }
  return null;
}

function beltMove(st) {
  if (!st.belt.length) return null;
  const rows = survey(st), o = options(st);
  const has = u => !!o[u];
  const put = (u, r, c) => (canPlaceAt(st, r, c, u) ? { t: 'postavi', i: o[u].i, r, c } : null);
  const em = emergency(st, rows, has, put);
  if (em) return em;
  const order = [...rows].sort((a, b) => (b.hp + 80) / (b.dps + 4) - (a.hp + 80) / (a.dps + 4));
  const tryAll = (u, rs, cols) => { if (has(u)) for (const row of rs) { const c = free(st, row, cols(row).filter(x => canPlaceAt(st, row.r, x, u))); if (c >= 0) return put(u, row.r, c); } return null; };
  // podloge najprej: na stolpce strelcev, zidu in celic
  const based = u => order.filter(row => needsBase(st, row.r, 2, u));
  const bare0 = based('celica').sort((a, b) => a.us.length - b.us.length);
  if (has(baseId(st))) for (const row of bare0) if (row.us.filter(u => UNITS[u.u].base).length - row.us.filter(u => !UNITS[u.u].base).length < 1) { const c = [2, 3, 5, 4, 1, 6].find(x => canPlaceAt(st, row.r, x, baseId(st)) && x < row.near - 1); if (c != null) return put(baseId(st), row.r, c); }
  for (const u of ['zerjav', 'kovicar', 'zajemalka', 'stiskalnica', 'ventilator', 'dvojna', 'trojna', 'robot', 'mala']) { const m = tryAll(u, order, shooterCols); if (m) return m; }
  const bare = order.filter(row => !row.us.some(q => UNITS[q.u].wall));
  return tryAll('blok', bare, () => [6, 5, 7, 4]) || tryAll('paleta', bare, () => [6, 5, 7, 4])
    || tryAll('kalup', order, row => [7, 6, 5].filter(x => x < row.near - 2.5))
    || tryAll('skarje', order, row => [4, 5, 3, 2].filter(x => x < row.near - 0.8)) || tryAll('magnet', order, () => [1, 0, 2, 3]) || tryAll('trak', order, () => [5, 4, 6, 3]);
}

/** Nadgradnje: na najbolj ogroženo vrsto; ojačan blok na načetega. */
function upgrade(st, rows, has, put) {
  const spare = st.ingots, calm = st.enemies.length < 4;
  if (has('ojacan')) { const w = st.units.find(u => u.u === 'blok' && (!st.mp || (u.o ?? 0) === (st.me || 0)) && u.hp < UNITS.blok.hp * 0.45); if (w) return put('ojacan', w.r, w.c); }
  if (has('velika') && calm) { const w = st.units.find(u => u.u === 'celica' && (!st.mp || (u.o ?? 0) === (st.me || 0))); if (w && rows.every(r => r.dps > 0 || !r.front.length)) return put('velika', w.r, w.c); }
  const worst = [...rows].sort((a, b) => b.hp - a.hp);
  for (const [u, min] of [['stirikratna', 300], ['ekstruder', 300], ['krozni', 350], ['valj', 300], ['avtokalup', 250]]) if (has(u) && spare >= min) {
    for (const row of worst) { const w = row.us.find(q => q.u === UNITS[u].over && (!st.mp || (q.o ?? 0) === (st.me || 0))); if (w) return put(u, w.r, w.c); }
  }
  return null;
}

/** Zadnja izmena: vse naenkrat, vrsta za vrsto, potem začni. */
function prepare(st) {
  const out = [], left = { n: st.ingots }, used = new Set(), has = u => st.cards.some(c => c.u === u);
  const plan = [['dvojna', 2], ['blok', 6], ['ventilator', 3], ['dvojna', 1], ['robot', 4], ['paleta', 5], ['kalup', 7], ['dvojna', 0], ['stiskalnica', 2], ['stiskalnica', 1], ['trak', 8], ['stiskalnica', 0]];
  for (const [u, c] of plan) if (has(u)) for (const r of st.L.rows) {
    const cost = st.L.costs?.[u] ?? UNITS[u].cost;
    if (left.n < cost || used.has(r * 9 + c) || !canPlaceAt(st, r, c, u)) continue;
    left.n -= cost; used.add(r * 9 + c); out.push({ t: 'postavi', u, r, c });
  }
  return [...out, { t: 'zacni' }];
}

/** Kegljanje: velik kolut v najbolj polno vrsto, termitni v gnečo, navaden v najbolj ogroženo. */
function bowlMove(st) {
  if (!st.belt.length || !st.enemies.length) return null;
  const rows = survey(st).map(row => ({ ...row, n: row.front.length }));
  const danger = [...rows].sort((a, b) => a.near - b.near)[0], full = [...rows].sort((a, b) => b.n - a.n || b.hp - a.hp)[0];
  for (const [u, row, min] of [['velkolut', full, 2], ['termkolut', full, 2], ['kolut', danger.near < 4 ? danger : full, 1], ['termkolut', danger, 1], ['velkolut', danger, 1]]) {
    const i = st.belt.indexOf(u);
    if (i >= 0 && row.n >= min && (row.near < 8.3)) return { t: 'postavi', i, r: row.r, c: Math.max(0, Math.min(2, Math.floor(row.near - 1))) };
  }
  return null;
}
