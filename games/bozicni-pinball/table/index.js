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
  /** dosežki huba po koncu igre (d = podatki gameOver + gameStats); naslovi in ikone: shared/achievements.js */
  achievements: d => [
    (d.multiballs || 0) >= 1 && { key: 'prvi-multiball' },
    (d.superJackpots || 0) >= 1 && { key: 'super-jackpot' },
    (d.superSkills || 0) >= 1 && { key: 'super-skill' },
    (d.maxCombo || 0) >= 5 && { key: 'combo-5' },
    // prompt 24: mini-wizardi, Polnoč, koledar, zmešnjava, Snežna veriga
    mp(d, 'miklavzevo') && { key: 'mini-miklavzevo' },
    mp(d, 'svetivecer') && { key: 'mini-svetivecer' },
    mp(d, 'sprejem') && { key: 'mini-sprejem' },
    (d.srecno || 0) >= 1 && { key: 'polnoc' },
    (d.doors || 0) >= 24 && { key: 'koledar-24' },
    (d.zmesnjava || 0) >= 1 && { key: 'zmesnjava' },
    (d.veriga10 || 0) >= 1 && { key: 'veriga-10' },
    (d.modes || 0) >= 6 && { key: 'vsi-nacini' },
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
