/* =====================================================================
   JAMAR — reševalnik in ukazi rešitev (čista logika, Node in brskalnik).
   Ukazi rešitve: »R45 RJ18 A3 .12« = črke tipk (L R U D J A, pika = nič) + število sličic. compileCmd → maske.
   solve(level) najde rešitev: izbira cilje (hrana, živali, kontrolne točke, šef, izhod) po navigacijskem grafu (nav.js),
   pot do vsakega cilja pa z iskanjem najprej-najboljši po klonih PRAVE simulacije. Rešitve zapiše
   tools/jamar-levels.mjs --solve v solutions/<id>.js; test in ?demo=<id> jih samo predvajata.
   ===================================================================== */
import { simInit, simStep, simClone, IN } from './sim.js';
import { buildNav } from './nav.js';
import { SUB, T, SH } from './engine/physics.js';
import { CLIMB, SWIM, SOLID, flagsAt as at0 } from './engine/tiles.js';
import { BOSSES } from './bosses/index.js';

const KEYS = { L: IN.LEFT, R: IN.RIGHT, U: IN.UP, D: IN.DOWN, J: IN.JUMP, A: IN.ATTACK };
export function compileCmd(cmd) {
  const out = [];
  for (const w of cmd.trim().split(/\s+/)) {
    const m = /^([LRUDJA]+|\.)(\d+)$/.exec(w);
    if (!m) throw new Error('neveljaven ukaz ' + w);
    let mask = 0;
    if (m[1] !== '.') for (const c of m[1]) mask |= KEYS[c];
    for (let i = 0; i < +m[2]; i++) out.push(mask);
  }
  return out;
}
export function toCmd(masks) {
  const out = [];
  for (let i = 0; i < masks.length;) {
    let j = i;
    while (j < masks.length && masks[j] === masks[i]) j++;
    out.push((Object.entries(KEYS).filter(([, b]) => masks[i] & b).map(([c]) => c).join('') || '.') + (j - i));
    i = j;
  }
  return out.join(' ');
}

const { LEFT, RIGHT, UP, DOWN, JUMP, ATTACK } = IN;
const DD = [LEFT, RIGHT];
/** Makri simulacije: [f(i) → maska, najmanj sličic]. */
const GROUND = [], CLIMBS = [], BOSS = [];
for (const d of DD) {
  for (const n of [5, 12, 26]) GROUND.push([() => d, n]);
  GROUND.push([() => d | DOWN, 24]);
  for (const hold of [2, 6, 30]) for (const rel of [99, 12, 24]) GROUND.push([i => (i < hold ? JUMP : 0) | (i < rel ? d : 0), 3]);
  GROUND.push([i => (i < 30 ? JUMP : 0) | (i >= 12 ? d : 0), 3], [i => (i < 30 ? JUMP : 0) | (i >= 20 ? d : 0), 3]);
  GROUND.push([i => (i < 1 ? d : i === 1 ? d | ATTACK : 0), 19], [i => d | (i === 1 ? ATTACK : 0), 15]);
  GROUND.push([i => d | (i < 30 ? JUMP : 0) | (i === 18 ? ATTACK : 0), 3], [i => d | (i < 8 ? JUMP : 0) | (i === 6 ? ATTACK : 0), 3]);
  GROUND.push([i => (i < 14 ? d | JUMP : 0) | (i >= 24 && i < 28 ? DOWN | (i === 26 ? ATTACK : 0) : 0), 3], [i => d | (i < 30 ? JUMP : 0) | (i >= 30 && i < 34 ? DOWN | (i === 32 ? ATTACK : 0) : 0), 3]);
  GROUND.push([i => d | (i < 18 ? JUMP : 0) | (i >= 20 && i < 24 ? DOWN | (i === 22 ? ATTACK : 0) : 0), 3]);
  CLIMBS.push([i => d | (i < 30 ? JUMP : 0), 3], [i => d | (i < 30 ? JUMP : 0) | (i > 14 ? UP : 0), 3], [i => (i < 2 ? JUMP : 0) | (i < 14 ? d : 0), 3]);
  BOSS.push([() => d, 8], [() => d, 20], [i => d | (i < 30 ? JUMP : 0), 3], [i => d | (i < 6 ? JUMP : 0), 3], [i => (i < 1 ? d : i === 1 ? d | ATTACK : 0), 19]);
}
const VINE = [];
for (const d of [0, ...DD]) VINE.push([i => d | (i < 30 ? JUMP : 0) | (i > 3 ? UP : 0), 3]);
GROUND.push([i => (i < 12 ? JUMP : 0) | (i >= 20 && i < 24 ? DOWN | (i === 22 ? ATTACK : 0) : 0), 3], [() => 0, 8], [() => 0, 24], [i => (i < 30 ? JUMP : 0), 3], [i => (i === 0 ? DOWN : DOWN | (i < 3 ? JUMP : 0)), 5], [i => (i === 0 ? DOWN : 0), 2], [() => UP, 8]);
CLIMBS.push([() => UP, 14], [() => UP, 5], [() => DOWN, 11], [() => 0, 12], [i => (i < 1 ? JUMP | DOWN : 0), 3]);
/** Plavanje: osem smeri, mahi, skok z gladine. */
const SWIMS = [[() => 0, 10]];
for (const dx of [0, ...DD]) for (const dy of [0, UP, DOWN]) if (dx | dy) SWIMS.push([() => dx | dy, 12]);
for (const d of [0, ...DD]) SWIMS.push([i => (i > 2 && i < 34 ? JUMP : i < 2 ? UP : 0) | (i > 2 ? d : 0), 12], [i => (i > 2 && i < 34 ? JUMP : i < 2 ? UP : 0) | (i > 18 ? d : 0), 12], [i => (i === 1 ? ATTACK : 0) | d | UP, 14]);
BOSS.push([() => 0, 8], [() => 0, 20], [i => (i < 30 ? JUMP : 0), 3]);

function heap() {
  const a = [];
  return {
    get n() { return a.length; },
    push(x) { let i = a.length; a.push(x); while (i) { const q = (i - 1) >> 1; if (a[q].f <= a[i].f) break; [a[q], a[i]] = [a[i], a[q]]; i = q; } },
    pop() { const r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let m = i; const x = 2 * i + 1; if (x < a.length && a[x].f < a[m].f) m = x; if (x + 1 < a.length && a[x + 1].f < a[m].f) m = x + 1; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r; },
  };
}

/** Ali je cilj slepa ulica: sovražnik ali izstrelek tako blizu, da noben makro ne gre brez zadetka. */
function trapped(s, macros) {
  const p = s.p, near = a => a.some(e => Math.abs(e.x - p.x) < 4 * T && Math.abs(e.y - p.y) < 4 * T);
  if (s.boss || (!near(s.en) && !near(s.sh))) return false;
  for (const [f] of macros(s)) {
    const c = simClone(s);
    let i = 0;
    for (; i < 36; i++) { simStep(c, f(i)); if (c.phase !== 'play' || c.p.hp < p.hp) break; }
    if (i === 36) return false;
  }
  return true;
}

/** Iskanje najprej-najboljši od stanja s. h(s) → ocena (Infinity = slepa ulica), goal(s) → konec. Vrne { s, masks } ali null. */
function search(s0, { h, goal, key, macros, max = 2500, w = 1.25, limit = 3000, safe = false }) {
  const open = heap(), seen = new Set();
  const h0 = h(s0);
  open.push({ s: s0, g: 0, f: (h0 === Infinity ? 900 : h0) * w, prev: null, m: [] });
  let n = 0;
  while (open.n && n < max) {
    const cur = open.pop();
    n++;
    for (const [f, min] of macros(cur.s)) {
      const s = simClone(cur.s), m = [];
      let bad = false, done = false, pen = 0;
      const hp = s.p.hp;
      for (let i = 0; i < 200; i++) {
        const k = f(i);
        simStep(s, k); m.push(k);
        if (s.phase === 'dying' || s.over || (safe && s.p.hp < hp)) { bad = true; break; }
        if (goal(s) && s.p.st !== 'zrak') { done = true; break; }
        if (s.phase !== 'play') { bad = !goal(s); done = !bad; break; }
        if (i + 1 >= min && s.p.st !== 'zrak') break;
      }
      if (bad) continue;
      if (s.p.hp < hp) pen = 1500;
      const node = { s, g: cur.g + m.length + pen, f: 0, prev: cur, m };
      if (done && s.phase === 'play' && trapped(s, macros)) continue;
      if (done) { const parts = []; for (let q = node; q; q = q.prev) parts.unshift(q.m); return { s, masks: parts.flat(), n, g: node.g }; }
      if (node.g > limit) continue;
      const k = key(s);
      if (seen.has(k)) continue;
      seen.add(k);
      const hh = h(s);
      if (hh === Infinity) continue;
      node.f = node.g + hh * w;
      open.push(node);
    }
  }
  return null;
}

/**
 * Reši nivo: { masks, s, log } ali vrže napako. opts: { log, pace: najmanj sličic teka (pobira hrano tudi nad kvoto), god }.
 */
export function solve(level, { log = () => {}, want = 0, all = false, pace = 0, maxFrames = 60 * 290, max = 2500, round = 1, up = 0, mode = 'nivo' } = {}) {
  let s = simInit({ level, mode, round, up });
  const L = s.L, nav = buildNav(L, { margin: 1 }), masks = [];
  const apply = m => { for (const k of m) { simStep(s, k); masks.push(k); } };
  while (s.phase === 'intro') apply([s.pt === 22 ? JUMP : 0]);
  apply([0, 0, 0]);
  const distCache = new Map();
  const distTo = (id, t) => { if (!distCache.has(id)) distCache.set(id, nav.dist(t)); return distCache.get(id); };
  const exitD = L.exit ? distTo('x', 'x') : new Map();
  const N2 = nav.N * 2, rich = L.rich;
  const surface = rich ? [...nav.edges.keys()].filter(k => { if (k < N2) return false; const c = k - N2, x = c % L.w, y = (c / L.w) | 0; return !(at0(L.grid, x, y - 1) & (SWIM | SOLID)) || L.objs.some(o => o.k === 'mehurcki' && Math.abs(o.x - x * T - T / 2) < T && y * T < o.y && (y + 1) * T > o.y - o.h); }) : [];
  /** Pritisk: lava ali Požeruh za hrbtom — naprej, brez vračanja in počivanja. */
  const rush = () => s.lov > 0 || (s.lava > 0 && s.lava < s.p.y + 9 * T);
  const nodeH = (st, d) => { let k = nav.nodeOf(st.p); if (k < 0) return Infinity; let v = d.get(k); if (v == null && k >= nav.N) v = d.get(k % nav.N); return v ?? Infinity; };
  const key = st => { const p = st.p, plat = p.on >= 2 || st.pl.some(a => Math.abs(a.x - p.x) < 9 * T && Math.abs(a.y - p.y) < 8 * T); const en = st.en.some(e => Math.abs(e.x - p.x) < 8 * T && Math.abs(e.y - p.y) < 5 * T); return `${p.x >> 8}|${p.y >> 8}|${p.vx >> 5}|${p.st[0]}|${p.hp}|${st.en.length}|${st.fo.length}|${st.ob.length}|${st.ob.reduce((a, o) => a + (o.hp || 0), 0)}|${plat ? st.t >> 3 : en ? st.t >> 4 : 0}${rich ? `|${p.air >> 7}|${st.lov || st.lava ? st.t >> 4 : 0}|${st.ob.some(o => o.k === 'gejzir' && Math.abs(o.x - p.x) < 5 * T) ? st.t >> 3 : 0}` : ''}`; };
  const climbNear = st => { const p = st.p, tx = p.x >> SH, ty = (p.y - 1) >> SH; for (let y = ty - 5; y <= ty; y++) for (let x = tx - 5; x <= tx + 5; x++) if (at0(st.grid, x, y) & CLIMB) return true; return false; };
  const macros = st => (st.p.st === 'plava' ? SWIMS : st.p.st === 'pleza' ? CLIMBS : climbNear(st) ? [...GROUND, ...VINE] : GROUND);

  const skip = new Set();
  const candidates = () => {
    const out = [];
    L.food.forEach((f, i) => { if (!s.taken[i] && nav.touched.has('f' + i)) out.push({ id: 'f' + i, y: f.y, goal: st => st.taken[i], d: () => distTo('f' + i, 'f' + i) }); });
    L.cps.forEach((c, i) => { if (s.cp <= i && nav.touched.has('c' + i)) out.push({ id: 'c' + i, goal: st => st.cp > i, d: () => distTo('c' + i, 'c' + i), cp: true }); });
    if (all) L.items.forEach((f, i) => { if (!s.got[i] && nav.touched.has('i' + i)) out.push({ id: 'i' + i, y: f.y, goal: st => st.got[i], d: () => distTo('i' + i, 'i' + i) }); });
    for (const e of s.en) {
      if (e.k === 'lavoskok' || L.enemies[e.i].air) continue;
      const tx = e.x >> SH, ty = ((e.k === 'pajek' ? e.hy + e.len : e.k === 'netopir' || e.k === 'pticek' ? e.hy + 4 * T : e.k === 'snetopir' || e.k === 'plamenjak' ? e.hy + 2 * T : e.y) - 1) >> SH;
      const n0 = s.pieces;
      out.push({ id: 'e' + e.i, y: e.y, goal: st => !st.en.some(x => x.i === e.i) && (st.pieces > n0) && !st.fo.length, d: () => distTo(`e${e.i}:${tx},${ty}`, { tx, ty, r: 2, ry: 3 }), enemy: true });
    }
    for (const o of s.ob) if ((o.k === 'panj' && o.hp > 0) || o.k === 'riba') {
      const tx = o.x >> SH, ty = ((o.y0 ?? o.y) - 1) >> SH, n = s.ob.length, pc = s.pieces;
      out.push({ id: `o${tx},${ty}`, goal: st => (o.k === 'panj' ? st.ob.some(q => q.k === 'panj' && q.x === o.x && q.hp === 0) && st.pieces > pc && !st.fo.length : st.ob.length < n && st.pieces > pc), d: () => distTo(`o${tx},${ty}`, { tx, ty, r: 2, ry: 3 }) });
    }
    return out.filter(c => !skip.has(c.id) && !(s.lava && c.y > s.lava - T));      // kar je zalila lava, je izgubljeno
  };
  const exitOf = c => { let best = Infinity; const d = c.d(); for (const [k, v] of d) if (v < 60) { const e = exitD.get(k); if (e < best) best = e; } return best; };

  const reach = (c, o = {}) => {
    const d = c.d();
    // dolga pot po kosih: vmesni cilj je ~200 sličic bliže
    if (!o.part) for (let k = 0; k < 40; k++) {
      const v = nodeH(s, d);
      if (!(v > 320 && v < Infinity) || c.goal(s)) break;
      if (!reach({ goal: st => c.goal(st) || (st.p.on < 2 && nodeH(st, d) <= v - 200), d: c.d }, { part: true, max: 2500 })
        && !reach({ goal: st => c.goal(st) || nodeH(st, d) <= v - 90, d: c.d }, { part: true, max: 2500 })) break;
    }
    if (c.goal(s)) return { masks: [], n: 0 };
    const opt = { h: st => nodeH(st, d), goal: c.goal, key, macros, max: o.max || max, limit: o.limit || 4000 };
    const moving = s.pl.some(a => (a.m === 'niha' || a.m === 'tok') && Math.abs(a.x0 - s.p.x) < 24 * T && Math.abs(a.y0 - s.p.y) < 14 * T);
    if (moving) opt.max = Math.min(opt.max, 1600);
    let r = search(s, { ...opt, safe: true });
    // premične ploščadi: počakaj na boljši trenutek
    for (let k = 0; !r && moving && k < 12 && (s.p.on < 2 || s.pl[s.p.on - 2].m === 'niha'); k++) {
      const c = simClone(s), hp = c.p.hp;
      for (let i = 0; i < 34; i++) simStep(c, 0);
      if (c.phase !== 'play' || c.p.hp < hp) break;
      apply(Array(34).fill(0));
      r = search(s, { ...opt, safe: true });
    }
    r = r || search(s, opt);
    if (!r) return false;
    if (o.budget && r.masks.length > o.budget) return false;
    apply(r.masks);
    if (pace && s.phase === 'play' && !o.part) rest();
    return r;
  };
  /** Človeški tempo: po vsakem cilju kratek premislek na mestu, če je varno. */
  const rest = () => {
    const c = simClone(s), hp = c.p.hp;
    let n = 0;
    if (c.p.on >= 2 || c.p.st === 'plava' || rush() || c.boss || c.fo.length || c.en.some(e => Math.abs(e.x - c.p.x) < 9 * T && Math.abs(e.y - c.p.y) < 7 * T)) return;
    for (; n < pace + 20; n++) { simStep(c, 0); if (c.phase !== 'play' || c.p.hp < hp) break; }
    if (n >= pace + 20) apply(Array(pace).fill(0));
  };

  /** Let: snop (beam) po odsekih 10 sličic; hrana in srčki odločajo. */
  const flight = () => {
    const ACT = [0, UP, DOWN, ATTACK, UP | ATTACK, DOWN | ATTACK], val = st => (st.food - s.food) * 60 + (st.p.hp - s.p.hp) * 900 + (st.letters - s.letters) * 40 - st.deaths * 5000;
    let beam = [{ s: simClone(s), m: [], prev: null }];
    for (let l = 0; l < 900; l++) {
      const next = new Map();
      for (const q of beam) for (const a of ACT) {
        const c = simClone(q.s), m = [];
        for (let i = 0; i < 10 && c.p.ride; i++) { const k = i < 3 ? a : a & ~ATTACK; simStep(c, k); m.push(k); if (c.phase !== 'play') break; }
        if (c.phase !== 'play' || (c.p.ride && c.p.x < q.s.p.x)) continue;
        const key = `${c.p.y >> 8}|${c.p.vy >> 5}`, v = val(c), o = next.get(key);
        if (!o || v > o.v) next.set(key, { s: c, m, prev: q, v });
      }
      beam = [...next.values()].sort((a, b) => b.v - a.v).slice(0, 40);
      if (!beam.length) return false;
      const end = beam.filter(q => !q.s.p.ride);
      if (end.length === beam.length) { const parts = []; for (let q = end[0]; q; q = q.prev) parts.unshift(q.m); apply(parts.flat()); return true; }
      if (end.length) beam = beam.filter(q => q.s.p.ride).concat(end);
    }
    return false;
  };

  const tries = {};
  while (!s.over && s.phase === 'play') {
    if (s.p.ride) { if (!flight()) throw new Error(`${L.id}: let ni rešen pri ${s.p.x >> SH},${s.p.y >> SH}`); log(`let → hrana ${s.food} hp ${s.p.hp}`); let n = 0; while (s.p.st === 'zrak' && n++ < 200) apply([0]); continue; }
    if (s.p.st === 'plava' && s.p.air < 330 && surface.length) { const r = reach({ goal: st => st.p.air > 420, d: () => distTo('zrak', surface) }, { part: true, limit: 900 }); log(`po zrak: ${!!r}`); if (r) continue; }
    if (s.frames > maxFrames) throw new Error(`${L.id}: predolgo (${s.frames}), hrana ${s.food}/${L.quota}`);
    // šef
    if (s.boss && !s.bossDone) {
      const M = BOSSES[s.boss.kind], hp = s.boss.hp;
      const t0 = s.t, opt = {
        goal: st => !st.boss || st.boss.hp < hp, macros: () => BOSS, max: 9000, w: 1, limit: 4000,
        key: st => `${st.p.x >> 9}|${st.p.y >> 10}|${st.p.vx >> 6}|${st.p.hp}|${st.t >> 2}|${st.p.atk}`,
        h: st => { const b = st.boss; if (!b) return 0; const dx = Math.max(0, Math.abs(b.x - st.p.x) - b.hw - 12 * SUB) / 112; return (M.vulnerable(b) ? dx : 300 + dx * 0.3) - 0.8 * (st.t - t0); },
      };
      if (s.boss.rage) {       // Požeruh, 3. faza: do skale na trti in počakaj, da steče pod njo
        const t1 = s.t;
        Object.assign(opt, { limit: 2400, h: st => { const b = st.boss; if (!b) return 0; let v = 900; st.ob.forEach(o => { if (o.k !== 'visi') return; const gap = Math.abs(o.x - b.x); if (o.st === 1) v = Math.min(v, gap < 40 * SUB ? 10 : 800); else if (o.st === 0) v = Math.min(v, 150 + (Math.abs(st.p.x - o.x) + Math.abs(st.p.y - o.y - 8 * SUB) * 1.5) / 112 + gap / 400); }); return v - 0.8 * (st.t - t1); }, key: st => `${st.p.x >> 9}|${st.p.y >> 10}|${st.p.vx >> 6}|${st.p.hp}|${st.t >> 2}|${st.p.atk}|${st.ob.map(o => o.st || 0).join('')}` });
      }
      const r = search(s, { ...opt, safe: true }) || search(s, opt);
      if (!r) throw new Error(`${L.id}: šef (${hp}) ni rešen`);
      apply(r.masks);
      log(`šef ${hp} → ${s.boss?.hp ?? 0} (${r.n})`);
      continue;
    }
    if (s.fo.length) { const f = s.fo.find(x => x.t > 60); if (f && f.on) { const tx = f.x >> SH, ty = (f.y - 1) >> SH, pc = s.pieces; const r = reach({ goal: st => st.pieces > pc, d: () => nav.dist({ tx, ty, r: 1, ry: 1 }) }, { max: 500, limit: 600 }); if (r) continue; } }
    const full = s.food >= L.quota && s.frames >= want, here = nav.nodeOf(s.p);
    const arena = L.boss && !s.bossDone;
    const cs = candidates().map(c => { const dm = c.d(); let v = dm.get(here); if (v == null && here >= nav.N) v = dm.get(here % nav.N); return { c, cost: v ?? Infinity }; }).filter(x => x.cost < Infinity);
    if (rush()) {                        // beži: le cilji, ki so na poti proti izhodu
      const e0 = exitD.get(here) ?? exitD.get(here % nav.N) ?? Infinity;
      for (let i = cs.length - 1; i >= 0; i--) if (cs[i].cost > 260 || (!cs[i].c.cp && exitOf(cs[i].c) > e0 + 40) || (cs[i].c.enemy && s.lov > 0 && s.p.x - s.lov < 5 * T)) cs.splice(i, 1);
      if (!cs.length && !arena) { const r = reach({ goal: st => st.phase === 'tally' || (st.p.st !== 'zrak' && nodeH(st, exitD) < e0 - 150), d: () => exitD }, { part: true, max: 4000 }); if (!r) throw new Error(`${L.id}: beg se ustavi pri ${s.p.x >> SH},${s.p.y >> SH}`); continue; }
    }
    if (!full || arena) {
      for (const x of cs) x.f = x.cost - 0.45 * Math.min(6000, exitOf(x.c)) - (x.c.cp ? 60 : 0);
      cs.sort((a, b) => a.f - b.f);
      // v areno šele, ko je preostanek hrane pobran (šef da pečenko)
      const need = L.quota - (arena ? 12 : 0);
      const pick = s.food >= need && s.frames >= want ? cs.find(x => x.c.cp) : cs[0];
      if (pick) {
        const id = pick.c.id, r = reach(pick.c);
        if (r) { log(`${(s.frames / 60).toFixed(1)} s ${id} cena ${pick.cost} → ${r.masks.length} (${r.n}) hrana ${s.food}/${L.quota} hp ${s.p.hp}`); tries[id] = 0; } else { tries[id] = (tries[id] || 0) + 1; log(`  ne gre: ${id} (${s.p.x >> SH},${s.p.y >> SH}) cena ${pick.cost} st=${s.p.st} on=${s.p.on} hp=${s.p.hp} duck=${s.p.duck} knock=${s.p.knock} en=${s.en.filter(e => Math.abs(e.x - s.p.x) < 10 * T).map(e => e.k + ((e.x - s.p.x) >> SH))} sh=${s.sh.map(q => q.k + q.t)}`); if (pick.c.cp && tries[id] < 2) apply(Array(20).fill(0)); else skip.add(id); }
        continue;
      }
    }
    if (arena) {
      const A = L.boss.A;
      const r = reach({ goal: st => !!st.boss, d: () => distTo('boss', { tx: A.x0 + 4, ty: A.y1 - 1, r: 2, ry: 1 }) }, { max: 5000 });
      if (!r) throw new Error(`${L.id}: arena ni dosežena iz ${s.p.x >> SH},${s.p.y >> SH}`);
      log('arena'); continue;
    }
    if (!full && s.food < L.quota) throw new Error(`${L.id}: premalo hrane (${s.food}/${L.quota}) pri ${s.p.x >> SH},${s.p.y >> SH} st=${s.p.st} on=${s.p.on} vozlišče ${here}`);
    const r = reach({ goal: st => st.phase === 'tally', d: () => exitD }, { max: 9000, limit: 9000 });
    if (!r) throw new Error(`${L.id}: izhod ni dosežen iz ${s.p.x >> SH},${s.p.y >> SH}`);
  }
  while (!s.over) apply([0]);
  if (!s.won) throw new Error(`${L.id}: ni zmage`);
  return { s, masks };
}
