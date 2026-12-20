/* =====================================================================
   HRČKOVA DIRKA — race.js: simulacija dirke (čista logika, brez DOM-a).
   Krogle so telesa iz ../krogla/physics.js (makeBody, stepBody, advanceWorld — ista integracija
   kot v singleplayerju), trki in sunek iz ../rusilec/collide.js. Fiksen korak STEP (120 Hz).
   Isto jedro teče v obeh načinih:
     trki    host simulira vse krogle (stepRace brez `own`)
     ghosti  vsak simulira le svoje (own = moja krogla, pri hostu še boti), tuje pridejo prek mreže
   ===================================================================== */
import { STEP, P, makeBody, advanceWorld, stepBody, groundY } from '../krogla/physics.js';
import { collideAll, dash, tickDash } from '../rusilec/collide.js';
import { routeAt } from '../frnikole/race.js';
import { rng } from '../../shared/util.js';
import { raceWorld, geometry, locate, isRisky, raceLength, devTime } from './track.js';

export { STEP };

export const RACE = {
  MAX: 8,
  AFTER_FIRST: 30,     // po prvem v cilju še toliko s
  AFTER_HUMANS: 3,     // ko so v cilju vsi ljudje, na bote ne čakamo
  MAX_T: 360,          // najdaljša dirka (s)
  INV: 1.2,            // po vrnitvi na točko toliko s brez trkov
  STUCK: 4,            // bot brez napredka toliko s → nazaj na točko
  DASH_CD: 4,          // ohlajanje sunka (s)
  PHOTO: 0.05,         // foto finiš: razlika med 1. in 2. (s)
  MIN_FRAC: 0.3,       // čas v cilju mora biti vsaj 30 % časa autopilota
  OFF: 2.4,            // toliko zunaj roba proge (na drugem delu proge) = padec
  DROP: 2.5,           // toliko pod progo = padec
};

/**
 * Nova dirka.
 * @param {{track:Object, roster:{id:string, bot?:number, slot?:number}[], laps?:number, dash?:boolean, collide?:boolean, seed?:string}} o
 *   slot: startno mesto 0–7 (privzeto po vrsti) · bot: 0 človek, 1–3 težavnost
 */
export function createRace({ track, roster, laps = 1, dash: dashOn = false, collide = false, seed = '' }) {
  const w = raceWorld(track);
  const G = geometry(track, w);
  const r = rng('dirka:' + seed);
  const R = {
    T: track, w, G, t: 0, steps: 0, laps: track.loop ? Math.max(1, laps) : 1, dash: dashOn, collide,
    cars: [], ev: [], over: false, photo: false,
  };
  R.cars = roster.slice(0, RACE.MAX).map((p, i) => {
    const slot = p.slot ?? i;
    const g = track.grid[slot % track.grid.length];
    const b = makeBody(w, g[0], g[1]);
    b.id = i; b.dashT = 0; b.dashCd = 0;
    const c = {
      i, id: p.id, bot: p.bot | 0, slot, b, st: 'run', fallT: 0, inv: 0,
      s: 0, lap: 0, cp: 0, best: 0, falls: 0, finT: null, place: 0, out: false, risk: 0, dashN: null, stuckT: 0, stuckS: 0,
      loc: {},
      // linija bota: pot na razcepih, bočni zamik, napaka v hitrosti
      key: (track.splits || []).map(sp => (r() < (sp.bias ?? 0.5) ? 1 : 0)).join(''),
      lane: r.range(-0.75, 0.75), lw: r.range(0.25, 0.7), lp: r.range(0, 6.28), sw: r.range(0.3, 0.8), sp: r.range(0, 6.28), skill: r.range(-1, 1), rnd: r,
    };
    locate(G, b.x, b.z, G.main.cum[Math.min(2, G.main.n - 1)], c.loc);
    c.s = c.best = c.stuckS = c.loc.m;
    b.yaw = Math.atan2(c.loc.tx, c.loc.tz);
    return c;
  });
  return R;
}

/** Skupni napredek v metrih (krogi); med padcem velja zadnja kontrolna točka. */
export const progress = (R, c) => c.lap * R.G.lapLen + (c.st === 'fall' ? Math.min(c.s, R.G.cps[c.cp] ?? 0) : c.s);

/** Vrstni red (indeksi): v cilju po času, nato po napredku, odsotni zadnji. */
export function standings(R) {
  return [...R.cars].sort((a, b) => {
    const fa = a.finT != null, fb = b.finT != null;
    if (fa !== fb) return fa ? -1 : 1;
    if (fa) return a.finT - b.finT || a.i - b.i;
    if (a.out !== b.out) return a.out ? 1 : -1;
    return progress(R, b) - progress(R, a) || a.slot - b.slot;
  }).map(c => c.i);
}

/* ------------------------------------------------------------ korak */

/**
 * En korak (STEP).
 * @param {Object} R
 * @param {Map<string, {x:number, z:number, d?:number}>} inputs vhod po id-ju; d = števec sunkov
 * @param {(c:Object) => boolean} [own] katere krogle simuliram (privzeto vse)
 */
export function stepRace(R, inputs, own = null) {
  const w = R.w;
  advanceWorld(w);
  R.steps++; R.t = w.t;
  const ev = [], bodies = [];
  for (const c of R.cars) {
    if (own && !own(c)) continue;
    const b = c.b;
    if (c.out && c.finT == null) { b.ghost = true; continue; }
    if (c.st === 'fall') {
      b.vy -= P.G * STEP; b.y += b.vy * STEP; b.x += b.vx * STEP * 0.5; b.z += b.vz * STEP * 0.5;
      c.fallT += STEP;
      if (c.fallT >= P.FALL_DELAY) respawnCar(R, c);
      continue;
    }
    const q = inputs.get(c.id);
    let ix = q?.x || 0, iz = q?.z || 0;
    if (c.st === 'fin') { ix = iz = 0; b.vx *= 0.98; b.vz *= 0.98; }
    else if (R.dash && q) {
      if (c.dashN == null) c.dashN = q.d | 0;
      else if ((q.d | 0) !== c.dashN) {
        c.dashN = q.d | 0;
        if (b.stun <= 0 && dash(b, ix, iz)) { b.dashCd = RACE.DASH_CD; R.ev.push({ type: 'dash', p: c.i }); }
      }
    }
    tickDash(b, STEP);
    if (c.inv > 0) c.inv = Math.max(0, c.inv - STEP);
    b.ghost = c.st === 'fin' || c.inv > 0;
    stepBody(w, b, ix, iz, ev);
    bodies.push(b);
  }
  for (const e of ev) if (e.type === 'spring' || e.type === 'hammer' || e.type === 'bumper') R.ev.push({ type: e.type, p: e.id, k: e.sp ? R.w.L.springs.indexOf(e.sp) : undefined });
  if (R.collide) collideAll(bodies, (a, b, hit) => {
    if (hit.v > 1.5) R.ev.push({ type: 'bonk', a: a.id, b: b.id, v: +hit.v.toFixed(1), x: +((a.x + b.x) / 2).toFixed(2), y: +((a.y + b.y) / 2).toFixed(2), z: +((a.z + b.z) / 2).toFixed(2) });
  });
  for (const b of bodies) if (R.cars[b.id].st === 'run') track(R, R.cars[b.id]);
}

/** Napredek, padec, kontrolne točke, krog in cilj ene krogle. */
function track(R, c) {
  const { G } = R, b = c.b;
  const L = locate(G, b.x, b.z, c.s, c.loc);
  // pod progo, pod svetom ali pristanek na drugem delu proge (bližnjica čez prepad ne šteje)
  if (b.y < R.w.killY || b.y < L.lo - RACE.DROP || (b.grounded && L.d > L.w / 2 + RACE.OFF)) { dropCar(R, c); return; }
  c.s = L.m;
  if (L.split >= 0) {
    const bit = L.side ? '1' : '0';
    // bot, ki ga je odneslo na drugo pot razcepa, jo tudi odpelje
    if (c.key[L.split] !== bit && L.d < 1) c.key = c.key.slice(0, L.split) + bit + c.key.slice(L.split + 1);
  }
  if (c.s > c.best) c.best = c.s;
  while (c.cp + 1 < G.cps.length && c.best >= G.cps[c.cp + 1]) {
    c.cp++;
    R.ev.push({ type: 'cp', p: c.i, k: c.cp });
  }
  // razcep: krogla je na koncu tvegane poti (dosežek »bližnjica«)
  if (L.split >= 0 && b.grounded) {
    const sp = G.T.splits[L.split], s0 = G.main.cum[sp.from], s1 = G.main.cum[sp.to];
    if (c.s > s0 + (s1 - s0) * 0.75 && L.d < 2 && isRisky(G.T, L.split, L.side)) c.risk |= 1 << L.split;
  }
  if (c.s >= G.finish) {
    const over = c.s - G.finish;
    if (c.lap + 1 < R.laps) {
      c.lap++; c.s = G.from + over; c.best = c.s; c.cp = G.cpLoop; c.stuckS = c.s; c.stuckT = 0;
      R.ev.push({ type: 'lap', p: c.i, k: c.lap + 1 });
    } else {
      c.st = 'fin';
      c.finT = R.t - Math.min(STEP, over / Math.max(0.3, Math.hypot(b.vx, b.vz)));
      R.ev.push({ type: 'fin', p: c.i, t: Math.round(c.finT * 1000) });
    }
    return;
  }
  if (c.bot) {
    if (c.s > c.stuckS + 0.6) { c.stuckS = c.s; c.stuckT = 0; }
    else if ((c.stuckT += STEP) > RACE.STUCK) dropCar(R, c);
  }
}

/** Padec: ura teče, po FALL_DELAY nazaj na zadnjo svojo kontrolno točko. */
export function dropCar(R, c) {
  if (c.st !== 'run') return;
  c.st = 'fall'; c.fallT = 0; c.falls++; c.b.ghost = true;
  // bot po padcu vozi bliže sredini, na tvegani poti pa izbere varno
  if (c.bot) c.lane *= 0.5;
  if (c.bot && c.loc.split >= 0 && isRisky(R.T, c.loc.split, c.loc.side)) c.key = c.key.slice(0, c.loc.split) + (c.loc.side ? '0' : '1') + c.key.slice(c.loc.split + 1);
  R.ev.push({ type: 'fall', p: c.i, x: +c.b.x.toFixed(2), z: +c.b.z.toFixed(2) });
}

/** Postavi kroglo na zadnjo kontrolno točko (bočno razmaknjeno po startnem mestu). */
export function respawnCar(R, c) {
  const { G } = R, b = c.b;
  const s = G.cps[c.cp] ?? 0;
  const p = routeAt(G.main, s + (c.cp === 0 ? 1 : 0.2));
  const off = ((c.slot * 3) % 8 / 7 - 0.5) * 2 * Math.max(0, p.w / 2 - 0.9);
  b.x = p.x - p.tz * off; b.z = p.z + p.tx * off;
  const gy = groundY(R.w, b.x, b.z);
  b.y = (Number.isFinite(gy) ? gy : G.main.gy[p.seg]) + b.r + 0.4;
  b.vx = b.vy = b.vz = 0; b.grounded = false; b.on = null; b.stun = 0; b.dashT = 0;
  b.yaw = Math.atan2(p.tx, p.tz);
  c.st = 'run'; c.fallT = 0; c.inv = RACE.INV;
  c.s = c.best = c.stuckS = s; c.stuckT = 0;
  locate(G, b.x, b.z, s, c.loc);
  R.ev.push({ type: 'respawn', p: c.i });
}

/** Premakni uro dirke brez simulacije (zavihek je spal, ponovna povezava). */
export function skipTo(R, t) {
  if (t <= R.t) return;
  R.w.t = Math.max(0, t - STEP);
  advanceWorld(R.w);
  R.t = R.w.t;
}

/* ------------------------------------------------------------ sodnik (host) */

/**
 * Cilj, ki ga javi igralec (način ghosti, na časten način). Vrne '' ali razlog zavrnitve.
 * @param {{t:number, falls?:number, risk?:number}} f t v sekundah
 */
export function acceptFinish(R, i, f) {
  const c = R.cars[i];
  if (!c) return 'ni-v-dirki';
  if (c.finT != null) return '';
  if (R.over) return 'konec';
  if (!Number.isFinite(f?.t)) return 'cas';
  if (f.t < devTime(R.T, R.laps) * RACE.MIN_FRAC) return 'prehitro';
  if (f.t > R.t + 3) return 'prihodnost';
  c.finT = f.t; c.st = 'fin'; c.falls = Math.max(c.falls, f.falls | 0); c.risk = f.risk | 0;
  c.lap = R.laps - 1; c.s = R.G.finish;
  return '';
}

/** Ali je dirke konec? Ob koncu razdeli mesta in preveri foto finiš. */
export function referee(R) {
  if (R.over) return true;
  const fin = R.cars.filter(c => c.finT != null);
  const racing = R.cars.filter(c => c.finT == null && !c.out);
  const first = fin.length ? Math.min(...fin.map(c => c.finT)) : null;
  const humans = fin.filter(c => !c.bot);
  const humansDone = humans.length > 0 && !racing.some(c => !c.bot) && R.t >= Math.max(...humans.map(c => c.finT)) + RACE.AFTER_HUMANS;
  if (!racing.length || humansDone || R.t >= RACE.MAX_T || (first != null && R.t >= first + RACE.AFTER_FIRST)) endRace(R);
  return R.over;
}

function endRace(R) {
  R.over = true;
  const ord = standings(R);
  ord.forEach((i, k) => { R.cars[i].place = k + 1; });
  const [a, b] = ord.map(i => R.cars[i]);
  R.photo = !!(a && b && a.finT != null && b.finT != null && b.finT - a.finT < RACE.PHOTO);
}

/** Izid dirke: [{ id, place, t (s ali null), falls, risk, slot, pct }] po mestih. */
export function resultOf(R) {
  const len = raceLength(R.G, R.laps);
  return standings(R).map((i, k) => {
    const c = R.cars[i];
    return { id: c.id, place: k + 1, t: c.finT == null ? null : Math.round(c.finT * 1000) / 1000, falls: c.falls, risk: c.risk, slot: c.slot, pct: c.finT != null ? 100 : Math.max(0, Math.min(99, Math.floor(progress(R, c) / len * 100))) };
  });
}

/* ------------------------------------------------------------ stanje za prenos hosta */

const N = v => Math.round(v * 1000) / 1000;

/** Stanje dirke brez funkcij (pošlje ga host; nadaljuje ga lahko kdorkoli). */
export function saveRace(R) {
  return {
    t: N(R.t), over: R.over ? 1 : 0, photo: R.photo ? 1 : 0,
    cars: R.cars.map(c => ({
      st: c.st, b: ['x', 'y', 'z', 'vx', 'vy', 'vz'].map(k => N(c.b[k])), yaw: N(c.b.yaw), cd: N(c.b.dashCd), ft: N(c.fallT),
      s: N(c.s), lap: c.lap, cp: c.cp, falls: c.falls, fin: c.finT == null ? null : N(c.finT), place: c.place, out: c.out ? 1 : 0, risk: c.risk, key: c.key,
    })),
  };
}

/** Obnovi dirko (createRace z istimi podatki, nato to). `skip(c)`: krogle, ki jih ne prepiši (moja pri ghostih). */
export function loadRace(R, S, skip = null) {
  if (!S || !Array.isArray(S.cars)) return R;
  if (!skip) skipTo(R, S.t);
  R.over = !!S.over; R.photo = !!S.photo;
  S.cars.forEach((o, i) => {
    const c = R.cars[i];
    if (!c || skip?.(c)) return;
    loadCar(c, o);
  });
  return R;
}

/** Ena krogla iz stanja (tudi ponovna povezava igralca). */
export function loadCar(c, o) {
  const b = c.b;
  [b.x, b.y, b.z, b.vx, b.vy, b.vz] = o.b.map(Number);
  Object.assign(b, { yaw: +o.yaw || 0, dashCd: +o.cd || 0, dashT: 0, grounded: o.st !== 'fall', on: null });
  Object.assign(c, {
    st: ['run', 'fall', 'fin'].includes(o.st) ? o.st : 'run', fallT: +o.ft || 0, s: +o.s || 0, best: +o.s || 0, stuckS: +o.s || 0, stuckT: 0, lap: o.lap | 0, cp: o.cp | 0,
    falls: o.falls | 0, finT: o.fin == null ? null : +o.fin, place: o.place | 0, out: !!o.out, risk: o.risk | 0, dashN: null,
  });
  if (typeof o.key === 'string' && o.key.length === c.key.length) c.key = o.key;
}
