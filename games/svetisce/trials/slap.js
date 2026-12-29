/* =====================================================================
   SLAP Z VRVMI — zamah na vrveh nad slapom. Vrv zgrabiš sam, ko jo v skoku dosežeš z rokami; s skokom jo
   spustiš (smer držiš ob odrivu). Vrv se pod težo trga: po plan.hold sličicah poči (prej se cefra, plan.warn).
   Med vrvmi so skale za oddih. Zaporedni vrvi nihata zamaknjeno, zato se vedno srečata.
   ===================================================================== */
import { HERO, T, TIME, FPS, warnFor } from '../balance.js';
import { IN, newHero, stepHero, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'slap';
export const name = 'Slap z vrvmi';
export const short = 'slap';

export const LEDGE = 150, PIVOT = 22, ROPE = 98, EDGE = 48, ROCK_W = 32;
const HAND = 18;                 // roke nad nogami
const GRAB = 7;                  // vodoravni doseg rok
const FALL = 206;

export function init({ rng, round, speed }) {
  const B = T.slap, warn = warnFor(speed), limit = TIME.slap * FPS;
  const p = Math.round(B.period / speed), hold = Math.round(B.hold / speed) + warn;
  const ropes = [], rocks = [];
  let x = EDGE;
  for (let g = 0; g < B.groups; g++) {
    x += irange(rng, 48, 56);
    let ph = irange(rng, 0, p - 1);
    const n = g === 0 ? 2 : irange(rng, 1, 3);
    for (let i = 0; i < n; i++) {
      if (i) { x += irange(rng, B.dist[0], B.dist[1]); ph = (ph + irange(rng, Math.round(p * 0.15), Math.round(p * 0.42))) % p; }
      ropes.push({ x, ph, amp: B.amp * (0.94 + 0.12 * rng()) });
    }
    x += irange(rng, 56, 64);
    if (g < B.groups - 1) { rocks.push({ x }); x += ROCK_W; }
  }
  return {
    plan: { id, round, speed, warn, p, hold, ropes, rocks, end: x, world: x + 70, goal: x + 40 },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(16, LEDGE), cam: 0, k: -1, last: -1, len: 0, held: 0, broken: [], visited: [],
  };
}

/** Vrv i ob t: kot in točka na razdalji d od obesišča. */
export function ropeAt(P, i, t, d = ROPE) {
  const r = P.ropes[i], a = r.amp * Math.sin(2 * Math.PI * ((t + r.ph) % P.p) / P.p);
  return { a, x: r.x + d * Math.sin(a), y: PIVOT + d * Math.cos(a) };
}

export function floorAt(P, x) {
  if (x < EDGE || x >= P.end) return LEDGE;
  for (const k of P.rocks) if (x >= k.x && x < k.x + ROCK_W) return LEDGE;
  return null;
}

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  const floor = x => floorAt(P, x);
  if (s.k >= 0) {
    const press = !!(input & IN.U) && !h.prevU;
    h.prevU = !!(input & IN.U);
    const q = ropeAt(P, s.k, s.t, s.len);
    h.x = q.x; h.y = q.y + HAND;
    s.held++;
    if (s.held === P.hold - P.warn) ev.push({ t: 'fray' });
    const dir = ((input & IN.R) ? 1 : 0) - ((input & IN.L) ? 1 : 0);
    if (dir) h.face = dir;
    if (press || s.held >= P.hold) {
      if (press) { h.vy = -HERO.jumpV; h.jdx = dir; ev.push({ t: 'jump' }); }
      else { h.vy = 0; h.jdx = 0; s.broken[s.k] = s.t; ev.push({ t: 'crack' }); }
      h.jbuf = 0; h.hang = false; s.last = s.k; s.k = -1; s.held = 0;
    }
  } else {
    const wasAir = h.air;
    stepHero(h, input, { floor, minX: 6, maxX: P.world - 6, ev });
    if (!h.air) { s.last = -1; if (wasAir) h.jbuf = 0; }
    else for (let i = 0; i < P.ropes.length; i++) {
      if (i === s.last || s.broken[i] || Math.abs(P.ropes[i].x - h.x) > 80) continue;
      const hy = h.y - HAND, a = ropeAt(P, i, s.t).a, d = (hy - PIVOT) / Math.cos(a);
      if (d < 50 || d > ROPE + 3 || Math.abs(P.ropes[i].x + d * Math.sin(a) - h.x) > GRAB) continue;
      s.k = i; s.len = Math.min(ROPE, d); s.held = 0; h.vy = 0; h.jdx = 0; h.jbuf = 0; h.hang = true;
      ev.push({ t: 'grab' });
      if (!s.visited[i]) { s.visited[i] = 1; ev.push({ t: 'dodge' }); }
      break;
    }
  }
  s.cam = camFor(h.x, P.world);
  // počena vrv se po premoru vrne (nova ovijalka), da poti nikoli ne zmanjka
  for (let i = 0; i < P.ropes.length; i++) if (s.broken[i] && s.t - s.broken[i] > 120) s.broken[i] = 0;
  if (h.y > FALL) { fail(s, 'slap'); ev.push({ t: 'splash' }); }
  if (s.status === 'play' && h.x >= P.goal && !h.air) done(s);
  timeCheck(s);
  return s;
}

export const target = s => s.plan.goal + 6;
export const progress = s => clamp((s.hero.x - 16) / (s.plan.goal - 16), 0, 1);
