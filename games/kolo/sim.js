/* =====================================================================
   KAMNITO KOLO — simulacija (čista logika: brez DOM-a, brez Math.random, celoštevilsko).
   simInit({ seed, mode, start, sections, lives, inf, god }) → s · simStep(s, maska) · fiksen korak 60 Hz.
   Maska (IN): FAST=1 (→ plin), SLOW=2 (← zavora), JUMP=4 (↑ skok), DUCK=8 (↓ sklon).
   s.events: dogodki koraka (skok, pristanek, ovira premagana, napaka, kontrolna točka, šef, konec …).
   s.phase: 'intro' | 'ride' | 'fall' | 'boss' | 'tally' | 'over'.
   Načini: 'pot' (odseki 1–6, 3 življenja), 'nadaljuj' (od odseka N), 'moderna' (neskončno življenj, zadnja
   kontrolna točka + kazen 3 s), 'dnevna' (6 kratkih odsekov iz semena), 'vadba' (en odsek).
   Tek = seed + način + začetni odsek + zaporedje mask (replay.js). Vse ovire so deterministične.
   ===================================================================== */
import { hashString } from '../../shared/util.js';
import * as B from './balance.js';
import { prepare, boxes, triggers, platformAt, passX, scores } from './obstacles.js';
import { segIndex, heightIn, isSolid, slopeDir } from './ground.js';
import { SECTIONS } from './sections/index.js';
import { dailySections } from './daily.js';
import * as GRABEZ from './bosses/grabez.js';
import { nextLifeAt, sectionBonus } from './score.js';

export const IN = { FAST: 1, SLOW: 2, JUMP: 4, DUCK: 8 };
export const MODES = ['pot', 'nadaljuj', 'moderna', 'dnevna', 'vadba'];
const { SUB } = B;

/** Višina parabole skoka (podenote) v sličici t od odriva (za t > frames postane negativna — padanje). */
export const jumpH = t => Math.floor(4 * B.JUMP.height * SUB * t * (B.JUMP.frames - t) / (B.JUMP.frames * B.JUMP.frames));

/** Odseki teka glede na način. */
export function runSections(mode, start = 1, seed = '') {
  if (mode === 'dnevna') return dailySections(seed);
  const n = Math.max(1, Math.min(SECTIONS.length, start | 0 || 1));
  if (mode === 'vadba') return [SECTIONS[n - 1]];
  if (mode === 'pot' || mode === 'moderna') return SECTIONS.slice();
  return SECTIONS.slice(n - 1);
}

const mkK = () => ({ x: 0, y: 0, v: 0, gear: B.SPEED.start, air: 0, jt: 0, y0: 0, jv: 0, duck: 0, duckT: 0, gf: 0, buf: 0, flow: 0, fall: 0, dead: '' });

export function simInit(o = {}) {
  const mode = MODES.includes(o.mode) ? o.mode : 'pot';
  const secs = o.sections || runSections(mode, o.start, String(o.seed ?? ''));
  const inf = mode === 'moderna' || !!o.inf;
  const s = {
    v: 1, seed: String(o.seed ?? 'x'), mode, start: mode === 'nadaljuj' || mode === 'vadba' ? (o.start | 0 || 1) : 1,
    secs, si: 0, sec: null, R: null,
    god: !!o.god, inf,
    phase: 'intro', pt: 0, frame: 0, t: 0, time: 0, total: 0,
    k: mkK(), prev: 0, lastInput: 0, brakeAt: -99999,
    trig: null, got: null, pi: 0, oi: 0, cpi: 0, mx: 0,
    boulder: { on: false, x: 0, end: 0, i: -1 },
    boss: null,
    score: 0, lives: o.lives ?? B.LIVES.start, nextLife: B.LIVES.first,
    falls: 0, deaths: 0, secBrake: false, meters: 0, passed: 0, fruits: 0,
    log: [], rec: null, sectionsDone: 0, bossDown: false,
    events: [], over: false, won: false, quit: false,
  };
  loadSection(s, 0);
  return s;
}

function loadSection(s, si) {
  s.si = si;
  s.sec = s.secs[si];
  s.R = prepare(s.sec);
  const n = s.R.obs.length;
  s.trig = new Int32Array(n).fill(-1);
  s.got = new Uint8Array(n);
  s.t = 0; s.time = 0; s.deaths = 0; s.secBrake = false; s.cpi = 0; s.mx = 0; s.pi = 0; s.oi = 0;
  s.boulder.on = false; s.boss = null; s.rec = null;
  placeAt(s, 40 * SUB);
  s.phase = 'intro'; s.pt = 0;
  s.events.push({ t: 'intro', n: s.sec.n, name: s.sec.name });
}

/** Postavi Kremena na x (podenote) na tla, stopnja hitrosti 2. */
function placeAt(s, x) {
  const k = s.k;
  Object.assign(k, mkK());
  k.x = x;
  const i = segIndex(s.R.P, x);
  k.y = heightIn(s.R.P, i, x);
  k.v = B.GEARS[k.gear - 1];
  k.gf = B.JUMP.minGround;
  s.oi = 0;
}

/* ------------------------------------------------------------ podlaga */
const SUP = { solid: false, h: 0, flow: 0, t: 'flat', dir: 0 };
const PF = { flow: 0 };
/** Podlaga pod x: tla ali platforma na vodi (želva, hlod). Rezultat v SUP (brez alokacij). */
function support(s, x) {
  const P = s.R.P, i = segIndex(P, x), g = P.segs[i];
  SUP.h = heightIn(P, i, x); SUP.t = g.t; SUP.flow = 0; SUP.dir = slopeDir(P, i);
  SUP.solid = isSolid(g.t);
  if (!SUP.solid && g.t === 'water') {
    const obs = s.R.obs;
    for (let j = s.oi; j < obs.length && obs[j].X <= x; j++) {
      const o = obs[j];
      if (o.kind === 'platform' && platformAt(o, s.t, x, PF)) { SUP.solid = true; SUP.flow = PF.flow; break; }
    }
  }
  if (!SUP.solid && s.god) SUP.solid = true;
  return SUP;
}

/* ------------------------------------------------------------ korak */
export function simStep(s, mask) {
  s.events.length = 0;
  if (s.over) return;
  s.frame++;
  mask &= 15;
  s.lastInput = mask;
  const press = mask & ~s.prev;
  s.prev = mask;
  switch (s.phase) {
    case 'intro':
      if (++s.pt >= B.PHASE.intro) { s.phase = s.boss ? 'boss' : 'ride'; s.pt = 0; s.events.push({ t: 'go' }); }
      break;
    case 'ride': case 'boss':
      ride(s, mask, press);
      break;
    case 'fall':
      s.k.fall++;
      if (++s.pt >= B.PHASE.fall) afterFall(s);
      break;
    case 'tally':
      if (++s.pt >= B.PHASE.tally) {
        if (s.si + 1 >= s.secs.length) end(s, true);
        else loadSection(s, s.si + 1);
      }
      break;
  }
}

function gearTarget(k, dir) {
  return B.GEARS[k.gear - 1] + (dir > 0 ? -B.SPEED.slope : dir < 0 ? B.SPEED.slope : 0);
}

function ride(s, mask, press) {
  const k = s.k, R = s.R;
  s.t++; s.time++; s.total++;
  if (mask & IN.SLOW) { s.brakeAt = s.frame; s.secBrake = true; }

  /* --- hitrost, sklon, skok (samo na tleh) */
  if (press & IN.JUMP) k.buf = B.JUMP.buffer + 1;
  if (!k.air) {
    const sp = support(s, k.x);
    const tgt = gearTarget(k, sp.dir);
    const arrived = Math.abs(k.v - tgt) <= B.SPEED.accel;
    const up = mask & IN.FAST && !(mask & IN.SLOW), dn = mask & IN.SLOW && !(mask & IN.FAST);
    if (up && k.gear < 5 && (press & IN.FAST || arrived)) k.gear++;
    else if (dn && k.gear > 1 && (press & IN.SLOW || arrived)) k.gear--;
    if (mask & IN.DUCK) {
      k.duck = 1; k.buf = 0;
      if (++k.duckT % B.SPEED.duckEvery === 0 && k.gear > 1) k.gear--;
    } else { k.duck = 0; k.duckT = 0; }
    const t2 = gearTarget(k, sp.dir);
    if (k.v < t2) k.v = Math.min(t2, k.v + B.SPEED.accel);
    else if (k.v > t2) k.v = Math.max(t2, k.v - B.SPEED.accel);
    if (!k.duck && k.gf >= B.JUMP.minGround && k.buf > 0) {
      k.air = 1; k.jt = 0; k.y0 = k.y; k.jv = k.v + k.flow; k.buf = 0; k.fall = 0;
      s.events.push({ t: 'jump', gear: k.gear });
    }
  } else if (k.buf > 0) k.buf--;

  /* --- premik */
  if (k.air) {
    k.jt++;
    k.x += k.jv;
    k.y = k.y0 + jumpH(k.jt);
    const sp = support(s, k.x);
    if (sp.solid && k.y <= sp.h) {
      k.y = sp.h; k.air = 0; k.gf = 0; k.flow = sp.flow; k.fall = 0;
      s.events.push({ t: 'land' });
    } else if (!sp.solid) {
      const lim = sp.t === 'water' ? B.OBS.waterDrop : sp.t === 'lava' ? 4 : 18;
      if (k.y < sp.h - lim * SUB) return die(s, sp.t === 'water' ? 'voda' : sp.t === 'lava' ? 'lava' : 'luknja');
    }
  } else {
    k.x += k.v + k.flow;
    k.gf++;
    const sp = support(s, k.x);
    if (sp.solid) { k.y = sp.h; k.flow = sp.flow; }
    else {
      // rob je rob: zapelješ čez → padeš (brez »coyote time«)
      const half = B.JUMP.frames >> 1;
      k.air = 1; k.fall = 1; k.jt = half; k.y0 = k.y - jumpH(half); k.jv = k.v + k.flow; k.flow = 0; k.buf = 0;
    }
  }

  /* --- ovire */
  const obs = R.obs, kx = k.x;
  const reach = (R.maxW + 240) * SUB;
  while (s.oi < obs.length && obs[s.oi].X < kx - reach) s.oi++;
  const x0 = kx - B.HIT.half * SUB, x1 = kx + B.HIT.half * SUB, y0 = k.y, y1 = k.y + (k.duck ? B.HIT.duckH : B.HIT.h) * SUB;
  for (let j = s.oi; j < obs.length; j++) {
    const o = obs[j];
    if (o.X > kx + 420 * SUB) break;
    if (s.trig[j] < 0 && triggers(o, kx)) {
      s.trig[j] = s.t;
      if (o.type === 'valec') {
        s.boulder.on = true; s.boulder.x = kx - B.OBS.boulder.behind * SUB; s.boulder.end = o.X + (o.end - o.x) * SUB; s.boulder.i = j;
        s.events.push({ t: 'warn', what: 'valec' });
      } else if (o.type === 'kapnik') s.events.push({ t: 'warn', what: 'kapnik' });
      else if (o.type === 'netopirji') s.events.push({ t: 'bats' });
    }
    if (o.kind === 'solid' && !s.god) {
      const n = boxes(o, s.t, s.trig[j], BX);
      for (let b = 0; b < n; b++) {
        if (x1 > BX[b * 4] && x0 < BX[b * 4 + 1] && y1 > BX[b * 4 + 2] && y0 < BX[b * 4 + 3]) return die(s, o.type);
      }
    } else if (o.kind === 'pickup' && !s.got[j]) {
      const fy = o.GY + (o.y | 0) * SUB;
      if (x1 > o.X && x0 < o.X + o.W && y1 > fy && y0 < fy + B.OBS.fruit.h * SUB) {
        s.got[j] = 1; s.fruits++;
        addScore(s, B.POINTS.fruit);
        s.events.push({ t: 'fruit', x: o.x, y: o.gy + (o.y | 0) });
      }
    }
  }

  /* --- valeči kamen od zadaj */
  const bo = s.boulder;
  if (bo.on) {
    bo.x += B.OBS.boulder.speed;
    if (bo.x >= bo.end) {
      bo.on = false;
      s.events.push({ t: 'boulderGone' });
      passOne(s, obs[bo.i]);
    } else if (!s.god && bo.x + B.OBS.boulder.r * SUB >= x0) return die(s, 'valec');
  }

  /* --- šef */
  if (s.boss) {
    const r = GRABEZ.step(s.boss, k, s.events);
    if (r === 2) addScore(s, B.POINTS.bossHit);
    if (!s.god && !s.boss.out && GRABEZ.collides(s.boss, x0, x1, y0, y1, bossGround(s))) return die(s, 'grabez');
    if (s.boss.out && s.boss.t >= 90) return startTally(s);
  }

  /* --- premagane ovire, razdalja, kontrolne točke */
  while (s.pi < obs.length && passX(obs[s.pi]) < x0) {
    const o = obs[s.pi++];
    if (scores(o) && o.kind !== 'chase') passOne(s, o);
  }
  const m = Math.floor(kx / (B.METER * SUB));
  if (m > s.mx) {
    addScore(s, (m - s.mx) * B.POINTS.meter * k.gear);
    s.meters += m - s.mx; s.mx = m;
  }
  const cps = s.sec.checkpoints;
  if (s.cpi + 1 < cps.length && kx >= cps[s.cpi + 1] * SUB) { s.cpi++; s.events.push({ t: 'cp', i: s.cpi }); }

  /* --- konec odseka / šef */
  if (kx >= s.sec.length * SUB && !s.boss) {
    if (s.sec.boss) {
      s.boss = GRABEZ.init(kx, s.sec.bossHits || B.BOSS.hits);
      s.phase = 'boss';
      s.events.push({ t: 'boss' });
    } else startTally(s);
  }
}
const BX = new Int32Array(32);
const bossGround = s => heightIn(s.R.P, segIndex(s.R.P, s.k.x), s.k.x);

function passOne(s, o) {
  const nb = s.frame - s.brakeAt > B.POINTS.noBrakeFrames;
  s.passed++;
  addScore(s, B.POINTS.pass + (nb ? B.POINTS.noBrake : 0));
  s.events.push({ t: 'pass', o: o.type, nb, x: o.x });
}

function addScore(s, pts) {
  s.score += pts;
  while (s.score >= s.nextLife) {
    s.nextLife = nextLifeAt(s.nextLife);
    if (!s.inf && s.lives < B.LIVES.max) { s.lives++; s.events.push({ t: 'life' }); }
  }
}

function die(s, why) {
  if (s.god) return;
  const k = s.k;
  k.dead = why; k.fall = 0;
  s.phase = 'fall'; s.pt = 0;
  s.falls++; s.deaths++;
  s.boulder.on = false;
  s.events.push({ t: 'die', why });
}

function afterFall(s) {
  if (!s.inf) {
    s.lives--;
    if (s.lives <= 0) { s.lives = 0; return end(s, false); }
  }
  const cps = s.sec.checkpoints;
  let cpx;
  if (s.boss) cpx = s.sec.length;                               // arena šefa
  else if (s.mode === 'moderna') { cpx = cps[s.cpi]; s.time += B.MODERN.penalty; s.total += B.MODERN.penalty; }
  else { cpx = 0; s.cpi = 0; }
  placeAt(s, Math.max(40, cpx) * SUB);
  const lim = (cpx - 40) * SUB;
  for (let j = 0; j < s.trig.length; j++) if (s.R.obs[j].X >= lim) s.trig[j] = -1;
  s.boulder.on = false;
  if (s.boss) s.boss = GRABEZ.init(s.k.x, s.boss.need, s.boss.hits, s.boss.tt);
  s.phase = 'intro'; s.pt = B.PHASE.intro - B.PHASE.respawn;
  s.events.push({ t: 'respawn', cp: cpx });
}

function startTally(s) {
  const b = sectionBonus({ frames: s.time, targetTime: s.sec.targetTime, deaths: s.deaths, boss: !!(s.boss && s.boss.out === 1) });
  const rec = { n: s.sec.n, id: s.sec.id, name: s.sec.name, frames: s.time, noBrake: !s.secBrake, ...b, deaths: s.deaths };
  if (rec.boss) s.bossDown = true;
  s.rec = rec;
  s.log.push(rec);
  s.sectionsDone++;
  s.phase = 'tally'; s.pt = 0;
  addScore(s, rec.sum);
  s.events.push({ t: 'section', rec });
}

function end(s, won) {
  s.over = true; s.won = won; s.phase = 'over'; s.pt = 0;
  s.events.push({ t: 'over', won });
}

/** Prekini tek (gumb »Prekini«). */
export function simQuit(s) { if (!s.over) { s.quit = true; end(s, false); } }

/** Debug: preskoči na x (piksli) v trenutnem odseku; x ≥ dolžina → tik pred šefom/ciljem. */
export function simSkipTo(s, xPx) {
  const x = Math.max(40, Math.min(xPx, s.sec.length - 200));
  placeAt(s, x * SUB);
  s.mx = Math.floor(x / B.METER);
  while (s.pi < s.R.obs.length && passX(s.R.obs[s.pi]) < x * SUB) s.pi++;
  const cps = s.sec.checkpoints;
  while (s.cpi + 1 < cps.length && cps[s.cpi + 1] <= x) s.cpi++;
  s.phase = 'ride'; s.pt = 0;
}

/** Kopija stanja za iskanje naprej (bot). Odseki so skupni (nespremenljivi). */
export function simClone(s) {
  return {
    ...s, k: { ...s.k }, trig: s.trig.slice(), got: s.got.slice(), boulder: { ...s.boulder },
    boss: s.boss && GRABEZ.clone(s.boss), events: [], log: s.log.slice(),
  };
}

/** Povzetek teka za UI, nagrade in napredek. */
export function summary(s) {
  return {
    score: s.score, won: s.won, quit: s.quit, mode: s.mode, sectionsDone: s.sectionsDone, section: s.sec.n, sectionId: s.sec.id,
    falls: s.falls, passed: s.passed, meters: s.meters, fruits: s.fruits, frames: s.total, boss: s.bossDown,
    log: s.log.map(l => ({ ...l })), clean: s.log.length > 0 && s.log.every(l => l.clean) && s.falls === 0,
  };
}

/** Hash stanja (determinizem, testi). */
export function stateHash(s) {
  const { secs, sec, R, events, trig, got, ...rest } = s;
  void secs; void sec; void R; void events;
  return hashString(JSON.stringify({ ...rest, trig: Array.from(trig), got: Array.from(got), sid: s.sec.id }));
}
