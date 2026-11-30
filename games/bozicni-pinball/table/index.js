/* =====================================================================
   BOŽIČNA MIZA »Trije dobri možje« — modul mize za motor (../../pinball/src/engine/)
   Logika (CFG, geometrija, pravila) se naloži tudi v Node (testi, bot, merilec strelov);
   grafika (art.js) se naloži le v brskalniku prek view().
   ===================================================================== */
import { CFG, PAL, SHOTS } from './config.js';
import { buildTable } from './table.js';
import { BozicRules } from './rules.js';

const mp = (d, id) => !!(d.minisPlayed && d.minisPlayed[id]);

export default {
  id: 'bozic',
  ime: 'Božični pinball',
  CFG, PAL, SHOTS,
  buildTable,
  Rules: BozicRules,
  view: () => import('./view.js'),
  /** dosežki huba po koncu igre (d = podatki gameOver + gameStats) */
  achievements: d => [
    (d.multiballs || 0) >= 1 && { key: 'prvi-multiball', title: 'Darilni multiball', icon: '🎁' },
    (d.superJackpots || 0) >= 1 && { key: 'super-jackpot', title: 'Zvezda na jelki', icon: '⭐' },
    (d.superSkills || 0) >= 1 && { key: 'super-skill', title: 'Kepa v polno', icon: '❄️' },
    (d.maxCombo || 0) >= 5 && { key: 'combo-5', title: 'Combo ×5', icon: '🛷' },
    // prompt 24: mini-wizardi, Polnoč, koledar, zmešnjava, Snežna veriga
    mp(d, 'miklavzevo') && { key: 'mini-miklavzevo', title: 'Miklavževo', icon: '🎅' },
    mp(d, 'svetivecer') && { key: 'mini-svetivecer', title: 'Sveti večer', icon: '🛷' },
    mp(d, 'sprejem') && { key: 'mini-sprejem', title: 'Novoletni sprejem', icon: '🎄' },
    (d.srecno || 0) >= 1 && { key: 'polnoc', title: 'Polnoč — SREČNO!', icon: '🎆' },
    (d.doors || 0) >= 24 && { key: 'koledar-24', title: 'Vseh 24 vratc koledarja', icon: '📅' },
    (d.zmesnjava || 0) >= 1 && { key: 'zmesnjava', title: 'Božična zmešnjava (5 žogic)', icon: '❄️' },
    (d.veriga10 || 0) >= 1 && { key: 'veriga-10', title: 'Snežna veriga ×10', icon: '⛓️' },
    (d.modes || 0) >= 6 && { key: 'vsi-nacini', title: 'Vseh 6 načinov v eni igri', icon: '✉️' },
  ].filter(Boolean),
  /** dogodki za naloge (games.json → quests) */
  events: d => [
    { name: 'bozicni-pinball:superjackpot', times: Math.min(100, d.superJackpots || 0) },
    { name: 'bozicni-pinball:multiball', times: Math.min(100, d.multiballs || 0) },
    { name: 'bozicni-pinball:nacini', value: d.modes || 0, times: 1 },
    { name: 'bozicni-pinball:vratca', times: Math.min(24, d.doors || 0) },
    { name: 'bozicni-pinball:mini', times: Math.min(10, d.minis || 0) },
    { name: 'bozicni-pinball:polnoc', times: Math.min(10, d.wizards || 0) },
  ],
};
