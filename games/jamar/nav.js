/* =====================================================================
   JAMAR — navigacijski graf nivoja (čista logika): kam Jamar res pride. Ne uporablja ocenjene ovojnice skoka, ampak
   iz vsake ploščice, na kateri lahko stoji ali pleza, požene nabor makrov (hoja, plazenje, skoki z različnim držanjem
   in smerjo, spust, plezanje) skozi PRAVO fiziko (movePlayer). Vozlišče = ploščica (stoji) ali w·h + ploščica (pleza).
   Uporabljajo ga tools/jamar-levels.mjs --check, testi in reševalnik (bot.js); kasneje urejevalnik in dnevni nivo.
   minFrames(L) → najmanj mogoč čas nivoja (za zavrnitev ponarejenih ghostov, supabase/games/jamar.sql)
   buildNav(L, { margin }) → { reach, touched, stuck, dist(target) }
     margin 0.9: skoki z 90 % hitrosti (dolžina) in 97 % odriva — kar je dosegljivo, ni na meji možnega.
   ===================================================================== */
import { T, SUB, SH, hitsSolid } from './engine/physics.js';
import { SOLID, ONEWAY, CLIMB, WATER, SPIKE, ROCK, SWIM, LAVA, THIN, FLAGS, CODE, flagsAt } from './engine/tiles.js';
import { movePlayer, makePlayer, IN } from './player.js';
import { B, BODY } from './balance.js';

/** Mreža za navigacijo: tanek led je prehoden (razbije ga udarec navzdol), razbite skale, odprta arena, ploščadi kot enosmerne ploščice čez vso pot. */
export function navGrid(L) {
  const d = L.grid.d.slice(), { w, h } = L.grid;
  for (let i = 0; i < d.length; i++) if ((FLAGS[d[i]] & ROCK) || d[i] === CODE.X) d[i] = 0; else if (FLAGS[d[i]] & THIN) d[i] = CODE['='];
  for (const p of L.plats) {
    if (p.m === 'sveca') continue;
    const y0 = Math.min(p.y0, p.y0 + p.dy) >> SH, y1 = Math.max(p.y0, p.y0 + p.dy) >> SH;
    const x0 = Math.min(p.x0, p.x0 + p.dx) >> SH, x1 = (Math.max(p.x0, p.x0 + p.dx) + p.w - 1) >> SH;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < w && y < h && (d[y * w + x] === 0 || (FLAGS[d[y * w + x]] & (WATER | SWIM | LAVA)))) d[y * w + x] = CODE['='];
  }
  return { w, h, d, ex: L.grid.ex };
}

const D = { '-1': IN.LEFT, 1: IN.RIGHT };
/** Makri: f(i) → maska; min = najmanj sličic; konča se, ko spet stoji / pleza (hoja po premiku za ploščico). */
const JUMPS = [];
for (const hold of [2, 6, 30]) for (const rel of [99, 12, 24]) JUMPS.push([hold, rel, 0]);
JUMPS.push([30, 99, 12], [30, 99, 20], [30, 30, 8]);

/** Zgradi graf iz začetka (in neobvezno iz vseh dosegljivih točk). */
export function buildNav(L, { margin = 0.9, starts = null } = {}) {
  const g = navGrid(L), { w, h } = g, N = w * h;
  const save = { runMax: B.runMax, jumpV: B.jumpV, climbJump: B.climbJump, swimJump: B.swimJump };
  B.runMax = Math.round(B.runMax * margin); if (margin < 1) { B.jumpV = Math.round(B.jumpV * 0.97); B.swimJump = Math.round(B.swimJump * 0.97); }
  // cilji po ploščicah
  const goals = new Map();       // ploščica → [oznake]
  const addGoal = (b, id) => {
    for (let ty = (b.y - b.h) >> SH; ty <= (b.y - 1) >> SH; ty++) for (let tx = (b.x - b.hw) >> SH; tx <= (b.x + b.hw - 1) >> SH; tx++) {
      const k = ty * w + tx;
      if (!goals.has(k)) goals.set(k, []);
      goals.get(k).push([id, b]);
    }
  };
  L.food.forEach((f, i) => addGoal(f, 'f' + i));
  L.items.forEach((f, i) => addGoal(f, 'i' + i));
  L.secrets.forEach((f, i) => addGoal(f, 's' + i));
  L.cps.forEach((f, i) => addGoal(f, 'c' + i));
  if (L.exit) addGoal(L.exit, 'x');

  const st = { grid: g, plats: null, p: null, events: [] };
  const stand = k => { const tx = k % w, ty = (k / w) | 0; return { tx, ty }; };
  const start = (k, vx = 0, dir = 1) => {
    if (k >= 2 * N) { const { tx, ty } = stand(k - 2 * N), p = makePlayer(tx * T + T / 2, (ty + 1) * T, dir); p.st = 'plava'; p.on = 0; return p; }
    const climb = k >= N, { tx, ty } = stand(climb ? k - N : k);
    const p = makePlayer(tx * T + T / 2, (ty + 1) * T, dir);
    if (climb) { p.st = 'pleza'; p.on = 0; } else if (flagsAt(g, tx, ty - 1) & SOLID) { p.duck = true; p.h = BODY.crouch; }
    p.vx = vx;
    return p;
  };
  const isStand = (tx, ty) => !(flagsAt(g, tx, ty) & (SOLID | WATER | SPIKE)) && !!(flagsAt(g, tx, ty + 1) & (SOLID | ONEWAY));
  /** Vozlišče iz stanja igralca ali -1. */
  const nodeOf = p => {
    let tx = p.x >> SH;
    const ty = (p.y - 1) >> SH;
    if (tx < 0 || tx >= w || ty < 0 || ty >= h) return -1;
    if (p.st === 'pleza') return N + ty * w + tx;
    if (p.st === 'plava') return 2 * N + ty * w + tx;
    if (p.st !== 'tla') return -1;
    if (p.on >= 2 && !isStand(tx, ty)) for (const q of [1, -1, 2, -2, 3, -3]) if (isStand(tx, ty + q)) return (ty + q) * w + tx;   // na premični ali padajoči ploščadi
    if (!isStand(tx, ty)) { const a = (p.x - p.hw) >> SH, b = (p.x + p.hw - 1) >> SH; tx = isStand(a, ty) ? a : isStand(b, ty) ? b : -1; if (tx < 0) return -1; }
    return ty * w + tx;
  };
  const edges = new Map();           // vozlišče → [{ to, c, touch: [oznake] | null }]
  const rev = new Map();
  const touched = new Set();
  const run = (from, p, mask, done, max = 170) => {
    st.p = p;
    const touch = new Set();
    let i = 0;
    for (; i < max; i++) {
      st.events.length = 0;
      movePlayer(st, mask(i, p));
      const ty1 = (p.y - 1) >> SH, tx = p.x >> SH;
      if (p.y > (h + 1) * T || (flagsAt(g, tx, (p.y - 7 * SUB) >> SH) & WATER) || (flagsAt(g, tx, (p.y - 2 * SUB) >> SH) & SPIKE) || (flagsAt(g, tx, (p.y - 5 * SUB) >> SH) & LAVA)) return;
      for (let ty = (p.y - p.h) >> SH; ty <= ty1; ty++) for (const x of [(p.x - p.hw) >> SH, (p.x + p.hw - 1) >> SH]) {
        const l = goals.get(ty * w + x);
        if (l) for (const [id, b] of l) if (!touch.has(id) && p.x - p.hw < b.x + b.hw && p.x + p.hw > b.x - b.hw && p.y - p.h < b.y && p.y > b.y - b.h) touch.add(id);
      }
      if (done(i, p)) break;
    }
    if (i >= max) return;
    const to = nodeOf(p);
    if (to < 0) return;
    for (const t of touch) touched.add(t);
    if (to === from && !touch.size) return;
    const e = { to, c: i + 1, touch: touch.size ? [...touch] : null };
    const list = edges.get(from), old = list.find(x => x.to === to && !x.touch && !e.touch);
    if (old) { if (e.c < old.c) old.c = e.c; return; }
    list.push(e);
    if (!rev.has(to)) rev.set(to, []);
    rev.get(to).push(from);
  };
  const nearClimb = (tx, ty) => { for (let y = ty - 6; y <= ty + 1; y++) for (let x = tx - 6; x <= tx + 6; x++) if (flagsAt(g, x, y) & CLIMB) return true; return false; };
  const landed = (i, p) => i > 1 && p.st !== 'zrak';

  const open = [];
  let ride = null;
  const push = k => { if (k >= 0 && !edges.has(k)) { edges.set(k, []); open.push(k); } };
  for (const s of starts || [L.start]) push(nodeOf({ ...makePlayer(s.x, s.y), st: 'tla' }));
  while (open.length) {
    const k = open.pop(), climb = k >= N, { tx, ty } = stand(k % N);
    if (k >= 2 * N) {                  // plavanje: osem smeri in skok z gladine
      const x0 = tx * T + T / 2, y0 = (ty + 1) * T, go = (i, p) => p.st !== 'zrak' && (p.st !== 'plava' || Math.abs(p.x - x0) >= T - 130 || p.y - y0 >= T - 130 || p.y <= y0 - T);
      for (const dx of [0, IN.LEFT, IN.RIGHT]) for (const dy of [0, IN.UP, IN.DOWN]) if (dx | dy) run(k, start(k), () => dx | dy, go, 60);
      if (!(flagsAt(g, tx, ty - 1) & (SWIM | SOLID))) for (const d of [0, IN.LEFT, IN.RIGHT]) { run(k, start(k), i => (i > 8 && i < 40 ? IN.JUMP : i < 8 ? IN.UP : 0) | (i > 8 ? d : 0), (i, p) => i > 14 && p.st !== 'zrak'); if (d) run(k, start(k), i => (i > 8 && i < 40 ? IN.JUMP : i < 8 ? IN.UP : 0) | (i > 22 ? d : 0), (i, p) => i > 14 && p.st !== 'zrak'); }
    } else if (climb) {
      const cy0 = (ty + 1) * T;
      run(k, start(k), () => IN.UP, (i, p) => p.st !== 'pleza' || p.y <= cy0 - T || i >= 16);
      run(k, start(k), () => IN.DOWN, (i, p) => p.st === 'tla' || (p.st === 'pleza' && p.y >= cy0 + T));
      for (const d of [-1, 1]) {
        run(k, start(k), i => (i < 30 ? IN.JUMP : 0) | D[d], landed);
        run(k, start(k), i => (i < 30 ? IN.JUMP : 0) | D[d] | (i > 12 ? IN.UP : 0), landed);
        run(k, start(k), i => (i < 2 ? IN.JUMP : 0) | (i < 14 ? D[d] : 0), landed);
      }
      run(k, start(k), i => (i < 1 ? IN.JUMP | IN.DOWN : 0), landed);
    } else {
      const low = flagsAt(g, tx, ty - 1) & SOLID, nc = nearClimb(tx, ty);
      const one = flagsAt(g, tx, ty + 1);
      if (one & CLIMB) run(k, start(k), i => (i === 0 ? IN.DOWN : 0), (i, p) => p.st === 'pleza' || i > 2);
      if ((one & ONEWAY) && !(one & SOLID)) run(k, start(k), i => (i === 0 ? IN.DOWN : IN.DOWN | (i < 3 ? IN.JUMP : 0)), (i, p) => i > 4 && p.st !== 'zrak');
      if (flagsAt(g, tx, ty) & CLIMB) run(k, start(k), () => IN.UP, (i, p) => p.st === 'pleza' || i > 1);
      for (const d of [-1, 1]) {
        const x0 = tx * T + T / 2;
        const moved = (i, p) => p.st !== 'zrak' && Math.abs(p.x - x0) >= T - 130;
        const walk = (i, p) => moved(i, p) || (i > 40 && p.st !== 'zrak');
        if (low || (flagsAt(g, tx + d, ty - 1) & SOLID)) run(k, start(k, 0, d), () => D[d] | IN.DOWN, (i, p) => moved(i, p) || i > 60);
        if (low) continue;
        run(k, start(k, 0, d), () => D[d], walk);
        run(k, start(k, 0, d), (i, p) => (p.st === 'zrak' ? 0 : D[d]), walk);
        const runup = isStand(tx - d, ty) && isStand(tx - 2 * d, ty);
        const air = !isStand(tx + d, ty);
        if (air && runup) run(k, start(k, d * B.runMax, d), () => D[d], moved);
        for (const [hold, rel, del] of JUMPS) {
          const f = i => (i < hold ? IN.JUMP : 0) | (i >= del && i < rel ? D[d] : 0);
          run(k, start(k, 0, d), f, landed);
          if (runup && !del) run(k, start(k, d * B.runMax, d), f, landed);
          if (nc) { run(k, start(k, 0, d), i => f(i) | (i > 3 ? IN.UP : 0), landed); if (runup && !del) run(k, start(k, d * B.runMax, d), i => f(i) | (i > 3 ? IN.UP : 0), landed); }
        }
      }
      if (!low) run(k, start(k), i => (i < 30 ? IN.JUMP : 0), landed);
    }
    for (const e of edges.get(k)) push(e.to);
    if (!open.length && L.mount && !ride) fly();
  }
  /** Let na pterozavru: dosegljive višine po stolpcih (blag nagib = rezerva), nato pristanek. */
  function fly() {
    const ci = L.cps.findIndex(c => c.mount), from = [];
    for (const list of edges.values()) for (const e of list) if (e.touch?.includes('c' + ci) && !from.includes(e.to)) from.push(e.to);
    if (!from.length) return;
    const SX = 256, SY = margin < 1 ? 168 : 210, c = L.cps[ci], body = makePlayer(0, 0);
    let ys = new Set([0]), x = c.x;
    ride = { touch: new Set(), cells: new Set() };
    for (; x < L.land.x && ys.size; x += SX) {
      const next = new Set();
      for (const q of ys) for (const dq of [-1, 0, 1]) {
        const y = c.y + (q + dq) * SY;
        if (next.has(q + dq) || y < body.h + 2 * SUB || y > h * T || hitsSolid(g, x + SX, y, body.hw, body.h) || (flagsAt(g, x >> SH, (y - 4 * SUB) >> SH) & LAVA)) continue;
        next.add(q + dq);
        const a = { x: x + SX, y, hw: body.hw, h: body.h };
        for (let ty = (y - body.h) >> SH; ty <= (y - 1) >> SH; ty++) for (const tx of [(a.x - a.hw) >> SH, (a.x + a.hw - 1) >> SH]) { ride.cells.add(ty * w + tx); for (const [id, b] of goals.get(ty * w + tx) || []) if (a.x - a.hw < b.x + b.hw && a.x + a.hw > b.x - b.hw && y - a.h < b.y && y > b.y - b.h) ride.touch.add(id); }
      }
      ys = next;
    }
    ride.end = ys.size;
    const lands = new Set();
    for (const q of ys) {
      const p = makePlayer(x, c.y + q * SY); p.st = 'zrak'; p.on = 0; p.vy = -180; p.vx = B.rideV; st.p = p;
      for (let i = 0; i < 240; i++) { st.events.length = 0; movePlayer(st, 0); if (p.st !== 'zrak' || p.y > (h + 1) * T) break; }
      const to = nodeOf(p); if (to >= 0) lands.add(to);
    }
    for (const t of ride.touch) touched.add(t);
    const cost = Math.round((L.land.x - c.x) / B.rideV);
    for (const f of from) for (const to of lands) { if (!edges.has(f)) continue; edges.get(f).push({ to, c: cost, touch: [...ride.touch] }); if (!rev.has(to)) rev.set(to, []); rev.get(to).push(f); }
    for (const to of lands) push(to);
  }
  // odboj od sovražnika (entiteta »odboj«): namerna mesta z udarcem navzdol
  Object.assign(B, save);

  const heap = () => {
    const a = [];
    return {
      get n() { return a.length; },
      push(c, k) { let i = a.length; a.push([c, k]); while (i) { const q = (i - 1) >> 1; if (a[q][0] <= a[i][0]) break; [a[q], a[i]] = [a[i], a[q]]; i = q; } },
      pop() { const r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let m = i; const x = 2 * i + 1; if (x < a.length && a[x][0] < a[m][0]) m = x; if (x + 1 < a.length && a[x + 1][0] < a[m][0]) m = x + 1; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r; },
    };
  };
  /** Razdalje (sličice) od vsakega vozlišča do cilja: oznaka 'f3' … ali { tx, ty } (najbližje vozlišče v bližini). */
  function dist(target) {
    const out = new Map(), q = heap();
    const relax = (k, c) => { if (!(out.get(k) <= c)) { out.set(k, c); q.push(c, k); } };
    if (typeof target === 'string') {
      for (const [k, list] of edges) for (const e of list) if (e.touch && e.touch.includes(target)) relax(k, e.c);
    } else if (Array.isArray(target)) { for (const k of target) relax(k, 0); } else for (const k of edges.keys()) { const c = k % N, x = Math.abs((c % w) - target.tx), y = Math.abs(((c / w) | 0) - target.ty); if (x <= (target.r || 2) && y <= (target.ry || 1)) relax(k, (x + y) * 9); }
    while (q.n) {
      const [c, k] = q.pop();
      if (c > out.get(k)) continue;
      for (const f of rev.get(k) || []) for (const e of edges.get(f)) if (e.to === k) relax(f, c + e.c);
    }
    return out;
  }
  /** Dosegljiva vozlišča, iz katerih izhod ni več dosegljiv (igralec bi obtičal). */
  const stuck = () => { if (!L.exit) return []; const d = dist('x'); return [...edges.keys()].filter(k => !d.has(k) && (k < N || k >= 2 * N || (g.d[k - N] && FLAGS[g.d[k - N]] & CLIMB))).map(k => { const c = k % N; return [c % w, (c / w) | 0]; }); };
  return { grid: g, edges, touched, nodeOf, dist, stuck, N, ride, near: (tx, ty, r, ry) => (ride && [...ride.cells].some(c => Math.abs((c % w) - tx) <= r && Math.abs(((c / w) | 0) - ty) <= ry)) || [...edges.keys()].some(k => { const c = k % N; return Math.abs((c % w) - tx) <= r && Math.abs(((c / w) | 0) - ty) <= ry; }) };
}

/** Poročilo o poštenosti nivoja: { errors, food, quota, ratio, secrets, letters }. */
export function fairness(L, { FOOD, EN }) {
  const errors = [], a = buildNav(L, { margin: 0.9 }), b = buildNav(L, { margin: 1 });
  const ok = id => a.touched.has(id), okS = id => b.touched.has(id);
  const tile = o => `${o.x >> SH},${((o.y - 1) >> SH)}`;
  let food = 0, all = 0;
  L.food.forEach((f, i) => {
    const q = FOOD[f.k].q; all += q;
    if (f.s) { if (!okS('f' + i)) errors.push(`skrita hrana ${f.k} (${tile(f)}) ni dosegljiva`); } else if (ok('f' + i)) food += q; else errors.push(`hrana ${f.k} (${tile(f)}) ni dosegljiva`);
  });
  for (const e of L.enemies) {
    if (e.type === 'lavoskok') continue;
    const q = FOOD[EN[e.type].food].q, y = e.type === 'snetopir' || e.type === 'plamenjak' ? e.y + 2 : e.type === 'pajek' ? e.y + (e.len || 5) : e.type === 'netopir' || e.type === 'pticek' ? e.y + 4 : e.y; all += q;
    if (!a.near(e.x, y, 4, 4)) errors.push(`sovražnik ${e.type} (${e.x},${e.y}) je predaleč od poti`); else if (!e.s) food += q;
  }
  for (const o of L.objs) if (o.k === 'panj' || o.k === 'riba') {
    const q = o.k === 'panj' ? FOOD.satovje.q : FOOD.riba.q; all += q;
    if (a.near(o.x >> SH, (o.y0 ?? o.y) >> SH, 5, 5)) food += q; else errors.push(`${o.k} (${tile(o)}) ni dosegljiv`);
  }
  if (L.boss) { food += FOOD.pecenka.q; all += FOOD.pecenka.q; }
  L.items.forEach((f, i) => { if (!(f.s ? okS : ok)('i' + i)) errors.push(`${f.letter != null ? 'črka ' + f.letter : f.k} (${tile(f)}) ni dosegljiva`); });
  L.secrets.forEach((f, i) => { if (!okS('s' + i)) errors.push(`skrivnost ${i} (${tile(f)}) ni dosegljiva`); });
  L.cps.forEach((f, i) => { if (!ok('c' + i)) errors.push(`kontrolna točka ${i} (${tile(f)}) ni dosegljiva`); });
  if (L.exit && !ok('x')) errors.push(`izhod (${tile(L.exit)}) ni dosegljiv`);
  const st = b.stuck();
  if (L.exit && ok('x') && st.length) errors.push(`brez izhoda iz ${st.length} mest, npr. ${st.slice(0, 4).map(x => x.join(',')).join(' · ')}`);
  const ratio = L.quota ? food / L.quota : 0;
  if (!L.bonus && ratio < 1.4) errors.push(`hrane je ${food}, kvota ${L.quota} (razmerje ${ratio.toFixed(2)} < 1,4)`);
  return { errors, food, all, quota: L.quota, ratio, nodes: a.edges.size, nav: b };
}

/** Najmanj mogoč čas nivoja: navigacijska razdalja start → izhod, zmanjšana za 30 % (graf ne pozna vseh bližnjic). */
export function minFrames(L) {
  const n = buildNav(L, { margin: 1 }), sx = L.start.x >> 10, sy = L.start.y >> 10;
  let best = Infinity;
  for (const [k, v] of n.dist('x')) { const c = k % n.N; if (v < best && Math.abs((c % L.w) - sx) <= 1 && Math.abs(((c / L.w) | 0) - sy) <= 2) best = v; }
  return Math.floor(best * 0.7);
}
