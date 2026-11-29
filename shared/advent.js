/* =====================================================================
   MINI GAMES — adventni koledar (čista logika, brez DOM-a).

   1.–24. december: vsak dan se odpre eno okence z mini izzivom v eni od
   iger (shared/advent.json). Izziv uporablja ISTI mehanizem dogodkov kot
   naloge (quests.js: gameEvents + hub.reportEvent, cmp/goal, target).

   Pravila:
     - okence se odpre le na svoj dan (00:00–23:59 po Europe/Ljubljana);
     - zamujenih okenc ni mogoče odpreti za nazaj (ostanejo »zamujeno«);
     - prihodnja okenca so zaprta in ne kažejo izziva;
     - nagrado (kovanci iz ADVENT_COINS, ne iz klienta) podeli RPC claim_advent,
       enkrat na dan (coin_ledger reason 'advent', ref 'advent:YYYY-12-DD').
   Mejniki (število prevzetih okenc tega leta) odklenejo božično kozmetiko
   (cosmetics.js: unlock { advent: N, year }).
   ===================================================================== */

import { dailySeed, rng } from './util.js';
import { applyEvent } from './quests.js';

/** Leto koledarja, za katerega so izzivi in kozmetika. */
export const ADVENT_YEAR = 2026;
export const ADVENT_DAYS = 24;

/** Nagrade po dnevih (1.–24.) — iste so v advent.json in v private.claim_advent (schema.sql); test preveri. */
export const ADVENT_COINS = [20, 20, 20, 25, 25, 25, 25, 30, 30, 30, 30, 35, 35, 35, 35, 35, 40, 40, 45, 45, 45, 45, 50, 50];

/** Mejniki: število odprtih (prevzetih) okenc → predmeti iz cosmetics.js. */
export const MILESTONES = [
  { n: 6, items: ['badge-smrecica'] },
  { n: 12, items: ['bg-snezni-metez'] },
  { n: 18, items: ['frame-lucke'] },
  { n: 24, items: ['title-adventni-mojster', 'win-snezenje'] },
];

/** Splošni dogodki iz reportGame (brez imena igre v imenu) — pri izzivu štejejo le iz igre izziva. */
const GENERIC = new Set(['play', 'mp', 'win', 'party', 'daily']);

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Datum kot 'YYYY-MM-DD' po Ljubljani (niz ostane, Date se pretvori kot hub.dailySeed()). */
function toDay(d) {
  if (d instanceof Date) return dailySeed(d);
  return typeof d === 'string' && DATE_RE.test(d) ? d : null;
}

/** Ali je niz veljaven koledarski datum 'YYYY-MM-DD'? */
export function validDate(s) {
  const m = DATE_RE.exec(s || '');
  if (!m) return false;
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === +m[2] - 1 && t.getUTCDate() === +m[3];
}

/**
 * Dan adventnega koledarja za datum: 1–24 ali null (izven 1.–24. decembra).
 * @param {string|Date} date 'YYYY-MM-DD' (ljubljanski) ali Date (pretvori se po Europe/Ljubljana)
 */
export function adventDay(date) {
  const d = toDay(date);
  if (!d || !validDate(d)) return null;
  const [, m, day] = d.split('-').map(Number);
  return m === 12 && day >= 1 && day <= ADVENT_DAYS ? day : null;
}

/**
 * Kaj kaže dashboard: 'soon' (november — napovednik), 'active' (1.–24. 12.),
 * 'after' (25.–26. 12. — povzetek), 'hidden' (sicer).
 */
export function calendarPhase(date) {
  const d = toDay(date);
  if (!d || !validDate(d)) return 'hidden';
  const [, m, day] = d.split('-').map(Number);
  if (m === 11) return 'soon';
  if (m === 12 && day <= ADVENT_DAYS) return 'active';
  if (m === 12 && day <= 26) return 'after';
  return 'hidden';
}

/** Ref v coin_ledger za prevzem okenca. */
export function adventRef(year, day) {
  return `advent:${year}-12-${String(day).padStart(2, '0')}`;
}

/** Iz ref-a 'advent:2026-12-05' → { year: 2026, day: 5 } ali null. */
export function parseRef(ref) {
  const m = /^advent:(\d{4})-12-(\d{2})$/.exec(ref || '');
  if (!m) return null;
  const day = +m[2];
  return day >= 1 && day <= ADVENT_DAYS ? { year: +m[1], day } : null;
}

/**
 * Izziv za dan (z normaliziranim target).
 * @param {number} day 1–24
 * @param {any[]} list advent.json
 */
export function challengeFor(day, list) {
  const c = (list || []).find(x => x.day === day);
  if (!c) return null;
  const out = { ...c, target: Math.max(1, (c.target | 0) || 1) };
  return out;
}

/**
 * Napredek izziva po dogodku (prek applyEvent iz quests.js).
 * Splošni dogodki (play, mp, win, party, daily) štejejo le, če pridejo iz igre izziva.
 * @param {{event:string, target:number, game?:string, cmp?:string, goal?:number}} ch
 * @param {{progress:number, data?:Object}} progress
 * @param {{name:string, value?:number, game?:string}} ev
 * @returns {{progress:number, data:Object}|null} null = brez spremembe
 */
export function applyAdventEvent(ch, progress, ev) {
  if (!ch || !ev) return null;
  if (GENERIC.has(ch.event) && ch.game && ev.game !== ch.game) return null;
  return applyEvent({ ...ch, target: Math.max(1, (ch.target | 0) || 1) }, progress, ev);
}

/**
 * Mejniki s stanjem.
 * @param {number} openedCount število prevzetih okenc tega leta
 */
export function milestones(openedCount) {
  const n = Math.max(0, openedCount | 0);
  return MILESTONES.map(m => ({ ...m, reached: n >= m.n, left: Math.max(0, m.n - n) }));
}

/** Mejniki, ki jih je prevzem (prej → potem) na novo dosegel. */
export function newMilestones(before, after) {
  return MILESTONES.filter(m => before < m.n && after >= m.n);
}

/**
 * Stanje okenca.
 * @param {number} day 1–24
 * @param {string} today 'YYYY-MM-DD' (Ljubljana)
 * @param {{claimed?:boolean, progress?:number, target?:number}} st
 * @returns {'locked'|'open'|'done'|'claimed'|'missed'}
 */
export function dayState(day, today, { claimed = false, progress = 0, target = 1 } = {}) {
  if (claimed) return 'claimed';
  const d = toDay(today);
  if (!d) return 'locked';
  const [, m, td] = d.split('-').map(Number);
  if (m !== 12) return 'locked';                       // pred decembrom (po njem je že novo leto)
  if (day < td) return 'missed';                       // tudi po 24. 12. so vsi neprevzeti zamujeni
  if (day === td) return progress >= target ? 'done' : 'open';
  return 'locked';
}

/** Fiksen premešan vrstni red številk na mreži (kot pravi koledar; isti ob vsakem nalaganju in za vse). */
export function gridOrder() {
  return rng('advent-grid').shuffle(Array.from({ length: ADVENT_DAYS }, (_, i) => i + 1));
}

/**
 * Preveri podatke izzivov (za teste).
 * @param {any[]} list advent.json
 * @returns {string[]} napake
 */
export function validateAdvent(list) {
  const err = [];
  if (!Array.isArray(list) || list.length !== ADVENT_DAYS) err.push(`pričakovanih ${ADVENT_DAYS} izzivov`);
  const days = new Set();
  for (const c of list || []) {
    if (!Number.isInteger(c.day) || c.day < 1 || c.day > ADVENT_DAYS) err.push('dan ' + c.day);
    if (days.has(c.day)) err.push('podvojen dan ' + c.day);
    days.add(c.day);
    if (!/^[a-z0-9-]{1,32}$/.test(c.game || '')) err.push('igra ' + c.day);
    if (typeof c.text !== 'string' || c.text.length < 8 || c.text.length > 90) err.push('besedilo ' + c.day);
    if (!/^[a-z0-9:_-]{2,40}$/.test(c.event || '')) err.push('dogodek ' + c.day);
    if (c.cmp != null && (!['gte', 'lte'].includes(c.cmp) || !Number.isFinite(c.goal))) err.push('prag ' + c.day);
    if (c.target != null && !(Number.isInteger(c.target) && c.target >= 1 && c.target <= 100)) err.push('target ' + c.day);
    if (c.coins !== ADVENT_COINS[c.day - 1]) err.push('kovanci ' + c.day + ' ≠ ADVENT_COINS');
  }
  return err;
}
