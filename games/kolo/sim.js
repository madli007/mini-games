/* =====================================================================
   KAMNITO KOLO — simulacija (čista logika: brez DOM-a, brez Math.random, celoštevilsko).
   simInit({ seed, mode, start, sections, lives, inf, god, scope }) → s · simStep(s, maska) · fiksen korak 60 Hz.
   Maska (IN): FAST=1 (→ plin), SLOW=2 (← zavora), JUMP=4 (↑ skok), DUCK=8 (↓ sklon). Nove mehanike 2. dela
   (liana, zalet, dvig gejzirja) NE dodajajo bitov — posnetki v1 ostanejo veljavni.
   s.events: dogodki koraka (skok, pristanek, ovira premagana, napaka, kontrolna točka, šef, konec …).
   s.phase: 'intro' | 'ride' | 'fall' | 'boss' | 'tally' | 'map' | 'ending' | 'over'.
   Načini: 'pot' (odseki 1–18, 3 življenja; po finalu 2. krog), 'nadaljuj' (od odseka N), 'moderna' (neskončno
   življenj, zadnja kontrolna točka + kazen 3 s), 'dnevna' (6 kratkih odsekov iz semena), 'vadba' (en odsek),
   'dirka' (dirka v živo: odsek, svet ali dnevna proga; kot moderna).
   Tek = seed + način + začetni odsek + zaporedje mask (replay.js). Vse ovire so deterministične.
   2. krog: ura ovir s.ot teče s.tmul % hitreje (ROUND), lovci (valeči kamen, plaz) prav tako; točke ×s.pmul.
   ===================================================================== */
import { hashString } from '../../shared/util.js';
import * as B from './balance.js';
import { prepare, boxes, triggers, platformAt, passX, scores, lilyState, geyserState, angleFor, sinD, cosD } from './obstacles.js';
import { segIndex, heightIn, isSolid, slopeDir } from './ground.js';
import { SECTIONS } from './sections/index.js';
import { dailySections } from './daily.js';
import { BOSSES } from './bosses/index.js';
import { nextLifeAt, sectionBonus } from './score.js';

export const IN = { FAST: 1, SLOW: 2, JUMP: 4, DUCK: 8 };
export const MODES = ['pot', 'nadaljuj', 'moderna', 'dnevna', 'vadba', 'dirka'];
const { SUB } = B;
export const WORLDS = 3, PER_WORLD = 6;
export const worldOf = n => Math.max(1, Math.min(WORLDS, Math.ceil(n / PER_WORLD)));

/** Višina parabole skoka (podenote) v sličici t od odriva (za t > frames postane negativna — padanje). */
export const jumpH = (t, frames = B.JUMP.frames, height = B.JUMP.height) => Math.floor(4 * height * SUB * t * (frames - t) / (frames * frames));

/** Odseki dirke: 'odsek:N' | 'svet:W' | 'dnevna' (seme = dnevni seed). */
export function raceSections(scope, seed = '') {
  const m = /^(odsek|svet):(\d+)$/.exec(String(scope || ''));
  if (m && m[1] === 'odsek') return [SECTIONS[Math.max(1, Math.min(SECTIONS.length, +m[2])) - 1]];
  if (m && m[1] === 'svet') { const w = Math.max(1, Math.min(WORLDS, +m[2])); return SECTIONS.slice((w - 1) * PER_WORLD, w * PER_WORLD); }
  return dailySections(seed);
}

/** Odseki teka glede na način. */
export function runSections(mode, start = 1, seed = '', scope = '') {
  if (mode === 'dnevna') return dailySections(seed);
  if (mode === 'dirka') return raceSections(scope, seed);
  const n = Math.max(1, Math.min(SECTIONS.length, start | 0 || 1));
  if (mode === 'vadba') return [SECTIONS[n - 1]];
  if (mode === 'pot' || mode === 'moderna') return SECTIONS.slice();
  return SECTIONS.slice(n - 1);
}

const mkK = () => ({
  x: 0, y: 0, v: 0, gear: B.SPEED.start, air: 0, jt: 0, y0: 0, jv: 0, jf: B.JUMP.frames, jh: B.JUMP.height,
  duck: 0, duckT: 0, gf: 0, buf: 0, flow: 0, fall: 0, dead: '',
  brk: 0, g5: 0, lift: 0, sw: -1, swt: 0, swv: 0, swa0: 0, swa1: 0, swl: -1,
});
const cpMode = s => s.mode === 'moderna' || s.mode === 'dirka';
const multi = s => s.mode === 'pot' || s.mode === 'nadaljuj' || s.mode === 'moderna';

export function simInit(o = {}) {
  const mode = MODES.includes(o.mode) ? o.mode : 'pot';
  const secs = o.sections || runSections(mode, o.start, String(o.seed ?? ''), o.scope);
  const inf = mode === 'moderna' || mode === 'dirka' || !!o.inf;
  const s = {
    v: 1, seed: String(o.seed ?? 'x'), mode, start: mode === 'nadaljuj' || mode === 'vadba' ? (o.start | 0 || 1) : 1,
    secs, si: 0, sec: null, R: null,
    god: !!o.god, inf,
    phase: 'intro', pt: 0, frame: 0, t: 0, ot: 0, time: 0, total: 0,
    round: 1, tmul: 100, pmul: 1, endings: 0,
    k: mkK(), prev: 0, lastInput: 0, brakeAt: -99999,
    trig: null, got: null, pi: 0, oi: 0, cpi: 0, mx: 0,
    boulder: { on: false, x: 0, end: 0, i: -1, kind: '', v0: 0, vmax: 0, acc: 0, t: 0 },
    boss: null, bossDeaths: 0,
    score: 0, lives: o.lives ?? B.LIVES.start, nextLife: B.LIVES.first,
    falls: 0, deaths: 0, secBrake: false, meters: 0, passed: 0, fruits: 0,
    log: [], rec: null, sectionsDone: 0, bossDown: false, bosses: [],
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
  s.t = 0; s.ot = 0; s.time = 0; s.deaths = 0; s.secBrake = false; s.cpi = 0; s.mx = 0; s.pi = 0; s.oi = 0;
  s.boulder.on = false; s.boss = null; s.rec = null; s.bossDeaths = 0;
  placeAt(s, 40 * SUB);
  s.phase = 'intro'; s.pt = 0;
  s.events.push({ t: 'intro', n: s.sec.n, name: s.sec.name, round: s.round });
}

/** Postavi Kremena na x (podenote) na tla, stopnja hitrosti 2. */
function placeAt(s, x) {
  const k = s.k;
  Object.assign(k, mkK());
  k.x = x;
  const i = segIndex(s.R.P, x);
  k.y = heightIn(s.R.P, i, x, s.ot);
  k.v = B.GEARS[k.gear - 1];
  k.gf = B.JUMP.minGround;
  s.oi = 0;
}

/* ------------------------------------------------------------ podlaga */
const SUP = { solid: false, h: 0, flow: 0, t: 'flat', dir: 0, j: -1 };
const PF = { flow: 0 };
/** Podlaga pod x: tla ali platforma (želva, hlod, razpoka, lokvanj). Rezultat v SUP (brez alokacij). */
function support(s, x) {
  const P = s.R.P, i = segIndex(P, x), g = P.segs[i];
  SUP.h = heightIn(P, i, x, s.ot); SUP.t = g.t; SUP.flow = 0; SUP.dir = slopeDir(P, i, s.ot); SUP.j = -1;
  SUP.solid = isSolid(g.t);
  const BM = s.boss && BOSSES[s.boss.kind];
  if (BM && BM.gapAt && BM.gapAt(s.boss, x)) { SUP.solid = false; SUP.t = 'gap'; }
  else if (!SUP.solid && (g.t === 'water' || g.t === 'gap')) {
    const obs = s.R.obs;
    for (let j = s.oi; j < obs.length && obs[j].X <= x; j++) {
      const o = obs[j], kd = o.kind;
      if ((kd === 'platform' || kd === 'crack' || kd === 'lily') && platformAt(o, s.ot, x, PF, s.trig[j])) {
        SUP.solid = true; SUP.flow = PF.flow; if (kd !== 'platform') SUP.j = j;
        break;
      }
    }
  }
  if (!SUP.solid && s.god) SUP.solid = true;
  return SUP;
}
/** Kremen stoji na razpoki / lokvanju → sproži (poka / se začne potapljati). */
function stand(s, j) {
  if (j < 0 || s.trig[j] >= 0) return;
  s.trig[j] = s.ot;
  s.events.push({ t: s.R.obs[j].type === 'razpoka' ? 'crack' : 'lily' });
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
      if (++s.pt >= B.PHASE.tally) afterTally(s);
      break;
    case 'map':
      if (++s.pt >= B.PHASE.map) loadSection(s, s.si + 1);
      break;
    case 'ending':
      if (++s.pt >= B.PHASE.ending) {
        s.endings++;
        if (s.mode === 'moderna') end(s, true);
        else nextRound(s);
      }
      break;
  }
}

function surfDrag(t) { return t === 'snow' ? B.SURF.snow : t === 'mud' ? B.SURF.mud : 0; }
function gearTarget(k, sp) {
  return B.GEARS[k.gear - 1] + (sp.dir > 0 ? -B.SPEED.slope : sp.dir < 0 ? B.SPEED.slope : 0) - surfDrag(sp.t);
}

function startJump(k, jv, frames = B.JUMP.frames, height = B.JUMP.height) {
  k.air = 1; k.jt = 0; k.y0 = k.y; k.jv = jv; k.jf = frames; k.jh = height; k.buf = 0; k.fall = 0;
}

function ride(s, mask, press) {
  const k = s.k, R = s.R, P = R.P;
  s.t++; s.time++; s.total++;
  s.ot = s.tmul === 100 ? s.t : Math.floor(s.t * s.tmul / 100);
  if (mask & IN.SLOW) { s.brakeAt = s.frame; s.secBrake = true; }

  /* --- hitrost, sklon, skok (samo na tleh) */
  if (press & IN.JUMP) k.buf = B.JUMP.buffer + 1;
  if (!k.air) {
    const sp = support(s, k.x);
    const ice = sp.t === 'ice';
    const acc = ice ? B.ICE.accel : B.SPEED.accel;
    const tgt = gearTarget(k, sp);
    const arrived = Math.abs(k.v - tgt) <= acc;
    const up = mask & IN.FAST && !(mask & IN.SLOW), dn = mask & IN.SLOW && !(mask & IN.FAST);
    if (up && k.gear < 5 && (press & IN.FAST || arrived)) { k.gear++; k.brk = 0; }
    else if (dn && k.gear > 1 && (press & IN.SLOW || arrived)) {
      if (ice) { if (!k.brk) k.brk = B.ICE.brakeDelay; } else k.gear--;
    }
    if (k.brk && --k.brk === 0 && k.gear > 1) { k.gear--; s.events.push({ t: 'slide' }); }
    if (mask & IN.DUCK) {
      k.duck = 1; k.buf = 0;
      if (++k.duckT % B.SPEED.duckEvery === 0 && k.gear > 1) k.gear--;
    } else { k.duck = 0; k.duckT = 0; }
    const t2 = gearTarget(k, sp);
    if (k.v < t2) k.v = Math.min(t2, k.v + acc);
    else if (k.v > t2) k.v = Math.max(t2, k.v - acc);
    if (!k.duck && k.gf >= B.JUMP.minGround && k.buf > 0) {
      startJump(k, k.v + k.flow);
      s.events.push({ t: 'jump', gear: k.gear });
    }
  } else if (k.buf > 0) k.buf--;
  // zalet: koliko sličic zapored je Kremen na 5. stopnji s polno hitrostjo
  if (k.gear === 5 && (k.air ? k.jv : k.v) >= B.GEARS[4]) { if (k.g5 < 9999) k.g5++; } else k.g5 = 0;

  /* --- premik */
  if (k.sw >= 0) swing(s);
  else if (k.air) {
    k.jt++;
    k.x += k.jv;
    k.y = k.y0 + jumpH(k.jt, k.jf, k.jh);
    const sp = support(s, k.x);
    if (sp.solid && k.y <= sp.h) {
      if (P.moving && sp.h - k.y > B.STEP.crash * SUB) return die(s, 'vrat');
      k.y = sp.h; k.air = 0; k.gf = 0; k.flow = sp.flow; k.fall = 0; k.lift = 0; k.swl = -1;
      s.events.push({ t: 'land' });
      stand(s, sp.j);
    } else if (!sp.solid) {
      const lim = sp.t === 'water' ? B.OBS.waterDrop : sp.t === 'lava' ? 4 : 18;
      if (k.y < sp.h - lim * SUB) return die(s, sp.t === 'water' ? 'voda' : sp.t === 'lava' ? 'lava' : 'luknja');
    }
  } else {
    k.x += k.v + k.flow;
    k.gf++;
    const sp = support(s, k.x);
    if (sp.solid && P.moving && sp.h - k.y > B.STEP.up * SUB) return die(s, 'vrat');
    if (sp.solid && !(P.moving && k.y - sp.h > B.STEP.down * SUB)) { k.y = sp.h; k.flow = sp.flow; stand(s, sp.j); }
    else {
      // rob je rob: zapelješ čez → padeš (brez »coyote time«)
      const half = B.JUMP.frames >> 1;
      k.air = 1; k.fall = 1; k.jt = half; k.jf = B.JUMP.frames; k.jh = B.JUMP.height; k.y0 = k.y - jumpH(half); k.jv = k.v + k.flow; k.flow = 0; k.buf = 0;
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
      s.trig[j] = s.ot;
      if (o.type === 'valec' || o.type === 'plaz') startChase(s, o, j);
      else if (o.type === 'kapnik' || o.type === 'jajce') s.events.push({ t: 'warn', what: o.type });
      else if (o.type === 'netopirji' || o.type === 'ptero') s.events.push({ t: 'bats', what: o.type });
      else if (o.type === 'kepa') s.events.push({ t: 'kepa' });
    }
    const kd = o.kind;
    if (kd === 'solid') {
      if (s.god) continue;
      const n = boxes(o, s.ot, s.trig[j], BX);
      for (let b = 0; b < n; b++) {
        if (x1 > BX[b * 4] && x0 < BX[b * 4 + 1] && y1 > BX[b * 4 + 2] && y0 < BX[b * 4 + 3]) return die(s, o.type);
      }
    } else if (kd === 'pickup') {
      if (s.got[j]) continue;
      const fy = o.GY + (o.y | 0) * SUB;
      if (x1 > o.X && x0 < o.X + o.W && y1 > fy && y0 < fy + B.OBS.fruit.h * SUB) {
        s.got[j] = 1; s.fruits++;
        addScore(s, B.POINTS.fruit);
        s.events.push({ t: 'fruit', x: o.x, y: o.gy + (o.y | 0) });
      }
    } else if (kd === 'lily') {
      if (s.trig[j] >= 0 && lilyState(o, s.ot, s.trig[j]) === 3) s.trig[j] = -1;
    } else if (kd === 'wall') {
      if (s.trig[j] >= 0 || !(x1 > o.X && x0 < o.X + o.W && y0 < o.GY + B.OBS.stena.h * SUB)) continue;
      if (s.god || k.g5 >= B.ZALET.frames) { s.trig[j] = s.ot; s.events.push({ t: 'wallBreak', x: o.x }); }
      else return die(s, 'stena');
    } else if (kd === 'lift') {
      if (k.lift || k.sw >= 0 || geyserState(o, s.ot) !== 2) continue;
      if (x1 > o.X && x0 < o.X + o.W && k.y <= o.GY + B.LIFT.reach * SUB) {
        const jv = k.air ? k.jv : k.v + k.flow;
        startJump(k, jv, B.LIFT.frames, B.LIFT.height);
        k.lift = 1; k.flow = 0;
        s.events.push({ t: 'lift' });
      }
    } else if (kd === 'vine') {
      if (!k.air || k.sw >= 0 || k.swl === j) continue;
      const end = o.GY + (B.LIANA.top - B.LIANA.len) * SUB;
      if (Math.abs(kx - o.X) <= B.LIANA.catchX * SUB && y0 - 4 * SUB <= end && end <= y1 + 4 * SUB) catchVine(s, o, j);
    }
  }

  /* --- lovec od zadaj (valeči kamen, snežni plaz) */
  const bo = s.boulder;
  if (bo.on) {
    bo.t++;
    let v = bo.acc ? Math.min(bo.vmax, bo.v0 + Math.floor(bo.t * bo.acc / 60)) : bo.v0;
    if (s.tmul !== 100) v = Math.floor(v * s.tmul / 100);
    bo.x += v;
    const r = bo.kind === 'plaz' ? B.OBS.plaz.r : B.OBS.boulder.r;
    if (bo.x >= bo.end) {
      bo.on = false;
      s.events.push({ t: 'boulderGone' });
      passOne(s, obs[bo.i]);
    } else if (!s.god && bo.x + r * SUB >= x0) return die(s, bo.kind || 'valec');
  }

  /* --- šef */
  if (s.boss) {
    const BM = BOSSES[s.boss.kind];
    const gy = bossGround(s);
    const r = BM.step(s.boss, k, s.events, { god: s.god, gy, box: [x0, x1, y0, y1] });
    if (r === 2) addScore(s, B.POINTS.bossHit);
    if (r === 1) {
      if (!s.god) return die(s, s.boss.why || s.boss.kind);
    }
    if (!s.god && !s.boss.out && BM.collides(s.boss, x0, x1, y0, y1, gy)) return die(s, s.boss.kind === 'mrazoklun' ? 'kocka' : 'grabez');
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
    if (s.sec.boss && BOSSES[s.sec.boss]) {
      s.boss = BOSSES[s.sec.boss].init(kx, s.sec.bossHits || undefined);
      s.bossDeaths = 0;
      s.phase = 'boss';
      s.events.push({ t: 'boss', kind: s.sec.boss });
    } else startTally(s);
  }
}
const BX = new Int32Array(32);
const bossGround = s => heightIn(s.R.P, segIndex(s.R.P, s.k.x), s.k.x, s.ot);

function startChase(s, o, j) {
  const bo = s.boulder, plaz = o.type === 'plaz';
  bo.on = true; bo.kind = o.type; bo.i = j; bo.t = 0;
  bo.x = s.k.x - (plaz ? B.OBS.plaz.behind : B.OBS.boulder.behind) * SUB;
  bo.end = o.X + (o.end - o.x) * SUB;
  bo.v0 = plaz ? (o.speed ?? 128) : B.OBS.boulder.speed;
  bo.vmax = plaz ? (o.max ?? bo.v0) : bo.v0;
  bo.acc = plaz ? (o.acc | 0) : 0;
  s.events.push({ t: 'warn', what: o.type });
}

/* ------------------------------------------------------------ liana */
function catchVine(s, o, j) {
  const k = s.k, L = B.LIANA, R = L.len * SUB;
  k.sw = j; k.swt = 0; k.swv = k.jv;
  k.swa0 = angleFor(k.x - o.X, R);
  const span = B.GEARS[4] - B.GEARS[0];
  const f = Math.max(0, Math.min(span, k.swv - B.GEARS[0]));
  k.swa1 = Math.max(k.swa0 + 5, L.minDeg + Math.floor((L.maxDeg - L.minDeg) * f / span));
  k.buf = 0;
  s.events.push({ t: 'vine' });
}
function swing(s) {
  const k = s.k, L = B.LIANA, o = s.R.obs[k.sw], R = L.len * SUB;
  k.swt++;
  const a = k.swa0 + Math.floor((k.swa1 - k.swa0) * k.swt / L.swing);
  k.x = o.X + Math.floor(R * sinD(a) / 1024);
  k.y = o.GY + L.top * SUB - Math.floor(R * cosD(a) / 1024) - L.hand * SUB;
  if (k.swt >= L.swing) {
    k.swl = k.sw; k.sw = -1;
    k.air = 1; k.jt = L.release; k.jf = B.JUMP.frames; k.jh = B.JUMP.height; k.y0 = k.y - jumpH(L.release); k.jv = k.swv; k.fall = 0;
    s.events.push({ t: 'release', gear: k.gear });
  }
}
/** Kot vrvi (stopinje) med zamahom — za izris. */
export const swingAngle = k => (k.sw < 0 ? 0 : k.swa0 + Math.floor((k.swa1 - k.swa0) * k.swt / B.LIANA.swing));

function passOne(s, o) {
  const nb = s.frame - s.brakeAt > B.POINTS.noBrakeFrames;
  s.passed++;
  addScore(s, B.POINTS.pass + (nb ? B.POINTS.noBrake : 0));
  s.events.push({ t: 'pass', o: o.type, nb, x: o.x });
}

function addScore(s, pts) {
  s.score += pts * s.pmul;
  while (s.score >= s.nextLife) {
    s.nextLife = nextLifeAt(s.nextLife);
    if (!s.inf && s.lives < B.LIVES.max) { s.lives++; s.events.push({ t: 'life' }); }
  }
}

function die(s, why) {
  if (s.god) return;
  const k = s.k;
  k.dead = why; k.fall = 0; k.sw = -1;
  s.phase = 'fall'; s.pt = 0;
  s.falls++; s.deaths++;
  if (s.boss) s.bossDeaths++;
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
  else if (cpMode(s)) { cpx = cps[s.cpi]; s.time += B.MODERN.penalty; s.total += B.MODERN.penalty; }
  else { cpx = 0; s.cpi = 0; }
  placeAt(s, Math.max(40, cpx) * SUB);
  const lim = (cpx - 40) * SUB;
  for (let j = 0; j < s.trig.length; j++) if (s.R.obs[j].X >= lim) s.trig[j] = -1;
  s.boulder.on = false;
  if (s.boss) s.boss = BOSSES[s.boss.kind].init(s.k.x, s.boss.need, s.boss.hits, s.boss.tt);
  s.phase = 'intro'; s.pt = B.PHASE.intro - B.PHASE.respawn;
  s.events.push({ t: 'respawn', cp: cpx });
}

function startTally(s) {
  const bossOk = !!(s.boss && s.boss.out === 1);
  const b = sectionBonus({ frames: s.time, targetTime: s.sec.targetTime, deaths: s.deaths, boss: bossOk });
  const rec = { n: s.sec.n, id: s.sec.id, name: s.sec.name, frames: s.time, noBrake: !s.secBrake, ...b, deaths: s.deaths, round: s.round };
  if (bossOk) { rec.bossKind = s.boss.kind; rec.bossClean = s.bossDeaths === 0; s.bossDown = true; s.bosses.push(s.boss.kind); }
  s.rec = rec;
  s.log.push(rec);
  s.sectionsDone++;
  s.phase = 'tally'; s.pt = 0;
  addScore(s, rec.sum);
  s.events.push({ t: 'section', rec });
}

function afterTally(s) {
  const last = s.si + 1 >= s.secs.length;
  if (multi(s) && s.sec.boss === 'gnezdo' && s.rec?.boss && s.sec.n === SECTIONS.length) {
    s.phase = 'ending'; s.pt = 0;
    s.events.push({ t: 'ending', round: s.round });
  } else if (last) end(s, true);
  else if (multi(s) && s.sec.n % PER_WORLD === 0) {
    s.phase = 'map'; s.pt = 0;
    s.events.push({ t: 'map', world: worldOf(s.sec.n) });
  } else loadSection(s, s.si + 1);
}

/** Po zaključni sekvenci: Pot znova od 1. odseka, hitrejše ovire, točke ×2. */
function nextRound(s) {
  s.round++;
  s.tmul = Math.min(B.ROUND.cap, 100 + (s.round - 1) * B.ROUND.step);
  s.pmul = B.ROUND.points;
  s.secs = SECTIONS.slice();
  s.events.push({ t: 'round', round: s.round });
  loadSection(s, 0);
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

/** Debug: preskoči na odsek si (indeks v s.secs). */
export function simGoto(s, si) {
  if (si < 0 || si >= s.secs.length) return;
  loadSection(s, si);
}

/**
 * Dirka v živo — ponovna povezava (osvežitev): odsek si, kontrolna točka cpx (px), že prevoženi čas (sličice) in padci;
 * nadaljuje s kaznijo MODERN.penalty.
 */
export function simResume(s, si, cpx, frames, falls) {
  loadSection(s, Math.max(0, Math.min(s.secs.length - 1, si | 0)));
  s.total = Math.max(0, frames | 0) + B.MODERN.penalty;
  s.falls = Math.max(0, falls | 0);
  const cps = s.sec.checkpoints;
  const x = Math.max(40, cpx | 0);
  placeAt(s, x * SUB);
  while (s.cpi + 1 < cps.length && cps[s.cpi + 1] <= x) s.cpi++;
  while (s.pi < s.R.obs.length && passX(s.R.obs[s.pi]) < x * SUB) s.pi++;
  s.mx = Math.floor(x / B.METER);
  s.pt = B.PHASE.intro - B.PHASE.respawn;
}

/** Kopija stanja za iskanje naprej (bot). Odseki so skupni (nespremenljivi). */
export function simClone(s) {
  return {
    ...s, k: { ...s.k }, trig: s.trig.slice(), got: s.got.slice(), boulder: { ...s.boulder },
    boss: s.boss && BOSSES[s.boss.kind].clone(s.boss), events: [], log: s.log.slice(), bosses: s.bosses.slice(),
  };
}

/** Napredek teka po progi (0–1) in prevoženi piksli (dirka, trak napredka). */
export function progressOf(s) {
  let done = 0, all = 0;
  for (let i = 0; i < s.secs.length; i++) { const L = s.secs[i].length; all += L; if (i < s.si) done += L; }
  const x = s.phase === 'tally' || s.over ? s.sec.length : Math.min(s.sec.length, Math.max(0, s.k.x / SUB));
  return { px: done + x, total: all, p: all ? Math.min(1, (done + x) / all) : 0 };
}

/** Povzetek teka za UI, nagrade in napredek. */
export function summary(s) {
  return {
    score: s.score, won: s.won, quit: s.quit, mode: s.mode, sectionsDone: s.sectionsDone, section: s.sec.n, sectionId: s.sec.id,
    falls: s.falls, passed: s.passed, meters: s.meters, fruits: s.fruits, frames: s.total, boss: s.bossDown, bosses: s.bosses.slice(),
    round: s.round, endings: s.endings, world: worldOf(s.sec.n),
    log: s.log.map(l => ({ ...l })), clean: s.log.length > 0 && s.log.every(l => l.clean) && s.falls === 0,
  };
}

/** Hash stanja (determinizem, testi). */
export function stateHash(s) {
  const { secs, sec, R, events, trig, got, ...rest } = s;
  void secs; void sec; void R; void events;
  return hashString(JSON.stringify({ ...rest, trig: Array.from(trig), got: Array.from(got), sid: s.sec.id }));
}
