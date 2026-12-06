/* =====================================================================
   KAMNITO KOLO — bot (testi poštenosti, kalibracija težavnosti, ?demo=1).
   Iskanje naprej po stopnji hitrosti in trenutku skoka: plan je zaporedje »kosov« po CHUNK sličic;
   vsak kos je ena od akcij: vozi, plin, zavora, sklon ali skok v sličici j kosa (j = 0, 2, 4, 6).
   Globinsko iskanje (DFS) na kopijah stanja (simClone) do obzorja `depth` kosov; prvo preživelo zaporedje
   (urejeno po želeni stopnji hitrosti) se izvede do polovice, nato bot načrtuje znova.
   Rezanje: v zraku je smiselna le ena akcija (hitrosti med skokom ne spremeniš), enaka stanja se ne
   preiskujejo dvakrat. Ko obzorja ne doseže v proračunu, izvede najglobljo najdeno pot.
   ===================================================================== */
import { simClone, simStep, IN } from './sim.js';

export const CHUNK = 8, DEPTH = 40;

const ACTIONS = (() => {
  const a = [];
  const fill = m => Array(CHUNK).fill(m);
  a.push({ id: 'vozi', m: fill(0) });
  a.push({ id: 'plin', m: fill(IN.FAST) });
  a.push({ id: 'zavora', m: fill(IN.SLOW) });
  a.push({ id: 'sklon', m: fill(IN.DUCK) });
  for (let j = 0; j < CHUNK; j += 2) { const m = fill(0); m[j] = IN.JUMP; a.push({ id: 'skok' + j, m, jump: true }); }
  // skok med sklonom (izpust tipke ↓ in skok takoj nato)
  return a;
})();
const A = Object.fromEntries(ACTIONS.map(x => [x.id, x]));
const JUMPS = ACTIONS.filter(a => a.jump);

const alive = s => s.phase === 'ride' || s.phase === 'boss' || s.phase === 'intro';
const done = s => s.phase === 'tally' || s.over;
const keyOf = s => { const k = s.k; return `${k.x},${k.y},${k.v},${k.gear},${k.air},${k.jt},${k.duck},${k.duckT % 40},${Math.min(k.gf, 8)},${k.buf},${s.t},${k.brk},${Math.min(k.g5, 61)},${k.sw},${k.swt}`; };

/**
 * @param {{ gear?: number, budget?: number, depth?: number }} o — gear: želena stopnja (privzeto 4)
 */
export function makeBot(o = {}) {
  const pref = o.gear ?? 4, budget = o.budget ?? 60000, depth = o.depth ?? DEPTH;
  let queue = [];
  let nodes = 0, best = null, bestD = -1, seen = null;

  /** Želena stopnja: pred ledeno steno (zalet) 5, sicer pref. */
  function want(s) {
    const b = s.boss;
    if (b && b.kind === 'mrazoklun' && (b.st === 'call' || b.st === 'wall')) return 5;
    const obs = s.R.obs, kx = s.k.x;
    for (let j = s.oi; j < obs.length; j++) {
      const o = obs[j];
      if (o.X > kx + 760 * 64) break;
      if (o.kind === 'wall' && s.trig[j] < 0 && o.X > kx) return 5;
    }
    return pref;
  }

  function order(s) {
    const k = s.k, pref = want(s);
    if (k.air && (k.jt < k.jf - 14 || k.sw >= 0)) return [A.vozi];
    const list = [];
    if (k.duck) list.push(A.sklon);
    if (k.gear < pref) list.push(A.plin, A.vozi); else if (k.gear > pref) list.push(A.zavora, A.vozi); else list.push(A.vozi);
    if (!k.duck) list.push(...JUMPS);
    for (const a of [A.plin, A.vozi, A.zavora, A.sklon]) if (!list.includes(a)) list.push(a);
    if (k.duck) list.push(...JUMPS);
    return list;
  }

  function run(s, act) {
    const c = simClone(s);
    for (let i = 0; i < CHUNK; i++) {
      simStep(c, act.m[i]);
      if (!alive(c)) break;
    }
    return c;
  }

  function dfs(s, d, path) {
    if (d > bestD) { bestD = d; best = path.slice(); }
    if (d >= depth || done(s)) return path.slice();
    for (const act of order(s)) {
      if (nodes++ > budget) return null;
      const c = run(s, act);
      if (c.phase === 'fall' || (c.over && !c.won)) continue;
      const key = keyOf(c);
      if (seen.has(key)) continue;
      seen.add(key);
      path.push(act);
      const r = dfs(c, d + 1, path);
      path.pop();
      if (r) return r;
      if (nodes > budget) return null;
    }
    return null;
  }

  function plan(s) {
    nodes = 0; best = null; bestD = -1; seen = new Set();
    const p = dfs(s, 0, []) || best || [A.vozi];
    const take = p.length >= depth ? 6 : Math.max(1, p.length);
    queue = [];
    for (const act of p.slice(0, take)) queue.push(...act.m);
    if (!queue.length) queue = A.vozi.m.slice();
  }

  const bot = s => {
    if (s.phase === 'intro' || s.phase === 'fall' || s.phase === 'tally' || s.over) { queue = []; return 0; }
    if (!queue.length) plan(s);
    return queue.shift();
  };
  bot.reset = () => { queue = []; };
  return bot;
}

/** Odigraj tek z botom; vrne { s, inputs }. */
export function botRun(simInit, opts, botOpts = {}, max = 60 * 60 * 20) {
  const s = simInit(opts), bot = makeBot(botOpts), inputs = [];
  for (let f = 0; f < max && !s.over; f++) { const m = bot(s); inputs.push(m); simStep(s, m); }
  return { s, inputs };
}
