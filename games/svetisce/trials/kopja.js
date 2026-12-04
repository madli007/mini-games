/* =====================================================================
   1. DOLINA KOPIJ — kopja z leve in desne na dveh višinah (nizko → skok, visoko → počep),
   kasneje dvojna (nizko + visoko z zamikom) in kopje, ki pade od zgoraj (umik).
   Pred metom metalec na robu zaslona dvigne roko (opozorilo plan.warn sličic).
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, camFor, clamp } from './common.js';

export const id = 'kopja';
export const name = 'Dolina kopij';
export const short = 'kopje';

export const GROUND = 172;
const LO = GROUND - 5, HI = GROUND - 15;   // sredina kopja
export const SPEAR_LEN = 16;
const FALL_T = 14;                         // zadnjih toliko sličic opozorila kopje vidno pada

export function init({ rng, round, speed }) {
  const B = T.kopja, warn = warnFor(speed), limit = TIME.kopja * FPS;
  const sched = [];
  let t = 80;
  while (t < limit - 60) {
    const prog = t / limit, r = rng();
    const late = round >= 2 || prog > 0.3;
    let kind = 'single';
    if (late && r < B.pFall) kind = 'fall';
    else if (late && r < B.pFall + B.pDouble) kind = 'double';
    const side = rng() < 0.72 ? 1 : -1;      // 1 = z desne
    const v = B.v * speed * (0.9 + 0.2 * rng());
    if (kind === 'fall') sched.push({ at: t, kind, off: Math.round(-8 + rng() * 40) });
    else if (kind === 'single') sched.push({ at: t, kind, side, hi: rng() < 0.5, v });
    else {
      const gap = Math.max(B.doubleMin, B.doubleGap - 4 * (round - 1));
      const loFirst = rng() < 0.6;
      sched.push({ at: t, kind: 'single', side, hi: !loFirst, v });
      sched.push({ at: t + (loFirst ? gap : Math.round(gap * 0.6)), kind: 'single', side, hi: loFirst, v });
      t += gap;
    }
    t += Math.round(B.gap / speed * (0.8 + 0.6 * rng()));
  }
  // po trenutku sprožitve (padajoče kopje se »sproži« z opozorilom warn sličic prej)
  const trig = e => e.at - (e.kind === 'fall' ? warn : 0);
  sched.sort((a, b) => trig(a) - trig(b));
  return {
    plan: { id, round, speed, warn, sched, world: B.len, goal: B.len - 24 },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(24, GROUND), cam: 0, next: 0, spears: [], falls: [], scored: 0,
  };
}

const floor = () => GROUND;

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  stepHero(h, input, { floor, minX: 6, maxX: P.world - 6, ev });
  s.cam = camFor(h.x, P.world);

  // novi meti (opozorilo za padajoča kopja se začne warn sličic prej → takrat se določi mesto)
  while (s.next < P.sched.length) {
    const e = P.sched[s.next];
    if (e.kind === 'fall') {
      if (s.t < e.at - P.warn) break;
      s.falls.push({ x: clamp(h.x + e.off, 10, P.world - 10), at: s.t + P.warn, id: s.next });
    } else {
      if (s.t < e.at) break;
      const x = e.side > 0 ? s.cam + 330 : s.cam - 10 - SPEAR_LEN;
      s.spears.push({ x, y: e.hi ? HI : LO, vx: -e.side * e.v, id: s.next, rel: Math.sign(x - h.x) });
      ev.push({ t: 'throw' });
    }
    s.next++;
  }

  // leteča kopja
  for (let i = s.spears.length - 1; i >= 0; i--) {
    const k = s.spears[i];
    k.x += k.vx;
    if (hits(h, k.x, k.y - 1.5, k.x + SPEAR_LEN, k.y + 1.5)) { fail(s, 'kopje'); break; }
    const rel = Math.sign(k.x + SPEAR_LEN / 2 - h.x);
    if (rel !== k.rel && k.rel !== 0) { k.rel = 0; ev.push({ t: 'dodge' }); }
    if (k.x < s.cam - 60 || k.x > s.cam + 380) s.spears.splice(i, 1);
  }
  // padajoča kopja: smrtonosna zadnjih nekaj sličic padca, nato obtičijo v tleh
  for (let i = s.falls.length - 1; i >= 0 && s.status === 'play'; i--) {
    const f = s.falls[i], left = f.at - s.t;
    if (left <= FALL_T && left >= -1) {
      const tip = GROUND - Math.max(0, left) * ((GROUND - 20) / FALL_T);
      if (hits(h, f.x - 1.5, tip - 18, f.x + 1.5, tip)) { fail(s, 'kopje'); break; }
    }
    if (left === -1) ev.push({ t: 'thud' });
    if (left === -2 && Math.abs(h.x - f.x) < 40) ev.push({ t: 'dodge' });
    if (left < -40) s.falls.splice(i, 1);
  }
  if (h.x >= P.goal) done(s);
  timeCheck(s);
  return s;
}

/** Aktivni metalci (za izris in poštenost): { side, hi, left } — left = sličic do meta. */
export function throwers(s) {
  const out = [];
  for (let i = s.next; i < s.plan.sched.length; i++) {
    const e = s.plan.sched[i];
    if (e.at - s.t > s.plan.warn) break;
    if (e.kind === 'single') out.push({ side: e.side, hi: e.hi, left: e.at - s.t });
  }
  return out;
}

export const target = s => s.plan.goal + 4;
export const progress = s => clamp((s.hero.x - 24) / (s.plan.goal - 24), 0, 1);
export { FALL_T };
