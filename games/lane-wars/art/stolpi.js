// LANE WARS — art/stolpi.js: deli stolpov (polica z nosilcema in gibljivo orožje), ki jih riše lutke.js; izrezi so v točkah slike, os pa v enotah stolpa (izhodišče: sredina police).
// tip: 'rocica' (katapult, meče) ali 'cev' (cev ali samostrel, sune nazaj); kot = mirna lega orožja, sunek = pot nazaj ob strelu, brez = elipsa kamna, ki po izmetu izgine.
export const STOLPI = {
  kamnomet: { merilo: 7.8, tip: 'rocica', os: [0, -5], deli: { polica: { izrez: [40, 372, 688, 356], sklep: [583, 419] }, orozje: { izrez: [95, 113, 578, 158], sklep: [139, 222], vecji: 0.5, brez: [593, 148, 64, 40] } } },
  skalomet: { merilo: 7.8, tip: 'rocica', os: [0, -5], deli: { polica: { izrez: [40, 431, 688, 290], sklep: [562, 466] }, orozje: { izrez: [67, 93, 633, 198], sklep: [112, 236], vecji: 0.55, brez: [600, 136, 82, 44] } } },
};
