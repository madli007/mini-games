/* =====================================================================
   DRSEČA TLA — kamnite plošče drsijo levo-desno nad jamo in nosijo Iskalca. Sosednji plošči drsita zamaknjeno,
   zato se vedno približata. Razpokane plošče pod težo popustijo (prej se tresejo, plan.warn) in se čez čas vrnejo.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'plosce';
export const name = 'Drseča tla';
export const short = 'padec';

export const DECK = 150, EDGE = 44, HALF = 14;
const GONE = 100;                       // sličice, preden se padla plošča vrne

export function init({ rng, round, speed }) {
  const B = T.plosce, warn = warnFor(speed), limit = TIME.plosce * FPS;
  const p = Math.round(B.period / speed), hold = Math.round(B.hold / speed);
  const plates = [];
  let x = EDGE + 46, ph = irange(rng, 0, p - 1);
  for (let i = 0; i < B.n; i++) {
    plates.push({ x, ph, amp: irange(rng, B.amp[0], B.amp[1]), weak: i > 0 && rng() < B.pWeak + 0.1 * (round - 1) });
    x += irange(rng, B.dist[0], B.dist[1]);
    ph = (ph + irange(rng, Math.round(p * 0.3), Math.round(p * 0.7))) % p;
  }
  const end = x - 10;
  return {
    plan: { id, round, speed, warn, p, hold, plates, end, world: end + 60, goal: end + 34 },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(16, DECK), cam: 0, on: -1, load: plates.map(() => 0), visited: [],
  };
}

/** Sredina plošče i ob t. */
export function plateX(P, i, t) {
  const k = P.plates[i];
  return k.x + k.amp * Math.sin(2 * Math.PI * ((t + k.ph) % P.p) / P.p);
}
/** Stanje plošče: 0 cela, 1 se trese (opozorilo), 2 je padla. load[i] = trenutek prvega stopa nanjo. */
export function plateState(s, i) {
  const at = s.load[i], P = s.plan;
  if (!at || !P.plates[i].weak) return 0;
  const o = s.t - at;
  return o < P.hold ? 0 : o < P.hold + P.warn ? 1 : 2;
}
export function plateAt(s, x) {
  for (let i = 0; i < s.plan.plates.length; i++) if (Math.abs(x - plateX(s.plan, i, s.t)) <= HALF && plateState(s, i) < 2) return i;
  return -1;
}

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  for (let i = 0; i < P.plates.length; i++) if (s.load[i]) {
    const o = s.t - s.load[i];
    if (o === P.hold + P.warn && P.plates[i].weak) ev.push({ t: 'crack' });
    if (o >= P.hold + P.warn + GONE) s.load[i] = 0;
  }
  if (!h.air && s.on >= 0) h.x += plateX(P, s.on, s.t) - plateX(P, s.on, s.t - 1);     // plošča nosi
  const floor = x => (x < EDGE || x >= P.end || plateAt(s, x) >= 0 ? DECK : null);
  stepHero(h, input, { floor, minX: 6, maxX: P.world - 6, ev });
  s.on = h.air || h.x < EDGE || h.x >= P.end ? -1 : plateAt(s, h.x);
  if (s.on >= 0) {
    if (!s.load[s.on]) s.load[s.on] = s.t;
    if (!s.visited[s.on]) { s.visited[s.on] = 1; ev.push({ t: 'stone' }); }
  }
  s.cam = camFor(h.x, P.world);
  if (h.y > 206) fail(s, 'padec');
  if (s.status === 'play' && h.x >= P.goal && !h.air) done(s);
  timeCheck(s);
  return s;
}

export const target = s => s.plan.goal + 6;
export const progress = s => clamp((s.hero.x - 16) / (s.plan.goal - 16), 0, 1);
