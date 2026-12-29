/* =====================================================================
   POT V SVETIŠČE — bot (za teste rešljivosti in ?demo=1).
   Pozna prihodnost iz simulacije: z iskanjem v globino (DFS) čez »makro« poteze (ena tipkovna kombinacija,
   držana `macro` sličic) poišče zaporedje, ki preživi `depth` makrov oz. pripelje do konca, izvede
   polovico in znova načrtuje. Vrstni red potez: proti cilju, proti cilju + skok, stoj, skok, počep, nazaj …
   ===================================================================== */
import { IN, clone } from './trials/common.js';
import { TRIALS } from './trials/index.js';

function actions(mod, s) {
  const tx = mod.target ? mod.target(s) : 1e9;
  const F = tx >= s.hero.x ? IN.R : IN.L, Bk = F === IN.R ? IN.L : IN.R;
  // v zraku smer in počep ne štejeta (fiksna parabola) — šteje le skok ob pristanku
  if (s.hero.hang) return [F | IN.U, F];                 // na vrvi: skoči naprej, čim je varno
  if (s.hero.vy < -1.2 && s.hero.air) return [F];        // vzpon: pritisk skoka do pristanka že poteče
  if (s.hero.air) return [F, F | IN.U];
  if (Math.abs(tx - s.hero.x) < 3) return [0, IN.U, IN.D, IN.R, IN.L, IN.R | IN.U, IN.L | IN.U];
  return [F, F | IN.U, 0, IN.U, IN.D, Bk, Bk | IN.U];
}

/** Maska za i-ti korak makra a (ob začetku makra s skokom spusti že držano tipko U, da je pritisk nov). */
const maskFor = (a, i, s) => (i === 0 && (a & IN.U) && s.hero.prevU ? a & ~IN.U : a);

/** Poišči zaporedje makro potez. Vrne { path, done } ali null (ni preživetja). */
export function search(mod, s0, { macro = 6, depth = 16, budget = 4000 } = {}) {
  let nodes = 0, best = null, bestD = -1;
  const seen = [];          // po globini (= času) in s.k: stanja, ki so že bila razširjena (različen vrstni red potez → isto stanje)
  const rec = (s, d, path) => {
    if (s.status === 'done') return { path, done: true };
    if (s.status === 'fail') return null;
    const h = s.hero;
    // ključ v enem številu (49 bitov): x, y, vy, zastavice, plezanje, zaloga skoka
    const key = ((((Math.round(h.x * 10) * 16384 + Math.round(h.y * 10) + 5000) * 2048 + Math.round(h.vy * 100) + 600) * 8
      + (h.air ? 4 : 0) + (h.duck ? 2 : 0) + (h.prevU ? 1 : 0)) * 16 + h.climb) * 8 + h.jbuf;
    const set = seen[d * 32 + (s.k ?? -1) + 1] ||= new Set();
    if (set.has(key)) return null;
    set.add(key);
    if (d >= depth) {
      // obzorje: list v zraku velja le, če Iskalec varno pristane
      if (s.hero.air) {
        const c = clone(s);
        for (let i = 0; i < 90 && c.hero.air && c.status === 'play'; i++) mod.step(c, 0);
        if (c.status === 'fail') return null;
      }
      return { path, done: false };
    }
    if (++nodes > budget) return null;
    if (d > bestD) { bestD = d; best = path; }
    for (const a of actions(mod, s)) {
      const c = clone(s);
      for (let i = 0; i < macro && c.status === 'play'; i++) mod.step(c, maskFor(a, i, c));
      const r = rec(c, d + 1, path.concat(a));
      if (r) return r;
    }
    return null;
  };
  return rec(clone(s0), 0, []) || (best && best.length ? { path: best, done: false, stuck: true } : null);
}

/**
 * Bot za eno preizkušnjo: vrne funkcijo next(state) → maska za naslednji korak.
 * Ob nerešljivem stanju naredi, kar lahko (najdaljše preživetje).
 */
export function trialBot(mod, opts = {}) {
  const queue = [];
  const macro = opts.macro || 6;
  return s => {
    if (!queue.length) {
      const r = search(mod, s, { ...opts, macro });
      const path = r ? r.path : [0];
      const take = r && r.done ? path.length : Math.max(1, Math.ceil(path.length / 2));
      for (const a of path.slice(0, take)) for (let i = 0; i < macro; i++) queue.push([a, i]);
      if (!queue.length) queue.push([0, 0]);
    }
    const [a, i] = queue.shift();
    return maskFor(a, i, s);
  };
}

/** Igraj preizkušnjo z botom do konca. Vrne { status, t, reason, inputs }. */
export function playTrial(mod, s, opts = {}) {
  const next = trialBot(mod, opts);
  const inputs = [];
  while (s.status === 'play') {
    const m = next(s);
    inputs.push(m);
    mod.step(s, m);
  }
  return { status: s.status, t: s.t, reason: s.reason, inputs };
}

/** Nastavitve bota za ponovne poskuse (test rešljivosti: preizkušnja je rešljiva, če jo reši katerakoli). */
export const CONFIGS = [
  { macro: 6, depth: 16, budget: 4000 },
  { macro: 4, depth: 22, budget: 6000 },
  { macro: 8, depth: 14, budget: 6000 },
  { macro: 5, depth: 24, budget: 12000 },
];

/** Reši preizkušnjo (init → konec) s katero koli nastavitvijo. Vrne { status, t, inputs, config } zadnjega poskusa. */
export function solve(mod, initOpts, configs = CONFIGS) {
  let r = null;
  for (const cfg of configs) {
    r = playTrial(mod, mod.init(initOpts()), cfg);
    r.config = cfg;
    if (r.status === 'done') return r;
  }
  return r;
}

/** Bot za cel tek (runStep): vrne next(run) → maska. */
export function runBot(opts = {}) {
  let cur = null, key = '';
  return r => {
    if (r.phase !== 'play') { cur = null; return 0; }
    const k = r.round + ':' + r.ti + ':' + r.attempt;
    if (!cur || k !== key) { key = k; cur = trialBot(TRIALS[r.ti], opts); }
    return cur(r.trial);
  };
}
