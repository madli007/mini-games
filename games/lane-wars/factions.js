// LANE WARS — factions.js: tri ljudstva kot podatki (slog, bonusi kot spremembe pravil, svoje enote, znak in barva); številke enot so v balance.js.
import { UNITS, ERAS } from './balance.js';

const rule = (stat, change) => ({ target: 'pravila', stat, ...change });
/* mods veljajo samo za stran tega ljudstva (seznam, kaj se sme spremeniti: SIDE_RULES v mods.js) · want = popravek želene sestave AI-ja · znak = pot v polju 20 × 20.
   Številk iz besedil ne spreminjaj brez mods (in obratno). */
export const FACTIONS = {
  gorjani: { name: 'Gorjani', desc: 'Trdni in počasni: zdržijo, dokler se nasprotnik ne izčrpa.', plus: ['baza +6 % HP', 'stolpi 3 % cenejši', 'oklep +2 % HP'], minus: 'enote 8 % počasnejše, posebni napad 20 % počasneje', color: '#c3a6f2', znak: 'M1 17L7.5 4l3.6 6.6L13 7.5l6 9.5z',
    mods: [rule('baseHp', { mul: 106 }), rule('evolveHp', { mul: 106 }), { target: 'stolpi', stat: 'cost', mul: 97 }, { target: 'oklep', stat: 'hp', mul: 102 }, { target: 'enote', stat: 'speed', mul: 92 }, rule('specialCd', { mul: 120 })], want: { pehota: -0.05, strelec: 0, oklep: 0.05 } },
  brodarji: { name: 'Brodarji', desc: 'Strelci od daleč in pogost posebni napad.', plus: ['strelci +5 % dosega', 'posebni napad 10 % hitreje'], minus: 'baza −10 % HP, pehota 2 % dražja', color: '#4fd6c8', znak: 'M10 1a2.6 2.6 0 0 1 1.3 4.8V7H14v2.2h-2.7v6.9c2.3-.4 4-1.8 4.7-3.8l-1.7.3L17.5 8 20 12.9l-1.7-.3C17.3 16.5 14 19 10 19S2.7 16.5 1.7 12.6L0 12.9 2.5 8l3.2 4.6-1.7-.3c.7 2 2.4 3.4 4.7 3.8V9.2H6V7h2.7V5.8A2.6 2.6 0 0 1 10 1z',
    mods: [{ target: 'strelec', stat: 'range', mul: 105 }, rule('specialCd', { mul: 90 }), rule('baseHp', { mul: 90 }), rule('evolveHp', { mul: 90 }), { target: 'pehota', stat: 'cost', mul: 102 }], want: { pehota: -0.05, strelec: 0.05, oklep: 0 } },
  stepnjaki: { name: 'Stepnjaki', desc: 'Hiter napad: bogatijo z uboji, dolga obramba jim ne ustreza.', plus: ['enote 8 % hitrejše', 'uboj prinese desetino več zlata'], minus: 'baza −7 % HP, stolpi 35 % dražji', color: '#f2b632', znak: 'M4 2h4v3H7c-1.8 5 0 9 3 9s4.8-4 3-9h-1V2h4c4 8 .5 16-6 16S0 10 4 2z',
    mods: [{ target: 'enote', stat: 'speed', mul: 108 }, rule('killGold', { add: 1 }), rule('baseHp', { mul: 93 }), rule('evolveHp', { mul: 93 }), { target: 'stolpi', stat: 'cost', mul: 135 }], want: { pehota: 0.05, strelec: 0, oklep: -0.05 } },
};
export const FACTION_IDS = Object.keys(FACTIONS);

// Ponudba enot po dobah: svoja enota stoji na mestu zamenjane.
for (const id of FACTION_IDS) {
  const own = Object.keys(UNITS).filter((u) => UNITS[u].faction === id);
  FACTIONS[id].own = own;
  FACTIONS[id].eras = ERAS.map((e) => e.units.map((u) => own.find((x) => UNITS[x].for === u) || u));
}
