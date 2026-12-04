/* =====================================================================
   5. DVORIŠČE PADAJOČIH KAMNOV — z vrha zidu padajo kamni; senca na tleh pokaže, kam bo padel,
   in raste, dokler ne pade. Prečkaj dvorišče do vrat; kasneje se po tleh kotalijo kamni (skok).
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'dvorisce';
export const name = 'Dvorišče padajočih kamnov';
export const short = 'kamen';

export const GROUND = 172, WORLD = 480;
const GOAL = 458;
export const ROCK = 7;          // pol širine padajočega kamna
export const ROLL_R = 5;
export const DROP_T = 12;       // zadnjih toliko sličic opozorila je kamen viden v padcu

export function init({ rng, round, speed }) {
  const B = T.dvorisce, warn = Math.max(warnFor(speed), DROP_T + 4), limit = TIME.dvorisce * FPS;
  const sched = [];
  for (let t = 60 + irange(rng, 0, 30); t < limit; t += Math.round(B.gap / speed * (0.7 + 0.6 * rng()))) {
    const roll = (round >= 2 || t > limit * 0.25) && rng() < B.pRoll;
    if (roll) sched.push({ at: t, kind: 'roll', side: rng() < 0.5 ? 1 : -1, v: B.rollV * speed * (0.9 + 0.2 * rng()) });
    else sched.push({ at: t, kind: 'drop', off: irange(rng, -26, 54) });
  }
  return {
    plan: { id, round, speed, warn, sched },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(16, GROUND), cam: 0, next: 0, drops: [], rolls: [],
  };
}

/** Višina padajočega kamna (spodnji rob) ob t, ali null, če še ni viden / je že padel. */
export function dropY(d, t) {
  const left = d.at - t;
  if (left > DROP_T || left < 0) return null;
  return GROUND - left * ((GROUND - 24) / DROP_T);
}

const floor = () => GROUND;

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  stepHero(h, input, { floor, minX: 6, maxX: WORLD - 6, ev });
  s.cam = camFor(h.x, WORLD);
  // sprožitev: padajoči kamen ob začetku opozorila (senca), kotaleči ob opozorilu na robu
  while (s.next < P.sched.length && P.sched[s.next].at - P.warn <= s.t) {
    const e = P.sched[s.next++];
    if (e.kind === 'drop') s.drops.push({ x: clamp(Math.round(h.x + e.off), 14, WORLD - 14), at: e.at, born: s.t });
    else {
      const x = e.side > 0 ? s.cam + 330 : s.cam - 10;
      s.rolls.push({ x, vx: -e.side * e.v, at: e.at, rel: Math.sign(x - h.x), side: e.side });
    }
  }
  for (let i = s.drops.length - 1; i >= 0; i--) {
    const d = s.drops[i];
    const y = dropY(d, s.t);
    if (y != null && hits(h, d.x - ROCK, y - 2 * ROCK, d.x + ROCK, y)) { fail(s, 'kamen'); break; }
    if (s.t === d.at) {
      ev.push({ t: 'thud' });
      if (Math.abs(d.x - h.x) < 30) ev.push({ t: 'dodge' });
    }
    if (s.t > d.at + 30) s.drops.splice(i, 1);
  }
  for (let i = s.rolls.length - 1; i >= 0 && s.status === 'play'; i--) {
    const r = s.rolls[i];
    if (s.t < r.at) continue;            // še na robu (opozorilo: prah)
    if (s.t === r.at) ev.push({ t: 'rumble' });
    r.x += r.vx;
    if (hits(h, r.x - ROLL_R + 1, GROUND - 2 * ROLL_R, r.x + ROLL_R - 1, GROUND)) { fail(s, 'kamen'); break; }
    const rel = Math.sign(r.x - h.x);
    if (rel !== r.rel && r.rel !== 0) { r.rel = 0; ev.push({ t: 'dodge' }); }
    if (r.x < s.cam - 40 || r.x > s.cam + 360) s.rolls.splice(i, 1);
  }
  if (s.status === 'play' && h.x >= GOAL) done(s);
  timeCheck(s);
  return s;
}

export { GOAL };
export const target = () => GOAL + 6;
export const progress = s => clamp((s.hero.x - 16) / (GOAL - 16), 0, 1);
