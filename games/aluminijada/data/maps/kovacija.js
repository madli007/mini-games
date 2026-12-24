/* ALUMINIJADA — kovacija.js: prizorišče »Kovačija« (Stampal, velikost M): mirujoče jekleno kladivo z vrha sveta nad nakovalom razdeli karto; mimo gre raven strel, lok čez ali rov spodaj. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h });
export default {
  id: 'kovacija', ime: 'Kovačija', vel: 'M', opis: 'Veliko kladivo na sredini. Za 2–6 ekip.', posebnost: 'Jekleno kladivo deli karto', W: 1600, H: 720, voda: 676, mine: 4, sodi: 3, ekipe: [2, 6],
  izgled: [0.86, 0.5, 0.46], tla: { barva: [0.82, 0.6, 0.55], trava: 0 }, prostor: 'kovacija', meje: { polno: [0.25, 0.6], jeklo: 0.2 },
  oblike: [
    // levi in desni tlak v stopnicah
    { k: 'poli', m: 1, p: [[96, 760], [100, 560], [114, 470], [136, 432], [262, 430], [286, 386], [396, 386], [424, 440], [546, 440], [562, 476], [574, 600], [578, 760]] },
    { k: 'poli', m: 1, p: [[1022, 760], [1026, 600], [1038, 476], [1056, 452], [1160, 452], [1186, 408], [1290, 408], [1312, 372], [1410, 372], [1444, 420], [1488, 456], [1502, 560], [1506, 760]] },
    // podstavek nakovala z rovom
    { k: 'poli', m: 1, p: [[640, 760], [644, 560], [664, 520], [936, 520], [956, 560], [960, 760]] },
    p(3, 700, 470, 200, 54), p(2, 672, 498, 28, 26), p(2, 900, 498, 28, 26),
    p(0, 636, 574, 328, 46), p(2, 650, 620, 300, 8),
    // kladivo z vodili
    p(3, 740, 0, 120, 300), p(2, 716, 60, 24, 150), p(2, 860, 60, 24, 150),
    // mostička čez jaška
    p(2, 552, 484, 116, 8), p(2, 932, 484, 116, 8),
    // rova v tlaku
    p(0, 350, 520, 240, 46), p(0, 1010, 524, 230, 46),
    // peč in kovinski kosi
    p(2, 190, 394, 56, 40), p(2, 1290, 612, 100, 34), p(2, 320, 440, 60, 30),
    // odri
    p(2, 330, 268, 96, 11), p(2, 1150, 276, 96, 11), p(2, 560, 322, 84, 10), p(2, 956, 322, 84, 10),
  ],
  mesta: [[178, 431], [370, 386], [386, 268], [482, 440], [594, 484], [610, 322], [722, 470], [802, 470], [882, 470], [946, 484], [994, 322], [1010, 484], [1074, 452], [1186, 276], [1202, 408], [1330, 372]],
};
