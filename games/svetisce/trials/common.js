/* =====================================================================
   POT V SVETIŠČE — skupno za vse preizkušnje: tipke (bitna maska), Iskalec (hoja, skok, počep), trki, kloniranje.
   Brez DOM-a in brez Math.random.

   Vmesnik preizkušnje (vsak modul trials/<id>.js):
     id, name, short          ime za HUD in rezultate
     init({ rng, round, speed }) → state     (rng = hub.rng(seed); vse naključje se izžreba tu)
     step(state, input) → state             (en korak 60 Hz; state se spremeni na mestu)
     target(state) → x                      (kam naj gre bot; neobvezno)
     progress(state) → 0..1                 (za napredek v 2. delu)
   state: { plan (nespremenljiv), t, limit, hero, status: 'play'|'fail'|'done', reason, events: [], warn, cam }
   ===================================================================== */
import { HERO } from '../balance.js';

export const IN = { L: 1, R: 2, U: 4, D: 8 };

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Nov Iskalec z nogami v (x, y). */
export function newHero(x, y) {
  return { x, y, vy: 0, air: false, jdx: 0, duck: false, face: 1, walk: 0, prevU: false, jbuf: 0, climb: 0 };
}

/** Hitbox Iskalca (x0..x1, y0..y1; y1 = noge). */
export function heroBox(h) {
  const hh = h.duck ? HERO.duckH : HERO.h;
  return { x0: h.x - HERO.w / 2, x1: h.x + HERO.w / 2, y0: h.y - hh, y1: h.y };
}

/** Prekrivanje hitboxa Iskalca s pravokotnikom (rob 0,5 px odpuščen). */
export function hits(h, x0, y0, x1, y1) {
  const b = heroBox(h);
  return b.x1 - 0.5 > x0 && b.x0 + 0.5 < x1 && b.y1 - 0.5 > y0 && b.y0 + 0.5 < y1;
}

/**
 * En korak Iskalca.
 * env: { floor(x) → y površine ali null (prepad/voda), minX, maxX, stepUp?, ev: [] }
 * Hoja s konstantno hitrostjo; skok s fiksno parabolo in smerjo ob odrivu; počep ustavi hojo.
 */
export function stepHero(h, inp, env) {
  const pressU = !!(inp & IN.U) && !h.prevU;
  h.prevU = !!(inp & IN.U);
  if (pressU) h.jbuf = HERO.buffer;
  else if (h.jbuf > 0) h.jbuf--;
  const dirIn = ((inp & IN.R) ? 1 : 0) - ((inp & IN.L) ? 1 : 0);
  const stepUp = env.stepUp ?? 0;

  if (!h.air) {
    if (h.climb > 0) { h.climb--; return h; }
    if (h.jbuf > 0) {
      h.air = true; h.vy = -HERO.jumpV; h.jdx = dirIn; h.jbuf = 0; h.duck = false;
      if (dirIn) h.face = dirIn;
      env.ev.push({ t: 'jump' });
    } else {
      h.duck = !!(inp & IN.D);
      const dir = h.duck ? 0 : dirIn;
      if (dir) {
        h.face = dir;
        const nx = clamp(h.x + dir * HERO.walk, env.minX, env.maxX);
        const f = env.floor(nx);
        if (f != null && f < h.y - 0.01) {
          if (h.y - f <= stepUp) { h.x = nx; h.y = f; h.climb = HERO.climb; env.ev.push({ t: 'climb' }); }
          // sicer zid — ne gre naprej
        } else {
          if (nx !== h.x) { h.walk++; if (h.walk % 16 === 0) env.ev.push({ t: 'step' }); }
          h.x = nx;
        }
      }
      const f2 = env.floor(h.x);
      if (f2 == null || f2 > h.y + 0.01) { h.air = true; h.vy = 0; h.jdx = 0; h.duck = false; }
      else h.y = f2;
      return h;
    }
  }
  // v zraku
  if (h.jdx) {
    const nx = clamp(h.x + h.jdx * HERO.walk, env.minX, env.maxX);
    const f = env.floor(nx);
    if (!(f != null && f < h.y - 0.01)) h.x = nx;   // v zid (višjo stopnico) ne gre
  }
  h.vy += HERO.grav;
  const ny = h.y + h.vy;
  const f = env.floor(h.x);
  if (h.vy > 0 && f != null && h.y <= f + 0.01 && ny >= f) {
    h.y = f; h.air = false; h.vy = 0; h.jdx = 0;
    env.ev.push({ t: 'land' });
  } else h.y = ny;
  return h;
}

/** Globok klon stanja; `plan` (nespremenljiv) se deli. */
export function clone(s) {
  const out = {};
  for (const k in s) {
    const v = s[k];
    out[k] = k === 'plan' ? v : deep(v);
  }
  return out;
}
function deep(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = deep(v[i]); return a; }
  const o = {};
  for (const k in v) o[k] = deep(v[k]);
  return o;
}

/** Skupni začetek koraka: počisti dogodke, preveri čas. Vrne false, če preizkušnja ne teče več. */
export function begin(s) {
  s.events.length = 0;
  if (s.status !== 'play') return false;
  s.t++;
  return true;
}
export function fail(s, reason) {
  if (s.status !== 'play') return;
  s.status = 'fail'; s.reason = reason;
  s.events.push({ t: 'die', reason });
}
export function done(s) {
  if (s.status !== 'play') return;
  s.status = 'done';
  s.events.push({ t: 'done' });
}
/** Čas je potekel? (kliči na koncu koraka) */
export function timeCheck(s) {
  if (s.status === 'play' && s.t >= s.limit) fail(s, 'cas');
}
/** Kamera, ki sledi Iskalcu (svet širši od zaslona). */
export const camFor = (x, world) => clamp(Math.round(x - 120), 0, Math.max(0, world - 320));

/** Celo število iz [a, b] iz rng. */
export const irange = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
