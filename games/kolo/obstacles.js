/* =====================================================================
   KAMNITO KOLO — ovire (podatki in obnašanje; čista logika, celoštevilsko v podenotah).
   Vsaka ovira odseka: { type, x, ...param } (x = levi rob v pikslih sveta). prepare(sec) doda:
   i (indeks za sprožilce), w (širina v px), gy (višina tal pod oviro v px), kind in vrednosti v podenotah (X, W, GY).
   Vse je determinističen: periodične ovire so funkcija ure odseka t (sličice od začetka vožnje odseka),
   sprožene ovire (kapnik, netopirji, valeči kamen) pa si zapomnijo sličico sprožitve (s.trig[i]).

   kind:  'solid'    — trk = napaka (kamen, deblo, veja/strop, padajoči kamen, kapnik, netopirji, gejzir)
          'platform' — na vodi (želva, hlod): nosi Kremena, ko je na površju
          'pickup'   — sadež (nagrada za tvegan skok)
          'chase'    — valeči kamen od zadaj (s.boulder v sim.js)
          'mark'     — luknja/voda/lava (le za točke »ovira premagana«)
          'deco'     — napis ob poti
   ===================================================================== */
import { SUB, OBS } from './balance.js';
import { profile, heightIn, segIndex } from './ground.js';

export const TYPES = {
  kamen:     { kind: 'solid', name: 'Kamen' },
  deblo:     { kind: 'solid', name: 'Deblo' },
  veja:      { kind: 'solid', name: 'Nizka veja' },
  strop:     { kind: 'solid', name: 'Nizek strop' },
  zelva:     { kind: 'platform', name: 'Želva' },
  hlod:      { kind: 'platform', name: 'Plavajoči hlod' },
  pada:      { kind: 'solid', name: 'Padajoči kamen', warn: true },
  kapnik:    { kind: 'solid', name: 'Kapnik', warn: true, trigger: true },
  netopirji: { kind: 'solid', name: 'Netopirji', trigger: true },
  gejzir:    { kind: 'solid', name: 'Gejzir', warn: true },
  valec:     { kind: 'chase', name: 'Valeči kamen', warn: true, trigger: true },
  sadez:     { kind: 'pickup', name: 'Sadež' },
  luknja:    { kind: 'mark', name: 'Luknja' },
  napis:     { kind: 'deco', name: 'Napis' },
};

/** Širina ovire v pikslih. */
export function widthOf(o) {
  switch (o.type) {
    case 'kamen': return o.size === 'l' ? OBS.rockL.w : OBS.rockS.w;
    case 'deblo': return OBS.log.w;
    case 'veja': return o.w || OBS.branch.w;
    case 'strop': return o.w || 160;
    case 'zelva': return OBS.turtle.w;
    case 'hlod': return o.span;
    case 'pada': return OBS.drop.w;
    case 'kapnik': return OBS.stal.w;
    case 'netopirji': return 0;
    case 'gejzir': return OBS.geyser.w;
    case 'valec': return 0;
    case 'sadez': return OBS.fruit.w;
    case 'luknja': return o.w;
    default: return 0;
  }
}

const cache = new WeakMap();
/** Pripravljen odsek: { P (profil), obs (urejene ovire), maxW } (predpomnjeno). */
export function prepare(sec) {
  let R = cache.get(sec);
  if (R) return R;
  const P = profile(sec);
  const obs = [...sec.obstacles].sort((a, b) => a.x - b.x || (a.type < b.type ? -1 : 1)).map((o, i) => {
    const w = widthOf(o);
    const xs = o.x * SUB;
    const gy = heightIn(P, segIndex(P, xs), xs) / SUB;
    const T = TYPES[o.type];
    if (!T) throw new Error('neznana ovira: ' + o.type);
    return { ...o, i, w, gy: Math.round(gy), kind: T.kind, X: xs, W: w * SUB, GY: Math.round(gy) * SUB };
  });
  const maxW = obs.reduce((a, o) => Math.max(a, o.w), 0);
  R = { P, obs, maxW };
  cache.set(sec, R);
  return R;
}

const mod = (a, n) => ((a % n) + n) % n;

/* ------------------------------------------------------------ časovni potek */

/** Želva: 0 = na površju, 1 = opozorilo (mehurčki), 2 = potopljena. */
export function turtleState(o, t) {
  const p = mod(t + (o.off | 0), o.period);
  const { dive, warn } = OBS.turtle;
  if (p >= o.period - dive) return 2;
  if (p >= o.period - dive - warn) return 1;
  return 0;
}
/** Hlod: levi rob v podenotah (premika se s tokom znotraj razpona vode, nato spet od začetka). */
export function logLeft(o, t) {
  const len = (o.len || OBS.floatLog.len) * SUB, span = o.span * SUB;
  return o.X + mod((o.off | 0) * SUB + t * o.flow, span + len) - len;
}
/** Padajoči kamen: { shadow, h } — h = višina dna kamna nad tlemi (podenote) ali −1, ko ga ni. */
export function dropState(o, t) {
  const { warn, fall, from } = OBS.drop;
  const p = mod(t + (o.off | 0), o.period);
  if (p >= warn) return p < warn + 10 ? -2 : -1;                 // −2 = drobci
  const f = p - (warn - fall);
  return f < 0 ? -1 : Math.floor(from * SUB * (fall - f) / fall);
}
export const dropShadow = (o, t) => mod(t + (o.off | 0), o.period) < OBS.drop.warn;
/** Kapnik: { 0 visi, 1 trese se, 2 pada, 3 razbit } in višina dna (podenote). */
const STAL = { st: 0, h: 0 };
export function stalState(o, t, tr, out = STAL) {
  const { shake, fall, from } = OBS.stal;
  const d = t - tr;
  if (tr < 0) { out.st = 0; out.h = from * SUB; }
  else if (d < shake) { out.st = 1; out.h = from * SUB; }
  else if (d < shake + fall) { out.st = 2; out.h = Math.floor(from * SUB * (shake + fall - d) / fall); }
  else { out.st = 3; out.h = 0; }
  return out;
}
/** Netopir k: x (podenote) in višina dna nad tlemi (podenote). */
export function batPos(o, t, tr, k, out) {
  const gap = (o.gap || 36) * SUB;
  out.x = o.X + k * gap - OBS.bats.speed * (t - tr);
  const tri = mod(t + k * 8, 24);
  out.h = ((o.h ?? 16) + ((tri < 12 ? tri : 24 - tri) >> 2)) * SUB;
  return out;
}
/** Gejzir: 0 nizek, 1 brbota (opozorilo), 2 visok. */
export function geyserState(o, t) {
  const { up, warn } = OBS.geyser;
  const p = mod(t + (o.off | 0), o.period);
  if (p >= o.period - up) return 2;
  if (p >= o.period - up - warn) return 1;
  return 0;
}

/* ------------------------------------------------------------ trki */
const B = new Int32Array(4 * 8);
function put(out, n, x0, x1, y0, y1) { out[n * 4] = x0; out[n * 4 + 1] = x1; out[n * 4 + 2] = y0; out[n * 4 + 3] = y1; return n + 1; }
/**
 * Hitboxi nevarne ovire v trenutku t (podenote, absolutna višina). Vrne število škatel; škatle v out
 * kot [x0, x1, y0, y1] zaporedno (out se ponovno uporabi — brez alokacij).
 */
export function boxes(o, t, tr, out = B) {
  const g = o.GY;
  switch (o.type) {
    case 'kamen': { const d = o.size === 'l' ? OBS.rockL : OBS.rockS; return put(out, 0, o.X, o.X + o.W, g, g + d.h * SUB); }
    case 'deblo': return put(out, 0, o.X, o.X + o.W, g, g + OBS.log.h * SUB);
    case 'veja': return put(out, 0, o.X, o.X + o.W, g + OBS.branch.y * SUB, g + (OBS.branch.y + OBS.branch.h) * SUB);
    case 'strop': return put(out, 0, o.X, o.X + o.W, g + OBS.ceiling.y * SUB, g + 400 * SUB);
    case 'pada': { const h = dropState(o, t); return h < 0 ? 0 : put(out, 0, o.X, o.X + o.W, g + h, g + h + OBS.drop.h * SUB); }
    case 'kapnik': {
      const st = stalState(o, t, tr);
      return st.st === 3 ? 0 : put(out, 0, o.X, o.X + o.W, g + st.h, g + st.h + OBS.stal.h * SUB);
    }
    case 'netopirji': {
      if (tr < 0) return 0;
      let n = 0;
      for (let k = 0; k < (o.n || 3); k++) {
        batPos(o, t, tr, k, P0);
        n = put(out, n, P0.x, P0.x + OBS.bats.w * SUB, g + P0.h, g + P0.h + OBS.bats.h * SUB);
      }
      return n;
    }
    case 'gejzir': {
      const st = geyserState(o, t);
      return put(out, 0, o.X, o.X + o.W, g, g + (st === 2 ? OBS.geyser.high : OBS.geyser.low) * SUB);
    }
    default: return 0;
  }
}
const P0 = { x: 0, h: 0 };

/** Ali se ovira sproži, ko je Kremen pri kx (podenote)? */
export function triggers(o, kx) {
  switch (o.type) {
    case 'kapnik': return kx >= o.X - (o.dist ?? OBS.stal.dist) * SUB;
    case 'netopirji': return kx >= o.X - OBS.bats.trigger * SUB;
    case 'valec': return kx >= o.X;
    default: return false;
  }
}

/** Platforma pod x (podenote) v trenutku t: vrne true, če nosi; out.flow = premik platforme na sličico. */
export function platformAt(o, t, x, out) {
  if (o.type === 'zelva') {
    if (x < o.X || x > o.X + o.W || turtleState(o, t) === 2) return false;
    out.flow = 0;
    return true;
  }
  if (o.type === 'hlod') {
    const l = logLeft(o, t), len = (o.len || OBS.floatLog.len) * SUB;
    if (x < l || x > l + len || x < o.X || x > o.X + o.W) return false;
    out.flow = o.flow;
    return true;
  }
  return false;
}

/** Desni rob (podenote), za katerim je ovira »premagana« (točke). */
export function passX(o) {
  if (o.type === 'netopirji') return o.X;
  if (o.type === 'valec') return o.X + (o.end - o.x) * SUB;
  return o.X + o.W;
}
/** Ali ovira prinaša točke ob premagovanju. */
export const scores = o => o.kind === 'solid' || o.kind === 'mark' || o.kind === 'chase';
