// LANE WARS — art/stolpi.js: deli stolpov (polica z nosilcema in gibljivo orožje), ki jih riše lutke.js; izrezi so v točkah slike, os pa v enotah stolpa (izhodišče: sredina police).
// tip: 'rocica' (katapult, meče) ali 'cev' (cev ali samostrel, sune nazaj); kot = mirna lega orožja, sunek = pot nazaj ob strelu, brez = elipsa kamna, ki po izmetu izgine; pri polici pravokotnik [x, y, š, v, true] opore, ki bi visela v zraku.
export const STOLPI = {
  kamnomet: { merilo: 7.8, tip: 'rocica', os: [0, -5], deli: { polica: { izrez: [40, 372, 688, 356], sklep: [583, 419] }, orozje: { izrez: [95, 113, 578, 158], sklep: [139, 222], vecji: 0.5, brez: [593, 148, 64, 40] } } },
  skalomet: { merilo: 7.8, tip: 'rocica', os: [0, -5], deli: { polica: { izrez: [40, 431, 688, 290], sklep: [562, 466] }, orozje: { izrez: [67, 93, 633, 198], sklep: [112, 236], vecji: 0.55, brez: [600, 136, 82, 44] } } },
  strelnica: { merilo: 7.8, tip: 'cev', kot: 0.08, sunek: 3, os: [0, -6], deli: { polica: { izrez: [40, 394, 688, 332], sklep: [581, 425] }, orozje: { izrez: [81, 61, 606, 262], sklep: [355, 226], vecji: 0.62 } } },
  katapult: { merilo: 7.8, tip: 'rocica', os: [0, -5], deli: { polica: { izrez: [40, 424, 688, 305], sklep: [581, 459] }, orozje: { izrez: [92, 114, 583, 156], sklep: [131, 218], vecji: 0.55, brez: [594, 156, 66, 42] } } },
  moznar: { merilo: 7.8, tip: 'cev', kot: -0.95, sunek: 5, os: [0, -4], deli: { polica: { izrez: [40, 341, 688, 366], sklep: [554, 395], brez: [488, 558, 200, 120, true] }, orozje: { izrez: [252, 61, 392, 234], sklep: [370, 180], vecji: 0.68 } } },
  musketni: { merilo: 7.8, tip: 'cev', kot: 0.1, sunek: 3, os: [0, -5], deli: { polica: { izrez: [40, 336, 688, 333], sklep: [595, 369], brez: [540, 538, 150, 120, true] }, orozje: { izrez: [283, 98, 420, 175], sklep: [430, 190], vecji: 0.72 } } },
  strojnica: { merilo: 7.8, tip: 'cev', kot: 0.1, sunek: 2.5, os: [0, -5], deli: { polica: { izrez: [43, 422, 682, 308], sklep: [592, 455] }, orozje: { izrez: [116, 93, 536, 198], sklep: [325, 215], vecji: 0.62 } } },
  havbica: { merilo: 7.8, tip: 'cev', kot: -0.5, sunek: 6, os: [0, -6], deli: { polica: { izrez: [45, 423, 677, 306], sklep: [582, 462] }, orozje: { izrez: [66, 97, 636, 190], sklep: [262, 205], vecji: 0.66 } } },
  laserski: { merilo: 7.8, tip: 'cev', kot: 0, sunek: 2, os: [0, -8], deli: { polica: { izrez: [44, 402, 680, 300], sklep: [580, 437] }, orozje: { izrez: [167, 113, 433, 140], sklep: [298, 202], vecji: 0.8 } } },
  ionski: { merilo: 7.8, tip: 'cev', kot: -0.4, sunek: 4, os: [0, -8], deli: { polica: { izrez: [46, 387, 675, 313], sklep: [582, 440] }, orozje: { izrez: [72, 64, 623, 232], sklep: [262, 180], vecji: 0.62 } } },
};
