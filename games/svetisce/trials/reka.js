/* =====================================================================
   4. REKA KAMNOV — skakanje po kamnih, ki se v ritmu potapljajo in dvigajo (prej mehurčki in tresenje).
   Iz vode skačejo ribe (pred skokom krogi na vodi). Tok nosi hlode, na katere lahko stopiš.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, camFor, clamp, irange } from './common.js';

export const id = 'reka';
export const name = 'Reka kamnov';
export const short = 'voda';

export const BANK = 150, WATER = 162, STONE = 153, LOG_Y = 158;
export const BANK_L = 40, BANK_R = 520, WORLD = 560;
export const SW2 = 7;          // pol širine vrha kamna
export const LOG_LEN = 40;
const GOAL = 536;
const RISE = 20;               // sličice dviga (kamen še ni pohoden)

/** Stanje kamna i ob t: 0 zgoraj, 1 se potaplja (opozorilo, še pohoden), 2 pod vodo, 3 se dviga (ni pohoden). */
export function stoneState(P, i, t) {
  const k = P.stones[i];
  if (!k.p) return 0;
  const o = (t + k.ph) % k.p;
  if (o < k.up) return 0;
  if (o < k.up + P.warn) return 1;
  if (o < k.up + P.warn + k.sunk) return 2;
  return 3;
}
/** Položaj hloda j ob t (levi rob) ali null. */
export function logX(P, j, t) {
  const g = P.logs[j];
  const x = -LOG_LEN + (t - g.at) * g.v;
  return x >= -LOG_LEN && x <= WORLD ? x : null;
}

export function init({ rng, round, speed }) {
  const B = T.reka, warn = warnFor(speed), limit = TIME.reka * FPS;
  // Ritem reke: vsi potapljajoči se kamni imajo isto periodo; zamik med zaporednima je tak, da nista
  // nikoli hkrati pod vodo (val potapljanja potuje po reki) → vedno obstaja pot.
  const sunk = irange(rng, B.sunk[0], B.sunk[1]);
  const down = warn + sunk + RISE;
  const up = Math.max(down, Math.round((down + irange(rng, B.up[0], B.up[1]) - 60) / speed));
  const period = up + down;
  const stones = [];
  let x = BANK_L + 18, ph = irange(rng, 0, period - 1);
  while (x < BANK_R - 16) {
    const fixed = stones.length === 0 || rng() < 0.3 - 0.04 * (round - 1);
    if (fixed) stones.push({ x, p: 0 });
    else {
      stones.push({ x, up, sunk, p: period, ph });
      ph = (ph + irange(rng, down, up)) % period;
    }
    x += irange(rng, 28, 36);
  }
  const logs = [];
  for (let t = -irange(rng, 200, 900); t < limit; t += Math.round(B.logGap * (0.7 + 0.6 * rng()))) logs.push({ at: t, v: B.logV * speed });
  const fish = [];
  for (let t = 90 + irange(rng, 0, 40); t < limit; t += Math.round(B.fishGap / speed * (0.7 + 0.8 * rng()))) {
    fish.push({ at: t, off: irange(rng, -24, 70), dur: Math.round(48 / Math.sqrt(speed)) });
  }
  return {
    plan: { id, round, speed, warn, stones, logs, fish },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(18, BANK), cam: 0, next: 0, jumps: [], visited: [],
  };
}

/** Riba: položaj ob t ali null; dvig 36 px po paraboli v `dur` sličicah. */
export function fishPos(f, t) {
  const u = (t - f.at) / f.dur;
  if (u < 0 || u > 1) return null;
  return { x: f.x + (u - 0.5) * 4 * f.dir, y: WATER + 2 - 4 * 38 * u * (1 - u) };
}

export function floorAt(s, x) {
  const P = s.plan, t = s.t;
  if (x < BANK_L || x >= BANK_R) return BANK;
  for (let i = 0; i < P.stones.length; i++) {
    const k = P.stones[i];
    if (Math.abs(x - k.x) <= SW2) { if (stoneState(P, i, t) <= 1) return STONE; break; }
  }
  for (let j = 0; j < P.logs.length; j++) {
    const lx = logX(P, j, t);
    if (lx != null && x >= lx && x <= lx + LOG_LEN) return LOG_Y;
  }
  return null;
}

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  const wasAir = h.air;
  stepHero(h, input, { floor: x => floorAt(s, x), minX: 6, maxX: WORLD - 6, stepUp: 6, ev });
  // hlod nosi (če stojiš na hlodu, ne na kamnu)
  if (!h.air && h.y === LOG_Y) {
    const nx = clamp(h.x + P.logs[0].v, 6, WORLD - 6);
    const f = floorAt(s, nx);
    if (f === LOG_Y || f == null) h.x = nx;
  }
  if (wasAir && !h.air && h.x > BANK_L && h.x < BANK_R) {
    const i = P.stones.findIndex(k => Math.abs(h.x - k.x) <= SW2);
    if (i >= 0 && !s.visited[i]) { s.visited[i] = 1; ev.push({ t: 'stone' }); }
  }
  s.cam = camFor(h.x, WORLD);
  // ribe: mesto se določi ob začetku opozorila (krogi na vodi), glede na Iskalca
  // (riba skoči iz vrzeli med kamni, ki je najbližje točki h.x + off — nikoli izpod kamna)
  while (s.next < P.fish.length && P.fish[s.next].at - P.warn <= s.t) {
    const f = P.fish[s.next++];
    const want = h.x + f.off;
    let bx = 0, bd = Infinity;
    for (let i = 0; i <= P.stones.length; i++) {
      const a = i === 0 ? BANK_L : P.stones[i - 1].x + SW2, b = i === P.stones.length ? BANK_R : P.stones[i].x - SW2;
      const m = (a + b) / 2, d = Math.abs(m - want);
      if (d < bd) { bd = d; bx = m; }
    }
    s.jumps.push({ x: Math.round(bx), at: f.at, dur: f.dur, dir: f.off >= 0 ? -1 : 1 });
  }
  for (let i = s.jumps.length - 1; i >= 0; i--) {
    const f = s.jumps[i];
    if (s.t === f.at) ev.push({ t: 'splash' });
    const p = fishPos(f, s.t);
    if (p && hits(h, p.x - 3, p.y - 3, p.x + 3, p.y + 3)) { fail(s, 'riba'); break; }
    if (s.t > f.at + f.dur + 20) s.jumps.splice(i, 1);
  }
  if (s.status === 'play' && h.y > WATER + 6) { fail(s, 'voda'); ev.push({ t: 'splash' }); }
  if (s.status === 'play' && h.x >= GOAL && !h.air) done(s);
  timeCheck(s);
  return s;
}

export { GOAL };
export const target = () => GOAL + 6;
export const progress = s => clamp((s.hero.x - 18) / (GOAL - 18), 0, 1);
