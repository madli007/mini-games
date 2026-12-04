/* =====================================================================
   7. VRATA MASK — finale. Maska nad vrati pokaže zaporedje simbolov (2 + krog, največ 7), ti stopiš na
   plošče v pravem vrstnem redu (ploščo, ki je ne rabiš, preskoči), medtem ko se strop počasi spušča.
   Napačna plošča = puščica iz stene. Ko je zaporedje pravo, se vrata odprejo.
   ===================================================================== */
import { T, TIME, FPS } from '../balance.js';
import { newHero, stepHero, begin, fail, done, clamp, heroBox, irange } from './common.js';

export const id = 'vrata';
export const name = 'Vrata mask';
export const short = 'puščica';

export const FLOOR = 172, CEIL0 = 22;
export const PLATE_W = 7;               // pol širine plošče
export const DOOR_X = 290;
export const SYMBOLS = 5;               // krog, trikotnik, kvadrat, križ, val
const SHOW_START = 30, SHOW_GAP = 12, OPEN_T = 30;

export function init({ rng, round, speed }) {
  const B = T.vrata, limit = TIME.vrata * FPS;
  const n = B.plates;
  const plates = Array.from({ length: n }, (_, i) => ({ x: 66 + i * 44, sym: 0 }));
  const syms = rng.shuffle([0, 1, 2, 3, 4]);
  plates.forEach((p, i) => { p.sym = syms[i]; });
  const len = Math.min(B.maxLen, 2 + round);
  const seq = [];
  while (seq.length < len) {
    const k = irange(rng, 0, n - 1);
    if (k !== seq[seq.length - 1]) seq.push(k);
  }
  const show = Math.max(B.showMin, Math.round(B.show / speed));
  const showEnd = SHOW_START + seq.length * (show + SHOW_GAP);
  return {
    plan: { id, round, speed, warn: show, plates, seq, show, showEnd },
    t: 0, limit, warn: show, status: 'play', reason: '', events: [],
    hero: newHero(20, FLOOR), cam: 0, k: 0, on: -1, open: 0, arrow: 0,
  };
}

/** Višina stropa ob t (spodnji rob). Ko pritisne Iskalca, je konec. */
export const ceilAt = (s, t = s.t) => CEIL0 + (FLOOR - 9 - CEIL0) * Math.min(1, t / s.limit);

/** Kateri simbol (indeks plošče) maska ravno kaže; -1 = nič, -2 = »?« (zdaj ti). */
export function showing(s) {
  const P = s.plan, t = s.t - SHOW_START;
  if (t < 0) return -1;
  if (s.t >= P.showEnd) return -2;
  const i = Math.floor(t / (P.show + SHOW_GAP));
  return t % (P.show + SHOW_GAP) < P.show ? P.seq[i] : -1;
}

const floor = () => FLOOR;

export function step(s, input) {
  if (!begin(s)) return s;
  const P = s.plan, h = s.hero, ev = s.events;
  const maxX = s.open >= OPEN_T ? 316 : DOOR_X - 6;
  stepHero(h, input, { floor, minX: 6, maxX, ev });
  // plošče: šteje stop na ploščo (prihod ali pristanek), ko je maska končala
  let on = -1;
  if (!h.air) for (let i = 0; i < P.plates.length; i++) if (Math.abs(h.x - P.plates[i].x) <= PLATE_W) on = i;
  if (on >= 0 && on !== s.on && s.t >= P.showEnd && s.k < P.seq.length) {
    if (P.seq[s.k] === on) {
      s.k++; ev.push({ t: 'plate', ok: true });
      if (s.k === P.seq.length) ev.push({ t: 'open' });
    } else { s.arrow = s.t; ev.push({ t: 'plate', ok: false }); fail(s, 'puscica'); }
  }
  s.on = on;
  if (s.k === P.seq.length && s.open < OPEN_T) s.open++;
  if (s.status === 'play' && heroBox(h).y0 < ceilAt(s)) fail(s, 'strop');
  if (s.status === 'play' && h.x >= 306) done(s);
  if (s.status === 'play' && s.t >= s.limit) fail(s, 'strop');
  return s;
}

/** Bot: naslednja plošča ali vrata. */
export function target(s) {
  const P = s.plan;
  if (s.t < P.showEnd) return P.plates[P.seq[0]].x - 15;   // počakaj ob prvi plošči
  if (s.k >= P.seq.length) return 312;
  return P.plates[P.seq[s.k]].x;
}
export const progress = s => clamp((s.k + (s.k >= s.plan.seq.length ? (s.hero.x - 20) / 290 : 0)) / (s.plan.seq.length + 1), 0, 1);
export { SHOW_START, SHOW_GAP, OPEN_T };
