// LANE WARS — commands.js: preverjanje ukazov igralca, AI ali omrežja; vrne '' ali razlog zavrnitve v slovenščini.
import { ERAS, BEATS, G, TPS } from './balance.js';
import { unitOf, unitsOf, towerOf, ruleOf, banned, hasNext } from './mods.js';

/** Začetek razloga, kadar dejanje prepove bitka; vmesnik po njem gumb pokaže kot zaprt. */
export const BAN = 'V tej bitki ';
const at = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
/** Ali je za naslednjo stopnjo rudnika prepozno (do zaostritve ne bi vrnila cene)? */
export const mineLate = (st, side) => { const s = st.sides[side], n = ruleOf(s, 'mineCost')[s.mine]; return st.t + n * TPS / ruleOf(s, 'mineGain') > ruleOf(s, 'mineUntil'); };
export const specialWait = (st, side) => Math.max(0, ruleOf(st.sides[side], 'specialCd') - (st.t - st.sides[side].specialAt));

/** Ukazi: train {u, lane?} · cancel {slot} · tower {slot, k} · sell {slot} · buySlot · smith {cls} · mine · evolve · special {lane?} · predaj; vsak ima še t in side. */
export function check(st, c) {
  if (!c || (c.side !== 0 && c.side !== 1)) return 'Neznana stran';
  if (st.over) return 'Igra je končana';
  const s = st.sides[c.side], era = ERAS[s.era];
  if (c.lane !== undefined && !at(st.lanes, c.lane)) return 'Te steze ni';
  switch (c.t) {
    case 'train':
      if (!unitsOf(s).includes(c.u)) return 'Enota ni iz te dobe';
      if (unitOf(s, c.u).elite && banned(s, 'elita')) return BAN + 'elita ni dovoljena';
      if (banned(s, unitOf(s, c.u).cls)) return BAN + 'ta razred ni dovoljen';
      if (s.queue.length >= ruleOf(s, 'queue')) return 'Vrsta je polna';
      if (s.units.length + s.queue.length >= ruleOf(s, 'cap')) return `Največ ${ruleOf(s, 'cap')} enot`;
      return s.gold < unitOf(s, c.u).cost * G ? 'Premalo zlata' : '';
    case 'cancel': return at(s.queue, c.slot) ? '' : 'Mesto v vrsti je prazno';
    case 'tower':
      if (banned(s, 'stolpi')) return BAN + 'stolpi niso dovoljeni';
      if (!era.towers.includes(c.k)) return 'Stolp ni iz te dobe';
      if (!at(s.towers, c.slot) || c.slot >= s.slots) return 'Mesto še ni odprto';
      if (s.towers[c.slot]) return 'Mesto je zasedeno';
      return s.gold < towerOf(s, c.k).cost * G ? 'Premalo zlata' : '';
    case 'sell': return at(s.towers, c.slot) && s.towers[c.slot] ? '' : 'Tu ni stolpa';
    case 'buySlot':
      if (banned(s, 'stolpi')) return BAN + 'stolpi niso dovoljeni';
      if (s.slots >= s.towers.length) return 'Vsa mesta so odprta';
      return s.gold < ruleOf(s, 'slotCost')[s.slots] * G ? 'Premalo zlata' : '';
    case 'smith':
      if (banned(s, 'nalozbe')) return BAN + 'naložbe niso dovoljene';
      if (!Object.hasOwn(BEATS, c.cls)) return 'Neznan razred';
      if (s.smith[c.cls] >= ruleOf(s, 'smithCost').length) return 'Najvišja stopnja';
      return s.gold < ruleOf(s, 'smithCost')[s.smith[c.cls]] * G ? 'Premalo zlata' : '';
    case 'mine':
      if (banned(s, 'nalozbe')) return BAN + 'naložbe niso dovoljene';
      if (s.mine >= ruleOf(s, 'mineCost').length) return 'Najvišja stopnja';
      if (mineLate(st, c.side)) return 'Rudnik se do 5:00 ne bi povrnil';
      return s.gold < ruleOf(s, 'mineCost')[s.mine] * G ? 'Premalo zlata' : '';
    case 'evolve':
      if (!era.next) return 'Zadnja doba';
      if (!hasNext(s)) return BAN + 'nova doba ni na voljo';
      return s.xp < era.next * G ? 'Premalo izkušenj' : '';
    case 'special':
      if (banned(s, 'napad')) return BAN + 'posebni napad ni dovoljen';
      return specialWait(st, c.side) > 0 ? 'Posebni napad se še polni' : '';
    case 'predaj': return '';
    default: return 'Neznan ukaz';
  }
}
