/* ALUMINIJADA — kampanja/mesta.js: karte treh mest iz 3. poglavja (Sevojno, Šibenik, New York), velikost M, v istem zapisu kot data/maps. Imajo mesta za žreb in meje za preveri. Oblik ne spreminjaj: posnete rešitve misij so vezane nanje; prizorišča v izbirniku (data/maps/sevojno.js …) so ločeni zapisi. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), l = (m, ...t) => ({ k: 'poli', m, p: t }), g = (m, ...t) => ({ k: 'poli', g: 1, m, p: t });
const zvitek = (x, tla, r) => [{ k: 'krog', m: 2, x, y: tla - r + 3, r }, { k: 'krog', m: 0, x, y: tla - r + 3, r: Math.round(r * 0.26) }];

/* ---------- Sevojno: valjarna s petimi trakovi; srednji pelje čez jašek med halama ---------- */
const trakovi = [
  { x: 190, y: 448, w: 280, v: 30 }, { x: 348, y: 352, w: 270, v: -30 }, { x: 650, y: 296, w: 280, v: 30 },
  { x: 1010, y: 452, w: 290, v: -30 }, { x: 1130, y: 352, w: 290, v: 30 },
];
export const sevojno = {
  id: 'k:sevojno', ime: 'Sevojno', vel: 'M', opis: 'Seval: valjarna s petimi trakovi. Za 2–6 ekip.', posebnost: 'Trakovi stečejo po strelu', W: 1600, H: 720, voda: 676, mine: 4, sodi: 3, ekipe: [2, 6],
  izgled: [1.08, 0.9, 0.82], tla: { barva: [0.9, 0.8, 0.74], trava: 0 }, prostor: 'sevojno', meje: { polno: [0.15, 0.5], jeklo: 0.15 }, trakovi,
  oblike: [
    l(1, [60, 760], [66, 600], [84, 548], [560, 548], [600, 524], [690, 524], [706, 600], [710, 760]),
    l(1, [890, 760], [894, 600], [910, 530], [990, 530], [1030, 556], [1500, 556], [1520, 600], [1526, 760]),
    ...trakovi.map(t => p(3, t.x, t.y, t.w, 12)), p(0, 348, 352, 6, 12),              // zaboj na levem koncu ne obvisi na robu
    ...zvitek(128, 548, 33), ...zvitek(520, 548, 36), ...zvitek(1360, 556, 52), ...zvitek(1462, 556, 34),
    // valjčno ogrodje z okni na obeh straneh, mize in galerija
    p(2, 236, 484, 14, 64), p(2, 330, 484, 14, 64), p(2, 236, 484, 108, 10), p(2, 1130, 492, 14, 64), p(2, 1224, 492, 14, 64), p(2, 1130, 492, 108, 10),
    p(2, 744, 470, 112, 11), p(2, 90, 330, 120, 11), p(2, 470, 246, 110, 11), p(2, 1000, 240, 110, 11), p(2, 1440, 420, 110, 11),
    p(0, 330, 598, 230, 44), p(0, 1040, 604, 240, 44),
  ],
  mesta: [[130, 330], [194, 548], [354, 548], [418, 548], [498, 246], [562, 546], [626, 524], [770, 470], [930, 530], [1026, 240], [1042, 556], [1106, 556], [1250, 556], [1346, 457], [1474, 420]],
};

/* ---------- Šibenik: kamnita obala s trdnjavico, dolg pomol na jeklenih stebrih, čolni in svetilnik na otočku ---------- */
export const coln = (x, y, w = 92) => [l(2, [x - w / 2, y], [x + w / 2, y], [x + w / 2 - 14, y + 22], [x - w / 2 + 14, y + 22]), p(3, x - 3, y + 22, 6, 200)];
export const sibenik = {
  id: 'k:sibenik', ime: 'Šibenik', vel: 'M', opis: 'TLM: pomol, čolni in morje. Za 2–6 ekip.', posebnost: 'Morje na obeh straneh pomola', W: 1600, H: 720, voda: 632, mine: 4, sodi: 3, ekipe: [2, 6],
  izgled: [0.86, 1.06, 1.18], tla: { barva: [1.04, 1, 0.9], trava: 1 }, prostor: 'sibenik', meje: { polno: [0.12, 0.5], jeklo: 0.15 },
  oblike: [
    // stopničasto mesto in trdnjavica
    l(1, [-20, 760], [-20, 330], [118, 330], [122, 392], [226, 392], [230, 452], [352, 452], [356, 512], [486, 512], [506, 560], [520, 760]),
    p(1, 20, 284, 18, 46), p(1, 58, 284, 18, 46), p(1, 96, 284, 18, 46), p(1, 20, 300, 94, 12), p(0, 262, 506, 110, 40),
    // pomol
    p(2, 486, 512, 470, 14), ...[540, 640, 740, 840, 936].map(x => p(3, x, 526, 10, 234)), p(2, 700, 452, 90, 10), p(2, 742, 462, 8, 50),
    // čolna in otoček s svetilnikom
    ...coln(1060, 580), ...coln(620, 594, 84),
    g(1, [1150, 800], [1156, 640], [1190, 560], [1260, 520], [1340, 500], [1440, 506], [1520, 548], [1562, 640], [1570, 800]),
    p(1, 1352, 330, 46, 180), p(2, 1336, 320, 78, 10), p(0, 1364, 440, 22, 30),
    p(2, 1190, 430, 96, 10), p(2, 1450, 420, 90, 10), p(2, 420, 380, 90, 10), p(2, 900, 400, 96, 10), p(2, 560, 330, 96, 10), p(2, 1060, 440, 84, 10),
  ],
  mesta: [[146, 392], [210, 392], [242, 452], [306, 452], [418, 512], [450, 380], [546, 512], [594, 330], [674, 512], [722, 452], [770, 512], [834, 512], [898, 512], [930, 400], [1042, 580], [1090, 440], [1218, 430], [1218, 538], [1298, 507], [1362, 320], [1410, 501], [1490, 420]],
};

/* ---------- New York: pet streh nad ulicami, vodni stolpi, nosilci nedokončanega stolpa pod oblaki ---------- */
/** Vodni stolp z zabojema prezračevalnikov ob strani: nizek je zato, da ga kovinar preskoči s stopnice. */
const stolp = (x, y) => [p(3, x - 18, y - 18, 5, 18), p(3, x + 13, y - 18, 5, 18), p(2, x - 22, y - 22, 44, 4), p(1, x - 19, y - 50, 38, 28), l(2, [x - 23, y - 50], [x, y - 62], [x + 23, y - 50]), p(2, x - 46, y - 20, 18, 20), p(2, x + 28, y - 20, 18, 20)];
/** Stavba s streho pri y: rob iz kovine, okna in požarne stopnice ob desni steni. */
const stavba = (x, y, w, o = 1) => [p(1, x, y, w, 760 - y), p(2, x - 4, y, w + 8, 8), ...(o ? [p(0, x + 26, y + 60, w - 52, 44)] : [])];
/** Ulica med stavbama: tla in požarne stopnice izmenično levo in desno, do nižje od obeh streh. */
const ulica = (x0, x1, streha) => { const o = [p(1, x0 - 4, 640, x1 - x0 + 8, 120)]; for (let y = 578, i = 0; y > streha + 40; y -= 62, i++) o.push(i % 2 ? p(2, x1 - 38, y, 42, 8) : p(2, x0 - 4, y, 42, 8)); return o; };
export const newyork = {
  id: 'k:newyork', ime: 'New York', vel: 'M', opis: 'Strehe z vodnimi stolpi. Za 2–6 ekip.', posebnost: 'Globoke ulice med strehami', W: 1600, H: 720, voda: 676, mine: 3, sodi: 3, ekipe: [2, 6],
  izgled: [1.02, 0.86, 1.1], tla: { barva: [0.98, 0.72, 0.64], trava: 0 }, prostor: 'newyork', meje: { polno: [0.2, 0.6], jeklo: 0.15 },
  oblike: [
    ...stavba(40, 440, 250), ...stavba(380, 392, 220), ...stavba(700, 452, 210), ...stavba(1010, 380, 210), ...stavba(1310, 432, 250),
    ...stolp(92, 440), ...stolp(550, 392), ...stolp(1062, 380), ...stolp(1500, 432),
    // požarne stopnice in odri v ulicah
    ...ulica(290, 380, 392), ...ulica(600, 700, 392), ...ulica(910, 1010, 380), ...ulica(1220, 1310, 380),
    // nosilci nedokončane stolpnice
    p(3, 250, 190, 420, 10), p(3, 800, 170, 440, 10), p(2, 730, 330, 120, 10), p(2, 1290, 300, 110, 10), p(2, 200, 330, 100, 10),
  ],
  mesta: [[162, 440], [226, 330], [226, 440], [402, 392], [466, 392], [610, 454], [706, 452], [770, 330], [770, 452], [834, 452], [930, 578], [1122, 380], [1186, 380], [1282, 516], [1330, 300], [1330, 432], [1394, 432]],
};
