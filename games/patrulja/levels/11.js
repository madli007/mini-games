/* LETALSKA PATRULJA — 11. nivo: Kanjon otokov. Ozek prehod med skalami: stene ob straneh zožijo polje (trk = zadetek). */
export default {
  n: 11, name: 'Kanjon otokov', theme: 'kanjon', length: 86, diff: 8, boss: null,
  badges: ['dbl', 'wing', 'fan', 'loop'],
  // stene: [sekunda, širina stene na vsaki strani v px] — vmes linearno
  walls: [[0, 0], [6, 0], [12, 22], [26, 22], [32, 36], [44, 36], [50, 26], [60, 40], [70, 40], [76, 18], [82, 0]],
  waves: [
    { t: 3, w: 'ose-pikiranje' }, { t: 7, w: 'ose-zavoj', k: 1 }, { t: 9, w: 'srseni', x: 10 }, { t: 11, w: 'srsen' },
    { t: 15, w: 'ose-krog', m: 1 }, { t: 17, w: 'cmrlj', m: 1 }, { t: 19, w: 'cmrlj' }, { t: 23, w: 'srseni' },
    { t: 25, w: 'galeb' }, { t: 27, w: 'ose-kavelj', m: 1, k: 1 }, { t: 31, w: 'galeb' }, { t: 33, w: 'srseni' },
    { t: 35, w: 'ose-pikiranje', m: 1 }, { t: 39, w: 'srsen', x: 15 }, { t: 42, w: 'albatros' }, { t: 44, w: 'cmrlj' },
    { t: 46, w: 'ose-zavoj', m: 1 }, { t: 50, w: 'cmrlj-zadaj' }, { t: 52, w: 'srsen', x: -10 }, { t: 54, w: 'ose-krog', k: 1 },
    { t: 58, w: 'srseni', x: -10 }, { t: 60, w: 'cmrlj', m: 1 }, { t: 62, w: 'galeb', m: 1 }, { t: 66, w: 'ose-kavelj' },
    { t: 68, w: 'srseni' }, { t: 70, w: 'srsen' }, { t: 74, w: 'ose-par' }, { t: 76, w: 'srseni', x: -15 },
    { t: 79, w: 'ose-zavoj', m: 1 },
  ],
};
