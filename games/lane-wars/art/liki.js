// LANE WARS — art/liki.js: deli in sklepi likov, ki jih riše lutke.js; izrezi so v točkah slike z deli, okostje pa v enotah lika.
// merilo = točk slike na enoto lika. deli: izrez [x, y, š, v], sklep [x, y]; noga ima še koleno, gleženj in tla (y v sliki).
// okostje: kolk = višina kolka, sklepi udov so glede na kolk pri pokončnem telesu; ra, rb = mirna kota sprednje in zadnje roke.
// polje, poljeH, poljeP = okvir sličice [x, y, š, v] za napad, hojo in padec.
// sloji (od zadaj naprej): [vrsta, del, sklep v okostju, predpona drže, temneje]; vrsta: telo · noga · ud · praca.
export const LIKI = {
  kijas: {
    merilo: 15.2, polje: [-60, -80, 112, 88], poljeH: [-26, -64, 74, 72], poljeP: [-84, -70, 128, 82],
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
  pracar: {
    merilo: 15.2, polje: [-46, -86, 98, 94], poljeH: [-30, -64, 68, 72], poljeP: [-40, -66, 110, 80], izmet: [20, -40],
    okostje: { kolk: 17, ra: 0.5, rb: 0, rama: [-0.6, -12.2], rama2: [2.6, -11.6], kolkA: [-1.2, 0], kolkB: [1.4, 0], dlan: 14.6 },
    deli: {
      telo: { izrez: [116, 40, 364, 602], sklep: [312, 592] },
      roka: { izrez: [584, 290, 304, 84], sklep: [624, 336] },
      roka2: { izrez: [134, 672, 130, 304], sklep: [200, 712] },
      nogaA: { izrez: [438, 656, 132, 308], sklep: [485, 698], koleno: 798, glezenj: 905, tla: 957, debelo: 62 },
      nogaB: { izrez: [728, 656, 132, 308], sklep: [775, 698], koleno: 798, glezenj: 905, tla: 957, debelo: 62 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['praca', null, 'rama'], ['ud', 'roka', 'rama', 'ra']],
  },
  zelvar: {
    merilo: 15.2, polje: [-46, -76, 100, 84], poljeH: [-30, -62, 66, 70], poljeP: [-34, -66, 112, 80],
    okostje: { kolk: 17.1, ra: 0, rb: 0.75, rama: [-5.5, -15.5], scit: [13, -6], kolkA: [-2.6, 0], kolkB: [3.4, 0] },
    deli: {
      telo: { izrez: [110, 48, 390, 590], sklep: [305, 600] },
      scit: { izrez: [562, 60, 384, 568], sklep: [755, 345], vecji: 0.78 },
      roka: { izrez: [76, 678, 354, 288], sklep: [138, 872] },
      nogaA: { izrez: [470, 690, 192, 280], sklep: [550, 746], koleno: 820, glezenj: 895, tla: 962, debelo: 118, vecji: 1.2 },
      nogaB: { izrez: [732, 690, 194, 280], sklep: [808, 746], koleno: 820, glezenj: 895, tla: 962, debelo: 118, vecji: 1.2 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['scit', 'scit', 'scit'], ['ud', 'roka', 'rama', 'rb']],
  },
  mamut: {
    merilo: 9, razpon: 1, polje: [-48, -98, 126, 106], poljeH: [-48, -90, 116, 98], poljeP: [-50, -92, 128, 106],
    okostje: { kolk: 28.9, vrat: [21, -12.5], sedlo: [-3, -18.5], rama: [-0.9, -8.6], spredaj: [14.5, 0], spredajD: [18, 0], zadaj: [-15.5, 0], zadajD: [-11.5, 0] },
    deli: {
      telo: { izrez: [48, 116, 506, 386], sklep: [318, 360] },
      glava: { izrez: [600, 116, 364, 430], sklep: [664, 300] },
      nogaS: { izrez: [66, 572, 138, 322], sklep: [133, 625], koleno: 745, glezenj: 838, tla: 885, debelo: 118 },
      nogaZ: { izrez: [242, 572, 146, 322], sklep: [314, 625], koleno: 745, glezenj: 838, tla: 885, debelo: 118 },
      jezdec: { izrez: [426, 550, 182, 366], sklep: [495, 790] },
      kopje: { izrez: [624, 680, 352, 70], sklep: [660, 716] },
    },
    sloji: [['noga', 'nogaZ', 'zadajD', 'd', true], ['noga', 'nogaS', 'spredajD', 'b', true], ['noga', 'nogaZ', 'zadaj', 'c'], ['noga', 'nogaS', 'spredaj', 'a'], ['telo', 'telo'], ['ud', 'glava', 'vrat', 'gl'], ['jezdec', 'jezdec', 'sedlo'], ['kopje', 'kopje', 'rama']],
  },
};
