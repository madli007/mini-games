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
