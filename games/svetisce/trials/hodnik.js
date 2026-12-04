/* =====================================================================
   6. HODNIK PASTI — bodice iz tal, rezila iz sten in nihajoče kladivo, vsaka past v svojem ritmu
   (deterministične periode, zamik iz seeda). Opazuj in pojdi v pravem trenutku.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'hodnik';
export const name = 'Hodnik pasti';
export const short = 'past';

export const FLOOR = 172, CEIL = 56, WORLD = 600;
const GOAL = 580;
export const SPIKE_W = 9, BLADE_W = 12, HEAD_R = 8;
export const BLADE_Y0 = FLOOR - 17, BLADE_Y1 = FLOOR - 13;
export const ARM = FLOOR - 10 - (CEIL + 4);   // dolžina kladiva do sredine glave

export function init({ rng, round, speed }) {
  const B = T.hodnik, warn = warnFor(speed), limit = TIME.hodnik * FPS;
  const kinds = rng.shuffle(['spike', 'spike', 'blade', 'blade', 'hammer', 'hammer', rng.pick(['spike', 'blade']), rng.pick(['spike', 'blade'])]);
  const traps = [];
  let x = 64;
  for (const kind of kinds) {
    const pad = kind === 'hammer' ? 40 : 0;
    x += pad;
    if (x > GOAL - 40 - pad) break;
    if (kind === 'spike') {
      const up = Math.round(B.spikeUp / Math.sqrt(speed));
      const p = Math.round(irange(rng, 110, 160) / speed) + warn + up;
      traps.push({ kind, x, p, up, ph: irange(rng, 0, p - 1) });
    } else if (kind === 'blade') {
      const out = Math.round(B.bladeOut / Math.sqrt(speed));
      const p = Math.round(irange(rng, 110, 160) / speed) + warn + out;
      traps.push({ kind, x, p, out, ph: irange(rng, 0, p - 1) });
    } else {
      const p = Math.round(B.hammerPeriod * (0.9 + 0.25 * rng()) / speed);
      traps.push({ kind, x, p, amp: B.hammerAmp, ph: irange(rng, 0, p - 1) });
    }
    x += pad + irange(rng, 44, 62);
  }
  return {
    plan: { id, round, speed, warn, traps },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(16, FLOOR), cam: 0, passed: [],
  };
}

/** Faza bodic/rezila: 0 skrito, 1 opozorilo, 2 nevarno. */
export function phase(P, k, t) {
  const o = (t + k.ph) % k.p;
  const on = k.kind === 'spike' ? k.up : k.out;
  if (o < P.warn) return 1;
  if (o < P.warn + on) return 2;
  return 0;
}
/** Kladivo niha čez hodnik (iz ozadja v ospredje): kot ob t, položaj glave in globina z (−1 zadaj … 1 spredaj).
    Nizko (smrtonosno) je le blizu sredine zamaha. */
export function hammer(k, t) {
  const a = k.amp * Math.sin(2 * Math.PI * ((t + k.ph) % k.p) / k.p);
  return { a, x: k.x + 6 * Math.sin(a), y: CEIL + 4 + ARM * Math.cos(a), z: Math.sin(a) };
}

const floor = () => FLOOR;

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events, t = s.t;
  stepHero(h, input, { floor, minX: 6, maxX: WORLD - 6, ev });
  s.cam = camFor(h.x, WORLD);
  for (let i = 0; i < P.traps.length; i++) {
    const k = P.traps[i];
    if (Math.abs(k.x - h.x) > 80) continue;
    if (k.kind === 'hammer') {
      const p = hammer(k, t);
      if (hits(h, p.x - HEAD_R + 1, p.y - HEAD_R + 1, p.x + HEAD_R - 1, p.y + HEAD_R - 1)) { fail(s, 'kladivo'); break; }
      if (Math.abs(p.x - k.x) < 1 && Math.abs(h.x - k.x) < 70) ev.push({ t: 'swoosh' });
    } else {
      const ph = phase(P, k, t);
      if (ph === 2 && phase(P, k, t - 1) !== 2) ev.push({ t: k.kind === 'spike' ? 'spikes' : 'blade' });
      if (ph === 2) {
        if (k.kind === 'spike' && hits(h, k.x - SPIKE_W, FLOOR - 8, k.x + SPIKE_W, FLOOR)) { fail(s, 'bodice'); break; }
        if (k.kind === 'blade' && hits(h, k.x - BLADE_W, BLADE_Y0, k.x + BLADE_W, BLADE_Y1)) { fail(s, 'rezilo'); break; }
      }
    }
    if (!s.passed[i] && h.x > k.x + 16) { s.passed[i] = 1; ev.push({ t: 'dodge' }); }
  }
  if (s.status === 'play' && h.x >= GOAL) done(s);
  timeCheck(s);
  return s;
}

export { GOAL };
export const target = () => GOAL + 6;
export const progress = s => clamp((s.hero.x - 16) / (GOAL - 16), 0, 1);
