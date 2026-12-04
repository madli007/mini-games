/* =====================================================================
   3. VISEČI MOST — deske v vzorcu počijo in padejo (prej se tresejo), po času se vrnejo.
   Nad mostom letijo ptice na višini glave (počep). Tajming hoje in preskokov lukenj.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'most';
export const name = 'Viseči most';
export const short = 'padec';

export const DECK = 150, B0 = 48, PW = 12, NP = 32;
export const B1 = B0 + NP * PW;          // 432
export const WORLD = 500;
const GOAL = 452;
const BIRD_Y = DECK - 16;

/** Stanje deske i ob času t: 0 cela, 1 se trese (opozorilo), 2 je ni. */
export function plankState(P, i, t) {
  const k = P.planks[i];
  if (!k) return 0;
  const o = (t + k.ph) % k.p;
  if (o >= k.p - k.gone) return 2;
  if (o >= k.p - k.gone - P.warn) return 1;
  return 0;
}

export function init({ rng, round, speed }) {
  const B = T.most, warn = warnFor(speed), limit = TIME.most * FPS;
  const planks = new Array(NP).fill(null);
  let i = 2;
  while (i < NP - 2) {
    if (rng() < B.pGroup + 0.03 * (round - 1)) {
      const len = rng() < 0.55 ? 1 : 2;
      const p = Math.round(irange(rng, B.period[0], B.period[1]) / speed);
      const gone = Math.max(40, Math.round(B.gone / Math.sqrt(speed)));
      const g = { p: Math.max(p, gone + warn + 50), gone, ph: irange(rng, 0, 400) };
      for (let j = 0; j < len && i + j < NP - 2; j++) planks[i + j] = g;
      i += len + 1;
    } else i++;
  }
  const birds = [];
  let t = 120 + irange(rng, 0, 60);
  while (t < limit) {
    birds.push({ at: t, side: rng() < 0.7 ? 1 : -1, v: B.birdV * speed * (0.9 + 0.2 * rng()) });
    t += Math.round(B.birdGap / speed * (0.7 + 0.7 * rng()));
  }
  return {
    plan: { id, round, speed, warn, planks, birds },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(16, DECK), cam: 0, next: 0, flock: [], cracked: [],
  };
}

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events, t = s.t;
  const floor = x => {
    if (x < B0 || x >= B1) return DECK;
    return plankState(P, Math.floor((x - B0) / PW), t) === 2 ? null : DECK;
  };
  stepHero(h, input, { floor, minX: 6, maxX: WORLD - 6, ev });
  s.cam = camFor(h.x, WORLD);
  // zvok poka desk, ki so blizu
  for (let i = 0; i < NP; i++) {
    if (!P.planks[i]) continue;
    const st = plankState(P, i, t);
    if (st === 2 && plankState(P, i, t - 1) !== 2 && Math.abs(B0 + i * PW - h.x) < 160) { ev.push({ t: 'crack' }); break; }
  }
  // ptice
  while (s.next < P.birds.length && P.birds[s.next].at <= t) {
    const b = P.birds[s.next++];
    const x = b.side > 0 ? s.cam + 330 : s.cam - 10;
    s.flock.push({ x, vx: -b.side * b.v, rel: Math.sign(x - h.x) });
    ev.push({ t: 'bird' });
  }
  for (let i = s.flock.length - 1; i >= 0; i--) {
    const b = s.flock[i];
    b.x += b.vx;
    if (hits(h, b.x - 5, BIRD_Y - 3, b.x + 5, BIRD_Y + 3)) { fail(s, 'ptica'); break; }
    const rel = Math.sign(b.x - h.x);
    if (rel !== b.rel && b.rel !== 0) { b.rel = 0; ev.push({ t: 'dodge' }); }
    if (b.x < s.cam - 40 || b.x > s.cam + 360) s.flock.splice(i, 1);
  }
  if (h.y > 205) fail(s, 'padec');
  if (s.status === 'play' && h.x >= GOAL && !h.air) done(s);
  timeCheck(s);
  return s;
}

/** Ptice, ki bodo kmalu priletele (opozorilo na robu zaslona). */
export function incoming(s) {
  const out = [];
  for (let i = s.next; i < s.plan.birds.length; i++) {
    const b = s.plan.birds[i];
    if (b.at - s.t > s.plan.warn) break;
    out.push(b);
  }
  return out;
}

export { BIRD_Y, GOAL };
export const target = () => GOAL + 6;
export const progress = s => clamp((s.hero.x - 16) / (GOAL - 16), 0, 1);
