/* =====================================================================
   KIPI, KI GLEDAJO — maske na steni se v svojem ritmu obrnejo k tebi (prej se zasveti obris, plan.warn). Ko maska
   gleda svoj odsek hodnika, moraš v njem stati ali biti v senci stebra, sicer izstreli žarek. Skok, začet pred
   pogledom, se sme končati. Počep ni premik. V tleh so jame.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'kipi';
export const name = 'Kipi, ki gledajo';
export const short = 'žarek';

export const FLOOR = 172, START = 40, SHADE = 9;      // SHADE = pol širine sence stebra
const GRACE = 5;                                       // sličice odpuščanja na začetku pogleda

export function init({ rng, round, speed }) {
  const B = T.kipi, warn = warnFor(speed), limit = TIME.kipi * FPS;
  const masks = [], pillars = [], pits = [];
  let x = START;
  for (let i = 0; i < B.n; i++) {
    const w = irange(rng, B.zone[0], B.zone[1]);
    const look = Math.round(irange(rng, B.look[0], B.look[1]) / Math.sqrt(speed));
    const p = Math.round(irange(rng, B.away[0], B.away[1]) / speed) + warn + look;
    masks.push({ x0: x, x1: x + w, look, p, ph: irange(rng, 0, p - 1) });
    // steber na sredini (naključno zamaknjen), jama na drugi strani
    const left = rng() < 0.5, a = x + Math.round(w * (left ? 0.3 : 0.7));
    pillars.push({ x: a });
    if (i && rng() < B.pPit) pits.push({ x: x + Math.round(w * (left ? 0.68 : 0.2)), w: irange(rng, 13, 18) });
    x += w;
  }
  return {
    plan: { id, round, speed, warn, masks, pillars, pits, world: x + 60, goal: x + 30 },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(16, FLOOR), cam: 0, leap: 0, by: -1, passed: [],
  };
}

/** Maska k ob t: { st: 0 obrnjena stran, 1 se obrača (opozorilo), 2 gleda; o = sličice v tem stanju }. */
export function gaze(P, k, t) {
  const o = (t + k.ph) % k.p, away = k.p - P.warn - k.look;
  if (o < away) return { st: 0, o };
  if (o < away + P.warn) return { st: 1, o: o - away };
  return { st: 2, o: o - away - P.warn };
}
export const inPit = (P, x) => P.pits.some(k => x > k.x && x < k.x + k.w);
export const inShade = (P, x) => P.pillars.some(k => Math.abs(k.x - x) <= SHADE);

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events, x0 = h.x, wasAir = h.air;
  stepHero(h, input, { floor: x => (inPit(P, x) ? null : FLOOR), minX: 6, maxX: P.world - 6, ev });
  if (h.air && !wasAir) s.leap = s.t;
  s.cam = camFor(h.x, P.world);
  const moved = h.x !== x0 || h.air;
  for (let i = 0; i < P.masks.length; i++) {
    const k = P.masks[i], g = gaze(P, k, s.t);
    if (g.st === 2 && g.o === 0 && Math.abs((k.x0 + k.x1) / 2 - h.x) < 170) ev.push({ t: 'gaze' });
    if (g.st === 2 && g.o >= GRACE && h.x >= k.x0 && h.x < k.x1 && moved && !inShade(P, h.x) && !((h.air || wasAir) && s.leap < s.t - g.o + GRACE)) {
      s.by = i; fail(s, 'zarek'); break;
    }
    if (!s.passed[i] && h.x >= k.x1) { s.passed[i] = 1; ev.push({ t: 'dodge' }); }
  }
  if (h.y > 206) fail(s, 'padec');
  if (s.status === 'play' && h.x >= P.goal && !h.air) done(s);
  timeCheck(s);
  return s;
}

export const target = s => s.plan.goal + 6;
export const progress = s => clamp((s.hero.x - 16) / (s.plan.goal - 16), 0, 1);
