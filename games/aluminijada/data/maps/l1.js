/* ALUMINIJADA — l1.js: ročna karta »Tovorna postaja« (velikost L) za 6–10 ekip: trije otoki, žerjavne proge, skladišče in dolga dvorana pod zemljo. */
const nadstropje = (x, y, w) => ({ k: 'prav', m: 2, x, y, w, h: 10 });
export default {
  id: 'l1', ime: 'Tovorna postaja', vel: 'L', opis: 'Trije griči, žerjavi in skladišče. Za 5–10 ekip.', W: 2400, H: 720, voda: 676, mine: 7, sodi: 5, ekipe: [5, 10],
  oblike: [
    // levi grič
    { k: 'poli', g: 1, m: 1, p: [[66, 760], [76, 640], [110, 560], [180, 516], [270, 470], [360, 398], [450, 362], [540, 380], [610, 436], [690, 470], [748, 520], [764, 620], [770, 760]] },
    // srednji plato s skladiščem
    { k: 'poli', g: 1, m: 1, p: [[880, 760], [884, 630], [900, 540], [960, 498], [1060, 480], [1200, 474], [1340, 480], [1440, 498], [1500, 540], [1516, 630], [1520, 760]] },
    // desni grič
    { k: 'poli', g: 1, m: 1, p: [[1630, 760], [1636, 620], [1652, 520], [1710, 470], [1790, 436], [1860, 380], [1950, 362], [2040, 398], [2130, 470], [2220, 516], [2290, 560], [2324, 640], [2334, 760]] },
    // dvorani pod gričema, odprti proti sredini
    { k: 'prav', m: 0, x: 380, y: 520, w: 400, h: 50 }, { k: 'krog', m: 0, x: 380, y: 536, r: 34 },
    { k: 'prav', m: 0, x: 1620, y: 520, w: 400, h: 50 }, { k: 'krog', m: 0, x: 2020, y: 536, r: 34 },
    { k: 'prav', m: 3, x: 420, y: 570, w: 130, h: 12 }, { k: 'prav', m: 3, x: 1850, y: 570, w: 130, h: 12 },
    // hodnik pod skladiščem
    { k: 'prav', m: 0, x: 872, y: 566, w: 656, h: 46 }, { k: 'prav', m: 2, x: 1080, y: 612, w: 240, h: 10 },
    // skladišče: jekleni stebri in nadstropji
    { k: 'prav', m: 3, x: 1040, y: 330, w: 12, h: 160 }, { k: 'prav', m: 3, x: 1348, y: 330, w: 12, h: 160 },
    { k: 'prav', m: 0, x: 1040, y: 430, w: 12, h: 42 }, { k: 'prav', m: 0, x: 1348, y: 430, w: 12, h: 42 },
    nadstropje(1052, 400, 110), nadstropje(1238, 400, 110), nadstropje(1020, 322, 360),
    // mostova
    { k: 'prav', m: 2, x: 744, y: 500, w: 76, h: 8 }, { k: 'prav', m: 2, x: 1580, y: 500, w: 76, h: 8 },
    // žerjavni progi in viseča ploščad
    { k: 'prav', m: 3, x: 640, y: 262, w: 260, h: 12 }, { k: 'prav', m: 3, x: 1500, y: 262, w: 260, h: 12 },
    nadstropje(1130, 190, 140), nadstropje(200, 322, 110), nadstropje(2090, 322, 110),
    // kovinska jedra
    { k: 'krog', m: 2, x: 250, y: 590, r: 44 }, { k: 'krog', m: 2, x: 2150, y: 590, r: 44 },
  ],
  mesta: [[150, 480], [270, 420], [255, 290], [380, 340], [470, 320], [580, 370], [690, 420], [700, 230], [830, 230], [450, 545], [620, 545], [980, 460], [1100, 370], [1100, 290], [1200, 290], [1300, 290], [1300, 370], [1420, 460], [1200, 160], [1570, 230], [1700, 230], [1710, 420], [1820, 370], [1930, 320], [2020, 340], [2130, 420], [2145, 290], [2250, 480], [1780, 545], [1950, 545]],
};
