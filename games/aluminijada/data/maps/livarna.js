/* ALUMINIJADA — livarna.js: prizorišče »Livarna« (LLT, velikost M): talina namesto vode, dve ploščadi s pečema, otok s kokilami in jeklena žerjavna proga čez sredino. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h });
export default {
  id: 'livarna', ime: 'Livarna', vel: 'M', opis: 'Peči, kokile in žerjavna proga. Za 2–6 ekip.', posebnost: 'Spodaj je talina, ne voda', W: 1600, H: 720, voda: 676, vodaPo: 9, mine: 2, sodi: 5, ekipe: [2, 6],
  tekocina: 'talina', izgled: [1.05, 0.72, 0.66], tla: { barva: [0.92, 0.8, 0.74], trava: 0 }, prostor: 'livarna', meje: { polno: [0.2, 0.55], jeklo: 0.15 },
  oblike: [
    // leva in desna ploščad iz livarskega peska
    { k: 'poli', m: 1, p: [[36, 760], [40, 560], [56, 500], [92, 462], [312, 462], [340, 492], [440, 492], [466, 520], [474, 620], [478, 760]] },
    { k: 'poli', m: 1, p: [[1122, 760], [1126, 610], [1136, 512], [1160, 484], [1250, 484], [1292, 440], [1500, 440], [1540, 486], [1560, 560], [1564, 760]] },
    // otok s kokilami: stebra ob srednjem bazenu
    { k: 'poli', m: 1, p: [[618, 760], [622, 580], [636, 524], [732, 524], [736, 620], [738, 760]] },
    { k: 'poli', m: 1, p: [[864, 760], [866, 620], [870, 524], [966, 524], [980, 580], [984, 760]] },
    p(2, 716, 516, 170, 9),
    p(2, 648, 494, 34, 32), p(2, 918, 494, 34, 32), 
    // peči: kovinski obod in peščena sredica
    { k: 'poli', m: 2, p: [[100, 470], [108, 400], [128, 372], [184, 372], [204, 400], [212, 470]] }, p(1, 132, 420, 48, 50),
    { k: 'poli', m: 2, p: [[1370, 448], [1378, 380], [1400, 352], [1456, 352], [1476, 380], [1484, 448]] }, p(1, 1404, 398, 48, 50),
    // kanala pod ploščadma, odprta proti bazenoma
    p(0, 236, 562, 250, 48), { k: 'krog', m: 0, x: 236, y: 578, r: 32 }, p(2, 226, 610, 232, 9),
    p(0, 1112, 556, 250, 48), { k: 'krog', m: 0, x: 1362, y: 572, r: 32 }, p(2, 1142, 604, 232, 9),
    // izliva nad bazenoma
    p(2, 452, 500, 92, 9), p(2, 1056, 496, 92, 9),
    // žerjavna proga in obešena lonca
    p(3, 320, 172, 960, 12), p(3, 576, 184, 8, 26), p(3, 1014, 184, 8, 26),
    p(2, 536, 352, 88, 11), p(2, 976, 352, 88, 11), p(2, 760, 372, 80, 11),
  ],
  mesta: [[258, 462], [306, 610], [386, 492], [434, 610], [514, 500], [578, 172], [594, 352], [658, 494], [802, 516], [802, 372], [930, 494], [1090, 496], [1154, 604], [1218, 484], [1282, 604], [1330, 440]],
};
