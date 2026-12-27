// LANE WARS — maps.js: zemljevidi kot podatki: dolžine stez, zastava in spremembe pravil za obe strani; brez zemljevida velja ena steza.
import { RULES } from './balance.js';

const rule = (stat, add) => ({ target: 'pravila', stat, add });
// Več stez pomeni več fronte: brez dodatnega zlata so prazne, brez trdnejše baze prvi preboj konča partijo v minuti.
const more = (income) => [rule('startGold', 100), rule('income', income), rule('baseHp', 400)];
/* lanes = dolžine stez od zgoraj navzdol · flag = { lane, gain: zlata na sekundo do zaostritve } na sredini steze · mods veljajo za obe strani (dohodek samo z add, odstotek se zaokroži v nič). */
export const MAPS = {
  ena: { name: 'Ena steza', desc: 'Vsa vojska v eni koloni.', lanes: [RULES.length], mods: [] },
  dolini: { name: 'Dve dolini', desc: 'Dve enaki stezi do iste baze.', lanes: [10000, 10000], mods: more(3) },
  bliznjica: { name: 'Bližnjica', desc: 'Zgornja steza je krajša, na spodnji zastava prinaša zlato.', lanes: [7500, 11000], flag: { lane: 1, gain: 1 }, mods: more(3) },
  prelazi: { name: 'Trije prelazi', desc: 'Tri steze, na srednji zastava prinaša zlato.', lanes: [10000, 10000, 10000], flag: { lane: 1, gain: 1 }, mods: more(5) },
};

/** opts za createState na izbranem zemljevidu; na eni stezi ostanejo nespremenjene. */
export function mapOpts(id, opts = {}) {
  const m = MAPS[id];
  if (m.lanes.length === 1) return opts;
  return { ...opts, lanes: m.lanes.map((len) => ({ len })), ...(m.flag && { flag: m.flag }), mods: [0, 1].map((i) => [...m.mods, ...(opts.mods?.[i] || [])]) };
}

/** Ime steze za besedila: zgornja, srednja, spodnja. */
export const laneName = (n, i) => (n < 2 ? 'edina' : i === 0 ? 'zgornja' : i === n - 1 ? 'spodnja' : 'srednja');
