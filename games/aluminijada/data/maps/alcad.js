/* ALUMINIJADA — alcad.js: prizorišče »Alcad, strežniška soba« (velikost S): strop, dve etaži ozkih hodnikov med omarami in hladilni bazen pod tlemi; boj od blizu. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), omara = (x, tla) => p(2, x, tla - 46, 40, 46);
const ZG = 392, SP = 500;
export default {
  id: 'alcad', ime: 'Strežniška soba', vel: 'S', opis: 'Alcad: ozki hodniki med omarami. Za 2–4 ekipe.', posebnost: 'Strop in dve etaži', W: 1200, H: 720, voda: 620, mine: 3, sodi: 0, ekipe: [2, 4],
  strop: 1, nadstropja: 1, izgled: [0.4, 0.62, 0.78], tla: { barva: [0.56, 0.68, 0.86], trava: 0 }, prostor: 'alcad', meje: { polno: [0.5, 0.85], jeklo: 0.15 },
  oblike: [
    p(1, 0, 0, 1200, 548), p(1, 0, 548, 44, 212), p(1, 1156, 548, 44, 212),
    // hodnika
    p(0, 44, ZG - 70, 1112, 70), p(0, 44, SP - 70, 1112, 70),
    // stropni in dvignjeni tlak
    p(2, 44, ZG - 76, 1112, 6), p(2, 44, ZG, 1112, 8), p(2, 44, SP, 1112, 8),
    // prehodi med etažama
    p(0, 262, ZG, 58, 38), p(0, 590, ZG, 58, 38), p(0, 904, ZG, 58, 38),
    // nosilci bazena
    p(3, 300, 560, 16, 160), p(3, 590, 560, 16, 160), p(3, 880, 560, 16, 160),
    ...[130, 196, 384, 490, 706, 806, 1010, 1080].map(x => omara(x, ZG)), ...[150, 420, 530, 760, 1040].map(x => omara(x, SP)),
  ],
  mesta: [[130, 500], [258, 500], [370, 500], [466, 392], [482, 500], [594, 500], [690, 392], [706, 500], [818, 500], [866, 392], [1026, 500], [1138, 500]],
};
