/* ALUMINIJADA — m1.js: ročna karta »Dvorišče« (velikost M): dva griča, jama, jeklena polica, most in voda na obeh straneh.
   Zapis karte: W, H, voda (y gladine), oblike po vrsti (poli g:1 = gladka krivulja, krog, prav; m = snov, 0 izreže) in mesta [x, y] za začetek. */
export default {
  id: 'm1', ime: 'Dvorišče', vel: 'M', opis: 'Dva griča, jama in most. Za 2–6 ekip.', W: 1600, H: 720, voda: 676, mine: 4, sodi: 3, ekipe: [2, 6],
  oblike: [
    // levi grič
    { k: 'poli', g: 1, m: 1, p: [[92, 760], [98, 620], [130, 545], [190, 492], [250, 438], [310, 388], [360, 372], [410, 388], [460, 428], [520, 466], [580, 484], [648, 488], [660, 540], [655, 640], [662, 760]] },
    // desni grič
    { k: 'poli', g: 1, m: 1, p: [[838, 760], [846, 640], [842, 540], [852, 488], [905, 482], [960, 452], [1030, 400], [1110, 344], [1190, 312], [1260, 332], [1320, 382], [1370, 434], [1420, 494], [1475, 512], [1515, 560], [1526, 640], [1540, 760]] },
    // jama v desnem griču, odprta na desno
    { k: 'prav', m: 0, x: 1150, y: 456, w: 300, h: 47 },
    { k: 'krog', m: 0, x: 1150, y: 464, r: 40 },
    // kovinska jedra
    { k: 'krog', m: 2, x: 360, y: 520, r: 52 },
    { k: 'poli', g: 1, m: 2, p: [[960, 560], [1060, 530], [1160, 560], [1140, 620], [980, 620]] },
    // most čez sotesko in jeklena opornika
    { k: 'prav', m: 2, x: 636, y: 487, w: 226, h: 8 },
    { k: 'prav', m: 3, x: 636, y: 495, w: 16, h: 60 },
    { k: 'prav', m: 3, x: 848, y: 495, w: 16, h: 60 },
    // jeklena polica nad sotesko
    { k: 'prav', m: 3, x: 685, y: 330, w: 136, h: 12 },
    // viseča odra in otoček
    { k: 'prav', m: 2, x: 985, y: 226, w: 120, h: 12 },
    { k: 'poli', g: 1, m: 1, p: [[128, 292], [170, 280], [225, 282], [262, 294], [230, 316], [190, 330], [152, 314]] },
    { k: 'prav', m: 3, x: 1380, y: 296, w: 96, h: 12 },
  ],
  mesta: [[160, 420], [262, 380], [400, 330], [560, 420], [752, 280], [905, 420], [1070, 300], [1200, 260], [1318, 330], [1475, 450], [1230, 480], [1045, 180], [195, 240], [1428, 250]],
};
