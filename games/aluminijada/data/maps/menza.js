/* ALUMINIJADA — menza.js: prizorišče »Menza« (velikost S): jedilnica s stropom, mizami in dolgim pultom, zadaj kuhinja v višji etaži; tla so tanka, pod njimi je poplavljena klet. Na pultih že na začetku čakajo tri malice. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), TL = 500, KU = 372;
/** Miza s klopema: plošča, nogi in nizki klopi, ki ju kovinar prestopi. */
const miza = x => [p(2, x, TL - 33, 88, 7), p(2, x + 10, TL - 26, 6, 26), p(2, x + 72, TL - 26, 6, 26), p(2, x - 24, TL - 8, 18, 8), p(2, x + 94, TL - 8, 18, 8)];
export default {
  id: 'menza', ime: 'Menza', vel: 'S', opis: 'Jedilnica in kuhinja nad kletjo. Za 2–4 ekipe.', posebnost: 'Na pultih čakajo tri malice', W: 1200, H: 720, voda: 632, vodaPo: 10, mine: 3, sodi: 2, ekipe: [2, 4],
  strop: 1, nadstropja: 1, izgled: [1.08, 0.94, 0.78], tla: { barva: [1.06, 0.9, 0.74], trava: 0 }, prostor: 'menza', meje: { polno: [0.4, 0.75], jeklo: 0.15 },
  zacetni: [{ k: 'zaboj', v: 'malica', x: 112, y: 463 }, { k: 'zaboj', v: 'malica', x: 884, y: 463 }, { k: 'zaboj', v: 'malica', x: 900, y: 339 }],
  oblike: [
    p(1, 0, 0, 1200, 222), p(1, 0, 222, 44, 538), p(1, 1156, 222, 44, 538), p(2, 44, 216, 1112, 6),
    // tla nad kletjo in kletni stebri
    p(1, 44, TL, 1112, 24), p(2, 44, TL, 1112, 5), p(3, 300, TL + 24, 14, 240), p(3, 640, TL + 24, 14, 240), p(3, 960, TL + 24, 14, 240),
    // jedilnica: mali pult in mize
    p(2, 62, 464, 96, 36), ...miza(210), ...miza(366), ...miza(522),
    // stopnice, kuhinja in odprtina za dvigalo hrane
    p(2, 612, 458, 50, 8), p(2, 664, 415, 50, 8), p(1, 712, KU, 444, 18), p(2, 712, KU, 444, 5), p(0, 1010, KU, 62, 18),
    // dolgi pult z vitrinama pod kuhinjo
    p(2, 790, 464, 210, 36), p(2, 800, 440, 44, 24), p(2, 936, 440, 44, 24),
    // štedilnik, napa in omara v kuhinji
    p(2, 866, 340, 72, 32), p(2, 850, 222, 104, 22), p(2, 1112, 326, 44, 46), p(2, 770, 356, 40, 16),
    // viseča polica nad jedilnico
    p(2, 280, 372, 110, 8), p(2, 90, 340, 80, 8),
  ],
  mesta: [[130, 340], [146, 464], [306, 492], [322, 372], [418, 467], [658, 500], [722, 372], [770, 500], [850, 372], [962, 440], [1090, 500], [1138, 326]],
};
