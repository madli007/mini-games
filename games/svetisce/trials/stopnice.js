/* =====================================================================
   2. STOPNICE MASK — vzpon po stopnišču, z vrha se kotalijo kamni.
   Majhne preskočiš, velike ne: počepni v niši ob stopnišču (↓ na stopnici z nišo) in počakaj.
   Kamni odskakujejo z različnim ritmom (vsako stopnico ali vsako drugo). Pred spustom se kamen na vrhu zatrese.
   ===================================================================== */
import { T, TIME, FPS, warnFor } from '../balance.js';
import { newHero, stepHero, hits, begin, fail, done, timeCheck, clamp } from './common.js';

export const id = 'stopnice';
export const name = 'Stopnice mask';
export const short = 'kamen';

export const BASE = 190, X0 = 24, SW = 16, SH = 9;
export const N = T.stopnice.steps;
export const TOP_X = X0 + N * SW, TOP_Y = BASE - N * SH;
export const START_X = 316;            // kamni se spustijo z desnega roba vrha
export const NICHES = [1, 3, 5, 7, 9, 11, 13, 15];  // stopnice z nišo
const GOAL = 298;

/** Površina pod x. */
export function surface(x) {
  if (x < X0) return BASE;
  const i = Math.floor((x - X0) / SW);
  return i >= N ? TOP_Y : BASE - (i + 1) * SH;
}
export const stepIndex = x => (x < X0 ? -1 : Math.min(N, Math.floor((x - X0) / SW)));

export function init({ rng, round, speed }) {
  const B = T.stopnice, warn = warnFor(speed), limit = TIME.stopnice * FPS;
  const sched = [];
  let t = 70, lastBig = -999;
  while (t < limit - 30) {
    const big = t - lastBig >= B.bigGap && rng() < B.pBig;
    if (big) lastBig = t;
    const rhythm = rng() < 0.5 ? 1 : 2;
    sched.push({
      at: t, big, rhythm,
      r: big ? 7 : 3,
      bh: big ? 11 : (rhythm === 1 ? 6 : 7),
      // veliki kamni pospešijo počasneje (do niše moraš priti peš, hoja je v vseh krogih enaka)
      v: B.v * (big ? Math.sqrt(speed) : speed) * (0.85 + 0.3 * rng()),
    });
    t += Math.round(B.gap / speed * (0.75 + 0.6 * rng())) + (big ? 20 : 0);
  }
  return {
    plan: { id, round, speed, warn, sched },
    t: 0, limit, warn, status: 'play', reason: '', events: [],
    hero: newHero(10, BASE), cam: 0, scored: 0, passed: [],
  };
}

/** Položaj kamna e ob času t (analitično) ali null, če še ni spuščen / je že odšel. */
export function stonePos(e, t) {
  const d = (t - e.at) * e.v;
  if (d < 0) return null;
  const x = START_X - d;
  if (x < -12) return null;
  let base;
  if (x >= TOP_X) base = TOP_Y;
  else if (x < X0) base = BASE;
  else base = BASE - ((x - X0) / SW + 0.5) * SH;     // diagonala skozi sredine stopnic
  const u = (x - X0) / SW;
  const b = x >= TOP_X ? 0 : e.bh * Math.abs(Math.sin(Math.PI * (u - 0.5) / e.rhythm));
  return { x, y: Math.min(base, surface(x)) - e.r - b };
}

export function inNiche(h) {
  return !h.air && h.duck && NICHES.includes(stepIndex(h.x));
}

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  stepHero(h, input, { floor: surface, minX: 4, maxX: 316, stepUp: 10, ev });
  const safe = inNiche(h);
  for (let i = 0; i < P.sched.length; i++) {
    const e = P.sched[i];
    if (e.at > s.t) break;
    const p = stonePos(e, s.t);
    if (!p) continue;
    if (s.t === e.at) ev.push({ t: e.big ? 'boulder' : 'pebble' });
    if (!safe && hits(h, p.x - e.r + 1, p.y - e.r + 1, p.x + e.r - 1, p.y + e.r - 1)) { fail(s, 'kamen'); break; }
    if (!s.passed[i] && p.x < h.x - e.r - 4) { s.passed[i] = 1; ev.push({ t: 'dodge' }); }
  }
  if (s.status === 'play' && h.x >= GOAL && !h.air) done(s);
  timeCheck(s);
  return s;
}

/** Kamni, ki se tresejo na vrhu (opozorilo). */
export function wobbling(s) {
  return s.plan.sched.filter(e => e.at > s.t && e.at - s.t <= s.plan.warn);
}

const nicheX = n => X0 + n * SW + SW / 2;
/** Bot: proti vrhu; če prihaja velik kamen, v najbližjo nišo, ki jo še doseže (naprej ali nazaj). */
export function target(s) {
  const h = s.hero;
  const bigs = [];
  for (const e of s.plan.sched) {
    if (e.at - s.t > 400) break;
    if (!e.big) continue;
    const p = stonePos(e, s.t);
    if (!p && e.at <= s.t) continue;          // že odkotaljen
    const x = p ? p.x : START_X;
    if (x < h.x - 10) continue;
    bigs.push({ wait: Math.max(0, e.at - s.t), x, v: e.v });
  }
  const cur = stepIndex(h.x);
  // pridem do točke px (s plezanjem), preden tja pride kateri koli velik kamen?
  const reach = px => {
    const need = Math.max(0, px - h.x) / 0.8 + Math.max(0, stepIndex(px) - Math.max(cur, 0)) * 9 + 20;
    return bigs.every(b => b.wait + (b.x - px - 10) / b.v > need);
  };
  if (reach(GOAL + 4)) return GOAL + 6;
  for (const n of [...NICHES].reverse()) if (n > cur && reach(nicheX(n))) return nicheX(n);
  if (NICHES.includes(cur)) return nicheX(cur);
  const behind = [...NICHES].reverse().find(n => n < cur);
  const ahead = NICHES.find(n => n > cur);
  return behind != null ? nicheX(behind) : ahead != null ? nicheX(ahead) : GOAL + 6;
}
export const progress = s => clamp((s.hero.x - 10) / (GOAL - 10), 0, 1);
