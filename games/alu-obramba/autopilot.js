/* =====================================================================
   ALU OBRAMBA — autopilot.js: preprost igralec za teste, uglaševanje in ?demo=1.
     const ap = createAutopilot();  step(st, ap(st));
   Bere le stanje, vrne ukaze. Trikrat na sekundo premisli in naredi največ eno potezo:
   nuja (rjavec blizu) → gospodarstvo → strelci po nevarnosti vrst → zidovi → odgovori na opremo.
   ===================================================================== */
import { B } from './balance.js';
import { UNITS, isAttacker } from './units.js';
import { ENEMIES } from './enemies.js';
import { canPlaceAt, cardBlocked } from './sim.js';
import { enemiesIn } from './level.js';

/** Izbira strojev pred nivojem (tudi gumb »Predlagaj«). */
export function chooseLoadout(level, allowed, slots) {
  const en = new Set(enemiesIn(level)), night = level.night ?? level.world === 2;
  const want = ['celica', 'stiskalnica'];
  const add = (...u) => want.push(...u);
  if (en.has('kopac')) add('skarje');
  add(en.has('skakac') && allowed.includes('paleta') ? 'paleta' : 'blok');
  if (en.has('velikan')) add('dvojna', 'termit');
  if (night) add(allowed.includes('mala') ? 'mala' : 'kondenzator');
  if (en.has('scit') || en.has('lestvicar')) add('robot');
  if (en.has('vedro')) add('magnet');
  add('dvojna', 'termit', 'ventilator', 'kalup', 'blok', 'robot', 'magnet', 'trak', 'skarje', 'paleta', 'kondenzator');
  return [...new Set(want)].filter(u => allowed.includes(u)).slice(0, slots);
}

const DPS = { stiskalnica: 14.3, dvojna: 28.6, ventilator: 20, robot: 16, mala: 8 };

export function createAutopilot() {
  let last = -99;
  return st => {
    if (st.over) return [];
    if (st.phase === 'izbira') return [{ t: 'izberi', u: chooseLoadout(st.L, st.allowed || Object.keys(UNITS), st.slots) }];
    const out = [];
    const ids = st.drops.filter(d => d.age > 12).map(d => d.id);
    if (ids.length) out.push({ t: 'poberi', ids });
    if (st.step - last < 10) return out;
    last = st.step;
    const mv = st.L.belt ? beltMove(st) : cardMove(st);
    if (mv) out.push(mv);
    return out;
  };
}

/* ------------------------------------------------------------ pregled polja */

function survey(st) {
  return st.L.rows.map(r => {
    const es = st.enemies.filter(e => e.r === r && e.hp > 0);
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
  for (const c of cols) if (c >= 0 && canPlaceAt(st, row.r, c) && !row.es.some(e => e.s !== 'koplje' && e.x > c - 0.4 && e.x < c + 1.3)) return c;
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
      if (!canPlaceAt(st, row.r, c)) continue;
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
  for (const row of [...rows].sort((a, b) => a.near - b.near)) {
    const digger = row.back.find(e => e.dir > 0 || e.x < 4);
    if (digger) {
      if (digger.dir > 0 && digger.x > 1.2) {                 // že hodi desno: strelec za njegov hrbet
        const bc = [0, 1, 2, 3, 4, 5].filter(c => c < digger.x - 0.9);
        if (!row.us.some(u => isAttacker(u.u) && u.c < digger.x - 0.3)) for (const u of ['mala', 'stiskalnica', 'ventilator', 'dvojna', 'robot']) if (has(u)) { const c = bc.reverse().find(q => canPlaceAt(st, row.r, q)); if (c != null) return put(u, row.r, c); }
      }
      const c0 = digger.s === 'koplje' ? 0 : Math.floor(digger.x);
      const ready = row.us.some(q => (q.u === 'skarje' && q.c <= c0 + 2 && q.c >= c0 - 1 && q.t < 60) || (q.u === 'kalup' && q.arm && q.c >= c0));
      if (!ready) for (const u of ['skarje', 'kalup', 'trak', 'robot']) {
        if (!has(u) || row.us.some(q => q.u === u && q.c <= c0 + 2 && u !== 'skarje')) continue;
        for (const c of [c0 + 1, c0, c0 + 2]) if (canPlaceAt(st, row.r, c)) return put(u, row.r, c);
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
  const put = (u, r, c) => ({ t: 'postavi', u, r, c });
  const em = emergency(st, rows, has, put);
  if (em) return em;

  const future = st.waves.slice(st.wi, st.wi + 4);
  const expect = rows.map(row => future.reduce((s, w) => s + w.list.reduce((q, e) => (e.r === row.r ? q + ENEMIES[e.k].hp + (ENEMIES[e.k].armor || 0) : q), 0), 0));
  const count = u => st.units.reduce((n, q) => n + (q.u === u ? 1 : 0), 0);
  const nDef = st.units.filter(u => isAttacker(u.u)).length;

  // 1) vrsta z rjavcem brez obrambe
  const open = rows.filter(row => row.front.length && !row.us.some(u => isAttacker(u.u))).sort((a, b) => a.near - b.near)[0];
  if (open) {
    for (const u of ['mala', 'stiskalnica', 'robot', 'ventilator', 'dvojna']) {
      if (!has(u)) continue;
      const c = free(st, open, u === 'mala' || u === 'robot' ? [3, 2, 4, 1, 0].filter(x => x < open.near - 1) : shooterCols(open));
      if (c >= 0) return put(u, open.r, c);
    }
    // zadaj ni prostora: umakni zadnjo celico, da pride strelec na njeno mesto
    const cell = open.us.find(u => u.u === 'celica' && u.c === 1) || open.us.find(u => u.u === 'celica');
    if (cell && !cell.pre && ['stiskalnica', 'dvojna', 'ventilator'].some(has) && !shooterCols(open).some(c => canPlaceAt(st, open.r, c))) return { t: 'odstrani', r: open.r, c: cell.c };
    if (open.near < 7.5 && shooterCols(open).some(c => canPlaceAt(st, open.r, c)) && [o.stiskalnica, o.robot].some(x => x?.why)) return null;   // varčuj za strelca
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
    const u = (shield ? ['robot', 'dvojna', 'ventilator', 'stiskalnica'] : ['dvojna', 'ventilator', 'stiskalnica', 'robot']).find(has);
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
  // 2) gospodarstvo
  if (has('kondenzator') && count('kondenzator') < 5) for (const row of rows) { const c = free(st, row, [0, 1]); if (c >= 0) return put('kondenzator', row.r, c); }
  const goal = Math.min(rows.length * 2, st.step < 900 ? 4 : st.step < 2400 ? 7 : 9);
  if (o.celica && count('celica') < goal && count('celica') < 2 + nDef * 2) {
    if (has('celica')) for (const col of [0, 1]) for (const row of [...rows].sort((a, b) => a.hp - b.hp)) if (row.near > 4.5 && canPlaceAt(st, row.r, col)) return put('celica', row.r, col);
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
    const pref = row.dps < 10 ? ['stiskalnica', 'robot', 'ventilator', 'dvojna'] : slowed ? ['dvojna', 'stiskalnica', 'robot'] : ['ventilator', 'dvojna', 'stiskalnica', 'robot'];
    const u = pref.find(has);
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
  const put = (u, r, c) => ({ t: 'postavi', i: o[u].i, r, c });
  const em = emergency(st, rows, has, put);
  if (em) return em;
  const order = [...rows].sort((a, b) => (b.hp + 80) / (b.dps + 4) - (a.hp + 80) / (a.dps + 4));
  const tryAll = (u, rs, cols) => { if (has(u)) for (const row of rs) { const c = free(st, row, cols(row)); if (c >= 0) return put(u, row.r, c); } return null; };
  for (const u of ['stiskalnica', 'ventilator', 'dvojna', 'robot', 'mala']) { const m = tryAll(u, order, shooterCols); if (m) return m; }
  const bare = order.filter(row => !row.us.some(q => UNITS[q.u].wall));
  return tryAll('blok', bare, () => [6, 5, 7, 4]) || tryAll('paleta', bare, () => [6, 5, 7, 4])
    || tryAll('kalup', order, row => [7, 6, 5].filter(x => x < row.near - 2.5));
}
