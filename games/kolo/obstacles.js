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
          'deco'     — napis ob poti, oblak pare
   2. del:
          'crack'    — razpoka v ledu / podirajoča se pečina nad vodo ali prepadom: nosi, dokler ne poči
                       (razpoka.warn sličic po tem, ko zapelješ nanjo)
          'lily'     — lokvanj: nosi, a se potopi, če na njem stojiš predolgo (nato spet priplava)
          'vine'     — liana: ujameš jo v skoku in se zaniješ (sim.js)
          'lift'     — gejzir, ki dvigne (višji in daljši let; sim.js)
          'wall'     — ledena stena: razbiješ jo le z zaletom (stopnja 5 vsaj ZALET.frames)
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
  /* 2. del */
  kepa:      { kind: 'solid', name: 'Snežna kepa', trigger: true },
  razpoka:   { kind: 'crack', name: 'Razpoka', warn: true },
  mamut:     { kind: 'solid', name: 'Mamut', warn: true },
  plaz:      { kind: 'chase', name: 'Snežni plaz', warn: true, trigger: true },
  lokvanj:   { kind: 'lily', name: 'Lokvanj', warn: true },
  zaba:      { kind: 'solid', name: 'Žaba', warn: true },
  liana:     { kind: 'vine', name: 'Liana' },
  dvig:      { kind: 'lift', name: 'Gejzir, ki dvigne', warn: true },
  para:      { kind: 'deco', name: 'Oblak pare' },
  ptero:     { kind: 'solid', name: 'Pterozaver', trigger: true },
  jajce:     { kind: 'solid', name: 'Jajce', warn: true, trigger: true },
  stena:     { kind: 'wall', name: 'Ledena stena' },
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
    case 'kepa': return OBS.kepa.r1 * 2;
    case 'razpoka': return o.w;
    case 'mamut': return o.w || OBS.mamut.w;
    case 'lokvanj': return OBS.lokvanj.w;
    case 'zaba': return OBS.zaba.w;
    case 'dvig': return OBS.geyser.w;
    case 'para': return o.w || 120;
    case 'jajce': return OBS.jajce.w;
    case 'stena': return OBS.stena.w;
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

/* ------------------------------------------------------------ 2. del: časovni potek */

/** Snežna kepa: levi rob (podenote) in polmer (podenote). Kotali se naprej (in raste) roll sličic po sprožitvi. */
export function kepaPos(o, t, tr, out) {
  const K = OBS.kepa;
  const d = tr < 0 ? 0 : Math.max(0, t - tr);
  out.x = o.X + K.speed * Math.min(d, K.roll);
  out.r = K.r0 * SUB + Math.floor((K.r1 - K.r0) * SUB * Math.min(d, K.grow) / K.grow);
  return out;
}
/** Razpoka / podor: 0 cela, 1 poka (opozorilo), 2 odprta. */
export function crackState(o, t, tr) {
  if (tr < 0) return 0;
  return t - tr < (o.warn ?? OBS.razpoka.warn) ? 1 : 2;
}
/** Lokvanj: 0 na površju, 1 se potaplja (opozorilo), 2 pod vodo, 3 spet zgoraj (sprožilec se ponastavi). */
export function lilyState(o, t, tr) {
  if (tr < 0) return 0;
  const { hold, warn, down } = OBS.lokvanj, d = t - tr;
  if (d < hold - warn) return 0;
  if (d < hold) return 1;
  if (d < hold + down) return 2;
  return 3;
}
/** Mamut: 0 ga ni, 1 prihaja (opozorilo), 2 stopa na pot (stena), 3 nad potjo (trebuh = nizek strop), 4 odhaja (stena). */
export function mamutState(o, t) {
  const M = OBS.mamut, L = M.warn + M.enter + M.over + M.leave;
  const p = mod(t + (o.off | 0), o.period), a = o.period - L;
  if (p < a) return 0;
  if (p < a + M.warn) return 1;
  if (p < a + M.warn + M.enter) return 2;
  if (p < a + M.warn + M.enter + M.over) return 3;
  return 4;
}
/** Žaba: 0 sedi ob poti, 1 se pripravlja (opozorilo), 2 skače čez pot (višina v out.h, podenote). */
export function zabaState(o, t, out) {
  const Z = OBS.zaba, p = mod(t + (o.off | 0), o.period), s = o.period - Z.hop;
  out.h = 0;
  if (p < s - Z.warn) return 0;
  if (p < s) return 1;
  const d = p - s;
  out.h = Math.floor(4 * Z.height * SUB * d * (Z.hop - d) / (Z.hop * Z.hop));
  return 2;
}
/** Pterozaver k: x (podenote) in višina dna nad tlemi (podenote) — prileti z višine in se spusti na o.h. */
export function pteroPos(o, t, tr, k, out) {
  const P = OBS.ptero, d = t - tr;
  out.x = o.X + k * (o.gap || 48) * SUB - P.speed * d;
  out.h = ((o.h ?? 2) + Math.max(0, P.swoop - d)) * SUB;
  return out;
}
/** Jajce (Grabež ga vrže z vrha): −1 ga ni, −2 senca (opozorilo), ≥ 0 višina dna nad tlemi (podenote; 0 = leži). */
export function jajceState(o, t, tr) {
  if (tr < 0) return -1;
  const J = OBS.jajce, d = t - tr;
  if (d < J.warn - J.fall) return -2;
  if (d < J.warn) return Math.floor(J.from * SUB * (J.warn - d) / J.fall);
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
    case 'strop': return put(out, 0, o.X, o.X + o.W, g + (o.y ?? OBS.ceiling.y) * SUB, g + 400 * SUB);
    case 'kepa': { kepaPos(o, t, tr, K0); return put(out, 0, K0.x, K0.x + 2 * K0.r, g, g + 2 * K0.r); }
    case 'mamut': {
      const st = mamutState(o, t), M = OBS.mamut;
      if (st === 2 || st === 4) return put(out, 0, o.X, o.X + o.W, g, g + M.top * SUB);
      if (st === 3) return put(out, 0, o.X, o.X + o.W, g + M.belly * SUB, g + M.top * SUB);
      return 0;
    }
    case 'zaba': {
      if (zabaState(o, t, K0) !== 2) return 0;
      return put(out, 0, o.X, o.X + o.W, g + K0.h, g + K0.h + OBS.zaba.h * SUB);
    }
    case 'ptero': {
      if (tr < 0) return 0;
      let n = 0;
      for (let k = 0; k < (o.n || 1); k++) {
        pteroPos(o, t, tr, k, P0);
        n = put(out, n, P0.x, P0.x + OBS.ptero.w * SUB, g + P0.h, g + P0.h + OBS.ptero.h * SUB);
      }
      return n;
    }
    case 'jajce': {
      const h = jajceState(o, t, tr);
      return h < 0 ? 0 : put(out, 0, o.X, o.X + o.W, g + h, g + h + OBS.jajce.h * SUB);
    }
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
const K0 = { x: 0, r: 0, h: 0 };

/** Ali se ovira sproži, ko je Kremen pri kx (podenote)? (razpoko in lokvanj sproži sim.js, ko zapelješ nanju) */
export function triggers(o, kx) {
  switch (o.type) {
    case 'kapnik': return kx >= o.X - (o.dist ?? OBS.stal.dist) * SUB;
    case 'netopirji': return kx >= o.X - OBS.bats.trigger * SUB;
    case 'valec': case 'plaz': return kx >= o.X;
    case 'kepa': return kx >= o.X - (o.dist ?? OBS.kepa.trigger) * SUB;
    case 'ptero': return kx >= o.X - (o.dist ?? OBS.ptero.trigger) * SUB;
    case 'jajce': return kx >= o.X - (o.dist ?? OBS.jajce.dist) * SUB;
    default: return false;
  }
}

/**
 * Platforma pod x (podenote) v trenutku t: vrne true, če nosi; out.flow = premik platforme na sličico.
 * tr = sličica sprožitve (razpoka, lokvanj).
 */
export function platformAt(o, t, x, out, tr = -1) {
  if (o.type === 'razpoka' || o.type === 'lokvanj') {
    if (x < o.X || x > o.X + o.W) return false;
    const st = o.type === 'razpoka' ? crackState(o, t, tr) : lilyState(o, t, tr);
    if (st === 2) return false;
    out.flow = 0;
    return true;
  }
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
  if (o.type === 'netopirji' || o.type === 'ptero') return o.X;
  if (o.type === 'valec' || o.type === 'plaz') return o.X + (o.end - o.x) * SUB;
  if (o.type === 'kepa') return o.X + OBS.kepa.speed * OBS.kepa.roll + o.W;
  return o.X + o.W;
}
/** Ali ovira prinaša točke ob premagovanju. */
export const scores = o => o.kind === 'solid' || o.kind === 'mark' || o.kind === 'chase' || o.kind === 'wall';

/* ------------------------------------------------------------ liana (cela števila: sinus v 1024-inah po stopinjah) */
export const SIN = Int32Array.from({ length: 91 }, (_, d) => Math.round(Math.sin(d * Math.PI / 180) * 1024));
export const sinD = d => (d >= 0 ? SIN[Math.min(90, d)] : -SIN[Math.min(90, -d)]);
export const cosD = d => SIN[90 - Math.min(90, Math.abs(d))];
/** Kot (stopinje), pri katerem je vodoravni odmik vrvi dolžine R (podenote) enak dx (podenote). */
export function angleFor(dx, R) {
  const a = Math.abs(dx);
  let d = 0;
  while (d < 90 && Math.floor(R * SIN[d] / 1024) < a) d++;
  return dx < 0 ? -d : d;
}
