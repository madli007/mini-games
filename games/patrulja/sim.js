/* =====================================================================
   LETALSKA PATRULJA — simulacija (čista logika, brez DOM-a in brez Math.random).
   simInit({ seed, level, mode, lives, god, infLoops, players, hitMul }) → s · simStep(s, maska | [maske]) · 60 Hz.
   Maska: L=1, R=2, U=4, D=8, FIRE=16, LOOP=32 (IN). Dogodki koraka v s.events, faza v s.phase
   ('intro' | 'play' | 'boss' | 'landing' | 'ending' | 'over').
   Igralci so v s.ps (1 ali 2 — co-op, lockstep: vsak korak potrebuje maske vseh). Vsak ima svoja življenja,
   salte, nadgradnje in točke; s.score je skupna vsota. Nadgradnjo dobi tisti, ki pobere značko.
   Naključje: mulberry32 (isti algoritem kot hub.rng) s stanjem v s.rs → stanje je navaden JSON
   (posnetki stanja za prenos hosta, hash). Celoten tek = seed + zaporedje mask (replay.js).
   Načini: 'campaign' (nivo N … 16, nato 2. krog), 'continue' (od nivoja N, ne gre na lestvico kampanje),
   'daily' (dnevni nivo iz semena), 'practice' (en nivo).
   ===================================================================== */
import { hashString } from '../../shared/util.js';
import * as B from './balance.js';
import { ENEMIES } from './enemies.js';
import { PATHS, pointAt } from './paths.js';
import { WAVES, waveSide } from './waves.js';
import { LEVELS } from './levels/index.js';
import { dailyLevel } from './daily.js';
import * as VELIKAN from './bosses/velikan.js';
import * as TRDNJAVA from './bosses/trdnjava.js';
import * as OREL from './bosses/orel.js';
import * as FINALE from './bosses/finale.js';
import { livesBetween, landingBonus, resolveBadge, applyPower, loseStage } from './score.js';

export const IN = { L: 1, R: 2, U: 4, D: 8, FIRE: 16, LOOP: 32 };
export const BOSSES = { velikan: VELIKAN, trdnjava: TRDNJAVA, orel: OREL, finale: FINALE };
export const LAST = LEVELS.length;
const { W, H } = B;
const TMP = { x: 0, y: 0 };

/* ------------------------------------------------------------ naključje v stanju */
function rnd(s) {
  s.rs = (s.rs + 0x6d2b79f5) >>> 0;
  let t = s.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const range = (s, a, b) => a + rnd(s) * (b - a);

/* ------------------------------------------------------------ nivoji */
/** Seznam nivojev teka glede na način. */
export function runLevels(mode, level) {
  if (mode === 'daily') return ['daily'];
  const n = Math.max(1, Math.min(LAST, level | 0 || 1));
  if (mode === 'practice') return [n];
  return Array.from({ length: LAST - n + 1 }, (_, i) => n + i);
}
/** Definicija trenutnega nivoja. */
export function levelDef(s) {
  const k = s.levels[s.li];
  return k === 'daily' ? dailyLevel(s.seed) : LEVELS[k - 1];
}

/* ------------------------------------------------------------ bazeni (brez alokacij v zanki) */
const pool = (n, mk) => Array.from({ length: n }, mk);
const mkEnemy = () => ({ on: false, type: 'osa', hp: 0, x: 0, y: 0, vx: 0, vy: 0, mode: 'path', path: '', dist: 0, mir: false, dx: 0, grp: -1, fireT: 0, fired: false, counts: true, t: 0, side: 'top', warned: 0, hitT: 0, cx: 0, turn: 0, link: -1, ang: 0 });
const mkBullet = () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, lead: false, o: 0 });
const mkFx = () => ({ on: false, x: 0, y: 0, t: 0, big: false });
/** Tvorci praznih elementov bazenov (net.js jih rabi pri razpakiranju posnetka stanja). */
export const POOL_MAKERS = { shots: mkBullet, eb: mkBullet, en: mkEnemy, fx: mkFx };
function mkPlayer(i, n, o) {
  return {
    i, x: startX(i, n), y: H + 20, alive: true, out: false, away: false, inv: 0, loop: 0, loopCd: 0, fireCd: 0,
    dbl: false, wingL: false, wingR: false, fan: false, prev: 0, deadT: 0,
    lives: o.lives ?? B.LIVES.start, loops: B.LOOP.perLevel, loopsUsed: 0, score: 0, hits: 0, kills: 0,
    hm: o.hitMul?.[i] ?? 1,
  };
}
const startX = (i, n) => (n > 1 ? W / 2 + (i ? B.COOP.spread : -B.COOP.spread) : W / 2);

export function simInit(o = {}) {
  const mode = o.mode || 'campaign';
  const n = Math.max(1, Math.min(2, o.players | 0 || 1));
  const round = Math.max(1, o.round | 0 || 1);
  const s = {
    v: 2, seed: String(o.seed ?? 'x'), mode, levels: runLevels(mode, o.level), li: 0, round,
    rs: hashString(String(o.seed ?? 'x') + ':patrulja') >>> 0,
    god: !!o.god, infLoops: !!o.infLoops,
    frame: 0, phase: 'intro', pt: 0, lt: 0, wi: 0,
    score: 0,
    ps: Array.from({ length: n }, (_, i) => mkPlayer(i, n, o)),
    shots: pool(B.MAX.shots * 2 * n, mkBullet), eb: pool(B.MAX.ebullets, mkBullet), en: pool(B.MAX.enemies, mkEnemy), fx: pool(B.MAX.fx, mkFx),
    badge: { on: false, x: 0, y: 0, kind: 'dbl' }, badgeIdx: 0, rescue: { on: false, x: 0, y: 0 },
    groups: [], queue: [], warns: [], bolts: [], boltT: 0, wall: 0, wind: 0,
    boss: null, bossOut: 0, clearT: 0, bt: 0,
    fw: new Array(60).fill(0), fwi: 0, fws: 0,
    lv: null,     // statistika nivoja
    run: { kills: 0, byType: {}, levelsDone: 0, bosses: [], perfect: 0, noHit: 0, squad: false, loopless: [], rescues: 0, rescuedBy: [0, 0], finale: false, coopClean: 0 },
    log: [], bonus: null, bonuses: [], events: [], lastInput: 0, over: false, won: false,
  };
  startLevel(s);
  return s;
}

/** Faktorji kroga (2. krog: hitrejši izstrelki, gostejši valovi, točke ×2). */
const bm = s => B.roundBullet(s.round);
const dm = s => B.roundDens(s.round);

function startLevel(s) {
  const L = levelDef(s);
  s.phase = 'intro'; s.pt = 0; s.lt = 0; s.wi = 0; s.clearT = 0; s.bossOut = 0;
  const n = s.ps.length;
  for (const p of s.ps) {
    // kdor je izgubil vsa življenja, se ob začetku nivoja vrne z enim
    if (p.out && !p.away) { p.out = false; p.lives = 1; s.events.push({ t: 'return', who: p.i }); }
    p.loops = B.LOOP.perLevel; p.loopsUsed = 0; p.hits = 0;
    p.x = startX(p.i, n); p.y = H + 20; p.alive = !p.out && !p.away; p.inv = 0; p.loop = 0; p.loopCd = 0; p.fireCd = 0; p.deadT = 0;
  }
  for (const a of [s.shots, s.eb, s.en]) for (const o of a) o.on = false;
  s.badge.on = false; s.badgeIdx = 0; s.rescue.on = false;
  s.groups = []; s.queue = []; s.warns = []; s.bolts = []; s.boltT = 180; s.wall = 0; s.wind = 0;
  s.boss = null; s.bonus = null; s.bonuses = [];
  s.lv = { n: L.n, name: L.name, kills: 0, total: 0, hits: 0, byType: {}, boss: L.boss || (L.endKragulj ? 'kragulj' : null), bossKilled: false, frames: 0, score0: s.score };
  s.events.push({ t: 'level', n: L.n, name: L.name, daily: !!L.daily, round: s.round });
}

/* ------------------------------------------------------------ igralci */
const live = p => p.alive && !p.away;
export const activePlayers = s => s.ps.filter(p => !p.away);
/** Najbližji živ igralec točki (x, y); brez živih → prvi prisotni. */
function target(s, x, y) {
  let best = null, bd = 1e18;
  for (const p of s.ps) {
    if (!live(p)) continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best || s.ps.find(p => !p.away) || s.ps[0];
}
function minDist(s, x, y) {
  let d = 1e9;
  for (const p of s.ps) if (live(p)) d = Math.min(d, Math.hypot(x - p.x, y - p.y));
  return d;
}
const anyAlive = s => s.ps.some(live);

/* ------------------------------------------------------------ točke */
/** Dodaj točke igralcu p (faktor kroga); dodatno življenje po njegovih točkah. */
export function addScore(s, pts, p = s.ps[0]) {
  if (pts <= 0) return;
  pts *= B.roundScore(s.round);
  const extra = livesBetween(p.score, p.score + pts);
  p.score += pts; s.score += pts;
  if (extra > 0) {
    const before = p.lives;
    p.lives = Math.min(B.LIVES.max, p.lives + extra);
    if (p.lives > before) s.events.push({ t: 'life', who: p.i });
  }
}

/* ------------------------------------------------------------ izstrelki */
function freeSlot(a) { for (let i = 0; i < a.length; i++) if (!a[i].on) return a[i]; return null; }
const diffOf = s => levelDef(s).diff;

/** Ali sme sovražnik ta korak izstreliti n krogel (meja gostote + razdalja do najbližjega igralca). */
function canFire(s, x, y, n = 1) {
  if (s.fws + n > B.capFor(diffOf(s))) return false;
  if (!anyAlive(s)) return false;
  if (minDist(s, x, y) < B.FAIR.fireMin) return false;
  return x > 2 && x < W - 2 && y > 2 && y < H - 24;
}
function eFire(s, x, y, vx, vy) {
  const b = freeSlot(s.eb);
  if (!b) return false;
  const k = B.EBULLET.speed * bm(s) / (Math.hypot(vx, vy) || 1);
  b.on = true; b.x = x; b.y = y; b.vx = vx * k; b.vy = vy * k; b.lead = false; b.o = 0;
  s.fw[s.fwi]++; s.fws++;
  return true;
}
const aimAt = (s, x, y) => { const p = target(s, x, y); return eFire(s, x, y, p.x - x, p.y - y); };
const fireAng = (s, x, y, a) => eFire(s, x, y, Math.cos(a), Math.sin(a));

/** API za šefe (iste omejitve kot navadni sovražniki). px/py = najbližji igralec šefu (s.bt). */
function bossApi(s) {
  return {
    get px() { return s.ps[s.bt].x; }, get py() { return s.ps[s.bt].y; },
    rnd: () => rnd(s),
    fire: (x, y, vx, vy) => canFire(s, x, y) && eFire(s, x, y, vx, vy),
    aim: (x, y) => canFire(s, x, y) && aimAt(s, x, y),
    fireAng: (x, y, a) => canFire(s, x, y) && fireAng(s, x, y, a),
    spawn: (type, x, y) => spawnAt(s, type, x, y),
  };
}
/** Sovražnik, ki se pojavi na mestu (iz hangarja, s ploščadi, Sršen po snopu) in nato sledi igralcu. */
function spawnAt(s, type, x, y) {
  if (minDist(s, x, y) < B.FAIR.spawnMin) return false;
  const e = spawnEnemy(s, type, 'chase', null, false, 0, -1, false);
  if (!e) return false;
  e.x = x; e.y = y; e.dist = 1e9; e.vx = 0;
  return true;
}

/* ------------------------------------------------------------ sovražniki */
function spawnEnemy(s, type, mode, path, mir, dx, grp, counts) {
  const e = freeSlot(s.en);
  if (!e) return null;
  const T = ENEMIES[type];
  e.on = true; e.type = type; e.hp = T.hp; e.mode = mode; e.path = path || ''; e.mir = !!mir; e.dx = dx; e.grp = grp;
  e.dist = 0; e.t = 0; e.vx = 0; e.vy = 0; e.fired = false; e.counts = counts; e.hitT = 0; e.turn = 0;
  e.side = 'top'; e.warned = 0; e.cx = 0; e.link = -1; e.ang = Math.PI / 2;
  e.fireT = Math.round(range(s, 12, T.every[0] * 0.6) * B.fireMul(diffOf(s)));
  if (mode === 'path' || mode === 'chase') { pointAt(PATHS[path || 'enter'], 0, TMP, e.mir, dx); e.x = TMP.x; e.y = TMP.y; }
  else if (mode === 'ship') { e.x = W / 2 + dx; e.y = -12; e.vx = (rnd(s) - 0.5) * 0.2; if (T.fire === 'light') { e.cx = rnd(s) * 6.28; e.fireT = 60; } }
  else if (mode === 'kragulj') { e.x = W / 2 + dx; e.y = -34; e.cx = e.x; }
  else if (mode === 'balloon') { e.x = W / 2 + dx; e.y = -10; }
  if (counts) s.lv.total++;
  return e;
}

/** Sproži val iz časovnice: opozorilo (s strani/od zadaj) in vrsta letal z zamikom. */
function triggerWave(s, ent) {
  const w = WAVES[ent.w];
  const side = waveSide(ent.w, !!ent.m);
  const warn = side === 'top' ? 0 : B.warnFor(diffOf(s));
  const g = { total: w.n, spawned: 0, killed: 0, gone: 0, marked: !!ent.k, type: w.type, done: false, first: -1 };
  s.groups.push(g);
  const gi = s.groups.length - 1;
  if (warn) {
    const ex = w.path ? PATHS[w.path] : null;
    const pos = ex ? (side === 'back' ? (ent.m ? W - ex.xs[0] : ex.xs[0]) : ex.ys[0]) : W / 2;
    s.warns.push({ side, pos, from: s.lt, until: s.lt + warn });
    s.events.push({ t: 'warn', side });
  }
  const xo = side === 'top' || side === 'back' ? (ent.x || 0) : 0;
  const gap = Math.round(w.gap / dm(s));
  for (let i = 0; i < w.n; i++) {
    s.queue.push({ at: s.lt + warn + i * gap, wave: ent.w, m: !!ent.m, dx: xo + (w.dx ? (i - (w.n - 1) / 2) * w.dx : 0), gi, side, warn });
  }
}

function spawnQueued(s) {
  for (let i = 0; i < s.queue.length; i++) {
    const q = s.queue[i];
    if (q.at > s.lt) continue;
    const w = WAVES[q.wave];
    const e = spawnEnemy(s, w.type, w.mode, w.path, q.m, q.dx, q.gi, true);
    const g = s.groups[q.gi];
    g.spawned++;
    if (e) {
      e.side = q.side; e.warned = q.warn;
      // balonska pregrada: vrv med baloni istega vala
      if (w.mode === 'balloon') {
        const k = s.en.indexOf(e);
        if (g.first >= 0 && s.en[g.first].on) { e.link = g.first; s.en[g.first].link = k; }
        g.first = k;
      }
      s.events.push({ t: 'spawn', type: w.type, side: q.side, warned: q.warn, d: minDist(s, e.x, e.y) });
    } else g.gone++;
    s.queue.splice(i, 1); i--;
  }
}

function unlink(s, e) {
  if (e.link >= 0) { const o = s.en[e.link]; if (o.link === s.en.indexOf(e)) o.link = -1; e.link = -1; }
}
function enemyGone(s, e) {
  e.on = false;
  unlink(s, e);
  if (e.grp >= 0) { const g = s.groups[e.grp]; g.gone++; }
}

function killEnemy(s, e, p = s.ps[0]) {
  const T = ENEMIES[e.type];
  e.on = false;
  unlink(s, e);
  const pts = B.SCORE[e.type] || 0;
  addScore(s, pts, p);
  if (e.counts) { s.lv.kills++; s.lv.byType[e.type] = (s.lv.byType[e.type] | 0) + 1; }
  s.run.kills++; s.run.byType[e.type] = (s.run.byType[e.type] | 0) + 1; p.kills++;
  fx(s, e.x, e.y, T.size >= 20);
  s.events.push({ t: 'kill', type: e.type, x: e.x, y: e.y, pts, big: T.size >= 20, who: p.i });
  if (e.type === 'kragulj' && levelDef(s).endKragulj) s.lv.bossKilled = true;
  if (e.grp >= 0) {
    const g = s.groups[e.grp];
    g.killed++;
    if (g.killed === g.total && !g.done) {
      g.done = true;
      if (g.total > 1) {
        addScore(s, B.SCORE.formation, p);
        s.events.push({ t: 'formation', x: e.x, y: e.y, pts: B.SCORE.formation, marked: g.marked, who: p.i });
        // co-op: kdor je izgubil vsa življenja, ga reši značka »rešitev« iz naslednje sestreljene formacije
        if (!s.rescue.on && s.ps.some(q => q.out && !q.away) && anyAlive(s)) {
          Object.assign(s.rescue, { on: true, x: Math.max(8, Math.min(W - 8, e.x)), y: Math.max(8, e.y) });
          s.events.push({ t: 'rescueDrop' });
        }
      }
      if (g.marked) dropBadge(s, e.x, e.y);
    }
  }
}

function dropBadge(s, x, y) {
  const L = levelDef(s);
  const kind = L.badges[s.badgeIdx] || 'pts';
  s.badgeIdx++;
  s.badge.on = true; s.badge.x = Math.max(8, Math.min(W - 8, x)); s.badge.y = Math.max(8, y); s.badge.kind = kind;
  s.events.push({ t: 'badgeDrop', kind });
}

function fx(s, x, y, big) {
  const f = freeSlot(s.fx) || s.fx[s.frame % s.fx.length];
  f.on = true; f.x = x; f.y = y; f.t = 0; f.big = !!big;
}

/** Ali je igralec v snopu reflektorja e. */
function inBeam(e, p) {
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
  if (d > B.HAZ.beamLen || d < 4) return false;
  let a = Math.atan2(dy, dx) - e.ang;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return Math.abs(a) < B.HAZ.beamHalf;
}

function stepEnemy(s, e) {
  const T = ENEMIES[e.type];
  e.t++;
  const ox = e.x, oy = e.y;
  if (e.mode === 'path') {
    e.dist += T.v;
    const P = PATHS[e.path];
    if (e.dist >= P.len) { enemyGone(s, e); return; }
    pointAt(P, e.dist, TMP, e.mir, e.dx); e.x = TMP.x; e.y = TMP.y;
  } else if (e.mode === 'chase') {
    const P = PATHS[e.path || 'enter'];
    if (e.dist < P.len) {
      e.dist += T.v;
      pointAt(P, Math.min(e.dist, P.len), TMP, e.mir, e.dx); e.x = TMP.x; e.y = TMP.y;
    } else {
      const want = Math.sign(target(s, e.x, e.y).x - e.x);
      e.vx = Math.max(-0.8, Math.min(0.8, e.vx + want * 0.03));
      e.x += e.vx; e.y += T.v;
      if (e.y > H + 14 || e.x < -16 || e.x > W + 16) { enemyGone(s, e); return; }
    }
  } else if (e.mode === 'ship') {
    e.y += B.SCROLL; e.x += e.vx;
    if (e.x < 10 || e.x > W - 10) e.vx = -e.vx;
    if (e.y > H + 14) { enemyGone(s, e); return; }
  } else if (e.mode === 'balloon') {
    e.y += B.SCROLL;
    if (e.y > H + 14) { enemyGone(s, e); return; }
  } else if (e.mode === 'mine') {
    e.y += T.v; e.x += Math.sin(e.t * 0.05 + e.cx) * 0.25;
    if (e.y > H + 10) { enemyGone(s, e); return; }
  } else if (e.mode === 'kragulj') {
    const lim = B.BOSS.kragulj.limit * B.FPS;
    if (e.t > lim) { e.y -= 0.7; if (e.y < -40) { enemyGone(s, e); return; } }
    else if (e.y < 46) e.y += 0.45;
    else { e.turn++; e.x = e.cx + 36 * Math.sin(e.turn * 0.012); e.y = 46 + 5 * Math.sin(e.turn * 0.03); }
  }
  e.vy = e.y - oy; if (e.mode !== 'chase' && e.mode !== 'ship') e.vx = e.x - ox;
  if (e.hitT > 0) e.hitT--;
  // strel
  if (T.fire === 'none') return;
  if (e.mode === 'kragulj' && e.y < 30) return;
  if (T.fire === 'once') {
    if (!e.fired && canFire(s, e.x, e.y)) {
      const p = target(s, e.x, e.y);
      if (e.y < p.y - 40) { aimAt(s, e.x, e.y); e.fired = true; }
    }
    return;
  }
  if (T.fire === 'light') {
    // reflektor: snop se počasi pomika; kdor je v njem beamSpot sličic, prikliče Sršena
    e.ang = Math.PI / 2 + 0.85 * Math.sin(e.t * 0.017 + e.cx);
    if (e.fireT > 0) e.fireT--;
    let lit = false;
    for (const p of s.ps) if (live(p) && p.loop === 0 && inBeam(e, p)) lit = true;
    e.turn = lit ? e.turn + 1 : Math.max(0, e.turn - 2);
    if (e.turn >= B.HAZ.beamSpot && e.fireT === 0) {
      const p = target(s, e.x, e.y + 60);
      const ok = spawnAt(s, 'srsen', Math.max(16, Math.min(W - 16, p.x)), -12);
      e.turn = 0; e.fireT = B.HAZ.beamCd;
      if (ok) s.events.push({ t: 'spotted', x: p.x });
    }
    return;
  }
  if (--e.fireT > 0) return;
  const mul = B.fireMul(diffOf(s));
  if (T.fire === 'mine') {
    const x = e.x, y = e.y + 8;
    if (canFire(s, x, y) && minDist(s, x, y) >= B.FAIR.spawnMin) {
      const m = spawnEnemy(s, 'mina', 'mine', null, false, 0, -1, false);
      if (m) { m.x = x; m.y = y; m.cx = e.t; s.fw[s.fwi]++; s.fws++; s.events.push({ t: 'mine' }); }
    }
    e.fireT = Math.round(range(s, T.every[0], T.every[1]) * mul);
    return;
  }
  if (T.fire === 'launch') {
    if (e.y > 8 && e.y < H * 0.55) spawnAt(s, 'osa', e.x, e.y + 4);
    e.fireT = Math.round(range(s, T.every[0], T.every[1]) * mul);
    return;
  }
  const n = T.fire === 'fan' ? 3 : 1;
  const fx0 = T.fire === 'turret' ? e.x + ((e.t >> 6) & 1 ? 12 : -12) : e.x, fy0 = e.y + (T.fire === 'turret' ? 4 : 3);
  if (!canFire(s, fx0, fy0, n)) { e.fireT = 20; return; }
  if (T.fire === 'down') eFire(s, fx0, fy0, 0, 1);
  else if (T.fire === 'aim' || T.fire === 'turret') aimAt(s, fx0, fy0);
  else if (T.fire === 'fan') {
    const p = target(s, fx0, fy0);
    const a = Math.atan2(p.y - fy0, p.x - fx0);
    for (let k = -1; k <= 1; k++) fireAng(s, fx0, fy0, a + k * 0.35);
  }
  e.fireT = Math.round(range(s, T.every[0], T.every[1]) * mul);
}

/* ------------------------------------------------------------ igralec */
const hitR = p => B.PLAYER.hitR * p.hm;

/** Premik letala za masko m (konstantna hitrost, veter, meje polja). Isto uporablja napoved gosta v co-opu. */
export function moveXY(o, m, wind = 0) {
  const dx = (m & IN.R ? 1 : 0) - (m & IN.L ? 1 : 0), dy = (m & IN.D ? 1 : 0) - (m & IN.U ? 1 : 0);
  const v = dx && dy ? B.PLAYER.diag : B.PLAYER.speed;
  o.x = Math.max(B.PLAYER.minX, Math.min(B.PLAYER.maxX, o.x + dx * v + wind));
  o.y = Math.max(B.PLAYER.minY, Math.min(B.PLAYER.maxY, o.y + dy * v));
  return o;
}

function stepPlayer(s, p, m) {
  const pressed = m & ~p.prev;
  p.prev = m;
  if (!live(p)) return;
  moveXY(p, m, s.wind);
  if (p.inv > 0) p.inv--;
  if (p.fireCd > 0) p.fireCd--;
  if (p.loop > 0) { if (--p.loop === 0) p.loopCd = B.LOOP.after; }
  else if (p.loopCd > 0) p.loopCd--;
  // salto
  if (pressed & IN.LOOP && p.loop === 0 && p.loopCd === 0 && (p.loops > 0 || s.infLoops)) {
    p.loop = B.LOOP.frames;
    if (!s.infLoops) p.loops--;
    p.loopsUsed++;
    s.events.push({ t: 'loop', who: p.i });
  }
  // strel
  if (m & IN.FIRE && p.fireCd === 0 && p.loop === 0 && p.loopCd === 0) {
    let leads = 0;
    for (const b of s.shots) if (b.on && b.lead && b.o === p.i) leads++;
    if (leads < B.SHOT.maxShots) {
      const sp = -B.SHOT.speed, fv = B.SHOT.fanVX;
      let first = true;
      const shot = (x, y, vx) => { const b = freeSlot(s.shots); if (!b) return; b.on = true; b.x = x; b.y = y; b.vx = vx; b.vy = sp; b.lead = first; b.o = p.i; first = false; };
      if (p.dbl) { shot(p.x - 3, p.y - 6, 0); shot(p.x + 3, p.y - 6, 0); } else shot(p.x, p.y - 7, 0);
      if (p.fan) { shot(p.x - 5, p.y - 4, -fv); shot(p.x + 5, p.y - 4, fv); }
      if (p.wingL) shot(p.x - 14, p.y - 2, 0);
      if (p.wingR) shot(p.x + 14, p.y - 2, 0);
      p.fireCd = B.SHOT.every;
      s.events.push({ t: 'shot', who: p.i });
    }
  }
}

/** Ali je igralec ranljiv. */
const vulnerable = (s, p) => live(p) && p.inv === 0 && p.loop === 0 && !s.god;

function hitPlayer(s, p) {
  s.lv.hits++; p.hits++;
  p.lives--;
  p.alive = false; p.deadT = B.PLAYER.respawn;
  const lost = loseStage(p);
  fx(s, p.x, p.y, true);
  s.events.push({ t: 'hit', x: p.x, y: p.y, lost, lives: p.lives, who: p.i });
}

/** Spremljevalec (strani: -1 levo, 1 desno) prestreže zadetek. */
function escortHit(s, p, side) {
  if (side < 0) p.wingL = false; else p.wingR = false;
  fx(s, p.x + side * 14, p.y + 2, false);
  s.events.push({ t: 'escort', side, who: p.i });
}

function respawn(s, p) {
  p.alive = true; p.out = false; p.inv = B.PLAYER.invuln; p.x = startX(p.i, activePlayers(s).length); p.y = B.PLAYER.startY; p.loop = 0; p.loopCd = 0;
  s.events.push({ t: 'respawn', who: p.i, boss: !!s.boss });
}

/** Razdalja točke do daljice (vrv med baloni). */
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
}

/* ------------------------------------------------------------ trki */
function collide(s) {
  // streli igralcev → sovražniki / šef
  for (const b of s.shots) {
    if (!b.on) continue;
    b.x += b.vx; b.y += b.vy;
    if (b.y < -8 || b.x < -8 || b.x > W + 8) { b.on = false; continue; }
    const who = s.ps[b.o] || s.ps[0];
    for (const e of s.en) {
      if (!e.on) continue;
      const r = ENEMIES[e.type].r + B.SHOT.r;
      if (Math.abs(b.x - e.x) < r && Math.abs(b.y - e.y) < r && (b.x - e.x) ** 2 + (b.y - e.y) ** 2 < r * r) {
        b.on = false; e.hp -= B.SHOT.dmg; e.hitT = 4;
        if (e.hp <= 0) killEnemy(s, e, who); else s.events.push({ t: 'dmg', type: e.type });
        break;
      }
    }
    if (b.on && s.boss) {
      const mod = BOSSES[s.boss.id];
      const i = mod.hit(s.boss, b.x, b.y, B.SHOT.r);
      if (i >= 0) {
        b.on = false;
        const part = s.boss.parts[i];
        part.hp -= B.SHOT.dmg; part.hitT = 4;
        if (part.hp <= 0) {
          addScore(s, B.SCORE.part, who);
          fx(s, s.boss.x + part.x, s.boss.y + part.y, true);
          s.events.push({ t: 'part', id: part.id, x: s.boss.x + part.x, y: s.boss.y + part.y, pts: B.SCORE.part });
          mod.onPartDown(s.boss, i);
          if (s.boss.killed) { s.lv.bossKilled = true; s.events.push({ t: 'bossDown', id: s.boss.id }); }
        } else s.events.push({ t: 'dmg', type: 'boss' });
      }
    }
  }
  // sovražni izstrelki
  for (const b of s.eb) {
    if (!b.on) continue;
    b.x += b.vx; b.y += b.vy;
    if (b.y < -6 || b.y > H + 6 || b.x < -6 || b.x > W + 6) { b.on = false; continue; }
    for (const p of s.ps) {
      if (!live(p)) continue;
      if (p.loop === 0) {
        if (p.wingL && (b.x - (p.x - 14)) ** 2 + (b.y - (p.y + 2)) ** 2 < 16) { b.on = false; escortHit(s, p, -1); break; }
        if (p.wingR && (b.x - (p.x + 14)) ** 2 + (b.y - (p.y + 2)) ** 2 < 16) { b.on = false; escortHit(s, p, 1); break; }
      }
      const r = hitR(p) + B.EBULLET.r;
      if (vulnerable(s, p) && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < r * r) { b.on = false; hitPlayer(s, p); break; }
    }
  }
  // trk z letali (in vrvmi balonov)
  for (const p of s.ps) {
    if (!live(p) || p.loop !== 0) continue;
    const pr = hitR(p);
    for (const e of s.en) {
      if (!e.on || !ENEMIES[e.type].air) continue;
      if (e.type === 'balon' && e.link >= 0 && vulnerable(s, p)) {
        const o = s.en[e.link];
        if (o.on && o.x > e.x && segDist(p.x, p.y, e.x, e.y + 6, o.x, o.y + 6) < pr + 1) { hitPlayer(s, p); s.events.push({ t: 'rope' }); break; }
      }
      const r = pr + ENEMIES[e.type].r * 0.8;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < r * r) {
        if (!vulnerable(s, p)) continue;
        e.hp -= 3;
        if (e.hp <= 0) killEnemy(s, e, p);
        hitPlayer(s, p);
        break;
      }
      for (const side of [-1, 1]) {
        if (!(side < 0 ? p.wingL : p.wingR)) continue;
        const ex = p.x + side * 14, rr = 3 + ENEMIES[e.type].r * 0.8;
        if ((e.x - ex) ** 2 + (e.y - p.y) ** 2 < rr * rr) { escortHit(s, p, side); e.hp -= 1; if (e.hp <= 0) killEnemy(s, e, p); }
      }
      if (!live(p)) break;
    }
  }
  // stene kanjona: trk = zadetek; med nedotakljivostjo in saltom te stena le zadrži
  if (s.wall > 0) for (const p of s.ps) {
    if (!live(p)) continue;
    const pr = hitR(p), lo = s.wall + pr, hi = W - s.wall - pr;
    if (p.x < lo || p.x > hi) {
      if (vulnerable(s, p)) { hitPlayer(s, p); s.events.push({ t: 'wall' }); }
      else p.x = Math.max(lo, Math.min(hi, p.x));
    }
  }
  // strele (z opozorilom HAZ.boltWarn)
  for (const bt of s.bolts) {
    if (bt.t < B.HAZ.boltWarn || bt.t >= B.HAZ.boltWarn + B.HAZ.boltStrike) continue;
    for (const p of s.ps) if (vulnerable(s, p) && Math.abs(p.x - bt.x) < B.HAZ.boltR + hitR(p)) { hitPlayer(s, p); s.events.push({ t: 'boltHit' }); }
  }
  // značka nadgradnje (dobi jo, kdor jo pobere)
  const bd = s.badge;
  if (bd.on) {
    bd.y += 0.35;
    if (bd.y > H + 8) { bd.on = false; s.events.push({ t: 'badgeLost' }); }
    else for (const p of s.ps) {
      if (!live(p) || (bd.x - p.x) ** 2 + (bd.y - p.y) ** 2 >= 100) continue;
      bd.on = false;
      const k = resolveBadge(p, bd.kind);
      if (k === 'loop') p.loops = Math.min(B.LOOP.max, p.loops + 1);
      else if (k === 'pts') addScore(s, B.SCORE.badgePts, p);
      else applyPower(p, k);
      s.events.push({ t: 'badge', kind: k, want: bd.kind, pts: k === 'pts' ? B.SCORE.badgePts : 0, who: p.i });
      if (p.wingL && p.wingR && p.fan && !s.run.squad) { s.run.squad = true; s.events.push({ t: 'squad', who: p.i }); }
      break;
    }
  }
  // značka »rešitev« (co-op): vrne soigralca brez življenj
  const rc = s.rescue;
  if (rc.on) {
    rc.y += 0.3;
    if (rc.y > H + 8) rc.on = false;
    else for (const p of s.ps) {
      if (!live(p) || (rc.x - p.x) ** 2 + (rc.y - p.y) ** 2 >= 100) continue;
      rc.on = false;
      const q = s.ps.find(o => o.out && !o.away);
      if (q) { q.lives = 1; respawn(s, q); s.run.rescues++; s.run.rescuedBy[p.i]++; s.events.push({ t: 'rescue', by: p.i, who: q.i }); }
      break;
    }
  }
}

/* ------------------------------------------------------------ ovire nivoja (stene, veter, strele) */
/** Širina stene kanjona ob času sec (linearno med točkami). */
export function wallAt(L, sec) {
  const k = L.walls;
  if (!k) return 0;
  if (sec <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (sec <= k[i][0]) {
    const [t0, w0] = k[i - 1], [t1, w1] = k[i];
    return w0 + (w1 - w0) * (sec - t0) / (t1 - t0 || 1);
  }
  return k.at(-1)[1];
}
/** Veter (deterministično iz časa nivoja): px/sličico. */
export const windAt = lt => B.HAZ.windMax * (0.72 * Math.sin(lt / 140) + 0.28 * Math.sin(lt / 47 + 1));

function stepHazards(s, L) {
  s.wall = L.walls ? Math.round(wallAt(L, s.lt / B.FPS * dm(s)) * 2) / 2 : 0;
  s.wind = L.wind ? windAt(s.lt) : 0;
  if (L.bolts) {
    for (let i = s.bolts.length - 1; i >= 0; i--) {
      const bt = s.bolts[i];
      bt.t++;
      if (bt.t === B.HAZ.boltWarn) s.events.push({ t: 'bolt', x: bt.x });
      if (bt.t > B.HAZ.boltWarn + B.HAZ.boltStrike + 8) s.bolts.splice(i, 1);
    }
    if (!s.boss && --s.boltT <= 0 && anyAlive(s) && s.bolts.length < 2) {
      const p = target(s, W / 2, H);
      const x = Math.round(Math.max(12, Math.min(W - 12, p.x + range(s, -28, 28))));
      s.bolts.push({ x, t: 0 });
      s.events.push({ t: 'boltWarn', x, warn: B.HAZ.boltWarn });
      s.boltT = Math.round(range(s, B.HAZ.boltEvery[0], B.HAZ.boltEvery[1]) / dm(s));
    }
  }
}

/* ------------------------------------------------------------ korak */
/** En korak (60 Hz). `m` je bitna maska IN (1 igralec) ali seznam mask (po igralcih). Vrne s. */
export function simStep(s, m = 0) {
  s.events.length = 0;
  if (s.over) return s;
  const ms = Array.isArray(m) ? m : [m];
  s.frame++;
  s.lastInput = (ms[0] | 0) & 63;
  // drseče okno strelov (60 sličic)
  s.fwi = (s.fwi + 1) % 60; s.fws -= s.fw[s.fwi]; s.fw[s.fwi] = 0;
  for (const f of s.fx) if (f.on && ++f.t > (f.big ? 40 : 24)) f.on = false;

  if (s.phase === 'intro') {
    s.pt++;
    for (const p of s.ps) { p.y = Math.max(B.PLAYER.startY, p.y - 0.9); p.prev = ms[p.i] | 0; }
    if (s.pt >= B.PH.intro) { s.phase = 'play'; s.pt = 0; for (const p of s.ps) p.y = B.PLAYER.startY; s.events.push({ t: 'go' }); }
    return s;
  }
  if (s.phase === 'landing') { stepLanding(s, ms); return s; }
  if (s.phase === 'ending') { stepEnding(s, ms); return s; }

  // svet: časovnica, sovražniki, igralci, trki
  const L = levelDef(s);
  const D = dm(s);
  s.lt++; s.lv.frames++;
  while (s.wi < L.waves.length && L.waves[s.wi].t * B.FPS / D <= s.lt) triggerWave(s, L.waves[s.wi++]);
  if (s.queue.length) spawnQueued(s);
  for (let i = s.warns.length - 1; i >= 0; i--) if (s.warns[i].until < s.lt) s.warns.splice(i, 1);
  stepHazards(s, L);
  for (const p of s.ps) stepPlayer(s, p, (ms[p.i] | 0) & 63);
  for (const e of s.en) if (e.on) stepEnemy(s, e);
  if (s.boss) {
    const mod = BOSSES[s.boss.id];
    for (const part of s.boss.parts) if (part.hitT > 0) part.hitT--;
    if (!s.boss.killed && !s.boss.leaving && s.boss.t >= s.boss.limit) { s.boss.leaving = true; s.events.push({ t: 'bossAway', id: s.boss.id }); }
    s.bt = target(s, s.boss.x, s.boss.y).i;
    mod.step(s.boss, s, bossApi(s));
  }
  collide(s);

  // smrt in ponovni prihod (vsak igralec posebej); ko so vsi brez življenj → konec
  for (const p of s.ps) {
    if (p.alive || p.out || p.away || p.deadT <= 0) continue;
    if (--p.deadT <= 0) {
      if (p.lives > 0) respawn(s, p);
      else { p.out = true; s.events.push({ t: 'out', who: p.i }); }
    }
  }
  const act = activePlayers(s);
  if (act.length && act.every(p => p.out)) return endRun(s, false);
  const ready = anyAlive(s) && !s.ps.some(p => !p.alive && !p.out && !p.away);

  // konec nivoja
  const endAt = L.length * B.FPS / D;
  if (!s.boss && s.lt >= endAt && s.wi >= L.waves.length && !s.queue.length) {
    if (L.boss && !s.lv.bossDone) {
      s.boss = BOSSES[L.boss].init({ hpMul: L.hpMul || 1, diff: L.diff });
      s.bolts = [];
      if (s.phase === 'play') s.phase = 'boss';
      s.events.push({ t: 'boss', id: L.boss });
    } else if (ready) {
      const kr = s.en.some(e => e.on && e.type === 'kragulj');
      const any = s.en.some(e => e.on && e.mode !== 'ship' && e.mode !== 'balloon');
      if (!kr && (!any || ++s.clearT > B.PH.clearWait)) startLanding(s);
    }
  } else if (s.boss && s.boss.done) {
    if (!s.lv.bossDone) { s.lv.bossDone = true; s.events.push({ t: 'bossEnd', id: s.boss.id, killed: s.boss.killed }); }
    if (ready && ++s.bossOut > B.PH.bossOut) { s.boss = null; s.phase = 'play'; startLanding(s); }
  }
  return s;
}

function startLanding(s) {
  const L = levelDef(s);
  s.phase = 'landing'; s.pt = 0;
  for (const a of [s.shots, s.eb]) for (const o of a) o.on = false;
  s.badge.on = false; s.rescue.on = false; s.bolts = [];
  const score0 = s.score;
  s.bonuses = s.ps.map(p => {
    const b = landingBonus({ kills: s.lv.kills, total: s.lv.total, loopsLeft: s.infLoops || p.out || p.away ? 0 : p.loops, hits: p.away ? 1 : p.hits, boss: s.lv.boss, bossKilled: s.lv.bossKilled });
    if (p.out || p.away) { b.sum = 0; b.pctPts = 0; b.bossPts = 0; b.noHitPts = 0; }
    addScore(s, b.sum, p);
    return b;
  });
  const b = s.bonuses[0];
  s.bonus = b;
  const loopsUsed = s.ps.reduce((a, p) => a + p.loopsUsed, 0);
  const rec = { n: L.n, name: L.name, daily: !!L.daily, round: s.round, kills: b.kills, total: b.total, pct: b.pct, hits: s.lv.hits, loopsUsed,
    boss: b.boss, bossKilled: b.bossKilled, bonus: s.score - score0, points: s.score - s.lv.score0, frames: s.lv.frames, byType: { ...s.lv.byType } };
  s.log.push(rec);
  s.run.levelsDone++;
  if (b.bossKilled && b.boss) s.run.bosses.push(b.boss);
  if (b.bossKilled && b.boss === 'finale') s.run.finale = true;
  if (b.pct >= 100 && b.total > 0) s.run.perfect++;
  if (s.lv.hits === 0) s.run.noHit++;
  if (s.lv.hits === 0 && s.ps.length > 1) s.run.coopClean++;
  if (loopsUsed === 0) s.run.loopless.push(L.n);
  s.events.push({ t: 'landing', rec, bonus: b });
}

function pressedAny(s, ms) {
  let pr = 0;
  for (const p of s.ps) { const m = (ms[p.i] | 0) & 63; pr |= m & ~p.prev; p.prev = m; }
  return pr;
}

function stepLanding(s, ms) {
  s.pt++;
  const pressed = pressedAny(s, ms);
  for (const p of s.ps) p.y = Math.max(-30, p.y - (s.pt < 120 ? 0 : 0.6));
  if (s.pt >= B.PH.landing || (s.pt > B.PH.landSkip && pressed & (IN.FIRE | IN.LOOP))) {
    const L = levelDef(s);
    if (L.n === LAST && !L.daily) startEnding(s);
    else if (s.li + 1 < s.levels.length) { s.li++; startLevel(s); }
    else endRun(s, true);
  }
}

/** Zaključna sekvenca po finalu: trdnjava v morju, praznovanje na nosilki, odjavna špica s statistiko. */
function startEnding(s) {
  s.phase = 'ending'; s.pt = 0;
  for (const e of s.en) e.on = false;
  s.events.push({ t: 'ending', round: s.round });
}
function stepEnding(s, ms) {
  s.pt++;
  const pressed = pressedAny(s, ms);
  if (s.pt >= B.ENDING.frames || (s.pt > B.ENDING.skip && pressed & (IN.FIRE | IN.LOOP))) {
    if (s.mode === 'campaign' || s.mode === 'continue') {
      // 2. krog (kot v arkadnih klasikah): od 1. nivoja, hitrejši izstrelki, gostejši valovi, točke ×2
      s.round++; s.levels = runLevels('campaign', 1); s.li = 0;
      s.events.push({ t: 'round', round: s.round });
      startLevel(s);
    } else endRun(s, true);
  }
}

function endRun(s, won) {
  s.phase = 'over'; s.over = true; s.won = won; s.pt = 0;
  s.events.push({ t: 'over', won });
  return s;
}

/** Prekini tek (doseženo ostane). */
export function simQuit(s) { if (!s.over) endRun(s, false); }

/** Igralec je odšel (co-op): letalo izgine, dokler se ne vrne (setAway(s, i, false)). */
export function setAway(s, i, away) {
  const p = s.ps[i];
  if (!p || p.away === away) return;
  p.away = away;
  if (away) { p.alive = false; p.deadT = 0; }
  else if (!p.out) { if (p.lives > 0) respawn(s, p); else p.out = true; }
}

/** Povzetek teka za UI, nagrade in lestvico. */
export function summary(s) {
  const kills = s.log.reduce((a, l) => a + l.kills, 0), total = s.log.reduce((a, l) => a + l.total, 0);
  const cur = s.phase !== 'landing' && s.phase !== 'ending' && !(s.over && s.won) ? s.lv : null;
  const allKills = kills + (cur ? cur.kills : 0), allTotal = total + (cur ? cur.total : 0);
  const lastLevel = levelDef(s).n;
  return {
    score: s.score, won: s.won, levelsDone: s.run.levelsDone, level: lastLevel, round: s.round, kills: s.run.kills, byType: { ...s.run.byType },
    pct: allTotal ? Math.floor(100 * allKills / allTotal) : 0, bosses: [...s.run.bosses], perfect: s.run.perfect, noHit: s.run.noHit,
    squad: s.run.squad, loopless: [...s.run.loopless], log: s.log.map(l => ({ ...l })), frames: s.frame,
    finale: s.run.finale, rescues: s.run.rescues, rescuedBy: [...(s.run.rescuedBy || [0, 0])], coopClean: s.run.coopClean,
    players: s.ps.map(p => ({ score: p.score, kills: p.kills, lives: Math.max(0, p.lives) })),
  };
}

/** Hash stanja (determinizem, testi). Neaktivni elementi bazenov ne štejejo (posnetek stanja jih ne prenaša). */
export function stateHash(s) {
  const off = a => a.map(o => (o.on ? o : 0));
  const { events, shots, eb, en, fx: f, ...rest } = s;
  void events;
  return hashString(JSON.stringify({ ...rest, shots: off(shots), eb: off(eb), en: off(en), fx: off(f) }));
}

/** Debug: preskoči na sekundo `sec` v trenutnem nivoju (brez valov pred tem; `sec` ≥ dolžina = šef). */
export function simSkipTo(s, sec) {
  const L = levelDef(s);
  s.phase = 'play'; s.pt = 0;
  for (const p of s.ps) p.y = B.PLAYER.startY;
  s.lt = Math.max(0, Math.round(Math.min(sec, L.length) * B.FPS / dm(s)));
  while (s.wi < L.waves.length && L.waves[s.wi].t * B.FPS / dm(s) <= s.lt) s.wi++;
  s.events.push({ t: 'go' });
}
