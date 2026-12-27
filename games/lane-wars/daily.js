// LANE WARS — daily.js: dnevni izziv (čista logika): iz dneva določi nasprotnika, začetno dobo in modifikator, izračuna točke in vodi poskuse.
import { UNITS, ERAS, RULES, sec } from './balance.js';
import { PERSONAS } from './ai.js';
import { MAPS, mapOpts } from './maps.js';
import { FACTION_IDS } from './factions.js';

const rule = (stat, mul) => ({ target: 'pravila', stat, mul });
const elites = Object.keys(UNITS).filter((u) => UNITS[u].elite && !UNITS[u].faction);      // popust velja tudi za enoto ljudstva na istem mestu (mods.js)
/* Modifikator dneva velja za obe strani. Številk ne piši v besedilo, če jih ne spremeniš tudi v mods. */
export const DAILY_MODS = [
  { id: 'lov', icon: '💰', name: 'Lovska sezona', text: 'Uboj prinese trikrat več zlata.', mods: [rule('killGold', 300)] },
  { id: 'stolpi', icon: '🧱', name: 'Pomanjkanje kamna', text: 'Stolpi stanejo dvakrat več.', mods: [{ target: 'stolpi', stat: 'cost', mul: 200 }] },
  { id: 'pocasi', icon: '⏳', name: 'Leno nebo', text: 'Posebni napad se polni dvakrat dlje.', mods: [rule('specialCd', 200)] },
  { id: 'vihar', icon: '☄️', name: 'Vihar', text: 'Posebni napad se polni dvakrat hitreje.', mods: [rule('specialCd', 50)] },
  { id: 'hitro', icon: '👟', name: 'Lahki škornji', text: 'Vse enote hodijo za tretjino hitreje.', mods: [{ target: 'enote', stat: 'speed', mul: 134 }] },
  { id: 'trdo', icon: '🛡️', name: 'Trda koža', text: 'Vse enote imajo za četrtino več HP.', mods: [{ target: 'enote', stat: 'hp', mul: 125 }] },
  { id: 'elita', icon: '👑', name: 'Dan elite', text: 'Elitne enote stanejo tretjino manj.', mods: elites.map((target) => ({ target, stat: 'cost', mul: 67 })) },
  { id: 'kovac', icon: '🔨', name: 'Kovaški sejem', text: 'Kovačnica je za polovico cenejša.', mods: [rule('smithCost', 50)] },
  { id: 'zila', icon: '⛏️', name: 'Zlata žila', text: 'Rudnik daje dvakrat več zlata.', mods: [rule('mineGain', 200)] },
  { id: 'ucenje', icon: '✨', name: 'Hitra zgodovina', text: 'Izkušnje s časom rastejo za polovico hitreje.', mods: [rule('xpTime', 150)] },
];
export const DAILY_LEVEL = 'srednje';
/** Od tega dne naprej dan določi tudi zemljevid; starejši dnevi ostanejo na eni stezi, da se njihov izziv ne spremeni. */
export const DAILY_MAPS_FROM = '2026-12-28';

/** Od tega dne naprej dan vsaki strani določi tudi ljudstvo. */
export const DAILY_FACTIONS_FROM = '2026-12-28';

/** Zgoščena vrednost niza (FNV-1a s premešanjem), da so sosednji dnevi različni. */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0;
}

/** day: 'YYYY-MM-DD' (hub.dailySeed()). Vrne vse, kar partija potrebuje; opts gre v createState. */
export function dailyOf(day) {
  const pick = (what, list) => list[hash(`lane-wars:${what}:${day}`) % list.length];
  const mod = pick('pravilo', DAILY_MODS), persona = pick('nasprotnik', Object.keys(PERSONAS)), era = pick('doba', [0, 0, 1, 2]), seed = 1 + hash(`lane-wars:seme:${day}`) % 999983;
  // V poznejši dobi so enote dražje, zato je tudi začetnega zlata sorazmerno več.
  const start = era ? [rule('startGold', Math.round(100 * UNITS[ERAS[era].units[0]].cost / UNITS[ERAS[0].units[0]].cost))] : [];
  const mods = [...start, ...mod.mods], map = day >= DAILY_MAPS_FROM ? pick('zemljevid', Object.keys(MAPS)) : 'ena';
  const factions = day >= DAILY_FACTIONS_FROM ? [pick('moje', FACTION_IDS), pick('njegovo', FACTION_IDS)] : null;
  return { day, seed, persona, level: DAILY_LEVEL, era, mod, map, factions, opts: mapOpts(map, { seed, era, mods: [mods, mods], ...(factions && { factions }) }) };
}

/** Točke za stran 0. Zmaga: 1000 + do 500 za bazo + do 500 za hitrost; brez zmage do 600 za škodo bazi + 60 na doseženo dobo (največ 900). */
export function dailyScore(st) {
  const [me, foe] = st.sides, part = (n, x) => Math.max(0, Math.min(n, Math.floor(n * x)));
  if (st.winner === 0) return 1000 + part(500, me.base / me.maxBase) + part(500, (RULES.end - st.t) / (RULES.end - sec(60)));
  return part(600, 1 - foe.base / foe.maxBase) + 60 * (me.era + 1);
}

/* Poskus dneva: { at: začetek (ms), done, score, win }. Porabi se ob začetku, zato osvežitev ne da novega. */
export const newTry = (at) => ({ at, done: false, score: 0, win: false });
export function checkTry(v) {
  if (!v || typeof v !== 'object' || !(v.at > 0)) return undefined;
  const score = Math.max(0, Math.min(2000, Math.floor(+v.score || 0)));
  return v.done ? { at: v.at, done: true, score, win: score >= 1000 } : newTry(v.at);
}
/** Dve napravi: velja poskus, ki se je začel prej; isti poskus velja končan. */
export const mergeTry = (a, b) => (a.at !== b.at ? (a.at < b.at ? a : b) : b.done && !a.done ? b : a);
