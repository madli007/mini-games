// LANE WARS — art/liki.js: deli in sklepi likov, ki jih riše lutke.js; izrezi so v točkah slike z deli, okostje pa v enotah lika.
// merilo = točk slike na enoto lika. deli: izrez [x, y, š, v], sklep [x, y]; noga ima še koleno, gleženj in tla (y v sliki).
// okostje: kolk = višina kolka, sklepi udov so glede na kolk pri pokončnem telesu; ra, rb = mirna kota sprednje in zadnje roke.
// odrezi = pravokotnik sosednjega dela, ki sega v izrez.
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
  // ---- srednji vek ----
  mecevalec: {
    merilo: 15.2, polje: [-52, -80, 104, 88], poljeH: [-26, -64, 74, 72], poljeP: [-84, -70, 128, 82],
    okostje: { kolk: 17.1, ra: 0.7, rb: 0, rama: [-1.6, -13], rama2: [3.2, -13], kolkA: [-1, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [137, 57, 311, 561], sklep: [280, 585] },
      roka: { izrez: [532, 80, 351, 407], sklep: [582, 402] },
      roka2: { izrez: [119, 663, 148, 288], sklep: [202, 706] },
      nogaA: { izrez: [419, 647, 155, 315], sklep: [480, 697], koleno: 800, glezenj: 905, tla: 955, debelo: 94 },
      nogaB: { izrez: [711, 646, 153, 316], sklep: [766, 697], koleno: 800, glezenj: 905, tla: 955, debelo: 94 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  lokostrelec: {
    merilo: 16, polje: [-34, -64, 74, 72], poljeH: [-34, -62, 70, 70], poljeP: [-40, -66, 112, 80], izmet: [20, -31],
    okostje: { kolk: 19.4, ra: 0.5, rb: 0.2, rama: [0.6, -13], rama2: [-1.6, -17.5], kolkA: [-1.2, 0], kolkB: [1.6, 0], dlan: 15.6, dlan2: [3.6, 4.5], lok: [12.8, -15.8, 15.8], seze: 7 },
    deli: {
      telo: { izrez: [105, 46, 369, 565], sklep: [305, 578] },
      roka: { izrez: [571, 50, 335, 539], sklep: [620, 320] },
      roka2: { izrez: [143, 704, 227, 146], sklep: [275, 742] },
      nogaA: { izrez: [518, 610, 129, 363], sklep: [574, 655], koleno: 780, glezenj: 905, tla: 966, debelo: 68 },
      nogaB: { izrez: [756, 610, 130, 363], sklep: [812, 655], koleno: 780, glezenj: 905, tla: 966, debelo: 68 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['ud', 'roka', 'rama', 'ra'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['tetiva', null], ['ud', 'roka2', 'rama2', 'rb']],
  },
  scitonosa: {
    merilo: 15.2, polje: [-46, -76, 100, 84], poljeH: [-32, -62, 70, 70], poljeP: [-34, -66, 112, 80],
    okostje: { kolk: 17.5, ra: 0, rb: 0.75, rama: [-5.8, -16], scit: [14, -7], kolkA: [-3, 0], kolkB: [3.4, 0] },
    deli: {
      telo: { izrez: [161, 52, 311, 541], sklep: [320, 560] },
      scit: { izrez: [608, 79, 281, 505], sklep: [751, 330], vecji: 0.85 },
      roka: { izrez: [71, 622, 355, 327], sklep: [138, 848] },
      nogaA: { izrez: [512, 617, 169, 347], sklep: [574, 675], koleno: 800, glezenj: 895, tla: 955, debelo: 104, vecji: 0.95 },
      nogaB: { izrez: [743, 616, 172, 347], sklep: [806, 675], koleno: 800, glezenj: 895, tla: 955, debelo: 104, vecji: 0.95 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['scit', 'scit', 'scit'], ['ud', 'roka', 'rama', 'rb']],
  },
  vitez: {
    merilo: 8, razpon: 1, polje: [-56, -100, 146, 108], poljeH: [-50, -100, 122, 108], poljeP: [-54, -94, 146, 108],
    okostje: { kolk: 30.8, glava: 0.4, kr: -0.5, vrat: [19.5, -9], sedlo: [2, -18.5], rama: [-2.4, -10.5], spredaj: [16, 0], spredajD: [20, 0], zadaj: [-17, 0], zadajD: [-13, 0] },
    deli: {
      telo: { izrez: [64, 140, 536, 315], sklep: [380, 365] },
      glava: { izrez: [630, 94, 329, 366], sklep: [728, 405] },
      nogaS: { izrez: [59, 575, 98, 350], sklep: [105, 625], koleno: 755, glezenj: 865, tla: 915, debelo: 62, vecji: 0.85 },
      nogaZ: { izrez: [183, 572, 110, 353], sklep: [238, 625], koleno: 755, glezenj: 865, tla: 915, debelo: 62, vecji: 0.85 },
      jezdec: { izrez: [297, 510, 219, 414], sklep: [415, 775] },
      kopje: { izrez: [513, 674, 464, 97], sklep: [546, 712] },
    },
    sloji: [['noga', 'nogaZ', 'zadajD', 'd', true], ['noga', 'nogaS', 'spredajD', 'b', true], ['noga', 'nogaZ', 'zadaj', 'c'], ['noga', 'nogaS', 'spredaj', 'a'], ['ud', 'glava', 'vrat', 'gl'], ['telo', 'telo'], ['jezdec', 'jezdec', 'sedlo'], ['kopje', 'kopje', 'rama']],
  },

  // ---- doba smodnika ----
  sabljac: {
    merilo: 15.2, polje: [-52, -80, 104, 88], poljeH: [-28, -64, 76, 72], poljeP: [-84, -70, 128, 82],
    okostje: { kolk: 18.2, ra: 0.7, rb: 0, rama: [-2.4, -11.8], rama2: [2.6, -11.8], kolkA: [-1, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [107, 41, 326, 535], sklep: [288, 540] },
      roka: { izrez: [562, 68, 347, 415], sklep: [612, 420] },
      roka2: { izrez: [138, 614, 138, 333], sklep: [222, 664] },
      nogaA: { izrez: [440, 615, 144, 370], sklep: [498, 666], koleno: 790, glezenj: 918, tla: 975, debelo: 84, vecji: 0.9 },
      nogaB: { izrez: [746, 615, 143, 372], sklep: [800, 666], koleno: 790, glezenj: 918, tla: 975, debelo: 84, vecji: 0.9 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  musketir: {
    merilo: 20, polje: [-32, -66, 76, 74], poljeH: [-28, -62, 72, 70], poljeP: [-40, -66, 112, 80], izmet: [28, -32],
    okostje: { kolk: 18, ra: 0.42, rb: 0, rama: [-0.4, -13.5], kolkA: [-1.4, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [41, 124, 367, 752], sklep: [222, 805] },
      roka: { izrez: [453, 243, 525, 160], sklep: [508, 322], vecji: 1.15 },
      nogaA: { izrez: [513, 563, 139, 333], sklep: [576, 610], koleno: 720, glezenj: 835, tla: 888, debelo: 68, vecji: 1.3 },
      nogaB: { izrez: [789, 562, 137, 334], sklep: [848, 610], koleno: 720, glezenj: 835, tla: 888, debelo: 68, vecji: 1.3 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  grenadir: {
    merilo: 15.2, polje: [-40, -72, 84, 80], poljeH: [-32, -62, 68, 70], poljeP: [-34, -66, 112, 80], izmet: [14, -40],
    okostje: { kolk: 16.3, ra: 0.75, rb: 0, rama: [-4.2, -12.4], rama2: [4.6, -12], kolkA: [-2.6, 0], kolkB: [3, 0], dlan: 17 },
    deli: {
      telo: { izrez: [75, 40, 365, 583], sklep: [285, 588] },
      roka: { izrez: [567, 239, 385, 132], sklep: [625, 308] },
      roka2: { izrez: [146, 666, 144, 311], sklep: [234, 722] },
      nogaA: { izrez: [436, 665, 149, 317], sklep: [498, 725], koleno: 825, glezenj: 915, tla: 973, debelo: 98 },
      nogaB: { izrez: [759, 665, 157, 319], sklep: [820, 725], koleno: 825, glezenj: 915, tla: 973, debelo: 98 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['granata', null, 'rama'], ['ud', 'roka', 'rama', 'ra']],
  },
  top: {
    merilo: 8.1, razpon: 1, peski: true, polje: [-68, -66, 128, 74], poljeH: [-68, -66, 118, 74], poljeP: [-72, -66, 128, 76], izmet: [42, -30],
    okostje: { kolk: 17, kz: -0.12, os: [14, -17], cev: [14, -9], sedlo: [-37, -1], kolkA: [-38, -1], kolkB: [-35, -1] },
    deli: {
      telo: { izrez: [599, 159, 376, 221], sklep: [793, 207], vecji: 0.85 },
      cev: { izrez: [40, 214, 468, 130], sklep: [290, 274] },
      kolo: { izrez: [39, 571, 283, 289], sklep: [181, 716] },
      jezdec: { izrez: [362, 567, 335, 294], sklep: [430, 825], vecji: 0.95 },
      nogaA: { izrez: [740, 597, 105, 262], sklep: [783, 645], koleno: 740, glezenj: 812, tla: 851, debelo: 66, vecji: 0.72 },
      nogaB: { izrez: [881, 597, 106, 260], sklep: [924, 645], koleno: 740, glezenj: 812, tla: 851, debelo: 66, vecji: 0.72 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['cev', 'cev', 'cev'], ['kolo', 'kolo', 'os'], ['jezdec', 'jezdec', 'sedlo']],
  },

  // ---- moderna doba ----
  pesak: {
    merilo: 17, polje: [-34, -64, 76, 72], poljeH: [-28, -62, 70, 70], poljeP: [-84, -70, 128, 82], izmet: [27, -32],
    okostje: { kolk: 18.6, ra: 0.4, rb: 0, rama: [-2.4, -11], kolkA: [-1.4, 0], kolkB: [1.4, 0] },
    deli: {
      telo: { izrez: [59, 58, 342, 621], sklep: [245, 630] },
      roka: { izrez: [446, 226, 527, 228], sklep: [505, 355] },
      nogaA: { izrez: [435, 511, 180, 443], sklep: [507, 572], koleno: 702, glezenj: 875, tla: 945, debelo: 100, vecji: 0.85 },
      nogaB: { izrez: [713, 511, 173, 444], sklep: [775, 572], koleno: 702, glezenj: 875, tla: 945, debelo: 100, vecji: 0.85 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  vozilo: {
    merilo: 12.8, polje: [-36, -56, 84, 62], poljeH: [-36, -56, 82, 62], poljeP: [-40, -62, 88, 68], izmet: [38, -38],
    okostje: { kolk: 14, sunek: 2.5, kolo1: [-15.1, -7.5], kolo2: [1.2, -7.5], kolo3: [17.2, -7.5], kupola: [1, -18.4], cev: [9, -23.6] },
    deli: {
      telo: { izrez: [63, 289, 794, 345], sklep: [440, 540] },
      kupola: { izrez: [662, 83, 301, 194], sklep: [812, 268], vecji: 0.82 },
      cev: { izrez: [448, 741, 473, 145], sklep: [505, 813], vecji: 0.85 },
      kolo: { izrez: [78, 675, 285, 285], sklep: [220, 817], vecji: 0.7 },
    },
    sloji: [['kolo', 'kolo', 'kolo1'], ['kolo', 'kolo', 'kolo2'], ['kolo', 'kolo', 'kolo3'], ['cev', 'cev', 'cev'], ['kupola', 'kupola', 'kupola'], ['telo', 'telo']],
  },
  ostrostrelec: {
    merilo: 15.2, polje: [-32, -64, 80, 72], poljeH: [-28, -62, 76, 70], poljeP: [-40, -66, 116, 80], izmet: [36, -32],
    okostje: { kolk: 18.8, ra: 0.38, rb: 0, rama: [-1.2, -11.5], kolkA: [-1.4, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [59, 122, 302, 551], sklep: [215, 632] },
      roka: { izrez: [369, 227, 612, 200], sklep: [406, 335], vecji: 0.95 },
      nogaA: { izrez: [450, 523, 130, 379], sklep: [506, 575], koleno: 712, glezenj: 840, tla: 893, debelo: 72, vecji: 0.9 },
      nogaB: { izrez: [718, 518, 131, 383], sklep: [770, 575], koleno: 712, glezenj: 840, tla: 893, debelo: 72, vecji: 0.9 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  tank: {
    merilo: 6.6, polje: [-58, -82, 124, 88], poljeH: [-50, -80, 116, 86], poljeP: [-58, -94, 126, 100], izmet: [58, -44],
    okostje: { kolk: 14, sunek: 6, trak: [-39, 39, 7], kolo1: [-29, -7], kolo2: [-14.5, -7], kolo3: [0, -7], kolo4: [14.5, -7], kolo5: [29, -7], kupola: [-3, -21.5], cev: [12, -29.5] },
    deli: {
      telo: { izrez: [58, 241, 565, 273], sklep: [340, 465] },
      kupola: { izrez: [658, 167, 310, 292], sklep: [812, 450], vecji: 0.85 },
      cev: { izrez: [330, 694, 629, 119], sklep: [380, 755], vecji: 0.5 },
      kolo: { izrez: [63, 638, 222, 233], sklep: [173, 754], vecji: 0.36 },
    },
    sloji: [['gosenica', null, null, 'tank'], ['kolo', 'kolo', 'kolo1'], ['kolo', 'kolo', 'kolo2'], ['kolo', 'kolo', 'kolo3'], ['kolo', 'kolo', 'kolo4'], ['kolo', 'kolo', 'kolo5'], ['cev', 'cev', 'cev'], ['kupola', 'kupola', 'kupola'], ['telo', 'telo']],
  },

  // ---- vesoljska doba ----
  droid: {
    merilo: 14, polje: [-54, -80, 106, 88], poljeH: [-28, -64, 78, 72], poljeP: [-84, -70, 128, 82],
    okostje: { kolk: 19, ra: 0.7, rb: 0, rama: [-3.6, -11.6], rama2: [2.6, -11.6], kolkA: [-1, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [164, 58, 263, 476], sklep: [292, 500] },
      roka: { izrez: [546, 59, 328, 379], sklep: [593, 376] },
      roka2: { izrez: [132, 568, 159, 374], sklep: [193, 618], vecji: 0.9 },
      nogaA: { izrez: [434, 548, 147, 415], sklep: [483, 603], koleno: 727, glezenj: 893, tla: 955, debelo: 76, vecji: 0.76 },
      nogaB: { izrez: [702, 548, 147, 415], sklep: [751, 603], koleno: 727, glezenj: 893, tla: 955, debelo: 76, vecji: 0.76 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  laser: {
    merilo: 19.5, polje: [-32, -64, 78, 72], poljeH: [-28, -62, 74, 70], poljeP: [-40, -66, 114, 80], izmet: [32, -34],
    okostje: { kolk: 18.7, ra: 0.42, rb: 0, rama: [-0.4, -14], ustje: 30, zar: 0.6, kolkA: [-1.4, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [58, 143, 315, 727], sklep: [215, 795] },
      roka: { izrez: [407, 237, 560, 215], sklep: [452, 325], vecji: 1.15 },
      nogaA: { izrez: [466, 500, 142, 408], sklep: [515, 550], koleno: 675, glezenj: 838, tla: 900, debelo: 78, vecji: 1.04 },
      nogaB: { izrez: [740, 500, 142, 409], sklep: [789, 550], koleno: 675, glezenj: 838, tla: 900, debelo: 78, vecji: 1.04 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra'], ['zar', null, 'rama', 'ra']],
  },
  plazma: {
    merilo: 15.2, polje: [-50, -78, 106, 86], poljeH: [-34, -62, 74, 70], poljeP: [-34, -68, 116, 82],
    okostje: { kolk: 17.6, ra: 0, rb: 0.75, rama: [-5.5, -11.5], scit: [15, -5.5], kolkA: [-2.8, 0], kolkB: [3.4, 0] },
    deli: {
      telo: { izrez: [117, 47, 413, 523], sklep: [345, 530] },
      scit: { izrez: [614, 49, 322, 539], sklep: [775, 318], vecji: 0.8 },
      roka: { izrez: [76, 632, 407, 320], sklep: [135, 828], vecji: 0.95 },
      nogaA: { izrez: [535, 631, 175, 327], sklep: [605, 695], koleno: 790, glezenj: 880, tla: 950, debelo: 112, vecji: 1.05 },
      nogaB: { izrez: [772, 630, 176, 328], sklep: [840, 695], koleno: 790, glezenj: 880, tla: 950, debelo: 112, vecji: 1.05 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['scit', 'scit', 'scit'], ['ud', 'roka', 'rama', 'rb']],
  },
  mech: {
    merilo: 8.1, polje: [-46, -106, 108, 114], poljeH: [-46, -102, 104, 110], poljeP: [-50, -106, 126, 116], izmet: [35, -65],
    okostje: { kolk: 54.3, ra: 0.3, rb: 0, rama: [-5, -9.5], ustje: 36, zar: 1.4, kolkA: [-2, 0], kolkB: [4, 0] },
    deli: {
      telo: { izrez: [47, 73, 451, 375], sklep: [260, 405], odrezi: [349, 411, 160, 60] },
      roka: { izrez: [545, 165, 431, 177], sklep: [613, 262], vecji: 0.85 },
      nogaA: { izrez: [320, 415, 245, 517], sklep: [413, 483], odrezi: [318, 413, 29, 34], koleno: 670, glezenj: 862, tla: 923, debelo: 104 },
      nogaB: { izrez: [626, 415, 256, 517], sklep: [711, 483], koleno: 670, glezenj: 862, tla: 923, debelo: 104 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra'], ['zar', null, 'rama', 'ra']],
  },
  // ---- Gorjani ----
  jezar: {
    merilo: 15.2, polje: [-46, -76, 100, 84], poljeH: [-32, -64, 70, 72], poljeP: [-34, -66, 112, 80],
    okostje: { kolk: 15.8, ra: 0, rb: 0.75, rama: [-6.5, -15], scit: [13, -8], kolkA: [-2.6, 0], kolkB: [3.4, 0] },
    deli: {
      telo: { izrez: [44, 44, 448, 610], sklep: [290, 605] },
      scit: { izrez: [610, 50, 370, 598], sklep: [780, 350], vecji: 0.78 },
      roka: { izrez: [44, 702, 370, 276], sklep: [105, 885], vecji: 0.95 },
      nogaA: { izrez: [508, 702, 190, 276], sklep: [595, 760], koleno: 830, glezenj: 900, tla: 968, debelo: 118, vecji: 1.2 },
      nogaB: { izrez: [798, 702, 184, 276], sklep: [878, 760], koleno: 830, glezenj: 900, tla: 968, debelo: 118, vecji: 1.2 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['scit', 'scit', 'scit'], ['ud', 'roka', 'rama', 'rb']],
  },
  oven: {
    merilo: 7.5, razpon: 1, polje: [-56, -104, 146, 112], poljeH: [-50, -104, 122, 112], poljeP: [-54, -98, 146, 112],
    okostje: { kolk: 30.8, glava: 0, kr: -0.5, vrat: [19.5, -12], sedlo: [0, -25], rama: [-3, -9.5], spredaj: [16, 0], spredajD: [20, 0], zadaj: [-18, 0], zadajD: [-14, 0] },
    deli: {
      telo: { izrez: [42, 42, 500, 368], sklep: [335, 315] },
      glava: { izrez: [664, 46, 314, 360], sklep: [735, 330] },
      nogaS: { izrez: [44, 632, 106, 316], sklep: [97, 690], koleno: 800, glezenj: 895, tla: 942, debelo: 74, vecji: 0.92 },
      nogaZ: { izrez: [194, 630, 122, 320], sklep: [255, 690], koleno: 800, glezenj: 895, tla: 942, debelo: 74, vecji: 0.92 },
      jezdec: { izrez: [366, 600, 186, 382], sklep: [455, 840], vecji: 0.95 },
      kopje: { izrez: [594, 712, 388, 156], sklep: [640, 775] },
    },
    sloji: [['noga', 'nogaZ', 'zadajD', 'd', true], ['noga', 'nogaS', 'spredajD', 'b', true], ['noga', 'nogaZ', 'zadaj', 'c'], ['noga', 'nogaS', 'spredaj', 'a'], ['telo', 'telo'], ['ud', 'glava', 'vrat', 'gl'], ['jezdec', 'jezdec', 'sedlo'], ['kopje', 'kopje', 'rama']],
  },
  rudar: {
    merilo: 15.2, polje: [-54, -80, 112, 88], poljeH: [-34, -66, 80, 74], poljeP: [-76, -70, 144, 84],
    okostje: { kolk: 17.6, ra: 0.75, rb: 0, rama: [-5, -14], rama2: [5, -13.5], kolkA: [-3, 0], kolkB: [3.2, 0] },
    deli: {
      telo: { izrez: [44, 42, 428, 544], sklep: [285, 545] },
      roka: { izrez: [560, 132, 422, 364], sklep: [625, 390] },
      roka2: { izrez: [44, 634, 160, 342], sklep: [138, 695] },
      nogaA: { izrez: [394, 628, 200, 352], sklep: [470, 700], koleno: 815, glezenj: 900, tla: 970, debelo: 128 },
      nogaB: { izrez: [784, 628, 198, 352], sklep: [858, 700], koleno: 815, glezenj: 900, tla: 970, debelo: 128 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  plug: {
    merilo: 12.8, polje: [-34, -52, 88, 58], poljeH: [-34, -52, 84, 58], poljeP: [-38, -58, 92, 64], izmet: [22, -34],
    okostje: { kolk: 11, sunek: 2.5, kolo1: [-12.9, -7], kolo2: [0, -7], kolo3: [13.3, -7], kupola: [-3, -17.2], cev: [3, -21.8] },
    deli: {
      telo: { izrez: [52, 238, 862, 370], sklep: [370, 530], odrezi: [676, 100, 290, 200] },
      kupola: { izrez: [682, 112, 278, 186], sklep: [820, 288], vecji: 0.85 },
      cev: { izrez: [546, 736, 352, 134], sklep: [600, 805], vecji: 0.8 },
      kolo: { izrez: [130, 658, 288, 294], sklep: [273, 804], vecji: 0.66 },
    },
    sloji: [['kolo', 'kolo', 'kolo1'], ['kolo', 'kolo', 'kolo2'], ['kolo', 'kolo', 'kolo3'], ['cev', 'cev', 'cev'], ['kupola', 'kupola', 'kupola'], ['telo', 'telo']],
  },
  golem: {
    merilo: 15.2, polje: [-50, -80, 106, 88], poljeH: [-36, -64, 78, 72], poljeP: [-36, -68, 118, 82],
    okostje: { kolk: 17.8, ra: 0, rb: 0.75, rama: [-5.5, -13], scit: [15, -6], kolkA: [-2.8, 0], kolkB: [3.4, 0] },
    deli: {
      telo: { izrez: [46, 62, 444, 524], sklep: [290, 540] },
      scit: { izrez: [686, 44, 294, 560], sklep: [833, 325], vecji: 0.82 },
      roka: { izrez: [44, 652, 376, 326], sklep: [110, 840], vecji: 0.95 },
      nogaA: { izrez: [506, 662, 194, 304], sklep: [580, 725], koleno: 815, glezenj: 895, tla: 960, debelo: 114, vecji: 1.12 },
      nogaB: { izrez: [784, 662, 196, 304], sklep: [848, 725], koleno: 815, glezenj: 895, tla: 960, debelo: 114, vecji: 1.12 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['scit', 'scit', 'scit'], ['ud', 'roka', 'rama', 'rb']],
  },
  ribic: {
    merilo: 15.2, polje: [-44, -80, 92, 88], poljeH: [-32, -66, 68, 74], poljeP: [-36, -70, 112, 84], izmet: [16, -38],
    okostje: { kolk: 16.8, ra: 0.6, rb: 0, rama: [-0.6, -13], rama2: [2.8, -12.6], kolkA: [-1.2, 0], kolkB: [1.6, 0], dlan: 16 },
    deli: {
      telo: { izrez: [106, 42, 446, 590], sklep: [312, 606] },
      roka: { izrez: [580, 296, 334, 90], sklep: [624, 342] },
      roka2: { izrez: [116, 676, 132, 300], sklep: [185, 720] },
      nogaA: { izrez: [418, 668, 146, 310], sklep: [463, 712], koleno: 800, glezenj: 912, tla: 968, debelo: 66 },
      nogaB: { izrez: [686, 666, 136, 312], sklep: [728, 710], koleno: 800, glezenj: 912, tla: 968, debelo: 66 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['mreza', null, 'rama'], ['ud', 'roka', 'rama', 'ra']],
  },
  harpunar: {
    merilo: 16.4, polje: [-34, -64, 82, 72], poljeH: [-30, -62, 78, 70], poljeP: [-40, -66, 116, 80], izmet: [34, -34],
    okostje: { kolk: 18.8, ra: 0.38, rb: 0, rama: [-0.6, -13.5], kolkA: [-1.4, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [44, 100, 306, 588], sklep: [212, 652] },
      roka: { izrez: [388, 238, 598, 202], sklep: [440, 372] },
      nogaA: { izrez: [434, 522, 166, 406], sklep: [493, 574], koleno: 735, glezenj: 862, tla: 918, debelo: 78, vecji: 0.9 },
      nogaB: { izrez: [680, 522, 160, 406], sklep: [733, 574], koleno: 735, glezenj: 862, tla: 918, debelo: 78, vecji: 0.9 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  ladijski: {
    merilo: 8.1, razpon: 1, polje: [-74, -66, 126, 74], poljeH: [-74, -66, 120, 74], poljeP: [-78, -66, 130, 76], izmet: [38, -30],
    okostje: { kolk: 17, kz: -0.08, os: [-12, -8], os2: [9, -8], cev: [10.7, -11.3], sedlo: [-43, -1], kolkA: [-43, -1], kolkB: [-40, -1] },
    deli: {
      telo: { izrez: [614, 204, 356, 264], sklep: [812, 374], vecji: 0.85 },
      cev: { izrez: [44, 198, 536, 162], sklep: [320, 280], vecji: 0.85 },
      kolo: { izrez: [40, 556, 240, 248], sklep: [160, 680], vecji: 0.57 },
      jezdec: { izrez: [316, 526, 344, 304], sklep: [395, 812], vecji: 0.95 },
      nogaA: { izrez: [686, 536, 136, 294], sklep: [745, 592], koleno: 695, glezenj: 780, tla: 821, debelo: 88, vecji: 0.71 },
      nogaB: { izrez: [852, 534, 132, 296], sklep: [907, 590], koleno: 695, glezenj: 780, tla: 821, debelo: 88, vecji: 0.71 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['cev', 'cev', 'cev'], ['telo', 'telo'], ['kolo', 'kolo', 'os'], ['kolo', 'kolo', 'os2'], ['jezdec', 'jezdec', 'sedlo']],
  },
  potapljac: {
    merilo: 17, polje: [-34, -64, 82, 72], poljeH: [-32, -62, 80, 70], poljeP: [-40, -66, 116, 80], izmet: [36, -34],
    okostje: { kolk: 18.2, ra: 0.38, rb: 0, rama: [-1, -13.8], kolkA: [-1.4, 0], kolkB: [1.8, 0] },
    deli: {
      telo: { izrez: [40, 94, 350, 610], sklep: [212, 662] },
      roka: { izrez: [420, 240, 576, 178], sklep: [472, 348] },
      nogaA: { izrez: [456, 514, 146, 416], sklep: [515, 565], koleno: 705, glezenj: 850, tla: 921, debelo: 80, vecji: 0.87 },
      nogaB: { izrez: [748, 512, 148, 418], sklep: [811, 565], koleno: 705, glezenj: 850, tla: 921, debelo: 80, vecji: 0.87 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  ionar: {
    merilo: 18.5, polje: [-34, -64, 82, 72], poljeH: [-30, -62, 78, 70], poljeP: [-40, -66, 116, 80], izmet: [32, -34],
    okostje: { kolk: 18.4, ra: 0.42, rb: 0, rama: [-0.4, -14.4], ustje: 30, zar: 0.6, kolkA: [-1.4, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [54, 138, 312, 650], sklep: [208, 745] },
      roka: { izrez: [404, 234, 572, 206], sklep: [455, 338], vecji: 1.1 },
      nogaA: { izrez: [454, 508, 136, 376], sklep: [508, 552], koleno: 675, glezenj: 800, tla: 875, debelo: 70, vecji: 1.05 },
      nogaB: { izrez: [744, 508, 140, 376], sklep: [796, 552], koleno: 675, glezenj: 800, tla: 875, debelo: 70, vecji: 1.05 },
    },
    sloji: [['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra'], ['zar', null, 'rama', 'ra']],
  },
  lovec: {
    merilo: 15.2, polje: [-52, -80, 104, 88], poljeH: [-30, -64, 74, 72], poljeP: [-84, -70, 128, 82],
    okostje: { kolk: 18.4, ra: 0.7, rb: 0, rama: [-2.8, -12.2], rama2: [2.4, -12], kolkA: [-1, 0], kolkB: [1.4, 0] },
    deli: {
      telo: { izrez: [144, 40, 322, 568], sklep: [308, 562] },
      roka: { izrez: [554, 130, 312, 290], sklep: [598, 368] },
      roka2: { izrez: [126, 622, 130, 294], sklep: [192, 664] },
      nogaA: { izrez: [420, 616, 152, 350], sklep: [492, 666], koleno: 765, glezenj: 890, tla: 960, debelo: 68, vecji: 1.02 },
      nogaB: { izrez: [708, 614, 148, 352], sklep: [770, 666], koleno: 765, glezenj: 890, tla: 960, debelo: 68, vecji: 1.02 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
  stepar: {
    merilo: 8, razpon: 1, polje: [-56, -100, 146, 108], poljeH: [-50, -100, 122, 108], poljeP: [-54, -94, 146, 108],
    okostje: { kolk: 30.8, glava: 0, kr: -0.5, vrat: [19.5, -6], sedlo: [1.5, -12], rama: [-0.6, -13.5], spredaj: [16, 0], spredajD: [20, 0], zadaj: [-17, 0], zadajD: [-13, 0] },
    deli: {
      telo: { izrez: [66, 118, 546, 322], sklep: [395, 290], odrezi: [340, 420, 120, 24] },
      glava: { izrez: [660, 74, 304, 312], sklep: [728, 335] },
      nogaS: { izrez: [70, 542, 72, 366], sklep: [107, 592], koleno: 730, glezenj: 850, tla: 902, debelo: 62, vecji: 0.83 },
      nogaZ: { izrez: [190, 530, 88, 378], sklep: [235, 592], koleno: 715, glezenj: 850, tla: 902, debelo: 78, vecji: 0.83 },
      jezdec: { izrez: [314, 430, 190, 478], sklep: [402, 786], vecji: 0.8 },
      kopje: { izrez: [526, 612, 444, 138], sklep: [560, 642], vecji: 0.95 },
    },
    sloji: [['noga', 'nogaZ', 'zadajD', 'd', true], ['noga', 'nogaS', 'spredajD', 'b', true], ['noga', 'nogaZ', 'zadaj', 'c'], ['noga', 'nogaS', 'spredaj', 'a'], ['telo', 'telo'], ['ud', 'glava', 'vrat', 'gl'], ['jezdec', 'jezdec', 'sedlo'], ['kopje', 'kopje', 'rama']],
  },
  konjenik: {
    merilo: 9.5, razpon: 1, polje: [-50, -92, 122, 100], poljeH: [-44, -90, 102, 98], poljeP: [-48, -86, 126, 98],
    okostje: { kolk: 26, glava: 0, kr: -0.5, vrat: [16.5, -5], sedlo: [2, -9.5], rama: [-0.2, -10.5], spredaj: [13.5, 0], spredajD: [17, 0], zadaj: [-14.5, 0], zadajD: [-11, 0] },
    deli: {
      telo: { izrez: [74, 114, 524, 304], sklep: [395, 295], odrezi: [380, 396, 200, 24] },
      glava: { izrez: [656, 54, 306, 320], sklep: [735, 325] },
      nogaS: { izrez: [94, 524, 80, 394], sklep: [134, 576], koleno: 712, glezenj: 850, tla: 912, debelo: 66, vecji: 0.735 },
      nogaZ: { izrez: [94, 524, 80, 394], sklep: [134, 576], koleno: 712, glezenj: 850, tla: 912, debelo: 66, vecji: 0.735 },
      jezdec: { izrez: [384, 404, 202, 562], sklep: [448, 812], vecji: 0.74 },
      kopje: { izrez: [600, 670, 352, 98], sklep: [632, 718], vecji: 0.9 },
    },
    sloji: [['noga', 'nogaZ', 'zadajD', 'd', true], ['noga', 'nogaS', 'spredajD', 'b', true], ['noga', 'nogaZ', 'zadaj', 'c'], ['noga', 'nogaS', 'spredaj', 'a'], ['telo', 'telo'], ['ud', 'glava', 'vrat', 'gl'], ['jezdec', 'jezdec', 'sedlo'], ['kopje', 'kopje', 'rama']],
  },
  motorist: {
    merilo: 13.6, polje: [-40, -56, 84, 62], poljeH: [-40, -56, 82, 62], poljeP: [-44, -62, 90, 68], izmet: [31, -22],
    okostje: { kolk: 14, sunek: 2.5, kolo1: [-22.2, -9], kolo2: [22.3, -9], kupola: [-19, -8.4], cev: [8, -7.6] },
    deli: {
      telo: { izrez: [58, 44, 710, 566], sklep: [432, 487] },
      kupola: { izrez: [782, 230, 180, 162], sklep: [872, 385], vecji: 0.6 },
      cev: { izrez: [464, 766, 484, 90], sklep: [545, 812], vecji: 0.7 },
      kolo: { izrez: [70, 656, 314, 320], sklep: [227, 817], vecji: 0.79 },
    },
    sloji: [['kolo', 'kolo', 'kolo1'], ['kolo', 'kolo', 'kolo2'], ['cev', 'cev', 'cev'], ['kupola', 'kupola', 'kupola'], ['telo', 'telo']],
  },
  kiborg: {
    merilo: 14, polje: [-54, -80, 106, 88], poljeH: [-30, -64, 80, 72], poljeP: [-84, -70, 128, 82],
    okostje: { kolk: 18.4, ra: 0.7, rb: 0, rama: [-3, -11.8], rama2: [2.4, -11.8], kolkA: [-1, 0], kolkB: [1.6, 0] },
    deli: {
      telo: { izrez: [148, 42, 284, 510], sklep: [312, 505] },
      roka: { izrez: [542, 62, 360, 386], sklep: [585, 385], vecji: 0.9 },
      roka2: { izrez: [136, 602, 134, 346], sklep: [212, 645], vecji: 0.85 },
      nogaA: { izrez: [428, 574, 146, 378], sklep: [478, 618], koleno: 741, glezenj: 890, tla: 948, debelo: 68, vecji: 0.78 },
      nogaB: { izrez: [710, 574, 146, 378], sklep: [757, 618], koleno: 741, glezenj: 890, tla: 948, debelo: 68, vecji: 0.78 },
    },
    sloji: [['ud', 'roka2', 'rama2', 'rb'], ['noga', 'nogaB', 'kolkB', 'b'], ['noga', 'nogaA', 'kolkA', 'a'], ['telo', 'telo'], ['ud', 'roka', 'rama', 'ra']],
  },
};
