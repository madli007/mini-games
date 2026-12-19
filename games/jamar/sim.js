/* =====================================================================
   JAMAR — simulacija enega nivoja (čista logika, 60 korakov/s, brez DOM-a in Math.random).
   simInit({ level (JSON ali pripravljen L), mode: 'pot'|'nivo'|'vadba'|'dnevni', lives, carry: { score, lives, nextLife }, god, seed,
             up: maska nadgradenj menjalca, round: 1|2 }) → s
   simStep(s, maska) — IN: LEFT 1, RIGHT 2, UP 4, DOWN 8, JUMP 16, ATTACK 32.
   s.phase: 'intro' → 'play' ↔ 'dying' → 'tally' → konec (s.over, s.won) | 'over' (brez življenj).
   s.events (v vsakem koraku sveže): za zvok, učinke, točke, dosežke.
   Na kontrolni točki se posname svet (RESET); ob izgubi življenja se vrne (hrana, točke in črke do nje ostanejo).
   Pot je zaporedje nivojev: carryOf(s) prenese točke in življenja v naslednji simInit.
   ===================================================================== */
import { SUB, T, moveX, moveY, overlap, at, rnd } from './engine/physics.js';
import { SPIKE, WATER, SOLID, LAVA, THIN, setTiles } from './engine/tiles.js';
import { B, LIVES, LIFE_FIRST, FPS, PHASE, STONE, TALLY, BEES, LETTERS, FOOD, EN, UP, UP_FOOD_LIFE, FOOD_LIFE, ROUND2 } from './balance.js';
import { IN, makePlayer, movePlayer, clubBox, pogoBounce } from './player.js';
import { makeEnemy, stepEnemy, hitEnemy, hurts } from './enemies.js';
import { addScore, spawnFood, stepFood } from './food.js';
import { stepItems, stepPlats, stepObjects, throwStone } from './items.js';
import { prepLevel } from './levels.js';
import { stepRide, stepWater, stepZones, breakIce, lavaKills } from './nature.js';
import { BOSSES } from './bosses/index.js';

export { IN };
export const MODES = ['pot', 'nivo', 'vadba', 'dnevni'];

export function simInit({ level, mode = 'nivo', lives, carry = null, god = false, seed = 1, up = 0, round = 1 } = {}) {
  const L = level.grid ? level : prepLevel(level, round);
  const s = {
    L, mode, god, up, round: L.round, inf: mode !== 'pot' && mode !== 'dnevni', lives: carry?.lives ?? lives ?? LIVES, nextLife: carry?.nextLife ?? LIFE_FIRST, score: carry?.score ?? 0, score0: carry?.score ?? 0,
    phase: 'intro', pt: 0, why: '', over: false, won: false, quit: false, frame: 0, frames: 0, deaths: 0, hurtN: 0, lettersDone: false, bestPogo: 0, bestCombo: 0,
    tally: null, snap: null, events: [], give: [], pogoNow: false, exitMsg: false, kills: 0, wet: 0, wetHurt: 0, rideHurt: false, rideClean: false,
    // svet (obnovi se s kontrolne točke)
    t: 0, time: L.time * FPS, rng: (seed | 0) || 1, grid: L.grid, p: makePlayer(L.start.x, L.start.y, L.start.dir, up), food: 0, pieces: 0, combo: 0, comboT: 0,
    lava: 0, lov: 0, lovw: 0,
    taken: new Uint8Array(L.food.length), got: new Uint8Array(L.items.length), letters: 0, sec: 0, cp: 0, tooth: false,
    en: L.enemies.map(makeEnemy), fo: [], sh: [], slime: [], boss: null, bossDone: false,
    pl: L.plats.map(a => ({ ...a, py: a.y, vx: 0, vy: 0, on: !a.off, st: 0, c: 0, seen: false })), ob: L.objs.map(o => ({ ...o })),
  };
  s.plats = s.pl;
  s.snap = copyWorld(s);
  return s;
}
const RESET = ['t', 'time', 'rng', 'grid', 'food', 'pieces', 'combo', 'comboT', 'taken', 'got', 'letters', 'sec', 'cp', 'tooth', 'bossDone', 'score', 'lava', 'lov', 'lovw'];
const LISTS = ['en', 'fo', 'sh', 'slime', 'pl', 'ob'];
function copyWorld(a) {
  const o = { p: { ...a.p }, boss: a.boss ? { ...a.boss } : null };
  for (const k of RESET) o[k] = a[k];
  for (const k of LISTS) o[k] = a[k].map(x => ({ ...x }));
  return o;
}
/** Neodvisen klon (reševalnik, testi). */
export function simClone(s) {
  const o = { ...s, ...copyWorld(s), events: [], give: s.give.slice() };
  o.plats = o.pl;
  return o;
}

export function damage(s, from, k = '') {
  const p = s.p;
  if (p.inv || s.phase !== 'play') return false;
  p.inv = B.iframes;
  if (p.shell) { p.shell = false; s.events.push({ t: 'shell', x: p.x, y: p.y }); return true; }
  if (p.st === 'plava') s.wetHurt++;
  if (p.ride) s.rideHurt = true;
  else if (p.st === 'plava') { p.knock = 8; p.atk = 0; p.vx = (p.x < from ? -1 : 1) * 70; } else {
    p.knock = B.knockT; p.atk = 0;
    p.vx = (p.x < from ? -1 : 1) * B.knockVx; p.vy = -B.knockVy; p.st = 'zrak'; p.on = 0; p.jheld = false; p.pogo = 0;
  }
  if (!s.god) { p.hp--; s.hurtN++; }
  s.events.push({ t: 'hurt', k, x: p.x, y: p.y });
  if (p.hp <= 0) die(s, 'zadetek');
  return true;
}
const respawnAt = s => (s.cp ? s.L.cps[s.cp - 1] : s.L.start);
/** Postavi igralca na kontrolno točko (v letečem odseku spet v sedlo); lava in lov ne čakata tik ob njej. */
function placeAt(s, c) {
  const p = s.p;
  Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0, st: c.ride ? 'leti' : 'tla', on: c.ride ? 0 : 1, ride: c.ride ? 1 : 0, knock: 0, atk: 0 });
  if (s.lava) s.lava = Math.max(s.lava, c.y + 6 * T);
  if (s.lov > 0) { s.lov = Math.min(s.lov, c.x - 9 * T); s.lovw = 60; }
}
/** Trk v letu: srček manj in nazaj v sedlo na zadnji kontrolni točki. */
function crash(s) {
  const p = s.p;
  s.events.push({ t: 'crash', x: p.x, y: p.y });
  if (!s.god && !p.inv) { p.hp--; s.hurtN++; }
  s.rideHurt = true;
  if (p.hp <= 0) { die(s, 'zadetek'); return; }
  placeAt(s, respawnAt(s));
  p.inv = B.iframes + 30;
  s.events.push({ t: 'respawn' });
}

export function die(s, why) {
  if (s.phase !== 'play') return;
  if (s.god && why !== 'zadetek') {          // nesmrtnost: nazaj na zadnjo kontrolno točko brez izgube
    placeAt(s, respawnAt(s));
    s.p.inv = B.iframes;
    if (why === 'čas') s.time = 60 * FPS;
    s.events.push({ t: 'respawn' });
    return;
  }
  s.phase = 'dying'; s.pt = 0; s.why = why; s.deaths++;
  s.p.vy = why === 'voda' ? 0 : -300; s.p.vx = 0;
  s.events.push({ t: 'die', why, x: s.p.x, y: s.p.y });
}

/** Obnovi svet z zadnje kontrolne točke. */
function respawn(s) {
  Object.assign(s, copyWorld(s.snap));
  s.plats = s.pl;
  const c = respawnAt(s), stones = s.p.stones;
  s.p = makePlayer(c.x, c.y, s.L.start.dir, s.up);
  s.p.stones = stones; s.p.inv = 40;
  if (c.ride || s.lava || s.lov) placeAt(s, c);
  s.time = Math.max(s.time, 60 * FPS);
  s.phase = 'play'; s.pt = 0;
  s.events.push({ t: 'respawn' });
}

function kill(s, e, dir) {
  const c = EN[e.k];
  e.dead = true; s.kills++;
  addScore(s, c.pts);
  spawnFood(s, c.food, e.x, e.y - 2 * SUB, dir * 46, -220, s.up & UP.malha ? UP_FOOD_LIFE : FOOD_LIFE);
  s.events.push({ t: 'kill', k: e.k, x: e.x, y: e.y, dir });
}

/** Kij se je odbil: kratek odriv nazaj, trenutek brez poškodbe ob dotiku. */
function clank(s, x, y, from) {
  const p = s.p;
  s.events.push({ t: 'clank', x, y });
  if (p.atk !== 2) { p.vx = (p.x < from ? -1 : 1) * 130; p.clank = 12; }
}

function enemiesStep(s, club) {
  const p = s.p;
  let dead = false;
  for (const e of s.en) {
    stepEnemy(s, e);
    if (Math.abs(e.x - p.x) > 90 * SUB || Math.abs(e.y - p.y) > 90 * SUB) continue;
    if (club && e.aid !== p.aid && overlap(club, e)) {
      e.aid = p.aid;
      const down = p.atk === 2, r = hitEnemy(s, e, down ? 'dol' : 'kij', p.x, p.axe ? 2 : 1);
      if (down) { s.pogoNow = true; if (r) p.pogoN = 1; }
      if (r === 2) { kill(s, e, e.x >= p.x ? 1 : -1); dead = true; continue; }
      if (r === 1) s.events.push({ t: 'hit', x: e.x, y: e.y }); else clank(s, e.x, e.y, e.x);
    }
    if (hurts(e) && !s.pogoNow && e.flash < 7 && !p.clank && overlap(p, e)) damage(s, e.x, e.k);
  }
  if (dead) s.en = s.en.filter(e => !e.dead);
}

function shotsStep(s) {
  const p = s.p;
  let gone = false;
  for (const o of s.sh) {
    if (o.w > 0) { o.w--; continue; }        // opozorilo (senca, tresenje) pred padcem
    if (--o.t <= 0) { gone = true; continue; }
    if (o.k === 'cebele') {
      o.vx = Math.max(-BEES.v, Math.min(BEES.v, o.vx + (p.x > o.x ? 5 : -5)));
      o.vy = Math.max(-60, Math.min(60, o.vy + (p.y - 8 * SUB > o.y ? 5 : -5)));
      o.x += o.vx; o.y += o.vy;
      if (o.t > 30 && overlap(p, o) && damage(s, o.x, 'cebele')) o.t = 30;
      continue;
    }
    if (o.k === 'moj') {
      o.x += o.vx;
      if (at(s.grid, o.x, o.y - 3 * SUB) & SOLID) { o.t = 0; gone = true; s.events.push({ t: 'tick', x: o.x, y: o.y }); continue; }
      for (const e of s.en) if (overlap(o, e)) {
        const r = hitEnemy(s, e, 'kamen', o.x - o.vx * 4, STONE.dmg);
        if (r === 2) { kill(s, e, o.vx > 0 ? 1 : -1); s.en = s.en.filter(x => !x.dead); } else s.events.push({ t: r ? 'hit' : 'clank', x: e.x, y: e.y });
        o.t = 0; gone = true; break;
      }
      continue;
    }
    if (o.k === 'val') { o.x += o.vx; if (at(s.grid, o.x, o.y - 4 * SUB) & SOLID) { o.t = 0; gone = true; } else if (overlap(p, o)) damage(s, o.x, 'val'); continue; }
    o.vy = Math.min(340, o.vy + o.g);
    const wall = o.vx ? moveX(s.grid, o, o.vx) : false;
    let land;
    if (o.k === 'storz') { const fy = s.L.boss.A.y1 * T; o.y += o.vy; land = o.y >= fy; if (land) o.y = fy; } else land = moveY(s.grid, o, o.vy) > 0;
    if (land && o.b > 0) { o.b--; o.vy = -190; s.events.push({ t: 'thud', x: o.x, y: o.y }); } else if (land || wall) { o.t = 0; gone = true; s.events.push({ t: 'break', k: o.k, x: o.x, y: o.y }); continue; }
    if (o.y > (s.L.h + 2) * T) { o.t = 0; gone = true; continue; }
    if (overlap(p, o) && damage(s, o.x, o.k)) { o.t = 0; gone = true; }
  }
  if (gone) s.sh = s.sh.filter(o => o.t > 0);
}

function bossStep(s, club) {
  const def = s.L.boss, p = s.p;
  if (!def) return;
  const A = def.A, M = BOSSES[def.kind];
  if (!s.boss) {
    if (!s.bossDone && p.x > (A.x0 + 2) * T && p.x < A.x1 * T && p.y <= A.y1 * T && p.y > A.y0 * T && p.st === 'tla') {
      s.boss = M.make(A); s.boss.intro = PHASE.bossIntro;
      if (def.hp) s.boss.hp = s.boss.max = def.hp;                      // dnevni nivo: manj energije
      if (s.round === 2) { s.boss.hp += ROUND2.bossHp; s.boss.max = s.boss.hp; }
      s.grid = setTiles(s.grid, A.x0 - 1, A.y0, 1, A.y1 - A.y0, 'X');
      s.events.push({ t: 'boss', kind: def.kind });
    }
    return;
  }
  const b = s.boss;
  if (b.intro > 0) { b.intro--; return; }
  M.step(s, b, A);
  if (s.round === 2 && s.t % ROUND2.bossSkip === 0 && b.st !== 'bezi') M.step(s, b, A);
  if (b.st === 'bezi') { if (b.t > 110) s.boss = null; return; }
  if (club && b.aid !== p.aid && overlap(club, b)) {
    b.aid = p.aid;
    const r = M.hit(s, b, p.atk === 2 ? 'dol' : 'kij', s.up & UP.kij ? 2 : 1);
    if (p.atk === 2) s.pogoNow = true;
    if (r) { addScore(s, 500); s.events.push({ t: 'bossHit', x: b.x, y: b.y, hp: b.hp }); } else clank(s, p.x + p.dir * 18 * SUB, p.y - 8 * SUB, b.x);
  }
  if (b.hp <= 0) {
    b.st = 'bezi'; b.t = 0; s.sh = []; s.bossDone = true;
    addScore(s, 5000);
    spawnFood(s, b.food, b.x, b.y - 4 * SUB, (b.x < ((A.x0 + A.x1) * T) / 2 ? 1 : -1) * 40, -260, 1e9);
    M.down?.(s, b, A);
    s.grid = setTiles(setTiles(s.grid, A.x0 - 1, A.y0, 1, A.y1 - A.y0, '.'), A.x1, A.y0, 1, A.y1 - A.y0, '.');
    s.events.push({ t: 'bossDown', kind: def.kind });
    return;
  }
  if (M.touchHurts(b) && !p.clank && !s.pogoNow && overlap(p, b)) damage(s, b.x, def.kind);
}

/** Bonus soba: s pečine dežujejo hrana in bonusi. */
const RAIN = ['jagoda', 'jagoda', 'goba', 'oreh', 'jabolko', 'jabolko', 'jajce', 'klobasa', 'stegno', 'riba'];
function rainStep(s) {
  if (s.t % 16 !== 0 || s.time < 110) return;
  const r = rnd(s, 100), x = (2 + rnd(s, s.L.w - 4)) * T + T / 2;
  spawnFood(s, RAIN[rnd(s, RAIN.length)], x, 2 * T, 0, 20, 420);
  const f = s.fo[s.fo.length - 1];
  f.slow = true; f.wait = 0;
  if (r < 5) { f.k = 'sekira'; f.bonus = true; } else if (r === 5) { f.k = 'zob'; f.bonus = true; }
}

export const bits = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
/** Medalja: bron = končan, srebro / zlato = čas ≤ cilj (s); kvota je pogoj za izhod. */
export const medalOf = (par, frames) => (par && frames <= par.gold * FPS ? 'zlato' : par && frames <= par.silver * FPS ? 'srebro' : 'bron');

function startTally(s) {
  const L = s.L, left = Math.max(0, Math.floor(s.time / FPS));
  const reserve = Math.max(0, s.food - L.quota), secrets = bits(s.sec);
  const t = {
    food: s.food, quota: L.quota, reserve, time: left, secrets, secretsAll: L.secrets.length, letters: bits(s.letters), frames: s.frames,
    pFood: Math.min(s.food, L.quota) * TALLY.quotaMul, pReserve: reserve * TALLY.reserve, pTime: L.bonus ? 0 : left * TALLY.time, pSecrets: secrets * TALLY.secret,
  };
  t.sum = t.pFood + t.pReserve + t.pTime + t.pSecrets;
  t.clean = s.hurtN === 0 && s.deaths === 0;
  t.full = !L.bonus && secrets === L.secrets.length && t.letters === LETTERS.length;
  t.medal = L.bonus ? null : medalOf(L.par, s.frames);
  addScore(s, t.sum);
  s.tally = t; s.phase = 'tally'; s.pt = 0;
  s.events.push({ t: 'tally' });
}

/** Skok ali udarec na novo pritisnjen (preskok uvoda in seštevanja). */
function pressed(s, m) { const r = m & ~s.p.prev & (IN.JUMP | IN.ATTACK); s.p.prev = m; return r; }

export function simStep(s, m) {
  s.events = [];
  if (s.over) return;
  s.frame++; s.pt++;
  if (s.phase === 'intro') { const k = pressed(s, m); if (s.pt > PHASE.intro || (s.pt > 20 && k)) { s.phase = 'play'; s.pt = 0; s.events.push({ t: 'go' }); } return; }
  if (s.phase === 'tally') { const k = pressed(s, m); if (s.pt > PHASE.tally || (s.pt > 100 && k)) { s.over = true; s.won = true; s.events.push({ t: 'done' }); } return; }
  if (s.phase === 'dying') {
    if (s.why !== 'voda') { s.p.vy = Math.min(340, s.p.vy + 14); s.p.y += s.p.vy; }
    if (s.pt > PHASE.dying) {
      if (!s.inf) s.lives--;
      if (!s.inf && s.lives <= 0) { s.phase = 'over'; s.over = true; s.events.push({ t: 'over' }); } else respawn(s);
    }
    return;
  }

  const p = s.p, L = s.L;
  s.t++; s.frames++; s.time--;
  if (s.time === 30 * FPS && !L.bonus) s.events.push({ t: 'hurry' });
  p.carry = 0;
  stepPlats(s);
  if (p.carry) moveX(s.grid, p, p.carry);
  if (p.ride) { stepRide(s, m, () => crash(s)); if (s.phase !== 'play') return; } else movePlayer(s, m);
  if (s.events.some(e => e.t === 'throw')) throwStone(s);
  if (p.clank) p.clank--;
  s.pogoNow = false;
  const club = clubBox(p);
  if (s.slime.length) {
    let old = false;
    for (const o of s.slime) {
      if (--o.t <= 0) old = true;
      else if (p.st === 'tla' && Math.abs(o.x - p.x) < 10 * SUB && Math.abs(o.y - p.y) < 4 * SUB) { if (!p.slip) s.events.push({ t: 'slip' }); p.slip = B.slipFrames; }
    }
    if (old) s.slime = s.slime.filter(o => o.t > 0);
  }
  // pasti in voda
  const g = s.grid, fy = p.y - 2 * SUB;
  if (L.rich) {                          // mehanike 2. dela
    const sl = (g.ex & THIN) && s.events.find(e => e.t === 'slam');
    if (sl) for (const x of [sl.x, sl.x - p.hw, sl.x + p.hw - 1]) if (at(g, x, sl.y) & THIN) { breakIce(s, x >> 10, sl.y >> 10); break; }
    if (stepWater(s, club)) damage(s, p.x, 'sapa');
    if (s.phase === 'play' && !p.ride && ((at(g, p.x, p.y - 5 * SUB) & LAVA) || lavaKills(s))) die(s, 'lava');
    if (s.phase === 'play') { const k = stepZones(s); if (k) damage(s, p.x - T, k); }
    if (s.phase !== 'play') return;
  }
  if (p.y > (L.h + 1) * T) die(s, 'prepad');
  else if (at(g, p.x, p.y - 7 * SUB) & WATER) { s.events.push({ t: 'splash', x: p.x, y: p.y }); die(s, 'voda'); } else if ((at(g, p.x - 3 * SUB, fy) | at(g, p.x + 3 * SUB, fy)) & SPIKE && (fy & (T - 1)) > 7 * SUB) die(s, 'trnje');
  if (s.phase !== 'play') return;
  enemiesStep(s, club);
  stepObjects(s, club, (x, k) => damage(s, x, k));
  bossStep(s, club);
  if (s.phase !== 'play') return;
  if (s.pogoNow) {
    const n = p.pogo;
    pogoBounce(p, !!(m & IN.JUMP));
    if (p.pogoN) { p.pogoN = 0; s.bestPogo = Math.max(s.bestPogo, p.pogo); } else p.pogo = n;   // v niz štejejo le sovražniki
    s.events.push({ t: 'pogo', n: p.pogo });
  }
  shotsStep(s);
  if (s.phase !== 'play') return;
  if (L.bonus) rainStep(s);
  stepFood(s);
  stepItems(s);
  for (let i = 0; i < L.secrets.length; i++) if (!(s.sec & (1 << i)) && overlap(p, L.secrets[i])) { s.sec |= 1 << i; addScore(s, 500); s.events.push({ t: 'secret', n: bits(s.sec), all: L.secrets.length }); }
  if (s.time <= 0) { if (L.bonus) startTally(s); else die(s, 'čas'); return; }
  for (let i = s.cp; i < L.cps.length; i++) if (!s.boss && (L.cps[i].ride ? p.ride || (L.cps[i].mount && p.st !== 'pleza') : p.st === 'tla') && overlap(p, L.cps[i])) {
    if (L.cps[i].mount && !p.ride) { p.ride = 1; p.st = 'leti'; p.on = 0; p.vy = 0; s.rideHurt = false; s.events.push({ t: 'mount' }); }
    s.cp = i + 1; s.events.push({ t: 'cp', i }); s.snap = copyWorld(s); }
  if (L.exit && p.st === 'tla' && overlap(p, L.exit)) {
    if (s.food >= L.quota && (!L.boss || s.bossDone)) startTally(s);
    else if (!s.exitMsg) { s.exitMsg = true; s.events.push({ t: 'locked' }); }
  } else s.exitMsg = false;
}

export function simQuit(s) { if (!s.over) { s.over = true; s.quit = true; } }
/** Prenos v naslednji nivo Poti. */
export const carryOf = s => ({ score: s.score, lives: s.lives, nextLife: s.nextLife });

/** Povzetek teka nivoja za napredek, dosežke in rezultate. */
export function summary(s) {
  const t = s.tally;
  return {
    id: s.L.id, name: s.L.name, won: !!t, score: s.score, gained: s.score - s.score0, frames: s.frames, food: s.food, quota: s.L.quota, reserve: t?.reserve || 0,
    secrets: s.sec, secretsN: bits(s.sec), secretsAll: s.L.secrets.length, letters: s.letters, lettersN: bits(s.letters), deaths: s.deaths, clean: !!t?.clean, full: !!t?.full, medal: t?.medal || null,
    boss: s.bossDone ? s.L.boss.kind : null, pogo: s.bestPogo, combo: s.bestCombo, tooth: s.tooth, pieces: s.pieces, kills: s.kills, lives: s.lives, bonus: s.L.bonus,
    round: s.round, up: s.up, wet: s.wet, wetHurt: s.wetHurt,
  };
}

/** Hash stanja (determinizem, posnetki). */
export function stateHash(s) {
  const p = s.p;
  const v = [s.frame, s.frames, s.score, s.food, s.lives, s.deaths, s.letters, s.sec, s.time, s.rng, p.x, p.y, p.vx, p.vy, p.hp, s.en.length, s.fo.length, s.sh.length, s.boss?.hp ?? -1, s.boss?.x ?? 0];
  if (s.L.rich) v.push(s.lava, s.lov, p.air, p.ride);
  for (const e of s.en) v.push(e.x, e.y, e.hp);
  let h = 2166136261;
  for (const n of v) { h ^= n | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return (h >>> 0).toString(16).padStart(8, '0');
}
/** Skupna hrana nivoja za kvoto: stalna in iz živali (secret: true = tudi skrita). */
export function foodTotal(L, { secret = false } = {}) {
  let n = 0;
  for (const f of L.food) if (secret || !f.s) n += FOOD[f.k].q;
  for (const e of L.enemies) if (e.type !== 'lavoskok' && (secret || !e.s)) n += FOOD[EN[e.type].food].q;
  for (const o of L.objs) n += o.k === 'panj' ? FOOD.satovje.q : o.k === 'riba' ? FOOD.riba.q : 0;
  if (L.boss) n += FOOD.pecenka.q;
  return n;
}
