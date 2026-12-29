/* =====================================================================
   ROV Z NETOPIRJI — temen rov: bakla sveti le okoli Iskalca (LIGHT px). Netopirji letijo v jatah na dveh višinah
   (nizko → skok, visoko → počep); v temi se vidijo samo njihove oči. V tleh so jame, ki jih pokaže šele bakla.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'rov';
export const name = 'Rov z netopirji';
export const short = 'netopir';

export const FLOOR = 172, CEIL = 50, WORLD = 640, LIGHT = 54;
export const LO = FLOOR - 5, HI = FLOOR - 16, SPACING = 13;
const GOAL = 616;

export function init({ rng, round, speed }) {
  const B = T.rov, warn = warnFor(speed), limit = TIME.rov * FPS;
  const pits = [];
  for (let x = 110 + irange(rng, 0, 40); x < GOAL - 50; x += irange(rng, B.pitGap[0], B.pitGap[1])) pits.push({ x, w: irange(rng, 14, 19) });
  const sched = [];
  for (let t = 70 + irange(rng, 0, 30); t < limit; t += Math.round(B.gap / speed * (0.8 + 0.5 * rng()))) {
    const hi = rng() < 0.5, r = rng();
    sched.push({ at: t, hi, side: rng() < 0.75 ? 1 : -1, n: hi ? (r < 0.4 ? 2 : 3) : (r < 0.6 ? 1 : 2), v: B.v * speed * (0.92 + 0.16 * rng()) });
  }
  return {
    plan: { id, round, speed, warn, pits, sched },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(18, FLOOR), cam: 0, next: 0, flocks: [],
  };
}

export const inPit = (P, x) => P.pits.some(k => x > k.x && x < k.x + k.w);
/** Netopir j v jati f: položaj ob t (rahlo valovanje je samo izris). */
export const batX = (f, j) => f.x - Math.sign(f.vx) * j * SPACING;

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  stepHero(h, input, { floor: x => (inPit(P, x) ? null : FLOOR), minX: 6, maxX: WORLD - 6, ev });
  s.cam = camFor(h.x, WORLD);
  while (s.next < P.sched.length && P.sched[s.next].at <= s.t) {
    const e = P.sched[s.next++];
    s.flocks.push({ x: e.side > 0 ? s.cam + 330 : s.cam - 10, vx: -e.side * e.v, y: e.hi ? HI : LO, n: e.n, rel: e.side });
    ev.push({ t: 'bat' });
  }
  for (let i = s.flocks.length - 1; i >= 0; i--) {
    const f = s.flocks[i];
    f.x += f.vx;
    for (let j = 0; j < f.n; j++) {
      const x = batX(f, j);
      if (hits(h, x - 4, f.y - 2.5, x + 4, f.y + 2.5)) { fail(s, 'netopir'); break; }
    }
    if (s.status !== 'play') break;
    const tail = batX(f, f.n - 1);
    if (f.rel && Math.sign(tail - h.x) !== f.rel) { f.rel = 0; ev.push({ t: 'dodge' }); }
    if (tail < s.cam - 40 || tail > s.cam + 370) s.flocks.splice(i, 1);
  }
  if (h.y > 206) fail(s, 'padec');
  if (s.status === 'play' && h.x >= GOAL && !h.air) done(s);
  timeCheck(s);
  return s;
}

export { GOAL };
export const target = () => GOAL + 6;
export const progress = s => clamp((s.hero.x - 18) / (GOAL - 18), 0, 1);
