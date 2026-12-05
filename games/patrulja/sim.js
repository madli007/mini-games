/* =====================================================================
   LETALSKA PATRULJA — simulacija (čista logika, brez DOM-a in brez Math.random).
   simInit({ seed, level, mode, lives, god, infLoops }) → s · simStep(s, maska) · fiksen korak 60 Hz.
   Maska: L=1, R=2, U=4, D=8, FIRE=16, LOOP=32 (IN). Dogodki koraka v s.events, faza v s.phase
   ('intro' | 'play' | 'dead' | 'boss' | 'landing' | 'over').
   Naključje: mulberry32 (isti algoritem kot hub.rng) s stanjem v s.rs → stanje je navaden JSON
   (posnetki stanja, hash, co-op v 2. delu). Celoten tek = seed + zaporedje mask (replay.js).
   Načini: 'campaign' (nivo N … 8), 'continue' (od nivoja N, ne gre na lestvico kampanje),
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
import { livesBetween, landingBonus, resolveBadge, applyPower, loseStage } from './score.js';

export const IN = { L: 1, R: 2, U: 4, D: 8, FIRE: 16, LOOP: 32 };
export const BOSSES = { velikan: VELIKAN, trdnjava: TRDNJAVA };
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
  const n = Math.max(1, Math.min(LEVELS.length, level | 0 || 1));
  if (mode === 'practice') return [n];
  return Array.from({ length: LEVELS.length - n + 1 }, (_, i) => n + i);
}
/** Definicija trenutnega nivoja. */
export function levelDef(s) {
  const k = s.levels[s.li];
  return k === 'daily' ? dailyLevel(s.seed) : LEVELS[k - 1];
}

/* ------------------------------------------------------------ bazeni (brez alokacij v zanki) */
const pool = (n, mk) => Array.from({ length: n }, mk);
const mkEnemy = () => ({ on: false, type: 'osa', hp: 0, x: 0, y: 0, vx: 0, vy: 0, mode: 'path', path: '', dist: 0, mir: false, dx: 0, grp: -1, fireT: 0, fired: false, counts: true, t: 0, side: 'top', warned: 0, hitT: 0, cx: 0, turn: 0 });
const mkBullet = () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, lead: false });
const mkFx = () => ({ on: false, x: 0, y: 0, t: 0, big: false });

export function simInit(o = {}) {
  const mode = o.mode || 'campaign';
  const s = {
    v: 1, seed: String(o.seed ?? 'x'), mode, levels: runLevels(mode, o.level), li: 0,
    rs: hashString(String(o.seed ?? 'x') + ':patrulja') >>> 0,
    god: !!o.god, infLoops: !!o.infLoops,
    frame: 0, phase: 'intro', pt: 0, lt: 0, wi: 0,
    lives: o.lives ?? B.LIVES.start, score: 0,
    p: { x: W / 2, y: H + 20, alive: true, inv: 0, loop: 0, loopCd: 0, fireCd: 0, dbl: false, wingL: false, wingR: false, fan: false, prev: 0, deadT: 0 },
    loops: B.LOOP.perLevel, loopsUsed: 0,
    shots: pool(B.MAX.shots * 2, mkBullet), eb: pool(B.MAX.ebullets, mkBullet), en: pool(B.MAX.enemies, mkEnemy), fx: pool(B.MAX.fx, mkFx),
    badge: { on: false, x: 0, y: 0, kind: 'dbl' }, badgeIdx: 0,
    groups: [], queue: [], warns: [],
    boss: null, bossOut: 0, clearT: 0,
    fw: new Array(60).fill(0), fwi: 0, fws: 0,
    lv: null,     // statistika nivoja
    run: { kills: 0, byType: {}, levelsDone: 0, bosses: [], perfect: 0, noHit: 0, squad: false, loopless: [] },
    log: [], bonus: null, events: [], lastInput: 0, over: false, won: false,
  };
  startLevel(s);
  return s;
}

function startLevel(s) {
  const L = levelDef(s);
  s.phase = 'intro'; s.pt = 0; s.lt = 0; s.wi = 0; s.clearT = 0; s.bossOut = 0;
  s.loops = B.LOOP.perLevel; s.loopsUsed = 0;
  s.p.x = W / 2; s.p.y = H + 20; s.p.alive = true; s.p.inv = 0; s.p.loop = 0; s.p.loopCd = 0; s.p.fireCd = 0;
  for (const a of [s.shots, s.eb, s.en]) for (const o of a) o.on = false;
  s.badge.on = false; s.badgeIdx = 0;
  s.groups = []; s.queue = []; s.warns = []; s.boss = null; s.bonus = null;
  s.lv = { n: L.n, name: L.name, kills: 0, total: 0, hits: 0, byType: {}, boss: L.boss || (L.endKragulj ? 'kragulj' : null), bossKilled: false, frames: 0, score0: s.score };
  s.events.push({ t: 'level', n: L.n, name: L.name, daily: !!L.daily });
}

/* ------------------------------------------------------------ točke */
export function addScore(s, pts) {
  if (pts <= 0) return;
  const extra = livesBetween(s.score, s.score + pts);
  s.score += pts;
  if (extra > 0) {
    const before = s.lives;
    s.lives = Math.min(B.LIVES.max, s.lives + extra);
    if (s.lives > before) s.events.push({ t: 'life' });
  }
}

/* ------------------------------------------------------------ izstrelki */
function freeSlot(a) { for (let i = 0; i < a.length; i++) if (!a[i].on) return a[i]; return null; }
const diffOf = s => levelDef(s).diff;

/** Ali sme sovražnik ta korak izstreliti n krogel (meja gostote + razdalja do igralca). */
function canFire(s, x, y, n = 1) {
  if (s.fws + n > B.capFor(diffOf(s))) return false;
  if (!s.p.alive) return false;
  if (Math.hypot(x - s.p.x, y - s.p.y) < B.FAIR.fireMin) return false;
  return x > 2 && x < W - 2 && y > 2 && y < H - 24;
}
function eFire(s, x, y, vx, vy) {
  const b = freeSlot(s.eb);
  if (!b) return false;
  const k = B.EBULLET.speed / (Math.hypot(vx, vy) || 1);
  b.on = true; b.x = x; b.y = y; b.vx = vx * k; b.vy = vy * k; b.lead = false;
  s.fw[s.fwi]++; s.fws++;
  return true;
}
const aimAt = (s, x, y) => eFire(s, x, y, s.p.x - x, s.p.y - y);
const fireAng = (s, x, y, a) => eFire(s, x, y, Math.cos(a), Math.sin(a));

/** API za šefe (iste omejitve kot navadni sovražniki). */
function bossApi(s) {
  return {
    get px() { return s.p.x; }, get py() { return s.p.y; },
    rnd: () => rnd(s),
    fire: (x, y, vx, vy) => canFire(s, x, y) && eFire(s, x, y, vx, vy),
    aim: (x, y) => canFire(s, x, y) && aimAt(s, x, y),
    fireAng: (x, y, a) => canFire(s, x, y) && fireAng(s, x, y, a),
    spawn: (type, x, y) => {
      if (Math.hypot(x - s.p.x, y - s.p.y) < B.FAIR.spawnMin) return false;
      const e = spawnEnemy(s, type, 'chase', null, false, 0, -1, false);
      if (!e) return false;
      e.x = x; e.y = y; e.dist = 1e9; e.vx = 0;
      return true;
    },
  };
}

/* ------------------------------------------------------------ sovražniki */
function spawnEnemy(s, type, mode, path, mir, dx, grp, counts) {
  const e = freeSlot(s.en);
  if (!e) return null;
  const T = ENEMIES[type];
  e.on = true; e.type = type; e.hp = T.hp; e.mode = mode; e.path = path || ''; e.mir = !!mir; e.dx = dx; e.grp = grp;
  e.dist = 0; e.t = 0; e.vx = 0; e.vy = 0; e.fired = false; e.counts = counts; e.hitT = 0; e.turn = 0;
  e.fireT = Math.round(range(s, 12, T.every[0] * 0.6) * B.fireMul(diffOf(s)));
  if (mode === 'path' || mode === 'chase') { pointAt(PATHS[path || 'enter'], 0, TMP, e.mir, dx); e.x = TMP.x; e.y = TMP.y; }
  else if (mode === 'ship') { e.x = W / 2 + dx; e.y = -12; e.vx = (rnd(s) - 0.5) * 0.2; }
  else if (mode === 'kragulj') { e.x = W / 2 + dx; e.y = -34; e.cx = e.x; }
  if (counts) s.lv.total++;
  return e;
}

/** Sproži val iz časovnice: opozorilo (s strani/od zadaj) in vrsta letal z zamikom. */
function triggerWave(s, ent) {
  const w = WAVES[ent.w];
  const side = waveSide(ent.w, !!ent.m);
  const warn = side === 'top' ? 0 : B.warnFor(diffOf(s));
  const g = { total: w.n, spawned: 0, killed: 0, gone: 0, marked: !!ent.k, type: w.type, done: false };
  s.groups.push(g);
  const gi = s.groups.length - 1;
  if (warn) {
    const ex = w.path ? PATHS[w.path] : null;
    const pos = ex ? (side === 'back' ? (ent.m ? W - ex.xs[0] : ex.xs[0]) : ex.ys[0]) : W / 2;
    s.warns.push({ side, pos, from: s.lt, until: s.lt + warn });
    s.events.push({ t: 'warn', side });
  }
  const xo = side === 'top' || side === 'back' ? (ent.x || 0) : 0;
  for (let i = 0; i < w.n; i++) {
    s.queue.push({ at: s.lt + warn + i * w.gap, wave: ent.w, m: !!ent.m, dx: xo + (w.dx ? (i - (w.n - 1) / 2) * w.dx : 0), gi, side, warn });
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
      s.events.push({ t: 'spawn', type: w.type, side: q.side, warned: q.warn, d: Math.hypot(e.x - s.p.x, e.y - s.p.y) });
    } else g.gone++;
    s.queue.splice(i, 1); i--;
  }
}

function enemyGone(s, e) {
  e.on = false;
  if (e.grp >= 0) { const g = s.groups[e.grp]; g.gone++; }
}

function killEnemy(s, e) {
  const T = ENEMIES[e.type];
  e.on = false;
  const pts = B.SCORE[e.type] || 0;
  addScore(s, pts);
  if (e.counts) { s.lv.kills++; s.lv.byType[e.type] = (s.lv.byType[e.type] | 0) + 1; }
  s.run.kills++; s.run.byType[e.type] = (s.run.byType[e.type] | 0) + 1;
  fx(s, e.x, e.y, T.size >= 20);
  s.events.push({ t: 'kill', type: e.type, x: e.x, y: e.y, pts, big: T.size >= 20 });
  if (e.type === 'kragulj' && levelDef(s).endKragulj) s.lv.bossKilled = true;
  if (e.grp >= 0) {
    const g = s.groups[e.grp];
    g.killed++;
    if (g.killed === g.total && !g.done) {
      g.done = true;
      if (g.total > 1) { addScore(s, B.SCORE.formation); s.events.push({ t: 'formation', x: e.x, y: e.y, pts: B.SCORE.formation, marked: g.marked }); }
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
      const want = Math.sign(s.p.x - e.x);
      e.vx = Math.max(-0.8, Math.min(0.8, e.vx + want * 0.03));
      e.x += e.vx; e.y += T.v;
      if (e.y > H + 14 || e.x < -16 || e.x > W + 16) { enemyGone(s, e); return; }
    }
  } else if (e.mode === 'ship') {
    e.y += B.SCROLL; e.x += e.vx;
    if (e.x < 10 || e.x > W - 10) e.vx = -e.vx;
    if (e.y > H + 14) { enemyGone(s, e); return; }
  } else if (e.mode === 'kragulj') {
    const lim = B.BOSS.kragulj.limit * B.FPS;
    if (e.t > lim) { e.y -= 0.7; if (e.y < -40) { enemyGone(s, e); return; } }
    else if (e.y < 46) e.y += 0.45;
    else { e.turn++; e.x = e.cx + 36 * Math.sin(e.turn * 0.012); e.y = 46 + 5 * Math.sin(e.turn * 0.03); }
  }
  e.vy = e.y - oy; if (e.mode !== 'chase' && e.mode !== 'ship') e.vx = e.x - ox;
  if (e.hitT > 0) e.hitT--;
  // strel
  if (e.mode === 'kragulj' && e.y < 30) return;
  if (T.fire === 'once') {
    if (!e.fired && e.y < s.p.y - 40 && canFire(s, e.x, e.y)) { aimAt(s, e.x, e.y); e.fired = true; }
    return;
  }
  if (--e.fireT > 0) return;
  const mul = B.fireMul(diffOf(s));
  const n = T.fire === 'fan' ? 3 : T.fire === 'turret' ? 1 : 1;
  const fx0 = T.fire === 'turret' ? e.x + ((e.t >> 6) & 1 ? 12 : -12) : e.x, fy0 = e.y + (T.fire === 'turret' ? 4 : 3);
  if (!canFire(s, fx0, fy0, n)) { e.fireT = 20; return; }
  if (T.fire === 'down') eFire(s, fx0, fy0, 0, 1);
  else if (T.fire === 'aim' || T.fire === 'turret') aimAt(s, fx0, fy0);
  else if (T.fire === 'fan') {
    const a = Math.atan2(s.p.y - fy0, s.p.x - fx0);
    for (let k = -1; k <= 1; k++) fireAng(s, fx0, fy0, a + k * 0.35);
  }
  e.fireT = Math.round(range(s, T.every[0], T.every[1]) * mul);
}

/* ------------------------------------------------------------ igralec */
function stepPlayer(s, m) {
  const p = s.p;
  const pressed = m & ~p.prev;
  p.prev = m;
  if (!p.alive) return;
  const dx = (m & IN.R ? 1 : 0) - (m & IN.L ? 1 : 0), dy = (m & IN.D ? 1 : 0) - (m & IN.U ? 1 : 0);
  const v = dx && dy ? B.PLAYER.diag : B.PLAYER.speed;
  p.x = Math.max(B.PLAYER.minX, Math.min(B.PLAYER.maxX, p.x + dx * v));
  p.y = Math.max(B.PLAYER.minY, Math.min(B.PLAYER.maxY, p.y + dy * v));
  if (p.inv > 0) p.inv--;
  if (p.fireCd > 0) p.fireCd--;
  if (p.loop > 0) { if (--p.loop === 0) p.loopCd = B.LOOP.after; }
  else if (p.loopCd > 0) p.loopCd--;
  // salto
  if (pressed & IN.LOOP && p.loop === 0 && p.loopCd === 0 && (s.loops > 0 || s.infLoops)) {
    p.loop = B.LOOP.frames;
    if (!s.infLoops) s.loops--;
    s.loopsUsed++;
    s.events.push({ t: 'loop' });
  }
  // strel
  if (m & IN.FIRE && p.fireCd === 0 && p.loop === 0 && p.loopCd === 0) {
    let leads = 0;
    for (const b of s.shots) if (b.on && b.lead) leads++;
    if (leads < B.SHOT.maxShots) {
      const sp = -B.SHOT.speed, fv = B.SHOT.fanVX;
      let first = true;
      const shot = (x, y, vx) => { const b = freeSlot(s.shots); if (!b) return; b.on = true; b.x = x; b.y = y; b.vx = vx; b.vy = sp; b.lead = first; first = false; };
      if (p.dbl) { shot(p.x - 3, p.y - 6, 0); shot(p.x + 3, p.y - 6, 0); } else shot(p.x, p.y - 7, 0);
      if (p.fan) { shot(p.x - 5, p.y - 4, -fv); shot(p.x + 5, p.y - 4, fv); }
      if (p.wingL) shot(p.x - 14, p.y - 2, 0);
      if (p.wingR) shot(p.x + 14, p.y - 2, 0);
      p.fireCd = B.SHOT.every;
      s.events.push({ t: 'shot' });
    }
  }
}

/** Ali je igralec ranljiv. */
const vulnerable = s => s.p.alive && s.p.inv === 0 && s.p.loop === 0 && !s.god;

function hitPlayer(s) {
  const p = s.p;
  s.lv.hits++;
  s.lives--;
  p.alive = false; p.deadT = B.PLAYER.respawn;
  const lost = loseStage(p);
  fx(s, p.x, p.y, true);
  s.events.push({ t: 'hit', x: p.x, y: p.y, lost, lives: s.lives });
  s.phase = 'dead';
}

/** Spremljevalec (strani: -1 levo, 1 desno) prestreže zadetek. */
function escortHit(s, side) {
  const p = s.p;
  if (side < 0) p.wingL = false; else p.wingR = false;
  fx(s, p.x + side * 14, p.y + 2, false);
  s.events.push({ t: 'escort', side });
}

/* ------------------------------------------------------------ trki */
function collide(s) {
  const p = s.p, pr = B.PLAYER.hitR;
  // streli igralca → sovražniki / šef
  for (const b of s.shots) {
    if (!b.on) continue;
    b.x += b.vx; b.y += b.vy;
    if (b.y < -8 || b.x < -8 || b.x > W + 8) { b.on = false; continue; }
    for (const e of s.en) {
      if (!e.on) continue;
      const r = ENEMIES[e.type].r + B.SHOT.r;
      if (Math.abs(b.x - e.x) < r && Math.abs(b.y - e.y) < r && (b.x - e.x) ** 2 + (b.y - e.y) ** 2 < r * r) {
        b.on = false; e.hp -= B.SHOT.dmg; e.hitT = 4;
        if (e.hp <= 0) killEnemy(s, e); else s.events.push({ t: 'dmg', type: e.type });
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
          addScore(s, B.SCORE.part);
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
    if (!p.alive) continue;
    if (p.loop === 0) {
      if (p.wingL && (b.x - (p.x - 14)) ** 2 + (b.y - (p.y + 2)) ** 2 < 16) { b.on = false; escortHit(s, -1); continue; }
      if (p.wingR && (b.x - (p.x + 14)) ** 2 + (b.y - (p.y + 2)) ** 2 < 16) { b.on = false; escortHit(s, 1); continue; }
    }
    const r = pr + B.EBULLET.r;
    if (vulnerable(s) && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < r * r) { b.on = false; hitPlayer(s); }
  }
  // trk z letali
  if (p.alive && p.loop === 0) {
    for (const e of s.en) {
      if (!e.on || !ENEMIES[e.type].air) continue;
      const r = pr + ENEMIES[e.type].r * 0.8;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < r * r) {
        if (!vulnerable(s)) continue;
        e.hp -= 3;
        if (e.hp <= 0) killEnemy(s, e);
        hitPlayer(s);
        break;
      }
      for (const side of [-1, 1]) {
        if (!(side < 0 ? p.wingL : p.wingR)) continue;
        const ex = p.x + side * 14, rr = 3 + ENEMIES[e.type].r * 0.8;
        if ((e.x - ex) ** 2 + (e.y - p.y) ** 2 < rr * rr) { escortHit(s, side); e.hp -= 1; if (e.hp <= 0) killEnemy(s, e); }
      }
    }
  }
  // značka
  const bd = s.badge;
  if (bd.on) {
    bd.y += 0.35;
    if (bd.y > H + 8) { bd.on = false; s.events.push({ t: 'badgeLost' }); }
    else if (p.alive && (bd.x - p.x) ** 2 + (bd.y - p.y) ** 2 < 100) {
      bd.on = false;
      const k = resolveBadge(p, bd.kind);
      if (k === 'loop') s.loops = Math.min(B.LOOP.max, s.loops + 1);
      else if (k === 'pts') addScore(s, B.SCORE.badgePts);
      else applyPower(p, k);
      s.events.push({ t: 'badge', kind: k, want: bd.kind, pts: k === 'pts' ? B.SCORE.badgePts : 0 });
      if (p.wingL && p.wingR && p.fan && !s.run.squad) { s.run.squad = true; s.events.push({ t: 'squad' }); }
    }
  }
}

/* ------------------------------------------------------------ korak */
/** En korak (60 Hz). `m` je bitna maska IN. Vrne s (spremenjen na mestu). */
export function simStep(s, m = 0) {
  s.events.length = 0;
  if (s.over) return s;
  s.frame++;
  s.lastInput = m & 63;
  // drseče okno strelov (60 sličic)
  s.fwi = (s.fwi + 1) % 60; s.fws -= s.fw[s.fwi]; s.fw[s.fwi] = 0;
  for (const f of s.fx) if (f.on && ++f.t > (f.big ? 40 : 24)) f.on = false;

  if (s.phase === 'intro') {
    s.pt++;
    s.p.y = Math.max(B.PLAYER.startY, s.p.y - 0.9);
    s.p.prev = m;
    if (s.pt >= B.PH.intro) { s.phase = 'play'; s.pt = 0; s.p.y = B.PLAYER.startY; s.events.push({ t: 'go' }); }
    return s;
  }
  if (s.phase === 'landing') { stepLanding(s, m); return s; }

  // svet: časovnica, sovražniki, igralec, trki
  const L = levelDef(s);
  s.lt++; s.lv.frames++;
  while (s.wi < L.waves.length && L.waves[s.wi].t * B.FPS <= s.lt) triggerWave(s, L.waves[s.wi++]);
  if (s.queue.length) spawnQueued(s);
  for (let i = s.warns.length - 1; i >= 0; i--) if (s.warns[i].until < s.lt) s.warns.splice(i, 1);
  stepPlayer(s, m);
  for (const e of s.en) if (e.on) stepEnemy(s, e);
  if (s.boss) {
    const mod = BOSSES[s.boss.id];
    for (const part of s.boss.parts) if (part.hitT > 0) part.hitT--;
    if (!s.boss.killed && !s.boss.leaving && s.boss.t >= s.boss.limit) { s.boss.leaving = true; s.events.push({ t: 'bossAway', id: s.boss.id }); }
    mod.step(s.boss, s, bossApi(s));
  }
  collide(s);

  // smrt in ponovni prihod
  if (s.phase === 'dead') {
    if (--s.p.deadT <= 0) {
      if (s.lives <= 0) return endRun(s, false);
      s.p.alive = true; s.p.inv = B.PLAYER.invuln; s.p.x = W / 2; s.p.y = B.PLAYER.startY; s.p.loop = 0; s.p.loopCd = 0;
      s.phase = s.boss ? 'boss' : 'play';
      s.events.push({ t: 'respawn' });
    }
  }

  // konec nivoja
  const endAt = L.length * B.FPS;
  if (!s.boss && s.lt >= endAt && s.wi >= L.waves.length && !s.queue.length) {
    if (L.boss && !s.lv.bossDone) {
      s.boss = BOSSES[L.boss].init({ hpMul: L.hpMul || 1, diff: L.diff });
      if (s.phase === 'play') s.phase = 'boss';
      s.events.push({ t: 'boss', id: L.boss });
    } else if (s.p.alive) {
      const kr = s.en.some(e => e.on && e.type === 'kragulj');
      const any = s.en.some(e => e.on && e.mode !== 'ship');
      if (!kr && (!any || ++s.clearT > B.PH.clearWait)) startLanding(s);
    }
  } else if (s.boss && s.boss.done) {
    if (!s.lv.bossDone) { s.lv.bossDone = true; s.events.push({ t: 'bossEnd', id: s.boss.id, killed: s.boss.killed }); }
    if (s.p.alive && ++s.bossOut > B.PH.bossOut) { s.boss = null; s.phase = 'play'; startLanding(s); }
  }
  return s;
}

function startLanding(s) {
  const L = levelDef(s);
  s.phase = 'landing'; s.pt = 0;
  for (const a of [s.shots, s.eb]) for (const o of a) o.on = false;
  s.badge.on = false;
  const b = landingBonus({ kills: s.lv.kills, total: s.lv.total, loopsLeft: s.infLoops ? 0 : s.loops, hits: s.lv.hits, boss: s.lv.boss, bossKilled: s.lv.bossKilled });
  s.bonus = b;
  addScore(s, b.sum);
  const rec = { n: L.n, name: L.name, daily: !!L.daily, kills: b.kills, total: b.total, pct: b.pct, hits: s.lv.hits, loopsUsed: s.loopsUsed,
    boss: b.boss, bossKilled: b.bossKilled, bonus: b.sum, points: s.score - s.lv.score0, frames: s.lv.frames, byType: { ...s.lv.byType } };
  s.log.push(rec);
  s.run.levelsDone++;
  if (b.bossKilled && b.boss) s.run.bosses.push(b.boss);
  if (b.pct >= 100 && b.total > 0) s.run.perfect++;
  if (b.noHit) s.run.noHit++;
  if (s.loopsUsed === 0) s.run.loopless.push(L.n);
  s.events.push({ t: 'landing', rec, bonus: b });
}

function stepLanding(s, m) {
  s.pt++;
  const pressed = m & ~s.p.prev;
  s.p.prev = m;
  s.p.y = Math.max(-30, s.p.y - (s.pt < 120 ? 0 : 0.6));
  if (s.pt >= B.PH.landing || (s.pt > B.PH.landSkip && pressed & (IN.FIRE | IN.LOOP))) {
    if (s.li + 1 < s.levels.length) { s.li++; startLevel(s); }
    else endRun(s, true);
  }
}

function endRun(s, won) {
  s.phase = 'over'; s.over = true; s.won = won; s.pt = 0;
  s.events.push({ t: 'over', won });
  return s;
}

/** Prekini tek (doseženo ostane). */
export function simQuit(s) { if (!s.over) endRun(s, false); }

/** Povzetek teka za UI, nagrade in lestvico. */
export function summary(s) {
  const kills = s.log.reduce((a, l) => a + l.kills, 0), total = s.log.reduce((a, l) => a + l.total, 0);
  const cur = s.phase !== 'landing' && !(s.over && s.won) ? s.lv : null;
  const allKills = kills + (cur ? cur.kills : 0), allTotal = total + (cur ? cur.total : 0);
  const lastLevel = levelDef(s).n;
  return {
    score: s.score, won: s.won, levelsDone: s.run.levelsDone, level: lastLevel, kills: s.run.kills, byType: { ...s.run.byType },
    pct: allTotal ? Math.floor(100 * allKills / allTotal) : 0, bosses: [...s.run.bosses], perfect: s.run.perfect, noHit: s.run.noHit,
    squad: s.run.squad, loopless: [...s.run.loopless], log: s.log.map(l => ({ ...l })), frames: s.frame,
  };
}

/** Hash stanja (determinizem, testi). */
export function stateHash(s) {
  const { events, ...rest } = s;
  void events;
  return hashString(JSON.stringify(rest));
}

/** Debug: preskoči na sekundo `sec` v trenutnem nivoju (brez valov pred tem; `sec` ≥ dolžina = šef). */
export function simSkipTo(s, sec) {
  const L = levelDef(s);
  s.phase = 'play'; s.pt = 0;
  s.p.y = B.PLAYER.startY;
  s.lt = Math.max(0, Math.round(Math.min(sec, L.length) * B.FPS));
  while (s.wi < L.waves.length && L.waves[s.wi].t * B.FPS <= s.lt) s.wi++;
  s.events.push({ t: 'go' });
}
