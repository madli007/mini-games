/* =====================================================================
   HERODLE — dvoboj (prompt 15), čista logika brez DOM-a in omrežja.

   Stanje igre G (vodi ga host):
     { gid, v, cfg, phase: 'count'|'play'|'reveal'|'over', round, seed, used[], startAt, endsAt,
       roster: [{ id, nickname, avatar, equipped, from, left }], prog: { id → napredek runde },
       hist: [{ round, heroId, r: { id → { g, s, ms, p } } }], tok: { id → žetoni poskusov } }
   prog: { results: ['gyrrgyg', …] (samo barve), solved, gaveUp, lost, guesses, ms }
   publicState(G) je edino, kar host pošlje vsem: brez tok in brez lika trenutne runde (samo seed).
   ===================================================================== */
import { rng, hashString } from '../../../shared/util.js';
import { poolHeroes, poolLabel, compare, cmpOpts, attrsFor, hintLimit, EMOJI_COUNT, DOSSIER_COUNT, POOL_IDS } from '../logic.js';

export const DUEL_MODES = [
  { id: 'klasika', label: 'Klasika', icon: '🧩' },
  { id: 'emoji', label: 'Emoji', icon: '😶‍🌫️' },
  { id: 'dosje', label: 'Dosje', icon: '🗂️' },
];
export const ROUNDS = [3, 5, 7];
export const LIMITS = [60, 90, 120, 0];          // sekunde; 0 = brez omejitve
export const DEF_CFG = Object.freeze({ mode: 'klasika', pool: 'klasika', rounds: 5, limit: 90 });
export const MAX_PLAYERS = 10;
export const COUNT_MS = 3000;
export const REVEAL_MS = 8000;
export const LATE_MS = 800;                      // poskusi, ki so ob izteku še na poti
export const POINTS = [10, 7, 5];
export const POINTS_REST = 3;
export const XP_PLAY = 20, XP_WIN = 40;
export const ACH_MIN_PLAYERS = 4;
const USED_MAX = 60;

/** Nastavitve iz omrežja ali shrambe → veljavne nastavitve. */
export function sanitizeCfg(c) {
  const x = c || {};
  return {
    mode: DUEL_MODES.some(m => m.id === x.mode) ? x.mode : DEF_CFG.mode,
    pool: POOL_IDS.includes(x.pool) ? x.pool : DEF_CFG.pool,
    rounds: ROUNDS.includes(+x.rounds) ? +x.rounds : DEF_CFG.rounds,
    limit: LIMITS.includes(x.limit) ? x.limit : DEF_CFG.limit,
  };
}
export const modeOf = cfg => DUEL_MODES.find(m => m.id === cfg.mode) || DUEL_MODES[0];
export const limitText = l => (l ? `${l} s` : 'brez omejitve');
export const cfgText = c => `${modeOf(c).icon} ${modeOf(c).label} · ${poolLabel(c.pool)} · ${c.rounds} ${c.rounds === 3 ? 'runde' : 'rund'} · ${limitText(c.limit)}`;

/* ---------------------------------------------------------------- lik runde */

/**
 * Lik runde iz seeda: isti seed + isti porabljeni liki = isti lik pri vseh.
 * @param {any[]} pool liki bazena (vrstni red ni pomemben)
 * @param {string} seed seed runde
 * @param {string[]} used liki prejšnjih rund
 */
export function pickDuelHero(pool, seed, used = []) {
  const u = new Set(used);
  const sorted = pool.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  const free = sorted.filter(h => !u.has(h.id));
  return rng('herodle-dvoboj:' + seed).pick(free.length ? free : sorted);
}
export const duelPool = (cfg, heroes) => poolHeroes(cfg.pool, heroes);
export const heroOfRound = (G, heroes) => pickDuelHero(duelPool(G.cfg, heroes), G.seed, G.used);

/* ---------------------------------------------------------------- žetoni poskusov */

const shift = (seed, pid, n) => hashString(`${seed}:${pid}`) % n;
const ordered = heroes => heroes.map(h => h.id).sort();
/** Id-ji poskusov → žetoni (premaknjeni indeksi). Host jih hrani za osvežitev; v kanalu ni berljivih id-jev. */
export function maskTries(ids, seed, pid, heroes) {
  const o = ordered(heroes), s = shift(seed, pid, o.length);
  return ids.map(id => (o.indexOf(id) + s) % o.length);
}
/** Žetoni → id-ji ali null, če je kateri neveljaven. */
export function unmaskTries(tok, seed, pid, heroes) {
  if (!Array.isArray(tok) || tok.length > heroes.length) return null;
  const o = ordered(heroes), n = o.length, s = shift(seed, pid, n);
  if (!tok.every(t => Number.isInteger(t) && t >= 0 && t < n)) return null;
  return tok.map(t => o[(t - s + n) % n]);
}

/* ---------------------------------------------------------------- poskusi */

/**
 * Oceni poskuse proti liku runde (enako pri igralcu in hostu).
 * @returns {{results:string[], solved:boolean, lost:boolean}|null} null = neveljavno zaporedje
 */
export function evalTries(cfg, hero, ids, byId) {
  if (new Set(ids).size !== ids.length) return null;
  const at = ids.indexOf(hero.id);
  if (at >= 0 && at !== ids.length - 1) return null;            // po rešitvi ni več poskusov
  const solved = at >= 0;
  const max = hintLimit(cfg.mode);
  if (max != null && ids.length > max) return null;
  const attrs = attrsFor(cfg.pool);
  const results = [];
  for (const id of ids) {
    const g = byId.get(id);
    if (!g) return null;
    if (cfg.mode === 'klasika') { const r = compare(g, hero, cmpOpts(cfg.pool)); results.push(attrs.map(a => r[a.key]).join('')); }
    else results.push(id === hero.id ? 'g' : 'r');
  }
  return { results, solved, lost: !solved && max != null && ids.length >= max };
}
/** Število odprtih namigov (Emoji, Dosje). */
export function openHints(cfg, p) {
  const n = cfg.mode === 'dosje' ? DOSSIER_COUNT : EMOJI_COUNT;
  const wrong = (p?.guesses | 0) - (p?.solved ? 1 : 0);
  return Math.min(n, wrong + 1);
}
export const isFinished = p => !!(p && (p.solved || p.gaveUp || p.lost));
const emptyProg = () => ({ results: [], solved: false, gaveUp: false, lost: false, guesses: 0, ms: 0 });

/* ---------------------------------------------------------------- potek igre (host) */

const rosterOf = (p, from = 1) => ({ id: p.id, nickname: p.nickname, avatar: p.avatar, equipped: p.equipped || {}, from, left: false });

export function newGame({ gid, cfg, players, seed, now, v = 0, used = [] }) {
  const G = { gid, v: v + 1, cfg: sanitizeCfg(cfg), roster: players.slice(0, MAX_PLAYERS).map(p => rosterOf(p)), used: used.slice(-USED_MAX), hist: [] };
  return beginRound(G, 1, seed, now);
}
function beginRound(G, round, seed, now) {
  return Object.assign(G, { round, seed, phase: 'count', startAt: null, endsAt: now + COUNT_MS, prog: {}, tok: {} });
}
/** Igralci, ki igrajo rundo (pridruženi med igro začnejo v naslednji). */
export const inRound = (G, round = G.round) => G.roster.filter(p => p.from <= round);

/** Nov ali vrnjen igralec. Vrne true, če se je stanje spremenilo. */
export function addPlayer(G, p) {
  const old = G.roster.find(x => x.id === p.id);
  if (old) {
    const changed = old.left;
    Object.assign(old, { nickname: p.nickname, avatar: p.avatar, equipped: p.equipped || {}, left: false });
    return changed;
  }
  if (G.phase === 'over' || G.roster.length >= MAX_PLAYERS) return false;
  const from = G.phase === 'count' ? G.round : G.round + 1;
  if (from > G.cfg.rounds) return false;
  G.roster.push(rosterOf(p, from));
  return true;
}
export function setLeft(G, id, left = true) {
  const p = G.roster.find(x => x.id === id);
  if (!p || p.left === left) return false;
  p.left = left;
  return true;
}

/**
 * Host sprejme napredek igralca. Barve izračuna sam iz žetonov — sporočenim ne verjame.
 * @param {any} G
 * @param {string} from
 * @param {{gid:string, round:number, t:number[], gaveUp?:boolean, ms:number}} m
 * @returns {boolean} ali se je stanje spremenilo
 */
export function applyProg(G, from, m, now, heroes, byId) {
  if (G.phase !== 'play' || m?.gid !== G.gid || m.round !== G.round) return false;
  if (!inRound(G).some(p => p.id === from)) return false;
  const prev = G.prog[from] || emptyProg();
  if (isFinished(prev)) return false;
  const pool = duelPool(G.cfg, heroes);
  const ids = unmaskTries(m.t, G.seed, from, pool);
  if (!ids || ids.length < prev.guesses || (ids.length === prev.guesses && !m.gaveUp)) return false;
  const e = evalTries(G.cfg, heroOfRound(G, heroes), ids, byId);
  if (!e) return false;
  const elapsed = Math.max(0, now - G.startAt);
  const ms = Math.round(Math.max(prev.ms, Math.min(Number.isFinite(+m.ms) ? +m.ms : elapsed, elapsed)));
  G.prog[from] = { results: e.results, solved: e.solved, gaveUp: !!m.gaveUp && !e.solved && !e.lost, lost: e.lost, guesses: ids.length, ms };
  G.tok[from] = m.t.slice();
  return true;
}

/** Ali je runda končana: vsi prisotni igralci runde so uganili, obupali ali izgubili. */
export const allDone = G => inRound(G).every(p => p.left || isFinished(G.prog[p.id]));

/**
 * Točke runde: manj poskusov, nato čas; popolnoma enaka dobita enako.
 * @param {Object<string,{solved:boolean, guesses:number, ms:number}>} prog
 * @returns {Object<string, number>}
 */
export function roundPoints(prog) {
  const out = {};
  const ok = [];
  for (const [id, p] of Object.entries(prog)) { if (p.solved) ok.push({ id, ...p }); else out[id] = 0; }
  const better = (a, b) => a.guesses - b.guesses || a.ms - b.ms;
  for (const p of ok) out[p.id] = POINTS[ok.filter(q => better(q, p) < 0).length] ?? POINTS_REST;
  return out;
}

export function endRound(G, now, heroes, revealMs = REVEAL_MS) {
  if (G.phase !== 'play') return G;
  const prog = Object.fromEntries(inRound(G).map(p => [p.id, G.prog[p.id] || emptyProg()]));
  const pts = roundPoints(prog);
  const heroId = heroOfRound(G, heroes).id;
  G.hist.push({ round: G.round, heroId, r: Object.fromEntries(Object.entries(prog).map(([id, p]) => [id, { g: p.guesses, s: p.solved ? 1 : 0, ms: p.ms, p: pts[id] }])) });
  G.used = [...G.used, heroId].slice(-USED_MAX);
  return Object.assign(G, { phase: 'reveal', endsAt: now + revealMs });
}
/** Po razkritju: naslednja runda ali konec. */
export function advance(G, now, seed) {
  if (G.phase !== 'reveal') return G;
  if (G.round >= G.cfg.rounds) return Object.assign(G, { phase: 'over', endsAt: null });
  return beginRound(G, G.round + 1, seed, now);
}
/**
 * Časovni korak hosta. Vrne true ob prehodu faze.
 * @param {{seed:()=>string, heroes:any[], revealMs?:number, limitMs?:number}} o limitMs: povozi omejitev (?fast=1)
 */
export function step(G, now, { seed, heroes, revealMs = REVEAL_MS, limitMs = null }) {
  if (G.phase === 'count' && now >= G.endsAt) {
    const lim = G.cfg.limit ? (limitMs ?? G.cfg.limit * 1000) : 0;
    Object.assign(G, { phase: 'play', startAt: now, endsAt: lim ? now + lim : null });
    return true;
  }
  if (G.phase === 'play' && (allDone(G) || (G.endsAt != null && now >= G.endsAt + LATE_MS))) { endRound(G, now, heroes, revealMs); return true; }
  // brez prisotnih igralcev igra počaka, da se kdo vrne
  if (G.phase === 'reveal' && now >= G.endsAt && G.roster.some(p => !p.left)) { advance(G, now, seed()); return true; }
  return false;
}

/* ---------------------------------------------------------------- stanje za odjemalce */

/** Edino stanje, ki ga host pošlje vsem (preostali čas namesto ure hosta; brez žetonov poskusov in lika runde). */
export function publicState(G, now) {
  return {
    gid: G.gid, v: G.v, cfg: G.cfg, phase: G.phase, round: G.round, seed: G.seed, used: G.used, hist: G.hist, roster: G.roster,
    prog: Object.fromEntries(Object.entries(G.prog).map(([id, p]) => [id, { results: p.results, solved: p.solved, gaveUp: p.gaveUp, lost: p.lost, guesses: p.guesses, ms: p.ms }])),
    left: G.endsAt == null ? null : Math.max(0, G.endsAt - now),
    el: G.startAt == null ? null : Math.max(0, now - G.startAt),
  };
}
/** Prejeto stanje → lokalno stanje (ure v lokalnem času). prev: prejšnje lokalno stanje (žetoni iste runde ostanejo). */
export function adoptState(p, now, prev = null) {
  const { left, el, ...rest } = p;
  const same = prev && prev.gid === p.gid && prev.round === p.round;
  return { ...rest, endsAt: left == null ? null : now + left, startAt: el == null ? null : now - el, tok: same ? prev.tok : {} };
}
/** Ali je prejeto stanje novejše od lokalnega. */
export const isNewer = (p, G) => !G || p.gid !== G.gid || p.v > G.v;

/* ---------------------------------------------------------------- lestvica in nagrade */

/** Vmesna ali končna lestvica: točke, rešene runde, manj poskusov v rešenih, krajši čas. Enaki delijo mesto. */
export function standings(G) {
  const rows = G.roster.map(p => {
    const rs = G.hist.map(h => h.r[p.id]).filter(Boolean);
    const ok = rs.filter(r => r.s);
    const sum = (l, k) => l.reduce((a, r) => a + r[k], 0);
    return { id: p.id, player: p, pts: sum(rs, 'p'), solved: ok.length, guesses: sum(ok, 'g'), ms: sum(ok, 'ms'), played: rs.length };
  });
  const cmp = (a, b) => b.pts - a.pts || b.solved - a.solved || a.guesses - b.guesses || a.ms - b.ms;
  rows.sort((a, b) => cmp(a, b) || (a.id < b.id ? -1 : 1));
  rows.forEach(r => { r.rank = 1 + rows.filter(q => cmp(q, r) < 0).length; });
  return rows;
}
/** Igralci, ki so odigrali vsaj eno rundo. */
export const participants = G => standings(G).filter(r => r.played > 0);
/** Zmaga: 1. mesto med vsaj dvema, z vsaj eno točko. */
export function isWinner(G, id) {
  const l = participants(G), me = l.find(r => r.id === id);
  return !!me && l.length >= 2 && me.rank === 1 && me.pts > 0;
}

/**
 * Nagrade ob koncu: [{ key, icon, title, ids, text }] (več id-jev = delijo si jo).
 * Jasnovidec: nerešena runda šteje kot najslabši poskus runde + 1 (da predaja v 1. poskusu ne zmaga); samo kdor je igral vse runde.
 */
export function awards(G) {
  const out = [];
  const ids = participants(G).map(r => r.id);
  const best = (key, icon, title, vals, dir, text) => {
    const l = vals.filter(x => x.v != null);
    if (!l.length) return;
    const b = Math[dir](...l.map(x => x.v));
    out.push({ key, icon, title, ids: l.filter(x => x.v === b).map(x => x.id), text: text(b) });
  };
  const rounds = G.hist;
  const solvedOf = id => rounds.filter(h => h.r[id]?.s).length;
  best('jasnovidec', '🔮', 'Jasnovidec', ids.map(id => ({
    id,
    v: rounds.every(h => h.r[id]) && solvedOf(id)
      ? rounds.reduce((a, h) => a + (h.r[id].s ? h.r[id].g : Math.max(...Object.values(h.r).map(x => x.g)) + 1), 0) : null,
  })), 'min', () => 'najmanj poskusov skupaj');
  best('strela', '⚡', 'Strela', ids.map(id => { const t = rounds.filter(h => h.r[id]?.s).map(h => h.r[id].ms); return { id, v: t.length ? Math.min(...t) : null }; }),
    'min', v => `najhitrejša rešitev: ${fmtSec(v)}`);
  best('detektiv', '🕵️', 'Detektiv', ids.map(id => ({ id, v: solvedOf(id) || null })), 'max', v => `rešenih rund: ${v}`);
  best('smolar', '🍀', 'Smolar', ids.map(id => { const g = Math.max(0, ...rounds.map(h => h.r[id]?.g || 0)); return { id, v: g >= 2 ? g : null }; }),
    'max', v => `poskusov v eni rundi: ${v}`);
  return out;
}
export const fmtSec = ms => `${(Math.max(0, ms) / 1000).toFixed(1).replace('.', ',')} s`;
