// LANE WARS — art/liki.js: deli in sklepi likov, ki jih riše lutke.js; izrezi so v točkah slike z deli, okostje pa v enotah lika.
// merilo = točk slike na enoto lika. deli: izrez [x, y, š, v], sklep [x, y]; noga ima še koleno, gleženj in tla (y v sliki).
// okostje: kolk = višina kolka, sklepi udov so glede na kolk pri pokončnem telesu; ra, rb = mirna kota sprednje in zadnje roke.
// sloji (od zadaj naprej): [vrsta, del, sklep v okostju, predpona drže, temneje]; vrsta: telo · noga · ud · praca.
export const LIKI = {
  kijas: {
    merilo: 15.2, polje: [-60, -80, 112, 88], poljeP: [-74, -72, 122, 80],
    okostje: { kolk: 19.3, ra: 0.75, rb: 0, rama: [-2.6, -12.6], rama2: [3, -12.4], kolkA: [-0.8, 0], kolkB: [1.4, 0] },
    deli: {
      telo: { izrez: [122, 42, 360, 562], sklep: [290, 575] },
      roka: { izrez: [506, 46, 406, 464], sklep: [566, 432] },
      roka2: { izrez: [120, 646, 156, 312], sklep: [228, 700] },
      nogaA: { izrez: [416, 614, 158, 358], sklep: [475, 672], koleno: 778, glezenj: 905, tla: 966 },
      nogaB: { izrez: [688, 614, 166, 358], sklep: [745, 672], koleno: 778, glezenj: 905, tla: 966 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
};
