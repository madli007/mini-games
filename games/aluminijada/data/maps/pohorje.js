/* ALUMINIJADA — pohorje.js: prizorišče »Pohorje« (velikost L): trije zasneženi vrhovi z ledenimi smučišči, koča, stebri žičnice in globače z vodo med vrhovi. Pod vsakim smučiščem je ravnina, da drsenje ne konča v vodi. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), l = (m, ...t) => ({ k: 'poli', m, p: t });
/** Smučišče: 16 debela plast ledu po pobočju od zgoraj navzdol. */
const proga = (...t) => l(4, ...t, ...t.map(([x, y]) => [x, y + 16]).reverse());
/** Jeklen steber žičnice, od y navzgor visok h, s prečko, na katero se pripne kljuka. */
const steber = (x, y, h) => [p(3, x - 5, y - h, 10, h), p(3, x - 34, y - h - 8, 68, 8)];
/** Smučišča: [[x, y], …] od vrha do dna in smer teka; test preveri ravnino pod njimi. Strmina naj ostane pod 0,5: na bolj strmem ledu so stopala samo z robom na tleh in motor ledu ne zazna. */
export const PROGE = [
  { t: [[372, 340], [500, 398], [628, 458]], d: 1 },
  { t: [[1130, 290], [1020, 342], [918, 390]], d: -1 },
  { t: [[2030, 300], [1910, 356], [1794, 410]], d: -1 },
];
export default {
  id: 'pohorje', ime: 'Pohorje', vel: 'L', opis: 'Trije vrhovi, koča in žičnica. Za 4–10 ekip.', posebnost: 'Po ledenih smučiščih drsiš', W: 2400, H: 720, voda: 676, mine: 6, sodi: 4, ekipe: [4, 10],
  sneg: 1, izgled: [0.8, 0.98, 1.24], tla: { barva: [0.86, 0.88, 1], trava: 1 }, prostor: 'pohorje', meje: { polno: [0.2, 0.55], jeklo: 0.1 },
  oblike: [
    // levi vrh: ob robu sveta nasip (da padci ne končajo v vodi), gozdni rob v terasah, vrh, smučišče in izteka
    l(1, [0, 760], [0, 470], [22, 476], [40, 528], [170, 532], [190, 470], [250, 460], [272, 390], [310, 384], [326, 342], [372, 340], [500, 398], [628, 458], [728, 464], [746, 540], [752, 760]),
    // srednji vrh: smučišče na levo, terase s kočo na desno
    l(1, [812, 760], [818, 560], [830, 396], [918, 390], [1020, 342], [1130, 290], [1196, 286], [1214, 328], [1262, 336], [1290, 388], [1450, 392], [1474, 470], [1546, 480], [1566, 570], [1572, 760]),
    // desni vrh
    l(1, [1664, 760], [1670, 580], [1686, 416], [1794, 410], [1910, 356], [2030, 300], [2116, 294], [2132, 362], [2172, 370], [2186, 440], [2246, 450], [2266, 520], [2362, 516], [2380, 464], [2400, 458], [2400, 760]),
    ...PROGE.map(q => proga(...q.t)),
    // skalna votlina na gozdni strani srednjega vrha
    p(0, 1440, 560, 160, 44),
    // koča: lesene stene, streha in podstrešje
    p(1, 1312, 330, 10, 62), p(1, 1424, 296, 10, 34), l(1, [1296, 304], [1373, 252], [1450, 304], [1450, 312], [1296, 312]), p(0, 1322, 312, 102, 78),
    // žičnica: stebra stojita v vodi sredi globač, da na pobočjih ne zapirata poti
    ...steber(781, 760, 400), ...steber(1618, 760, 390),
    // gondoli nizko nad smučiščema: više bi zadnji preživeli predolgo čakali na vodo
    p(2, 500, 336, 100, 10), p(2, 1842, 306, 100, 10),
  ],
  mesta: [[50, 528], [130, 531], [242, 461], [290, 387], [370, 340], [514, 336], [642, 459], [706, 463], [802, 352], [898, 391], [1138, 289], [1234, 331], [1298, 388], [1394, 391], [1490, 472], [1522, 604], [1618, 362], [1714, 414], [1778, 411], [1874, 306], [2034, 300], [2098, 295], [2146, 365], [2210, 444], [2290, 519], [2354, 516]],
};
