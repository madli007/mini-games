import { gameAch } from '../../shared/achievements.js';
/* =====================================================================
   MOTORIST — rules.js: kazen, medalje, odklepanje, XP, dosežki. Čista logika (testi: tests/motorist.js).
   ===================================================================== */
export const PENALTY_MS = 5000;             // na napako (padec)
export const UNLOCK_NEED = 4;               // sklop N: bron na toliko progah sklopa N−1
export const MEDALS = ['none', 'bronze', 'silver', 'gold'];
export const MEDAL_NAME = { none: 'Končano', bronze: 'Bron', silver: 'Srebro', gold: 'Zlato' };
export const MEDAL_ICON = { none: '🏁', bronze: '🥉', silver: '🥈', gold: '🥇' };
export const SILVER_FAULTS = 2;

/** Rezultat za lestvico (ms). */
export const scoreOf = (timeMs, faults) => Math.round(timeMs) + faults * PENALTY_MS;

/** Medalja: zlato 0 napak, srebro ≤ 2, bron le čas. */
export function medalFor(track, timeMs, faults) {
  const m = track.medals;
  if (faults === 0 && timeMs <= m.gold) return 'gold';
  if (faults <= SILVER_FAULTS && timeMs <= m.silver) return 'silver';
  if (timeMs <= m.bronze) return 'bronze';
  return 'none';
}
export const medalRank = m => Math.max(0, MEDALS.indexOf(m));

/** Časi medalj iz časa bota (dev). Edini vir za orodje in (kasneje) urejevalnik. */
export function medalsFromDev(devMs) {
  const r = k => Math.ceil(devMs * k / 100) * 100;
  return { gold: r(1.2), silver: r(1.6), bronze: r(2.4) };
}

/** Sklop, od katerega je odvisen odklep (after v index.json, sicer prejšnji). */
export const unlockFrom = (sets, i) => (sets[i].after != null ? sets.find(s => s.n === sets[i].after) : sets[i - 1]);

/** @param {{n:number, ids:string[], after?:number}[]} sets id-ji prog po sklopih; medals: { id: rang medalje } */
export function unlockedSets(sets, medals) {
  const out = [];
  for (let i = 0; i < sets.length; i++) {
    if (i === 0) { out.push(sets[i].n); continue; }
    const prev = unlockFrom(sets, i);
    if (!prev || !out.includes(prev.n)) continue;
    const done = prev.ids.filter(id => (medals[id] || 0) >= 1).length;
    if (done >= Math.min(UNLOCK_NEED, prev.ids.length)) out.push(sets[i].n);
  }
  return out;
}
/** Vsota najboljših rezultatov sklopa ali null, če katera proga manjka. */
export function setTotal(ids, best) {
  let s = 0;
  for (const id of ids) { if (!(best[id] > 0)) return null; s += best[id]; }
  return s;
}

export const XP = { TRACK: 10, bronze: 5, silver: 10, gold: 20, none: 0, DAY_MAX: 60 };
/** XP za vožnjo ob upoštevanju dnevne meje na progo. */
export const xpFor = (medal, today = 0) => Math.max(0, Math.min(XP.DAY_MAX - today, XP.TRACK + (XP[medal] || 0)));

export const fmt = ms => {
  const cs = Math.round(ms / 10), m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60;
  return `${m}:${String(s).padStart(2, '0')},${String(cs % 100).padStart(2, '0')}`;
};
/** Razlika s predznakom (»+1,25«). */
export const fmtDiff = ms => (ms < 0 ? '−' : '+') + (Math.abs(ms) / 1000).toFixed(2).replace('.', ',');

export const boardSeed = id => 'track:' + id;
export const setSeed = n => 'set:' + n;
export const customSeed = id => 'custom:' + id;

// naslovi, ikone in opisi: shared/achievements.js (katalog dosežkov)
export const ACH = gameAch('motorist').filter(a => a.cat !== 'pokali');

/* ------------------------------------------------------------ dirka v živo (race.js, live.js) */

/**
 * Vrstni red dirke v živo je ENAK kot v singleplayerju: rezultat = čas + 5 s na napako (manj je bolje).
 * Ob enakem rezultatu odloči manj napak, nato kdo je bil prej v cilju (host ga je prej sprejel, `at`), nato id.
 * Za njimi so tisti, ki še vozijo, nato DNF (preveč napak ali časovna omejitev), oboji po napredku
 * (kontrolna točka, nato x), nato manj napak. Na koncu so odšli (`out`).
 */
export const SERIES_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
const ST_GROUP = { done: 0, riding: 1, dnf: 2, out: 3 };

/**
 * @param {{id:string, st:'riding'|'done'|'dnf'|'out', time?:number, faults?:number, cp?:number, x?:number, at?:number}[]} entries
 * @returns {Object[]} kopije vnosov z `score` (samo done) in `place` (1 …), urejene
 */
export function raceOrder(entries) {
  const list = entries.map(e => ({ ...e, faults: e.faults | 0, score: e.st === 'done' ? scoreOf(e.time, e.faults | 0) : null }));
  const g = e => ST_GROUP[e.st] ?? 3;
  list.sort((a, b) => g(a) - g(b)
    || (g(a) === 0 ? a.score - b.score || a.faults - b.faults || (a.at || 0) - (b.at || 0)
      : (b.cp ?? -1) - (a.cp ?? -1) || (b.x || 0) - (a.x || 0) || a.faults - b.faults)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  list.forEach((e, i) => { e.place = i + 1; });
  return list;
}

/** Točke serije za mesto (samo uvrščeni v cilju; DNF in odšli 0). */
export const seriesPoints = (place, st = 'done') => (st === 'done' && place >= 1 ? SERIES_POINTS[place - 1] || 0 : 0);

/**
 * Skupna razvrstitev serije.
 * @param {{id:string, place:number, st:string}[][]} races rezultati posameznih dirk (raceOrder)
 * @returns {{id:string, pts:number, wins:number, last:number, races:number[]}[]} urejeno: točke, zmage, boljše mesto na zadnji dirki
 */
export function seriesTable(races) {
  const by = new Map();
  races.forEach((rs, k) => {
    for (const e of rs) {
      if (!by.has(e.id)) by.set(e.id, { id: e.id, pts: 0, wins: 0, last: 99, races: Array(races.length).fill(0) });
      const o = by.get(e.id), p = seriesPoints(e.place, e.st);
      o.pts += p; o.races[k] = p;
      if (e.st === 'done' && e.place === 1) o.wins++;
      if (k === races.length - 1) o.last = e.st === 'done' ? e.place : 99;
    }
  });
  return [...by.values()].sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.last - b.last || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Preveč napak za dirko (max 0 = brez omejitve; max 10 = 10 je še dovoljeno). */
export const overFaultLimit = (faults, max) => max > 0 && faults > max;

/** Najkrajši verjeten čas (brez kazni) v dirki: 0,8 × zlati čas proge. */
export const minRaceMs = track => Math.round((track?.medals?.gold || 0) * 0.8);

/**
 * Preverjanje cilja »na časten način« (host): čas ne sme biti pod 0,8 × zlato, vse kontrolne točke po vrsti,
 * vsaka pred ciljem in časi naraščajo. @returns null (v redu) ali razlog
 * @param {{time:number, faults:number, cps:number[]}} f čas in časi kontrolnih točk v ms
 */
export function checkRaceFinish(track, f) {
  const n = track?.checkpoints?.length || 0;
  if (!f || !Number.isFinite(f.time) || f.time <= 0) return 'cas';
  if (!Number.isInteger(f.faults) || f.faults < 0 || f.faults > 999) return 'napake';
  if (f.time < minRaceMs(track)) return 'prehitro';
  const c = f.cps;
  if (!Array.isArray(c) || c.length !== n) return 'tocke';
  for (let i = 0; i < n; i++) if (!Number.isFinite(c[i]) || c[i] <= (i ? c[i - 1] : 0) || c[i] > f.time) return 'tocke';
  return null;
}
