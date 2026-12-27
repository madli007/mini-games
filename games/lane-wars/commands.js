// LANE WARS — commands.js: preverjanje ukazov igralca, AI ali omrežja; vrne '' ali razlog zavrnitve v slovenščini.
import { ERAS, BEATS, G, TPS } from './balance.js';
import { unitOf, unitsOf, towerOf, ruleOf } from './mods.js';

const at = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
/** Ali je za naslednjo stopnjo rudnika prepozno (do zaostritve ne bi vrnila cene)? */
export const mineLate = (st, side) => { const s = st.sides[side], n = ruleOf(s, 'mineCost')[s.mine]; return st.t + n * TPS / ruleOf(s, 'mineGain') > ruleOf(s, 'mineUntil'); };
export const specialWait = (st, side) => Math.max(0, ruleOf(st.sides[side], 'specialCd') - (st.t - st.sides[side].specialAt));

/** Ukazi: train {u, lane?} · cancel {slot} · tower {slot, k} · sell {slot} · buySlot · smith {cls} · mine · evolve · special {lane?}; vsak ima še t in side. */
export function check(st, c) {
  if (!c || (c.side !== 0 && c.side !== 1)) return 'Neznana stran';
  if (st.over) return 'Igra je končana';
  const s = st.sides[c.side], era = ERAS[s.era];
  if (c.lane !== undefined && !at(st.lanes, c.lane)) return 'Te steze ni';
  switch (c.t) {
    case 'train':
      if (!unitsOf(s).includes(c.u)) return 'Enota ni iz te dobe';
      if (s.queue.length >= ruleOf(s, 'queue')) return 'Vrsta je polna';
      if (s.units.length + s.queue.length >= ruleOf(s, 'cap')) return `Največ ${ruleOf(s, 'cap')} enot`;
      return s.gold < unitOf(s, c.u).cost * G ? 'Premalo zlata' : '';
    case 'cancel': return at(s.queue, c.slot) ? '' : 'Mesto v vrsti je prazno';
    case 'tower':
      if (!era.towers.includes(c.k)) return 'Stolp ni iz te dobe';
      if (!at(s.towers, c.slot) || c.slot >= s.slots) return 'Mesto še ni odprto';
      if (s.towers[c.slot]) return 'Mesto je zasedeno';
      return s.gold < towerOf(s, c.k).cost * G ? 'Premalo zlata' : '';
    case 'sell': return at(s.towers, c.slot) && s.towers[c.slot] ? '' : 'Tu ni stolpa';
    case 'buySlot':
      if (s.slots >= s.towers.length) return 'Vsa mesta so odprta';
      return s.gold < ruleOf(s, 'slotCost')[s.slots] * G ? 'Premalo zlata' : '';
    case 'smith':
      if (!Object.hasOwn(BEATS, c.cls)) return 'Neznan razred';
      if (s.smith[c.cls] >= ruleOf(s, 'smithCost').length) return 'Najvišja stopnja';
      return s.gold < ruleOf(s, 'smithCost')[s.smith[c.cls]] * G ? 'Premalo zlata' : '';
    case 'mine':
      if (s.mine >= ruleOf(s, 'mineCost').length) return 'Najvišja stopnja';
      if (mineLate(st, c.side)) return 'Rudnik se do 5:00 ne bi povrnil';
      return s.gold < ruleOf(s, 'mineCost')[s.mine] * G ? 'Premalo zlata' : '';
    case 'evolve':
      if (!era.next) return 'Zadnja doba';
      return s.xp < era.next * G ? 'Premalo izkušenj' : '';
    case 'special': return specialWait(st, c.side) > 0 ? 'Posebni napad se še polni' : '';
    default: return 'Neznan ukaz';
  }
}
